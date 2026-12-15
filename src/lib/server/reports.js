import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { clockNow } from '@/lib/domain/clock'
import {
  DEFAULT_PERIOD, ageingReport, branchScope, byBatchReport, exportData, expiryReport, periodWindow, pnlReport,
  AGEING_SORTS, EXPIRY_SORTS, VIEWS, EXPORT_REPORTS,
} from '@/lib/domain/reports-view'

/**
 * Reports reads (WAVE5 map §3.X). Read-only. Branch scope = the user's branches; `branch` narrows it to one of them.
 * Every figure comes from domain/reports.js through domain/reports-view.js; this file only loads and scopes.
 */

const COLLECTIONS = ['salesOrders', 'batches', 'movements', 'stockDocs', 'listings', 'products']

async function base() {
  const [session, ...rows] = await Promise.all([getSession(), ...COLLECTIONS.map((c) => readCollection(c))])
  const c = Object.fromEntries(COLLECTIONS.map((k, i) => [k, rows[i]]))
  const { org, user, settings } = session
  c.pricesIncludeVat = !!org.paymentMethods?.pricesIncludeVat
  const ids = user?.branchIds
  const mine = (org.branches ?? []).filter((b) => !Array.isArray(ids) || ids.includes(b.id))
  return {
    session, c, org, settings, today: settings.today,
    allowedIds: mine.map((b) => b.id),
    branches: mine.map((b) => ({ id: b.id, name: b.name })),
    thresholds: settings.thresholds ?? {},
  }
}

const product = (p) => (p ? { id: p.id, name: p.name, code: p.code, unit: p.unit, category: p.category } : null)

/** Only the products a payload names (id → {id, name, code, unit, category}). */
function productsFor(c, ids) {
  const want = new Set(ids)
  return Object.fromEntries(c.products.filter((p) => want.has(p.id)).map((p) => [p.id, product(p)]))
}

function filters(b, sp) {
  const pw = periodWindow({ period: sp.period, from: sp.from, to: sp.to }, b.today)
  const branch = b.allowedIds.includes(sp.branch) ? sp.branch : 'all'
  return { ...pw, branch, branchIds: branchScope(branch, b.allowedIds) }
}

const common = (b, f) => ({
  today: b.today, branches: b.branches, period: f.period, window: f.window, periodError: f.error, branch: f.branch,
})

/** P&L tab. sp = { period, from, to, branch, view, q } */
export async function getPnl(sp = {}) {
  const b = await base()
  const f = filters(b, sp)
  const view = VIEWS.includes(sp.view) ? sp.view : 'product'
  const r = pnlReport(b.c, { window: f.window, branchIds: f.branchIds, view, q: sp.q ?? '' })
  const ids = [...r.products.map((x) => x.productId), ...r.table.map((x) => x.productId).filter(Boolean)]
  return {
    ...common(b, f), view, kpis: r.kpis, prevSales: r.prevSales, deltaPct: r.deltaPct, table: r.table, bars: r.bars,
    categories: r.categories, empty: r.empty, productsById: productsFor(b.c, ids),
  }
}

/** Stock age tab. sp = { branch, q, sort } (stock now; period only carried for the export). */
export async function getAgeing(sp = {}) {
  const b = await base()
  const f = filters(b, sp)
  const sort = AGEING_SORTS.includes(sp.sort) ? sp.sort : 'oldest'
  const r = ageingReport(b.c, { today: b.today, branchIds: f.branchIds, q: sp.q ?? '', sort })
  return {
    ...common(b, f), sort, ...r, targetDays: b.thresholds.stockAgeTargetDays_proposed ?? 60, staleDays: b.thresholds.slowDays ?? 60,
    productsById: productsFor(b.c, [...r.table.map((x) => x.productId), ...r.bars.map((x) => x.productId)]),
  }
}

/** Expiry losses tab. sp = { period, from, to, branch, q, sort } */
export async function getExpiry(sp = {}) {
  const b = await base()
  const f = filters(b, sp)
  const sort = EXPIRY_SORTS.includes(sp.sort) ? sp.sort : 'loss'
  const r = expiryReport(b.c, { window: f.window, today: b.today, branchIds: f.branchIds, q: sp.q ?? '', sort })
  return {
    ...common(b, f), sort, ...r, targetPct: b.thresholds.expiryLossTargetPct_proposed ?? 2,
    productsById: productsFor(b.c, [...r.table.map((x) => x.productId), ...r.bars.map((x) => x.productId), r.kpis.dealProductId].filter(Boolean)),
  }
}

/** P&L by batch for one product, or null when the product is unknown. */
export async function getByBatch(productId, sp = {}) {
  const b = await base()
  const p = b.c.products.find((x) => x.id === productId)
  if (!p) return null
  const f = filters(b, sp)
  const r = byBatchReport(b.c, { productId, window: f.window, branchIds: f.branchIds })
  return { ...common(b, f), product: product(p), ...r }
}

/**
 * One export: { org, user, report, window, branch, rows, totals, productsById, generatedAt }.
 * params = { report, from, to, branch } (from/to = custom window; else the default period).
 */
export async function getExport(params = {}) {
  const b = await base()
  const report = EXPORT_REPORTS.includes(params.report) ? params.report : 'pnlProduct'
  const f = filters(b, params.from && params.to ? { period: 'custom', from: params.from, to: params.to, branch: params.branch } : { period: params.period ?? DEFAULT_PERIOD, branch: params.branch })
  const d = exportData(b.c, { report, window: f.window, today: b.today, branchIds: f.branchIds })
  return {
    org: { name: b.org.name, vatNo: b.org.vatNo, cr: b.org.cr, address: b.org.address ?? null },
    user: { name: b.session.user?.name ?? null, email: b.session.user?.email ?? null },
    report, window: f.window, periodError: f.error, branch: f.branch,
    branchName: f.branch === 'all' ? null : b.branches.find((x) => x.id === f.branch)?.name ?? null,
    rows: d.rows, totals: d.totals,
    productsById: productsFor(b.c, d.rows.map((x) => x.productId).filter(Boolean)),
    generatedAt: { date: b.today, time: b.settings.now ? clockNow(b.settings).slice(11, 16) : null },
  }
}
