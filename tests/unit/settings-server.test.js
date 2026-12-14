import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

vi.mock('server-only', () => ({}))

// Settings writes on a temp copy of the seed (same pattern as wave5 / wave6 plumbing tests).
let store
let S
beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-settings-'))
  await fs.cp(path.join(process.cwd(), 'data', 'seed'), path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  S = await import('@/lib/server/settings')
})

const locked = (fn) => store.withStoreLock(fn)
const codeOf = (p) => p.then(() => null, (e) => e.code)

describe('company', () => {
  const body = {
    locale: 'en', name: 'Al Rayhan Pharmacy', type: 'pharmacy', cr: '1000000001', vatNo: '300000000000001', city: 'jeddah',
    nationalAddress: 'rhna3251', mobile: '55 418 7721', purchasingEmail: 'buy@alrayhan.sa', documents: { printLogo: false, hijriFirst: true },
  }
  it('saves the current locale name, keeps the other, maps type / city to both languages; placeholders may stay', async () => {
    const org = await locked(() => S.saveCompanyLocked(body))
    expect(org.name).toEqual({ ar: 'صيدلية الريحان الطبية', en: 'Al Rayhan Pharmacy' })
    expect(org.city).toEqual({ ar: 'جدة', en: 'Jeddah' })
    expect(org.type).toEqual({ ar: 'صيدلية', en: 'Pharmacy' })
    expect(org).toMatchObject({ nationalAddress: 'RHNA3251', mobile: '055 418 7721', purchasingEmail: 'buy@alrayhan.sa', documents: { printLogo: false, hijriFirst: true } })
    expect((await store.readCollection('org')).cr).toBe('1000000001')
  })
  it('rejects bad values', async () => {
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, cr: '123' })))).toBe('crInvalid')
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, vatNo: '300000000000002' })))).toBe('vatNoInvalid')
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, type: 'bakery' })))).toBe('typeInvalid')
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, mobile: '0461234' })))).toBe('mobileInvalid')
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, nationalAddress: 'AB12' })))).toBe('nationalAddressInvalid')
    expect(await codeOf(locked(() => S.saveCompanyLocked({ ...body, name: 'A' })))).toBe('nameInvalid')
  })
  it('logo: data URL stored, wrong type 400, too big 413', async () => {
    const org = await locked(() => S.saveLogoLocked({ dataUrl: 'data:image/png;base64,iVBORw0KGgo=' }))
    expect(org.logo).toMatch(/^data:image\/png/)
    const err = await locked(() => S.saveLogoLocked({ dataUrl: `data:image/png;base64,${'A'.repeat(1_400_000)}` })).catch((e) => e)
    expect([err.code, err.status]).toEqual(['logoTooBig', 413])
    expect(await codeOf(locked(() => S.saveLogoLocked({ dataUrl: 'hello' })))).toBe('logoInvalid')
    expect((await locked(() => S.saveLogoLocked({ remove: true }))).logo).toBe(null)
  })
})

describe('branches', () => {
  it('group switch is stored and read by visibility; locked → 409', async () => {
    const res = await locked(() => S.setBranchModulesLocked({ branchId: 'br-malaz', groups: { selling: true } }))
    expect(res).toMatchObject({ onCount: 11, total: 11 })
    const malaz = (await store.readCollection('org')).branches.find((b) => b.id === 'br-malaz')
    expect(malaz).toMatchObject({ sell: true, modules: {}, status: 'active' })
    const err = await locked(() => S.setBranchModulesLocked({ branchId: 'br-malaz', modules: { stock: false } })).catch((e) => e)
    expect([err.code, err.status]).toEqual(['moduleLocked', 409])
    expect(await codeOf(locked(() => S.setBranchModulesLocked({ branchId: 'nope', groups: { buying: false } })))).toBe('branchNotFound')
  })
  it('add branch: all modules on, unique name', async () => {
    const { branch } = await locked(() => S.addBranchLocked({ name: { ar: 'فرع الروضة', en: 'Al Rawdah' }, district: 'حي الروضة', city: 'riyadh', managerId: 'u-turki' }))
    expect(branch).toMatchObject({ id: 'br-al-rawdah', isMain: false, buy: true, sell: true, modules: {}, status: 'active' })
    expect(branch.area.ar).toBe('الرياض · حي الروضة')
    expect((await store.readCollection('org')).branches).toHaveLength(4)
    expect(await codeOf(locked(() => S.addBranchLocked({ name: { ar: 'فرع الملز', en: 'Malaz 2' }, city: 'riyadh', managerId: 'u-turki' })))).toBe('branchExists')
    expect(await codeOf(locked(() => S.addBranchLocked({ name: { ar: 'فرع جديد', en: 'New' }, city: 'riyadh', managerId: 'u-nope' })))).toBe('userNotFound')
  })
})

