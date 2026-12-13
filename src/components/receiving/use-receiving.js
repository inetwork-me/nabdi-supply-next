'use client'

// Receiving client helpers: URL state (filters, search, page and overlays live in the URL) and the cell formatters.
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { shortName } from '@/lib/domain/receiving'

/** Read and update the query. set(patch): null/''/default removes a key; any change but `page` resets the page. */
export function useReceivingQuery(defaults = {}) {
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
      if (!('page' in patch) && Object.keys(patch).some((k) => !['grn', 'ret', 'return', 'batch'].includes(k))) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Formatters bound to the locale and the receiving messages. */
export function useReceivingFormat(branches = []) {
  const locale = useLocale()
  const t = useTranslations('receiving')
  return useMemo(() => {
    const byId = Object.fromEntries(branches.map((b) => [b.id, b]))
    const n = (v) => formatNumber(v)
    /** Unit noun for a qty; null unit (mixed products) → «وحدة» / "units". */
    const unit = (u, qty) => (u ? unitLabel(u, qty, locale) : t('table.units'))
    return {
      locale,
      t,
      n,
      pick: (v) => pick(v, locale),
      short: (name) => shortName(pick(name, locale)),
      money: (h, opts) => formatMoney(h, locale, { decimals: false, ...opts }),
      money2: (h, opts) => formatMoney(h, locale, { decimals: true, ...opts }),
      unit,
      branch: (id) => pick(byId[id]?.shortName ?? byId[id]?.name, locale),
      branchFull: (id) => pick(byId[id]?.name, locale),
      hijri: (iso) => dateTwin(iso, locale).hijri,
      gregorian: (iso) => dateTwin(iso, locale).gregorian,
      time: (at) => formatTime(at, locale),
    }
  }, [locale, t, branches])
}

export const AWAITING_TONE = { arrived: 'warning', shipped: 'primary', preparing: 'secondary', accepted: 'secondary' }
export const RECEIPT_TONE = { matched: 'success', discrepancy: 'warning', draft: 'secondary' }
export const RETURN_TONE = { 'awaiting-provider': 'warning', 'provider-agreed': 'primary', credited: 'success', rejected: 'destructive', 'replacement-offered': 'info', collected: 'primary', cancelled: 'secondary' }
const RETURN_KEY = {
  'awaiting-provider': 'awaitingProvider', 'provider-agreed': 'providerAgreed', credited: 'credited', rejected: 'rejected',
  'replacement-offered': 'replacementOffered_proposed', collected: 'collected_proposed', cancelled: 'cancelled_proposed',
}
export const returnStatusKey = (s) => `returnStatus.${RETURN_KEY[s] ?? 'awaitingProvider'}`
export const receiptStatusKey = (s) => (s === 'draft' ? 'receiptStatus.draft_proposed' : `receiptStatus.${s}`)
const REASON_KEY = { damaged: 'damaged', 'wrong-item': 'wrongItem_proposed', 'near-expiry': 'nearExpiry_proposed', other: 'other_proposed' }
export const reasonKey = (k) => `returnSheet.reasons.${REASON_KEY[k] ?? 'other_proposed'}`
const COMP_KEY = { credit: 'credit', refund: 'refund_proposed', replacement: 'replacement_proposed' }
export const compensationKey = (k) => `returnSheet.compensations.${COMP_KEY[k] ?? 'credit'}`
const COND_KEY = { good: 'good', damaged: 'damaged', short: 'short_proposed', wrong: 'wrong_proposed' }
export const conditionKey = (k) => `receive.conditions.${COND_KEY[k] ?? 'good'}`

/** Error key → message: receiving.errors first, then common.errors, else common.errors.server. */
export function useErrorText() {
  const t = useTranslations('receiving')
  const tc = useTranslations('common')
  return useCallback((code) => (t.has(`errors.${code}`) ? t(`errors.${code}`) : t.has(`errors.${code}_proposed`) ? t(`errors.${code}_proposed`) : tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')), [t, tc])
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
