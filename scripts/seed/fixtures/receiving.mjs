// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Goods received notes (GRN) and returns to providers. Receiving owns them (DATA_MODEL §1).
// Values are derived: received qty × PO price (+ VAT). Return values: qty × PO price + VAT.
import { t, H, HT } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'
const M = 'br-malaz'

/** Receipt line: ordered, received in good condition, damaged (not taken into stock). */
const rl = (productId, qtyOrdered, qtyReceived, batchId, expiry, f = {}) => ({ productId, qtyOrdered, qtyReceived, qtyDamaged: 0, batchId, expiry, condition: 'good', issue: null, ...f })
const grn = (id, poId, providerId, branchId, receivedAt, byUserId, lines, f = {}) => ({
  id, poId, providerId, branchId, receivedAt, byUserId, lines,
  status: lines.some((l) => l.qtyReceived !== l.qtyOrdered) ? 'discrepancy' : 'matched', durationMin: 25, note: null, ...f,
})

// frame: Receiving › Receipts 78:27005 · Awaiting 78:25956 · Receive 78:31613
export const receipts = [
  grn('GRN-1448-091', 'PO-1448-118', 'prv-gulf', N, HT(27, 6, '12:20'), 'u-saad', [
    rl('prd-thermometer', 120, 120, 'B-2611-0533', null),
    rl('prd-gauze', 150, 150, 'B-2612-0544', H(20, 2, 1449)),
    rl('prd-n95', 100, 100, 'B-2611-0712', H(1, 11, 1450)),
    rl('prd-urine-bag', 230, 230, 'B-2610-0688', H(1, 4, 1451)),
    rl('prd-ecg-electrodes', 140, 140, 'B-2612-0291', H(1, 9, 1449)),
  ], { durationMin: 22 }),
  grn('GRN-1448-089', 'PO-1448-116', 'prv-al-waha', N, HT(24, 6, '11:05'), 'u-saad', [
    rl('prd-masks', 300, 280, 'B-2611-0907', H(15, 5, 1449), { qtyDamaged: 20, condition: 'damaged', issue: t('20 boxes damaged on arrival', '20 علبة وصلت تالفة') }),
    rl('prd-gloves-l', 200, 200, 'B-2612-0318', H(29, 8, 1449)),
    rl('prd-tongue-depressors', 100, 100, 'B-2611-0255', H(20, 7, 1450)),
  ], { durationMin: 41 }),
  grn('GRN-1448-088', 'PO-1448-114', 'prv-al-waha', M, HT(22, 6, '11:15'), 'u-saad', [
    rl('prd-latex-m', 300, 300, 'B-2612-0422', H(10, 6, 1449)),
    rl('prd-n95', 200, 200, 'B-2612-0423', H(20, 10, 1450)),
    rl('prd-surgical-gloves-75', 150, 150, 'B-2612-0424', H(5, 3, 1450)),
  ]),
  grn('GRN-1448-087', 'PO-1448-112', 'prv-al-shifa', O, HT(18, 6, '11:40'), 'u-noura', [
    rl('prd-saline-500', 240, 240, 'B-2609-0560', H(20, 1, 1449)),
    rl('prd-syringes-5', 100, 100, 'B-2609-0577', H(5, 4, 1450)),
    rl('prd-pulse-oximeter', 20, 20, 'B-2609-0599', null),
    rl('prd-thermometer', 50, 50, 'B-2610-0520', null),
  ], { durationMin: 18 }),
  grn('GRN-1448-086', 'PO-1448-107', 'prv-gulf', M, HT(17, 6, '10:30'), 'u-saad', [
    rl('prd-saline-500', 200, 200, 'B-2612-0405', H(20, 2, 1449)),
    rl('prd-ringer-500', 150, 150, 'B-2612-0406', H(25, 2, 1449)),
  ]),
  grn('GRN-1448-085', 'PO-1448-108', 'prv-al-nukhba', O, HT(12, 6, '11:20'), 'u-saad', [
    rl('prd-gauze', 100, 60, 'B-2609-1102', H(14, 1, 1449), { qtyDamaged: 40, condition: 'damaged', issue: t('40 boxes damaged', '40 علبة تالفة') }),
    rl('prd-bandages', 120, 120, 'B-2609-0310', H(23, 7)),
    rl('prd-syringes-3', 80, 80, 'B-2609-1130', H(9, 2, 1450)),
  ], { durationMin: 38 }),
  grn('GRN-1448-084', 'PO-1448-104', 'prv-al-yasmeen', N, HT(10, 6, '13:15'), 'u-saad', [rl('prd-glucose-strips', 60, 60, 'B-2607-0021', H(10, 12))]),
  grn('GRN-1448-083', 'PO-1448-106', 'prv-gulf', O, HT(8, 6, '10:40'), 'u-hessa', [rl('prd-gloves-m', 600, 600, 'B-2612-0077', H(13, 1, 1449))]),
  grn('GRN-1448-082', 'PO-1448-102', 'prv-al-shifa', N, HT(8, 6, '09:10'), 'u-saad', [
    rl('prd-gauze-roll', 150, 150, 'B-2608-0129', H(23, 8)),
    rl('prd-gauze', 200, 200, 'B-2611-0640', H(12, 3, 1449)),
    rl('prd-bandages', 120, 120, 'B-2610-0650', H(30, 1, 1450)),
    rl('prd-tape', 100, 100, 'B-2610-0660', H(2, 4, 1450)),
  ]),
  grn('GRN-1448-081', 'PO-1448-103', 'prv-gulf', N, HT(6, 6, '09:40'), 'u-noura', [rl('prd-saline-500', 240, 240, 'B-2606-0611', H(28, 11))]),
  grn('GRN-1448-080', 'PO-1448-101', 'prv-nova', N, HT(4, 6, '12:30'), 'u-saad', [rl('prd-swabs', 100, 100, 'B-2611-0390', H(10, 4, 1449))]),
  grn('GRN-1448-078', 'PO-1448-099', 'prv-al-shifa', N, HT(1, 6, '10:10'), 'u-saad', [rl('prd-syringes-5', 120, 120, 'B-2606-0420', H(1, 3, 1450))]),
  grn('GRN-1448-071', 'PO-1448-100', 'prv-al-riaya-trading', N, HT(20, 5, '10:00'), 'u-noura', [rl('prd-gauze', 120, 120, 'B-2603-0510', H(20, 9))]),
  grn('GRN-1448-068', 'PO-1448-109', 'prv-al-waha', N, HT(12, 5, '10:00'), 'u-saad', [rl('prd-gloves-m', 200, 200, 'B-2604-0870', H(12, 3, 1449))]),
  grn('GRN-1448-062', 'PO-1448-097', 'prv-al-waha', N, HT(21, 4, '10:00'), 'u-saad', [rl('prd-gauze', 60, 60, 'B-2604-0530', H(21, 7))]),
  grn('GRN-1448-057', 'PO-1448-088', 'prv-al-waha', N, HT(3, 4, '10:00'), 'u-saad', [rl('prd-n95', 80, 80, 'B-2603-0880', H(3, 10))]),
]

