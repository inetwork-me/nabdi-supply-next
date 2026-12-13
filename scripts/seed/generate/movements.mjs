// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Stock movements, derived from the documents: receipts (receive), shipped / delivered sales orders (sale),
// accepted / preparing sales orders (reserve), credited returns (return) and stock documents (write-off, transfer, adjust).
import { pad } from '../lib.mjs'

const SOLD = ['shipped', 'delivered']
const RESERVED = ['accepted', 'preparing']
const SALES_USER = { 'br-nakheel': 'u-sara', 'br-olaya': 'u-majed', 'br-malaz': 'u-saad' }

export function buildMovements({ receipts, salesOrders, returns, stockDocs }) {
  const rows = []
  const push = (m) => rows.push(m)
  for (const r of receipts) {
    for (const l of r.lines) {
      if (l.qtyReceived > 0) push({ at: r.receivedAt, type: 'receive', productId: l.productId, batchId: l.batchId, branchId: r.branchId, qty: l.qtyReceived, ref: { type: 'receipt', id: r.id }, partyId: r.providerId, byUserId: r.byUserId })
    }
  }
  for (const so of salesOrders) {
    for (const l of so.lines) {
      if (SOLD.includes(so.status)) push({ at: so.shippedAt, type: 'sale', productId: l.productId, batchId: l.batchId, branchId: so.branchId, qty: -l.qty, ref: { type: 'salesOrder', id: so.id }, partyId: so.buyerProviderId, byUserId: SALES_USER[so.branchId] })
      if (RESERVED.includes(so.status)) push({ at: so.acceptedAt, type: 'reserve', productId: l.productId, batchId: l.batchId, branchId: so.branchId, qty: l.qty, ref: { type: 'salesOrder', id: so.id }, partyId: so.buyerProviderId, byUserId: SALES_USER[so.branchId] })
    }
  }
  for (const r of returns) {
    if (r.status !== 'credited') continue // damaged-on-arrival items never entered stock; open returns haven't left yet
    for (const l of r.lines) push({ at: r.createdAt, type: 'return', productId: l.productId, batchId: l.batchId, branchId: 'br-nakheel', qty: -l.qty, ref: { type: 'return', id: r.id }, partyId: r.providerId, byUserId: 'u-saad' })
  }
  for (const d of stockDocs) {
    for (const l of d.lines) {
      const qty = d.type === 'write-off' ? -l.qty : l.qty
      push({ at: d.at, type: d.type, productId: l.productId, batchId: l.batchId, branchId: d.branchId, qty, ref: { type: 'stockDoc', id: d.id }, partyId: null, fromBranchId: d.fromBranchId ?? null, byUserId: d.byUserId })
    }
  }
  return rows
    .sort((a, b) => a.at.localeCompare(b.at) || a.batchId.localeCompare(b.batchId))
    .map((m, i) => ({ id: `mv-${pad(i + 1, 4)}`, ...m }))
}
