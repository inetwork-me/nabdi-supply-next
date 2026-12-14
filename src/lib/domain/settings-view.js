// Settings (Wave 6, map §2): pure helpers shared by the server reads, the actions and the views. Unit-tested.
import { ALWAYS_ON, BRANCH_LOCKED_ON } from './visibility'

export const SECTIONS = [
  { key: 'company', icon: 'building-3', href: '/settings/company' },
  { key: 'branches', icon: 'location', href: '/settings/branches' },
  { key: 'users', icon: 'profile-2-user', href: '/settings/users' },
  { key: 'payment', icon: 'receipt-2', href: '/settings/payment' },
  { key: 'assistant', icon: 'magic-star', href: '/settings/assistant' },
]

export const USERS_PAGE_SIZE = 4

/** The 11 modules a branch can switch (decision 61). stock + settings are locked on, dashboard / notifications / help always on. */
export const SWITCHABLE = [
  'assistant', 'marketplace', 'rfq', 'compare', 'purchase-orders', 'receiving', 'listings', 'sales-orders', 'invoices', 'reports', 'providers',
]
/** Card rows (Figma groups + the three `_proposed` single-module rows), logical order. */
export const MODULE_GROUPS = {
  buying: ['marketplace', 'rfq', 'compare', 'purchase-orders', 'receiving'],
  selling: ['listings', 'sales-orders'],
  assistant: ['assistant'],
  invoices: ['invoices'],
  reports: ['reports'],
  providers: ['providers'],
}
export const GROUP_KEYS = Object.keys(MODULE_GROUPS)
export const LOCKED_MODULES = [...ALWAYS_ON, ...BRANCH_LOCKED_ON]

const isOn = (branch, key) => branch?.modules?.[key] !== false

/** { buying, selling, assistant, invoices, reports, providers } → true when every module of the group is on. */
export function branchGroups(branch) {
  const out = {}
  for (const g of GROUP_KEYS) out[g] = MODULE_GROUPS[g].every((k) => isOn(branch, k))
  if (branch?.buy === false) out.buying = false
  if (branch?.sell === false) out.selling = false
  return out
}

/**
 * The Modules cell: { on, total, off: [groupKey], line: 'allOn' | 'offLine.<group>' | 'offCount' }.
 * First line = the group that is off when exactly one is; the generic count when two or more are.
 */
export function branchModulesSummary(branch) {
  const total = SWITCHABLE.length
  const on = SWITCHABLE.filter((k) => isOn(branch, k)).length
  const groups = branchGroups(branch)
  const off = GROUP_KEYS.filter((g) => !groups[g] || MODULE_GROUPS[g].some((k) => !isOn(branch, k)))
  const line = off.length === 0 ? 'allOn' : off.length === 1 ? `offLine.${off[0]}` : 'offCount'
  return { on, total, off, line }
}

/** Status badge: main branch → main; selling off → buyingOnly; buying off → sellingOnly; else active (derived, decision 61). */
export function branchDisplayStatus(branch) {
  if (branch?.isMain) return 'main'
  const g = branchGroups(branch)
  if (!g.selling && !g.buying) return 'paused'
  if (!g.selling && g.buying) return 'buyingOnly'
  if (!g.buying && g.selling) return 'sellingOnly'
  return 'active'
}
export const STATUS_TONE = { main: 'primary', active: 'success', buyingOnly: 'warning', sellingOnly: 'warning', paused: 'secondary' }
/** The stored legacy `branch.status`, kept in step with the derived one. */
export const STORED_STATUS = { main: 'main', active: 'active', buyingOnly: 'buying-only', sellingOnly: 'selling-only', paused: 'paused' }

/**
 * Apply a modules-card change to a branch (pure). groups / modules: { key: boolean }.
 * Returns { branch } or { error: 'moduleLocked' | 'invalidBody' }. On = key removed (as the seed does).
 */
export function applyBranchModules(branch, { groups = {}, modules = {} } = {}) {
  if (typeof groups !== 'object' || groups === null || typeof modules !== 'object' || modules === null) return { error: 'invalidBody' }
  const next = { ...branch, modules: { ...(branch.modules ?? {}) } }
  const set = (key, on) => {
    if (on) delete next.modules[key]
    else next.modules[key] = false
  }
  for (const [g, v] of Object.entries(groups)) {
    if (!GROUP_KEYS.includes(g) || typeof v !== 'boolean') return { error: 'invalidBody' }
    for (const k of MODULE_GROUPS[g]) set(k, v)
    if (g === 'buying') next.buy = v
    if (g === 'selling') next.sell = v
  }
  for (const [k, v] of Object.entries(modules)) {
    if (LOCKED_MODULES.includes(k)) return { error: 'moduleLocked' }
    if (!SWITCHABLE.includes(k) || typeof v !== 'boolean') return { error: 'invalidBody' }
    set(k, v)
    // the buy / sell flags mean "the branch buys / sells at all": one module off doesn't stop the others (review M1)
    if (MODULE_GROUPS.buying.includes(k)) next.buy = MODULE_GROUPS.buying.some((m) => isOn(next, m))
    if (MODULE_GROUPS.selling.includes(k)) next.sell = MODULE_GROUPS.selling.some((m) => isOn(next, m))
  }
  next.status = STORED_STATUS[branchDisplayStatus(next)]
  return { branch: next }
}

