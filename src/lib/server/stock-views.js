import 'server-only'
import { readCollection } from './store'
import { getStockState } from './stock'
import {
  filterProducts, filterBatches, nearExpiryView, filterMovements, periodStart, monthlySales, mainProviderId,
  productBatchStatus, byExpiry, suggestionFor,
} from '@/lib/domain/stock-views'
import { addDays } from '@/lib/dates'
import { DEFAULT_THRESHOLDS, listedByBatch } from '@/lib/domain/assistant'
import { getSession } from './session'
import { canUseBranch } from './access'

/**
 * Stock-only reads (WAVE2_SCREEN_MAP §3). Every function returns plain, serialisable data for the client views;
 * copy and formatting happen in the components. Data wins over Figma numbers.
 */

const isLive = (b) => b.status !== 'written-off' && b.status !== 'sold-out' && (b.qtyOnHand ?? 0) > 0
const branchIdOf = (v) => (v && v !== 'all' ? v : undefined)

function branchList(org) {
  return (org.branches ?? []).map((b) => ({ id: b.id, name: b.name, shortName: b.shortName ?? b.name }))
}

function lean(p) {
  return p ? { id: p.id, name: p.name, code: p.code, category: p.category, unit: p.unit } : null
}

async function openRecs() {
  const recs = await readCollection('recommendations')
  return recs.filter((r) => r.status === 'open')
}

function recsByBatch(recs) {
  const out = {}
  for (const r of recs) if (r.batchId) (out[r.batchId] ??= []).push(r)
  return out
}

/**
 * Units each batch holds for active/paused market listings (same rule as the shared writeOffMax).
 * Returns (batch) => { max, listed }: max = on hand − reserved − listed, never below 0.
 */
async function limitsFor(state) {
  const held = listedByBatch(state.batches, await readCollection('listings'))
  return (b) => {
    const listed = held.get(b.id) ?? 0
    return { max: Math.max(0, b.qtyOnHand - (b.qtyReserved ?? 0) - listed), listed }
  }
}

/** Data for the Add batch sheet and the Write-off dialog (all branches, independent of the page filters). */
async function formData(state) {
  const settings = await readCollection('settings')
  const latestPrice = {}
  for (const b of [...state.batches].sort((a, z) => String(a.receivedAt ?? '').localeCompare(String(z.receivedAt ?? '')))) {
    if (b.priceHalalas) latestPrice[b.productId] = b.priceHalalas
  }
  const stats = await readCollection('marketStats').catch(() => [])
  const median = Object.fromEntries((stats ?? []).map((s) => [s.productId, s.medianHalalas]))
  const products = Object.values(state.productsById)
    .map((p) => ({ ...lean(p), suggestedPriceHalalas: latestPrice[p.id] ?? median[p.id] ?? null }))
  const limit = await limitsFor(state)
  const writeOff = state.batches
    .filter((b) => isLive(b) && limit(b).max > 0)
    .sort((a, b) => (a.status === 'expired') === (b.status === 'expired') ? byExpiry(a, b) : a.status === 'expired' ? -1 : 1)
    .map((b) => ({
      id: b.id, productId: b.productId, productName: state.productsById[b.productId]?.name, unit: state.productsById[b.productId]?.unit,
      branchId: b.branchId, ...limit(b), costHalalas: b.costHalalas, expired: b.status === 'expired',
    }))
  // v1.3 gaps: the product sheet edits every product field; the Excel import checks codes, aliases, batch numbers and
  // the user's branches in the browser before the route checks again.
  const session = await getSession().catch(() => null)
  // A product without its own lead time uses the Settings › Assistant thresholds one: the Edit sheet starts from that
  // value (the field is required), so saving an untouched product never fails on a blank the user didn't leave.
  const leadDefault = state.thresholds?.leadTimeDays ?? DEFAULT_THRESHOLDS.leadTimeDays
  const productsFull = Object.values(state.productsById).map((p) => ({
    id: p.id, name: p.name, code: p.code, aliases: p.aliases ?? [], category: p.category, unit: p.unit,
    packSize: p.packSize, cartonSize: p.cartonSize, leadTimeDays: p.leadTimeDays ?? leadDefault, reorderPoint: p.reorderPoint,
    // v1.6: the Edit sheet opens with the current image (metadata only; the file lives in browser storage).
    image: p.image ?? null,
    avgDaily30: p.avgDaily30 ?? null, avgDaily90: p.avgDaily90 ?? null, trendPct: p.trendPct ?? null,
    image: p.image ?? null,
  }))
  return {
    today: state.today,
    defaultBranchId: settings.currentBranchId,
    products,
    productsFull,
    branches: branchList(state.org),
    importBranches: branchList(state.org).filter((b) => !session?.user || canUseBranch(session.user, b.id)),
    batchKeys: state.batches.map((b) => ({ id: b.id, productId: b.productId, branchId: b.branchId })),
    writeOff,
  }
}

