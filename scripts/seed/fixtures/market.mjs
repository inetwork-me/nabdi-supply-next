// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Other providers' offers on the Nabdi market, market-wide stats for the assistant, and my cart.
// "Bought before" and "last price" are derived from our POs, never stored (DATA_MODEL §3.7).
import { H, HM, sar } from '../lib.mjs'

/** Offer: provider, product, price (SAR), available, delivery days, batch no and expiry, min qty. */
const o = (id, providerId, productId, price, available, deliveryDays, batchNo = null, expiry = null, f = {}) => ({
  id, providerId, productId, batchNo, expiry, priceHalalas: sar(price), wasPriceHalalas: null, isDeal: false,
  minQty: f.minQty ?? 10, available, deliveryDays, ...f,
})
/** Near-expiry deal (gold): deal price, was price. */
const deal = (id, providerId, productId, price, was, available, expiry, f = {}) => o(id, providerId, productId, price, available, f.deliveryDays ?? 2, f.batchNo ?? null, expiry, { ...f, isDeal: true, wasPriceHalalas: sar(was) })

// frame: Market › All 95:7247 / 84:929 · Deals 95:9031 / 86:927 · Product 95:14460 · Cart 95:16257
export const marketOffers = [
  // Nitrile gloves M: 5 providers, 3,200 boxes (§3.5: Gulf's batch is B-2611-0458)
  o('off-gl-m-gulf', 'prv-gulf', 'prd-gloves-m', 22.4, 1200, 2, 'B-2611-0458', HM(11, 1449), { minQty: 50 }),
  o('off-gl-m-yasmeen', 'prv-al-yasmeen', 'prd-gloves-m', 23.2, 800, 2, 'B-2701-0033', HM(1, 1450)),
  o('off-gl-m-waha', 'prv-al-waha', 'prd-gloves-m', 23, 600, 1, 'B-2609-0715', HM(9, 1449)),
  o('off-gl-m-shifa', 'prv-al-shifa', 'prd-gloves-m', 23.6, 350, 3, 'B-2608-1120', HM(8, 1449)),
  o('off-gl-m-nukhba', 'prv-al-nukhba', 'prd-gloves-m', 23.9, 250, 5, 'B-2605-0418', HM(5, 1449)),
  // Sterile gauze: 4 providers, 1,850 boxes (Al Waha's 34.00 is the cart line)
  o('off-gz-gulf', 'prv-gulf', 'prd-gauze', 17.8, 800, 2, 'B-2612-0571', HM(2, 1449)),
  o('off-gz-waha', 'prv-al-waha', 'prd-gauze', 34, 300, 1, 'B-2610-0733', HM(9, 1449)),
  deal('off-gz-shifa-deal', 'prv-al-shifa', 'prd-gauze', 13.8, 18.4, 320, HM(10, 1448), { deliveryDays: 4, batchNo: 'B-2604-0901' }),
  o('off-gz-nukhba', 'prv-al-nukhba', 'prd-gauze', 18.9, 430, 5, 'B-2609-0812', HM(1, 1449)),
  // Syringes 5 ml: 6 providers, 2,400 boxes
  o('off-syr-shifa', 'prv-al-shifa', 'prd-syringes-5', 16.8, 500, 3, 'B-2610-0950', HM(4, 1450)),
  o('off-syr-gulf', 'prv-gulf', 'prd-syringes-5', 17.2, 600, 2, 'B-2611-0960', HM(6, 1450)),
  o('off-syr-nukhba', 'prv-al-nukhba', 'prd-syringes-5', 17.6, 400, 5, 'B-2609-0977', HM(2, 1450)),
  o('off-syr-nova', 'prv-nova', 'prd-syringes-5', 17.4, 300, 3, 'B-2610-0981', HM(5, 1450)),
  o('off-syr-waha', 'prv-al-waha', 'prd-syringes-5', 17.9, 300, 1, 'B-2611-0990', HM(7, 1450)),
  o('off-syr-manar', 'prv-al-manar', 'prd-syringes-5', 18.1, 300, 3, 'B-2612-0995', HM(8, 1450)),
  // Saline 500 ml: 3 providers, 5,600 bags
  o('off-sal-shifa', 'prv-al-shifa', 'prd-saline-500', 9.2, 1400, 4, 'B-2611-1010', HM(3, 1449)),
  deal('off-sal-gulf-deal', 'prv-gulf', 'prd-saline-500', 6.7, 9.6, 1200, HM(9, 1448), { batchNo: 'B-2603-1022' }),
  o('off-sal-manar', 'prv-al-manar', 'prd-saline-500', 9.5, 3000, 3, 'B-2612-1030', HM(5, 1449)),
  // Masks 3-ply: 7 providers, 9,000 boxes (Gulf's 18.50 is the cart line)
  o('off-msk-waha', 'prv-al-waha', 'prd-masks', 3.9, 2000, 1, 'B-2611-0907', HM(5, 1449), { minQty: 20 }),
  o('off-msk-gulf', 'prv-gulf', 'prd-masks', 18.5, 1000, 2, 'B-2610-1101', HM(2, 1450)),
  o('off-msk-nukhba', 'prv-al-nukhba', 'prd-masks', 4.1, 1500, 5, 'B-2610-1105', HM(1, 1450)),
  o('off-msk-shifa', 'prv-al-shifa', 'prd-masks', 4.3, 1200, 3, 'B-2611-1110', HM(3, 1450)),
  o('off-msk-rawabi', 'prv-al-rawabi', 'prd-masks', 4, 1500, 2, 'B-2611-1115', HM(4, 1450)),
  o('off-msk-reef', 'prv-al-reef', 'prd-masks', 4.25, 800, 4, 'B-2612-1120', HM(6, 1450)),
  o('off-msk-safwa', 'prv-al-safwa', 'prd-masks', 4.4, 1000, 4, 'B-2612-1125', HM(7, 1450)),
  // BP monitor: 2 providers, 60 units
  o('off-bp-gulf', 'prv-gulf', 'prd-bp-monitor', 145, 40, 4, null, null, { minQty: 1 }),
  o('off-bp-nova', 'prv-nova', 'prd-bp-monitor', 152, 20, 4, null, null, { minQty: 1 }),
  // Glucose strips: 4 providers, 900 boxes
  deal('off-gls-yasmeen-deal', 'prv-al-yasmeen', 'prd-glucose-strips', 34, 40, 180, HM(12, 1448), { batchNo: 'B-2604-1140' }),
  o('off-gls-gulf', 'prv-gulf', 'prd-glucose-strips', 38.5, 300, 2, 'B-2610-1145', HM(10, 1449)),
  o('off-gls-nova', 'prv-nova', 'prd-glucose-strips', 39.2, 220, 3, 'B-2611-1150', HM(11, 1449)),
  o('off-gls-manar', 'prv-al-manar', 'prd-glucose-strips', 39.9, 200, 3, 'B-2611-1155', HM(12, 1449)),
  // Digital thermometer: 3 providers, 420 units
  o('off-thm-nova', 'prv-nova', 'prd-thermometer', 18, 200, 3, null, null, { minQty: 5 }),
  o('off-thm-gulf', 'prv-gulf', 'prd-thermometer', 19.5, 120, 2, null, null, { minQty: 5 }),
  o('off-thm-rawabi', 'prv-al-rawabi', 'prd-thermometer', 21, 100, 2, null, null, { minQty: 5 }),
  // Other deals visible on Deals 95:9031
  deal('off-swb-waha-deal', 'prv-al-waha', 'prd-swabs', 9.6, 12, 400, HM(11, 1448), { deliveryDays: 1, batchNo: 'B-2605-1160' }),
  deal('off-syr3-nukhba-deal', 'prv-al-nukhba', 'prd-syringes-3', 10, 15.4, 250, HM(9, 1448), { deliveryDays: 5, batchNo: 'B-2603-1165' }),
  deal('off-tap-waha-deal', 'prv-al-waha', 'prd-tape', 11.6, 14.5, 300, HM(11, 1448), { deliveryDays: 1, batchNo: 'B-2605-1170' }),
  // Gloves L for RFQ-031 context and the swabs RFQ comparison
  o('off-gl-l-waha', 'prv-al-waha', 'prd-gloves-l', 23.2, 500, 1, 'B-2612-1175', HM(9, 1449)),
  o('off-swb-gulf', 'prv-gulf', 'prd-swabs', 11.4, 900, 2, 'B-2611-1180', HM(11, 1449)),
]

