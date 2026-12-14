// Shared bits of the Help routes (private file: not a route).
export const one = (v, fallback = null) => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'error'])

/** Dev-only state preview (?state=loading|error) for the `_proposed` states (map §4.8). */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state)
  return PREVIEW_STATES.has(v) ? v : null
}
