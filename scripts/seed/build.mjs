// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// npm run seed → writes data/seed/*.json deterministically (fixed PRNG seeds, no clock). POST /api/dev/reset copies it into data/db.
import './alias-hooks.mjs'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { TODAY, prng, DT } from './lib.mjs'
import { org, roles, users, settings } from './fixtures/org.mjs'
import { suppliers, moreSuppliers, buyers, directory, rfqBuyers } from './fixtures/providers.mjs'
import { products as productFixtures } from './fixtures/products.mjs'
import { handBatches } from './fixtures/batches.mjs'
import { rfqs, rfqOffers } from './fixtures/purchasing-rfqs.mjs'
import { openPos, completedPos, poRatings } from './fixtures/purchasing-pos.mjs'
import { receipts as handReceipts, returns } from './fixtures/receiving.mjs'
import { salesOrders as handSos } from './fixtures/sales.mjs'
import { salesInvoices, purchaseInvoices } from './fixtures/invoices.mjs'
import { payments as handPayments } from './fixtures/payments.mjs'
import { listings as handListings } from './fixtures/listings.mjs'
import { marketOffers as handOffers, marketStats as handStats, cart } from './fixtures/market.mjs'
import { stockDocs } from './fixtures/stock-docs.mjs'
import { openRecs, engineListCount, historyVisible } from './fixtures/assistant.mjs'
import { notifications } from './fixtures/notifications.mjs'
import { helpTopics, articles, tickets, helpContact } from './fixtures/help.mjs'
import { generateBatches, isLive, valueOf, BRANCH_TARGETS, FILLER_POOL } from './generate/stock.mjs'
import { purchaseHistory, salesHistory, invoiceTotals, fillPayments } from './generate/history.mjs'
import { directoryProviders, moreOffers, moreMarketStats, moreListings } from './generate/market.mjs'
import { engineContext, buildOpenRecs, buildHistory } from './generate/recommendations.mjs'
import { buildMovements } from './generate/movements.mjs'
import { buildPeriodStats } from './generate/period-stats.mjs'

const { recommend } = await import('../../src/lib/domain/assistant.js') // after the "@/" hooks are registered
const { buildSalesInvoice, buildPurchaseInvoice, nextProviderInvoiceNo, storedStatusFor, termsDaysOf } = await import('../../src/lib/domain/invoices.js')
const { periodStatsFromRecords } = await import('../../src/lib/domain/reports.js')
const { picksOf } = await import('../../src/lib/domain/sales-orders.js')

const OUT = path.resolve(import.meta.dirname, '../../data/seed')
const clone = (x) => structuredClone(x)

// ── catalogue and stock ──────────────────────────────────────────────────────
const products = clone(productFixtures)
const batches = [...clone(handBatches)]
const filler = generateBatches({ products, handBatches: batches })
batches.push(...filler)

// ── purchasing ───────────────────────────────────────────────────────────────
const handPoList = [...clone(openPos), ...clone(completedPos)]
const usedPoIds = new Set(handPoList.map((p) => p.id))
const usedGrnIds = new Set(handReceipts.map((r) => r.id))
const ph = purchaseHistory({ fillerBatches: filler, usedPoIds, usedGrnIds, products })
const purchaseOrders = [...handPoList, ...ph.pos].map((p) => (poRatings[p.id] ? { ...p, rating: poRatings[p.id] } : p))
const receipts = [...clone(handReceipts), ...ph.receipts]

// ── sales ────────────────────────────────────────────────────────────────────
const buyerIds = [...buyers, ...rfqBuyers].map((b) => b.id)
const sh = salesHistory({
  batches, buyers: buyerIds, usedSoIds: new Set(handSos.map((s) => s.id)),
  usedInvoiceIds: new Set(salesInvoices.map((i) => i.id)),
})
const salesOrders = [...clone(handSos), ...sh.sos]

