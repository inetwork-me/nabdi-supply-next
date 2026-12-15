/**
 * The demo's business clock (pure). The demo lives on one fixed day (settings.today) and starts at settings.now
 * (10:40, the moment the designed frames show). Every write gets a stamp from businessNow() (server/procurement.js):
 *   - the live Riyadh wall-clock time when that is later than the clock,
 *   - otherwise one minute after the clock (early in the morning the live time is "before" the demo's own data).
 * The clock is saved in settings.clockAt, so it never runs backwards: whatever is written last is always the newest,
 * at any hour, and "newest first" lists put it on top. Display "now" (relative times, reply windows) reads the same
 * clock, so a fresh item says "just now", never "in 3 hours". A data reset drops clockAt: back to 10:40.
 */

const OFFSET = '+03:00'
const DAY_END = 24 * 3600 - 1

const toSec = (hms) => {
  const [h = 0, m = 0, s = 0] = String(hms).split(':').map(Number)
  return h * 3600 + m * 60 + s
}
const toHms = (sec) => {
  const s = Math.max(0, Math.min(DAY_END, sec))
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
const stampOf = (today, sec) => `${today}T${toHms(sec)}${OFFSET}`
/** Seconds into the business day of a stamp on `today`, or null for another day / no stamp. */
const secOf = (stamp, today) => (typeof stamp === 'string' && stamp.slice(0, 10) === today ? toSec(stamp.slice(11, 19)) : null)

/** Where the clock starts: today at settings.now (default 10:40). */
export const clockStart = (settings = {}) => stampOf(settings.today, toSec(settings.now ?? '10:40'))

/** Display "now": the clock (the last stamp handed out), never before the start. */
export function clockNow(settings = {}) {
  const start = toSec(settings.now ?? '10:40')
  const at = secOf(settings.clockAt, settings.today)
  return stampOf(settings.today, at !== null && at > start ? at : start)
}

/** The next stamp for a write, given the live Riyadh time 'HH:MM:SS'. Always later than clockNow (capped at 23:59:59). */
export function nextStamp(settings = {}, liveHms) {
  const prev = toSec(clockNow(settings).slice(11, 19))
  const live = toSec(liveHms)
  return stampOf(settings.today, live > prev ? live : prev + 60)
}
