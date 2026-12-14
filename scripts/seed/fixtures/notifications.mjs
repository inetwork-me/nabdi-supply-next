// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Notifications: type / kind / ref / params / at / read — never sentences (DATA_MODEL §3.11).
// The UI builds the text from the Figma sentence pattern with the real names the ref points at.
// The 9 slots keep Figma's type, time and read state (4 today + the first of yesterday unread = 5).
import { H, HT, DT, TODAY, YESTERDAY, sar } from '../lib.mjs'

import { users } from './org.mjs'

// Decision 63: read state per user (readBy). Figma's read rows are read by everyone; unread rows by no one.
// branchId (for branch visibility) from the params; dedupeKey matches what the daily sweep / writers would use.
const ALL_USERS = users.map((u) => u.id)
const DEDUPE = { 'po-shipped': 'po-shipped', 'invoice-overdue': 'invoice-overdue', 'provider-invoice-due': 'provider-invoice-due' }
const n = (id, at, type, kind, ref, params, read) => ({
  id, at, type, kind, ref, params, readBy: read ? ALL_USERS : [],
  ...(params.branchId ? { branchId: params.branchId } : {}),
  ...(DEDUPE[kind] ? { dedupeKey: `${DEDUPE[kind]}:${ref.id}` } : {}),
})

// frame: Notifications › All 161:7935 / 155:2900 (relative times resolve to today 10:40)
export const notifications = [
  n('ntf-009', DT(TODAY, '10:20'), 'orders', 'po-shipped', { type: 'purchaseOrder', id: 'PO-1448-125' },
    { providerId: 'prv-al-waha', branchId: 'br-nakheel', lineCount: 3, expectedAt: TODAY }, false),
  n('ntf-008', DT(TODAY, '09:40'), 'orders', 'so-new', { type: 'salesOrder', id: 'SO-1448-074' },
    { buyerProviderId: 'prv-al-shifa', lineCount: 2, qty: 90, totalHalalas: sar(1842.3) }, false),
  n('ntf-007', DT(TODAY, '07:40'), 'stock', 'batch-expiring', { type: 'batch', id: 'B-2609-0233' },
    { productId: 'prd-gauze', branchId: 'br-nakheel', days: 15, qty: 180 }, false),
  n('ntf-006', DT(TODAY, '05:40'), 'payments', 'payment-received', { type: 'payment', id: 'PAY-1448-0141' },
    { invoiceId: 'INV-1448-0312', providerId: 'prv-al-nukhba', amountHalalas: sar(634.8) }, false),
  n('ntf-005', DT(YESTERDAY, '18:40'), 'stock', 'reorder', { type: 'recommendation', id: 'rec-066' },
    { productId: 'prd-syringes-5', branchId: 'br-nakheel', coverDays: 9.5, qty: 160 }, false),
  n('ntf-004', DT(YESTERDAY, '14:15'), 'orders', 'rfq-offer', { type: 'rfqOffer', id: 'OFR-1448-0311' },
    { rfqId: 'RFQ-1448-031', providerId: 'prv-al-manar', productId: 'prd-gloves-l', priceHalalas: sar(22.8), underMarketPct: 6 }, true),
  n('ntf-003', DT(YESTERDAY, '09:05'), 'payments', 'invoice-overdue', { type: 'invoice', id: 'INV-1448-0297' },
    { providerId: 'prv-al-riaya-dispensary', days: 10, amountHalalas: sar(518) }, true),
  n('ntf-002', HT(26, 6, '11:30'), 'stock', 'low-stock', { type: 'product', id: 'prd-gauze' },
    { branchId: 'br-olaya', qty: 14, coverDays: 2.3 }, true),
  // decision 6.42: the 25 Jumada II slot can't point at WH-INV-20931 (issued today); it is Nova's NV-77804, due 4 Rajab
  n('ntf-001', HT(25, 6, '16:00'), 'payments', 'provider-invoice-due', { type: 'invoice', id: 'NV-77804' },
    { providerId: 'prv-nova', amountHalalas: sar(2185), dueAt: H(4, 7) }, true),
]
