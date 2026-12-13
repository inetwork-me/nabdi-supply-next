'use client'

// Purchase orders client helpers: URL state (filters, search, page and the approve overlay live in the URL) and the
// cell formatters bound to the locale and the purchaseOrders messages.
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney, formatPercent } from '@/lib/money'
import { toHijri } from '@/lib/dates'
import { unitLabel } from '@/lib/domain/stock-views'

/** Query-string state. set(patch): null/''/default removes a key; any change but `page` resets the page. */
export function usePoQuery(defaults = {}) {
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
      if (!('page' in patch) && !('approve' in patch)) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Formatters for PO cells, KPIs and the detail. */
const NONE = []

export function usePoFormat(branches = NONE) {
  const locale = useLocale()
  const t = useTranslations('purchaseOrders')
  return useMemo(() => {
    const byId = Object.fromEntries(branches.map((b) => [b.id, b]))
    const n = (v) => formatNumber(v)
    const unit = (u, qty) => unitLabel(u, qty, locale)
    const f = {
      locale,
      t,
      n,
      pick: (v) => pick(v, locale),
      unit,
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      pct: (v) => formatPercent(v, { decimals: 0, locale }),
      signedPct: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`,
      signed: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${formatNumber(Math.abs(v))}`,
      hijri: (iso) => dateTwin(iso, locale).hijri,
      twin: (iso) => dateTwin(iso, locale),
      time: (at) => formatTime(at, locale),
      /** «08/1449» — Hijri month/year of an expiry. */
      hijriMonth: (iso) => {
        if (!iso) return '—'
        const h = toHijri(String(iso).slice(0, 10))
        return `${String(h.month).padStart(2, '0')}/${h.year}`
      },
      branch: (id) => pick(byId[id]?.name, locale),
      branchShort: (id) => pick(byId[id]?.shortName ?? byId[id]?.name, locale),
      status: (key) => t(`status.${key}`),
      relative: (days) => {
        if (days == null) return '—'
        if (days === 0) return t('table.relative.today')
        if (days === 1) return t('table.relative.tomorrow')
        if (days > 1) return t('table.relative.inDays', { days })
        return t('table.relative.lateDays_proposed', { days: -days })
      },
      productsCount: (count) => t('table.productsCount', { count }),
      /** Products cell, 1st line (map §4.1 rules). titled: use the PO title for multi-line orders (Approval tab, dialog). */
      products: (p, title, { titled = false } = {}) => {
        if (p.single) return t('table.singleLine', { name: pick(p.single.name, locale), qty: n(p.single.qty), unit: unit(p.single.unit, p.single.qty) })
        const products = t('table.productsCount', { count: p.count })
        if (titled && title) return t('table.titledLines', { title: pick(title, locale), products })
        return t('table.productsQty', { products, qty: n(p.qty), unit: p.unit ? unit(p.unit, p.qty) : t('table.units') })
      },
      /** Products cell, 2nd line: where the order came from. */
      source: (row, { cart = false } = {}) => {
        if (row.source === 'rfq' && row.rfqId) return t('table.source.rfq', { id: row.rfqId })
        if (row.source === 'market') return t(cart ? 'table.source.marketCart' : 'table.source.market')
        if (row.source === 'assistant') return t('table.source.assistant')
        return t('table.source.manual_proposed')
      },
      payment: (terms) => (terms === 'cod' ? t('detail.delivery.cod_proposed') : terms ? t('detail.delivery.net30') : '—'),
    }
    return f
  }, [locale, t, branches])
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
