import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { notificationPrefs } from './notifications-core'
import { visibleNotifications } from '@/lib/domain/notifications'
import { isModuleVisible } from '@/lib/domain/visibility'
import { channelsView, inTab, tabCounts, viewRow } from '@/lib/domain/notifications-view'
import { dateTwin, formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { clockNow } from '@/lib/domain/clock'

/**
 * Notifications page read (WAVE6_SCREEN_MAP §3.X): the session user's visible rows for one tab, with names resolved
 * for the locale and the text as message keys + values; per-tab counts; the Channels card; the settings sheet form.
 * The writer and the daily sweep are the lead's (notifications-core); getSession() already ran the sweep.
 */

const byId = (rows) => new Map((rows ?? []).map((r) => [r.id, r]))

/** "Now" of the demo clock: settings.today + settings.now (10:40), so relative times match the designed frames. */
const nowOf = (settings) => clockNow({ now: '12:00', ...settings })

export async function notificationsPage({ tab = 'all', locale = 'ar' } = {}) {
  const session = await getSession()
  const { user, role, org, settings, branch } = session
  const [rows, providers, products, salesOrders, invoices] = await Promise.all([
    readCollection('notifications'),
    readCollection('providers'),
    readCollection('products'),
    readCollection('salesOrders'),
    readCollection('invoices'),
  ])
  const P = byId(providers)
  const PR = byId(products)
  const SO = byId(salesOrders)
  const INV = byId(invoices)
  const B = byId(org.branches)
  const today = settings.today
  const weekday = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { weekday: locale === 'ar' ? 'long' : 'short', timeZone: 'Asia/Riyadh' })
  const ctx = {
    locale, today, now: nowOf(settings), userId: user?.id,
    money: (h) => formatMoney(Number(h) || 0, locale, { decimals: true }),
    date: (iso) => dateTwin(String(iso).slice(0, 10), locale, { year: false }).hijri,
    names: {
      provider: (id) => pick(P.get(id)?.name, locale) || '—',
      product: (id) => pick(PR.get(id)?.name, locale) || '—',
      branch: (id) => pick(B.get(id)?.name, locale) || '—',
      salesOrder: (id) => SO.get(id) ?? null,
      invoice: (id) => INV.get(id) ?? null,
    },
    fmt: {
      time: (at) => formatTime(at, locale),
      weekday: (at) => weekday.format(new Date(at)),
      date: (at) => dateTwin(String(at).slice(0, 10), locale, { year: true }).hijri,
    },
  }
  const visible = visibleNotifications(rows, { user, role })
  const counts = tabCounts(visible, user?.id)
  const list = visible.filter((n) => inTab(n, tab)).map((n) => viewRow(n, ctx)).filter(Boolean)

  const prefs = notificationPrefs(settings)
  const form = {
    types: { ...prefs.types },
    whatsapp: { on: !!prefs.whatsapp.on, urgentOnly: !!prefs.whatsapp.urgentOnly, number: prefs.whatsapp.number ?? org.mobile ?? '' },
    sms: { on: !!prefs.sms.on, number: prefs.sms.number ?? org.mobile ?? '' },
    email: { on: !!prefs.email.on, address: prefs.email.address ?? org.purchasingEmail ?? '', summary: prefs.email.summary === 'instant' ? 'instant' : 'daily', dailyAt: prefs.email.dailyAt ?? '08:00' },
    quietHours: { on: !!prefs.quietHours.on, from: prefs.quietHours.from, to: prefs.quietHours.to },
  }
  return {
    tab, today,
    rows: list,
    counts,
    channels: channelsView(prefs, { locale, org }),
    settingsForm: form,
    canEditSettings: role?.modules === '*',
    showAssistantType: isModuleVisible('assistant', { role, branch }),
  }
}
