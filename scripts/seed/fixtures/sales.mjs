// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Sales orders (other businesses buying from us). The Sales module frames win (DATA_MODEL §3.10).
// Lines are SAR before VAT, each from one of our batches. Reservations on batches are derived from open orders.
import { t, H, HT, L, TODAY, YESTERDAY, DT } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'

const so = (id, buyerProviderId, branchId, lines, status, f) => ({
  id, buyerProviderId, branchId, lines, status, paymentTerms: 'net-30', rfqId: null, invoiceId: null,
  acceptedAt: null, readyAt: null, shippedAt: null, deliveredAt: null, declinedAt: null, declineReason: null,
  shipping: { method: 'own-driver', driver: null, trackingNo: null, cartons: null, note: null }, deliverTo: null, ...f,
})
const own = (driver = null, trackingNo = null, cartons = null) => ({ method: 'own-driver', driver, trackingNo, cartons, note: null })

// frame: Sales orders › New 115:7351 / 109:1773 · In progress 115:8827 / 109:2749 · Completed 115:9915 / 109:3559 · SO-074 115:13640
export const salesOrders = [
  so('SO-1448-074', 'prv-al-shifa', N, [
    L('prd-swabs', 60, 17.5, { batchId: 'B-2611-0457' }),
    L('prd-gauze', 30, 18.4, { batchId: 'B-2609-0233' }),
  ], 'new', {
    createdAt: DT(TODAY, '09:40'), replyBy: DT(TODAY, '13:40'), dueAt: H(4, 7),
    deliverTo: t('Al Malaz branch', 'فرع الملز'),
  }),
  so('SO-1448-072', 'prv-al-nukhba', O, [L('prd-bandages', 40, 17, { batchId: 'B-2609-0310' })], 'new', {
    createdAt: DT(YESTERDAY, '16:30'), replyBy: DT(TODAY, '12:40'), dueAt: H(4, 7),
  }),
  // decision 6.10: "Ready to ship" = preparing + readyAt
  so('SO-1448-070', 'prv-al-yasmeen', N, [L('prd-gauze-roll', 24, 24, { batchId: 'B-2608-0129' })], 'preparing', {
    createdAt: DT(YESTERDAY, '10:05'), acceptedAt: DT(YESTERDAY, '11:20'), readyAt: DT(TODAY, '08:30'), dueAt: H(2, 7),
  }),
  so('SO-1448-069', 'prv-al-riaya-dispensary', O, [
    L('prd-cannula-22g', 8, 72, { batchId: 'B-2607-0381' }),
    L('prd-thermometer', 8, 45, { batchId: 'B-2610-0520' }),
  ], 'preparing', { createdAt: DT(YESTERDAY, '14:05'), acceptedAt: DT(YESTERDAY, '14:40'), dueAt: H(3, 7) }),
  so('SO-1448-068', 'prv-al-shifa', O, [L('prd-bandages', 30, 17, { batchId: 'B-2609-0310' })], 'shipped', {
    createdAt: HT(27, 6, '09:00'), acceptedAt: HT(27, 6, '10:10'), shippedAt: HT(28, 6, '09:30'), dueAt: TODAY, shipping: own('Fahad Al Anazi', 'SHP-88190', 1),
  }),
  so('SO-1448-067', 'prv-al-basma', N, [L('prd-gauze-roll', 40, 24, { batchId: 'B-2608-0129' })], 'shipped', {
    createdAt: HT(27, 6, '11:30'), acceptedAt: HT(27, 6, '12:00'), shippedAt: HT(28, 6, '11:00'), dueAt: TODAY, shipping: own('Fahad Al Anazi', 'SHP-88195', 2),
  }),
  // RFQ-1448-041 (Al Masar Care Center) awarded to us → the 5th in-progress order (accepted).
  // Decision 6.32: the swabs line became 75 urine bags (same 1,050.00) so no swab box is reserved (rec #1 plans on all 610).
  so('SO-1448-063', 'prv-al-masar', N, [
    L('prd-gloves-m', 100, 27, { batchId: 'B-2610-0156' }),
    L('prd-gauze', 50, 22, { batchId: 'B-2612-0544' }),
    L('prd-urine-bag', 75, 14, { batchId: 'B-2610-0688' }),
    L('prd-tape', 60, 21, { batchId: 'B-2610-0377' }),
    L('prd-thermometer', 30, 45, { batchId: 'B-2611-0533' }),
    L('prd-n95', 50, 46, { batchId: 'B-2611-0712' }),
  ], 'accepted', { rfqId: 'RFQ-1448-041', createdAt: HT(24, 6, '12:00'), acceptedAt: HT(29, 6, '16:20'), dueAt: H(3, 7) }),

  // Completed
  so('SO-1448-071', 'prv-al-shifa', N, [L('prd-gauze', 40, 18.4, { batchId: 'B-2609-0233' })], 'delivered', {
    createdAt: HT(28, 6, '09:15'), acceptedAt: HT(28, 6, '09:50'), shippedAt: HT(29, 6, '08:30'), deliveredAt: HT(29, 6, '12:10'), dueAt: H(29, 6), invoiceId: 'INV-1448-0318',
  }),
  so('SO-1448-066', 'prv-al-nukhba', N, [L('prd-gauze', 30, 18.4, { batchId: 'B-2609-0233' })], 'delivered', {
    createdAt: HT(24, 6, '10:00'), acceptedAt: HT(24, 6, '10:30'), shippedAt: HT(25, 6, '08:00'), deliveredAt: HT(25, 6, '09:40'), dueAt: H(25, 6), invoiceId: 'INV-1448-0312',
  }),
  so('SO-1448-062', 'prv-al-basma', N, [L('prd-gauze', 20, 18.4, { batchId: 'B-2609-0233' })], 'delivered', {
    createdAt: HT(21, 6, '10:00'), acceptedAt: HT(21, 6, '10:20'), shippedAt: HT(22, 6, '08:30'), deliveredAt: HT(22, 6, '11:00'), dueAt: H(22, 6), invoiceId: 'INV-1448-0305',
  }),
  so('SO-1448-058', 'prv-al-riaya-dispensary', N, [L('prd-saline-500', 10, 9.6, { batchId: 'B-2610-0112' })], 'declined', {
    createdAt: HT(18, 6, '09:00'), declinedAt: HT(18, 6, '10:15'), dueAt: H(20, 6), declineReason: t('Not enough stock', 'الكمية ما تكفي'),
  }),
  // Movements 43:20038: the gloves sale on 29 Jumada II (shown as SO-077) → SO-065, delivered today (decision 6.9)
  so('SO-1448-065', 'prv-al-yasmeen', N, [L('prd-gloves-m', 120, 27.5, { batchId: 'B-2610-0156' })], 'delivered', {
    createdAt: HT(27, 6, '15:00'), acceptedAt: HT(28, 6, '09:00'), shippedAt: HT(29, 6, '13:05'), deliveredAt: DT(TODAY, '09:10'), dueAt: TODAY, shipping: own('Fahad Al Anazi', 'SHP-88201', 12),
  }),
  // Movements 43:20038: the cannula sale on 27 Jumada II (shown as SO-074) → SO-064
  so('SO-1448-064', 'prv-riyadh-smile', O, [L('prd-cannula-22g', 14, 72, { batchId: 'B-2607-0381' })], 'delivered', {
    createdAt: HT(26, 6, '11:00'), acceptedAt: HT(26, 6, '11:30'), shippedAt: HT(27, 6, '15:10'), deliveredAt: HT(28, 6, '10:00'), dueAt: H(28, 6), invoiceId: 'INV-1448-0315',
  }),
  // Invoices 123:12112: INV-1448-0288 paid by Al Shifa (PAY-1448-0131)
  so('SO-1448-060', 'prv-al-shifa', N, [L('prd-gauze', 40, 18.4, { batchId: 'B-2611-0640' }), L('prd-bandages', 14, 17, { batchId: 'B-2603-0219' })], 'delivered', {
    createdAt: HT(12, 6, '10:00'), acceptedAt: HT(12, 6, '10:30'), shippedAt: HT(13, 6, '09:00'), deliveredAt: HT(14, 6, '11:00'), dueAt: H(14, 6), invoiceId: 'INV-1448-0288',
  }),
  // Invoices 123:9404: INV-1448-0297, VAT-inclusive 12.95 (decision 6.2). Decision 6.34: 40 tourniquets (net 11.26 over cost 8.00), not masks at cost 3.90
  so('SO-1448-055', 'prv-al-riaya-dispensary', N, [L('prd-tourniquet', 40, 12.95, { batchId: 'B-2604-0733' })], 'delivered', {
    pricesIncludeVat: true, createdAt: HT(17, 5, '10:00'), acceptedAt: HT(17, 5, '11:00'), shippedAt: HT(18, 5, '09:00'), deliveredAt: HT(19, 5, '12:00'), dueAt: H(19, 5), invoiceId: 'INV-1448-0297',
  }),
]