const ret = (id, providerId, poId, grnId, lines, status, createdAt, f = {}) => ({ id, providerId, poId, grnId, lines, status, createdAt, resolvedAt: null, ...f })
const rline = (productId, batchId, qty, en, ar) => ({ productId, batchId, qty, reason: t(en, ar) })

// frame: Receiving › Returns 78:28100 · Dashboard 27:18500 (RET-1448-009)
export const returns = [
  ret('RET-1448-014', 'prv-al-waha', 'PO-1448-116', 'GRN-1448-089', [rline('prd-masks', 'B-2611-0907', 20, 'Damaged on arrival', 'وصلت تالفة')], 'awaiting-provider', HT(24, 6, '11:30')),
  ret('RET-1448-013', 'prv-al-nukhba', 'PO-1448-108', 'GRN-1448-085', [rline('prd-gauze', 'B-2609-1102', 40, 'Damaged batch B-2609-1102', 'تشغيلة تالفة B-2609-1102')], 'provider-agreed', HT(12, 6, '12:00')),
  ret('RET-1448-012', 'prv-gulf', 'PO-1448-103', 'GRN-1448-081', [rline('prd-saline-500', 'B-2606-0611', 120, 'Near expiry, under 6 months', 'قريبة الانتهاء، أقل من 6 شهور')], 'credited', HT(8, 6, '10:00'), { resolvedAt: HT(11, 6, '10:00') }),
  ret('RET-1448-010', 'prv-al-shifa', 'PO-1448-099', 'GRN-1448-078', [rline('prd-syringes-5', 'B-2606-0420', 30, 'Wrong item, 3 ml arrived', 'صنف غلط، وصلت 3 مل')], 'rejected', HT(2, 6, '10:00'), { resolvedAt: HT(5, 6, '10:00') }),
  ret('RET-1448-009', 'prv-al-riaya-trading', 'PO-1448-100', 'GRN-1448-071', [rline('prd-gauze', 'B-2603-0510', 120, 'Crushed cartons', 'كراتين مضغوطة')], 'replacement-offered', HT(26, 6, '10:00'), {
    offer: t('The provider offers to replace 12 cartons', 'المزوّد عرض يبدّل 12 كرتون'),
  }),
]
