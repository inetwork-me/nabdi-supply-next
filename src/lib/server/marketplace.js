import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { getStockState } from './stock'
import { getCart } from './market-core'
import { addDays } from '@/lib/dates'
import {
  boughtBeforeRows, cartView, categoryKey, cheapestOffer, coverDays, dealRows, earliestDate, filterCards, isLiveOffer, lastBuyPrice,
  marketAdvice, marketApproverId, methodOfTerms, offerHighlights, parseCategories, productCards, sortCards, sortOffers, topReorder,
} from '@/lib/domain/market-view'

/**
 * Marketplace reads (WAVE4_SCREEN_MAP §2). Plain, serialisable data for the client views; copy and formatting happen
 * in the components. Data wins over Figma numbers. Business dates from settings.today.
 */

const byId = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
const leanProvider = (p) => (p ? { id: p.id, name: p.name, rating: p.rating ?? null, ordersFulfilled: p.ordersFulfilled ?? null } : null)
const leanProduct = (p) => (p ? { id: p.id, name: p.name, code: p.code, category: p.category, unit: p.unit, packSize: p.packSize ?? null, avgDaily30: p.avgDaily30 ?? 0, image: p.image ?? null } : null)
const person = (u) => (u ? { id: u.id, name: u.name } : null)

async function base() {
  const session = await getSession()
  const [offers, stats, products, providers, pos, recs, users] = await Promise.all([
    readCollection('marketOffers'), readCollection('marketStats'), readCollection('products'), readCollection('providers'),
    readCollection('purchaseOrders'), readCollection('recommendations'), readCollection('users'),
  ])
  const cart = await getCart(session.user?.id)
  return {
    session, offers, products, providers, pos, recs, users, cart,
    today: session.settings?.today,
    thresholds: session.settings?.thresholds ?? {},
    branchId: session.branch?.id ?? null,
    productsById: byId(products),
    providersById: byId(providers),
    usersById: byId(users),
    statsById: Object.fromEntries(stats.map((s) => [s.productId, s])),
  }
}

/** Branch stock of a product: Σ live batches on hand − reserved (map §2.4 "Your stock now"). */
async function branchStock(branchId) {
  const st = await getStockState({ branchId })
  return Object.fromEntries(st.products.map((r) => [r.productId, Math.max(0, r.onHand - r.reserved)]))
}

/** Filter options shared by the three tabs: providers with ≥ 1 live offer (by name) and the product categories. */
function filterOptions(b) {
  const provIds = [...new Set(b.offers.filter(isLiveOffer).map((o) => o.providerId))]
  const providers = provIds.map((id) => b.providersById[id]).filter(Boolean).map((p) => ({ id: p.id, name: p.name }))
    .sort((a, b2) => String(a.name.en).localeCompare(String(b2.name.en)))
  const cats = new Map()
  for (const p of b.products) if (p.category) cats.set(categoryKey(p.category), p.category)
  const categories = [...cats.entries()].map(([key, label]) => ({ key, label })).sort((a, c) => a.key.localeCompare(c.key))
  return { providers, categories }
}

/** The assistant tip on All products (map §2.1): the branch's top open reorder card, with the cheapest offer. */
function tipFor(b, stockById) {
  const rec = topReorder(b.recs, b.branchId)
  if (!rec) return null
  const product = b.productsById[rec.productId]
  const cheap = cheapestOffer(b.offers.filter((o) => o.productId === rec.productId))
  if (!product || !cheap) return null
  const last = lastBuyPrice(rec.productId, b.pos, { branchId: b.branchId })
  const saving = last && last.priceHalalas > cheap.priceHalalas ? last.priceHalalas - cheap.priceHalalas : null
  return {
    productId: product.id, product: leanProduct(product), qty: rec.action?.qty ?? null,
    days: coverDays(stockById[product.id] ?? 0, product.avgDaily30 ?? 0) ?? 0,
    offerId: cheap.id, priceHalalas: cheap.priceHalalas, provider: b.providersById[cheap.providerId]?.name ?? null,
    savingHalalas: saving,
  }
}

const cartCount = (cart) => cart.lines?.length ?? 0
const cartLines = (cart) => (cart.lines ?? []).map((l) => ({ offerId: l.offerId, qty: l.qty }))

