import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { visibleNotifications } from '@/lib/domain/notifications'
import * as V from '@/lib/domain/notifications-view'

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))

const require = createRequire(import.meta.url)
const seed = (n) => require(`../../data/seed/${n}.json`)
const TODAY = '2026-12-10'
const NOW = '2026-12-10T10:40:00+03:00'
const users = seed('users')
const roles = seed('roles')
const user = (id) => users.find((u) => u.id === id)
const roleOf = (id) => roles.find((r) => r.id === user(id).roleId)
const strip = (s) => String(s).replace(/[⁦-⁩‎]/g, '')

const byId = (rows) => new Map(rows.map((r) => [r.id, r]))
const P = byId(seed('providers'))
const PR = byId(seed('products'))
const SO = byId(seed('salesOrders'))
const INV = byId(seed('invoices'))
const B = byId(seed('org').branches)
const ctxFor = (locale) => ({
  locale, today: TODAY, now: NOW, userId: 'u-reem',
  money: (h) => `${(h / 100).toFixed(2)}`,
  names: {
    provider: (id) => P.get(id)?.name[locale], product: (id) => PR.get(id)?.name[locale], branch: (id) => B.get(id)?.name[locale],
    salesOrder: (id) => SO.get(id), invoice: (id) => INV.get(id),
  },
  fmt: { time: () => 'T', weekday: () => 'W', date: () => 'D' },
})
const rows = seed('notifications')
const row = (id) => rows.find((n) => n.id === id)

