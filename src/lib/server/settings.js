import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { getSession } from './session'
import { sendToAddressLocked } from './outbound'
import { businessNow } from './procurement'
import { isLive } from '@/lib/domain/stock'
import { nextDocNo } from '@/lib/domain/ids'
import { toHijri } from '@/lib/dates'
import * as V from '@/lib/domain/settings-view'
import arMessages from '../../../messages/ar/settings.json'
import enMessages from '../../../messages/en/settings.json'

/**
 * Settings (Wave 6, map §2): page reads and the admin-only writes. Functions ending in `Locked` run inside withStoreLock
 * (the action routes take it). Writes are admin only (decision 60): 403 adminOnly for any other role.
 */

const TYPES = { ar: arMessages.company.businessTypes_proposed, en: enMessages.company.businessTypes_proposed }
const CITIES = { ar: arMessages.company.cities_proposed, en: enMessages.company.cities_proposed }
const INVITE_DAYS = 7
const INVITE_CHANNELS = ['whatsapp', 'sms', 'email']
const LOCALES = ['ar', 'en']

export const isAdmin = (role) => role?.modules === '*'

/** Session for a Settings write: the admin role only (decision 60). */
export async function adminSession() {
  const session = await getSession()
  if (!session.user || !isAdmin(session.role)) throw new ActionError('adminOnly', 403)
  return session
}

// ── reads ────────────────────────────────────────────────────────────────────

/** Σ live batch qty × cost per branch (decision 12). */
function stockValueByBranch(batches) {
  const out = {}
  for (const b of batches) if (isLive(b)) out[b.branchId] = (out[b.branchId] ?? 0) + b.qtyOnHand * b.costHalalas
  return out
}

/** The next free sales invoice number (sequence part), from the stored invoices (decision 54). */
function nextInvoiceSeq(invoices, org, today) {
  const prefix = org.invoicePrefix ?? 'INV-'
  const ids = invoices.map((i) => i.id).filter((id) => String(id).startsWith(prefix))
  const next = nextDocNo(ids, 'INV', toHijri(today).year)
  return next.slice(next.lastIndexOf('-') + 1)
}

/**
 * One section's data. { noAccess: true } for a non-admin (Q15). Common: { section, today, now }.
 * opts: { page } (users) · { branch } (branches, ?branch=).
 */
