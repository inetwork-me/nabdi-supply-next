'use client'

// My listings client helpers: URL state (filters, page and the overlays live in the URL), formatters bound to the
// locale and the listings messages, and the status writes (pause / resume / end / publish draft / delete draft).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { dateTwin, formatNumber, pick } from '@/lib/format'
import { formatMoney, formatPercent } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { notify } from '@/components/nabdi/notify'

/** Query keys that open overlays: changing them keeps the page number. */
const OVERLAY = new Set(['sheet', 'listing', 'product', 'batch', 'rec', 'pause', 'end', 'del'])

/** Query-string state. set(patch): null/''/default removes a key; a filter change resets the page. */
export function useListingsQuery(defaults = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const get = React.useCallback((k) => sp.get(k) ?? defaults[k] ?? 'all', [sp, defaults])
  const build = React.useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '' || String(v) === String(defaults[k] ?? 'all') || (k === 'page' && Number(v) <= 1)) next.delete(k)
        else next.set(k, String(v))
      }
      if (!Object.keys(patch).some((k) => k === 'page' || OVERLAY.has(k))) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = React.useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  /** Clear the filters, keep any open overlay. */
  const clear = React.useCallback(() => {
    const next = new URLSearchParams()
    for (const [k, v] of sp.entries()) if (OVERLAY.has(k)) next.set(k, v)
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }, [router, pathname, sp])
  const closeOverlays = React.useCallback(() => set(Object.fromEntries([...OVERLAY].map((k) => [k, null]))), [set])
  return { get, set, clear, closeOverlays, hrefFor: build, sp }
}

/** Formatters for cells, stats, the detail and the sheets. */
export function useListingsFormat(branches = []) {
  const locale = useLocale()
  const t = useTranslations('listings')
  return React.useMemo(() => {
    const byId = Object.fromEntries(branches.map((b) => [b.id, b]))
    return {
      locale,
      t,
      n: (v) => formatNumber(v),
      pick: (v) => pick(v, locale),
      /** Unit for a quantity: boxes take the plural forms of `units.box` («3 علب», «380 علبة»); other units as stored. */
      unit: (u, qty) => (!u || u.en === 'box' ? t('units.box', { count: qty }) : unitLabel(u, qty, locale)),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      /** Price without the currency («17.50»), as in the summary labels «(380 × 17.50)». */
      price: (h) => formatMoney(h, locale, { decimals: true, currency: false }),
      pct: (v, d = 1) => formatPercent(v, { decimals: d, locale }),
      signed: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatNumber(Math.abs(v))}`,
      signedPct: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`,
      hijri: (iso) => dateTwin(iso, locale).hijri,
      hijriNum: (iso) => dateTwin(iso, locale, { style: 'numeric' }).hijri,
      branch: (id) => pick(byId[id]?.name, locale),
      status: (key) => t(`status.${key}`),
    }
  }, [locale, t, branches])
}

/** Error text for an action failure: the module's sheet errors, then common, then the generic one. */
export function useActionError() {
  const tc = useTranslations('common')
  return React.useCallback((code) => (tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')), [tc])
}

/** Published toast (map §3.8) with «شوف العرض» → the listing. */
export function usePublishedToast() {
  const t = useTranslations('listings')
  const router = useRouter()
  return React.useCallback(
    ({ id, qty, unit, product }) =>
      notify.success(t('toasts.published', { qty: formatNumber(qty), unit, product }), {
        description: t('toasts.publishedBody'),
        action: { label: t('actions.viewListing'), onClick: () => router.push(`/listings/${id}`) },
      }),
    [t, router],
  )
}

/**
 * Status writes. Each resolves true on success. `after` (optional) = where to go afterwards; otherwise refresh.
 * row = a list row (id, name, unit, qtyListed).
 */
export function useListingActions() {
  const t = useTranslations('listings')
  const locale = useLocale()
  const router = useRouter()
  const errorText = useActionError()
  const published = usePublishedToast()
  const run = React.useCallback(
    async (row, status, { toast, after } = {}) => {
      try {
        const res = await postAction('/api/actions/listings/status', { id: row.id, status })
        toast(res)
        if (after) router.push(after)
        router.refresh()
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return false
      }
    },
    [router, errorText],
  )
  const name = React.useCallback((row) => pick(row.name, locale), [locale])
  return {
    pause: (row, opts) => run(row, 'paused', { ...opts, toast: () => notify.success(t('toasts.paused_proposed', { product: name(row) }), { description: t('toasts.pausedBody_proposed') }) }),
    resume: (row, opts) => run(row, 'active', { ...opts, toast: () => notify.success(t('toasts.resumed_proposed', { product: name(row) })) }),
    end: (row, opts) => run(row, 'ended', { ...opts, toast: () => notify.success(t('toasts.ended_proposed', { product: name(row) })) }),
    deleteDraft: (row, opts) => run(row, 'deleted', { ...opts, toast: () => notify.success(t('toasts.draftDeleted_proposed')) }),
    publish: (row, opts) =>
      run(row, 'active', {
        ...opts,
        toast: (res) => published({ id: row.id, qty: res.qty ?? row.qtyListed, unit: !row.unit || row.unit.en === 'box' ? t('units.box', { count: res.qty ?? row.qtyListed }) : unitLabel(row.unit, res.qty ?? row.qtyListed, locale), product: name(row) }),
      }),
  }
}
