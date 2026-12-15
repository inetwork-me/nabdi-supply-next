import { describe, expect, it } from 'vitest'
import { clockNow, clockStart, nextStamp } from '@/lib/domain/clock'

const S = { today: '2026-12-10', now: '10:40' }

describe('demo business clock', () => {
  it('starts at settings.now on the business day', () => {
    expect(clockStart(S)).toBe('2026-12-10T10:40:00+03:00')
    expect(clockNow(S)).toBe('2026-12-10T10:40:00+03:00')
  })
  it('early in the morning a write lands after the demo data, not before it', () => {
    expect(nextStamp(S, '04:05:12')).toBe('2026-12-10T10:41:00+03:00')
  })
  it('uses the live time when it is later', () => {
    expect(nextStamp(S, '15:20:07')).toBe('2026-12-10T15:20:07+03:00')
  })
  it('never runs backwards: each write is newer than the last one', () => {
    let s = { ...S }
    const stamps = []
    for (const live of ['04:00:00', '04:00:30', '04:01:00', '11:00:00', '10:59:00']) {
      const at = nextStamp(s, live)
      stamps.push(at)
      s = { ...s, clockAt: at }
    }
    expect(stamps).toEqual([...stamps].sort())
    expect(new Set(stamps).size).toBe(stamps.length)
    expect(clockNow(s)).toBe(stamps.at(-1))
  })
  it('ignores a clock from another day (data reset to a new business day) and caps at the end of the day', () => {
    expect(clockNow({ ...S, clockAt: '2026-12-09T23:00:00+03:00' })).toBe('2026-12-10T10:40:00+03:00')
    expect(nextStamp({ ...S, clockAt: '2026-12-10T23:59:30+03:00' }, '01:00:00')).toBe('2026-12-10T23:59:59+03:00')
  })
})
