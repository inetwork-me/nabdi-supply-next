/**
 * Document numbers: PREFIX-<Hijri year>-<sequence>, e.g. PO-1448-126, INV-1448-0318.
 * Sequence width: 4 for INV, 3 for everything else (PO, SO, RFQ, GRN, RET), unless given.
 */
const LRI = '⁦' // left-to-right isolate
const PDI = '⁩' // pop directional isolate

export const DOC_PREFIXES = ['PO', 'SO', 'RFQ', 'INV', 'GRN', 'RET']

/** Default sequence width per prefix: INV → 4, others → 3. */
export function docWidth(prefix) {
  return prefix === 'INV' ? 4 : 3
}

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Next document number = highest existing sequence for this prefix and Hijri year + 1, zero-padded to `width`.
 * Ids of other prefixes or years are ignored; numbers longer than `width` are never truncated.
 * nextDocNo(['PO-1448-125'], 'PO', 1448) → 'PO-1448-126'.
 */
export function nextDocNo(existingIds = [], prefix, hijriYear, width = docWidth(prefix)) {
  const re = new RegExp(`^${esc(prefix)}-${esc(hijriYear)}-(\\d+)$`)
  let max = 0
  for (const id of existingIds) {
    const m = re.exec(String(id))
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `${prefix}-${hijriYear}-${String(max + 1).padStart(width, '0')}`
}

/**
 * True for PREFIX-YYYY-NNN… (a known prefix, a 4-digit year, at least the prefix's width in digits).
 * With `prefix` it must also be that prefix.
 */
export function isDocNo(text, prefix) {
  const m = /^([A-Z]{2,3})-(\d{4})-(\d+)$/.exec(String(text ?? ''))
  if (!m || !DOC_PREFIXES.includes(m[1])) return false
  if (prefix && m[1] !== prefix) return false
  return m[3].length >= docWidth(m[1])
}

/** Wraps text in a left-to-right isolate (LRI … PDI) so document, phone and batch numbers stay LTR inside Arabic. Idempotent. */
export function ltr(text) {
  const s = String(text ?? '')
  if (!s || (s.startsWith(LRI) && s.endsWith(PDI))) return s
  return `${LRI}${s}${PDI}`
}
