/**
 * Notifications: one table for every kind (decision 64) and the pure rules shared by the sidebar count, the
 * Notifications page and the writer (WAVE6_SCREEN_MAP §3). Unit-tested.
 *
 * A row: { id, at, type (tab), kind, ref {type, id}, params, readBy: userId[], branchId?, dedupeKey? }.
 * Text is never stored: the page builds it from the kind template and the records the ref / params point at.
 */
import { daysBetween } from '@/lib/format'

export const NOTIFICATION_TABS = ['all', 'orders', 'stock', 'payments']

/** kind → tab, module (for role visibility), icon, tone, urgent (bypasses quiet hours and WhatsApp "urgent only"). */
export const KINDS = {
  'po-shipped': { tab: 'orders', module: 'purchase-orders', icon: 'truck-fast', tone: 'primary' },
  'so-new': { tab: 'orders', module: 'sales-orders', icon: 'shopping-cart', tone: 'primary' },
  'rfq-offer': { tab: 'orders', module: 'compare', fallbackModule: 'rfq', icon: 'message-text', tone: 'info' },
  'batch-expiring': { tab: 'stock', module: 'stock', icon: 'timer-1', tone: 'warning', urgent: true },
  'low-stock': { tab: 'stock', module: 'stock', icon: 'box', tone: 'warning', urgent: true },
  reorder: { tab: 'stock', module: 'assistant', icon: 'magic-star', tone: 'primary', type: 'assistant' },
  'payment-received': { tab: 'payments', module: 'invoices', icon: 'tick-circle', tone: 'success' },
  'payment-confirmed': { tab: 'payments', module: 'invoices', icon: 'tick-circle', tone: 'success' },
  'invoice-overdue': { tab: 'payments', module: 'invoices', icon: 'danger', tone: 'destructive', urgent: true },
  'provider-invoice-due': { tab: 'payments', module: 'invoices', icon: 'receipt-2', tone: 'warning', urgent: true },
}

export const URGENT_KINDS = Object.keys(KINDS).filter((k) => KINDS[k].urgent)

/** Which outbound preference type gates a kind (settings.notifications.types). */
export const kindType = (kind) => KINDS[kind]?.type ?? KINDS[kind]?.tab ?? 'orders'
export const notificationTab = (kind) => KINDS[kind]?.tab ?? 'orders'
export const notificationModule = (kind) => KINDS[kind]?.module ?? null

/** Route a row opens. The target page always renders, even when its module is off for the branch. */
export function notificationTarget(n) {
  const id = n.ref?.id
  const p = n.params ?? {}
  const enc = encodeURIComponent
  switch (n.kind) {
    case 'po-shipped': return `/purchase-orders/${enc(id)}`
    case 'so-new': return `/sales-orders/${enc(id)}`
    case 'rfq-offer': return `/compare/${enc(p.rfqId ?? id)}`
    case 'batch-expiring': return `/stock/near-expiry?q=${enc(id)}`
    case 'low-stock': return `/stock/products/${enc(id)}`
    case 'reorder': return `/assistant?rec=${enc(id)}&open=math`
    case 'payment-received':
    case 'payment-confirmed': return p.invoiceId ? `/invoices/${enc(p.invoiceId)}` : '/invoices/payments'
    case 'invoice-overdue':
    case 'provider-invoice-due': return `/invoices/${enc(id)}`
    default: return '/notifications'
  }
}

// no role given (undefined) = no restriction (pure checks); a missing role (null) fails closed, like isModuleVisible
const roleHas = (role, module) => {
  if (role === undefined) return true
  if (role === null) return false
  return role.modules === '*' || (Array.isArray(role.modules) && role.modules.includes(module))
}

/**
 * Decision 63: listed when the user's ROLE has the kind's module (a module off only for the branch doesn't hide it)
 * and the row has no branch or the user may use that branch (user.branchIds: null / missing = all).
 */
export function isNotificationVisible(n, { user = null, role } = {}) {
  const k = KINDS[n.kind]
  if (k && !(roleHas(role, k.module) || (k.fallbackModule && roleHas(role, k.fallbackModule)))) return false
  const branchId = n.branchId ?? n.params?.branchId ?? null
  if (branchId && Array.isArray(user?.branchIds) && !user.branchIds.includes(branchId)) return false
  return true
}

/** Unread for this user (readBy); rows not yet migrated fall back to the global read flag. */
export function isUnread(n, userId) {
  // no user (pure checks, tests): unread = read by no one
  if (Array.isArray(n.readBy)) return userId == null ? n.readBy.length === 0 : !n.readBy.includes(userId)
  return !n.read
}

const dayOf = (iso) => String(iso ?? '').slice(0, 10)

/** today | yesterday | week (2–6 days before) | earlier. */
export function groupOf(at, today) {
  const d = daysBetween(dayOf(at), today)
  if (d <= 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d <= 6) return 'week'
  return 'earlier'
}

/**
 * Relative time as { key, values } for t('time.<key>'):
 * justNow · minutes {n} · hours {n} · yesterday {at} · weekday {at} · date {at}. Callers format `at` (time / weekday / date).
 */
export function relativeTime(at, { today, now }) {
  const g = groupOf(at, today)
  if (g === 'today') {
    const mins = Math.floor((Date.parse(now) - Date.parse(at)) / 60000)
    if (mins < 1) return { key: 'justNow', values: {} }
    if (mins < 60) return { key: 'minutes', values: { n: mins } }
    return { key: 'hours', values: { n: Math.floor(mins / 60) } }
  }
  if (g === 'yesterday') return { key: 'yesterday', values: { at } }
  if (g === 'week') return { key: 'weekday', values: { at } }
  return { key: 'date', values: { at } }
}

/** Rows the user sees, newest first. */
export function visibleNotifications(rows = [], ctx = {}) {
  return rows.filter((n) => isNotificationVisible(n, ctx)).sort((a, b) => String(b.at).localeCompare(String(a.at)))
}

/** Unread visible count (sidebar badge, header bell). */
export const unreadCount = (rows = [], { user = null, role } = {}) =>
  rows.filter((n) => isNotificationVisible(n, { user, role }) && isUnread(n, user?.id)).length
