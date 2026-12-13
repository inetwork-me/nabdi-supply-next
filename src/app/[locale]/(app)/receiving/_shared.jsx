// Shared bits of the Receiving routes (not a route).
const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

/** Dev-only state preview (?state=loading|empty|error), as Stock, to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

/** Run a read; on a failure try once more after a short pause (a demo-data reset can race a read on Windows). */
export async function readTwice(fn) {
  try {
    return await fn()
  } catch (e) {
    await new Promise((r) => setTimeout(r, 150))
    console.warn('[receiving] read retried', e?.message)
    return fn()
  }
}
