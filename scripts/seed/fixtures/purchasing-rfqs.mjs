// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// RFQs (mine and incoming) and their offers. Values are SAR before VAT; "est. value" is derived from lines × target price.
// Reused ids follow DATA_MODEL §3.9: Compare's version keeps the id, the My RFQs row keeps its content under a new number (§6).
import { t, H, HT, sar, TODAY, DT, addDays } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'
/** RFQ line: target price in SAR (the last price we paid, or the buyer's target), min shelf life in months. */
const ln = (productId, qty, target, minShelfLifeMonths = null) => ({ productId, qty, targetPriceHalalas: sar(target), minShelfLifeMonths })

const mine = (id, title, lines, status, f) => ({
  id, direction: 'mine', title, lines, status, branchId: N, paymentTerms: 'net-30', pricesBeforeVat: true,
  scope: 'market', invitedProviderIds: [], awardedOfferId: null, poId: null, note: null, ...f,
})

// frame: My RFQs 65:7004 / 53:59 · RFQ detail 65:11890 / 56:1388 · Compare 69:4883 / 69:6443 / 69:9400
export const myRfqs = [
  mine('RFQ-1448-058', t('Rajab consumables', 'مستهلكات شهر رجب'), [
    ln('prd-gloves-m', 200, 24, 6), ln('prd-gauze', 150, 19, 6), ln('prd-syringes-5', 100, 18, 12),
    ln('prd-swabs', 200, 12, 6), ln('prd-tape', 100, 14.5), ln('prd-saline-500', 240, 9.8, 9),
  ], 'offers-in', {
    sentAt: HT(28, 6, '10:00'), closesAt: H(3, 7), deliverBy: H(10, 7), viewedBy: 14,
    note: t('We prefer two deliveries if the quantity is large.', 'نفضّل التوصيل على دفعتين إذا كانت الكمية كبيرة.'),
  }),
  // Compare's RFQ-057 (69:4883): IV fluids · 2 products, 2 offers, best 2,720, saving 160
  mine('RFQ-1448-057', t('IV fluids', 'محاليل وريدية'), [ln('prd-ringer-500', 200, 9.5, 9), ln('prd-saline-500', 100, 9.8, 9)], 'offers-in', {
    sentAt: HT(29, 6, '09:15'), closesAt: H(4, 7), deliverBy: H(10, 7), viewedBy: 9,
  }),
  // My RFQs' RFQ-057 row (syringes 5 ml from the assistant) under a new number
  mine('RFQ-1448-062', t('Syringes 5 ml', 'سرنجات 5 مل'), [ln('prd-syringes-5', 160, 18, 12)], 'offers-in', {
    source: 'assistant', sentAt: HT(29, 6, '19:05'), closesAt: H(4, 7), deliverBy: H(10, 7), viewedBy: 11,
  }),
  mine('RFQ-1448-056', t('Surgical masks', 'كمامات جراحية'), [ln('prd-masks', 150, 13, 6)], 'sent', {
    scope: 'selected', invitedProviderIds: ['prv-al-waha', 'prv-gulf', 'prv-al-manar'], sentAt: HT(1, 7, '08:30'), closesAt: H(5, 7), deliverBy: H(12, 7), viewedBy: 3,
  }),
  mine('RFQ-1448-055', t('BP monitors', 'أجهزة ضغط'), [ln('prd-bp-monitor', 40, 145), ln('prd-thermometer', 20, 30)], 'draft', {
    sentAt: null, closesAt: null, deliverBy: H(15, 7), editedAt: HT(29, 6, '17:20'), viewedBy: 0,
  }),
  // Compare's RFQ-052 (69:6443): Clinic supplies · 5 products → Gulf, PO-1448-121, saved 380
  mine('RFQ-1448-052', t('Clinic supplies', 'مستلزمات العيادات'), [
    ln('prd-gauze', 250, 19, 6), ln('prd-iv-set', 100, 55.8, 12), ln('prd-dressing-pads', 200, 27, 12), ln('prd-cotton-roll', 150, 15), ln('prd-sharps-5l', 160, 11.25),
  ], 'awarded', { sentAt: HT(22, 6, '11:00'), closesAt: H(27, 6), deliverBy: H(2, 7), awardedAt: HT(28, 6, '10:30'), awardedOfferId: 'OFR-1448-0521', poId: 'PO-1448-121', viewedBy: 12 }),
  // My RFQs' RFQ-052 row (sterile gauze, won Gulf, PO-1448-121) under a new number
  mine('RFQ-1448-051', t('Sterile gauze', 'شاش معقم'), [ln('prd-gauze', 220, 19, 6)], 'awarded', {
    sentAt: HT(21, 6, '09:40'), closesAt: H(28, 6), deliverBy: H(2, 7), awardedAt: HT(28, 6, '10:20'), awardedOfferId: 'OFR-1448-0511', poId: 'PO-1448-121', viewedBy: 10,
  }),
  // Compare's RFQ-050 (69:4883): Sterilisation supplies · 4 products, 3 offers, best 9,860, deadline passed, saving 540
  mine('RFQ-1448-050', t('Sterilisation supplies', 'مستلزمات التعقيم'), [
    ln('prd-steri-bags', 150, 23), ln('prd-chlorhexidine', 100, 26), ln('prd-povidone', 100, 22), ln('prd-sanitizer', 200, 10.75),
  ], 'offers-in', { sentAt: HT(20, 6, '10:00'), closesAt: H(27, 6), deliverBy: H(5, 7), viewedBy: 8 }),
  // My RFQs' RFQ-050 row (IV fluids · 3 products, selected providers) under a new number
  mine('RFQ-1448-063', t('IV fluids', 'محاليل وريدية'), [ln('prd-saline-500', 400, 9.8, 9), ln('prd-ringer-500', 400, 9.5, 9), ln('prd-iv-set', 50, 53.6, 12)], 'offers-in', {
    scope: 'selected', invitedProviderIds: ['prv-gulf', 'prv-al-waha', 'prv-al-manar'], sentAt: HT(20, 6, '12:30'), closesAt: H(27, 6), deliverBy: H(5, 7), viewedBy: 3,
  }),
  // Compare awaiting (69:4883): Blood pressure & diabetes meds · 3 products, 4 offers, best 21,300, saving 1,850. PO-1448-124 waits for its second approval.
  mine('RFQ-1448-048', t('Blood pressure & diabetes meds', 'مستلزمات الضغط والسكري'), [ln('prd-bp-monitor', 100, 150), ln('prd-glucose-strips', 150, 40, 12), ln('prd-lancets', 125, 17.2, 12)], 'offers-in', {
    sentAt: HT(19, 6, '09:00'), closesAt: H(26, 6), deliverBy: H(6, 7), viewedBy: 13,
  }),
  // Compare's RFQ-047 (69:6443): Gloves & masks · 3 → Al Waha, PO-1448-114, saved 1,120
  mine('RFQ-1448-047', t('Gloves & masks', 'قفازات وكمامات'), [ln('prd-latex-m', 300, 14.8, 12), ln('prd-n95', 200, 37.4, 12), ln('prd-surgical-gloves-75', 150, 57, 12)], 'awarded', {
    branchId: 'br-malaz', sentAt: HT(14, 6, '10:00'), closesAt: H(19, 6), deliverBy: H(23, 6), awardedAt: HT(20, 6, '09:10'), awardedOfferId: 'OFR-1448-0471', poId: 'PO-1448-114', viewedBy: 15,
  }),
  // My RFQs' RFQ-047 row (nitrile gloves M, 6 offers, won Al Waha, order received) under a new number
  mine('RFQ-1448-046', t('Nitrile gloves M', 'قفازات نيتريل M'), [ln('prd-gloves-m', 500, 22.5, 6)], 'closed', {
    branchId: O, source: 'assistant', sentAt: HT(13, 6, '08:40'), closesAt: H(20, 6), deliverBy: H(25, 6), awardedAt: HT(20, 6, '08:30'), awardedOfferId: 'OFR-1448-0461', poId: 'PO-1448-114', viewedBy: 18,
  }),
  // Compare's RFQ-044 (69:6443): IV fluids · 2 → Gulf, saved 610; award is PO-1448-107 (decision 6.8)
  mine('RFQ-1448-044', t('IV fluids', 'محاليل وريدية'), [ln('prd-saline-500', 200, 9.8, 9), ln('prd-ringer-500', 150, 13.4, 9)], 'awarded', {
    branchId: 'br-malaz', sentAt: HT(9, 6, '10:00'), closesAt: H(13, 6), deliverBy: H(17, 6), awardedAt: HT(14, 6, '11:00'), awardedOfferId: 'OFR-1448-0441', poId: 'PO-1448-107', viewedBy: 9,
  }),
  // My RFQs' RFQ-044 row (tape & dressings, 1 offer, not awarded) under a new number
  mine('RFQ-1448-043', t('Tape & dressings', 'لاصق وضمادات'), [ln('prd-tape', 100, 14.5), ln('prd-dressing-pads', 30, 27), ln('prd-elastic-bandage', 20, 30), ln('prd-cotton-roll', 22, 20)], 'closed', {
    sentAt: HT(8, 6, '10:00'), closesAt: H(15, 6), deliverBy: H(20, 6), viewedBy: 6,
  }),
  // Compare's RFQ-039 (69:6443): Gauze & dressings · 4 → Al Shifa, PO-1448-102, saved 2,040
  mine('RFQ-1448-039', t('Gauze & dressings', 'شاش وضمادات'), [ln('prd-gauze-roll', 150, 18, 6), ln('prd-gauze', 200, 21, 6), ln('prd-bandages', 120, 20), ln('prd-tape', 100, 18.5)], 'awarded', {
    sentAt: HT(1, 6, '10:00'), closesAt: H(5, 6), deliverBy: H(8, 6), awardedAt: HT(6, 6, '09:30'), awardedOfferId: 'OFR-1448-0391', poId: 'PO-1448-102', viewedBy: 11,
  }),
  // Dashboard 27:14393: "4 new offers on RFQ-1448-031, best 2,280" (§3.9: an existing RFQ with new offers)
  mine('RFQ-1448-031', t('Nitrile gloves L', 'قفازات نيتريل L'), [ln('prd-gloves-l', 100, 23.5, 6)], 'offers-in', {
    sentAt: HT(27, 6, '13:00'), closesAt: H(2, 7), deliverBy: H(6, 7), viewedBy: 16,
  }),
]

