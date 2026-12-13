// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Generated history: purchase orders + receipts + provider invoices for generated stock received in 1448,
// delivered sales orders + our invoices (Muharram … Jumada I), and a payment for every paid invoice.
import { t, H, addDays, prng, pad, lineTotals, vat, toHijri } from '../lib.mjs'

const INV_PREFIX = { 'prv-al-rawabi': 'RWB-INV', 'prv-al-manar': 'MNR-INV', 'prv-al-safwa': 'SFW-INV', 'prv-al-noor-central': 'NRC-INV', 'prv-al-reef': 'RIF-INV' }
const STAFF = { 'br-nakheel': 'u-saad', 'br-olaya': 'u-hessa', 'br-malaz': 'u-saad' }
const BUYERS_BY = { 'br-nakheel': 'u-reem', 'br-olaya': 'u-turki', 'br-malaz': 'u-abdullah' }

/** Free document numbers in [lo, hi] not in `used`, ascending. */
function freeNumbers(prefix, lo, hi, used, width = 3) {
  const out = []
  for (let n = lo; n <= hi; n++) {
    const id = `${prefix}-1448-${pad(n, width)}`
    if (!used.has(id)) out.push(id)
  }
  return out
}

/** Purchase history from generated batches received in 1448 (grouped per provider, branch and day). */
export function purchaseHistory({ fillerBatches, usedPoIds, usedGrnIds, products }) {
  const rnd = prng(0x0b0b1448)
  const byProduct = new Map(products.map((p) => [p.id, p]))
  const in1448 = fillerBatches.filter((b) => toHijri(b.receivedAt.slice(0, 10)).year === 1448).sort((a, b) => a.receivedAt.localeCompare(b.receivedAt))
  // group into POs of up to 3 lines per branch (one provider per PO), in receiving order
  const groups = []
  for (const b of in1448) {
    const g = groups.find((x) => !x.full && x.branchId === b.branchId && x.batches.length < 3)
    if (g) { g.batches.push(b); b.providerId = g.providerId } else groups.push({ branchId: b.branchId, providerId: b.providerId, batches: [b] })
    if (g?.batches.length === 3) g.full = true
  }
  groups.sort((a, b) => a.batches.at(-1).receivedAt.localeCompare(b.batches.at(-1).receivedAt))
  const poIds = freeNumbers('PO', 40, 87, usedPoIds)
  const grnIds = freeNumbers('GRN', 20, 56, usedGrnIds)
  if (groups.length > poIds.length || groups.length > grnIds.length) throw new Error(`purchaseHistory: ${groups.length} POs, not enough free numbers`)
  const pos = []; const receipts = []; const invoices = []
  groups.forEach((g, i) => {
    const receivedDay = g.batches[g.batches.length - 1].receivedAt.slice(0, 10)
    for (const b of g.batches) b.receivedAt = `${receivedDay}T10:00:00+03:00`
    const createdDay = addDays(receivedDay, -rnd.int(2, 5))
    const poId = poIds[i]; const grnId = grnIds[i]
    const lines = g.batches.map((b) => {
      const received = b.qtyOnHand + Math.round(b.qtyOnHand * rnd.int(10, 60) / 100) // part already sold
      b.grnId = grnId
      return { productId: b.productId, qty: received, priceHalalas: b.costHalalas, batchId: b.id }
    })
    const invNo = `${INV_PREFIX[g.providerId]}-${4100 + i * 7}`
    const paidDay = addDays(receivedDay, rnd.int(20, 30))
    const p0 = byProduct.get(lines[0].productId)
    pos.push({
      id: poId, providerId: g.providerId, rfqId: null, branchId: g.branchId,
      title: lines.length > 1 ? t(`${p0.name.en} and ${lines.length - 1} more`, `${p0.name.ar} و${lines.length - 1} أصناف ثانية`) : p0.name,
      lines: lines.map(({ batchId, ...l }) => l), status: 'closed', source: 'manual', paymentTerms: 'net-30',
      approvals: [{ userId: 'u-reem', at: `${createdDay}T09:30:00+03:00`, decision: 'approved' }], createdBy: BUYERS_BY[g.branchId],
      createdAt: `${createdDay}T09:00:00+03:00`, expectedAt: receivedDay, shippedAt: null, deliveredAt: `${receivedDay}T10:00:00+03:00`,
      invoiceId: invNo, trackingNo: null, receiptIds: [grnId], note: null, generated: true,
      history: [
        { status: 'draft', at: `${createdDay}T09:00:00+03:00`, byUserId: BUYERS_BY[g.branchId] },
        { status: 'approved', at: `${createdDay}T09:30:00+03:00`, byUserId: 'u-reem' },
        { status: 'delivered', at: `${receivedDay}T10:00:00+03:00`, byUserId: null },
        { status: 'closed', at: `${paidDay}T10:00:00+03:00`, byUserId: null },
      ],
      closedAt: `${paidDay}T10:00:00+03:00`,
    })
    receipts.push({
      id: grnId, poId, providerId: g.providerId, branchId: g.branchId, receivedAt: `${receivedDay}T10:00:00+03:00`, byUserId: STAFF[g.branchId],
      lines: lines.map((l) => ({ productId: l.productId, qtyOrdered: l.qty, qtyReceived: l.qty, qtyDamaged: 0, batchId: l.batchId, expiry: fillerBatches.find((b) => b.id === l.batchId).expiry, condition: 'good', issue: null })),
      status: 'matched', durationMin: rnd.int(15, 40), note: null, generated: true,
    })
    invoices.push({
      id: invNo, number: invNo, kind: 'purchase', orderRef: { type: 'purchaseOrder', id: poId },
      issuedAt: `${receivedDay}T12:00:00+03:00`, dueAt: addDays(receivedDay, 30), status: 'paid', _paidAt: `${paidDay}T11:00:00+03:00`, generated: true,
    })
  })
  return { pos, receipts, invoices }
}