describe('users', () => {
  const invite = { name: 'لمى الشهري', mobile: '0561237788', email: 'lama@alrayhan-pharma.sa', branchId: 'br-olaya', roleId: 'role-purchasing', channels: ['whatsapp', 'email'] }
  it('invite: user stored as invited with a 7-day link, sent on the chosen channels', async () => {
    const { user, sentVia } = await locked(() => S.inviteUserLocked(invite, { userId: 'u-reem' }))
    expect(user).toMatchObject({ id: 'u-lama', status: 'invited', branchIds: ['br-olaya'], mobile: '056 123 7788', invitedBy: 'u-reem', lastSignInAt: null })
    expect(Date.parse(user.inviteExpiresAt) - Date.parse(user.invitedAt)).toBe(7 * 86400000)
    expect(sentVia.whatsapp).toBeTruthy()
    expect(sentVia.email).toBeTruthy()
    expect(sentVia.sms).toBe(null)
    expect(await store.readCollection('users')).toHaveLength(13)
    expect(await codeOf(locked(() => S.inviteUserLocked(invite, { userId: 'u-reem' })))).toBe('userExists')
  })
  it('invite errors', async () => {
    expect(await codeOf(locked(() => S.inviteUserLocked({ ...invite, channels: [] })))).toBe('channelsInvalid')
    expect(await codeOf(locked(() => S.inviteUserLocked({ ...invite, channels: ['print'] })))).toBe('channelsInvalid')
    expect(await codeOf(locked(() => S.inviteUserLocked({ ...invite, roleId: 'role-x' })))).toBe('roleNotFound')
    expect(await codeOf(locked(() => S.inviteUserLocked({ ...invite, branchId: 'br-x' })))).toBe('branchNotFound')
    expect(await codeOf(locked(() => S.inviteUserLocked({ ...invite, mobile: '123' })))).toBe('mobileInvalid')
    const all = await locked(() => S.inviteUserLocked({ ...invite, branchId: 'all' }))
    expect(all.user.branchIds).toBe('all')
  })
  it('resend renews the link; active users → notInvited; change role (not your own)', async () => {
    const { user } = await locked(() => S.resendInviteLocked({ userId: 'u-majed' }))
    expect(user.inviteSentVia.whatsapp && user.inviteSentVia.email).toBeTruthy()
    expect(Date.parse(user.inviteExpiresAt)).toBeGreaterThan(Date.parse('2026-12-15T11:00:00+03:00'))
    expect(await codeOf(locked(() => S.resendInviteLocked({ userId: 'u-saad' })))).toBe('notInvited')
    const r = await locked(() => S.changeRoleLocked({ userId: 'u-saad', roleId: 'role-purchasing' }, { userId: 'u-reem' }))
    expect(r.user.roleId).toBe('role-purchasing')
    expect(await codeOf(locked(() => S.changeRoleLocked({ userId: 'u-reem', roleId: 'role-stock' }, { userId: 'u-reem' })))).toBe('notAllowed')
  })
})

describe('payment and thresholds', () => {
  const pay = { locale: 'ar', vatNo: '310563278900003', pricesIncludeVat: true, eInvoiceQr: true, methods: { bankTransfer: true, card: false, terms: true }, bank: { iban: 'SA4480000123456789012345', holder: 'صيدلية الريحان' } }
  it('payment: methods, IBAN grouped, payout label; rate / prefix untouched', async () => {
    const org = await locked(() => S.savePaymentLocked({ ...pay, vatRatePct: 5, invoicePrefix: 'X-' }))
    expect(org.paymentMethods).toMatchObject({ bankTransfer: true, card: false, terms: true, pricesIncludeVat: true, termsDays: 30 })
    expect(org.bank).toMatchObject({ iban: 'SA44 8000 0123 4567 8901 2345', account: '····2345', holder: { ar: 'صيدلية الريحان', en: 'Al Rayhan Medical Pharmacy' } })
    expect(org.bank.payoutLabel.en).toBe('Current account ····2345')
    expect([org.vatRatePct, org.invoicePrefix, org.vatNo]).toEqual([15, 'INV-1448-', '310563278900003'])
    expect(await codeOf(locked(() => S.savePaymentLocked({ ...pay, methods: { bankTransfer: false, card: false, terms: false } })))).toBe('noPaymentMethod')
    expect(await codeOf(locked(() => S.savePaymentLocked({ ...pay, bank: { ...pay.bank, iban: 'DE44' } })))).toBe('ibanInvalid')
  })
  it('thresholds: merged into settings.thresholds; alerts switch sets all three; field errors', async () => {
    const body = { targetCoverDays: 45, leadTimeDays: 5, safetyStockDays: 10, nearExpiryWindowDays: 60, minMarginPct: 10, maxNearExpiryDiscountPct: 30, autoApprovePoUnderHalalas: 1500000, assistantDraftsListings: false, nearExpiryAlerts: false }
    const { thresholds } = await locked(() => S.saveThresholdsLocked(body))
    expect(thresholds).toMatchObject({ ...body, nearExpiryAlerts: { inApp: false, email: false, whatsapp: false }, approverUserId: 'u-reem', soReplyHours: 4 })
    expect((await store.readCollection('settings')).thresholds.targetCoverDays).toBe(45)
    const err = await locked(() => S.saveThresholdsLocked({ ...body, autoApprovePoUnderHalalas: 2500000 })).catch((e) => e)
    expect([err.code, err.field]).toEqual(['autoApproveAboveLimit', 'autoApprovePoUnderHalalas'])
    const err2 = await locked(() => S.saveThresholdsLocked({ ...body, minMarginPct: 91 })).catch((e) => e)
    expect([err2.code, err2.field]).toEqual(['thresholdInvalid', 'minMarginPct'])
  })
})
