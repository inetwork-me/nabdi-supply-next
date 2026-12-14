/**
 * Notifications page: pure view helpers (WAVE6_SCREEN_MAP §3). Unit-tested.
 *
 * Messages are returned as { key, values } for t() in the `notifications` namespace. A value may itself be a message
 * ({ $t: key, values }) that the client resolves first (e.g. po-shipped's {when}). Names and money arrive already
 * resolved for the locale through `ctx.names` / `ctx.money`, so this file stays free of IO.
 */
import { KINDS, NOTIFICATION_TABS, groupOf, isUnread, notificationTab, notificationTarget, relativeTime } from './notifications'
import { daysBetween, formatClockWords, formatNumber } from '@/lib/format'
import { ltr } from './ids'

/** Tab key → route (sub-routes, not ?tab=). */
export const TAB_HREF = { all: '/notifications', orders: '/notifications/orders', stock: '/notifications/stock', payments: '/notifications/payments' }
export const NOTIFICATION_TAB_ROUTES = NOTIFICATION_TABS.map((key) => ({ key, href: TAB_HREF[key] }))
export const MARKABLE_TABS = ['orders', 'stock', 'payments']

/** Group keys in display order → message key under list.groups. */
export const GROUPS = ['today', 'yesterday', 'week', 'earlier']
export const GROUP_LABEL = { today: 'today', yesterday: 'yesterday', week: 'thisWeek', earlier: 'earlier_proposed' }

export const inTab = (n, tab) => !tab || tab === 'all' || notificationTab(n.kind) === tab

/** [{ key, rows }] in GROUPS order; empty groups dropped. Rows keep their order (newest first). */
export function groupRows(rows, today) {
  const by = new Map(GROUPS.map((g) => [g, []]))
  for (const r of rows) by.get(r.group ?? groupOf(r.at, today)).push(r)
  return GROUPS.filter((g) => by.get(g).length).map((g) => ({ key: g, rows: by.get(g) }))
}

/** Per-tab { unread, total } over the rows the user sees. */
export function tabCounts(visible, userId) {
  const out = Object.fromEntries(NOTIFICATION_TABS.map((k) => [k, { unread: 0, total: 0 }]))
  for (const n of visible) {
    const u = isUnread(n, userId) ? 1 : 0
    for (const k of ['all', notificationTab(n.kind)]) {
      out[k].total++
      out[k].unread += u
    }
  }
  return out
}

/** EN branch names drop the trailing " branch" ("Al Nakheel"); AR keeps «فرع النخيل» (map §3.M notes). */
export function branchWord(name, locale) {
  const s = String(name ?? '')
  return locale === 'ar' ? s : s.replace(/\s+branch$/i, '')
}

const msg = (key, values = {}) => ({ key, values })
const sub = (key, values = {}) => ({ $t: key, values })
const floorDays = (v) => Math.max(0, Math.floor(Number(v) || 0))

/**
 * Title + body for one row. ctx: { locale, today, money(h), names: { provider(id), product(id), branch(id),
 * salesOrder(id) → {lines, buyerProviderId} | null, invoice(id) → {number, dueAt} | null } }.
 */
