import 'server-only'
import { readCollection, updateCollection } from './store'
import { sendToAddressLocked } from './outbound'
import { KINDS, URGENT_KINDS, kindType, notificationTab } from '@/lib/domain/notifications'
import { invoiceBalance, daysToDue } from '@/lib/domain/invoices'

/**
 * The one notification writer (decision 64). `…Locked` functions run inside withStoreLock.
 * - In-app: the row is always written (readBy [] = unread for everyone), unless a row with the same dedupeKey exists.
 * - Outbound (never app-only, mocked): WhatsApp / SMS / email per settings.notifications (decision 65):
 *   the kind's type must be on; WhatsApp "urgent only" and quiet hours let only urgent kinds through.
 */

/** Settings › Assistant thresholds «تنبيهات الانتهاء»: a boolean, or {inApp, email, whatsapp} (any on = on). */
export const expiryAlertsOn = (a) => (a == null ? true : typeof a === 'boolean' ? a : !!(a.inApp || a.email || a.whatsapp))

/** Days before expiry at which a batch alert goes out once each. */
export const EXPIRY_MILESTONES = [7, 15, 30]

const DEFAULT_PREFS = {
  types: { orders: true, stock: true, payments: true, assistant: true },
  whatsapp: { on: false }, sms: { on: false }, email: { on: false }, quietHours: { on: false, from: '22:00', to: '07:00' },
}

/** settings.notifications with defaults; old seed shapes (sms: false) read as off. */
export function notificationPrefs(settings, org = null) {
  const p = settings?.notifications ?? {}
  const obj = (v) => (v && typeof v === 'object' ? v : { on: !!v })
  return {
    ...DEFAULT_PREFS, ...p,
    types: { ...DEFAULT_PREFS.types, ...(p.types ?? {}) },
    // numbers / address default to the company contacts (Settings › Company)
    whatsapp: { number: org?.whatsapp ?? org?.mobile, ...obj(p.whatsapp) },
    sms: { number: org?.mobile, ...obj(p.sms) },
    email: { address: org?.purchasingEmail, ...obj(p.email) },
    quietHours: { ...DEFAULT_PREFS.quietHours, ...(p.quietHours ?? {}) },
  }
}

const hhmm = (at) => String(at ?? '').slice(11, 16)
/** Inside quiet hours (from–to may cross midnight). */
export function inQuietHours(at, { on, from, to }) {
  if (!on || !from || !to) return false
  const t = hhmm(at)
  return from <= to ? t >= from && t < to : t >= from || t < to
}

/** Channels a kind goes out on at `at` (pure enough to test through the export below). */
export function outboundChannels(kind, at, prefs) {
  if (!prefs.types[kindType(kind)]) return []
  const urgent = URGENT_KINDS.includes(kind)
  if (!urgent && inQuietHours(at, prefs.quietHours)) return []
  const out = []
  if (prefs.whatsapp.on && prefs.whatsapp.number && (urgent || !prefs.whatsapp.urgentOnly)) out.push('whatsapp')
  if (prefs.sms.on && prefs.sms.number) out.push('sms')
  // email: a daily summary gathers the rest; only "instant" sends each one now
  if (prefs.email.on && (prefs.email.address || prefs.email.to) && prefs.email.summary === 'instant') out.push('email')
  return out
}

/**
 * Write one notification. { kind, ref {type,id}, params, at, branchId?, dedupeKey? } → the row (or the existing one
 * when dedupeKey matched, with { duplicate: true }).
 */
export async function notifyLocked({ kind, ref, params = {}, at, branchId = null, dedupeKey = null }) {
  if (!KINDS[kind]) throw new Error(`unknown notification kind ${kind}`)
  const rows = await readCollection('notifications')
  if (dedupeKey) {
    const same = rows.find((r) => r.dedupeKey === dedupeKey)
    if (same) return { ...same, duplicate: true }
  }
  const n = rows.reduce((m, r) => Math.max(m, Number(String(r.id).replace(/\D/g, '')) || 0), 0) + 1
  const row = {
    id: `ntf-${String(n).padStart(3, '0')}`, at, type: notificationTab(kind), kind, ref, params,
    readBy: [], ...(branchId ? { branchId } : {}), ...(dedupeKey ? { dedupeKey } : {}),
  }
  const [settings, org] = await Promise.all([readCollection('settings'), readCollection('org')])
  const prefs = notificationPrefs(settings, org)
  const channels = outboundChannels(kind, at, prefs)
  if (channels.length) {
    const to = { whatsapp: prefs.whatsapp.number, sms: prefs.sms.number, email: prefs.email.address }
    const { sentVia } = await sendToAddressLocked({ to, channels, template: `notification.${kind}`, params, ref, at })
    row.sentVia = sentVia
  }
  await updateCollection('notifications', (all) => [...all, row])
  return row
}

