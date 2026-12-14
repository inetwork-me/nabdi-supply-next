import 'server-only'
import { readCollection, updateCollection } from './store'
import { ActionError } from './http'
import { businessNow } from './procurement'
import { sendToAddressLocked } from './outbound'
import { assertBranchAccess } from './access'

/**
 * Shared provider writes (Providers module; Purchase orders links to the rating). Lead-owned, `…Locked` = inside
 * withStoreLock. Decision 57: `ratings` (one per delivered PO of ours, running mean into the provider's Nabdi rating)
 * and `invites` (a business not on Nabdi yet; expired is derived on read after 14 days).
 */

export const CRITERIA = ['onTime', 'quality', 'prices', 'response']
const RATABLE = ['delivered', 'closed']
const round1 = (v) => Math.round(v * 10) / 10

/** Rate a delivered PO's provider. scores: {onTime, quality, prices, response} integers 1–5. */
export async function rateOrderLocked({ poId, scores, note = null, isPublic = true, userId }) {
  const { at } = await businessNow()
  const po = (await readCollection('purchaseOrders')).find((p) => p.id === poId)
  if (!po) throw new ActionError('poNotFound', 404)
  await assertBranchAccess(userId, po.branchId)
  if (!RATABLE.includes(po.status)) throw new ActionError('poNotDelivered', 409)
  const ratings = await readCollection('ratings')
  if (po.ratingId || ratings.some((r) => r.poId === poId)) throw new ActionError('alreadyRated', 409)
  if (!scores || typeof scores !== 'object' || CRITERIA.some((k) => !Number.isInteger(scores[k]) || scores[k] < 1 || scores[k] > 5)) throw new ActionError('scoresInvalid')
  if (note != null && !(typeof note === 'string' && note.length <= 500)) throw new ActionError('invalidBody')
  const org = await readCollection('org')
  const exact = CRITERIA.reduce((s, k) => s + scores[k], 0) / CRITERIA.length
  const overall = round1(exact)
  const id = `RAT-${String(ratings.reduce((m, r) => Math.max(m, Number(String(r.id).slice(4)) || 0), 0) + 1).padStart(4, '0')}`
  const rating = {
    id, poId, providerId: po.providerId, byOrgId: org.id, scores: Object.fromEntries(CRITERIA.map((k) => [k, scores[k]])), overall,
    note: note?.trim() || null, public: isPublic !== false, at, byUserId: userId ?? null,
  }
  await updateCollection('ratings', (rows) => [...rows, rating])
  await updateCollection('purchaseOrders', (rows) => rows.map((p) => (p.id === poId ? { ...p, ratingId: id } : p)))
  let provider
  await updateCollection('providers', (rows) => rows.map((p) => {
    if (p.id !== po.providerId) return p
    const n = p.ratingsCount ?? 0
    // Running means are kept unrounded (ratingExact / criteriaExact) so repeated ratings don't drift; the shown
    // rating / criteria stay at one decimal.
    const mean = (old, v) => (old == null ? v : (old * n + v) / (n + 1))
    const criteriaExact = Object.fromEntries(CRITERIA.map((k) => [k, mean(p.criteriaExact?.[k] ?? p.criteria?.[k], scores[k])]))
    const ratingExact = mean(p.ratingExact ?? p.rating, exact)
    const criteria = Object.fromEntries(CRITERIA.map((k) => [k, round1(criteriaExact[k])]))
    provider = { ...p, rating: round1(ratingExact), ratingExact, ratingsCount: n + 1, criteria, criteriaExact }
    return provider
  }))
  return { rating, provider: { id: provider.id, rating: provider.rating, ratingsCount: provider.ratingsCount, criteria: provider.criteria } }
}

const digits = (s) => String(s ?? '').replace(/\D/g, '')
export const INVITE_DAYS = 14

/** Invite a business to Nabdi by WhatsApp / SMS / email (never in-app only). */
export async function inviteProviderLocked({ name, mobile = null, email = null, channels, message = null, userId }) {
  const { at } = await businessNow()
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) throw new ActionError('nameInvalid')
  const m = mobile ? digits(mobile) : ''
  if (mobile && !/^(05\d{8}|9665\d{8})$/.test(m)) throw new ActionError('mobileInvalid')
  if (email && !(typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.length <= 120)) throw new ActionError('emailInvalid')
  if (!m && !email) throw new ActionError('mobileInvalid')
  if (message != null && !(typeof message === 'string' && message.length <= 500)) throw new ActionError('invalidBody')
  const providers = await readCollection('providers')
  const em = email?.trim().toLowerCase() ?? null
  const known = providers.find((p) => [p.contact, p.orderContact].some((c) => (m && digits(c?.phone).endsWith(m.slice(-9))) || (em && String(c?.email ?? '').toLowerCase() === em)))
  if (known) throw new ActionError('alreadyOnNabdi', 409)
  const invites = await readCollection('invites')
  const live = invites.find((i) => (m && digits(i.mobile) === m) || (em && i.email === em))
  if (live && Date.parse(live.expiresAt) > Date.parse(at)) throw new ActionError('alreadyInvited', 409)
  const id = `INVT-${String(invites.length + 1).padStart(4, '0')}`
  const { sentVia, skipped } = await sendToAddressLocked({ to: { whatsapp: m || null, sms: m || null, email: em }, channels, template: 'invite', params: { name: name.trim(), message }, ref: { type: 'invite', id }, at })
  if (!sentVia.whatsapp && !sentVia.sms && !sentVia.email) throw new ActionError('notSent', 409)
  const expiresAt = new Date(Date.parse(at) + INVITE_DAYS * 86400000).toISOString()
  const invite = { id, name: name.trim(), mobile: m || null, email: em, channels, message: message || null, sentVia, at, expiresAt, status: 'sent', byUserId: userId ?? null }
  await updateCollection('invites', (rows) => [...rows, invite])
  return { invite, skipped }
}

/** Invite status shown: stored 'joined' wins, else 'expired' after expiresAt, else 'sent'. */
export const inviteStatus = (inv, at) => (inv.status === 'joined' ? 'joined' : Date.parse(inv.expiresAt) <= Date.parse(at) ? 'expired' : 'sent')

/** Mark a provider preferred (or not) for our purchasing (Providers ⋯ menu). */
export async function setPreferredLocked(providerId, preferred, { userId } = {}) {
  let provider
  await updateCollection('providers', (rows) => rows.map((p) => {
    if (p.id !== providerId) return p
    provider = { ...p, status: preferred ? 'preferred' : (p.status === 'preferred' ? 'active' : p.status), preferredBy: preferred ? userId ?? null : null }
    return provider
  }))
  if (!provider) throw new ActionError('providerNotFound', 404)
  return { provider }
}
