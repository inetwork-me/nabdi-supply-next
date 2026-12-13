import { formatHijri, hijriMonthName } from '@/lib/dates'
import { formatMoney, formatPercent } from '@/lib/money'
import { formatNumber, pick } from '@/lib/format'
import { relativeDay } from '@/lib/domain/dashboard'

/**
 * Dashboard display helpers (server and client). `t` is the `dashboard` namespace translator.
 * Money in KPIs and compact tables is whole riyals; percentages carry LRM only in Arabic.
 */
export const money = (h, locale, opts = {}) => formatMoney(h ?? 0, locale, { decimals: false, ...opts })
export const pct = (v, locale, { decimals = 1, sign = false } = {}) =>
  v == null ? '' : `${sign && v > 0 ? '+' : ''}${formatPercent(v, { decimals, locale }).replace(/^(‎?)-/, '$1−')}`

/** "2,400 علبة" / "2,400 boxes" from the product's unit ({ar,en}). */
export function qtyUnit(t, qty, product, locale) {
  const unit = product?.unit ?? { ar: 'علبة', en: 'box' }
  return t('units.qty', { n: formatNumber(qty), qty, unit: unit.en ?? 'unit', label: pick(unit, locale) })
}

/** Hijri day + month ("28 جمادى الآخرة" / "28 Jumada II"). */
export const hijriDayMonth = (iso, locale) => (iso ? formatHijri(iso.slice(0, 10), locale, { year: false }) : '—')

/** Relative day text: «اليوم / غداً / بعد يومين / أمس / قبل 3 أيام» or the Hijri day + month. inline = lower-case EN. */
export function relText(t, iso, today, locale, { inline = false, range = 2 } = {}) {
  const r = relativeDay(iso, today, { range })
  const ns = inline ? 'relInline' : 'rel'
  if (r.kind === 'date') return hijriDayMonth(iso, locale)
  if (r.kind === 'inDays' || r.kind === 'daysAgo') return t(`${ns}.${r.kind}`, { days: r.days })
  return t(`${ns}.${r.kind}`)
}

/** Hijri month name of a "1448-06" key (short for axes). */
export const monthLabel = (key, locale, style = 'long') => hijriMonthName(Number(key.slice(5)), locale, style)

/** Delta badge text: "+8.6%" / "−2.1%" / "0%". */
export const deltaText = (d, locale) => (d == null ? null : d === 0 ? pct(0, locale, { decimals: 0 }) : pct(d, locale, { sign: true }))

/** Percentage-point delta: "+4" / "−6". */
export const ptsText = (d) => (d == null ? null : d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0')
