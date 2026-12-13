// Shared bits of the Compare routes (private file: not a route).

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

/** List filters from the query. */
export const listFilters = (sp) => ({ q: one(sp.q, ''), branch: one(sp.branch), period: one(sp.period, '90d'), status: one(sp.status) })
