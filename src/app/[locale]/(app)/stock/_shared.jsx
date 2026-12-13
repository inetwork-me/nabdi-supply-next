// Shared bits of the Stock routes (private folder file: not a route).
import { formatTime } from '@/lib/format'
import { StockError } from '@/components/stock/stock-states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

/** Error state after a failed read; "Last updated" = the time of the failed attempt (Riyadh). */
export function StockReadError({ tab, locale }) {
  return <StockError tab={tab} time={formatTime(new Date().toISOString(), locale)} />
}

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error), as on the Dashboard, to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}