export function rowText(n, ctx) {
  const { locale, today, money, names } = ctx
  const p = n.params ?? {}
  const id = n.ref?.id
  const k = (x) => `kinds.${n.kind}.${x}`
  const L = (s) => ltr(s ?? '')
  switch (n.kind) {
    case 'po-shipped': {
      const exp = p.expectedAt ? daysBetween(today, p.expectedAt) : null
      const when = exp === 0 || exp == null ? sub(k('today')) : exp === 1 ? sub(k('tomorrow')) : sub(k('onDate_proposed'), { date: ctx.date?.(p.expectedAt) ?? p.expectedAt })
      return {
        title: msg(k('title'), { poId: L(id) }),
        body: msg(k('body'), { provider: names.provider(p.providerId), items: Number(p.lineCount) || 0, branch: branchWord(names.branch(p.branchId ?? n.branchId), locale), when }),
      }
    }
    case 'so-new': {
      const so = names.salesOrder?.(id)
      const lines = so?.lines ?? []
      const count = Number(p.lineCount ?? lines.length) || 0
      const qty = p.qty ?? lines.reduce((s, l) => s + (l.qty || 0), 0)
      const buyer = names.provider(p.buyerProviderId ?? so?.buyerProviderId)
      const total = p.totalHalalas ?? lines.reduce((s, l) => s + (l.qty || 0) * (l.priceHalalas || 0), 0)
      const body = count > 1
        ? msg(k('bodyMulti_proposed'), { buyer, qty: formatNumber(qty), lines: count, amount: money(total) })
        : msg(k('body'), { buyer, qty: formatNumber(qty), product: names.product(p.productId ?? lines[0]?.productId) })
      return { title: msg(k('title'), { soId: L(id) }), body }
    }
    case 'batch-expiring':
      return {
        title: msg(k('title')),
        body: msg(k('body'), { product: names.product(p.productId), batchNo: L(id), days: floorDays(p.days), qty: formatNumber(p.qty) }),
      }
    case 'payment-received': {
      const inv = names.invoice?.(p.invoiceId)
      return { title: msg(k('title')), body: msg(k('body'), { party: names.provider(p.providerId), amount: money(p.amountHalalas), invoiceId: L(inv?.number ?? p.invoiceId) }) }
    }
    case 'payment-confirmed': {
      const inv = names.invoice?.(p.invoiceId)
      return { title: msg(k('title_proposed')), body: msg(k('body_proposed'), { amount: money(p.amountHalalas), invoiceId: L(inv?.number ?? p.invoiceId) }) }
    }
    case 'reorder':
      return { title: msg(k('title')), body: msg(k('body'), { product: names.product(p.productId), days: floorDays(p.coverDays), qty: formatNumber(p.qty) }) }
    case 'rfq-offer': {
      const pct = Number(p.underMarketPct) || 0
      return {
        title: msg(k('title'), { rfqId: L(p.rfqId ?? id) }),
        body: msg(k(pct >= 0 ? 'body' : 'bodyAbove_proposed'), { provider: names.provider(p.providerId), price: money(p.priceHalalas), pct: L(`${formatNumber(Math.abs(pct))}%`) }),
      }
    }
    case 'invoice-overdue': {
      const inv = names.invoice?.(id)
      const days = inv?.dueAt ? Math.max(1, daysBetween(inv.dueAt, today)) : floorDays(p.days)
      return { title: msg(k('title'), { days }), body: msg(k('body'), { party: names.provider(p.providerId), invoiceId: L(inv?.number ?? id), amount: money(p.amountHalalas) }) }
    }
    case 'low-stock':
      return {
        title: msg(k('title'), { branch: branchWord(names.branch(p.branchId ?? n.branchId), locale) }),
        body: msg(k('body'), { product: names.product(p.productId ?? id), qty: formatNumber(p.qty), days: floorDays(p.coverDays) }),
      }
    case 'provider-invoice-due': {
      const inv = names.invoice?.(id)
      const due = p.dueAt ?? inv?.dueAt
      return { title: msg(k('title'), { days: due ? Math.max(0, daysBetween(today, due)) : 0 }), body: msg(k('body'), { provider: names.provider(p.providerId), amount: money(p.amountHalalas) }) }
    }
    default:
      return null
  }
}

/**
 * Relative time → message. fmt: { time(at), weekday(at), date(at) } (locale formatters; AR full weekday, EN short).
 */
export function timeText(at, { today, now }, fmt) {
  const r = relativeTime(at, { today, now })
  switch (r.key) {
    case 'justNow': return msg('time.justNow_proposed')
    case 'minutes': return msg('time.minutes', { n: r.values.n })
    case 'hours': return msg('time.hours', { n: r.values.n })
    case 'yesterday': return msg('time.yesterday', { time: fmt.time(at) })
    case 'weekday': return msg('time.weekday', { weekday: fmt.weekday(at), time: fmt.time(at) })
    default: return msg('time.date_proposed', { date: fmt.date(at) })
  }
}

/** One list row for the page. */
export function viewRow(n, ctx) {
  const text = rowText(n, ctx)
  if (!text) return null
  const k = KINDS[n.kind]
  return {
    id: n.id, kind: n.kind, at: n.at, icon: k.icon, tone: k.tone,
    unread: isUnread(n, ctx.userId), group: groupOf(n.at, ctx.today), target: notificationTarget(n),
    title: text.title, body: text.body, time: timeText(n.at, ctx, ctx.fmt),
  }
}