/** Mark rows read for one user (ids null = every row given in `scope`). Returns the ids changed. */
export async function markReadLocked(userId, ids) {
  const want = new Set(ids)
  const changed = []
  await updateCollection('notifications', (rows) => rows.map((r) => {
    if (!want.has(r.id)) return r
    const readBy = Array.isArray(r.readBy) ? r.readBy : []
    if (readBy.includes(userId)) return r
    changed.push(r.id)
    return { ...r, readBy: [...readBy, userId] }
  }))
  return changed
}

/**
 * Lazy daily sweep for the derived kinds (decision 64): runs at most once per business day, from the first read of the
 * day (settings.notificationsSweptOn). The seed sets it to its today, so the demo's Figma rows stay as designed; a new
 * day adds what happened since, once each (dedupe keys):
 *  invoice-overdue      a sales invoice with a balance, past due            invoice-overdue:<id>
 *  provider-invoice-due a purchase invoice due within 3 days, unpaid       provider-invoice-due:<id>
 *  batch-expiring       a live batch crossing 30 / 15 / 7 days to expiry   batch-expiring:<batchId>:<milestone>
 * (crossings are counted since the last sweep, so a day without visits isn't lost and old batches don't flood in).
 */
export async function sweepNotificationsLocked({ today, at }) {
  const settings = await readCollection('settings')
  if (settings.notificationsSweptOn && settings.notificationsSweptOn >= today) return { added: 0 }
  const [invoices, payments, batches] = await Promise.all([readCollection('invoices'), readCollection('payments'), readCollection('batches')])
  let added = 0
  const add = async (args) => { const r = await notifyLocked({ at, ...args }); if (!r.duplicate) added++ }
  for (const inv of invoices) {
    const { balance, pending } = invoiceBalance(inv, payments, { today })
    if (balance <= 0) continue
    const d = daysToDue(inv, today)
    if (d == null) continue
    if (inv.kind === 'sales' && d < 0) {
      await add({ kind: 'invoice-overdue', ref: { type: 'invoice', id: inv.id }, branchId: inv.branchId ?? null, dedupeKey: `invoice-overdue:${inv.id}`, params: { providerId: inv.counterpartyId, days: -d, amountHalalas: balance } })
    } else if (inv.kind === 'purchase' && d >= 0 && d <= 3 && pending <= 0) {
      await add({ kind: 'provider-invoice-due', ref: { type: 'invoice', id: inv.id }, branchId: inv.branchId ?? null, dedupeKey: `provider-invoice-due:${inv.id}`, params: { providerId: inv.counterpartyId, amountHalalas: balance, dueAt: inv.dueAt } })
    }
  }
  const gap = settings.notificationsSweptOn ? Math.max(1, Math.round((Date.parse(today) - Date.parse(settings.notificationsSweptOn)) / 86400000)) : 1
  if (expiryAlertsOn(settings.thresholds?.nearExpiryAlerts)) {
    for (const b of batches) {
      if (!b.expiry || !(b.qtyOnHand > 0) || ['expired', 'written-off', 'sold-out'].includes(b.status)) continue
      const days = Math.round((Date.parse(b.expiry) - Date.parse(today)) / 86400000)
      const m = EXPIRY_MILESTONES.find((x) => days >= 0 && days <= x && days + gap > x)
      if (m == null) continue
      await add({ kind: 'batch-expiring', ref: { type: 'batch', id: b.id }, branchId: b.branchId ?? null, dedupeKey: `batch-expiring:${b.id}:${m}`, params: { productId: b.productId, branchId: b.branchId, days, qty: b.qtyOnHand } })
    }
  }
  await updateCollection('settings', (s) => ({ ...s, notificationsSweptOn: today }))
  return { added }
}