/** Delivered sales orders with paid invoices, Muharram … 10 Jumada I 1448, from live batches at Al Nakheel and Al Olaya. */
export function salesHistory({ batches, buyers, usedSoIds, usedInvoiceIds, count = 33 }) {
  const rnd = prng(0x50501448)
  const soIds = freeNumbers('SO', 21, 54, usedSoIds).slice(0, count)
  const invIds = freeNumbers('INV', 250, 317, usedInvoiceIds, 4)
  const first = H(5, 1); const last = H(10, 5)
  const span = Math.round((Date.parse(last) - Date.parse(first)) / 86400000)
  const days = soIds.map(() => addDays(first, rnd.int(0, span))).sort()
  const sellable = batches.filter((b) => b.branchId !== 'br-malaz' && b.priceHalalas && b.status !== 'written-off')
  const sos = []; const invoices = []
  let inv = 0
  soIds.forEach((id, i) => {
    const day = days[i]
    const branchId = rnd.chance(0.6) ? 'br-nakheel' : 'br-olaya'
    const pool = sellable.filter((b) => b.branchId === branchId && b.receivedAt.slice(0, 10) < day && (!b.expiry || b.expiry > addDays(day, 30)))
    const n = rnd.int(1, 3)
    const picked = []
    for (let k = 0; k < n && pool.length; k++) {
      const b = pool.splice(rnd.int(0, pool.length - 1), 1)[0]
      if (picked.some((x) => x.productId === b.productId)) continue
      picked.push({ productId: b.productId, batchId: b.id, qty: rnd.int(1, 6) * 5, priceHalalas: b.priceHalalas })
    }
    const declined = i === 7 // one declined order in the history
    const buyer = buyers[rnd.int(0, buyers.length - 1)]
    const at = (d, hm) => `${d}T${hm}:00+03:00`
    const so = {
      id, buyerProviderId: buyer, branchId, lines: picked, status: declined ? 'declined' : 'delivered', paymentTerms: 'net-30', rfqId: null, invoiceId: null,
      createdAt: at(day, '09:30'), acceptedAt: declined ? null : at(day, '10:15'), readyAt: null,
      shippedAt: declined ? null : at(addDays(day, 1), '09:00'), deliveredAt: declined ? null : at(addDays(day, 1), '12:00'),
      declinedAt: declined ? at(day, '10:15') : null, declineReason: declined ? t('Not enough stock', 'الكمية ما تكفي') : null,
      dueAt: addDays(day, 2), shipping: { method: 'own-driver', driver: 'Fahad Al Anazi', trackingNo: null, cartons: null, note: null }, deliverTo: null, generated: true,
    }
    if (!declined) {
      const invId = invIds[inv++]
      so.invoiceId = invId
      const delivered = addDays(day, 1)
      invoices.push({
        id: invId, number: invId, kind: 'sales', orderRef: { type: 'salesOrder', id }, issuedAt: at(delivered, '13:00'), dueAt: addDays(delivered, 30),
        supplyDate: delivered, zatcaReportedAt: at(delivered, '13:01'), status: 'paid', _paidAt: at(addDays(delivered, rnd.int(3, 14)), '11:00'), generated: true,
      })
    }
    sos.push(so)
  })
  return { sos, invoices }
}