/** Whole-store state for all branches plus the scoped one (the forms always see every branch). */
async function states(branch) {
  const all = await getStockState()
  const scoped = branchIdOf(branch) ? await getStockState({ branchId: branchIdOf(branch) }) : all
  return { all, scoped }
}

/** true when the org holds no live batch at all (Empty state). */
const isEmptyStock = (all) => !all.batches.some(isLive)

// ---------------------------------------------------------------------------------------------------------------

/** Products tab: KPIs + filtered product rows. */
export async function getProductsTab({ branch = 'all', q = '', status = 'all', category = 'all', locale = 'ar' } = {}) {
  const { all, scoped } = await states(branch)
  const recs = await openRecs()
  const periodStats = await readCollection('periodStats')
  const bId = branchIdOf(branch)

  const withStock = scoped.products.filter((r) => r.batchCount > 0)
  const liveBatches = scoped.batches.filter(isLive)
  const valueHalalas = withStock.reduce((s, r) => s + r.valueHalalas, 0)
  const months = [...new Set(periodStats.map((p) => p.month))].sort()
  const lastMonth = months.at(-1)
  const prevValue = periodStats.filter((p) => p.month === lastMonth && (!bId || p.branchId === bId)).reduce((s, p) => s + (p.stockValueHalalas ?? 0), 0)
  const near = nearExpiryView(scoped.batches, { window: scoped.thresholds.nearExpiryWindowDays ?? 90, openRecsByBatch: recsByBatch(recs) })

  const kpis = {
    valueHalalas,
    valueDeltaPct: prevValue ? ((valueHalalas - prevValue) / prevValue) * 100 : null,
    products: withStock.length,
    batches: liveBatches.length,
    branches: new Set(liveBatches.map((b) => b.branchId)).size,
    nearValueHalalas: near.alert.valueHalalas,
    nearCount: near.alert.count,
    nearWindow: scoped.thresholds.nearExpiryWindowDays ?? 90,
    reorder: scoped.products.filter((r) => r.status === 'reorder').length,
    reorderWeek: scoped.products.filter((r) => r.status === 'reorder' && r.coverDays != null && r.coverDays < 7).length,
  }

  const rows = filterProducts(scoped.products, { q, status, category, locale }).map((r) => ({
    id: r.productId, name: r.product.name, code: r.product.code, category: r.product.category, unit: r.product.unit,
    onHand: r.onHand, batchCount: r.batchCount, nearestExpiry: r.nearestExpiry, daysToNearest: r.daysToNearest,
    status: r.status, valueHalalas: r.valueHalalas, image: r.product.image ?? null,
  }))
  const cats = new Map()
  for (const r of all.products) if (r.batchCount > 0 && r.product.category) cats.set(r.product.category.en, r.product.category)
  return {
    empty: isEmptyStock(all), kpis, rows,
    categories: [...cats.values()],
    branches: branchList(all.org),
    form: await formData(all),
  }
}

/** Batches tab rows. */
export async function getBatchesTab({ branch = 'all', q = '', status = 'all' } = {}) {
  const { all, scoped } = await states(branch)
  const limit = await limitsFor(all)
  const rows = filterBatches(scoped.batches, { q, status, productsById: scoped.productsById }).map((b) => ({
    id: b.id, productId: b.productId, product: lean(scoped.productsById[b.productId]), branchId: b.branchId,
    qtyOnHand: b.qtyOnHand, costHalalas: b.costHalalas, priceHalalas: b.priceHalalas ?? 0, expiry: b.expiry,
    daysToExpiry: b.daysToExpiry, status: b.status, live: isLive(b), ...limit(b),
  }))
  return { empty: isEmptyStock(all), rows, branches: branchList(all.org), form: await formData(all) }
}

