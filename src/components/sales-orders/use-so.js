'use client'

// Sales orders client helpers: URL state (filters, search, page and the overlays live in the URL), the formatters
// bound to the locale + salesOrders messages, and the write actions (POST → toast → refresh).
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { addDays } from '@/lib/dates'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { hijriMonthYear, riyadhDay, statusMessageKey } from '@/lib/domain/sales-orders-view'
import { notify } from '@/components/nabdi/notify'

const OVERLAYS = ['ship', 'decline', 'cancel', 'print']

/** Query-string state. set(patch): null/''/default removes a key; a filter change resets the page. */
export function useSoQuery(defaults = {}) {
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
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

const NONE = []

/** Formatters for SO cells, KPIs and the detail. */
export function useSoFormat(branches = NONE) {
  const locale = useLocale()
  const t = useTranslations('salesOrders')
  return useMemo(() => {
    const byId = Object.fromEntries(branches.map((b) => [b.id, b]))
    const n = (v) => formatNumber(v)
    /** Unit for a qty: the designed box plural, else the product's own unit. */
    const unit = (u, qty) => (!u || u.en === 'box' ? t('units.box', { count: qty }) : unitLabel(u, qty, locale))
    const hijri = (iso) => (iso ? dateTwin(riyadhDay(iso), locale).hijri : '—')
    const short = (iso) => (iso ? dateTwin(riyadhDay(iso), locale, { style: 'numeric' }).hijri : '—')
    return {
      locale, t, n, unit, hijri, short,
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      time: (at) => formatTime(at, locale),
      month: hijriMonthYear,
      branch: (id) => pick(byId[id]?.name, locale),
      status: (d) => (d.key === 'replyLeft' ? t('status.replyLeft', { hours: d.hours }) : t(`status.${statusMessageKey(d.key)}`)),
      qty: (qty, u) => t('detail.items.qty', { qty: n(qty), unit: unit(u, qty) }),
      /** Products cell: «منتجين · 90 علبة» + «A وB». */
      products: (p) => t('cells.products', { count: p.count, qty: n(p.qty), unit: p.unit ? unit(p.unit, p.qty) : t('units.box', { count: p.qty }) }),
      names: (p) => {
        const names = p.names.map((x) => pick(x, locale))
        if (names.length <= 1) return names[0] ?? ''
        if (names.length === 2) return t('cells.names', { first: names[0], second: names[1] })
        return t('cells.namesMore', { first: names[0], count: names.length - 1 })
      },
      /** «اليوم 9:40 ص» or «3 رجب 1448 9:40 ص» (subtitle `when`). */
      when: (iso, today) => (riyadhDay(iso) === today ? t('detail.today', { time: formatTime(iso, locale) }) : `${hijri(iso)} ${formatTime(iso, locale)}`),
      isToday: (iso, today) => riyadhDay(iso) === today,
      isYesterday: (iso, today) => riyadhDay(iso) === addDays(today, -1),
    }
  }, [locale, t, branches])
}

/** Error text for an action failure: the module's own key, then common, then the generic one. */
export function useErrorText() {
  const t = useTranslations('salesOrders')
  const tc = useTranslations('common')
  return useCallback(
    (code) => {
      if (code === 'notEnough') return t('toasts.notEnough_proposed')
      return tc.has(`errors.${code}`) ? tc(`errors.${code}`) : t('toasts.failed_proposed')
    },
    [t, tc],
  )
}

/**
 * Writes: accept / ready / deliver / cancel / decline / ship. Each POSTs, shows the designed (or _proposed) toast and
 * refreshes; returns the response or null on failure. `buyer` = display name, `dueAt` for the toast date.
 */
export function useSoActions() {
  const t = useTranslations('salesOrders')
  const f = useSoFormat()
  const router = useRouter()
  const errorText = useErrorText()
  const view = useCallback((id) => ({ label: t('actions.viewOrder'), onClick: () => router.push(`/sales-orders/${encodeURIComponent(id)}`) }), [t, router])
  const run = useCallback(
    async (path, body, onOk) => {
      try {
        const res = await postAction(`/api/actions/sales-orders/${path}`, body)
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
      accept: ({ id, buyer, dueAt }, { go = false } = {}) =>
        run('accept', { id }, () => {
          notify.success(t('toasts.accepted', { buyer }), { description: t('toasts.acceptedBody', { date: f.hijri(dueAt) }), action: view(id) })
          if (go) router.push('/sales-orders/in-progress')
        }),
      ready: ({ id, buyer }) => run('ready', { id }, () => notify.success(t('toasts.ready_proposed', { buyer }))),
      deliver: ({ id, buyer }) =>
        run('deliver', { id }, () => notify.success(t('toasts.delivered_proposed', { buyer }), { description: t('toasts.deliveredBody_proposed') })),
      cancel: ({ id, buyer }) =>
        run('cancel', { id }, () => notify.success(t('toasts.cancelled_proposed', { buyer }), { description: t('toasts.cancelledBody_proposed') })),
      decline: ({ id, buyer }, reason) =>
        run('decline', { id, ...reason }, () => {
          notify.success(t('toasts.declined_proposed', { buyer }), { description: t('toasts.declinedBody_proposed') })
          router.push('/sales-orders')
        }),
      ship: ({ id, buyer }, body) =>
        run('ship', { id, ...body }, (res) => {
          notify.success(t('toasts.shipped', { buyer }), { description: t('toasts.shippedBody', { date: f.hijri(res.expectedAt) }), action: view(id) })
          router.push('/sales-orders/in-progress')
        }),
    }),
    [run, t, f, view, router],
  )
}

/** Download a CSV string as a file (Export orders). */
export function downloadCsv(csv, filename) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