// reservations are derived from open sales orders (accepted / preparing)
for (const b of batches) b.qtyReserved = 0
const batchById = new Map(batches.map((b) => [b.id, b]))
for (const so of salesOrders) {
  if (!['accepted', 'preparing'].includes(so.status)) continue
  for (const l of so.lines) batchById.get(l.batchId).qtyReserved += l.qty
}
for (const b of batches) if (b.qtyOnHand === 0 && b.status !== 'written-off') b.status = 'sold-out' // decision 6.18

// ── listings and market ──────────────────────────────────────────────────────
const listings = [...clone(handListings), ...moreListings({ batches, products })]
const marketOffers = [...clone(handOffers), ...moreOffers({ products, handOffers })]

// Listing views over the last 30 days and the 30 before (decision 51): the holding listings' all-time views split
// proportionally so the totals match Figma's Listings stat (1,329 views, +240 on the period before).
const spread = (rows, total, key) => {
  const sum = rows.reduce((s, l) => s + l.views, 0)
  const raw = rows.map((l) => (l.views * total) / sum)
  const out = raw.map(Math.floor)
  let left = total - out.reduce((s, v) => s + v, 0)
  raw.map((v, i) => [v - Math.floor(v), i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).forEach(([, i]) => { if (left > 0) { out[i] += 1; left -= 1 } })
  rows.forEach((l, i) => { l[key] = out[i] })
}
{
  const holding = listings.filter((l) => ['active', 'paused'].includes(l.status) && l.views > 0)
  spread(holding, 1329, 'views30')
  spread(holding, 1329 - 240, 'views30Prev')
  for (const l of listings) if (l.views30 == null) Object.assign(l, { views30: 0, views30Prev: 0 })
}
cart.userId = settings.currentUserId // decision 50: one cart per user
const marketStats = [...clone(handStats), ...moreMarketStats({ products, handStats })]

// batch status precedence (decision 6.40): written-off > sold-out > expired > on an active listing (near-expiry within 45 days,
// else listed) > not listed (a stale `listed` becomes near-expiry inside the near-expiry window, else in-stock) > as stored
const NEAR_LISTED_DAYS = 45
const onActive = new Set(listings.filter((l) => l.status === 'active').flatMap((l) => l.batchIds))
const daysLeft = (b) => (b.expiry ? Math.round((Date.parse(b.expiry) - Date.parse(TODAY)) / 86400000) : null)
for (const b of batches) {
  if (['written-off', 'sold-out'].includes(b.status)) continue
  const d = daysLeft(b)
  if (d != null && d < 0) b.status = 'expired'
  else if (onActive.has(b.id)) b.status = d != null && d <= NEAR_LISTED_DAYS ? 'near-expiry' : 'listed'
  else if (b.status === 'listed') b.status = d != null && d <= settings.thresholds.nearExpiryWindowDays ? 'near-expiry' : 'in-stock'
}

// ── invoices and payments ────────────────────────────────────────────────────
const orderById = new Map([...salesOrders, ...purchaseOrders].map((o) => [o.id, o]))
const invoices = [...clone(salesInvoices), ...clone(purchaseInvoices), ...ph.invoices, ...sh.invoices]
  .map((inv) => invoiceTotals(inv, orderById.get(inv.orderRef.id)))

// Backfill (decision 54): a delivered SO always has its tax invoice; a received PO has the provider's invoice.
{
  let next = Math.max(...invoices.filter((i) => i.id.startsWith('INV-1448-')).map((i) => Number(i.id.slice(-4)))) + 1
  for (const so of salesOrders.filter((x) => x.status === 'delivered' && !x.invoiceId).sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt))) {
    const id = `INV-1448-${String(next++).padStart(4, '0')}`
    invoices.push(buildSalesInvoice(so, { id, at: so.deliveredAt, termsDays: termsDaysOf(so.paymentTerms, org.paymentMethods.termsDays), pricesIncludeVat: so.pricesIncludeVat ?? org.paymentMethods.pricesIncludeVat, vatRatePct: org.vatRatePct, picksOf }))
    so.invoiceId = id
  }
  org.nextInvoiceNo = String(next).padStart(4, '0')
  const provById = new Map([...suppliers, ...moreSuppliers, ...buyers].map((x) => [x.id, x]))
  for (const po of purchaseOrders.filter((x) => ['delivered', 'closed'].includes(x.status) && !x.invoiceId).sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt))) {
    const mine = receipts.filter((r) => r.poId === po.id)
    const number = nextProviderInvoiceNo(invoices, po.providerId)
    invoices.push(buildPurchaseInvoice(po, mine, { number, at: mine.at(-1)?.receivedAt ?? po.deliveredAt, payDays: provById.get(po.providerId)?.payDays ?? 30, vatRatePct: org.vatRatePct }))
    po.invoiceId = number
    for (const r of mine) r.invoiceId = number
  }
}
// every invoice knows its branch (the order's), for branch filters
for (const inv of invoices) inv.branchId ??= orderById.get(inv.orderRef.id)?.branchId ?? null
const payments = fillPayments({ invoices, handPayments: clone(handPayments), pos: purchaseOrders }).map((p) => ({ status: 'settled', ...p }))
// A sales invoice the fixtures mark sent / overdue / paid went out by email on its issue day; then the stored status is
// re-derived from the payments (decision 53: overdue / due soon are never stored).
for (const inv of invoices) {
  if (inv.kind === 'sales' && inv.status !== 'issued' && !inv.sentVia) inv.sentVia = { whatsapp: { at: inv.issuedAt }, sms: null, email: { at: inv.issuedAt }, printed: false }
  inv.status = storedStatusFor(inv, payments, { today: TODAY })
}

