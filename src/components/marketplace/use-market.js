'use client'

// Marketplace client helpers: URL state (filters, search, page live in the URL), the cell formatters bound to the
// locale and the marketplace messages, error copy, and the cart writes (postAction → router.refresh()).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { dateTwin, formatNumber, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { hijriMonthYear } from '@/lib/domain/market-view'
import { notify } from '@/components/nabdi/notify'

/** Query-string state. set(patch): null/''/default removes a key; any change but `page` resets the page. */
export function useMarketQuery(defaults = {}) {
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
      if (!('page' in patch)) next.delete('page')
      next.delete('state')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = React.useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  const clear = React.useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Search field state that commits to the URL 300 ms after typing stops. */
export function useDebouncedSearch(value, commit) {
  const [text, setText] = React.useState(value ?? '')
  const [seen, setSeen] = React.useState(value ?? '')
  if ((value ?? '') !== seen) {
    setSeen(value ?? '')
    setText(value ?? '')
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const onChange = (e) => {
    const v = typeof e === 'string' ? e : (e?.target?.value ?? '')
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(v.trim()), 300)
  }
  return { value: text, onChange }
}

/** Formatters for the marketplace cells. */
export function useMarketFormat() {
  const locale = useLocale()
  const t = useTranslations('marketplace')
  return React.useMemo(() => {
    const f = {
      locale,
      t,
      n: (v) => formatNumber(v),
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      hijri: (iso) => (iso ? dateTwin(iso, locale).hijri : '—'),
      monthYear: (iso) => hijriMonthYear(iso),
      unit: (u, qty) => unitLabel(u, qty, locale),
      /** «3,200 علبة» / "3,200 boxes". */
      qty: (qty, u) => `${formatNumber(qty)} ${unitLabel(u, qty, locale)}`,
      /** Delivery days inside sentences: AR «خلال يومين» (card copy), EN "2 days". */
      deliverIn: (days) => (locale === 'ar' ? t('card.deliversIn', { days }) : t('product.offers.days', { days })),
    }
    return f
  }, [locale, t])
}

/** Error key → message (marketplace `_proposed` errors, then common.errors). */
export function useMarketError() {
  const t = useTranslations('marketplace')
  const tc = useTranslations('common')
  return React.useCallback(
    (code) => {
      if (t.has(`checkout.errors.${code}_proposed`)) return t(`checkout.errors.${code}_proposed`)
      if (tc.has(`errors.${code}`)) return tc(`errors.${code}`)
      return tc('errors.server')
    },
    [t, tc],
  )
}

const ACTION = '/api/actions/marketplace/cart-line'

/**
 * Cart writes. add(offer, product): adds the offer's minimum to the cart (grid / deal / "Order again"), stays on the
 * page, toast with «شوف السلة» (lead decision Q13). setQty(offerId, qty, product): replaces (0 removes).
 */
export function useCartActions() {
  const f = useMarketFormat()
  const { t } = f
  const router = useRouter()
  const errorText = useMarketError()
  const [busy, setBusy] = React.useState(null)

  const add = React.useCallback(
    async ({ offerId, minQty }, product) => {
      setBusy(offerId)
      try {
        const r = await postAction(ACTION, { offerId, add: minQty ?? 1 })
        const added = Math.max(0, r.qty - (r.asked - (minQty ?? 1)))
        if (r.clamped && r.qty < r.asked) {
          notify.warning(t('cart.qtyClamped_proposed', { available: f.qty(r.qty, product?.unit) }))
        } else {
          notify.success(t('toasts.added_proposed', { qty: f.n(added || minQty), unit: f.unit(product?.unit, added || minQty), product: f.pick(product?.name) }), {
            action: { label: t('toasts.addedAction_proposed'), onClick: () => router.push('/marketplace/cart') },
          })
        }
        router.refresh()
        return r
      } catch (e) {
        notify.error(e.code === 'server' || e.code === 'network' ? t('toasts.failed_proposed') : errorText(e.code))
        router.refresh()
        return null
      } finally {
        setBusy(null)
      }
    },
    [f, t, router, errorText],
  )

  const setQty = React.useCallback(
    async (offerId, qty, product, { quiet = false } = {}) => {
      setBusy(offerId)
      try {
        const r = await postAction(ACTION, { offerId, qty })
        if (qty === 0 && !quiet) notify.success(t('toasts.removed_proposed', { product: f.pick(product?.name) }))
        else if (r.clamped && qty > r.qty) notify.warning(t('cart.qtyClamped_proposed', { available: f.qty(r.qty, product?.unit) }))
        router.refresh()
        return r
      } catch (e) {
        notify.error(e.code === 'server' || e.code === 'network' ? t('toasts.failed_proposed') : errorText(e.code))
        router.refresh()
        return null
      } finally {
        setBusy(null)
      }
    },
    [f, t, router, errorText],
  )

  return { add, setQty, busy }
}
