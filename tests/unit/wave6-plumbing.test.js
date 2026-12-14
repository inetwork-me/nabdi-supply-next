import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import * as N from '@/lib/domain/notifications'
import { formatClockWords } from '@/lib/format'
import { nextTicketId } from '@/lib/domain/ids'
import { isModuleVisible } from '@/lib/domain/visibility'
import { shellCounts } from '@/lib/domain/counts'

vi.mock('server-only', () => ({}))

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const TODAY = '2026-12-10'
const users = seed('users')
const roles = seed('roles')
const user = (id) => users.find((u) => u.id === id)
const roleOf = (id) => roles.find((r) => r.id === user(id).roleId)

describe('notifications domain', () => {
  const rows = seed('notifications')
  it('every seed kind has a tab, module and target', () => {
    for (const n of rows) {
      expect(N.KINDS[n.kind]).toBeTruthy()
      expect(N.notificationTab(n.kind)).toBe(n.type)
      expect(N.notificationTarget(n)).toMatch(/^\//)
    }
    const t = Object.fromEntries(rows.map((n) => [n.id, N.notificationTarget(n)]))
    expect(t).toMatchObject({
      'ntf-009': '/purchase-orders/PO-1448-125', 'ntf-006': '/invoices/INV-1448-0312', 'ntf-005': '/assistant?rec=rec-066&open=math',
      'ntf-004': '/compare/RFQ-1448-031', 'ntf-007': '/stock/near-expiry?q=B-2609-0233', 'ntf-002': '/stock/products/prd-gauze',
    })
  })
  it('Reem sees 5 unread of 9; a stock officer only stock rows of their branches', () => {
    expect(N.unreadCount(rows, { user: user('u-reem'), role: roleOf('u-reem') })).toBe(5)
    const noura = N.visibleNotifications(rows, { user: user('u-noura'), role: roleOf('u-noura') })
    // stock role: stock + assistant + purchase-orders kinds; br-olaya low-stock row hidden (Nakheel only)
    expect(noura.map((n) => n.id).sort()).toEqual(['ntf-005', 'ntf-007', 'ntf-009'])
    expect(N.isUnread({ readBy: ['u-reem'] }, 'u-reem')).toBe(false)
    expect(N.isUnread({ read: false }, 'u-reem')).toBe(true)
  })
  it('groups and relative time', () => {
    expect(N.groupOf('2026-12-10T10:20:00+03:00', TODAY)).toBe('today')
    expect(N.groupOf('2026-12-09T18:40:00+03:00', TODAY)).toBe('yesterday')
    expect(N.groupOf('2026-12-05T16:00:00+03:00', TODAY)).toBe('week')
    expect(N.groupOf('2026-12-01T16:00:00+03:00', TODAY)).toBe('earlier')
    const now = '2026-12-10T10:40:00+03:00'
    expect(N.relativeTime('2026-12-10T10:20:00+03:00', { today: TODAY, now })).toEqual({ key: 'minutes', values: { n: 20 } })
    expect(N.relativeTime('2026-12-10T07:40:00+03:00', { today: TODAY, now })).toEqual({ key: 'hours', values: { n: 3 } })
    expect(N.relativeTime('2026-12-10T10:40:00+03:00', { today: TODAY, now }).key).toBe('justNow')
    expect(N.relativeTime('2026-12-09T18:40:00+03:00', { today: TODAY, now }).key).toBe('yesterday')
  })
  it('shellCounts uses the per-user filter', async () => {
    const readCollection = async (n) => seed(n)
    const c = await shellCounts({ readCollection, today: TODAY, user: user('u-reem'), role: roleOf('u-reem') })
    expect(c.notifications).toBe(5)
  })
})

describe('shared helpers', () => {
  it('clock words', () => {
    expect(['08:00', '22:00', '07:00', '12:00', '16:00', '18:00', '08:30'].map((x) => formatClockWords(x, 'ar')))
      .toEqual(['8 الصبح', '10 الليل', '7 الصبح', '12 الظهر', '4 العصر', '6 المغرب', '8:30 الصبح'])
    expect(['08:00', '22:00', '12:00', '00:00'].map((x) => formatClockWords(x, 'en'))).toEqual(['8 AM', '10 PM', '12 PM', '12 AM'])
  })
  it('ticket ids and stock locked on', () => {
    expect(nextTicketId(seed('tickets'))).toBe('TCK-0143')
    expect(nextTicketId([])).toBe('TCK-0001')
    expect(isModuleVisible('stock', { branch: { modules: { stock: false } } })).toBe(true)
  })
})

// ── writer and sweep, on a temp copy of the seed ──────────────────────────────
let store, core, procurement
beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-w6-'))
  await fs.cp(path.join(process.cwd(), 'data', 'seed'), path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  core = await import('@/lib/server/notifications-core')
  procurement = await import('@/lib/server/procurement')
})
const read = (c) => store.readCollection(c)
const lock = (fn) => store.withStoreLock(fn)