describe('notifications view', () => {
  it('row text resolves seed names (map §3.1 "Copy rendered from the seed")', () => {
    const ar = ctxFor('ar')
    const po = V.rowText(row('ntf-009'), ar)
    expect(strip(po.title.values.poId)).toBe('PO-1448-125')
    expect(po.body.values).toMatchObject({ provider: 'شركة الواحة للمستلزمات', items: 3, branch: 'فرع النخيل', when: { $t: 'kinds.po-shipped.today' } })
    expect(V.rowText(row('ntf-009'), ctxFor('en')).body.values.branch).toBe('Al Nakheel')
    const so = V.rowText(row('ntf-008'), ar)
    expect(so.body.key).toBe('kinds.so-new.bodyMulti_proposed')
    expect(so.body.values).toMatchObject({ buyer: 'مجمع الشفاء الطبي', qty: '90', lines: 2, amount: '1842.30' })
    expect(V.rowText(row('ntf-005'), ar).body.values).toMatchObject({ days: 9, qty: '160' })
    expect(V.rowText(row('ntf-002'), ar).body.values.days).toBe(2)
    expect(V.rowText(row('ntf-002'), ar).title.values.branch).toBe('فرع العليا')
    expect(V.rowText(row('ntf-003'), ar).title.values.days).toBe(10)
    expect(V.rowText(row('ntf-001'), ar).title.values.days).toBe(3)
    const pay = V.rowText(row('ntf-006'), ar)
    expect(strip(pay.body.values.invoiceId)).toBe('INV-1448-0312')
    expect(pay.body.values.amount).toBe('634.80')
    expect(strip(V.rowText(row('ntf-004'), ar).body.values.pct)).toBe('6%')
  })

  it('rows: targets, unread, groups and time', () => {
    const ctx = ctxFor('ar')
    const vis = visibleNotifications(rows, { user: user('u-reem'), role: roleOf('u-reem') })
    const view = vis.map((n) => V.viewRow(n, ctx))
    expect(view.map((r) => r.id)).toEqual(['ntf-009', 'ntf-008', 'ntf-007', 'ntf-006', 'ntf-005', 'ntf-004', 'ntf-003', 'ntf-002', 'ntf-001'])
    expect(view.filter((r) => r.unread).length).toBe(5)
    expect(V.groupRows(view, TODAY).map((g) => [g.key, g.rows.length])).toEqual([['today', 4], ['yesterday', 3], ['week', 2]])
    expect(view[0].time).toEqual({ key: 'time.minutes', values: { n: 20 } })
    expect(view[1].time).toEqual({ key: 'time.hours', values: { n: 1 } })
    expect(view[4].time).toEqual({ key: 'time.yesterday', values: { time: 'T' } })
    expect(view[7].time).toEqual({ key: 'time.weekday', values: { weekday: 'W', time: 'T' } })
    expect(view[7].target).toBe('/stock/products/prd-gauze')
  })

  it('tab counts match map §3.1 (Stock: 2 new of 3, data wins)', () => {
    const vis = visibleNotifications(rows, { user: user('u-reem'), role: roleOf('u-reem') })
    expect(V.tabCounts(vis, 'u-reem')).toEqual({
      all: { unread: 5, total: 9 }, orders: { unread: 2, total: 3 }, stock: { unread: 2, total: 3 }, payments: { unread: 1, total: 3 },
    })
    expect(V.idsForTab(vis, 'payments')).toEqual(['ntf-006', 'ntf-003', 'ntf-001'])
    expect(V.idsForTab(vis, 'all').length).toBe(9)
    expect(V.NOTIFICATION_TAB_ROUTES.map((r) => r.href)).toEqual(['/notifications', '/notifications/orders', '/notifications/stock', '/notifications/payments'])
  })

  it('channels view and quiet hours from the prefs', () => {
    const prefs = seed('settings').notifications
    const v = V.channelsView(prefs, { locale: 'ar', org: seed('org') })
    expect(v.rows.map((r) => [r.key, r.on])).toEqual([['inApp', true], ['whatsapp', true], ['sms', false], ['email', true]])
    expect(v.rows[1].detail.key).toBe('channels.urgentOnly')
    expect(v.rows[2].detail.key).toBe('channels.smsOff')
    expect(v.rows[3].detail.values.time).toBe('8 الصبح')
    expect(v.quiet).toEqual({ from: '10 الليل', to: '7 الصبح' })
    expect(V.channelsView({ ...prefs, quietHours: { on: false } }, { locale: 'en' }).quiet).toBeNull()
  })

  it('settings merge validates channels and summary', () => {
    const prefs = seed('settings').notifications
    const org = seed('org')
    const ok = V.mergeNotificationSettings({ types: { orders: false }, sms: { on: true }, email: { on: true, summary: 'instant' }, quietHours: { on: false } }, prefs, org)
    expect(ok.value).toMatchObject({ types: { orders: false, stock: true }, sms: { on: true, number: '055 000 7721' }, email: { summary: 'instant' }, quietHours: { on: false, from: '22:00' } })
    expect(V.mergeNotificationSettings({ email: { on: true, summary: 'weekly' } }, prefs, org).error).toBe('summaryInvalid')
    expect(V.mergeNotificationSettings({ sms: { on: 'yes' } }, prefs, org).error).toBe('channelsInvalid')
    expect(V.mergeNotificationSettings({ sms: { on: true } }, { ...prefs, sms: { on: false, number: '12' } }, {}).error).toBe('mobileInvalid')
    expect(V.mergeNotificationSettings({ email: { on: true } }, { ...prefs, email: { on: false } }, {}).error).toBe('emailInvalid')
  })
})

// ── actions, on a temp copy of the seed ──────────────────────────────
let store
const post = async (name, body) => {
  const { POST } = await import(`@/app/api/actions/notifications/${name}/route.js`)
  const res = await POST(new Request('http://x/', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))
  return { status: res.status, body: await res.json() }
}
const asUser = (id) => store.updateCollection('settings', (s) => ({ ...s, currentUserId: id }))

beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-ntf-'))
  await fs.cp(path.join(process.cwd(), 'data', 'seed'), path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
})

