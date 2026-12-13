// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Smart assistant recommendations. Open cards are built by the engine (src/lib/domain/assistant.js) on the seeded
// stock, so `inputs` and `why` are the engine's own; where the Figma card shows other numbers, `patch` applies them.
// History rows (status ≠ open) are hand-written for the 8 visible rows, the rest is generated.
import { t, HT, DT, TODAY, YESTERDAY, sar } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'

/**
 * Open recommendation spec.
 * engine: { productIds, type, batchId?, branchId?, cardBranchId? } → that engine output (run with listings + selling branches,
 *         PO prices and qty on order as of createdAt).
 * opts.override: { qty?, priceHalalas?, confidence?, reason } → a Figma card that differs from the engine; action / effect / why /
 *         inputs are rebuilt from it and inputs.override keeps the engine's values (decision 6.22, 6.38).
 * opts.card: a hand-written card (engine null): every field as stored.
 */
const open = (id, title, createdAt, engine, opts = {}) => ({ id, title, createdAt, engine, ...opts })

// frame: Assistant › Recommendations 51:8693 / 47:59 · Math 51:18712 / 48:893 · Dashboard 27:14393 (top 3)
export const openRecs = [
  // 1. the math sheet: 610 − 180 − 42 = 388 → 380 (20-box cartons), FEFO B-2611-0290 first, 17.50, +2,090, High.
  //    All 610 boxes are free: lst-001 is the assistant's draft for this card and no swab box is reserved (decision 6.32, 6.33).
  open('rec-065', t('List 380 boxes of alcohol swabs', 'اعرض 380 علبة مسحات كحولية'), DT(TODAY, '06:00'), { productIds: ['prd-swabs'], type: 'list' }),
  // 2. card shows 160 / 2,880 at the last Al Nakheel syringes PO price 18.00 (PO-1448-099, derived as of the card);
  //    engine carton rounding says 170: the card's qty wins (decision 6.22), recorded in inputs.override
  open('rec-066', t('Reorder 160 boxes of 5 ml syringes', 'اطلب 160 علبة سرنجات 5 مل'), DT(YESTERDAY, '18:40'), { productIds: ['prd-syringes-5'], type: 'reorder', branchId: N }, {
    override: { qty: 160, reason: 'figma-card-qty' },
  }),
  // 3. cannula B-2607-0381 expires in 38 days; the newer batch is B-2611-0644 (decision 6.4)
  open('rec-067', t('Sell batch B-2607-0381 first', 'بِع تشغيلة B-2607-0381 أول'), DT(TODAY, '06:00'), { productIds: ['prd-cannula-22g'], type: 'sell-first', batchId: 'B-2607-0381' }),
  // 4. gauze B-2609-0233: 15 days at 6/day → 90 left → drop 20% to 18.40; if sold −108, if not −3,420
  open('rec-068', t('Drop sterile gauze price by 20%', 'خفّض سعر الشاش المعقم 20%'), DT(TODAY, '06:00'), { productIds: ['prd-gauze'], type: 'drop-price', batchId: 'B-2609-0233' }),
  // 5. thermometers at Al Nakheel: 40 @ 45.00, +520, Medium
  open('rec-069', t('List 40 digital thermometers', 'اعرض 40 ميزان حرارة رقمي'), DT(TODAY, '06:00'), { productIds: ['prd-thermometer'], type: 'list', branchId: N }),
  // 6. masks: card numbers, cost at the last PO price 3.90 (decision 6.11)
  open('rec-070', t('Reorder 150 boxes of surgical masks', 'اطلب 150 علبة كمامات جراحية'), DT(TODAY, '06:00'), null, {
    card: {
      type: 'reorder', productId: 'prd-masks', branchId: O,
      action: { qty: 150, priceHalalas: sar(3.9), costHalalas: sar(585) }, effect: { profitHalalas: 0 }, confidence: 'high',
      why: [
        { key: 'coverBelowLead', params: { stock: 64, avgDaily: 5, coverDays: 12.8, leadTimeDays: 14, safetyStockDays: 7 } },
        { key: 'roundedToCarton', params: { qty: 150, cartonSize: 50 } },
        { key: 'lastBuyPrice', params: { priceHalalas: sar(3.9), costHalalas: sar(585) } },
      ],
      inputs: { productId: 'prd-masks', stock: 64, avgDaily30: 5, avgDaily90: 4.6, coverDays: 12.8, leadTimeDays: 14, safetyStockDays: 7, targetCoverDays: 30, cartonSize: 50, onOrder: 0, qty: 150, lastBuyPriceHalalas: sar(3.9) },
    },
  }),
  // 7. bandages B-2609-0310: 22 days at 2.5/day → 20 of 75 left (27%) → the engine's 15% tier: 17.00, +150, −1,125 if not sold
  //    (decision 6.39: bandage pace 2.5/day so the card comes out of the engine); market median 18.50 shown on the card
  open('rec-071', t('Drop adhesive bandage price by 15%', 'خفّض سعر لاصق الجروح 15%'), HT(28, 6, '06:00'), { productIds: ['prd-bandages'], type: 'drop-price', batchId: 'B-2609-0310', branchId: O }, { marketMedian: true }),
  // 8. gauze roll B-2608-0129: 52 days, 1 a day → sell first, Low
  open('rec-072', t('Sell batch B-2608-0129 first', 'بِع تشغيلة B-2608-0129 أول'), HT(27, 6, '06:00'), { productIds: ['prd-gauze-roll'], type: 'sell-first', batchId: 'B-2608-0129' }),

  // Beyond the 8 visible cards (filters: List 6 · Reorder 4 · Near expiry 8)
  open('rec-073', t('Write off batch B-2605-0117', 'أتلف التشغيلة B-2605-0117'), DT(TODAY, '06:00'), { productIds: ['prd-gauze'], type: 'write-off', batchId: 'B-2605-0117' }),
  open('rec-074', t('Write off batch B-2606-0044', 'أتلف التشغيلة B-2606-0044'), HT(26, 6, '06:00'), { productIds: ['prd-alcohol-70'], type: 'write-off', batchId: 'B-2606-0044' }),
  open('rec-075', t('Write off batch B-2604-0251', 'أتلف التشغيلة B-2604-0251'), HT(23, 6, '06:00'), { productIds: ['prd-tongue-depressors'], type: 'write-off', batchId: 'B-2604-0251' }),
  open('rec-076', t('Sell batch B-2609-0251 first', 'بِع تشغيلة B-2609-0251 أول'), HT(28, 6, '06:00'), { productIds: ['prd-gauze'], type: 'sell-first', batchId: 'B-2609-0251' }),
  open('rec-077', t('Reorder 40 boxes of surgical caps', 'اطلب 40 علبة أغطية رأس طبية'), HT(29, 6, '06:00'), { productIds: ['prd-caps'], type: 'reorder' }),
  // decision 6.37: as of the card (26 Jumada II) PO-1448-122's 80 boxes were not on order yet → 230 (was 150 when it counted them)
  open('rec-078', t('Reorder 230 boxes of sterile gauze for Al Olaya', 'اطلب 230 علبة شاش معقم لفرع العليا'), HT(26, 6, '11:30'), { productIds: ['prd-gauze'], type: 'reorder', branchId: O }),
  // Dashboard top 3 / Analysis: gloves M "List 280" (FEFO from B-2611-0412: B-2610-0156 is inside the near-expiry window) at our gloves listing price 27.50 (+952, Medium).
  // The engine (all branches, free stock) lists more at the market median 23.10, under cost: the card wins (decision 6.38).
  open('rec-079', t('List 280 boxes of nitrile gloves M', 'اعرض 280 علبة قفازات نيتريل M'), HT(29, 6, '06:00'), { productIds: ['prd-gloves-m'], type: 'list', cardBranchId: N }, {
    override: { qty: 280, priceHalalas: sar(27.5), confidence: 'medium', reason: 'figma-card-listing-price' },
  }),
]