/** Near expiry tab: alert numbers, pill counts and rows with their suggestion. */
export async function getNearExpiryTab({ branch = 'all', q = '', window = 90, pill = 'all' } = {}) {
  const { all, scoped } = await states(branch)
  const recs = await openRecs()
  const byBatch = recsByBatch(recs)
  const limit = await limitsFor(all)
  const v = nearExpiryView(scoped.batches, { window, q, pill, productsById: scoped.productsById, openRecsByBatch: byBatch })
  const rows = v.rows.map((b) => ({
    id: b.id, productId: b.productId, product: lean(scoped.productsById[b.productId]), branchId: b.branchId,
    qtyOnHand: b.qtyOnHand, costHalalas: b.costHalalas, expiry: b.expiry, daysToExpiry: b.daysToExpiry, status: b.status,
    suggestion: suggestionFor(b, byBatch), ...limit(b),
  }))
  return { empty: isEmptyStock(all), rows, counts: v.counts, alert: v.alert, branches: branchList(all.org), form: await formData(all) }
}

/** Movements tab: rows with their resolved reference (document id + party). */
export async function getMovementsTab({ branch = 'all', q = '', type = 'all', period = '30' } = {}) {
  const { all } = await states('all')
  const [movements, receipts, providers, docs, returns, users] = await Promise.all([
    readCollection('movements'), readCollection('receipts'), readCollection('providers'), readCollection('stockDocs'),
    readCollection('returns').catch(() => []), readCollection('users').catch(() => []),
  ])
  const receiptsById = Object.fromEntries(receipts.map((r) => [r.id, r]))
  const providersById = Object.fromEntries(providers.map((p) => [p.id, p]))
  const docsById = Object.fromEntries(docs.map((d) => [d.id, d]))
  const returnsById = Object.fromEntries((returns ?? []).map((r) => [r.id, r]))
  const bId = branchIdOf(branch)

  const resolved = movements
    .filter((m) => !bId || m.branchId === bId)
    .map((m) => {
      const ref = m.ref ?? {}
      let refId = ref.id ?? null
      let refType = ref.type ?? null
      let party = null
      const prov = m.partyId ? providersById[m.partyId] : null
      if (ref.type === 'receipt') {
        const grn = receiptsById[ref.id]
        if (grn?.poId) { refId = grn.poId; refType = 'purchaseOrder' }
        const p = prov ?? (grn?.providerId ? providersById[grn.providerId] : null)
        if (p) party = { kind: 'text', text: p.name }
      } else if (ref.type === 'stockDoc') {
        const d = docsById[ref.id]
        if (d?.type === 'write-off') party = { kind: 'writeOff', reason: d.reason }
        else if (d?.type === 'manual') party = { kind: d.source === 'import' ? 'import' : 'manual' }
        else if (d?.reason) party = { kind: 'text', text: d.reason }
      } else if (ref.type === 'return') {
        const r = returnsById[ref.id]
        const p = prov ?? (r?.providerId ? providersById[r.providerId] : null)
        if (p) party = { kind: 'text', text: p.name }
      } else if (prov) {
        party = { kind: 'text', text: prov.name }
      }
      return {
        id: m.id, at: m.at, type: m.type, productId: m.productId, product: lean(all.productsById[m.productId]), batchId: m.batchId,
        branchId: m.branchId, qty: m.qty, refId, refType, docId: ref.id ?? null, party, partyText: party?.text ?? party?.reason ?? null,
        // «إضافة يدوية» badge for receipts that came from a manual / Excel-import stock document (display only;
        // the stored movement type stays `receive`, so reports don't change).
        manual: ref.type === 'stockDoc' && docsById[ref.id]?.type === 'manual',
      }
    })
  const rows = filterMovements(resolved, { q, type, from: periodStart(all.today, period), productsById: all.productsById })
  // Stock documents (write-off / adjust / transfer / manual entry) behind the listed rows, for the read-only
  // document sheet that «افتح المرجع» opens (?doc=<id>); receipts, returns and orders open their own pages.
  const usersById = Object.fromEntries(users.map((u) => [u.id, u]))
  const stockDocs = {}
  for (const m of rows) {
    const d = m.refType === 'stockDoc' ? docsById[m.docId] : null
    if (!d || stockDocs[d.id]) continue
    stockDocs[d.id] = {
      id: d.id, type: d.type, at: d.at, branchId: d.branchId, fromBranchId: d.fromBranchId ?? null,
      // An Excel import can span branches: all of them for the branch row, and each line keeps its own branch.
      branchIds: d.branchIds?.length ? d.branchIds : [d.branchId].filter(Boolean),
      source: d.source ?? null, fileName: d.fileName ?? null,
      byName: usersById[d.byUserId]?.name ?? null, reason: d.reason ?? null,
      // Write-off lines store the amount written off (positive); show it as stock leaving.
      lines: (d.lines ?? []).map((l) => ({ product: lean(all.productsById[l.productId]), productId: l.productId, batchId: l.batchId, branchId: l.branchId ?? d.branchId ?? null, qty: d.type === 'write-off' ? -Math.abs(l.qty) : l.qty })),
    }
  }
  return { empty: isEmptyStock(all), rows, stockDocs, branches: branchList(all.org), form: await formData(all) }
}