export async function getSettingsSection(section, { page, branch: requestedBranch } = {}) {
  const session = await getSession()
  if (!session.user || !isAdmin(session.role)) return { section, noAccess: true }
  const { org, settings } = session
  const branches = org.branches ?? []
  const { at } = await businessNow()
  const base = { section, today: settings.today, now: at, currentUserId: session.user.id }

  if (section === 'company') {
    return {
      ...base,
      org: {
        name: org.name, initials: org.initials ?? null, logo: org.logo ?? null, onNabdiSince: org.onNabdiSince, branchCount: branches.length,
        typeKey: V.keyOfLabel(org.type, TYPES.ar, TYPES.en), type: org.type, cr: org.cr ?? '', vatNo: org.vatNo ?? '',
        cityKey: V.keyOfLabel(org.city, CITIES.ar, CITIES.en), city: org.city, nationalAddress: org.nationalAddress ?? '', address: org.address ?? null,
        mobile: org.mobile ?? '', purchasingEmail: org.purchasingEmail ?? '', documents: { printLogo: org.documents?.printLogo !== false, hijriFirst: org.documents?.hijriFirst !== false },
      },
    }
  }

  if (section === 'branches') {
    const [users, batches] = await Promise.all([readCollection('users'), readCollection('batches')])
    const values = stockValueByBranch(batches)
    const rows = branches.map((b) => {
      const manager = users.find((u) => u.id === b.managerId)
      return {
        id: b.id, shortName: b.shortName ?? b.name, area: b.area ?? null, isMain: !!b.isMain,
        managerName: manager?.name ?? null, usersCount: V.usersPerBranch(users, b.id),
        summary: V.branchModulesSummary(b), status: V.branchDisplayStatus(b), stockValueHalalas: values[b.id] ?? 0,
      }
    })
    const selected = V.defaultModulesBranch(branches, { requested: requestedBranch, sessionBranchId: session.branch?.id })
    return {
      ...base,
      rows,
      totalStockHalalas: rows.reduce((s, r) => s + r.stockValueHalalas, 0),
      selected: selected && { id: selected.id, shortName: selected.shortName ?? selected.name, groups: V.branchGroups(selected) },
      managers: users.filter((u) => u.status === 'active').map((u) => ({ id: u.id, name: u.name })),
    }
  }

  if (section === 'users') {
    const [users, roles] = await Promise.all([readCollection('users'), readCollection('roles')])
    const counts = V.roleCounts(users)
    const all = users.map((u) => ({
      id: u.id, name: u.name, title: u.title ?? null, roleId: u.roleId, status: V.userDisplayStatus(u, at),
      branches: V.userBranchesLabel(u, branches), lastSignIn: V.lastSignInLabel(u.lastSignInAt, settings.today),
      inviteChannels: INVITE_CHANNELS.filter((c) => u.inviteSentVia?.[c]),
    }))
    const size = V.USERS_PAGE_SIZE
    const pages = Math.max(1, Math.ceil(all.length / size))
    const p = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), pages)
    const purchasing = roles.find((r) => r.id === 'role-purchasing')
    return {
      ...base,
      users: all.slice((p - 1) * size, p * size),
      page: p, pages, total: all.length, from: all.length ? (p - 1) * size + 1 : 0, to: Math.min(p * size, all.length),
      branches: branches.map((b) => ({ id: b.id, shortName: b.shortName ?? b.name })),
      roles: roles.map((r) => ({ id: r.id, name: r.name, count: counts[r.id] ?? 0, poLimitHalalas: r.poLimitHalalas ?? null, icon: V.ROLE_ICONS[r.id] ?? 'profile-2-user' })),
      purchasingLimitHalalas: purchasing?.poLimitHalalas ?? null,
    }
  }

  if (section === 'payment') {
    const invoices = await readCollection('invoices')
    return {
      ...base,
      org: {
        vatNo: org.vatNo ?? '', vatRatePct: org.vatRatePct ?? 15, paymentMethods: org.paymentMethods ?? {}, bank: org.bank ?? {},
        invoicePrefix: org.invoicePrefix ?? 'INV-', nextInvoiceNo: nextInvoiceSeq(invoices, org, settings.today),
      },
    }
  }

  if (section === 'assistant') {
    const roles = await readCollection('roles')
    return { ...base, thresholds: settings.thresholds ?? {}, purchasingLimitHalalas: roles.find((r) => r.id === 'role-purchasing')?.poLimitHalalas ?? null }
  }

  throw new Error(`unknown settings section ${section}`)
}

// ── writes (inside withStoreLock) ───────────────────────────────────────────

const updateOrg = (fn) => updateCollection('org', (org) => fn(org))
const localeOf = (l) => (LOCALES.includes(l) ? l : 'ar')

/** Company: identity fields + documents switches. name edits the current locale only (Q7); type / city come from the lists. */
export async function saveCompanyLocked(body = {}) {
  const locale = localeOf(body.locale)
  const org = await readCollection('org')
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!V.textOk(name, 2, 80)) throw new ActionError('nameInvalid')
  if (!V.BUSINESS_TYPES.includes(body.type)) throw new ActionError('typeInvalid')
  const cr = String(body.cr ?? '').trim()
  // A stored placeholder (decision 17) may be saved back unchanged; a new value must be valid.
  if (cr !== org.cr && !V.isCr(cr)) throw new ActionError('crInvalid')
  const vatNo = String(body.vatNo ?? '').replace(/\s/g, '')
  if (vatNo !== org.vatNo && !V.isVatNo(vatNo)) throw new ActionError('vatNoInvalid')
  if (body.city != null && body.city !== '' && !V.CITIES.includes(body.city)) throw new ActionError('cityInvalid')
  const na = String(body.nationalAddress ?? '').replace(/\s/g, '').toUpperCase()
  if (na && !V.isNationalAddress(na)) throw new ActionError('nationalAddressInvalid')
  let mobile = org.mobile ?? null
  if (body.mobile != null && String(body.mobile).trim() !== '') {
    const n = V.normalizeMobile(body.mobile)
    if (!n) throw new ActionError('mobileInvalid')
    mobile = V.formatMobile(n)
  } else mobile = null
  const email = String(body.purchasingEmail ?? '').trim()
  if (email && !V.isEmail(email)) throw new ActionError('emailInvalid')
  const docs = body.documents ?? {}
  if (typeof docs.printLogo !== 'boolean' || typeof docs.hijriFirst !== 'boolean') throw new ActionError('invalidBody')
  // The rest of the app reads shortName / initials / whatsapp, and the notification channels default to the
  // company contacts: keep them in step (review M4 / M5). A renamed org shows its new name everywhere.
  const renamed = (org.name?.[locale] ?? '') !== name
  const settings = await readCollection('settings')
  const ntf = settings.notifications
  if (ntf) {
    const same = (a, b) => V.normalizeMobile(a ?? '') && V.normalizeMobile(a ?? '') === V.normalizeMobile(b ?? '')
    const next = structuredClone(ntf)
    if (mobile && ntf.whatsapp && same(ntf.whatsapp.number, org.mobile)) next.whatsapp.number = mobile
    if (mobile && ntf.sms && same(ntf.sms.number, org.mobile)) next.sms.number = mobile
    if (email && ntf.email && String(ntf.email.address ?? '').toLowerCase() === String(org.purchasingEmail ?? '').toLowerCase()) next.email.address = email
    await updateCollection('settings', (s) => ({ ...s, notifications: next }))
  }
  return updateOrg((o) => ({
    ...o,
    name: { ...(o.name ?? {}), [locale]: name },
    ...(renamed ? { shortName: { ...(o.shortName ?? {}), [locale]: name }, initials: { ...(o.initials ?? {}), [locale]: V.initialsOf(name) } } : {}),
    whatsapp: mobile ?? o.whatsapp ?? null,
    type: { ar: TYPES.ar[body.type], en: TYPES.en[body.type] },
    cr, vatNo,
    city: body.city ? { ar: CITIES.ar[body.city], en: CITIES.en[body.city] } : null,
    nationalAddress: na || null,
    mobile,
    purchasingEmail: email || null,
    documents: { ...(o.documents ?? {}), printLogo: docs.printLogo, hijriFirst: docs.hijriFirst },
  }))
}