// ── assistant ────────────────────────────────────────────────────────────────
const ctx = engineContext({ purchaseOrders, marketStats })
const open = buildOpenRecs({ recommend, specs: openRecs, engineListCount, products, batches, listings, thresholds: settings.thresholds, ctx, fillerPool: FILLER_POOL })
const recommendations = [...buildHistory({ visible: historyVisible, products, batches }), ...open]

// ── providers, movements, stats, help ────────────────────────────────────────
const providers = [...suppliers, ...moreSuppliers, ...buyers, ...directory, ...directoryProviders(), ...rfqBuyers]
const movements = buildMovements({ receipts, salesOrders, returns, stockDocs })

// Ratings we gave (decision 57): every delivered / closed PO except the two newest (PO-116 is the "rate now" demo path);
// Figma's three Al Waha ratings kept (poRatings). Criteria scores sit around the overall score.
const ratings = []
{
  const rnd = prng(5757)
  const ratable = purchaseOrders.filter((p) => ['delivered', 'closed'].includes(p.status)).sort((a, b) => a.deliveredAt.localeCompare(b.deliveredAt))
  for (const po of ratable.slice(0, -2)) {
    const overall = poRatings[po.id] ?? rnd.pick([4, 4, 4, 5, 5])
    const near = () => Math.max(1, Math.min(5, overall + rnd.pick([-1, 0, 0, 0, 1])))
    const scores = { onTime: near(), quality: near(), prices: near(), response: near() }
    const id = `RAT-${String(ratings.length + 1).padStart(4, '0')}`
    ratings.push({ id, poId: po.id, providerId: po.providerId, byOrgId: org.id, scores, overall: Math.round(((scores.onTime + scores.quality + scores.prices + scores.response) / 4) * 10) / 10, note: null, public: true, at: DT(po.deliveredAt.slice(0, 10), '18:00'), byUserId: po.createdBy ?? settings.currentUserId })
    po.ratingId = id
  }
}
const invites = []

