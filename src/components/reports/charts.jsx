'use client'

// Reports charts (map §3.0 chart rules): the DS Chart Card only. Bar = top 5 by the metric, highest at the logical
// start, axis in thousands of riyals; Donut = shares that add to 100 (largest remainder, from donutShares) with the
// centre total. Bars draw from data; Figma's bar heights are placeholders. Never gold.
import { ChartCard } from '@/components/nabdi/chart-card'
import { formatNumber } from '@/lib/format'

/** items = [{ label, value (halalas) }] → bar chart in thousands of riyals. */
export function ReportBar({ title, period, items, footer, f }) {
  const data = items.map((i) => ({ label: i.label, value: f.thousands(i.value) }))
  return (
    <ChartCard
      type="bar"
      title={title}
      period={period}
      data={data}
      series={[{ key: 'value', label: title }]}
      valueFormatter={(v) => f.money(Math.round(v * 100000))}
      yTickFormatter={(v) => formatNumber(v, { decimals: 2 })}
      footer={footer}
      ariaLabel={`${title} · ${period}`}
      className="[&_.recharts-yAxis-tick-labels_text]:[text-anchor:end]"
    />
  )
}

/** slices = [{ label, value (halalas), share (whole %) }]; total = the centre text; unit = the caption under it. */
export function ReportDonut({ title, period, slices, total, unit, footer, f }) {
  return (
    <ChartCard
      type="donut"
      title={title}
      period={period}
      data={slices.map((s) => ({ label: s.label, value: s.value, share: s.share }))}
      total={total}
      totalLabel={unit}
      valueFormatter={(v) => f.money(v)}
      legendValue={(d) => `${d.share}%`}
      footer={footer}
      ariaLabel={`${title} · ${period}`}
    />
  )
}
