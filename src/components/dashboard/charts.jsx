'use client'

import { useLocale, useTranslations } from 'next-intl'
import { ChartCard, compactTick } from '@/components/nabdi/chart-card'
import { formatNumber } from '@/lib/format'
import { roundedShares } from '@/lib/domain/dashboard'
import { money, pct, deltaText } from './format'

/**
 * Overview charts (map §2.1): Sales area (6 closed Hijri months, riyals) and Stock value by status donut.
 * series = [{ month: '1448-01', value: halalas }]; the X labels are the short Hijri names from the messages.
 */
export function SalesChart({ series, delta, isBest, current, monthName, year }) {
  const t = useTranslations('dashboard.overview.salesChart')
  const locale = useLocale()
  const data = series.map((p) => ({ label: t(`monthsShort.${Number(p.month.slice(5))}`), value: Math.round(p.value / 100) }))
  const amount = money(current, locale)
  const footer = isBest
    ? t('footerBest', { month: monthName, amount })
    : t('footerDelta', { month: monthName, amount, pct: deltaText(delta, locale) ?? '' })
  return (
    <ChartCard
      type="area"
      title={t('title')}
      period={t('subtitle', { year })}
      trend={delta != null ? deltaText(delta, locale) : undefined}
      trendTone={delta == null || delta >= 0 ? 'success' : 'destructive'}
      data={data}
      series={[{ key: 'value', label: t('title') }]}
      valueFormatter={(v) => money(v * 100, locale)}
      yTickFormatter={(v) => compactTick(v, locale).replace(' ', '\u00A0')}
      footer={footer}
      ariaLabel={`${t('title')} · ${t('subtitle', { year })}`}
      // Y labels sit outside the plot (Figma 7:72). In RTL the tick's `start` anchor is its right edge, so «10 ألف»
      // grew back over the plot; `end` = the left edge in RTL (and the same as today's anchor in LTR).
      className="[&_.recharts-yAxis-tick-labels_text]:[text-anchor:end]"
    />
  )
}

export function StockDonut({ inStock, listed, reserved, nearExpiry, total, target }) {
  const t = useTranslations('dashboard.overview.stockChart')
  const locale = useLocale()
  const values = [inStock, listed, reserved, nearExpiry]
  const shares = roundedShares(values)
  const keys = ['inStock', 'listed', 'reserved', 'nearExpiry']
  const data = keys.map((k, i) => ({ label: t(k), value: values[i], share: shares[i] }))
  const listedPct = pct(shares[1], locale, { decimals: 0 })
  const footer =
    target != null && target > shares[1]
      ? t('footer', { pct: listedPct, target: pct(target, locale, { decimals: 0 }) })
      : t('footerNoTarget', { pct: listedPct })
  return (
    <ChartCard
      type="donut"
      title={t('title')}
      period={t('subtitle')}
      data={data}
      total={formatNumber(Math.round(total / 100000))}
      totalLabel={t('centreUnit')}
      valueFormatter={(v) => money(v, locale)}
      legendValue={(d) => `${d.share}%`}
      footer={footer}
    />
  )
}
