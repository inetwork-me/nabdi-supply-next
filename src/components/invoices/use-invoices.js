'use client'

// Invoices client helpers: URL state (filters, page and the overlays live in the URL), formatters bound to the locale
// + invoices messages, and the writes (POST → designed toast → refresh).
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { ltr } from '@/lib/domain/ids'
import { DEFAULT_PERIOD, methodKey, riyadhDay } from '@/lib/domain/invoices-view'
import { notify } from '@/components/nabdi/notify'

const OVERLAYS = ['send', 'record', 'invoice', 'pay', 'print', 'reminder']
export const LIST_DEFAULTS = { period: DEFAULT_PERIOD }

/** Query-string state. set(patch): null/''/default removes a key; a filter change resets the page. */
export function useInvQuery(defaults = LIST_DEFAULTS) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const get = useCallback((k) => sp.get(k) ?? defaults[k] ?? 'all', [sp, defaults])
  const build = useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '' || String(v) === String(defaults[k] ?? 'all') || (k === 'page' && Number(v) <= 1)) next.delete(k)
        else next.set(k, String(v))
      }
      if (!('page' in patch) && !OVERLAYS.some((k) => k in patch)) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  /** Clear the filters, keep nothing else. */
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Formatters for cells, KPIs, the detail and the overlays. */
export function useInvFormat() {
  const locale = useLocale()
  const t = useTranslations('invoices')
  return useMemo(() => {
    const day = (iso) => riyadhDay(iso)
    return {
      locale, t,
      n: (v) => formatNumber(v),
      ltr: (id) => ltr(id ?? ''),
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: true }),
      signed: (h) => formatMoney(h, locale, { decimals: true, sign: 'always' }),
      /** «29 رجب 1448» */
      hijri: (iso) => (iso ? dateTwin(day(iso), locale).hijri : '—'),
      /** «29/06/1448» */
      short: (iso) => (iso ? dateTwin(day(iso), locale, { style: 'numeric' }).hijri : '—'),
      time: (iso) => formatTime(iso, locale),
      unit: (u, qty) => unitLabel(u, qty, locale),
      method: (m) => t(`methods.${methodKey(m)}`),
      /** Display status → badge text. */
      status: (d) => {
        if (d.key === 'overdue') return t('status.overdue', { days: d.days })
        if (d.key === 'dueSoon') return d.days <= 0 ? t('status.dueToday_proposed') : t('status.dueIn', { days: d.days })
        if (d.key === 'partlyPaid' || d.key === 'notSent') return t(`status.${d.key}_proposed`)
        return t(`status.${d.key}`)
      },
      /** «الواتساب والإيميل» / "WhatsApp and email" from sentVia keys. */
      channelList: (keys) => new Intl.ListFormat(locale, { type: 'conjunction' }).format(keys.map((k) => t(`channels.${k}`))),
    }
  }, [locale, t])
}

/** Error text for an action failure: invoices.errors (designed, then _proposed), then common, then the generic one. */
export function useErrorText() {
  const t = useTranslations('invoices')
  const tc = useTranslations('common')
  return useCallback(
    (code) => {
      if (t.has(`errors.${code}`)) return t(`errors.${code}`)
      if (t.has(`errors.${code}_proposed`)) return t(`errors.${code}_proposed`)
      return tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')
    },
    [t, tc],
  )
}

/**
 * Writes: send / record / pay / confirm. Each POSTs, shows the designed (or _proposed) toast with the dismiss-only
 * «تمام» button (map §2.D-4) and refreshes; resolves the response or null on failure.
 */
export function useInvActions() {
  const f = useInvFormat()
  const { t } = f
  const router = useRouter()
  const errorText = useErrorText()
  const okAction = useMemo(() => ({ label: t('actions.ok'), onClick: () => {} }), [t])
  const run = useCallback(
    async (path, body, onOk) => {
      try {
        const res = await postAction(`/api/actions/invoices/${path}`, body)
        onOk(res)
        router.refresh()
        return res
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return null
      }
    },
    [router, errorText],
  )
  return useMemo(
    () => ({
      send: ({ invoiceId, party, channels, message, reminder }) =>
        run('send', { invoiceId, channels, message, reminder }, (res) => {
          const sent = ['whatsapp', 'sms', 'email'].filter((k) => res.sentVia?.[k])
          if (reminder) {
            notify.success(t('toasts.reminderTitle_proposed', { party }), { description: sent.length ? t('toasts.sentBody', { channels: f.channelList(sent) }) : undefined, action: okAction })
          } else if (!sent.length) {
            notify.success(t('toasts.sentTitle', { party }), { description: t('toasts.sentPrinted_proposed'), action: okAction })
          } else {
            notify.success(t('toasts.sentTitle', { party }), { description: t('toasts.sentBody', { channels: f.channelList(sent) }), action: okAction })
          }
        }),
      record: ({ invoiceId, party, amountHalalas, date, method, ref }) =>
        run('record-payment', { invoiceId, amountHalalas, date, method, ref }, (res) => {
          const amount = f.money(amountHalalas)
          const description = res.balanceHalalas > 0 ? t('toasts.recordedPartial_proposed', { amount, balance: f.money(res.balanceHalalas) }) : t('toasts.recordedBody', { amount })
          notify.success(t('toasts.recordedTitle', { party }), { description, action: okAction })
        }),
      pay: ({ invoiceId, party, amountHalalas, method, date, fromAccount }) =>
        run('pay', { invoiceId, amountHalalas, method, date, fromAccount }, () => {
          const amount = f.money(amountHalalas)
          const description = method === 'mada' ? t('toasts.paidBodyMada_proposed', { amount }) : t('toasts.paidBodyTransfer', { amount })
          notify.success(t('toasts.paidTitle', { party }), { description, action: okAction })
        }),
      confirm: ({ paymentId, number }) =>
        run('confirm-payment', { paymentId }, () => notify.success(t('toasts.confirmed_proposed'), { description: t('toasts.confirmedBody_proposed', { number }), action: okAction })),
    }),
    [run, t, f, okAction],
  )
}
