// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Hand-written batches («تشغيلة»). Stock owns batches, quantities, cost and price (DATA_MODEL §1 ownership rule).
// Batches with qtyOnHand 0 are history (sold out, returned or written off); they keep the documents that point at them valid.
import { H, HT, sar } from '../lib.mjs'

const b = (id, productId, branchId, qtyOnHand, cost, price, expiry, status, extra = {}) => ({
  id, productId, branchId, qtyOnHand, qtyReserved: 0, costHalalas: sar(cost), priceHalalas: price == null ? null : sar(price),
  expiry, status, ...extra,
})
const N = 'br-nakheel'
const O = 'br-olaya'

export const handBatches = [
  // frame: Stock › Batches 43:15483 / 34:986 (10 visible rows, §3.3–3.5 applied)
  b('B-2605-0117', 'prd-gauze', N, 40, 19, 23, H(29, 6), 'expired', { receivedAt: HT(3, 12, '10:15', 1447), providerId: 'prv-gulf' }),
  b('B-2609-0233', 'prd-gauze', N, 180, 19, 23, H(16, 7), 'near-expiry', { dealPriceHalalas: sar(18.4), receivedAt: HT(18, 3, '11:30'), providerId: 'prv-gulf' }),
  b('B-2607-0381', 'prd-cannula-22g', O, 36, 60, 72, H(9, 8), 'near-expiry', { qtyReserved: 8, receivedAt: HT(8, 4, '09:20'), providerId: 'prv-nova' }), // frame: Ageing 134:26719 (received 08/04/1448)
  b('B-2610-0156', 'prd-gloves-m', N, 800, 24.1, 27.5, H(11, 9), 'listed', { receivedAt: HT(14, 4, '12:10'), providerId: 'prv-gulf' }),
  b('B-2610-0402', 'prd-saline-500', O, 60, 13, 16.5, H(7, 10), 'in-stock', { receivedAt: HT(20, 4, '10:00'), providerId: 'prv-gulf' }),
  b('B-2611-0412', 'prd-gloves-m', N, 1000, 24.1, 27.5, H(22, 11), 'listed', { receivedAt: HT(2, 5, '09:45'), providerId: 'prv-al-waha' }),
  b('B-2611-0290', 'prd-swabs', N, 250, 12, 17.5, H(22, 11), 'in-stock', { receivedAt: HT(9, 5, '13:00'), providerId: 'prv-al-waha' }),
  b('B-2612-0077', 'prd-gloves-m', O, 600, 24.6, 27.5, H(13, 1, 1449), 'in-stock', { receivedAt: HT(8, 6, '10:40'), grnId: 'GRN-1448-083', providerId: 'prv-gulf' }),
  b('B-2612-0115', 'prd-syringes-5', N, 38, 40, 48, H(13, 1, 1449), 'in-stock', { receivedAt: HT(22, 5, '11:00'), providerId: 'prv-al-shifa' }),
  b('B-2612-0198', 'prd-masks', N, 64, 18, 22, H(25, 3, 1449), 'in-stock', { receivedAt: HT(25, 5, '09:30'), providerId: 'prv-gulf' }),

  // frame: Near expiry 43:17761 / 35:1578 (extra rows)
  b('B-2606-0044', 'prd-alcohol-70', O, 12, 13, 17, H(25, 6), 'expired', { receivedAt: HT(4, 1, '10:00'), providerId: 'prv-al-riaya-trading' }),
  b('B-2604-0251', 'prd-tongue-depressors', N, 9, 9, 12.5, H(22, 6), 'expired', { receivedAt: HT(15, 11, '10:00', 1447), providerId: 'prv-al-waha' }),
  b('B-2609-0310', 'prd-bandages', O, 75, 15, 20, H(23, 7), 'near-expiry', { dealPriceHalalas: sar(17), receivedAt: HT(12, 6, '11:20'), grnId: 'GRN-1448-085', providerId: 'prv-al-nukhba' }),
  b('B-2608-0129', 'prd-gauze-roll', N, 90, 15, 24, H(23, 8), 'listed', { receivedAt: HT(8, 6, '09:10'), grnId: 'GRN-1448-082', providerId: 'prv-al-shifa' }),

  // §3.3 swabs, §3.4 gauze, named batches elsewhere
  b('B-2611-0457', 'prd-swabs', N, 300, 12, 17.5, H(15, 3, 1449), 'listed', { receivedAt: HT(16, 5, '10:30'), providerId: 'prv-al-waha' }),
  b('B-2612-0061', 'prd-swabs', O, 60, 12, 17.5, H(6, 6, 1449), 'in-stock', { receivedAt: HT(28, 5, '10:30'), providerId: 'prv-al-waha' }),
  b('B-2609-0251', 'prd-gauze', N, 60, 19, 23, H(22, 8), 'listed', { receivedAt: HT(19, 3, '11:30'), providerId: 'prv-gulf' }),
  b('B-2611-0533', 'prd-thermometer', N, 108, 32, 45, null, 'listed', { receivedAt: HT(27, 6, '12:20'), grnId: 'GRN-1448-091', providerId: 'prv-gulf' }),
  b('B-2610-0112', 'prd-saline-500', N, 80, 13, 16.5, H(20, 12), 'in-stock', { receivedAt: HT(26, 4, '10:00'), providerId: 'prv-gulf' }),
  b('B-2610-0377', 'prd-tape', N, 230, 15, 19.5, H(6, 6, 1449), 'in-stock', { receivedAt: HT(3, 5, '09:00'), providerId: 'prv-al-waha' }),
  b('B-2612-0544', 'prd-gauze', N, 126, 18.2, 23, H(20, 2, 1449), 'in-stock', { receivedAt: HT(27, 6, '12:20'), grnId: 'GRN-1448-091', providerId: 'prv-gulf' }),
  b('B-2611-0618', 'prd-gauze', O, 14, 19, 23, H(10, 4, 1449), 'in-stock', { receivedAt: HT(2, 5, '12:00'), providerId: 'prv-gulf' }), // notification 8: 14 boxes left at Al Olaya
  b('B-2611-0644', 'prd-cannula-22g', N, 50, 60, 72, H(22, 11), 'in-stock', { receivedAt: HT(10, 6, '10:00'), providerId: 'prv-nova' }), // decision 6.4: the newer cannula batch on card 3
  b('B-2610-0520', 'prd-thermometer', O, 12, 30.15, 45, null, 'in-stock', { qtyReserved: 8, receivedAt: HT(18, 6, '11:40'), grnId: 'GRN-1448-087', providerId: 'prv-al-shifa' }),
  b('B-2512-0044', 'prd-bp-monitor', N, 45, 150, 215, null, 'in-stock', { receivedAt: HT(3, 12, '10:00', 1447), providerId: 'prv-nova' }), // frame: Ageing 134:26719
  b('B-2601-0215', 'prd-surgical-gloves-75', N, 60, 53, 66, H(2, 1, 1450), 'in-stock', { receivedAt: HT(2, 1, '10:00'), providerId: 'prv-gulf' }),
  b('B-2603-0219', 'prd-bandages', N, 188, 15, 20, H(8, 3, 1450), 'in-stock', { receivedAt: HT(8, 3, '10:00'), providerId: 'prv-al-shifa' }),

  // GRN-1448-091 (PO-118) and GRN-1448-089 (PO-116) lines
  b('B-2611-0712', 'prd-n95', N, 96, 36, 46, H(1, 11, 1450), 'in-stock', { receivedAt: HT(27, 6, '12:20'), grnId: 'GRN-1448-091', providerId: 'prv-gulf' }),
  b('B-2610-0688', 'prd-urine-bag', N, 150, 9.8, 14, H(1, 4, 1451), 'in-stock', { receivedAt: HT(27, 6, '12:20'), grnId: 'GRN-1448-091', providerId: 'prv-gulf' }),
  b('B-2612-0291', 'prd-ecg-electrodes', N, 120, 8.4, 11, H(1, 9, 1449), 'in-stock', { receivedAt: HT(27, 6, '12:20'), grnId: 'GRN-1448-091', providerId: 'prv-gulf' }),
  b('B-2611-0907', 'prd-masks', N, 60, 3.9, 4.2, H(15, 5, 1449), 'in-stock', { receivedAt: HT(24, 6, '11:05'), grnId: 'GRN-1448-089', providerId: 'prv-al-waha' }),
  b('B-2612-0318', 'prd-gloves-l', N, 120, 22.8, 25.5, H(29, 8, 1449), 'in-stock', { receivedAt: HT(24, 6, '11:05'), grnId: 'GRN-1448-089', providerId: 'prv-al-waha' }),
  b('B-2611-0255', 'prd-tongue-depressors', N, 70, 10.7, 12.5, H(20, 7, 1450), 'in-stock', { receivedAt: HT(24, 6, '11:05'), grnId: 'GRN-1448-089', providerId: 'prv-al-waha' }),

  // GRN-1448-087 (PO-112, Al Olaya) and GRN-1448-085 (PO-108, Al Olaya)
  b('B-2609-0560', 'prd-saline-500', O, 0, 9.8, 16.5, H(20, 1, 1449), 'in-stock', { receivedAt: HT(18, 6, '11:40'), grnId: 'GRN-1448-087', providerId: 'prv-al-shifa' }),
  b('B-2609-0577', 'prd-syringes-5', O, 0, 16.2, 48, H(5, 4, 1450), 'in-stock', { receivedAt: HT(18, 6, '11:40'), grnId: 'GRN-1448-087', providerId: 'prv-al-shifa' }),
  b('B-2609-0599', 'prd-pulse-oximeter', O, 8, 126.71, 165, null, 'in-stock', { receivedAt: HT(18, 6, '11:40'), grnId: 'GRN-1448-087', providerId: 'prv-al-shifa' }),
  b('B-2609-1102', 'prd-gauze', O, 0, 19, 23, H(14, 1, 1449), 'in-stock', { receivedAt: HT(12, 6, '11:20'), grnId: 'GRN-1448-085', providerId: 'prv-al-nukhba' }),
  b('B-2609-1130', 'prd-syringes-3', O, 40, 20.27, 24, H(9, 2, 1450), 'in-stock', { receivedAt: HT(12, 6, '11:20'), grnId: 'GRN-1448-085', providerId: 'prv-al-nukhba' }),

  // GRN-1448-078 … 084 (older Jumada II receipts)
  b('B-2606-0420', 'prd-syringes-5', N, 0, 18, 48, H(1, 3, 1450), 'in-stock', { receivedAt: HT(1, 6, '10:10'), grnId: 'GRN-1448-078', providerId: 'prv-al-shifa' }),
  b('B-2611-0390', 'prd-swabs', N, 0, 19, 23, H(10, 4, 1449), 'in-stock', { receivedAt: HT(4, 6, '12:30'), grnId: 'GRN-1448-080', providerId: 'prv-nova' }),
  b('B-2606-0611', 'prd-saline-500', N, 0, 9.8, 16.5, H(28, 11), 'in-stock', { receivedAt: HT(6, 6, '09:40'), grnId: 'GRN-1448-081', providerId: 'prv-gulf' }),
  b('B-2611-0640', 'prd-gauze', N, 0, 18, 23, H(12, 3, 1449), 'in-stock', { receivedAt: HT(8, 6, '09:10'), grnId: 'GRN-1448-082', providerId: 'prv-al-shifa' }),
  b('B-2610-0650', 'prd-bandages', N, 0, 15.5, 20, H(30, 1, 1450), 'in-stock', { receivedAt: HT(8, 6, '09:10'), grnId: 'GRN-1448-082', providerId: 'prv-al-shifa' }),
  b('B-2610-0660', 'prd-tape', N, 0, 14, 19.5, H(2, 4, 1450), 'in-stock', { receivedAt: HT(8, 6, '09:10'), grnId: 'GRN-1448-082', providerId: 'prv-al-shifa' }),
  b('B-2607-0021', 'prd-glucose-strips', N, 0, 38.5, 38, H(10, 12), 'in-stock', { receivedAt: HT(10, 6, '13:15'), grnId: 'GRN-1448-084', providerId: 'prv-al-yasmeen' }),

  // Listings › Ended 106:11275 batches
  b('B-2606-0205', 'prd-caps', N, 0, 11, 21, H(15, 12, 1449), 'in-stock', { receivedAt: HT(5, 5, '10:00'), providerId: 'prv-al-waha' }),
  b('B-2605-0112', 'prd-latex-s', N, 0, 11, 14, H(18, 6), 'written-off', { receivedAt: HT(20, 1, '10:00'), providerId: 'prv-al-riaya-trading' }),
  b('B-2604-0190', 'prd-tourniquet', N, 25, 8, 12.5, null, 'in-stock', { receivedAt: HT(2, 3, '10:00'), providerId: 'prv-al-riaya-trading' }),

  // frame: Reports › Gauze by batch 134:31995 (sold out)
  b('B-2602-0071', 'prd-gauze', N, 0, 19, 22.1, H(10, 7), 'in-stock', { receivedAt: HT(10, 1, '10:00'), providerId: 'prv-gulf' }),
  b('B-2604-0112', 'prd-gauze', N, 0, 19, 23, H(22, 8), 'in-stock', { receivedAt: HT(22, 2, '10:00'), providerId: 'prv-gulf' }),
  b('B-2606-0188', 'prd-gauze', N, 0, 19, 22.2, H(5, 10), 'in-stock', { receivedAt: HT(5, 4, '10:00'), providerId: 'prv-gulf' }),

  // frame: Reports › Expiry losses 134:27935 (written off)
  b('B-2511-0090', 'prd-saline-500', N, 0, 24.5, 16.5, H(28, 4), 'written-off', { receivedAt: HT(2, 11, '10:00', 1447), providerId: 'prv-gulf' }),
  b('B-2512-0130', 'prd-steri-bags', N, 0, 23, 29, H(9, 5), 'written-off', { receivedAt: HT(12, 12, '10:00', 1447), providerId: 'prv-nova' }),
  b('B-2510-0412', 'prd-latex-m', O, 0, 14, 17.5, H(14, 2), 'written-off', { receivedAt: HT(20, 10, '10:00', 1447), providerId: 'prv-al-riaya-trading' }),

  // decision 6.3: the write-off on Movements (WO-1448-012) is its own gauze batch that also expired yesterday
  b('B-2605-0109', 'prd-gauze', N, 0, 19, 23, H(29, 6), 'written-off', { receivedAt: HT(3, 12, '10:15', 1447), providerId: 'prv-gulf' }),

  // Older Al Waha / Al Riaya purchases (Providers › Al Waha history 144:14407, Invoices 123:11016)
  b('B-2604-0870', 'prd-gloves-m', N, 0, 22, 27.5, H(12, 3, 1449), 'in-stock', { receivedAt: HT(12, 5, '10:00'), grnId: 'GRN-1448-068', providerId: 'prv-al-waha' }),
  b('B-2603-0510', 'prd-gauze', N, 0, 25, 23, H(20, 9), 'in-stock', { receivedAt: HT(20, 5, '10:00'), grnId: 'GRN-1448-071', providerId: 'prv-al-riaya-trading' }),
  b('B-2604-0530', 'prd-gauze', N, 0, 23.83, 23, H(21, 7), 'in-stock', { receivedAt: HT(21, 4, '10:00'), grnId: 'GRN-1448-062', providerId: 'prv-al-waha' }),
  b('B-2603-0880', 'prd-n95', N, 0, 32.39, 46, H(3, 10), 'in-stock', { receivedAt: HT(3, 4, '10:00'), grnId: 'GRN-1448-057', providerId: 'prv-al-waha' }),

  // SO-1448-055 (INV-1448-0297, 40 tourniquets, Jumada I): an older tourniquet batch, sold out (decision 6.34)
  b('B-2604-0733', 'prd-tourniquet', N, 0, 8, 12.5, null, 'in-stock', { receivedAt: HT(2, 4, '10:00'), providerId: 'prv-al-riaya-trading' }),

  // PO-1448-107 (RFQ-1448-044 IV fluids → Gulf) received into Al Malaz on GRN-1448-086
  b('B-2612-0405', 'prd-saline-500', 'br-malaz', 0, 9.6, 16.5, H(20, 2, 1449), 'in-stock', { receivedAt: HT(17, 6, '10:30'), grnId: 'GRN-1448-086', providerId: 'prv-gulf' }),
  b('B-2612-0406', 'prd-ringer-500', 'br-malaz', 150, 9.6, 12.5, H(25, 2, 1449), 'in-stock', { receivedAt: HT(17, 6, '10:30'), grnId: 'GRN-1448-086', providerId: 'prv-gulf' }),

  // PO-1448-114 (RFQ-1448-047 gloves & masks → Al Waha) received into Al Malaz on GRN-1448-088
  b('B-2612-0422', 'prd-latex-m', 'br-malaz', 300, 14, 17.5, H(10, 6, 1449), 'in-stock', { receivedAt: HT(22, 6, '11:15'), grnId: 'GRN-1448-088', providerId: 'prv-al-waha' }),
  b('B-2612-0423', 'prd-n95', 'br-malaz', 200, 36, 46, H(20, 10, 1450), 'in-stock', { receivedAt: HT(22, 6, '11:15'), grnId: 'GRN-1448-088', providerId: 'prv-al-waha' }),
  b('B-2612-0424', 'prd-surgical-gloves-75', 'br-malaz', 150, 53, 66, H(5, 3, 1450), 'in-stock', { receivedAt: HT(22, 6, '11:15'), grnId: 'GRN-1448-088', providerId: 'prv-al-waha' }),

  // Listings › Paused & drafts 106:10228: the syringes draft (50 ready) needs its own batch (decision 6.19)
  b('B-2612-0044', 'prd-syringes-5', O, 50, 14.5, 16.5, H(20, 4, 1450), 'in-stock', { receivedAt: HT(16, 6, '10:00'), providerId: 'prv-al-nukhba' }),
]