/** Logo: a PNG / JPG / SVG data URL ≤ 1 MB (decision 69), or { remove: true }. */
export async function saveLogoLocked({ dataUrl, remove } = {}) {
  if (remove === true) return updateOrg((o) => ({ ...o, logo: null }))
  const check = V.checkLogo(dataUrl)
  if (check.error) throw new ActionError(check.error, check.error === 'logoTooBig' ? 413 : 400)
  return updateOrg((o) => ({ ...o, logo: dataUrl }))
}

/** Branch modules card (decision 61): group / module switches; locked keys → 409 moduleLocked. Returns { branch, onCount, total }. */
export async function setBranchModulesLocked({ branchId, groups, modules } = {}) {
  const org = await readCollection('org')
  const b = (org.branches ?? []).find((x) => x.id === branchId)
  if (!b) throw new ActionError('branchNotFound', 404)
  const res = V.applyBranchModules(b, { groups: groups ?? {}, modules: modules ?? {} })
  if (res.error) throw new ActionError(res.error, res.error === 'moduleLocked' ? 409 : 400)
  await updateOrg((o) => ({ ...o, branches: o.branches.map((x) => (x.id === branchId ? res.branch : x)) }))
  const s = V.branchModulesSummary(res.branch)
  return { branch: res.branch, onCount: s.on, total: s.total }
}

/** Add branch (`_proposed`, Q17): starts with every module on. */
export async function addBranchLocked({ name = {}, district, city, managerId, buy = true, sell = true } = {}) {
  const ar = typeof name.ar === 'string' ? name.ar.trim() : ''
  const en = typeof name.en === 'string' ? name.en.trim() : ''
  if (!V.textOk(ar, 2, 60) || !V.textOk(en, 2, 60)) throw new ActionError('nameInvalid')
  const dist = typeof district === 'string' ? district.trim() : ''
  if (dist.length > 60) throw new ActionError('invalidBody')
  if (!V.CITIES.includes(city)) throw new ActionError('cityInvalid')
  if (typeof buy !== 'boolean' || typeof sell !== 'boolean') throw new ActionError('invalidBody')
  const [org, users] = await Promise.all([readCollection('org'), readCollection('users')])
  if (!users.some((u) => u.id === managerId)) throw new ActionError('userNotFound', 404)
  const branches = org.branches ?? []
  const same = (a, b) => a.trim().toLowerCase() === String(b ?? '').trim().toLowerCase()
  if (branches.some((b) => same(ar, b.shortName?.ar) || same(ar, b.name?.ar) || same(en, b.shortName?.en) || same(en, b.name?.en))) throw new ActionError('branchExists', 409)
  let id = `br-${V.slugOf(en) || 'branch'}`
  for (let i = 2; branches.some((b) => b.id === id); i++) id = `br-${V.slugOf(en) || 'branch'}-${i}`
  const area = (l) => (dist ? `${CITIES[l][city]} · ${dist}` : CITIES[l][city])
  const modules = {}
  if (!buy) for (const k of V.MODULE_GROUPS.buying) modules[k] = false
  if (!sell) for (const k of V.MODULE_GROUPS.selling) modules[k] = false
  const branch = {
    id, name: { ar, en }, shortName: { ar, en }, area: { ar: area('ar'), en: area('en') }, managerId,
    isMain: false, buy, sell, modules,
  }
  branch.status = V.STORED_STATUS[V.branchDisplayStatus(branch)]
  await updateOrg((o) => ({ ...o, branches: [...(o.branches ?? []), branch] }))
  // the manager can open and run the new branch (review M6)
  await updateCollection('users', (rows) => rows.map((u) => (u.id === managerId && Array.isArray(u.branchIds) && !u.branchIds.includes(id) ? { ...u, branchIds: [...u.branchIds, id] } : u)))
  return { branch }
}

