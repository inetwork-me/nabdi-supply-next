import 'server-only'
import { cache } from 'react'
import { readCollection } from './store'
import { getSession } from './session'
import { getStockState } from './stock'
import * as D from '@/lib/domain/dashboard'
import { summarizeProducts } from '@/lib/domain/stock'
import { withVat } from '@/lib/money'

/**
 * Dashboard reads (server-only). Scope = the signed-in user's branches (all when branchIds is "all"; no branch
 * switcher is designed, map 2.D #13). Every function returns plain data for the views; one read per request.
 */

const base = cache(async () => {
  const session = await getSession()
  const ids = session.user?.branchIds
  const branchIds = Array.isArray(ids) ? ids : null
  const [periodStats, invoices, rfqs, offers, pos, returns, sos, recs, providers, marketStats] = await Promise.all([
    readCollection('periodStats'), readCollection('invoices'), readCollection('rfqs'), readCollection('rfqOffers'),
    readCollection('purchaseOrders'), readCollection('returns'), readCollection('salesOrders'),
    readCollection('recommendations'), readCollection('providers'), readCollection('marketStats'),
  ])
  const stock = await getStockState()
  const today = stock.today
  const scope = (rows) => (branchIds ? rows.filter((r) => !r.branchId || branchIds.includes(r.branchId)) : rows)
  const batches = scope(stock.batches)
  const productRows = branchIds
    ? summarizeProducts({ products: Object.values(stock.productsById), batches: scope(stock.batches), listings: stock.listings, today, thresholds: stock.thresholds })
    : stock.products
  const months = D.reportingMonths(today)
  const totals = D.monthTotals(periodStats, branchIds)
  return {
    session, branchIds, today, months, totals, stock, batches, productRows,
    invoices, rfqs, offers, pos, returns, sos, recs: scope(recs), marketStats,
    providersById: Object.fromEntries(providers.map((p) => [p.id, p])),
    batchesById: Object.fromEntries(stock.batches.map((b) => [b.id, b])),
    empty: D.isEmptyOrg({ batches, rfqs, listings: stock.listings }),
  }
})

/** Page top: user, Hijri today, the decisions count (Purchasing › Needs your decision). */
export const getDashboardTop = cache(async () => {
  const b = await base()
  return {
    user: b.session.user,
    today: b.today,
    lastSignInAt: b.session.user?.lastSignInAt ?? null,
    decisions: decisionItems(b).length,
    empty: b.empty,
  }
})

function decisionItems(b) {
  const open = D.openRfqs({ rfqs: b.rfqs, offers: b.offers, today: b.today, branchIds: b.branchIds })
  return D.decisions({ open, pos: b.pos, returns: b.returns, branchIds: b.branchIds })
}

/** Overview: alerts, 6 KPIs, the two charts and the recommendations table. */
export const getOverview = cache(async () => {
  const b = await base()
  const { months, totals } = b
  const fallback = D.invoiceSalesByMonth(b.invoices)
  const sales = D.salesSeries({ totals, fallback, months })
  const profit = D.profitKpi({ totals, months })
  const value = D.stockValue(b.productRows)
  const prevStock = totals[months.current]?.stockValue ?? null // stock value at the end of last month
  const near = D.nearExpiry(b.batches, { window: b.stock.thresholds.nearExpiryWindowDays ?? 90 })
  const open = D.openRfqs({ rfqs: b.rfqs, offers: b.offers, today: b.today, branchIds: b.branchIds })
  const offers = D.newestOffers(open)
  const expired = D.expiredBatches(b.batches)
  const byStatus = D.stockByStatus(b.batches)
  const recs = D.pickRecommendations(b.recs, { batchesById: b.batchesById, today: b.today })
  return {
    today: b.today,
    months,
    alerts: {
      expiring: D.expiringWithin(b.batches, 30),
      expired: expired.latest ? { count: expired.count, batch: expired.latest, product: b.stock.productsById[expired.latest.productId] } : null,
      offers: offers && {
        rfqId: offers.rfq.id,
        count: offers.count,
        product: b.stock.productsById[offers.rfq.lines?.[0]?.productId] ?? null,
        title: offers.rfq.title,
      },
    },
    kpis: {
      stockValue: { value, delta: D.pctChange(value, prevStock) },
      listed: { value: D.listedValue(b.stock.listings, b.branchIds) },
      sales: { value: sales.current, delta: sales.delta },
      profit,
      nearExpiry: near,
      openRfqs: { count: open.count, withNew: open.withNew },
    },
    salesChart: sales,
    stockChart: { ...byStatus, target: D.listedTarget({ byStatus, recommendations: b.recs }) },
    recommendations: recs.map((r) => ({
      ...r,
      product: b.stock.productsById[r.productId] ?? null,
      batch: r.batchId ? b.batchesById[r.batchId] ?? null : null,
      stock: b.productRows.find((p) => p.productId === r.productId)?.onHand ?? null,
    })),
  }
})