/** Copy order lines onto an invoice and compute subtotal / vat / total with money.js. */
export function invoiceTotals(invoice, order) {
  const lines = order.lines.map((l) => ({ productId: l.productId, qty: l.qty, priceHalalas: l.priceHalalas }))
  const counterpartyId = order.buyerProviderId ?? order.providerId
  if (invoice.pricesIncludeVat) {
    // VAT-inclusive prices (decision 6.2): total = Σ qty × price, VAT = total × 15/115
    const total = lines.reduce((s, l) => s + l.qty * l.priceHalalas, 0)
    const v = Math.round((total * 15) / 115)
    return { ...invoice, counterpartyId, lines, subtotal: total - v, vat: v, total }
  }
  const tt = lineTotals(lines)
  if (tt.vat !== vat(tt.subtotal)) throw new Error('vat mismatch')
  return { ...invoice, counterpartyId, lines, ...tt }
}

/**
 * One payment per paid invoice that has none yet. Numbers PAY-1448-NNNN are given in date order,
 * fitted around the hand-written ones (PAY-1448-0131 … 0141).
 */
export function fillPayments({ invoices, handPayments, pos }) {
  const covered = new Set(handPayments.map((p) => p.invoiceId))
  const poById = new Map(pos.map((p) => [p.id, p]))
  const gen = []
  for (const inv of invoices) {
    if (inv.status !== 'paid' || covered.has(inv.id)) continue
    const at = inv._paidAt ?? poById.get(inv.orderRef.id)?.closedAt ?? inv.dueAt + 'T10:00:00+03:00'
    gen.push({ id: null, invoiceId: inv.id, direction: inv.kind === 'sales' ? 'in' : 'out', method: inv.kind === 'sales' ? (gen.length % 3 === 0 ? 'mada' : 'bank-transfer') : 'bank-transfer', at, ref: null })
  }
  const all = [...handPayments.map((p) => ({ ...p, _fixed: true })), ...gen].sort((a, b) => a.at.localeCompare(b.at))
  const used = new Set(handPayments.map((p) => Number(p.id.slice(-4))))
  const firstFixed = all.findIndex((p) => p._fixed)
  let last = Number(all[firstFixed].id.slice(-4)) - firstFixed - 1 // room before the first hand-written number
  for (const p of all) {
    if (p._fixed) { last = Number(p.id.slice(-4)); continue }
    let n = last + 1
    while (used.has(n)) n++
    used.add(n)
    p.id = `PAY-1448-${pad(n, 4)}`
    p.ref = `TRX-${50000 + n * 3}`
    last = n
  }
  const amountOf = new Map(invoices.map((i) => [i.id, i.total]))
  return all.map(({ _fixed, ...p }) => ({ ...p, amount: amountOf.get(p.invoiceId) }))
}