/** Users who can work in the branch: `branchIds` 'all' or a list with it (Q5). */
export const userInBranch = (user, branchId) => user.branchIds === 'all' || (Array.isArray(user.branchIds) && user.branchIds.includes(branchId))
export const usersPerBranch = (users, branchId) => users.filter((u) => userInBranch(u, branchId)).length

/** Which branch the modules card shows: ?branch= → first branch with a module off → session branch (Q4). */
export function defaultModulesBranch(branches = [], { requested, sessionBranchId } = {}) {
  return (
    branches.find((b) => b.id === requested) ??
    branches.find((b) => branchModulesSummary(b).off.length > 0) ??
    branches.find((b) => b.id === sessionBranchId) ??
    branches[0] ??
    null
  )
}

/** Branches cell: { kind: 'all', count } | { kind: 'one', ids:[id] } | { kind: 'many', ids, count }. Unknown ids are dropped. */
export function userBranchesLabel(user, branches = []) {
  if (user.branchIds === 'all' || !Array.isArray(user.branchIds)) return { kind: 'all', count: branches.length }
  const ids = user.branchIds.filter((id) => branches.some((b) => b.id === id))
  if (ids.length === 1) return { kind: 'one', ids, count: 1 }
  if (ids.length >= branches.length && branches.length > 1) return { kind: 'all', count: branches.length }
  return { kind: 'many', ids, count: ids.length }
}

/** Riyadh calendar day of an ISO datetime. */
export function riyadhDate(iso) {
  if (!iso) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  return new Date(new Date(iso).getTime() + 3 * 3600000).toISOString().slice(0, 10)
}
const prevDay = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)

/** Last sign-in: { key: 'today' | 'yesterday' | 'date' | 'never', at, day } relative to settings.today. */
export function lastSignInLabel(at, today) {
  if (!at) return { key: 'never', at: null, day: null }
  const day = riyadhDate(at)
  if (day === today) return { key: 'today', at, day }
  if (day === prevDay(today)) return { key: 'yesterday', at, day }
  return { key: 'date', at, day }
}

/** Status shown: active / invited / inviteExpired (derived after inviteExpiresAt, decision 62) / inactive. */
export function userDisplayStatus(user, nowIso) {
  if (user.status === 'invited') {
    if (user.inviteExpiresAt && nowIso && Date.parse(user.inviteExpiresAt) < Date.parse(nowIso)) return 'inviteExpired'
    return 'invited'
  }
  if (user.status === 'inactive') return 'inactive'
  return 'active'
}
export const USER_STATUS_TONE = { active: 'success', invited: 'warning', inviteExpired: 'destructive', inactive: 'secondary' }

/** { roleId: count } over all users (invited ones count too). */
export function roleCounts(users = []) {
  const out = {}
  for (const u of users) out[u.roleId] = (out[u.roleId] ?? 0) + 1
  return out
}

export const ROLE_ICONS = {
  'role-admin': 'crown-1',
  'role-purchasing': 'shopping-cart',
  'role-stock': 'box',
  'role-sales': 'shop',
  'role-accountant': 'receipt-2',
}

/** Two-letter initials from a name ("لمى الشهري" → «لش», "Lama Al Shehri" → "LS"). */
export function initialsOf(name) {
  const words = String(name ?? '').trim().split(/\s+/).filter((w) => !/^(al|ال)$/i.test(w))
  if (!words.length) return ''
  const first = (w) => [...w.replace(/^(ال|al-?)/i, '') || w][0] ?? ''
  const out = words.length === 1 ? first(words[0]) : first(words[0]) + first(words[words.length - 1])
  return out.toUpperCase()
}

// ── validation (server and client share these) ──────────────────────────────