/** Purchasing: 4 KPIs, decisions, stock alerts, latest POs. */
export const getPurchasing = cache(async () => {
  const b = await base()
  const { months, totals } = b
  const open = D.openRfqs({ rfqs: b.rfqs, offers: b.offers, today: b.today, branchIds: b.branchIds })
  const cur = totals[months.current]?.purchases ?? 0
  const prev = totals[months.previous]?.purchases ?? null
  const items = decisionItems(b).map((d) => {
    if (d.kind === 'offers') return { ...d, product: b.stock.productsById[d.rfq.lines?.[0]?.productId] ?? null }
    if (d.kind === 'arrived') return { ...d, provider: b.providersById[d.po.providerId] ?? null }
    return d
  })
  const alerts = D.stockAlerts(b.productRows, b.stock.thresholds)
  return {
    today: b.today,
    kpis: {
      inPricing: { count: open.count, offers: open.offersReceived },
      inShipping: D.inShipping(b.pos, { today: b.today, branchIds: b.branchIds }),
      purchases: { value: cur, delta: D.pctChange(cur, prev) },
      savings: savingsKpi(b, cur),
    },
    decisions: items,
    stockAlerts: { count: alerts.count, rows: alerts.rows.slice(0, 3) },
    orders: D.latest(b.pos, 4, b.branchIds).map((po) => ({
      ...po,
      provider: b.providersById[po.providerId] ?? null,
      firstProduct: b.stock.productsById[po.lines?.[0]?.productId] ?? null,
    })),
  }
})

/** Sales: 4 KPIs, incoming RFQs, shipping status, latest SOs. */
export const getSales = cache(async () => {
  const b = await base()
  const { months, totals } = b
  const fallback = D.invoiceSalesByMonth(b.invoices)
  const sales = D.salesSeries({ totals, fallback, months })
  const win = D.winRate(b.rfqs, months.current)
  const winPrev = D.winRate(b.rfqs, months.previous)
  const fill = D.fillRate(b.sos, months.current, b.branchIds)
  const fillPrev = D.fillRate(b.sos, months.previous, b.branchIds)
  const incoming = D.incomingAwaiting(b.rfqs)
  const ship = D.shippingStatus(b.sos, b.today, b.branchIds)
  return {
    today: b.today,
    kpis: {
      sales: { value: sales.current, delta: sales.delta },
      winRate: { pct: win.pct, delta: win.pct != null && winPrev.pct != null ? win.pct - winPrev.pct : null },
      fillRate: { pct: fill, delta: fill != null && fillPrev != null ? fill - fillPrev : null },
      prepTime: { days: D.prepTime(b.sos, months.current, b.branchIds), target: 2 },
    },
    incoming: {
      count: incoming.length,
      rows: incoming.slice(0, 3).map((r) => ({
        ...r,
        buyer: b.providersById[r.buyerProviderId] ?? null,
        firstProduct: b.stock.productsById[r.lines?.[0]?.productId] ?? null,
      })),
    },
    shipping: ship,
    orders: D.latest(b.sos, 4, b.branchIds).map((so) => ({
      ...so,
      display: D.soDisplayStatus(so, b.today),
      buyer: b.providersById[so.buyerProviderId] ?? null,
      firstProduct: b.stock.productsById[so.lines?.[0]?.productId] ?? null,
      totalHalalas: soTotal(so),
    })),
  }
})

/** SO total with VAT (lines are net unless the order says prices include VAT). */
function soTotal(so) {
  const lines = so.lines.reduce((s, l) => s + Math.round(l.qty * l.priceHalalas), 0)
  return so.pricesIncludeVat ? lines : withVat(lines)
}

function savingsKpi(b, purchases) {
  const { pct } = D.savings({ pos: b.pos, marketStats: b.marketStats, month: b.months.current, branchIds: b.branchIds })
  return { value: D.savingsAmount(purchases, pct), pct }
}
