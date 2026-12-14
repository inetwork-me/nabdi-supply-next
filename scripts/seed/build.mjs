// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// npm run seed → writes data/seed/*.json deterministically (fixed PRNG seeds, no clock). POST /api/dev/reset copies it into data/db.
import './alias-hooks.mjs'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { TODAY } from './lib.mjs'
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
const payments = fillPayments({ invoices, handPayments: clone(handPayments), pos: purchaseOrders })

// ── assistant ────────────────────────────────────────────────────────────────
const ctx = engineContext({ purchaseOrders, marketStats })
const open = buildOpenRecs({ recommend, specs: openRecs, engineListCount, products, batches, listings, thresholds: settings.thresholds, ctx, fillerPool: FILLER_POOL })
const recommendations = [...buildHistory({ visible: historyVisible, products, batches }), ...open]

// ── providers, movements, stats, help ────────────────────────────────────────
const providers = [...suppliers, ...moreSuppliers, ...buyers, ...directory, ...directoryProviders(), ...rfqBuyers]
const movements = buildMovements({ receipts, salesOrders, returns, stockDocs })
const periodStats = buildPeriodStats({ stockTargets: BRANCH_TARGETS })
const topics = helpTopics.map((tp) => ({ ...tp, articleIds: articles.filter((a) => a.topicId === tp.id).map((a) => a.id) }))

// ── write ────────────────────────────────────────────────────────────────────
const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k.startsWith('_') || k === 'gen' ? undefined : v)))
const collections = {
  org, users, roles, settings, providers, products, batches, movements, stockDocs, listings, marketOffers, marketStats, cart,
  rfqs, rfqOffers, purchaseOrders, receipts, returns, salesOrders, invoices, payments, recommendations, notifications,
  helpTopics: topics, articles, tickets, helpContact, periodStats,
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
