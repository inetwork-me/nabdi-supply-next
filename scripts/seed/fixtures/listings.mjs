// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Our listings on the Nabdi market. Listings own them (DATA_MODEL §1). Sold counts are stored as the Listings frames show them (decision 6.20).
import { HT, DT, TODAY, sar } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'

const lst = (id, productId, batchIds, branchId, qtyListed, price, status, f = {}) => ({
  id, productId, batchIds, branchId, qtyListed, priceHalalas: sar(price), minPriceHalalas: null, minOrderQty: 10, deliveryDays: 2,
  isDeal: false, wasPriceHalalas: null, channel: 'nabdi', status, pauseReason: null, endReason: null,
  startedAt: null, pausedAt: null, endedAt: null, lastEventAt: null, soldQty: 0, views: 0, createdBy: 'user', ...f,
})

// frame: Listings › Active 106:8534 / 98:59 · Paused 106:10228 / 98:1409 · Ended 106:11275 / 98:2216 · Gauze 106:15171 · New 106:16256
export const listings = [
  // decision 6.21: the swabs listing exists (SO-1448-074 buys from it); FEFO serves B-2611-0290 first
  lst('lst-001', 'prd-swabs', ['B-2611-0457', 'B-2611-0290'], N, 380, 17.5, 'active', { minPriceHalalas: sar(13.8), minOrderQty: 20, startedAt: DT(TODAY, '08:15'), lastEventAt: DT(TODAY, '08:15'), views: 12 }),
  lst('lst-002', 'prd-gauze', ['B-2609-0233', 'B-2609-0251'], N, 180, 18.4, 'active', {
    isDeal: true, wasPriceHalalas: sar(23), minPriceHalalas: sar(15.2), startedAt: HT(20, 6, '09:00'), lastEventAt: HT(29, 6, '12:10'), soldQty: 90, views: 412,
  }),
  lst('lst-003', 'prd-bandages', ['B-2609-0310'], O, 75, 17, 'active', {
    isDeal: true, wasPriceHalalas: sar(20), minPriceHalalas: sar(15), startedAt: HT(21, 6, '10:00'), lastEventAt: HT(28, 6, '09:30'), soldQty: 30, views: 268,
  }),
  lst('lst-004', 'prd-gauze-roll', ['B-2608-0129'], N, 90, 24, 'active', { minPriceHalalas: sar(17.5), startedAt: HT(12, 6, '10:00'), lastEventAt: HT(29, 6, '11:00'), soldQty: 64, views: 351 }),
  lst('lst-005', 'prd-thermometer', ['B-2611-0533'], N, 40, 45, 'active', { minPriceHalalas: sar(34.6), minOrderQty: 5, startedAt: HT(22, 6, '10:15'), lastEventAt: HT(26, 6, '15:00'), soldQty: 12, views: 190 }),
  lst('lst-006', 'prd-cannula-22g', ['B-2607-0381'], O, 36, 72, 'active', { minPriceHalalas: sar(64.8), minOrderQty: 2, startedAt: HT(10, 6, '10:00'), lastEventAt: HT(25, 6, '13:00'), soldQty: 8, views: 96 }),

  lst('lst-007', 'prd-gloves-l', ['B-2612-0318'], N, 120, 25.5, 'draft', { minPriceHalalas: sar(24.6), createdBy: 'assistant', lastEventAt: HT(29, 6, '06:00') }),
  lst('lst-008', 'prd-masks', ['B-2611-0907'], N, 100, 4.2, 'paused', {
    pauseReason: 'user', minPriceHalalas: sar(4.2), startedAt: HT(24, 6, '15:00'), pausedAt: HT(27, 6, '10:00'), lastEventAt: HT(27, 6, '10:00'), soldQty: 40, views: 220,
  }),
  lst('lst-009', 'prd-saline-500', ['B-2610-0112'], N, 150, 9.6, 'paused', {
    pauseReason: 'below-safety-stock', startedAt: HT(5, 6, '10:00'), pausedAt: HT(28, 6, '08:00'), lastEventAt: HT(28, 6, '08:00'), soldQty: 60, views: 305,
  }),
  lst('lst-010', 'prd-syringes-5', ['B-2612-0044'], O, 50, 16.5, 'draft', { minPriceHalalas: sar(15.7), lastEventAt: HT(28, 6, '13:00') }),

  lst('lst-011', 'prd-caps', ['B-2606-0205'], N, 120, 21, 'ended', { endReason: 'sold-out', startedAt: HT(6, 5, '10:00'), endedAt: HT(18, 6, '12:00'), lastEventAt: HT(18, 6, '12:00'), soldQty: 120, views: 640 }),
  lst('lst-012', 'prd-latex-s', ['B-2605-0112'], N, 100, 14, 'ended', { endReason: 'expired', startedAt: HT(2, 3, '10:00'), endedAt: HT(15, 6, '09:00'), lastEventAt: HT(15, 6, '09:00'), soldQty: 70, views: 310 }),
  lst('lst-013', 'prd-glucose-strips', ['B-2607-0021'], N, 60, 38, 'ended', { endReason: 'sold-out', startedAt: HT(10, 6, '15:00'), endedAt: HT(10, 6, '20:00'), lastEventAt: HT(10, 6, '20:00'), soldQty: 60, views: 288 }),
  lst('lst-014', 'prd-tourniquet', ['B-2604-0190'], N, 30, 12.5, 'ended', { endReason: 'removed', startedAt: HT(5, 3, '10:00'), endedAt: HT(2, 6, '10:00'), lastEventAt: HT(2, 6, '10:00'), soldQty: 5, views: 74 }),
]
