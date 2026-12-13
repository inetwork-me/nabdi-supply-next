// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Purchase orders. Lines are SAR before VAT; totals are derived (lines + 15% VAT via money.js).
// The PO module owns POs (DATA_MODEL §1). Dashboard / Invoices / Movements rows that reuse an id are re-pointed (§3.9).
import { t, H, HT, L, TODAY, DT } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'
const M = 'br-malaz'

const po = (id, providerId, branchId, title, lines, status, f) => ({
  id, providerId, rfqId: null, branchId, title, lines, status, source: 'manual', paymentTerms: 'net-30',
  approvals: [], createdBy: 'u-reem', expectedAt: null, shippedAt: null, deliveredAt: null, invoiceId: null,
  trackingNo: null, receiptIds: [], history: [], note: null, ...f,
})
/** Status history entries. */
const h = (status, at, byUserId = null) => ({ status, at, byUserId })
const approved = (userId, at) => ({ userId, at, decision: 'approved' })

// frame: Purchase orders › In progress 78:6092 / 72:59 · Approval 78:7743 · Completed 78:8749 · PO-125 78:12563 · Approve 78:14289
export const openPos = [
  po('PO-1448-127', 'prv-al-waha', N, t('Nitrile gloves M', 'قفازات نيتريل M'), [L('prd-gloves-m', 200, 21.6)], 'draft', {
    source: 'assistant', createdAt: HT(1, 7, '09:30'), expectedAt: H(8, 7), deliveryDays: 3, history: [h('draft', HT(1, 7, '09:30'), 'u-reem')],
  }),
  po('PO-1448-126', 'prv-gulf', N, t('Rajab consumables', 'مستهلكات شهر رجب'), [
    L('prd-gloves-m', 200, 22.4), L('prd-gauze', 150, 17.8), L('prd-syringes-5', 100, 17.2), L('prd-swabs', 200, 11.4), L('prd-tape', 100, 14.9), L('prd-saline-500', 240, 9.25),
  ], 'approved', {
    // §3.9: lines fixed to the RFQ-058 award (990 units). RFQ-058 stays "offers in" on Compare (decision 6.13).
    source: 'rfq', rfqId: 'RFQ-1448-058', createdAt: HT(1, 7, '09:50'), approvals: [approved('u-reem', HT(1, 7, '09:50'))], expectedAt: H(3, 7),
    history: [h('draft', HT(1, 7, '09:50'), 'u-reem'), h('approved', HT(1, 7, '09:50'), 'u-reem')],
  }),
  po('PO-1448-125', 'prv-al-waha', N, t('Gloves, masks and caps', 'قفازات وكمامات وأغطية رأس'), [
    L('prd-gloves-l', 250, 22.8, { batchNo: 'B-2612-0318', expiry: H(29, 8, 1449) }),
    L('prd-masks', 300, 3.9, { batchNo: 'B-2611-0907', expiry: H(15, 5, 1449) }),
    L('prd-caps', 120, 4, { batchNo: 'B-2610-0221', expiry: H(10, 2, 1450) }),
  ], 'shipped', {
    source: 'market', createdAt: HT(26, 6, '12:45'), approvals: [approved('u-fahad-q', HT(26, 6, '13:20'))],
    expectedAt: TODAY, expectedBy: DT(TODAY, '16:00'), shippedAt: HT(29, 6, '15:10'), arrivedAt: DT(TODAY, '10:20'), trackingNo: 'SHP-77412',
    deliverTo: t('Al Nakheel · Main store', 'النخيل · المستودع الرئيسي'), invoiceId: 'WH-INV-20931', invoiceAfterReceipt: true,
    contactReplies: t('replies within an hour', 'يرد خلال ساعة'),
    history: [h('draft', HT(26, 6, '12:45'), 'u-reem'), h('approved', HT(26, 6, '13:20'), 'u-fahad-q'), h('accepted', HT(27, 6, '11:05')), h('preparing', HT(28, 6, '09:40')), h('shipped', HT(29, 6, '15:10'))],
  }),
  po('PO-1448-124', 'prv-gulf', N, t('BP & diabetes', 'الضغط والسكري'), [L('prd-bp-monitor', 100, 145), L('prd-glucose-strips', 150, 38.5), L('prd-lancets', 125, 21.8)], 'pending-approval', {
    // over the 20,000 limit → second approval by Fahad Al Qahtani (finance manager)
    source: 'rfq', rfqId: 'RFQ-1448-048', createdBy: 'u-fahad-d', createdAt: HT(29, 6, '10:20'), expectedAt: H(6, 7),
    // Waits for Reem's first approval; it is over her 20,000 limit, so approving adds Fahad Al Qahtani's step 2 (Wave 3 map §4).
    approvals: [{ userId: 'u-reem', at: null, decision: 'pending', step: 1 }],
    history: [h('draft', HT(29, 6, '10:20'), 'u-fahad-d'), h('pending-approval', HT(29, 6, '10:25'), 'u-fahad-d')],
  }),
  po('PO-1448-123', 'prv-gulf', N, t('Saline and Ringer bags', 'محلول ملحي ورينجر'), [L('prd-saline-500', 240, 9.7), L('prd-ringer-500', 240, 9.7)], 'shipped', {
    source: 'assistant', createdAt: HT(26, 6, '08:30'), approvals: [approved('u-reem', HT(26, 6, '08:30'))], expectedAt: TODAY, expectedBy: DT(TODAY, '16:00'),
    shippedAt: HT(29, 6, '18:00'), trackingNo: 'SHP-77398',
    history: [h('draft', HT(26, 6, '08:30'), 'u-reem'), h('approved', HT(26, 6, '08:30'), 'u-reem'), h('accepted', HT(26, 6, '14:00')), h('preparing', HT(28, 6, '10:00')), h('shipped', HT(29, 6, '18:00'))],
  }),
  po('PO-1448-122', 'prv-al-yasmeen', O, t('Swabs & gauze', 'مسحات وشاش'), [L('prd-swabs', 120, 12), L('prd-gauze', 80, 18)], 'pending-approval', {
    source: 'market', createdBy: 'u-turki', createdAt: HT(28, 6, '15:00'), expectedAt: H(4, 7),
    // Marketplace orders always get one approval (no RFQ competition), even under the auto-approve threshold.
    approvals: [{ userId: 'u-reem', at: null, decision: 'pending', step: 1 }],
    history: [h('draft', HT(28, 6, '15:00'), 'u-turki'), h('pending-approval', HT(28, 6, '15:00'), 'u-turki')],
  }),
  po('PO-1448-121', 'prv-gulf', N, t('Clinic supplies', 'مستلزمات العيادات'), [
    L('prd-gauze', 250, 17.8), L('prd-iv-set', 100, 55), L('prd-dressing-pads', 200, 27), L('prd-cotton-roll', 150, 15), L('prd-sharps-5l', 160, 11.25),
  ], 'preparing', {
    source: 'rfq', rfqId: 'RFQ-1448-052', createdAt: HT(28, 6, '10:30'), approvals: [approved('u-fahad-q', HT(28, 6, '11:10'))], expectedAt: H(2, 7),
    history: [h('draft', HT(28, 6, '10:30'), 'u-reem'), h('approved', HT(28, 6, '11:10'), 'u-fahad-q'), h('accepted', HT(28, 6, '15:00')), h('preparing', HT(29, 6, '09:00'))],
  }),
  po('PO-1448-119', 'prv-al-shifa', O, t('Protection supplies', 'مستلزمات الوقاية'), [L('prd-shoe-covers', 200, 16), L('prd-n95', 120, 36), L('prd-sanitizer', 160, 12), L('prd-face-shield', 40, 24)], 'accepted', {
    source: 'market', createdBy: 'u-turki', createdAt: HT(27, 6, '09:00'), approvals: [approved('u-reem', HT(27, 6, '09:30'))], expectedAt: H(5, 7),
    history: [h('draft', HT(27, 6, '09:00'), 'u-turki'), h('approved', HT(27, 6, '09:30'), 'u-reem'), h('accepted', HT(28, 6, '12:00'))],
  }),
]