/** Product page: KPIs, chart series, assistant numbers and the product's live batches (FEFO). null when unknown. */
export async function getProductDetail(id) {
  const all = await getStockState()
  const product = all.productsById[id]
  if (!product) return null
  const row = all.products.find((r) => r.productId === id)
  const limit = await limitsFor(all)
  const [movements, providers, recs, settings] = await Promise.all([
    readCollection('movements'), readCollection('providers'), openRecs(), readCollection('settings'),
  ])
  const t = all.thresholds
  const batches = all.batches.filter((b) => b.productId === id && isLive(b)).sort(byExpiry)
  const unexpired = batches.filter((b) => b.status !== 'expired')
  const first = unexpired[0] ?? null
  const available = batches.reduce((s, b) => s + Math.max(0, b.qtyOnHand - (b.qtyReserved ?? 0)), 0)
  const valueHalalas = batches.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0)
  const onHand = batches.reduce((s, b) => s + b.qtyOnHand, 0)
  const profitHalalas = unexpired.reduce((s, b) => s + b.qtyOnHand * ((b.priceHalalas ?? 0) - b.costHalalas), 0)
  const unexpiredCost = unexpired.reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0)
  const since = addDays(all.today, -30)
  const received30 = movements
    .filter((m) => m.productId === id && m.type === 'receive' && String(m.at).slice(0, 10) >= since)
    .reduce((s, m) => s + Math.abs(m.qty), 0)
  const daily30 = product.avgDaily30 ?? 0
  const lead = product.leadTimeDays ?? t.leadTimeDays ?? 3
  const safety = t.safetyStockDays ?? 7
  const reorderRec = recs.find((r) => r.type === 'reorder' && r.productId === id)
  const suggestedQty = reorderRec?.action?.qty ?? (daily30 > 0 ? Math.max(0, Math.round((daily30 * 45) / 10) * 10) : null)
  const providerId = mainProviderId(all.batches.filter((b) => b.productId === id))
  const provider = providers.find((p) => p.id === providerId)

  return {
    today: all.today,
    product: { ...lean(product), image: product.image ?? null, packSize: product.packSize ?? null, cartonSize: product.cartonSize ?? null, aliases: product.aliases ?? [], trendPct: product.trendPct ?? null, avgDaily30: daily30, avgDaily90: product.avgDaily90 ?? null },
    provider: provider ? { id: provider.id, name: provider.name } : null,
    status: row?.status ?? 'out',
    kpis: {
      available, received30, batchCount: batches.length, valueHalalas,
      avgCostHalalas: onHand ? Math.round(valueHalalas / onHand) : 0,
      sales30: Math.round(daily30 * 30), daily30, trendPct: product.trendPct ?? null,
      profitHalalas, profitPct: unexpiredCost ? (profitHalalas / unexpiredCost) * 100 : null,
    },
    chart: monthlySales(movements, id, all.today, 6),
    assistant: {
      avgDaily90: product.avgDaily90 ?? daily30,
      lastsDays: daily30 > 0 ? Math.round(available / daily30) : null,
      reorderPoint: product.reorderPoint ?? Math.round((lead + safety) * daily30),
      lead, safety,
      suggestedQty,
      suggestedCoverDays: suggestedQty && daily30 > 0 ? Math.round(suggestedQty / daily30) : null,
      sellFirst: first ? { id: first.id, days: first.daysToExpiry, qty: first.qtyOnHand } : null,
    },
    batches: batches.map((b) => ({
      id: b.id, productId: b.productId, product: lean(product), branchId: b.branchId, qtyOnHand: b.qtyOnHand, costHalalas: b.costHalalas,
      priceHalalas: b.priceHalalas ?? 0, expiry: b.expiry, daysToExpiry: b.daysToExpiry, status: b.status,
      display: productBatchStatus(b, { firstId: first?.id, today: all.today }), ...limit(b),
    })),
    branches: branchList(all.org),
    currentBranchId: settings.currentBranchId,
    form: await formData(all),
  }
}