/** Market-wide figures the assistant reads (sold in 30 days across Nabdi, available now, median price). Not derivable from our records. */
export const marketStats = [
  { productId: 'prd-swabs', sold30d: 900, available: 300, medianHalalas: sar(18.2) }, // math sheet 51:18712
  { productId: 'prd-gloves-m', sold30d: 12400, available: 3200, medianHalalas: sar(23.1) }, // Market product 95:14460
  { productId: 'prd-gauze', sold30d: 2100, available: 1850, medianHalalas: sar(23) }, // Gauze listing 106:15171
  { productId: 'prd-bandages', sold30d: 640, available: 520, medianHalalas: sar(18.5) },
  { productId: 'prd-thermometer', sold30d: 120, available: 80, medianHalalas: sar(47) }, // card 5: market asked 40
  { productId: 'prd-gloves-l', sold30d: 2600, available: 1900, medianHalalas: sar(24.25) },
]

/** frame: Cart 95:16257 · Checkout 95:17162 */
export const cart = {
  lines: [
    { offerId: 'off-gl-m-gulf', qty: 200 },
    { offerId: 'off-msk-gulf', qty: 100 },
    { offerId: 'off-gz-waha', qty: 50 },
  ],
  deliveryBranchId: 'br-nakheel',
  deliverBy: H(5, 7),
  paymentMethod: 'terms-30',
  note: { ar: 'الاستلام من باب المستودع الخلفي، من 8 الصبح لين 2 الظهر', en: 'Receiving at the back warehouse door, 8 AM to 2 PM' },
}
