'use client'

// Reports client helpers: URL state (filters, search, page and the Export overlay live in the URL) and the
// formatters bound to the locale + reports messages.
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { dateTwin, formatNumber, pick } from '@/lib/format'
import { formatMoney, formatPercent } from '@/lib/money'
import { formatHijri, hijriMonthName } from '@/lib/dates'
import { unitLabel } from '@/lib/domain/stock-views'
import { riyadhDate } from '@/lib/domain/dashboard'
import { DEFAULT_PERIOD } from '@/lib/domain/reports-view'

const OVERLAYS = ['export']
const DEFAULTS = { period: DEFAULT_PERIOD, branch: 'all', view: 'product', sort: '' }

/** Query-string state. set(patch): null/''/default removes a key; a filter change resets the page. */
export function useReportsQuery() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const get = useCallback((k) => sp.get(k) ?? DEFAULTS[k] ?? '', [sp])
  const build = useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '' || String(v) === String(DEFAULTS[k] ?? '') || (k === 'page' && Number(v) <= 1)) next.delete(k)
        else next.set(k, String(v))
      }
      if (!('page' in patch) && !OVERLAYS.some((k) => k in patch)) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  /** Clear filters but keep the overlay keys out. */
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Formatters for Reports. */
export function useReportsFormat() {
  const locale = useLocale()
  const t = useTranslations('reports')
  return useMemo(() => {
    const day = (iso) => riyadhDate(iso)
    const money = (h) => formatMoney(h, locale, { decimals: false })
    const money2 = (h) => formatMoney(h, locale, { decimals: true })
    const unit = (u, qty) => unitLabel(u, qty, locale)
    const isBox = (u) => !u || u.en === 'box'
    return {
      locale, t,
      n: (v) => formatNumber(v),
      pick: (v) => pick(v, locale),
      money, money2,
      /** Number only, 2 decimals (cells like «تكلفة 24.50 للكرتون»). */
      amount: (h) => formatMoney(h, locale, { decimals: true, currency: false }),
      /** «+1,707.00 ر.س» for profit cells (sign always). */
      signed: (h) => formatMoney(h, locale, { decimals: true, sign: 'always' }),
      /** Whole percent, LTR-safe in Arabic («2%»). */
      pct0: (v) => formatPercent(v, { decimals: 0, locale }),
      pct: (v) => (v == null ? '—' : formatPercent(v, { decimals: 1, locale })),
      unit,
      isBox,
      qty: (qty, u) => t('cells.qty', { qty: formatNumber(qty), unit: unit(u, qty) }),
      /** Short numeric Hijri (list cells): «29/06/1448». */
      short: (iso) => (iso ? dateTwin(day(iso), locale, { style: 'numeric' }).hijri : '—'),
      /** Long Hijri: «29 رجب 1448». */
      long: (iso) => (iso ? formatHijri(day(iso), locale) : '—'),
      /** Day + month: «16 رجب». */
      dayMonth: (iso) => (iso ? formatHijri(day(iso), locale, { year: false }) : '—'),
      gregorian: (iso) => (iso ? dateTwin(day(iso), locale).gregorian : ''),
      /** Hijri month key '1448-07' → «رجب» (withYear → «رجب 1448»). */
      month: (key, withYear = false) => {
        const [y, m] = key.split('-').map(Number)
        return `${hijriMonthName(m, locale)}${withYear ? ` ${y}` : ''}`
      },
      /** Axis ticks in thousands of riyals (from halalas). */
      thousands: (h) => Math.round(h / 1000) / 100,
    }
  }, [locale, t])
}

/** The period label of the filter (and the by-batch subtitle). */
export function periodLabel(f, period, window) {
  if (period === 'custom') return f.t('filters.customRange_proposed', { from: f.short(window.from), to: f.short(window.to) })
  const key = { month: 'month_proposed', m3: 'm3_proposed', m6: 'm6', year: 'year_proposed' }[period] ?? 'm6'
  return f.t(`filters.period.${key}`)
}

/** Download a Blob as a file. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
