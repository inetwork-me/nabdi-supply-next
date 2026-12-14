import { describe, it, expect } from 'vitest'
import { createRequire } from 'node:module'
import * as V from '@/lib/domain/settings-view'
import { isModuleVisible } from '@/lib/domain/visibility'

const require = createRequire(import.meta.url)
const org = require('../../data/seed/org.json')
const users = require('../../data/seed/users.json')
const roles = require('../../data/seed/roles.json')
const [nakheel, olaya, malaz] = org.branches

describe('branch modules (decision 61)', () => {
  it('summary: 11 switchable, Malaz 9 of 11 with selling off', () => {
    expect(V.SWITCHABLE).toHaveLength(11)
    expect(V.branchModulesSummary(nakheel)).toEqual({ on: 11, total: 11, off: [], line: 'allOn' })
    expect(V.branchModulesSummary(malaz)).toMatchObject({ on: 9, off: ['selling'], line: 'offLine.selling' })
    const two = { modules: { listings: false, assistant: false } }
    expect(V.branchModulesSummary(two)).toMatchObject({ on: 9, off: ['selling', 'assistant'], line: 'offCount' })
  })

  it('display status is derived: main, active, buying only, selling only', () => {
    expect(V.branchDisplayStatus(nakheel)).toBe('main')
    expect(V.branchDisplayStatus(olaya)).toBe('active')
    expect(V.branchDisplayStatus(malaz)).toBe('buyingOnly')
    expect(V.branchDisplayStatus({ buy: false, modules: { marketplace: false } })).toBe('sellingOnly')
  })

  it('group switch writes every key and the flag together; on = key removed', () => {
    const off = V.applyBranchModules(olaya, { groups: { buying: false } }).branch
    expect(off.buy).toBe(false)
    expect(V.MODULE_GROUPS.buying.every((k) => off.modules[k] === false)).toBe(true)
    expect(off.status).toBe('selling-only')
    expect(isModuleVisible('rfq', { branch: off })).toBe(false)
    expect(isModuleVisible('stock', { branch: off })).toBe(true)
    const on = V.applyBranchModules(malaz, { groups: { selling: true } }).branch
    expect(on.sell).toBe(true)
    expect(on.modules).toEqual({})
    expect(on.status).toBe('active')
    expect(V.applyBranchModules(olaya, { modules: { invoices: false } }).branch.modules).toEqual({ invoices: false })
  })

  it('locked and unknown keys are refused', () => {
    for (const k of ['stock', 'settings', 'dashboard', 'notifications', 'help']) expect(V.applyBranchModules(olaya, { modules: { [k]: false } })).toEqual({ error: 'moduleLocked' })
    expect(V.applyBranchModules(olaya, { modules: { nope: false } })).toEqual({ error: 'invalidBody' })
    expect(V.applyBranchModules(olaya, { groups: { buying: 'no' } })).toEqual({ error: 'invalidBody' })
  })

  it('modules card default: ?branch, then the first branch with something off, then the session branch', () => {
    expect(V.defaultModulesBranch(org.branches, { requested: 'br-olaya' }).id).toBe('br-olaya')
    expect(V.defaultModulesBranch(org.branches, { requested: 'nope', sessionBranchId: 'br-nakheel' }).id).toBe('br-malaz')
    expect(V.defaultModulesBranch([nakheel, olaya], { sessionBranchId: 'br-olaya' }).id).toBe('br-olaya')
  })
})

describe('users and roles', () => {
  it('users per branch count access ("all" counts everywhere, Q5)', () => {
    expect(org.branches.map((b) => V.usersPerBranch(users, b.id))).toEqual([7, 7, 5])
  })

  it('branches cell', () => {
    const byId = Object.fromEntries(users.map((u) => [u.id, u]))
    expect(V.userBranchesLabel(byId['u-reem'], org.branches)).toEqual({ kind: 'all', count: 3 })
    expect(V.userBranchesLabel(byId['u-saad'], org.branches)).toEqual({ kind: 'many', ids: ['br-nakheel', 'br-malaz'], count: 2 })
    expect(V.userBranchesLabel(byId['u-majed'], org.branches)).toEqual({ kind: 'one', ids: ['br-olaya'], count: 1 })
  })

  it('last sign-in relative to settings.today (Riyadh day)', () => {
    expect(V.lastSignInLabel('2026-12-10T09:12:00+03:00', '2026-12-10').key).toBe('today')
    expect(V.lastSignInLabel('2026-12-09T16:15:00+03:00', '2026-12-10').key).toBe('yesterday')
    expect(V.lastSignInLabel('2026-12-08T10:30:00+03:00', '2026-12-10').key).toBe('date')
    expect(V.lastSignInLabel('2026-12-09T22:30:00Z', '2026-12-10').key).toBe('today') // 01:30 Riyadh
    expect(V.lastSignInLabel(null, '2026-12-10').key).toBe('never')
  })

  it('status: invited until the link expires (decision 62)', () => {
    const majed = users.find((u) => u.id === 'u-majed')
    expect(V.userDisplayStatus(majed, '2026-12-10T10:00:00+03:00')).toBe('invited')
    expect(V.userDisplayStatus(majed, '2026-12-16T10:00:00+03:00')).toBe('inviteExpired')
    expect(V.userDisplayStatus({ status: 'active' })).toBe('active')
  })

  it('role counts = the Figma roles card (1 / 3 / 4 / 2 / 2)', () => {
    const c = V.roleCounts(users)
    expect(roles.map((r) => c[r.id])).toEqual([1, 3, 4, 2, 2])
  })

  it('initials', () => {
    expect(V.initialsOf('Lama Al Shehri')).toBe('LS')
    expect(V.initialsOf('لمى الشهري')).toBe('لش')
    expect(V.initialsOf('Sara')).toBe('S')
  })
})

