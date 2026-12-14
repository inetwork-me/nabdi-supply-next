import { formatHijri, formatGregorian, formatHijriNumeric, parseISO } from './dates'

/** Pure display helpers shared by every module (client- and server-safe). Latin digits everywhere. */

/** Bilingual record text {ar,en} → string for the locale (falls back to the other language). */
export const pick = (text, locale) => (text == null ? '' : typeof text === 'string' ? text : (text[locale] ?? text.ar ?? text.en ?? ''))

/** 2,400 · 1,284,560 — grouped, Latin digits, up to `decimals`. */
export function formatNumber(n, { decimals = 0, min = 0 } = {}) {
  if (n == null || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals, minimumFractionDigits: min }).format(n)
}

/** Whole days from `fromIso` to `toIso` (date parts only; negative when toIso is earlier). */
export function daysBetween(fromIso, toIso) {
  return Math.round((parseISO(toIso.slice(0, 10)) - parseISO(fromIso.slice(0, 10))) / 86400000)
}

/**
 * The two-calendar date of every table and detail: Hijri first (Umm al-Qura, the default), Gregorian below.
 * style 'long' → "16 رجب 1448" + "25 ديسمبر 2026"; 'numeric' → "16/07/1448" + "25 Dec 2026".
 */
export function dateTwin(iso, locale = 'ar', { style = 'long', year = true } = {}) {
  if (!iso) return { hijri: '—', gregorian: '' }
  const d = iso.slice(0, 10)
  return {
    hijri: style === 'numeric' ? formatHijriNumeric(d) : formatHijri(d, locale, { year }),
    gregorian: formatGregorian(d, locale, { year, month: 'short' }),
  }
}

/**
 * A clock time in words, from "HH:MM": AR «8 الصبح», «12 الظهر», «4 العصر», «6 المغرب», «10 الليل» (Saudi usage);
 * EN "8 AM" / "10 PM". Minutes show only when not :00 («8:30 الصبح», "8:30 AM").
 */
export function formatClockWords(hhmm, locale = 'ar') {
  const [h, m] = String(hhmm ?? '').split(':').map(Number)
  if (!Number.isInteger(h)) return ''
  const h12 = h % 12 === 0 ? 12 : h % 12
  const t = m ? `${h12}:${String(m).padStart(2, '0')}` : String(h12)
  if (locale !== 'ar') return `${t} ${h < 12 ? 'AM' : 'PM'}`
  const word = h >= 5 && h <= 11 ? 'الصبح' : h >= 12 && h <= 14 ? 'الظهر' : h >= 15 && h <= 17 ? 'العصر' : h === 18 ? 'المغرب' : 'الليل'
  return `${t} ${word}`
}

/** "10:40 AM" / "10:40 ص" from an ISO datetime with offset (shown in Riyadh time). */
export function formatTime(isoDateTime, locale = 'ar') {
  if (!isoDateTime) return ''
  return new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Riyadh' }).format(new Date(isoDateTime))
}