export const digitsOf = (s) => String(s ?? '').replace(/\D/g, '')
export const isEmail = (s) => typeof s === 'string' && s.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())
export const isCr = (s) => /^\d{10}$/.test(digitsOf(s)) && digitsOf(s) === String(s).replace(/\s/g, '')
export const isVatNo = (s) => /^3\d{13}3$/.test(String(s ?? '').replace(/\s/g, ''))
export const isNationalAddress = (s) => /^[A-Za-z]{4}\d{4}$/.test(String(s ?? '').replace(/\s/g, ''))
export const textOk = (s, min, max) => typeof s === 'string' && s.trim().length >= min && s.trim().length <= max

/** Saudi mobile → the 9 digits "5XXXXXXXX" (from 05…, 9665…, +966 5…, 5…), or null. */
export function normalizeMobile(s) {
  let d = digitsOf(s)
  if (d.startsWith('966')) d = d.slice(3)
  if (d.startsWith('0')) d = d.slice(1)
  return /^5\d{8}$/.test(d) ? d : null
}
/** "5XXXXXXXX" → "05X XXX XXXX" (the seed's spacing). */
export const formatMobile = (nine) => `0${nine.slice(0, 2)} ${nine.slice(2, 5)} ${nine.slice(5)}`
/** "055 000 7721" → "55 000 7721" (what the Phone Input Group shows after +966). */
export const mobileForInput = (stored) => {
  const n = normalizeMobile(stored)
  return n ? `${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}` : String(stored ?? '')
}

/** IBAN: SA + 22 digits, spaces ignored → grouped by 4 ("SA44 8000 …"), or null. No checksum (placeholders fail mod-97). */
export function normalizeIban(s) {
  const raw = String(s ?? '').replace(/\s/g, '').toUpperCase()
  if (!/^SA\d{22}$/.test(raw)) return null
  return raw.match(/.{1,4}/g).join(' ')
}

/** Threshold bounds (decision 68). Integers; percents too. */
export const THRESHOLD_BOUNDS = {
  targetCoverDays: [1, 180],
  leadTimeDays: [0, 60],
  safetyStockDays: [0, 60],
  nearExpiryWindowDays: [7, 365],
  minMarginPct: [0, 90],
  maxNearExpiryDiscountPct: [0, 90],
}

/**
 * Validate a thresholds body. Returns { field, code } for the first problem, or null.
 * poLimitHalalas: the purchasing role's limit (auto-approve can't be above it).
 */
export function validateThresholds(input, { poLimitHalalas } = {}) {
  for (const [field, [min, max]] of Object.entries(THRESHOLD_BOUNDS)) {
    const v = input?.[field]
    if (!Number.isInteger(v) || v < min || v > max) return { field, code: 'thresholdInvalid' }
  }
  const a = input?.autoApprovePoUnderHalalas
  if (!Number.isInteger(a) || a < 0) return { field: 'autoApprovePoUnderHalalas', code: 'thresholdInvalid' }
  if (poLimitHalalas != null && a > poLimitHalalas) return { field: 'autoApprovePoUnderHalalas', code: 'autoApproveAboveLimit' }
  for (const f of ['assistantDraftsListings', 'nearExpiryAlerts']) {
    if (typeof input?.[f] !== 'boolean') return { field: f, code: 'invalidBody' }
  }
  return null
}

export const BUSINESS_TYPES = ['pharmacy', 'hospital', 'clinic', 'medicalStore', 'careCenter', 'supplier']
export const CITIES = ['riyadh', 'jeddah', 'makkah', 'madinah', 'dammam', 'khobar', 'qassim', 'abha', 'tabuk', 'hail']

/** Option key of a stored {ar,en} label against the message lists ({key: label}), or null. */
export function keyOfLabel(value, listAr = {}, listEn = {}) {
  if (!value) return null
  const ar = typeof value === 'string' ? value : value.ar
  const en = typeof value === 'string' ? value : value.en
  return Object.keys(listAr).find((k) => listAr[k] === ar || listEn[k] === en) ?? null
}

/** Logo data URL checks: { ok } | { error: 'logoInvalid' | 'logoTooBig' }. Max 1 MB decoded. */
export const LOGO_MAX_BYTES = 1024 * 1024
export function checkLogo(dataUrl) {
  const m = /^data:image\/(png|jpeg|svg\+xml);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ''))
  if (!m) return { error: 'logoInvalid' }
  const pad = m[2].endsWith('==') ? 2 : m[2].endsWith('=') ? 1 : 0
  const bytes = (m[2].length * 3) / 4 - pad
  if (bytes > LOGO_MAX_BYTES) return { error: 'logoTooBig' }
  return { ok: true, bytes }
}

/** Slug for new ids: latin letters/digits joined by dashes. */
export const slugOf = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32)