describe('validation', () => {
  it('ids and contacts', () => {
    expect(V.isCr('1010563278')).toBe(true)
    expect(V.isCr('101056327')).toBe(false)
    expect(V.isVatNo('310563278900003')).toBe(true)
    expect(V.isVatNo('300000000000001')).toBe(false)
    expect(V.isNationalAddress('RHNA3251')).toBe(true)
    expect(V.isNationalAddress('RHN32511')).toBe(false)
    expect(V.normalizeMobile('055 000 7721')).toBe('550007721')
    expect(V.normalizeMobile('+966 55 418 7721')).toBe('554187721')
    expect(V.normalizeMobile('0461234567')).toBe(null)
    expect(V.formatMobile('554187721')).toBe('055 418 7721')
    expect(V.mobileForInput('055 000 7721')).toBe('55 000 7721')
    expect(V.normalizeIban('sa44 8000 0123 4567 8901 2345')).toBe('SA44 8000 0123 4567 8901 2345')
    expect(V.normalizeIban('SA44 8000')).toBe(null)
    expect(V.isEmail('lama@alrayhan-pharma.sa')).toBe(true)
    expect(V.isEmail('lama@')).toBe(false)
  })

  it('thresholds: bounds of decision 68 and the purchasing limit', () => {
    const ok = { targetCoverDays: 30, leadTimeDays: 3, safetyStockDays: 7, nearExpiryWindowDays: 90, minMarginPct: 8, maxNearExpiryDiscountPct: 25, autoApprovePoUnderHalalas: 2000000, assistantDraftsListings: true, nearExpiryAlerts: true }
    expect(V.validateThresholds(ok, { poLimitHalalas: 2000000 })).toBe(null)
    expect(V.validateThresholds({ ...ok, targetCoverDays: 181 })).toEqual({ field: 'targetCoverDays', code: 'thresholdInvalid' })
    expect(V.validateThresholds({ ...ok, leadTimeDays: 2.5 })).toEqual({ field: 'leadTimeDays', code: 'thresholdInvalid' })
    expect(V.validateThresholds({ ...ok, nearExpiryWindowDays: 6 })).toMatchObject({ field: 'nearExpiryWindowDays' })
    expect(V.validateThresholds({ ...ok, autoApprovePoUnderHalalas: 2000100 }, { poLimitHalalas: 2000000 })).toEqual({ field: 'autoApprovePoUnderHalalas', code: 'autoApproveAboveLimit' })
    expect(V.validateThresholds({ ...ok, nearExpiryAlerts: 'yes' })).toMatchObject({ field: 'nearExpiryAlerts' })
  })

  it('logo data URLs', () => {
    expect(V.checkLogo('data:image/png;base64,iVBORw0KGgo=')).toMatchObject({ ok: true })
    expect(V.checkLogo('data:image/gif;base64,R0lG')).toEqual({ error: 'logoInvalid' })
    expect(V.checkLogo(`data:image/png;base64,${'A'.repeat(1_400_000)}`)).toEqual({ error: 'logoTooBig' })
  })

  it('option keys of stored labels', () => {
    const ar = require('../../messages/ar/settings.json').company
    const en = require('../../messages/en/settings.json').company
    expect(V.keyOfLabel(org.type, ar.businessTypes_proposed, en.businessTypes_proposed)).toBe('pharmacy')
    expect(V.keyOfLabel(org.city, ar.cities_proposed, en.cities_proposed)).toBe('riyadh')
    expect(V.keyOfLabel({ ar: 'غير', en: 'Other' }, ar.businessTypes_proposed, en.businessTypes_proposed)).toBe(null)
  })
})