/**
 * One Browse tab. tab: 'all' | 'deals' | 'boughtBefore'. f: { q, provider, category ("a,b"), delivery, expiry, period }.
 * → { tab, rows (all, filtered + sorted), filters options, tip, cartCount, cart lines, today }.
 */
export async function getMarketTab(tab, f = {}) {
  const b = await base()
  const categories = parseCategories(f.category)
  const common = { tab, today: b.today, cartCount: cartCount(b.cart), cart: cartLines(b.cart), options: filterOptions(b), categories }
  if (tab === 'deals') {
    const rows = dealRows(b, { q: f.q, provider: f.provider ?? 'all', categories, expiry: f.expiry ?? 'all' })
    return { ...common, rows, totalAll: b.offers.filter((o) => o.isDeal && isLiveOffer(o)).length }
  }
  if (tab === 'boughtBefore') {
    const rows = boughtBeforeRows(b, { q: f.q, provider: f.provider ?? 'all', categories, period: f.period })
    // The cheapest offer's minimum and availability travel with the row for "Order again".
    return { ...common, rows, totalAll: boughtBeforeRows(b, { period: '365' }).length }
  }
  const stockById = await branchStock(b.branchId)
  const all = productCards(b)
  const shortIds = b.recs.filter((r) => r.type === 'reorder' && r.status === 'open' && r.branchId === b.branchId).map((r) => r.productId)
  const rows = sortCards(filterCards(all, { q: f.q, provider: f.provider ?? 'all', categories, delivery: f.delivery ?? 'all' }), { shortIds })
  return { ...common, rows, totalAll: all.length, tip: tipFor(b, stockById) }
}

/** Product page (map §2.4). → null when the product doesn't exist or has no offers at all. */
export async function getMarketProduct(productId, { offerId = null, qty = null } = {}) {
  const b = await base()
  const product = b.productsById[productId]
  if (!product) return null
  const offers = sortOffers(b.offers.filter((o) => o.productId === productId && (o.available ?? 0) > 0))
  if (!offers.length) return null
  const highlights = offerHighlights(offers)
  const chosen = offers.find((o) => o.id === offerId) ?? cheapestOffer(offers) ?? offers[0]
  const stockById = await branchStock(b.branchId)
  const stock = stockById[productId] ?? 0
  const stats = b.statsById[productId] ?? {}
  const rec = b.recs.find((r) => r.type === 'reorder' && r.status === 'open' && r.productId === productId && r.branchId === b.branchId) ?? null
  const cheap = cheapestOffer(offers)
  const last = lastBuyPrice(productId, b.pos, { branchId: b.branchId })
  const advice = rec
    ? marketAdvice({ qty: rec.action?.qty ?? 0, stock, avgDaily: product.avgDaily30 ?? 0, safetyDays: b.thresholds.safetyStockDays ?? 7, today: b.today, cheapestHalalas: cheap?.priceHalalas ?? null, lastHalalas: last?.priceHalalas ?? null })
    : null
  const inCart = b.cart.lines?.find((l) => l.offerId === chosen.id)?.qty ?? null
  const askedQty = Number.parseInt(qty, 10)
  return {
    today: b.today,
    product: leanProduct(product),
    providerCount: new Set(offers.map((o) => o.providerId)).size,
    offers: offers.map((o) => ({
      id: o.id, providerId: o.providerId, provider: leanProvider(b.providersById[o.providerId]), batchNo: o.batchNo, expiry: o.expiry,
      deliveryDays: o.deliveryDays ?? 0, deliverDate: addDays(b.today, o.deliveryDays ?? 0), priceHalalas: o.priceHalalas,
      wasPriceHalalas: o.wasPriceHalalas ?? null, isDeal: !!o.isDeal, minQty: o.minQty ?? 1, available: o.available ?? 0, live: isLiveOffer(o),
      highlight: highlights[o.id],
    })),
    chosenId: chosen.id,
    market: {
      stock, avgDaily: product.avgDaily30 ?? 0, cover: coverDays(stock, product.avgDaily30 ?? 0),
      medianHalalas: stats.medianHalalas ?? null, sold30d: stats.sold30d ?? null,
      available: offers.reduce((s, o) => s + (o.available ?? 0), 0),
      lowCover: (coverDays(stock, product.avgDaily30 ?? 0) ?? Infinity) < (product.leadTimeDays ?? b.thresholds.leadTimeDays ?? 3) + (b.thresholds.safetyStockDays ?? 7),
    },
    advice,
    defaultQty: Number.isFinite(askedQty) && askedQty > 0 ? askedQty : (inCart ?? rec?.action?.qty ?? null),
    cartCount: cartCount(b.cart),
  }
}

