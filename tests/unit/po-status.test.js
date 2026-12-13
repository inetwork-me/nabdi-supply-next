import { describe, it, expect } from 'vitest'
import { canTransition, next, STEPS, stepIndex, shouldAutoApprove, poTotalWithVat, PO_STATUSES, canTransitionSo, nextSo, soStepIndex } from '@/lib/domain/po-status'
import { sar } from '@/lib/money'

const thresholds = { autoApprovePoUnderHalalas: sar(20000) }
// PO-1448-125: 7,350.00 net → 8,452.50 with VAT
const po125 = { status: 'draft', lines: [{ qty: 250, priceHalalas: sar(22.8) }, { qty: 300, priceHalalas: sar(3.9) }, { qty: 120, priceHalalas: sar(4) }] }

describe('po totals and auto-approve', () => {
  it('total includes VAT', () => {
    expect(poTotalWithVat(po125)).toBe(sar(8452.5))
    expect(poTotalWithVat({ total: 123 })).toBe(123)
    expect(poTotalWithVat({})).toBe(0)
  })
  it('auto-approves strictly under the threshold', () => {
    expect(shouldAutoApprove(po125, thresholds)).toBe(true)
    expect(shouldAutoApprove({ total: sar(26450) }, thresholds)).toBe(false)
  })
  it('exactly at the threshold is NOT under', () => {
    expect(shouldAutoApprove({ total: sar(20000) }, thresholds)).toBe(false)
    expect(shouldAutoApprove({ total: sar(20000) - 1 }, thresholds)).toBe(true)
    // net 17,391.30 + VAT 2,608.70 = 20,000.00 exactly
    expect(shouldAutoApprove({ lines: [{ qty: 1, priceHalalas: 1739130 }] }, thresholds)).toBe(false)
  })
  it('no threshold → never auto-approve', () => {
    expect(shouldAutoApprove(po125, {})).toBe(false)
    expect(shouldAutoApprove(po125)).toBe(false)
  })
})

describe('po state machine', () => {
  it('happy path through every step', () => {
    let s = next(po125, 'submit', { thresholds })
    expect(s).toBe('approved')
    for (const [ev, to] of [['accept', 'accepted'], ['prepare', 'preparing'], ['ship', 'shipped'], ['deliver', 'delivered'], ['close', 'closed']]) {
      s = next({ status: s }, ev)
      expect(s).toBe(to)
    }
  })
  it('draft leaves only via submit (or cancel)', () => {
    expect(next({ status: 'draft', total: 100 }, 'submit', { thresholds })).toBe('approved')
    expect(next({ status: 'draft', total: 100 }, 'submit')).toBe('pending-approval') // no threshold → needs approval
    expect(next({ status: 'draft' }, 'cancel')).toBe('cancelled')
  })
  it('submit over the limit waits for approval, then approve or reject', () => {
    const big = { status: 'draft', total: sar(26450) }
    expect(next(big, 'submit', { thresholds })).toBe('pending-approval')
    expect(next({ status: 'pending-approval' }, 'approve')).toBe('approved')
    expect(next({ status: 'pending-approval' }, 'reject')).toBe('draft')
  })
  it('provider decline and cancel', () => {
    expect(next({ status: 'approved' }, 'decline')).toBe('cancelled')
    expect(next({ status: 'preparing' }, 'cancel')).toBe('cancelled')
  })
  it('illegal transitions throw', () => {
    expect(() => next({ status: 'draft' }, 'ship')).toThrow()
    expect(() => next({ status: 'shipped' }, 'cancel')).toThrow()
    expect(() => next({ status: 'closed' }, 'cancel')).toThrow()
    expect(() => next({ status: 'approved' }, 'submit', { thresholds })).toThrow()
    expect(() => next({ status: 'draft' }, 'teleport')).toThrow(/unknown/)
    expect(() => next({ status: 'draft' }, 'approve')).toThrow(/cannot approve from draft/)
    expect(canTransition('draft', 'approved')).toBe(false)
    expect(() => next({ status: 'pending-approval' }, 'submit', { thresholds })).toThrow(/submit/)
    expect(canTransition('draft', 'shipped')).toBe(false)
    expect(canTransition('cancelled', 'draft')).toBe(false)
    expect(canTransition('nope', 'draft')).toBe(false)
    expect(canTransition('delivered', 'closed')).toBe(true)
  })
  it('every status is known to the machine', () => {
    for (const s of PO_STATUSES) expect(typeof canTransition(s, 'closed')).toBe('boolean')
  })
  it('stepper', () => {
    expect(STEPS).toEqual(['draft', 'approved', 'accepted', 'preparing', 'shipped', 'delivered', 'closed'])
    expect(stepIndex('pending-approval')).toBe(1)
    expect(stepIndex('shipped')).toBe(4)
    expect(stepIndex('cancelled')).toBe(-1)
  })
})

describe('so state machine', () => {
  it('new → accepted → preparing → shipped → delivered', () => {
    let s = 'new'
    for (const ev of ['accept', 'prepare', 'ship', 'deliver']) s = nextSo({ status: s }, ev)
    expect(s).toBe('delivered')
    expect(soStepIndex('shipped')).toBe(3)
  })
  it('decline only while new; illegal moves throw', () => {
    expect(nextSo({ status: 'new' }, 'decline')).toBe('declined')
    expect(() => nextSo({ status: 'accepted' }, 'decline')).toThrow()
    expect(() => nextSo({ status: 'declined' }, 'accept')).toThrow()
    expect(() => nextSo({ status: 'shipped' }, 'cancel')).toThrow()
    expect(() => nextSo({ status: 'new' }, 'nope')).toThrow(/unknown/)
    expect(canTransitionSo('preparing', 'cancelled')).toBe(true)
    expect(soStepIndex('declined')).toBe(-1)
  })
})
