// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Invoices: our sales invoices (INV-1448-NNNN) and provider (purchase) invoices, which keep the provider's own number.
// Lines are copied from the order; subtotal / vat / total are computed with money.js (see invoiceFromOrder in build).
// Provider invoice numbers are simple fictional references (WH-INV-20931 style).
import { H, HT, DT, TODAY } from '../lib.mjs'

/** Sales invoice: number, SO, issuedAt, dueAt, status, extra. */
const s = (id, soId, issuedAt, dueAt, status, f = {}) => ({ id, number: id, kind: 'sales', orderRef: { type: 'salesOrder', id: soId }, issuedAt, dueAt, status, ...f })
/** Purchase invoice. */
const p = (id, poId, issuedAt, dueAt, status, f = {}) => ({ id, number: id, kind: 'purchase', orderRef: { type: 'purchaseOrder', id: poId }, issuedAt, dueAt, status, ...f })

// frame: Invoices › Sales 123:9404 / 117:59 · INV-0318 123:15972 · Send 123:16812
export const salesInvoices = [
  s('INV-1448-0318', 'SO-1448-071', HT(29, 6, '16:10'), H(29, 7), 'sent', {
    supplyDate: H(29, 6), zatcaReportedAt: HT(29, 6, '16:12'),
    sentVia: { whatsapp: { at: HT(29, 6, '16:15') }, email: { at: HT(29, 6, '16:15'), openedAt: DT(TODAY, '08:20') }, sms: null, printed: false },
  }),
  s('INV-1448-0315', 'SO-1448-064', HT(28, 6, '10:30'), H(28, 7), 'sent', { supplyDate: H(28, 6), zatcaReportedAt: HT(28, 6, '10:31') }),
  s('INV-1448-0312', 'SO-1448-066', HT(25, 6, '09:50'), H(25, 7), 'paid', { supplyDate: H(25, 6), zatcaReportedAt: HT(25, 6, '09:51') }),
  s('INV-1448-0305', 'SO-1448-062', HT(22, 6, '11:10'), H(22, 7), 'paid', { supplyDate: H(22, 6), zatcaReportedAt: HT(22, 6, '11:11') }),
  s('INV-1448-0297', 'SO-1448-055', HT(20, 5, '10:00'), H(20, 6), 'overdue', { supplyDate: H(19, 5), zatcaReportedAt: HT(20, 5, '10:01'), pricesIncludeVat: true }),
  s('INV-1448-0288', 'SO-1448-060', HT(14, 6, '11:10'), H(14, 7), 'paid', { supplyDate: H(14, 6), zatcaReportedAt: HT(14, 6, '11:11') }),
]

// frame: Invoices › Purchase 123:11016 / 117:1357 · Pay 123:21886 · Providers › Al Waha 144:14407
export const purchaseInvoices = [
  p('WH-INV-20931', 'PO-1448-125', DT(TODAY, '10:25'), H(1, 8), 'awaiting-payment'),
  p('NV-77804', 'PO-1448-101', HT(4, 6, '13:00'), H(4, 7), 'awaiting-payment'),
  p('RM-3318', 'PO-1448-100', HT(20, 5, '12:00'), H(20, 6), 'paid'),
  p('WH-INV-20544', 'PO-1448-109', HT(12, 5, '12:00'), H(12, 6), 'paid'),
  p('WH-INV-20217', 'PO-1448-097', HT(21, 4, '12:00'), H(21, 5), 'paid'),
  p('WH-INV-19980', 'PO-1448-088', HT(3, 4, '12:00'), H(3, 5), 'paid'),
  p('WH-INV-20702', 'PO-1448-114', HT(22, 6, '12:00'), H(22, 7), 'paid'),
  p('ASH-INV-5521', 'PO-1448-112', HT(18, 6, '12:00'), H(18, 7), 'paid'),
  p('NKB-INV-2290', 'PO-1448-108', HT(12, 6, '12:00'), H(12, 7), 'paid'),
  p('GMD-INV-48610', 'PO-1448-107', HT(17, 6, '12:00'), H(17, 7), 'paid'),
  p('GMD-INV-48577', 'PO-1448-106', HT(8, 6, '12:00'), H(8, 7), 'paid'),
  p('YSM-INV-1187', 'PO-1448-104', HT(10, 6, '14:00'), H(10, 7), 'paid'),
  p('GMD-INV-48542', 'PO-1448-103', HT(6, 6, '12:00'), H(6, 7), 'paid'),
  p('ASH-INV-5490', 'PO-1448-102', HT(8, 6, '12:00'), H(8, 7), 'paid'),
  p('ASH-INV-5466', 'PO-1448-099', HT(1, 6, '12:00'), H(1, 7), 'paid'),
]