describe('notification actions', () => {
  it('read marks one row for the session user only and returns the new count', async () => {
    const r = await post('read', { id: 'ntf-009' })
    expect(r.body).toMatchObject({ ok: true, id: 'ntf-009', unread: 4 })
    const n = (await store.readCollection('notifications')).find((x) => x.id === 'ntf-009')
    expect(n.readBy).toEqual(['u-reem'])
    expect((await post('read', { id: 'ntf-999' })).status).toBe(404)
    // u-noura (stock, Nakheel) can't see the so-new row → 404, as if missing
    await asUser('u-noura')
    const hidden = await post('read', { id: 'ntf-008' })
    expect(hidden).toMatchObject({ status: 404, body: { error: 'notificationNotFound' } })
  })

  it('mark-all-read per tab, then all; bad tab → 400', async () => {
    const a = await post('mark-all-read', { tab: 'stock' })
    expect(a.body).toMatchObject({ ok: true, marked: 2, total: 3, unread: 0 })
    const b = await post('mark-all-read', {})
    expect(b.body).toMatchObject({ marked: 3, total: 9 })
    const rows = await store.readCollection('notifications')
    expect(rows.every((n) => n.readBy.includes('u-reem'))).toBe(true)
    expect(rows.find((n) => n.id === 'ntf-009').readBy).toEqual(['u-reem'])
    expect((await post('mark-all-read', { tab: 'nope' })).body.error).toBe('tabInvalid')
  })

  it('settings: admins save, others get 403', async () => {
    const r = await post('settings', { types: { orders: true, stock: true, payments: false, assistant: true }, whatsapp: { on: false, urgentOnly: true }, sms: { on: true }, email: { on: true, summary: 'daily' }, quietHours: { on: false } })
    expect(r.body.ok).toBe(true)
    const s = (await store.readCollection('settings')).notifications
    expect(s).toMatchObject({ types: { payments: false }, whatsapp: { on: false, number: '055 000 7721' }, sms: { on: true }, quietHours: { on: false, from: '22:00', to: '07:00' } })
    expect((await post('settings', { email: { on: true, summary: 'hourly' } })).body.error).toBe('summaryInvalid')
    await asUser('u-nouf')
    expect((await post('settings', { sms: { on: false } })).status).toBe(403)
  })
})

describe('messages', () => {
  it('every seed row, time and channel message formats in AR and EN', async () => {
    const { createTranslator } = await import('use-intl')
    for (const locale of ['ar', 'en']) {
      const messages = { notifications: require(`../../messages/${locale}/notifications.json`) }
      const t = createTranslator({ locale, messages, namespace: 'notifications', onError: (e) => { throw e } })
      const tx = (m) => t(m.key, Object.fromEntries(Object.entries(m.values ?? {}).map(([k, v]) => [k, v?.$t ? tx({ key: v.$t, values: v.values }) : v])))
      const ctx = ctxFor(locale)
      for (const n of rows) {
        const r = V.viewRow(n, ctx)
        for (const m of [r.title, r.body, r.time]) expect(tx(m)).not.toMatch(/[{}]|kinds\./)
      }
      for (const c of V.channelsView(seed('settings').notifications, { locale, org: seed('org') }).rows) expect(tx(c.detail)).toBeTruthy()
      expect(t('list.count', { unread: 0, total: 9 })).toBe(locale === 'ar' ? 'ما فيه جديد · 9 إشعارات' : 'Nothing new · 9 notifications')
      expect(t('list.count', { unread: 5, total: 9 })).toBe(locale === 'ar' ? '5 جديدة من 9' : '5 new of 9')
    }
    const ar = createTranslator({ locale: 'ar', messages: { n: require('../../messages/ar/notifications.json') }, namespace: 'n' })
    expect(strip(ar(V.rowText(row('ntf-009'), ctxFor('ar')).title.key, V.rowText(row('ntf-009'), ctxFor('ar')).title.values))).toBe('أمر الشراء PO-1448-125 انشحن')
  })
})