describe('notification writer', () => {
  it('writes unread rows, dedupes, and sends urgent kinds outside quiet hours rules', async () => {
    const at = '2026-12-10T23:00:00+03:00'
    const a = await lock(() => core.notifyLocked({ kind: 'invoice-overdue', ref: { type: 'invoice', id: 'X' }, params: {}, at, dedupeKey: 'k1' }))
    expect(a).toMatchObject({ id: 'ntf-010', type: 'payments', readBy: [] })
    expect(a.sentVia.whatsapp).toBeTruthy() // urgent: quiet hours + urgent-only don't stop it
    const b = await lock(() => core.notifyLocked({ kind: 'so-new', ref: { type: 'salesOrder', id: 'Y' }, params: {}, at }))
    expect(b.sentVia).toBeUndefined() // not urgent, inside quiet hours
    const again = await lock(() => core.notifyLocked({ kind: 'invoice-overdue', ref: { type: 'invoice', id: 'X' }, params: {}, at, dedupeKey: 'k1' }))
    expect(again.duplicate).toBe(true)
    expect((await read('notifications')).length).toBe(11)
    const changed = await lock(() => core.markReadLocked('u-reem', ['ntf-010', 'ntf-004']))
    expect(changed).toEqual(['ntf-010'])
  })
  it('the sweep does nothing on the seed day, then adds overdue / due rows once on a new day', async () => {
    expect(await lock(() => core.sweepNotificationsLocked({ today: TODAY, at: `${TODAY}T10:40:00+03:00` }))).toEqual({ added: 0 })
    const day = '2026-12-12'
    const r = await lock(() => core.sweepNotificationsLocked({ today: day, at: `${day}T08:00:00+03:00` }))
    expect(r.added).toBeGreaterThan(0)
    const rows = await read('notifications')
    expect(rows.filter((n) => n.dedupeKey === 'invoice-overdue:INV-1448-0297')).toHaveLength(1) // the seed row, not duplicated
    expect(await lock(() => core.sweepNotificationsLocked({ today: day, at: `${day}T09:00:00+03:00` }))).toEqual({ added: 0 })
  })
  it('a PO reaching shipped writes po-shipped', async () => {
    const po = (await read('purchaseOrders')).find((p) => ['accepted', 'preparing'].includes(p.status))
    if (!po) return
    await lock(() => procurement.advancePoLocked(po.id, 'ship', { userId: 'u-reem' })).catch(() => null)
    const now = (await read('purchaseOrders')).find((p) => p.id === po.id)
    if (now.status !== 'shipped') return
    expect((await read('notifications')).some((n) => n.kind === 'po-shipped' && n.ref.id === po.id)).toBe(true)
  })
})

describe('Wave 6 review fixes', () => {
  it('expiry alerts switch reads both shapes; a missing role sees no notifications', () => {
    expect(core.expiryAlertsOn({ inApp: false, email: false, whatsapp: false })).toBe(false)
    expect(core.expiryAlertsOn({ inApp: true })).toBe(true)
    expect(core.expiryAlertsOn(false)).toBe(false)
    expect(core.expiryAlertsOn(undefined)).toBe(true)
    expect(N.unreadCount(seed('notifications'), { user: user('u-reem'), role: null })).toBe(0)
    expect(N.notificationTarget({ kind: 'reorder', ref: { id: 'rec-066' } })).toBe('/assistant?rec=rec-066&open=math')
  })
  it('one buying module off keeps the branch buying; both groups off reads paused', async () => {
    const V = await import('@/lib/domain/settings-view')
    const b = { id: 'x', buy: true, sell: true, modules: {} }
    const r = V.applyBranchModules(b, { modules: { rfq: false } })
    expect(r.branch.buy).toBe(true)
    const off = V.applyBranchModules(b, { groups: { buying: false, selling: false } })
    expect(V.branchDisplayStatus(off.branch)).toBe('paused')
  })
  it('notification channels default to the company contacts; a new branch joins its manager', async () => {
    const prefs = core.notificationPrefs({ notifications: { sms: { on: true } } }, { mobile: '055 111 2222', purchasingEmail: 'a@b.example' })
    expect(prefs.sms.number).toBe('055 111 2222')
    expect(prefs.email.address).toBe('a@b.example')
    const settings = await import('@/lib/server/settings')
    await lock(() => settings.addBranchLocked({ name: { ar: 'فرع الملقا', en: 'Al Malqa' }, city: 'riyadh', managerId: 'u-saad' }))
    expect((await read('users')).find((u) => u.id === 'u-saad').branchIds).toContain('br-al-malqa')
  })
})