const channelsOf = (channels) => {
  const list = Array.isArray(channels) ? [...new Set(channels)] : []
  if (!list.length || list.some((c) => !INVITE_CHANNELS.includes(c))) throw new ActionError('channelsInvalid')
  return list
}

/** Invite user (decision 62): status invited, link valid 7 days, sent by WhatsApp / SMS / email (never app-only). */
export async function inviteUserLocked({ name, mobile, email, branchId, roleId, channels } = {}, { userId } = {}) {
  const { at } = await businessNow()
  const n = typeof name === 'string' ? name.trim() : ''
  if (!V.textOk(n, 2, 60)) throw new ActionError('nameInvalid')
  const m = V.normalizeMobile(mobile)
  if (!m) throw new ActionError('mobileInvalid')
  const em = typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (!V.isEmail(em)) throw new ActionError('emailInvalid')
  const list = channelsOf(channels)
  const [org, users, roles] = await Promise.all([readCollection('org'), readCollection('users'), readCollection('roles')])
  if (branchId !== 'all' && !(org.branches ?? []).some((b) => b.id === branchId)) throw new ActionError('branchNotFound', 404)
  const role = roles.find((r) => r.id === roleId)
  if (!role) throw new ActionError('roleNotFound', 404)
  if (users.some((u) => V.normalizeMobile(u.mobile) === m || String(u.email ?? '').toLowerCase() === em)) throw new ActionError('userExists', 409)
  let id = `u-${V.slugOf(em.split('@')[0]) || 'user'}`
  for (let i = 2; users.some((u) => u.id === id); i++) id = `u-${V.slugOf(em.split('@')[0]) || 'user'}-${i}`
  const { sentVia, skipped } = await sendToAddressLocked({
    to: { whatsapp: m, sms: m, email: em }, channels: list, template: 'user-invite',
    params: { org: org.name, role: role.name, link: `/invite/${id}` }, ref: { type: 'user', id }, at,
  })
  if (!sentVia.whatsapp && !sentVia.sms && !sentVia.email) throw new ActionError('inviteNotSent', 409)
  const initials = V.initialsOf(n)
  const user = {
    id, name: { ar: n, en: n }, initials: { ar: initials, en: initials }, title: { ar: '', en: '' }, roleId,
    branchId: branchId === 'all' ? ((org.branches ?? []).find((b) => b.isMain)?.id ?? org.branches?.[0]?.id ?? null) : branchId,
    branchIds: branchId === 'all' ? 'all' : [branchId],
    status: 'invited', mobile: V.formatMobile(m), email: em, lastSignInAt: null,
    invitedAt: at, inviteExpiresAt: new Date(Date.parse(at) + INVITE_DAYS * 86400000).toISOString(), invitedBy: userId ?? null, inviteSentVia: sentVia,
  }
  await updateCollection('users', (rows) => [...rows, user])
  return { user, sentVia, skipped }
}