/** A completed PO (received, closed or cancelled). */
const done = (id, providerId, branchId, title, lines, status, createdAt, deliveredAt, f = {}) => po(id, providerId, branchId, title, lines, status, {
  createdAt, approvals: [approved('u-reem', createdAt)], expectedAt: deliveredAt?.slice(0, 10) ?? null, deliveredAt, ...f,
  history: [h('draft', createdAt, f.createdBy ?? 'u-reem'), h('approved', createdAt, 'u-reem'), ...(deliveredAt ? [h('delivered', deliveredAt)] : []), ...(status === 'closed' ? [h('closed', f.closedAt ?? deliveredAt)] : [])],
})

export const completedPos = [
  done('PO-1448-118', 'prv-gulf', N, t('Clinic restock', 'تعبئة مخزون العيادة'), [
    L('prd-thermometer', 120, 32), L('prd-gauze', 150, 18.2), L('prd-n95', 100, 36), L('prd-urine-bag', 230, 9.8), L('prd-ecg-electrodes', 140, 8.4),
  ], 'delivered', HT(23, 6, '10:00'), HT(27, 6, '12:20'), { expectedAt: H(27, 6), receiptIds: ['GRN-1448-091'], rfqId: 'RFQ-1448-051' }),
  done('PO-1448-116', 'prv-al-waha', N, t('Masks, gloves L and depressors', 'كمامات وقفازات L وخافضات لسان'), [
    L('prd-masks', 300, 3.9), L('prd-gloves-l', 200, 22.8), L('prd-tongue-depressors', 100, 10.7),
  ], 'delivered', HT(20, 6, '11:00'), HT(24, 6, '11:05'), { expectedAt: H(23, 6), lateDays: 1, receiptIds: ['GRN-1448-089'] }),
  done('PO-1448-114', 'prv-al-waha', M, t('Gloves & masks', 'قفازات وكمامات'), [L('prd-latex-m', 300, 14), L('prd-n95', 200, 36), L('prd-surgical-gloves-75', 150, 53)], 'closed',
    HT(20, 6, '09:10'), HT(22, 6, '11:15'), { source: 'rfq', rfqId: 'RFQ-1448-047', createdBy: 'u-abdullah', approvals: [approved('u-reem', HT(20, 6, '09:10')), approved('u-fahad-q', HT(20, 6, '10:00'))], receiptIds: ['GRN-1448-088'], invoiceId: 'WH-INV-20702', closedAt: HT(28, 6, '10:00') }),
  done('PO-1448-112', 'prv-al-shifa', O, t('Saline, syringes and devices', 'محلول ملحي وسرنجات وأجهزة'), [
    L('prd-saline-500', 240, 9.8), L('prd-syringes-5', 100, 16.2), L('prd-pulse-oximeter', 20, 126.71), L('prd-thermometer', 50, 30.15),
  ], 'closed', HT(14, 6, '10:00'), HT(18, 6, '11:40'), { receiptIds: ['GRN-1448-087'], invoiceId: 'ASH-INV-5521', closedAt: HT(26, 6, '10:00') }),
  po('PO-1448-110', 'prv-al-nukhba', O, t('Syringes and electrodes', 'سرنجات وأقطاب'), [L('prd-syringes-3', 200, 15.4), L('prd-ecg-electrodes', 100, 5.2)], 'cancelled', {
    createdAt: HT(13, 6, '10:00'), approvals: [approved('u-reem', HT(13, 6, '10:00'))], expectedAt: H(15, 6), cancelledAt: HT(15, 6, '09:00'),
    cancelReason: t('Provider cancelled: no stock', 'المزوّد ألغاه: ما عنده مخزون'),
    history: [h('draft', HT(13, 6, '10:00'), 'u-reem'), h('approved', HT(13, 6, '10:00'), 'u-reem'), h('cancelled', HT(15, 6, '09:00'))],
  }),
  done('PO-1448-109', 'prv-al-waha', N, t('Nitrile gloves', 'قفازات نيتريل'), [L('prd-gloves-m', 200, 22)], 'closed', HT(9, 5, '10:00'), HT(12, 5, '10:00'),
    { receiptIds: ['GRN-1448-068'], invoiceId: 'WH-INV-20544', closedAt: HT(10, 6, '12:00') }),
  done('PO-1448-108', 'prv-al-nukhba', O, t('Gauze, bandages and syringes', 'شاش ولاصق جروح وسرنجات'), [L('prd-gauze', 100, 19), L('prd-bandages', 120, 15), L('prd-syringes-3', 80, 20.27)], 'closed',
    HT(8, 6, '10:00'), HT(12, 6, '11:20'), { receiptIds: ['GRN-1448-085'], invoiceId: 'NKB-INV-2290', closedAt: HT(27, 6, '10:00') }),
  done('PO-1448-107', 'prv-gulf', M, t('IV fluids', 'محاليل وريدية'), [L('prd-saline-500', 200, 9.6), L('prd-ringer-500', 150, 9.6)], 'closed', HT(14, 6, '11:00'), HT(17, 6, '10:30'),
    { source: 'rfq', rfqId: 'RFQ-1448-044', createdBy: 'u-abdullah', receiptIds: ['GRN-1448-086'], invoiceId: 'GMD-INV-48610', closedAt: HT(25, 6, '10:00') }),
  done('PO-1448-106', 'prv-gulf', O, t('Nitrile gloves M', 'قفازات نيتريل M'), [L('prd-gloves-m', 600, 24.6)], 'closed', HT(4, 6, '10:00'), HT(8, 6, '10:40'),
    { createdBy: 'u-turki', receiptIds: ['GRN-1448-083'], invoiceId: 'GMD-INV-48577', closedAt: HT(20, 6, '10:00') }),
  done('PO-1448-104', 'prv-al-yasmeen', N, t('Glucose test strips', 'شرائط فحص السكر'), [L('prd-glucose-strips', 60, 38.5)], 'closed', HT(7, 6, '10:00'), HT(10, 6, '13:15'),
    { source: 'market', receiptIds: ['GRN-1448-084'], invoiceId: 'YSM-INV-1187', closedAt: HT(18, 6, '10:00') }),
  done('PO-1448-103', 'prv-gulf', N, t('Saline bags', 'أكياس محلول ملحي'), [L('prd-saline-500', 240, 9.8)], 'closed', HT(3, 6, '10:00'), HT(6, 6, '09:40'),
    { receiptIds: ['GRN-1448-081'], invoiceId: 'GMD-INV-48542', closedAt: HT(16, 6, '10:00') }),
  done('PO-1448-102', 'prv-al-shifa', N, t('Gauze & dressings', 'شاش وضمادات'), [L('prd-gauze-roll', 150, 15), L('prd-gauze', 200, 18), L('prd-bandages', 120, 15.5), L('prd-tape', 100, 14)], 'closed',
    HT(6, 6, '09:30'), HT(8, 6, '09:10'), { source: 'rfq', rfqId: 'RFQ-1448-039', receiptIds: ['GRN-1448-082'], invoiceId: 'ASH-INV-5490', closedAt: HT(19, 6, '10:00') }),
  // re-pointed Invoices rows (§3.9): Nova NV-77804 and Al Riaya RM-3318 get their own PO numbers
  done('PO-1448-101', 'prv-nova', N, t('Alcohol swabs', 'مسحات كحولية'), [L('prd-swabs', 100, 19)], 'delivered', HT(1, 6, '10:00'), HT(4, 6, '12:30'),
    { receiptIds: ['GRN-1448-080'], invoiceId: 'NV-77804' }),
  done('PO-1448-100', 'prv-al-riaya-trading', N, t('Sterile gauze', 'شاش معقم'), [L('prd-gauze', 120, 25)], 'closed', HT(16, 5, '10:00'), HT(20, 5, '10:00'),
    { receiptIds: ['GRN-1448-071'], invoiceId: 'RM-3318', closedAt: HT(20, 6, '11:05') }),
  done('PO-1448-099', 'prv-al-shifa', N, t('Syringes 5 ml', 'سرنجات 5 مل'), [L('prd-syringes-5', 120, 18)], 'closed', HT(28, 5, '10:00'), HT(1, 6, '10:10'),
    { receiptIds: ['GRN-1448-078'], invoiceId: 'ASH-INV-5466', closedAt: HT(12, 6, '10:00') }),
  // Providers › Al Waha history 144:14407 (decision 6.17: derived totals, the frame's 1,644 and 2,980 are VAT-impossible)
  done('PO-1448-097', 'prv-al-waha', N, t('Sterile gauze', 'شاش معقم'), [L('prd-gauze', 60, 23.83)], 'closed', HT(18, 4, '10:00'), HT(21, 4, '10:00'),
    { receiptIds: ['GRN-1448-062'], invoiceId: 'WH-INV-20217', closedAt: HT(20, 5, '10:00') }),
  done('PO-1448-088', 'prv-al-waha', N, t('Medical masks', 'كمامات طبية'), [L('prd-n95', 80, 32.39)], 'closed', HT(28, 3, '10:00'), HT(3, 4, '10:00'),
    { expectedAt: H(2, 4), lateDays: 1, receiptIds: ['GRN-1448-057'], invoiceId: 'WH-INV-19980', closedAt: HT(2, 5, '10:00') }),
]

/** Provider ratings we gave on completed POs (Providers › Al Waha history; "Rate it now" on PO-125). */
export const poRatings = { 'PO-1448-109': 5, 'PO-1448-097': 4, 'PO-1448-088': 3 }