/** Three more list cards come from the engine on generated stock (build/recommendations.mjs): rec-080 … rec-082. */
export const engineListCount = 3

const done = (title, branchId, batchId, productId, type, by, status, at, outcome, f = {}) => ({ title, branchId, batchId, productId, type, decidedBy: by, status, decidedAt: at, outcome, ...f })

// frame: Assistant › History 51:14433 / 49:4310 (8 visible of 64 in 30 days)
export const historyVisible = [
  done(t('List 200 boxes of nitrile gloves M', 'اعرض 200 علبة قفازات نيتريل M'), O, 'B-2612-0077', 'prd-gloves-m', 'list', 'u-reem', 'accepted', HT(29, 6, '11:20'), { profitHalalas: sar(1100) }),
  done(t('Reorder 300 boxes of sterile gauze', 'اطلب 300 علبة شاش معقم'), N, null, 'prd-gauze', 'reorder', 'u-fahad-d', 'edited', HT(28, 6, '09:05'), { rfqId: 'RFQ-1448-052', editedQty: 250 }),
  done(t('Drop medical alcohol 70% by 10%', 'نزّل الكحول الطبي 70% بنسبة 10%'), O, 'B-2606-0044', 'prd-alcohol-70', 'drop-price', 'u-reem', 'dismissed', HT(27, 6, '14:40'), null,
    { dismissReason: t('I have another plan for this stock', 'عندي خطة ثانية لهالمخزون') }),
  done(t('Sell batch B-2605-0117 first', 'بِع تشغيلة B-2605-0117 أول'), N, 'B-2605-0117', 'prd-gauze', 'sell-first', null, 'expired', HT(25, 6, '06:00'), { profitHalalas: -sar(760) }),
  done(t('List 120 thermometers', 'اعرض 120 ميزان حرارة'), N, 'B-2611-0533', 'prd-thermometer', 'list', 'u-reem', 'accepted', HT(22, 6, '10:15'), { profitHalalas: sar(780) }),
  done(t('Reorder 500 boxes of nitrile gloves M', 'اطلب 500 علبة قفازات نيتريل M'), O, null, 'prd-gloves-m', 'reorder', 'u-fahad-d', 'accepted', HT(20, 6, '08:30'), { rfqId: 'RFQ-1448-047' }),
  done(t('List 60 bags of saline', 'اعرض 60 عبوة محلول ملحي'), O, 'B-2610-0402', 'prd-saline-500', 'list', 'u-reem', 'edited', HT(18, 6, '13:50'), { profitHalalas: sar(210), editedQty: 40 }),
  done(t('Drop medical tape price by 10%', 'خفّض سعر اللاصق الطبي 10%'), N, 'B-2610-0377', 'prd-tape', 'drop-price', 'u-reem', 'dismissed', HT(15, 6, '12:05'), null),
]
