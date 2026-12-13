// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Shared helpers for the seed build. Pure and deterministic.
import { fromHijri, toHijri, addDays } from '../../src/lib/dates.js'
import { sar, vat } from '../../src/lib/money.js'

export { sar, vat, addDays, toHijri }

export const DEMO_HEADER = '// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.'

/** Hijri day/month/year → ISO date ("2026-12-10"). Months: 1 Muharram … 6 Jumada II, 7 Rajab, 8 Shaban, 9 Ramadan, 10 Shawwal, 11 Dhu al-Qadah, 12 Dhu al-Hijjah. */
export const H = (day, month, year = 1448) => fromHijri(year, month, day)
/** Hijri date + "HH:MM" → ISO datetime in Riyadh time. */
export const HT = (day, month, time, year = 1448) => `${H(day, month, year)}T${time}:00+03:00`
/** ISO date + "HH:MM" → ISO datetime. */
export const DT = (iso, time) => `${iso}T${time}:00+03:00`
/** Month-only expiries ("11/1449") are stored on the 15th of that Hijri month (Builder A decision 6.1). */
export const HM = (month, year) => fromHijri(year, month, 15)

export const TODAY = H(1, 7) // 2026-12-10 = 1 Rajab 1448
export const NOW = DT(TODAY, '10:40')
export const YESTERDAY = addDays(TODAY, -1)

/** Bilingual text. */
export const t = (en, ar) => ({ ar, en })

// ── Placeholder identifiers (DATA_MODEL §3.17) ─────────────────────────────
const nn = (n) => String(n).padStart(2, '0')
/** VAT number placeholder: 15 digits, 3000000000000NN. */
export const vatNo = (n) => `3000000000000${nn(n)}`
/** CR placeholder: 10 digits, 10000000NN. */
export const crNo = (n) => `10000000${nn(n)}`
/** IBAN placeholder: SA00 0000 0000 0000 0000 00NN. */
export const iban = (n) => `SA00 0000 0000 0000 0000 00${nn(n)}`
/** Masked account placeholder: ····00NN. */
export const account = (n) => `····00${nn(n)}`
/** Phone placeholder: 05x 000 xxxx. */
export const phone = (x, n) => `05${x} 000 ${String(n).padStart(4, '0')}`

/** Order lines → { subtotal, vat, total } in halalas (money.js VAT). */
export function lineTotals(lines) {
  const subtotal = lines.reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0)
  const v = vat(subtotal)
  return { subtotal, vat: v, total: subtotal + v }
}

/** Order line: SAR price → halalas. */
export const L = (productId, qty, price, extra = {}) => ({ productId, qty, priceHalalas: sar(price), ...extra })

/** mulberry32: small, fast, deterministic PRNG. */
export function prng(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let x = a
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
  }
}

export const pad = (n, w) => String(n).padStart(w, '0')
