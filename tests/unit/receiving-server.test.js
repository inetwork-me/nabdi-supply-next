import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { returnableQty } from '@/lib/domain/receiving'

vi.mock('server-only', () => ({}))

// Receiving writes against a throw-away copy of the seed (the store works on <cwd>/data).
const SEED = path.join(process.cwd(), 'data', 'seed')
let rx
let store

beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-receiving-'))
  await fs.cp(SEED, path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  rx = await import('@/lib/server/receiving')
})

const batch = async (id) => (await store.readCollection('batches')).find((b) => b.id === id)
const ret = async (id) => (await store.readCollection('returns')).find((r) => r.id === id)
const movementsOf = async (id) => (await store.readCollection('movements')).filter((m) => m.ref?.id === id)
const sendReturn = () => rx.createReturn({ grnId: 'GRN-1448-091', batchId: 'B-2612-0544', qty: 15, reasonKey: 'damaged', compensation: 'credit' }, 'u-reem')

describe('return requests hold stock until the provider collects', () => {
  it('a new request reserves the qty with no movement', async () => {
    const before = await batch('B-2612-0544')
    const { returnId } = await sendReturn()
    const after = await batch('B-2612-0544')
    expect(after.qtyReserved - (before.qtyReserved ?? 0)).toBe(15)
    expect(after.qtyOnHand).toBe(before.qtyOnHand)
    expect((await ret(returnId)).lines[0].qtyHeld).toBe(15)
    expect(await movementsOf(returnId)).toEqual([])
  })

  it('cancel releases the hold and marks the request cancelled', async () => {
    const before = await batch('B-2612-0544')
    const { returnId } = await sendReturn()
    await expect(rx.cancelReturn({ returnId }, 'u-reem')).resolves.toEqual({ returnId, status: 'cancelled' })
    const after = await batch('B-2612-0544')
    expect(after.qtyReserved ?? 0).toBe(before.qtyReserved ?? 0)
    expect(after.qtyOnHand).toBe(before.qtyOnHand)
    const r = await ret(returnId)
    expect(r.status).toBe('cancelled')
    expect(r.resolvedAt).toBeTruthy()
    expect(r.lines[0].qtyHeld).toBe(0)
    expect(await movementsOf(returnId)).toEqual([])
    await expect(rx.cancelReturn({ returnId }, 'u-reem')).rejects.toMatchObject({ code: 'returnNotCancellable', status: 409 })
  })

  it('collect releases the hold, takes the qty out and writes one return movement', async () => {
    const before = await batch('B-2612-0544')
    const { returnId } = await sendReturn()
    await expect(rx.collectReturn({ returnId }, 'u-reem')).resolves.toEqual({ returnId, status: 'collected' })
    const after = await batch('B-2612-0544')
    expect(after.qtyReserved ?? 0).toBe(before.qtyReserved ?? 0)
    expect(after.qtyOnHand).toBe(before.qtyOnHand - 15)
    expect((await movementsOf(returnId)).map((m) => [m.type, m.qty, m.batchId])).toEqual([['return', -15, 'B-2612-0544']])
    expect((await ret(returnId)).status).toBe('collected')
    await expect(rx.cancelReturn({ returnId }, 'u-reem')).rejects.toMatchObject({ code: 'returnNotCancellable' })
  })

  it('returns opened by the receive itself cannot be cancelled here', async () => {
    const auto = (await store.readCollection('returns')).find((r) => r.fromReceipt && r.status === 'awaiting-provider')
    if (auto) await expect(rx.cancelReturn({ returnId: auto.id }, 'u-reem')).rejects.toMatchObject({ code: 'returnNotCancellable' })
    await expect(rx.cancelReturn({ returnId: 'RET-0' }, 'u-reem')).rejects.toMatchObject({ code: 'returnNotFound', status: 404 })
  })
})

describe('confirmReceipt checks', () => {
  const linesOf = async (poId) => (await store.readCollection('purchaseOrders')).find((p) => p.id === poId).lines
  const body = async (over = {}) => ({
    poId: 'PO-1448-125', byUserId: 'u-reem', receivedOn: '2026-12-08', openReturn: true,
    lines: (await linesOf('PO-1448-125')).map((l) => ({ productId: l.productId, received: l.qty, batchId: l.batchNo, expiry: l.expiry, condition: 'good' })),
    ...over,
  })

  it('a back-dated receive stamps deliveredAt with the received date', async () => {
    await rx.confirmReceipt(await body(), 'u-reem')
    const po = (await store.readCollection('purchaseOrders')).find((p) => p.id === 'PO-1448-125')
    expect(po.status).toBe('delivered')
    expect(po.deliveredAt.slice(0, 10)).toBe('2026-12-08')
  })

  it('the receiver must be one of the users the page offers', async () => {
    const page = await rx.getReceivePage('PO-1448-125')
    const offered = page.users.map((u) => u.id)
    const other = (await store.readCollection('users')).find((u) => !offered.includes(u.id))
    await expect(rx.confirmReceipt(await body({ byUserId: other.id }), 'u-reem')).rejects.toMatchObject({ code: 'invalidBody', status: 400 })
  })

  it('same product, other expiry → batchMismatch; other product → batchOtherProduct', async () => {
    const b = await body()
    b.lines[0].expiry = '2029-01-01'
    await expect(rx.confirmReceipt(b, 'u-reem')).rejects.toMatchObject({ code: 'batchMismatch', status: 409 })
    const c = await body()
    c.lines[2].batchId = c.lines[0].batchId
    c.lines[0].batchId = 'B-2612-9999'
    await expect(rx.confirmReceipt(c, 'u-reem')).rejects.toMatchObject({ code: 'batchOtherProduct', status: 409 })
  })

  it('the GRN issue text comes from the messages: qty + unit + short name', async () => {
    const b = await body()
    b.lines[1] = { ...b.lines[1], received: 280, condition: 'damaged' }
    const { grnId } = await rx.confirmReceipt(b, 'u-reem')
    const grn = (await store.readCollection('receipts')).find((r) => r.id === grnId)
    expect(grn.lines[1].issue).toEqual({ ar: '20 علبة كمامات جراحية تالفة', en: 'Surgical masks: 20 damaged' })
  })
})

describe('returnableQty', () => {
  it('cancelled and rejected requests give their qty back', () => {
    const returns = [
      { grnId: 'G', status: 'cancelled', lines: [{ batchId: 'B', qty: 10 }] },
      { grnId: 'G', status: 'rejected', lines: [{ batchId: 'B', qty: 5 }] },
      { grnId: 'G', status: 'collected', lines: [{ batchId: 'B', qty: 7 }] },
    ]
    expect(returnableQty({ grnId: 'G', batchId: 'B', qtyReceived: 20, returns })).toBe(13)
  })
})
