'use client'

// RFQ module client helpers: formatters bound to the locale + rfq messages, the error lookup, and a few small pieces.
import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { dateTwin, formatNumber, pick } from '@/lib/format'
import { formatHijriNumeric, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { unitLabel } from '@/lib/domain/stock-views'
import { PAYMENT_TERMS } from '@/lib/domain/rfq'

export { useStockQuery as useRfqQuery, downloadCsv } from '@/components/stock/use-stock'

export const STATUS_TONE = { draft: 'secondary', sent: 'info', 'offers-in': 'primary', awarded: 'success', closed: 'outline' }
export const INCOMING_TONE = { awaiting: 'warning', submitted: 'success', ended: 'secondary' }

export function useRfqFormat() {
  const locale = useLocale()
  const t = useTranslations('rfq')
  return useMemo(() => {
    const n = (v) => formatNumber(v)
    return {
      locale,
      t,
      n,
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      unit: (unit, qty) => unitLabel(unit, qty, locale),
      hijri: (iso) => (iso ? dateTwin(iso, locale).hijri : '—'),
      /** Hijri MM/YYYY of an expiry («11/1448»). */
      hijriMonth: (iso) => (iso ? formatHijriNumeric(iso).slice(3) : '—'),
      products: (count) => t('plural.products', { count }),
      offers: (count) => t('plural.offers', { count }),
      days: (count) => t('plural.days', { count }),
      daysLeft: (count) => t('plural.daysLeft', { count }),
      payment: (v) => {
        const k = PAYMENT_TERMS.find((p) => p.value === v)?.key
        return k ? t(`options.paymentTerms.${k}`) : '—'
      },
      shelf: (m) => (m ? t('plural.shelfLife', { count: m }) : t('options.minShelfLife.none')),
      monthName: (iso) => new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura-nu-latn`, { month: 'long', timeZone: 'UTC' }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`)),
      hijriYear: (iso) => toHijri(iso).year,
    }
  }, [locale, t])
}

/** Error key → message: the module's errors_proposed / errors first, then common.errors, then a generic line. */
export function useErrorText() {
  const t = useTranslations('rfq')
  const tc = useTranslations('common')
  return (code) => {
    if (t.has(`errors_proposed.${code}`)) return t(`errors_proposed.${code}`)
    if (tc.has(`errors.${code}`)) return tc(`errors.${code}`)
    return t('errors_proposed.generic')
  }
}

/**
 * Put a node in place of a placeholder token inside a translated string (e.g. the ★ rating inside «{rating} · …»).
 * str contains `token` once; returns [before, node, after].
 */
export function withNode(str, token, node) {
  const i = str.indexOf(token)
  if (i < 0) return str
  return (
    <>
      {str.slice(0, i)}
      {node}
      {str.slice(i + token.length)}
    </>
  )
}
