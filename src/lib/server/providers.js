import 'server-only'
import { readCollection } from './store'
import { getSession } from './session'
import { pnlEvents } from '@/lib/domain/reports'
import { whatsappHref } from '@/lib/domain/purchase-orders'
import {
  buyerDetailStats, buyerHistory, buyerKpis, buyerRow, citiesOf, detailVariant, directoryKpis, directoryRow, filterRows,
  isBuyer, isDirectory, isSupplier, joinedYear, lastDealing, periodWindow, previousWindow, salesByBuyer, salesTotal, sortRows,
  supplierDetailStats, supplierHistory, supplierKpis, supplierRow,
} from '@/lib/domain/providers-view'

/**
 * Providers reads (WAVE5_SCREEN_MAP §4). Plain, serialisable data for the client views; copy and formatting happen in
 * the components. Scope: the user's branches (POs, SOs and invoices carry branchId); ratings are the org's.
 */

async function base() {
  const [session, providers, pos, sos, invoices, payments, ratings, batches, movements, stockDocs, listings] = await Promise.all([
    getSession(),
    readCollection('providers'),
    readCollection('purchaseOrders'),
    readCollection('salesOrders'),
    readCollection('invoices'),
    readCollection('payments'),
    readCollection('ratings'),
    readCollection('batches'),
    readCollection('movements'),
    readCollection('stockDocs'),
    readCollection('listings'),
  ])
  const { org, user, settings } = session
  const ids = user?.branchIds
  const branchIds = Array.isArray(ids) ? ids : null
  const inScope = (r) => !branchIds || !r.branchId || branchIds.includes(r.branchId)
  return {
    session, org, settings, today: settings.today, branchIds,
    providers, pos: pos.filter(inScope), sos: sos.filter(inScope), invoices: invoices.filter(inScope), payments,
    ratings: ratings.filter((r) => !r.byOrgId || r.byOrgId === org.id), batches, movements, stockDocs, listings,
    vatRatePct: org.vatRatePct ?? 15, pricesIncludeVat: !!org.paymentMethods?.pricesIncludeVat,
  }
}

/** Ledger events of a window (same inputs as Reports, so the sales figure ties). */
function eventsOf(b, window) {
  return pnlEvents({
    salesOrders: b.sos, batches: b.batches, movements: b.movements, stockDocs: b.stockDocs, listings: b.listings,
    window, branchIds: b.branchIds, pricesIncludeVat: b.pricesIncludeVat,
  })
}

const pickProvider = (p) => ({ id: p.id, name: p.name, city: p.city ?? null, type: p.type ?? null })

/**
 * A list tab. tab: suppliers | buyers | directory. Filters: q, city, status, period (m6 | year | all), covers (directory).
 * Returns rows (filtered + sorted), the tab's KPIs (over the whole tab, not the filters), cities and the totals.
 */
export async function getProvidersTab(tab, { q = '', city = 'all', status = 'all', period = 'm6', covers = true, locale = 'ar' } = {}) {
  const b = await base()
  const window = periodWindow(period, b.today)
  let all
  let kpis
  if (tab === 'suppliers') {
    all = b.providers.filter((p) => isSupplier(p, b.pos)).map((p) => supplierRow(p, { pos: b.pos, invoices: b.invoices, window }))
    kpis = supplierKpis(all, { pos: b.pos, invoices: b.invoices, ratings: b.ratings, orgId: b.org.id, window })
  } else if (tab === 'buyers') {
    const events = eventsOf(b, window)
    const sales = salesByBuyer(events, b.batches)
    all = b.providers.filter((p) => isBuyer(p, b.sos)).map((p) => buyerRow(p, { sos: b.sos, invoices: b.invoices, payments: b.payments, sales, today: b.today }))
    const before = period === 'all' ? null : salesTotal(eventsOf(b, previousWindow(window)), b.batches)
    kpis = buyerKpis(all, {
      sos: b.sos, invoices: b.invoices, payments: b.payments, salesNow: salesTotal(events, b.batches), salesBefore: before, today: b.today,
      termsDays: b.org.paymentMethods?.termsDays ?? 30,
    })
  } else {
    all = b.providers.filter((p) => isDirectory(p, b.pos)).map(directoryRow)
    kpis = directoryKpis(all, { orgCity: b.org.city })
  }
  const rows = sortRows(tab, filterRows(all, { q, city, status, covers: tab === 'directory' && covers, searchSells: tab === 'directory' }), locale)
  return {
    tab, rows, total: all.length, kpis, period, window, today: b.today,
    cities: citiesOf(all, locale),
    orgCity: b.org.city ?? null,
  }
}

/** The provider detail (variant supplier | buyer | directory), or null when unknown. rate = ?rate=<poId> form. */
export async function getProviderDetail(id, { rate = null } = {}) {
  const b = await base()
  const p = b.providers.find((x) => x.id === id)
  if (!p) return null
  const window = periodWindow('m6', b.today)
  const variant = detailVariant(p, { pos: b.pos, sos: b.sos })
  const c = p.contact ?? p.orderContact ?? null
  const contact = c
    ? {
        name: c.name ?? null, title: c.title ?? null, phone: c.phone ?? null, email: c.email ?? null,
        whatsapp: whatsappHref(c.whatsapp ?? c.phone), tel: c.phone ? `tel:${String(c.phone).replace(/[^\d+]/g, '')}` : null,
      }
    : null
  const branch = b.session.branch
  const head = {
    variant, today: b.today,
    provider: {
      ...pickProvider(p), status: p.status ?? null, preferred: p.status === 'preferred', verified: p.verified === true,
      rating: p.rating ?? null, ratingsCount: p.ratingsCount ?? 0, criteria: p.criteria ?? null, cityAverageRating: p.cityAverageRating ?? null,
      onTimePct: p.onTimePct ?? null, deliveryDays: p.deliveryDays ?? null, payDays: p.payDays ?? null, warehouses: p.warehouses ?? null,
      cr: p.cr ?? null, vatNo: p.vatNo ?? null, joinedYear: joinedYear(p), sells: p.sells ?? null, listedCount: p.listedCount ?? 0,
      covers: p.coversMyProducts ?? 0, area: p.area ?? null,
    },
    contact,
    branch: branch ? { id: branch.id, name: branch.name } : null,
    lastDealing: lastDealing(p.id, { pos: b.pos, sos: b.sos, invoices: b.invoices, payments: b.payments }),
  }
  if (variant === 'supplier') {
    const history = supplierHistory(p, { pos: b.pos, invoices: b.invoices, payments: b.payments, ratings: b.ratings, today: b.today, vatRatePct: b.vatRatePct })
    const stats = supplierDetailStats(p, history, { invoices: b.invoices, ratings: b.ratings, orgId: b.org.id, window })
    const po = rate ? history.find((h) => h.id === rate) : null
    return {
      ...head, history, stats,
      rate: po && po.ratable ? { poId: po.id, deliveredAt: po.arrival.date } : null,
    }
  }
  if (variant === 'buyer') {
    const sales = salesByBuyer(eventsOf(b, window), b.batches)
    const history = buyerHistory(p, { sos: b.sos, invoices: b.invoices, payments: b.payments, today: b.today, vatRatePct: b.vatRatePct })
    const stats = buyerDetailStats(p, history, { invoices: b.invoices, payments: b.payments, salesHalalas: sales.get(p.id) ?? 0, today: b.today, window })
    return { ...head, history, stats, termsDays: b.org.paymentMethods?.termsDays ?? 30, rate: null }
  }
  return { ...head, history: [], stats: null, rate: null }
}