/** Cart and checkout (map §2.5–2.6). */
export async function getMarketCart() {
  const b = await base()
  const view = cartView({ cart: b.cart, offers: b.offers, productsById: b.productsById, providersById: b.providersById, today: b.today })
  const org = b.session.org ?? {}
  const userBranches = b.session.user?.branchIds
  const branches = (org.branches ?? [])
    .filter((br) => br.buy !== false && (userBranches === 'all' || !Array.isArray(userBranches) || userBranches.includes(br.id)))
    .map((br) => ({ id: br.id, name: br.name, area: br.area ?? null }))
  const earliest = earliestDate(view.groups, b.today)
  const approver = b.usersById[marketApproverId(b.thresholds, b.session.user?.id)] ?? null
  const pm = org.paymentMethods ?? {}
  return {
    today: b.today,
    groups: view.groups.map((g) => ({
      providerId: g.providerId, provider: leanProvider(g.provider), netHalalas: g.netHalalas, vatHalalas: g.vatHalalas,
      maxDeliveryDays: g.maxDeliveryDays, minDeliveryDays: g.minDeliveryDays, deliverDate: g.deliverDate,
      lines: g.lines.map((l) => ({
        offerId: l.offerId, qty: l.qty, netHalalas: l.netHalalas, gone: l.gone, product: leanProduct(l.product),
        priceHalalas: l.offer.priceHalalas, expiry: l.offer.expiry, minQty: l.offer.minQty ?? 1, available: l.offer.available ?? 0,
      })),
    })),
    lineCount: view.lineCount, productCount: view.productCount, providerCount: view.providerCount,
    netHalalas: view.netHalalas, vatHalalas: view.vatHalalas, totalHalalas: view.totalHalalas, hasGone: view.hasGone,
    details: {
      branchId: b.cart.deliveryBranchId && branches.some((br) => br.id === b.cart.deliveryBranchId) ? b.cart.deliveryBranchId : (branches.find((br) => br.id === b.branchId)?.id ?? branches[0]?.id ?? null),
      deliverBy: b.cart.deliverBy && b.cart.deliverBy >= earliest ? b.cart.deliverBy : earliest,
      paymentMethod: b.cart.paymentMethod ?? 'terms-30',
      note: b.cart.note ?? null,
    },
    branches,
    earliest,
    creditAvailableHalalas: org.creditAvailableHalalas ?? 0,
    // Settings › Payment & VAT switches (decision 69): terms, card and bank transfer
    methods: { 'terms-30': pm.terms !== false, card: pm.card !== false, bank: pm.bankTransfer !== false },
    approver: person(approver),
    autoLimitHalalas: b.thresholds.autoApprovePoUnderHalalas ?? null,
  }
}

/** Order placed (map §2.7): the POs by id (only market POs the user created). Reload-safe. */
export async function getPlacedOrders(poIds = []) {
  const b = await base()
  // Only the signed-in user's own market orders: another user's PO ids in the URL show nothing.
  const me = b.session.user?.id ?? null
  const mine = poIds.map((id) => b.pos.find((p) => p.id === id)).filter((p) => p && p.source === 'market' && p.createdBy === me)
  if (!mine.length) return null
  const pendingApprover = (po) => {
    const a = (po.approvals ?? []).find((x) => x.decision === 'pending')
    return a ? person(b.usersById[a.userId]) : null
  }
  const rows = mine.map((po) => ({
    id: po.id, provider: leanProvider(b.providersById[po.providerId]), lineCount: po.lines?.length ?? 0, expectedAt: po.expectedAt,
    totalHalalas: po.totalHalalas ?? 0, status: po.status, method: methodOfTerms(po.paymentTerms), approver: pendingApprover(po),
  }))
  const pending = rows.filter((r) => r.status === 'pending-approval')
  const methods = [...new Set(rows.map((r) => r.method))]
  return {
    rows,
    totalHalalas: rows.reduce((s, r) => s + r.totalHalalas, 0),
    method: methods.length === 1 ? methods[0] : null,
    pending: pending.length > 0,
    approver: pending[0]?.approver ?? null,
    cartCount: cartCount(b.cart),
  }
}