// Older closed RFQs so My RFQs counts 24 (generated filler, no offers kept).
const oldTitles = [
  ['Gauze and swabs', 'شاش ومسحات', [['prd-gauze', 120, 19], ['prd-swabs', 100, 12]]],
  ['Hand sanitizer', 'معقم يدين', [['prd-sanitizer', 240, 12]]],
  ['Syringes 3 ml', 'سرنجات 3 مل', [['prd-syringes-3', 150, 15.4]]],
  ['Urine bags', 'أكياس بول', [['prd-urine-bag', 200, 9.8]]],
  ['Face shields and gowns', 'واقيات وجه وأرواب', [['prd-face-shield', 60, 35], ['prd-isolation-gown', 50, 45]]],
  ['Oxygen masks', 'أقنعة أكسجين', [['prd-oxygen-mask', 40, 42]]],
  ['ECG electrodes', 'أقطاب تخطيط القلب', [['prd-ecg-electrodes', 300, 5.4]]],
  ['Thermometers', 'موازين حرارة', [['prd-thermometer', 60, 30]]],
]
export const oldRfqs = oldTitles.map(([en, ar, lines], i) => {
  const sent = addDays(H(3, 4), i * 7)
  return mine(`RFQ-1448-0${21 + i}`, t(en, ar), lines.map(([p, q, pr]) => ln(p, q, pr)), 'closed', {
    sentAt: `${sent}T10:00:00+03:00`, closesAt: addDays(sent, 4), deliverBy: addDays(sent, 8), viewedBy: 5 + i,
  })
})