/** Resend an invite (`_proposed`, Q17): new 7-day window; channels default to the ones used last time. */
export async function resendInviteLocked({ userId: target, channels } = {}) {
  const { at } = await businessNow()
  const users = await readCollection('users')
  const u = users.find((x) => x.id === target)
  if (!u) throw new ActionError('userNotFound', 404)
  if (u.status !== 'invited') throw new ActionError('notInvited', 409)
  const used = INVITE_CHANNELS.filter((c) => u.inviteSentVia?.[c])
  const list = channelsOf(channels ?? (used.length ? used : ['whatsapp', 'email']))
  const m = V.normalizeMobile(u.mobile)
  const { sentVia } = await sendToAddressLocked({ to: { whatsapp: m, sms: m, email: u.email }, channels: list, template: 'user-invite', params: { link: `/invite/${u.id}` }, ref: { type: 'user', id: u.id }, at })
  if (!sentVia.whatsapp && !sentVia.sms && !sentVia.email) throw new ActionError('inviteNotSent', 409)
  let user
  await updateCollection('users', (rows) => rows.map((x) => {
    if (x.id !== u.id) return x
    user = { ...x, inviteExpiresAt: new Date(Date.parse(at) + INVITE_DAYS * 86400000).toISOString(), inviteSentVia: sentVia }
    return user
  }))
  return { user, sentVia }
}

/** Change a user's role (`_proposed`, Q17). Not your own (you'd lock yourself out of Settings). */
export async function changeRoleLocked({ userId: target, roleId } = {}, { userId } = {}) {
  const [users, roles] = await Promise.all([readCollection('users'), readCollection('roles')])
  if (!users.some((u) => u.id === target)) throw new ActionError('userNotFound', 404)
  if (!roles.some((r) => r.id === roleId)) throw new ActionError('roleNotFound', 404)
  if (target === userId) throw new ActionError('notAllowed', 403)
  let user
  await updateCollection('users', (rows) => rows.map((x) => (x.id === target ? (user = { ...x, roleId }) : x)))
  return { user }
}

/** Payment & VAT (decision 69): rate, prefix and next number are read-only, not taken from the body. */
export async function savePaymentLocked(body = {}) {
  const locale = localeOf(body.locale)
  const org = await readCollection('org')
  const vatNo = String(body.vatNo ?? '').replace(/\s/g, '')
  if (vatNo !== org.vatNo && !V.isVatNo(vatNo)) throw new ActionError('vatNoInvalid')
  const methods = body.methods ?? {}
  for (const k of ['bankTransfer', 'card', 'terms']) if (typeof methods[k] !== 'boolean') throw new ActionError('invalidBody')
  if (!methods.bankTransfer && !methods.card && !methods.terms) throw new ActionError('noPaymentMethod')
  if (typeof body.pricesIncludeVat !== 'boolean' || typeof body.eInvoiceQr !== 'boolean') throw new ActionError('invalidBody')
  const iban = V.normalizeIban(body.bank?.iban)
  if (!iban) throw new ActionError('ibanInvalid')
  const holder = typeof body.bank?.holder === 'string' ? body.bank.holder.trim() : ''
  if (!V.textOk(holder, 2, 80)) throw new ActionError('holderInvalid')
  const last4 = iban.replace(/\s/g, '').slice(-4)
  return updateOrg((o) => ({
    ...o,
    vatNo,
    paymentMethods: { ...(o.paymentMethods ?? {}), bankTransfer: methods.bankTransfer, card: methods.card, terms: methods.terms, pricesIncludeVat: body.pricesIncludeVat, eInvoiceQr: body.eInvoiceQr },
    bank: {
      ...(o.bank ?? {}), iban, holder: { ...(o.bank?.holder ?? {}), [locale]: holder }, account: `····${last4}`,
      payoutLabel: { ar: `الحساب الجاري ····${last4}`, en: `Current account ····${last4}` },
    },
  }))
}

/** A thresholds problem tied to one field (the route answers { error, field }). */
export class FieldError extends ActionError {
  constructor(code, field, status = 400) { super(code, status); this.field = field }
}

/** Assistant thresholds (decision 68): merged into settings.thresholds; the next assistant run uses them. */
export async function saveThresholdsLocked(body = {}) {
  const roles = await readCollection('roles')
  const poLimitHalalas = roles.find((r) => r.id === 'role-purchasing')?.poLimitHalalas ?? null
  const bad = V.validateThresholds(body, { poLimitHalalas })
  if (bad) throw new FieldError(bad.code, bad.field)
  const patch = {}
  for (const k of Object.keys(V.THRESHOLD_BOUNDS)) patch[k] = body[k]
  patch.autoApprovePoUnderHalalas = body.autoApprovePoUnderHalalas
  patch.assistantDraftsListings = body.assistantDraftsListings
  const on = body.nearExpiryAlerts
  const settings = await updateCollection('settings', (s) => ({ ...s, thresholds: { ...(s.thresholds ?? {}), ...patch, nearExpiryAlerts: { inApp: on, email: on, whatsapp: on } } }))
  return { thresholds: settings.thresholds }
}
