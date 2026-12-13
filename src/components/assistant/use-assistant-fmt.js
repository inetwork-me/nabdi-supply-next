'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatMoney, formatPercent } from '@/lib/money'
import { daysBetween, formatNumber, pick } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { expiredAgoParams, pluralCount } from '@/lib/domain/assistant-view'

const UNIT_KEYS = ['box', 'unit', 'bag', 'bottle', 'piece', 'roll']

/** Wrap batch numbers and percents inside stored text in LTR isolates (titles are stored sentences). */
export const isolateLtr = (text) => String(text ?? '').replace(/(B-\d{4}-\d{4}|RFQ-\d{4}-\d+|[+−-]?\d+(?:\.\d+)?%)/g, (m) => ltr(m))

/**
 * Formatting for the assistant views: money, quantities with the product's unit plural, days, percents,
 * and the card's "why" sentence built from message templates + the record's {key, params} (never stored prose).
 */
export function useAssistantFmt({ today, market = {} } = {}) {
  const locale = useLocale()
  const t = useTranslations('assistant')
  return useMemo(() => {
    const num = (n, decimals = 1) => formatNumber(n, { decimals })
    const money = (h, opts = {}) => (h == null ? '—' : formatMoney(h, locale, opts))
    const whole = (h, opts = {}) => money(h, { decimals: false, ...opts })
    const unitKey = (product) => {
      const u = product?.unit?.en
      return UNIT_KEYS.includes(u) ? u : 'box'
    }
    const cat = pluralCount
    const qty = (n, product) => t(`units.${unitKey(product)}`, { count: cat(Number(n) || 0), n: num(n) })
    const days = (n) => { const d = Math.round(Number(n) || 0); return t('units.days', { count: cat(d), n: num(d, 0) }) }
    // Write-off "Expires" metric: «من 1 يوم» / «1 day ago» — the number always shows (units.days drops it for 1 and 2).
    const expiredAgo = (daysLeft) => t('metric.expiredAgo', expiredAgoParams(daysLeft, (d) => num(d, 0)))
    const pct = (n, decimals = 0) => formatPercent(n, { decimals, locale })
    const signedPct = (n) => (n == null ? null : `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatPercent(Math.abs(n), { decimals: 0, locale })}`)
    const name = (p) => pick(p?.name, locale)
    const branchName = (b) => pick(b?.shortName, locale)
    const daysLeft = (rec) => (rec?.inputs?.expiry && today ? daysBetween(today, rec.inputs.expiry) : rec?.inputs?.daysToExpiry ?? null)
    const whyOf = (rec) => {
      const p = rec.product
      const w = Object.fromEntries((rec.why ?? []).map((x) => [x.key, x.params ?? {}]))
      const i = rec.inputs ?? {}
      switch (rec.type) {
        case 'list': {
          const surplus = w.surplusFormula?.surplus ?? i.surplus ?? 0
          const demand = w.marketDemand?.demand ?? i.marketDemand ?? 0
          if (demand < surplus) return t('why.listCapped', { surplus: qty(surplus, p), demand: num(demand), qty: num(rec.action?.qty ?? 0) })
          return t('why.list', {
            stock: qty(w.coverAboveTarget?.stock ?? i.stock, p), cover: days(w.coverAboveTarget?.coverDays ?? i.coverDays),
            target: days(w.coverAboveTarget?.targetCoverDays ?? i.targetCoverDays), targetN: num(w.coverAboveTarget?.targetCoverDays ?? i.targetCoverDays, 0), sold: qty(w.marketDemand?.sold ?? i.marketSold, p),
            available: num(w.marketDemand?.available ?? i.marketAvailable),
          })
        }
        case 'reorder': {
          const c = w.coverBelowLead ?? {}
          const base = { daily: qty(c.avgDaily ?? i.avgDaily30, p), lead: days(c.leadTimeDays ?? i.leadTimeDays) }
          if (w.reorderFormula) return t('why.reorder', { ...base, target: days(w.reorderFormula.targetCoverDays ?? i.targetCoverDays), safety: days(w.reorderFormula.safetyStockDays ?? i.safetyStockDays) })
          return t('why.reorderShort', base)
        }
        case 'sell-first':
          if (w.newerBatch) return t('why.sellFirstNewer', { batch: ltr(w.newerBatch.batchId), days: days(w.newerBatch.days) })
          return t('why.sellFirstSlow', { daily: qty(w.slowSales?.avgDaily ?? i.avgDaily30, p) })
        case 'drop-price': {
          const d = daysLeft(rec) ?? w.expiresIn?.days
          if (w.underCost) {
            return t('why.dropUnderCost', {
              days: days(d), daily: qty(w.paceBeforeExpiry?.avgDaily ?? i.avgDaily30, p), leftover: qty(w.paceBeforeExpiry?.leftover ?? i.leftover, p),
              under: money(w.underCost.byHalalas), loss: whole(rec.effect?.lossIfUnsoldHalalas ?? 0),
            })
          }
          const median = market[rec.productId]?.medianHalalas
          if (median != null) return t('why.dropAboveCost', { median: money(median), cost: money(w.aboveCost?.costHalalas ?? i.batchCostHalalas) })
          return t('why.dropAboveCostNoMedian', { days: days(d), leftover: qty(i.leftover, p), cost: money(i.batchCostHalalas) })
        }
        case 'write-off':
          return t('why.writeOff', { days: days(w.expired?.daysAgo ?? (today && i.expiry ? -daysBetween(today, i.expiry) : 0)), qty: qty(rec.action?.qty, p) })
        default:
          return ''
      }
    }
    return { locale, t, num, money, whole, qty, days, expiredAgo, pct, signedPct, name, branchName, daysLeft, whyOf, unitKey }
  }, [locale, t, today, market])
}