const inc = (id, buyerProviderId, lines, myStatus, f) => ({
  id, direction: 'incoming', title: null, buyerProviderId, lines, status: f.closesAt < TODAY ? 'closed' : 'open', myStatus,
  branchId: null, paymentTerms: 'net-30', pricesBeforeVat: true, scope: 'market', invitedProviderIds: [], awardedOfferId: null, poId: null, ...f,
})

// frame: Incoming RFQs 65:17530 / 60:2254 · Dashboard 27:22577 (decision 6.6: Dashboard's three are 033–035, offers submitted)
export const incomingRfqs = [
  inc('RFQ-1448-061', 'prv-al-wurud', [ln('prd-gloves-m', 200, 21, 6), ln('prd-gauze', 150, 16, 6), ln('prd-syringes-5', 100, 16, 12)], 'awaiting', { sentAt: HT(29, 6, '11:00'), closesAt: H(4, 7), deliverBy: H(8, 7) }),
  inc('RFQ-1448-060', 'prv-al-nada-clinics', [ln('prd-gauze', 100, 18, 6), ln('prd-masks', 200, 4.2, 6), ln('prd-tape', 100, 18), ln('prd-swabs', 100, 12, 24)], 'awaiting', { sentAt: HT(29, 6, '09:30'), closesAt: H(3, 7), deliverBy: H(7, 7) }),
  inc('RFQ-1448-059', 'prv-al-faisaliah', [ln('prd-gloves-m', 100, 25, 6), ln('prd-saline-500', 100, 14, 9)], 'awaiting', { sentAt: HT(28, 6, '14:10'), closesAt: H(2, 7), deliverBy: H(5, 7) }),
  inc('RFQ-1448-054', 'prv-al-amal-hospital', [ln('prd-gloves-m', 200, 25, 6), ln('prd-gauze', 150, 20, 6), ln('prd-syringes-5', 50, 18, 12), ln('prd-masks', 500, 4.4, 6), ln('prd-thermometer', 40, 50)], 'submitted', {
    sentAt: HT(26, 6, '10:00'), closesAt: H(5, 7), deliverBy: H(10, 7), offersCount: 6, myRank: 2, myOfferId: 'OFR-1448-0540',
  }),
  inc('RFQ-1448-053', 'prv-dar-al-afiya', [ln('prd-tape', 100, 20), ln('prd-bandages', 80, 20), ln('prd-gauze-roll', 40, 25)], 'submitted', {
    sentAt: HT(25, 6, '12:00'), closesAt: H(6, 7), deliverBy: H(10, 7), offersCount: 3, myRank: 1, myOfferId: 'OFR-1448-0530',
  }),
  inc('RFQ-1448-049', 'prv-al-nukhba-complex', [ln('prd-n95', 100, 45), ln('prd-isolation-gown', 40, 55), ln('prd-face-shield', 20, 40), ln('prd-shoe-covers', 40, 20)], 'submitted', {
    sentAt: HT(22, 6, '09:00'), closesAt: H(7, 7), deliverBy: H(12, 7), offersCount: 4, myRank: 3, myOfferId: 'OFR-1448-0490',
  }),
  // closed, no offer sent (myStatus has no "none" value: lost, with myOfferId null)
  inc('RFQ-1448-045', 'prv-al-salama', [ln('prd-syringes-3', 50, 21), ln('prd-lancets', 50, 22)], 'lost', { sentAt: HT(20, 6, '10:00'), closesAt: H(27, 6), deliverBy: H(1, 7), offersCount: 4, myOfferId: null }),
  // awarded to us: the buyer's award became SO-1448-063
  inc('RFQ-1448-041', 'prv-first-care', [
    ln('prd-gloves-m', 100, 27), ln('prd-gauze', 50, 22), ln('prd-swabs', 60, 17.5), ln('prd-tape', 60, 21), ln('prd-thermometer', 30, 45), ln('prd-n95', 50, 46),
  ], 'won', { sentAt: HT(16, 6, '10:00'), closesAt: H(24, 6), deliverBy: H(3, 7), offersCount: 5, myRank: 1, myOfferId: 'OFR-1448-0410', soId: 'SO-1448-063' }),
  inc('RFQ-1448-035', 'prv-al-amal-dispensary', [ln('prd-gauze', 60, 21, 6)], 'submitted', { sentAt: HT(28, 6, '16:00'), closesAt: H(3, 7), deliverBy: H(6, 7), offersCount: 2, myRank: 1, myOfferId: 'OFR-1448-0350' }),
  inc('RFQ-1448-034', 'prv-al-shifa', [ln('prd-masks', 40, 4.5, 6)], 'submitted', { sentAt: HT(29, 6, '10:30'), closesAt: H(2, 7), deliverBy: H(4, 7), offersCount: 3, myRank: 2, myOfferId: 'OFR-1448-0340' }),
  inc('RFQ-1448-033', 'prv-riyadh-smile', [ln('prd-gloves-m', 200, 26, 6), ln('prd-gauze', 20, 22, 6), ln('prd-swabs', 20, 17, 6)], 'submitted', {
    sentAt: HT(29, 6, '08:00'), closesAt: TODAY, closesAtTime: DT(TODAY, '16:40'), deliverBy: H(4, 7), offersCount: 4, myRank: 1, myOfferId: 'OFR-1448-0330',
  }),
]

