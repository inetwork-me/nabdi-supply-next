import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

vi.mock('server-only', () => ({}))

// v1.3 gaps writes (product save, Excel import) against a throw-away copy of the seed.
const SEED = path.join(process.cwd(), 'data', 'seed')
let sa
let store

beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-v13-'))
  await fs.cp(SEED, path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  sa = await import('@/lib/server/stock-actions')
})

const all = { id: 'u-reem', branchIds: 'all' }
const fresh = { nameAr: 'كمامات طبية', nameEn: 'Medical masks (50 pcs)', category: 'Protection', unit: 'box', code: ' ns-msk-50 ', aliases: ['msk50'], packSize: 50, cartonSize: 20, leadTimeDays: 7, reorderPoint: 100, image: { id: 'img-test-0001', name: 'masks.jpg', type: 'image/webp', size: 48000, width: 600, height: 600 } }

describe('saveProduct', () => {
  it('creates a product with no assistant numbers', async () => {
    const p = await sa.saveProduct(fresh)
    expect(p).toMatchObject({ id: 'prd-medical-masks', code: 'NS-MSK-50', aliases: ['MSK50'], category: { ar: 'وقاية', en: 'Protection' }, unit: { ar: 'علبة', en: 'box' }, avgDaily30: null, avgDaily90: null, trendPct: null })
    expect((await store.readCollection('products')).some((x) => x.id === p.id)).toBe(true)
  })
  it('rejects a code used by another product (code or alias, any case) with the owner', async () => {
    const e = await sa.saveProduct({ ...fresh, code: 'ng-m-100' }).catch((x) => x)
    expect(e.code).toBe('invalidFields')
    expect(e.extra.fields.code).toBe('codeTaken')
    expect(e.extra.takenBy.id).toBe('prd-gloves-m')
  })
  it('edits keep assistant numbers and allow the product’s own code', async () => {
    const before = (await store.readCollection('products')).find((x) => x.id === 'prd-gloves-m')
    const p = await sa.saveProduct({ ...fresh, id: 'prd-gloves-m', code: before.code, aliases: before.aliases, nameAr: 'قفازات', nameEn: 'Gloves' })
    expect(p).toMatchObject({ id: 'prd-gloves-m', name: { ar: 'قفازات', en: 'Gloves' }, avgDaily30: before.avgDaily30 })
  })
  it('v1.6: a new product needs an image; an edit keeps the stored one when left out, null removes it (required)', async () => {
    const { image: _i, ...noImage } = fresh
    const e = await sa.saveProduct({ ...noImage, code: 'NS-NEW-1' }).catch((x) => x)
    expect(e.extra.fields.image).toBe('required')
    const p = await sa.saveProduct({ ...fresh, code: 'NS-IMG-1', nameEn: 'Image test' })
    expect(p.image).toMatchObject({ id: 'img-test-0001', type: 'image/webp', width: 600 })
    const kept = await sa.saveProduct({ ...noImage, id: p.id, code: 'NS-IMG-1', nameEn: 'Image test' })
    expect(kept.image.id).toBe('img-test-0001')
    const gone = await sa.saveProduct({ ...noImage, id: p.id, code: 'NS-IMG-1', nameEn: 'Image test', image: null }).catch((x) => x)
    expect(gone.extra.fields.image).toBe('required')
    const big = await sa.saveProduct({ ...fresh, code: 'NS-IMG-2', image: { ...fresh.image, size: 6 * 1024 * 1024 } }).catch((x) => x)
    expect(big.extra.fields.image).toBe('imageSize')
    const gif = await sa.saveProduct({ ...fresh, code: 'NS-IMG-3', image: { ...fresh.image, type: 'image/gif' } }).catch((x) => x)
    expect(gif.extra.fields.image).toBe('imageType')
  })
  it('field rules: names, pack size ≥ 1, reorder ≥ 0', async () => {
    const e = await sa.saveProduct({ ...fresh, nameAr: ' ', packSize: 0, reorderPoint: -1 }).catch((x) => x)
    expect(e.extra.fields).toMatchObject({ nameAr: 'required', packSize: 'min1', reorderPoint: 'min0' })
  })
})

describe('importBatches', () => {
  const row = { row: 2, code: 'NS-GLV-M100', batchNo: 'B-2701-0001', branch: 'فرع العليا', qty: 60, unitCost: 18.5, sellingPrice: 24, expiry: '1449/03/15' }
  it('writes ready rows: new batch + top-up, one IMP doc, one receive movement per line; skips errors', async () => {
    const before = (await store.readCollection('batches')).find((b) => b.id === 'B-2610-0156')
    const res = await sa.importBatches({
      fileName: 'stock.xlsx',
      user: all,
      rows: [row, { ...row, row: 3, batchNo: 'B-2610-0156', branch: 'Al Nakheel', qty: 5, unitCost: 10, sellingPrice: null }, { ...row, row: 4, code: 'NOPE' }],
    })
    expect(res).toMatchObject({ imported: 2, newBatches: 1, toppedUp: 1, docId: 'IMP-1448-001', skipped: 1 })
    const doc = (await store.readCollection('stockDocs')).find((d) => d.id === 'IMP-1448-001')
    expect(doc).toMatchObject({ type: 'manual', source: 'import', fileName: 'stock.xlsx', branchIds: ['br-olaya', 'br-nakheel'] })
    expect(doc.lines.map((l) => l.branchId)).toEqual(['br-olaya', 'br-nakheel'])
    const batches = await store.readCollection('batches')
    expect(batches.find((b) => b.id === 'B-2701-0001')).toMatchObject({ qtyOnHand: 60, costHalalas: 1850, priceHalalas: 2400, branchId: 'br-olaya', stockDocId: 'IMP-1448-001' })
    expect(batches.find((b) => b.id === 'B-2610-0156').qtyOnHand).toBe(before.qtyOnHand + 5)
    const mv = (await store.readCollection('movements')).filter((m) => m.ref?.id === 'IMP-1448-001')
    expect(mv.map((m) => [m.type, m.qty])).toEqual([['receive', 60], ['receive', 5]])
    expect(new Set(mv.map((m) => m.id)).size).toBe(2)
  })
  it('only the user’s branches; nothing ready → nothingToImport', async () => {
    const e = await sa.importBatches({ fileName: 'x.csv', user: { id: 'u-x', branchIds: ['br-nakheel'] }, rows: [row] }).catch((x) => x)
    expect(e.code).toBe('nothingToImport')
  })
})