// Provider directory fields (decision 57): joinedAt (Hijri year shown), a short "sells" text from the categories they
// supply or offer, and listedCount (their Nabdi listings: offers here, else their Nabdi rating count as a stand-in).
{
  const productById = new Map(products.map((x) => [x.id, x]))
  const supplied = new Map()
  const add = (pid, productId) => { const c = productById.get(productId)?.category; if (!c) return; const m = supplied.get(pid) ?? new Map(); m.set(c.en, { c, n: (m.get(c.en)?.n ?? 0) + 1 }); supplied.set(pid, m) }
  for (const po of purchaseOrders) for (const l of po.lines) add(po.providerId, l.productId)
  for (const o of marketOffers) add(o.providerId, o.productId)
  const join = (parts, and) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(and === 'و' ? ' و' : ', ')}${and === 'و' ? ' و' : ' and '}${parts.at(-1)}`)
  const rnd = prng(4545)
  for (const pv of providers) {
    const cats = [...(supplied.get(pv.id)?.values() ?? [])].sort((a, b) => b.n - a.n || a.c.en.localeCompare(b.c.en)).slice(0, 3).map((x) => x.c)
    pv.sells = cats.length ? { ar: join(cats.map((c) => c.ar), 'و'), en: join(cats.map((c) => c.en), 'and') } : pv.type ?? null
    // one date inside each Hijri year 1443–1447; Al Waha joined in 1445 (Figma's provider detail)
    pv.joinedAt = DT(pv.id === 'prv-al-waha' ? '2023-07-20' : ['2021-09-01', '2022-08-01', '2023-07-20', '2024-07-08', '2025-06-27'][rnd.int(0, 4)], '10:00')
    pv.listedCount = marketOffers.filter((o) => o.providerId === pv.id).length || (pv.ratingsCount ?? 0)
  }
}

// periodStats (decision 56): sales / cost / fees / expiry / purchases come from the records through the Reports
// functions, so Dashboard and Reports tie; stock value stays as generated.
const periodStats = buildPeriodStats({ stockTargets: BRANCH_TARGETS })
{
  const months = [...new Set(periodStats.map((r) => r.month))]
  const branchIds = [...new Set(periodStats.map((r) => r.branchId))]
  const derived = periodStatsFromRecords({ months, branchIds, salesOrders, batches, movements, stockDocs, invoices, purchaseOrders, pricesIncludeVat: !!org.paymentMethods.pricesIncludeVat })
  const key = (r) => `${r.month}|${r.branchId}`
  const byKey = new Map(derived.map((r) => [key(r), r]))
  for (const r of periodStats) Object.assign(r, { ...byKey.get(key(r)), month: r.month, branchId: r.branchId })
}
const topics = helpTopics.map((tp) => ({ ...tp, articleIds: articles.filter((a) => a.topicId === tp.id).map((a) => a.id) }))

// ── write ────────────────────────────────────────────────────────────────────
const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k.startsWith('_') || k === 'gen' ? undefined : v)))
const collections = {
  org, users, roles, settings, providers, products, batches, movements, stockDocs, listings, marketOffers, marketStats, cart,
  rfqs, rfqOffers, purchaseOrders, receipts, returns, salesOrders, invoices, payments, recommendations, notifications,
  helpTopics: topics, articles, tickets, helpContact, periodStats, ratings, invites, articleFeedback: [],
}
await fs.mkdir(OUT, { recursive: true })
for (const [name, data] of Object.entries(collections)) {
  await fs.writeFile(path.join(OUT, `${name}.json`), `${JSON.stringify(strip(data), null, 2)}\n`)
}

// ── summary ──────────────────────────────────────────────────────────────────
const live = batches.filter(isLive)
const value = (br) => live.filter((b) => b.branchId === br).reduce((s, b) => s + valueOf(b), 0)
console.log(`seed ${TODAY}: ${Object.keys(collections).length} collections → data/seed`)
for (const [name, data] of Object.entries(collections)) if (Array.isArray(data)) console.log(`  ${name.padEnd(16)} ${data.length}`)
console.log(`  live batches ${live.length} (of ${batches.length} records)`)
for (const br of Object.keys(BRANCH_TARGETS)) console.log(`  ${br.padEnd(11)} ${(value(br) / 100).toFixed(2)} SAR (target ${(BRANCH_TARGETS[br] / 100).toFixed(2)})`)
console.log(`  open recs ${open.length}, today ${open.filter((r) => r.createdAt.slice(0, 10) === TODAY).length}`)
