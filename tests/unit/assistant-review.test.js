import { describe, it, expect } from 'vitest'
import { createTranslator } from 'use-intl'
import {
  editBounds, editFieldsError, expiredAgoParams, filterOpen, normalizeTypeGroup, sortOpen, validateEdit,
} from '@/lib/domain/assistant-view'
import recs from '../../data/seed/recommendations.json'
import products from '../../data/seed/products.json'
import ar from '../../messages/ar/assistant.json'
import en from '../../messages/en/assistant.json'

const byId = (id) => recs.find((r) => r.id === id)
const productsById = Object.fromEntries(products.map((p) => [p.id, p]))
const open = recs.filter((r) => r.status === 'open')

describe('card order (map §4.2)', () => {
  it('shows the eight designed cards first, in Figma order', () => {
    // list swabs · reorder syringes · sell-first cannula · drop gauze · list thermometer · reorder masks · drop bandages · sell-first gauze roll
    expect(sortOpen(open).slice(0, 8).map((r) => r.id)).toEqual(['rec-065', 'rec-066', 'rec-067', 'rec-068', 'rec-069', 'rec-070', 'rec-071', 'rec-072'])
  })
  it('types take turns in rounds (one card of each per round), then write-offs after the rotation', () => {
    const order = sortOpen(open)
    for (const round of [order.slice(0, 4), order.slice(4, 8)]) expect(new Set(round.map((r) => r.type)).size).toBe(4)
    const firstWriteOff = order.findIndex((r) => r.type === 'write-off')
    expect(order.slice(firstWriteOff).every((r) => r.type === 'write-off')).toBe(true)
    expect(order.length).toBe(open.length)
  })
  it('is generic: the rule does not depend on these ids', () => {
    const shuffled = [...open].reverse()
    expect(sortOpen(shuffled).map((r) => r.id)).toEqual(sortOpen(open).map((r) => r.id))
    const extra = { ...byId('rec-065'), id: 'rec-900' }
    const out = sortOpen([...open, extra])
    expect(out.findIndex((r) => r.id === 'rec-900')).toBeLessThan(out.findIndex((r) => r.type === 'write-off'))
  })
})

describe('?type values', () => {
  it('takes all | list | reorder | nearExpiry and near-expiry as an alias', () => {
    expect(['all', 'list', 'reorder', 'nearExpiry', 'near-expiry', 'bogus', undefined].map(normalizeTypeGroup))
      .toEqual(['all', 'list', 'reorder', 'nearExpiry', 'nearExpiry', 'all', 'all'])
    expect(filterOpen(recs, { type: 'near-expiry' }, productsById).total).toBe(8)
  })
})

describe('edit validation', () => {
  it('rejects a list price above the ceiling (priceAboveCeiling)', () => {
    const rec = byId('rec-065')
    const { price } = editBounds(rec)
    expect(price.max).toBeGreaterThan(price.min)
    expect(validateEdit(rec, { priceHalalas: price.max })).toBeNull()
    expect(validateEdit(rec, { priceHalalas: price.max + 1 })).toBe('priceAboveCeiling')
    expect(ar.errors.priceAboveCeiling).toBeTruthy()
    expect(en.errors.priceAboveCeiling).toBeTruthy()
  })
  it('an edit needs an editable field that differs from the card (else invalidBody)', () => {
    const rec = byId('rec-069') // list thermometer
    expect(editFieldsError(rec, {})).toBe('invalidBody')
    expect(editFieldsError(rec, { qty: rec.action.qty })).toBe('invalidBody')
    expect(editFieldsError(rec, { qty: String(rec.action.qty), priceHalalas: rec.action.priceHalalas })).toBe('invalidBody')
    expect(editFieldsError(rec, { qty: rec.action.qty - 1 })).toBeNull()
    expect(editFieldsError(rec, { discountPct: 10 })).toBe('fieldNotEditable')
    const drop = byId('rec-068')
    expect(editFieldsError(drop, { discountPct: drop.action.discountPct })).toBe('invalidBody')
    expect(editFieldsError(drop, { discountPct: drop.action.discountPct - 5 })).toBeNull()
  })
})

describe('write-off expiry metric', () => {
  const tAr = createTranslator({ locale: 'ar', messages: { assistant: ar }, namespace: 'assistant' })
  const tEn = createTranslator({ locale: 'en', messages: { assistant: en }, namespace: 'assistant' })
  it('always shows the number (B-2605-0117 expired yesterday)', () => {
    expect(tAr('metric.expiredAgo', expiredAgoParams(-1))).toBe('من 1 يوم')
    expect(tEn('metric.expiredAgo', expiredAgoParams(-1))).toBe('1 day ago')
    expect(tAr('metric.expiredAgo', expiredAgoParams(-2))).toBe('من 2 يوم')
    expect(tAr('metric.expiredAgo', expiredAgoParams(-4))).toBe('من 4 أيام')
    expect(tAr('metric.expiredAgo', expiredAgoParams(-37))).toBe('من 37 يوم')
    expect(tEn('metric.expiredAgo', expiredAgoParams(-37))).toBe('37 days ago')
  })
})