/** Offer: prices align with the RFQ lines (null = not offered). */
const off = (id, rfq, providerId, prices, f = {}) => ({
  id, rfqId: rfq.id, providerId,
  lines: rfq.lines.map((l, i) => (prices[i] == null ? null : { productId: l.productId, qty: l.qty, priceHalalas: sar(prices[i]), ...(f.batches?.[i] ? { batchNo: f.batches[i][0], expiry: f.batches[i][1] } : {}) })).filter(Boolean),
  deliveryDays: f.deliveryDays ?? 3, deliveryAt: f.deliveryAt ?? null, paymentTerms: f.paymentTerms ?? 'net-30', expiry: f.expiry ?? null,
  validUntil: f.validUntil ?? null, note: f.note ?? null, status: f.status ?? 'received', receivedAt: f.receivedAt,
})
const R = Object.fromEntries([...myRfqs, ...incomingRfqs].map((r) => [r.id, r]))

// frame: Compare RFQ-058 69:9400 (full offers) · Award 69:11166
export const rfqOffers = [
  off('OFR-1448-0581', R['RFQ-1448-058'], 'prv-gulf', [22.4, 17.8, 17.2, 11.4, 14.9, 9.25], { deliveryDays: 2, deliveryAt: H(3, 7), expiry: H(15, 11, 1449), receivedAt: HT(29, 6, '10:05') }),
  off('OFR-1448-0582', R['RFQ-1448-058'], 'prv-al-waha', [23, 18.2, 17, 12.1, 13.9, 9.5], { deliveryDays: 3, deliveryAt: H(4, 7), expiry: H(15, 8, 1449), receivedAt: HT(29, 6, '12:40') }),
  off('OFR-1448-0583', R['RFQ-1448-058'], 'prv-al-nukhba', [23.9, 19, 17.8, 12, 14.5, 9.25], { deliveryDays: 5, deliveryAt: H(6, 7), paymentTerms: 'cod', expiry: H(15, 2, 1449), receivedAt: HT(29, 6, '09:15') }),
  // partial offers: Al Shifa 5/6 (no tape) = 12,380 + VAT = 14,237; Al Yasmeen 4/6 (no swabs, no tape) = 9,940 + VAT = 11,431
  off('OFR-1448-0584', R['RFQ-1448-058'], 'prv-al-shifa', [21.6, 17.2, 16.4, 8.16, null, 9.2], { deliveryDays: 4, deliveryAt: H(5, 7), expiry: H(15, 5, 1449), receivedAt: HT(29, 6, '16:20') }),
  off('OFR-1448-0585', R['RFQ-1448-058'], 'prv-al-yasmeen', [21.7, 16.4, 15.8, null, null, 6.5], { deliveryDays: 2, deliveryAt: H(3, 7), expiry: H(15, 9, 1449), receivedAt: HT(1, 7, '08:10') }),

  // RFQ-057 IV fluids: 2 offers, best 2,720
  off('OFR-1448-0571', R['RFQ-1448-057'], 'prv-gulf', [9, 9.2], { deliveryDays: 2, receivedAt: HT(29, 6, '11:00') }),
  off('OFR-1448-0572', R['RFQ-1448-057'], 'prv-al-manar', [9.3, 9.6], { deliveryDays: 3, receivedAt: HT(1, 7, '09:20') }),
  // RFQ-062 syringes: 2 offers, best 2,720
  off('OFR-1448-0621', R['RFQ-1448-062'], 'prv-al-shifa', [17], { deliveryDays: 4, receivedAt: HT(29, 6, '13:30') }),
  off('OFR-1448-0622', R['RFQ-1448-062'], 'prv-al-nukhba', [17.6], { deliveryDays: 5, receivedAt: HT(1, 7, '07:50') }),
  // RFQ-050 sterilisation: 3 offers, best 9,860
  off('OFR-1448-0501', R['RFQ-1448-050'], 'prv-nova', [21.5, 25.05, 21.2, 10.05], { deliveryDays: 3, receivedAt: HT(23, 6, '10:00') }),
  off('OFR-1448-0502', R['RFQ-1448-050'], 'prv-gulf', [22.4, 25.6, 21.4, 10.4], { deliveryDays: 2, receivedAt: HT(24, 6, '12:00') }),
  off('OFR-1448-0503', R['RFQ-1448-050'], 'prv-al-safwa', [22.9, 26, 22, 10.8], { deliveryDays: 4, receivedAt: HT(25, 6, '09:00') }),
  // RFQ-063 IV fluids (selected): 3 offers, best 9,860
  off('OFR-1448-0631', R['RFQ-1448-063'], 'prv-gulf', [9.25, 9, 51.2], { deliveryDays: 2, receivedAt: HT(22, 6, '10:30') }),
  off('OFR-1448-0632', R['RFQ-1448-063'], 'prv-al-waha', [9.5, 9.3, 53], { deliveryDays: 3, receivedAt: HT(23, 6, '11:00') }),
  off('OFR-1448-0633', R['RFQ-1448-063'], 'prv-al-manar', [9.6, 9.4, 53.6], { deliveryDays: 3, receivedAt: HT(24, 6, '09:40') }),
  // RFQ-048: 4 offers, best 21,300
  off('OFR-1448-0481', R['RFQ-1448-048'], 'prv-nova', [138, 39, 13.2], { deliveryDays: 3, receivedAt: HT(21, 6, '10:00') }),
  off('OFR-1448-0482', R['RFQ-1448-048'], 'prv-gulf', [145, 38.5, 21.8], { deliveryDays: 2, receivedAt: HT(21, 6, '15:00') }),
  off('OFR-1448-0483', R['RFQ-1448-048'], 'prv-al-yasmeen', [148, 38, 20], { deliveryDays: 2, receivedAt: HT(22, 6, '09:30') }),
  off('OFR-1448-0484', R['RFQ-1448-048'], 'prv-al-manar', [149, 39.5, 21], { deliveryDays: 3, receivedAt: HT(23, 6, '11:20') }),
  // RFQ-031 gloves L: 4 new offers, best 2,280 (notification 6 = Al Manar's offer)
  off('OFR-1448-0311', R['RFQ-1448-031'], 'prv-al-manar', [22.8], { deliveryDays: 3, receivedAt: HT(29, 6, '14:15') }),
  off('OFR-1448-0312', R['RFQ-1448-031'], 'prv-al-waha', [23.2], { deliveryDays: 1, receivedAt: HT(29, 6, '10:00') }),
  off('OFR-1448-0313', R['RFQ-1448-031'], 'prv-gulf', [23.4], { deliveryDays: 2, receivedAt: HT(1, 7, '08:05') }),
  off('OFR-1448-0314', R['RFQ-1448-031'], 'prv-al-rawabi', [24.1], { deliveryDays: 2, receivedAt: HT(1, 7, '09:30') }),

  // Awarded RFQs (one winner each, others not chosen)
  off('OFR-1448-0521', R['RFQ-1448-052'], 'prv-gulf', [17.8, 55, 27, 15, 11.25], { status: 'awarded', deliveryDays: 2, receivedAt: HT(24, 6, '10:00') }),
  off('OFR-1448-0522', R['RFQ-1448-052'], 'prv-al-waha', [18.2, 56, 27.4, 15.2, 11.5], { status: 'declined', receivedAt: HT(24, 6, '13:00') }),
  off('OFR-1448-0523', R['RFQ-1448-052'], 'prv-nova', [18.6, 55.4, 27.9, 15.6, 11.4], { status: 'declined', receivedAt: HT(25, 6, '09:00') }),
  off('OFR-1448-0524', R['RFQ-1448-052'], 'prv-al-reef', [18.9, 57, 28, 15.8, 11.9], { status: 'declined', receivedAt: HT(25, 6, '15:00') }),
  off('OFR-1448-0511', R['RFQ-1448-051'], 'prv-gulf', [18.2], { status: 'awarded', deliveryDays: 2, receivedAt: HT(23, 6, '10:00') }),
  off('OFR-1448-0512', R['RFQ-1448-051'], 'prv-al-waha', [18.6], { status: 'declined', receivedAt: HT(23, 6, '12:00') }),
  off('OFR-1448-0513', R['RFQ-1448-051'], 'prv-al-nukhba', [19], { status: 'declined', receivedAt: HT(24, 6, '09:00') }),
  off('OFR-1448-0514', R['RFQ-1448-051'], 'prv-al-shifa', [18.9], { status: 'declined', receivedAt: HT(24, 6, '11:00') }),
  off('OFR-1448-0471', R['RFQ-1448-047'], 'prv-al-waha', [14, 36, 53], { status: 'awarded', deliveryDays: 1, receivedAt: HT(16, 6, '10:00') }),
  off('OFR-1448-0472', R['RFQ-1448-047'], 'prv-gulf', [14.5, 36.8, 55], { status: 'declined', receivedAt: HT(17, 6, '10:00') }),
  off('OFR-1448-0461', R['RFQ-1448-046'], 'prv-al-waha', [22], { status: 'awarded', deliveryDays: 1, receivedAt: HT(15, 6, '10:00') }),
  ...['prv-gulf', 'prv-nova', 'prv-al-nukhba', 'prv-al-shifa', 'prv-al-yasmeen'].map((p, i) =>
    off(`OFR-1448-046${2 + i}`, R['RFQ-1448-046'], p, [22.4 + i * 0.3], { status: 'declined', receivedAt: HT(15 + (i % 3), 6, '12:00') })),
  off('OFR-1448-0441', R['RFQ-1448-044'], 'prv-gulf', [9.6, 9.6], { status: 'awarded', deliveryDays: 2, receivedAt: HT(11, 6, '10:00') }),
  off('OFR-1448-0442', R['RFQ-1448-044'], 'prv-al-waha', [9.9, 10.2], { status: 'declined', receivedAt: HT(12, 6, '10:00') }),
  off('OFR-1448-0431', R['RFQ-1448-043'], 'prv-al-riaya-trading', [15.2, 28.5, 31, 21], { status: 'declined', receivedAt: HT(12, 6, '10:00') }),
  off('OFR-1448-0391', R['RFQ-1448-039'], 'prv-al-shifa', [15, 18, 15.5, 14], { status: 'awarded', deliveryDays: 2, receivedAt: HT(3, 6, '10:00') }),
  off('OFR-1448-0392', R['RFQ-1448-039'], 'prv-gulf', [15.8, 18.4, 16, 14.6], { status: 'declined', receivedAt: HT(3, 6, '13:00') }),
  off('OFR-1448-0393', R['RFQ-1448-039'], 'prv-al-waha', [16.2, 18.9, 16.4, 14.2], { status: 'declined', receivedAt: HT(4, 6, '09:00') }),

  // Our offers on incoming RFQs (providerId "org")
  off('OFR-1448-0540', R['RFQ-1448-054'], 'org', [23.8, 19.2, 17, 4.2, 47.25], { status: 'submitted', deliveryDays: 2, validUntil: H(8, 7), receivedAt: HT(27, 6, '11:30') }),
  off('OFR-1448-0530', R['RFQ-1448-053'], 'org', [19, 19, 23.25], { status: 'submitted', deliveryDays: 2, validUntil: H(9, 7), receivedAt: HT(26, 6, '10:10') }),
  off('OFR-1448-0490', R['RFQ-1448-049'], 'org', [43, 52, 38, 19.5], { status: 'submitted', deliveryDays: 3, validUntil: H(10, 7), receivedAt: HT(23, 6, '14:00') }),
  off('OFR-1448-0410', R['RFQ-1448-041'], 'org', [27, 22, 17.5, 21, 45, 46], { status: 'awarded', deliveryDays: 2, validUntil: H(28, 6), receivedAt: HT(18, 6, '10:00') }),
  off('OFR-1448-0350', R['RFQ-1448-035'], 'org', [20.5], { status: 'submitted', deliveryDays: 2, validUntil: H(5, 7), receivedAt: HT(29, 6, '09:00') }),
  off('OFR-1448-0340', R['RFQ-1448-034'], 'org', [4.4], { status: 'submitted', deliveryDays: 1, validUntil: H(4, 7), receivedAt: HT(29, 6, '15:00') }),
  off('OFR-1448-0330', R['RFQ-1448-033'], 'org', [25.5, 21.5, 16.8], { status: 'submitted', deliveryDays: 2, validUntil: H(4, 7), receivedAt: HT(29, 6, '10:20') }),
]

export const rfqs = [...myRfqs, ...oldRfqs, ...incomingRfqs]