/** Ids to mark for "Mark all as read" on a tab (visible rows already filtered). */
export const idsForTab = (visible, tab) => visible.filter((n) => inTab(n, tab)).map((n) => n.id)

/**
 * The Channels card rows + quiet-hours alert, from notificationPrefs(settings) and org contacts.
 * → { rows: [{ key, icon, label, detail: msg, on }], quiet: null | msg values }.
 */
export function channelsView(prefs, { locale, org = {} } = {}) {
  const wa = prefs.whatsapp ?? {}
  const sms = prefs.sms ?? {}
  const email = prefs.email ?? {}
  const waNumber = ltr(wa.number ?? org.mobile ?? '')
  const rows = [
    { key: 'inApp', icon: 'notification', label: 'channels.inApp', detail: msg('channels.inAppDetail'), on: true },
    { key: 'whatsapp', icon: 'whatsapp', label: 'channels.whatsapp', detail: msg(wa.urgentOnly ? 'channels.urgentOnly' : 'channels.allAlerts_proposed', { number: waNumber }), on: !!wa.on },
    { key: 'sms', icon: 'message', label: 'channels.sms', detail: sms.on ? msg('channels.smsOn_proposed', { number: ltr(sms.number ?? org.mobile ?? '') }) : msg('channels.smsOff'), on: !!sms.on },
    {
      key: 'email', icon: 'sms', label: 'channels.email',
      detail: email.summary === 'instant' ? msg('channels.emailInstant_proposed') : msg('channels.emailDaily', { time: formatClockWords(email.dailyAt ?? '08:00', locale) }),
      on: !!email.on,
    },
  ]
  const q = prefs.quietHours ?? {}
  const quiet = q.on ? { from: formatClockWords(q.from, locale), to: formatClockWords(q.to, locale) } : null
  return { rows, quiet }
}

const bool = (v) => typeof v === 'boolean'
const MOBILE_RE = /^(05\d{8}|9665\d{8})$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const SUMMARIES = ['daily', 'instant']

/**
 * Validate the settings body (map §3.X) against the stored prefs → the merged settings.notifications, or
 * { error } with a message key. Numbers and addresses aren't edited here; they must exist for a channel to be on.
 */
export function mergeNotificationSettings(body, prefs, org = {}) {
  const b = body ?? {}
  const t = b.types ?? {}
  if (!['orders', 'stock', 'payments', 'assistant'].every((k) => t[k] === undefined || bool(t[k]))) return { error: 'invalidBody' }
  for (const c of ['whatsapp', 'sms', 'email', 'quietHours']) if (b[c] != null && (typeof b[c] !== 'object' || !bool(b[c].on))) return { error: 'channelsInvalid' }
  if (b.whatsapp?.urgentOnly !== undefined && !bool(b.whatsapp.urgentOnly)) return { error: 'channelsInvalid' }
  const summary = b.email?.summary ?? prefs.email?.summary ?? 'daily'
  if (!SUMMARIES.includes(summary)) return { error: 'summaryInvalid' }
  const next = {
    ...prefs,
    types: { ...prefs.types, ...Object.fromEntries(Object.entries(t).filter(([k]) => ['orders', 'stock', 'payments', 'assistant'].includes(k))) },
    inApp: true,
    whatsapp: { ...prefs.whatsapp, ...(b.whatsapp ? { on: b.whatsapp.on, ...(bool(b.whatsapp.urgentOnly) ? { urgentOnly: b.whatsapp.urgentOnly } : {}) } : {}) },
    sms: { ...prefs.sms, ...(b.sms ? { on: b.sms.on } : {}) },
    email: { ...prefs.email, ...(b.email ? { on: b.email.on } : {}), summary },
    quietHours: { ...prefs.quietHours, ...(b.quietHours ? { on: b.quietHours.on } : {}) },
  }
  const digits = (s) => String(s ?? '').replace(/\D/g, '')
  if (next.whatsapp.on && !MOBILE_RE.test(digits(next.whatsapp.number ?? org.mobile))) return { error: 'mobileInvalid' }
  if (next.sms.on && !MOBILE_RE.test(digits(next.sms.number ?? org.mobile))) return { error: 'mobileInvalid' }
  if (next.email.on && !EMAIL_RE.test(String(next.email.address ?? org.purchasingEmail ?? ''))) return { error: 'emailInvalid' }
  return { value: next }
}
