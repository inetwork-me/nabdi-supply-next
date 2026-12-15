'use client'

// Stock module client helpers: URL state (tabs/filters/search/page live in the URL) and the cell formatters.
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'

/** Read and update the query string. set(patch): null/''/default removes a key; any change but `page` resets the page. */
export function useStockQuery(defaults = {}) {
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
      if (!('page' in patch)) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, active: [...sp.keys()].some((k) => k !== 'page') }
}

/** Formatters bound to the locale and the stock messages. */
export function useStockFormat(branches = []) {
  const locale = useLocale()
  const t = useTranslations('stock')
  return useMemo(() => {
    const byId = Object.fromEntries(branches.map((b) => [b.id, b]))
    const n = (v) => formatNumber(v)
    return {
      locale,
      t,
      n,
      pick: (v) => pick(v, locale),
      money: (h, opts) => formatMoney(h, locale, { decimals: false, ...opts }),
      money2: (h, opts) => formatMoney(h, locale, { decimals: true, ...opts }),
      unit: (unit, qty) => unitLabel(unit, qty, locale),
      qtyUnit: (qty, unit) => t('cells.qtyUnit', { qty: n(qty), unit: unitLabel(unit, qty, locale) }),
      batchCount: (count) => t('cells.batchCount', { count, n: n(count) }),
      branch: (id) => pick(byId[id]?.shortName ?? byId[id]?.name, locale),
      hijri: (iso) => dateTwin(iso, locale).hijri,
      time: (at) => formatTime(at, locale),
      expiryCaption: (days) => {
        if (days == null) return '—'
        if (days > 0) return t('cells.inDays', { days: n(days) })
        if (days === 0) return t('cells.today')
        if (days === -1) return t('cells.expiredYesterday')
        return t('cells.expiredDaysAgo', { days: -days, n: n(-days) })
      },
    }
  }, [locale, t, branches])
}

export const PRODUCT_TONE = {
  listed: 'primary', 'near-expiry': 'warning', reorder: 'info', 'in-stock': 'success', 'partly-reserved': 'secondary', out: 'destructive',
}
export const BATCH_TONE = {
  expired: 'destructive', 'near-expiry': 'warning', listed: 'primary', 'in-stock': 'success', reserved: 'secondary',
  'written-off': 'destructive', 'sold-out': 'secondary', sellFirst: 'warning', available: 'info', new: 'success',
}
export const MOVEMENT_TONE = {
  receive: 'success', 'write-off': 'destructive', reserve: 'secondary', sale: 'primary', transfer: 'info', adjust: 'outline', return: 'warning',
  // Display only: a `receive` from a manual / Excel-import stock document («إضافة يدوية», v1.3 Figma 209:35254).
  manual: 'info',
}

/** Download a CSV string as a file (Export list). */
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
