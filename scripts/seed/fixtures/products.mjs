// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Product catalogue: 48 products. Stock codes are canonical (DATA_MODEL §3.2).
// `gen` holds generator hints (typical cost / price in SAR) and is stripped from the output.
import { t } from '../lib.mjs'

const C = {
  consumables: t('Consumables', 'مستهلكات'),
  dressings: t('Dressings', 'ضمادات'),
  protection: t('Protection', 'وقاية'),
  solutions: t('Solutions', 'محاليل'),
  devices: t('Devices', 'أجهزة'),
  antiseptics: t('Antiseptics', 'مطهرات'),
  respiratory: t('Respiratory', 'تنفّس'),
}
const U = {
  box: t('box', 'علبة'),
  bag: t('bag', 'عبوة'),
  unit: t('unit', 'جهاز'),
  bottle: t('bottle', 'عبوة'),
  roll: t('roll', 'لفة'),
  piece: t('piece', 'حبة'),
}

const p = (id, code, aliases, en, ar, category, unit, packSize, cartonSize, d30, d90, extra = {}) => ({
  id, code, aliases, name: t(en, ar), category, unit, packSize, cartonSize, avgDaily30: d30, avgDaily90: d90,
  trendPct: d90 ? Math.round(((d30 - d90) / d90) * 1000) / 10 : 0, ...extra,
})

// frame: Stock › Products 43:12991 / 31:60 (10 visible rows) · Analysis 51:12237 · Product 43:22141
export const visibleProducts = [
  p('prd-gloves-m', 'NS-GLV-M100', ['NG-M-100'], 'Nitrile gloves size M (100 pcs)', 'قفازات نيتريل مقاس M (100 قطعة)', C.consumables, U.box, 100, 10, 42, 39, { trendPct: 12.4, leadTimeDays: 14, reorderPoint: 900 }),
  p('prd-gauze', 'NS-GZE-1010', ['GZ-10-100'], 'Sterile gauze 10×10 cm (100)', 'شاش معقم 10×10 سم (100)', C.dressings, U.box, 100, 10, 6, 6.2, { marketMedianHalalas: 2300 }),
  p('prd-syringes-5', 'NS-SYR-05', [], 'Syringes 5 ml (100 pcs)', 'سرنجات 5 مل (100 حبة)', C.consumables, U.box, 100, 10, 4, 3.8, { leadTimeDays: 14, reorderPoint: 120, statusHint: 'reorder' }),
  p('prd-masks', 'NS-MSK-3P50', ['MS-3P-50'], 'Surgical masks 3-ply (50)', 'كمامات جراحية 3 طبقات (50)', C.protection, U.box, 50, 20, 5, 4.6, { leadTimeDays: 14, reorderPoint: 200, statusHint: 'reorder' }),
  p('prd-cannula-22g', 'NS-CAN-22G', ['CN-22G', 'CN-22'], 'IV cannula 22G (50)', 'كانيولا وريدية 22G (50)', C.consumables, U.box, 50, 10, 3, 2.8),
  p('prd-saline-500', 'NS-SAL-500', ['SL-500'], 'Saline 0.9% 500 ml', 'محلول ملحي 0.9% 500 مل', C.solutions, U.bag, 1, 20, 5, 4.4, { reorderPoint: 300 }),
  p('prd-swabs', 'NS-ALC-200', ['AS-100'], 'Alcohol swabs (200 pcs)', 'مسحات كحولية (200 قطعة)', C.consumables, U.box, 200, 20, 6, 5.4, { trendPct: 11, minMarginPct: 15, marketMedianHalalas: 1820 }),
  p('prd-tape', 'NS-TAP-25', [], 'Medical tape 2.5 cm (12 rolls)', 'لاصق طبي 2.5 سم (12 لفة)', C.dressings, U.box, 12, 10, 8, 7.5),
  p('prd-bp-monitor', 'NS-BPM-01', ['BP-DG-01'], 'Digital upper-arm BP monitor', 'جهاز ضغط رقمي للعضد', C.devices, U.unit, 1, 5, 1, 0.8, { statusHint: 'partly-reserved' }),
  p('prd-thermometer', 'NS-THM-02', ['TH-DGT'], 'Digital thermometer', 'ميزان حرارة رقمي', C.devices, U.unit, 1, 20, 1, 1.3),
]

// Seen outside Stock (seed map §4 "Seen elsewhere"); NS- code built the same way, seen code kept as alias.
export const otherSeenProducts = [
  p('prd-gloves-l', 'NS-GLV-L100', ['NG-L-100'], 'Nitrile gloves size L (100 pcs)', 'قفازات نيتريل مقاس L (100 قطعة)', C.consumables, U.box, 100, 10, 9, 8.4, { gen: [22.8, 25.5] }),
  p('prd-caps', 'NS-CAP-100', ['CP-SRG-100'], 'Surgical caps (100 pcs)', 'أغطية رأس طبية (100 قطعة)', C.protection, U.box, 100, 20, 4, 4.2, { gen: [10.7, 21] }),
  p('prd-bandages', 'NS-BND-100', ['BD-100', 'AB-100'], 'Adhesive bandages (100 pcs)', 'لاصق جروح (100 قطعة)', C.dressings, U.box, 100, 20, 2.5, 2.6, { marketMedianHalalas: 1850, gen: [15, 20] }), // decision 6.39: 2.5 a day (card 7's 15% tier)
  p('prd-gauze-roll', 'NS-GRL-1012', ['GR-10-12'], 'Gauze roll bandage 10 cm (12)', 'رباط شاش ملفوف 10 سم (12 حبة)', C.dressings, U.box, 12, 10, 1, 1.2, { gen: [15, 24] }),
  p('prd-alcohol-70', 'NS-ALC70-500', [], 'Medical alcohol 70% 500 ml', 'كحول طبي 70% 500 مل', C.antiseptics, U.bottle, 1, 20, 2, 2.1, { gen: [13, 17] }),
  p('prd-tongue-depressors', 'NS-TDP-100', [], 'Wooden tongue depressors (100)', 'خافض لسان خشبي (100)', C.consumables, U.box, 100, 20, 1, 1.1, { gen: [9, 12.5] }),
  p('prd-latex-s', 'NS-LTX-S100', ['LG-S-100'], 'Latex gloves size S (100 pcs)', 'قفازات لاتكس مقاس S (100 قطعة)', C.consumables, U.box, 100, 10, 2, 2.4, { gen: [11, 14] }),
  p('prd-latex-m', 'NS-LTX-M100', ['LG-M-100'], 'Latex gloves size M (100 pcs)', 'قفازات لاتكس مقاس M (100 قطعة)', C.consumables, U.box, 100, 10, 3, 3.2, { gen: [14, 17.5] }),
  p('prd-glucose-strips', 'NS-GLS-50', ['GL-STR-50'], 'Glucose test strips (50)', 'شرائط فحص السكر (50)', C.devices, U.box, 50, 20, 2, 2.2, { gen: [38.5, 46] }),
  p('prd-tourniquet', 'NS-TQ-RBR', ['TQ-RBR'], 'Rubber tourniquet', 'ضاغط رباط مطاطي', C.consumables, U.piece, 1, 50, 0.5, 0.4, { gen: [8, 12.5] }),
  p('prd-surgical-gloves-75', 'NS-SGL-75', ['SG-75'], 'Sterile surgical gloves size 7.5 (50 pairs)', 'قفازات جراحية معقمة مقاس 7.5 (50 زوج)', C.protection, U.box, 50, 10, 0.5, 0.6, { gen: [53, 66] }),
  p('prd-steri-bags', 'NS-STB-200', ['ST-BAG-200'], 'Sterilisation bags (200)', 'أكياس تعقيم (200)', C.consumables, U.box, 200, 10, 1, 1.1, { gen: [23, 29] }),
  p('prd-syringes-3', 'NS-SYR-03', [], 'Syringes 3 ml (100 pcs)', 'سرنجات 3 مل (100 حبة)', C.consumables, U.box, 100, 10, 3, 2.9, { gen: [15.4, 19.5] }),
]

// Common medical consumables to complete the 48 (generated filler, DATA_MODEL §3.12).
export const fillerProducts = [
  p('prd-syringes-10', 'NS-SYR-10', [], 'Syringes 10 ml (100 pcs)', 'سرنجات 10 مل (100 حبة)', C.consumables, U.box, 100, 10, 3, 2.7, { gen: [52, 62] }),
  p('prd-insulin-syringes', 'NS-INS-1', [], 'Insulin syringes 1 ml (100 pcs)', 'سرنجات إنسولين 1 مل (100 حبة)', C.consumables, U.box, 100, 10, 4, 3.6, { gen: [44, 54] }),
  p('prd-iv-set', 'NS-IVS-25', [], 'IV giving set (25)', 'جهاز تسريب وريدي (25)', C.consumables, U.box, 25, 10, 3, 3.3, { gen: [55, 68] }),
  p('prd-ringer-500', 'NS-RNG-500', [], "Ringer's lactate 500 ml", 'محلول رينجر لاكتات 500 مل', C.solutions, U.bag, 1, 20, 4, 3.7, { gen: [9.6, 12.5] }),
  p('prd-urine-bag', 'NS-URB-2L', [], 'Urine bag 2 L (10)', 'كيس بول 2 لتر (10)', C.consumables, U.box, 10, 20, 2, 2.2, { gen: [9.8, 14] }),
  p('prd-foley-16', 'NS-FOL-16', [], 'Foley catheter 16Fr (10)', 'قسطرة فولي 16Fr (10)', C.consumables, U.box, 10, 10, 1, 1.2, { gen: [68, 84] }),
  p('prd-oxygen-mask', 'NS-OXM-AD', [], 'Oxygen mask, adult (10)', 'قناع أكسجين للكبار (10)', C.respiratory, U.box, 10, 10, 1, 1.1, { gen: [42, 52] }),
  p('prd-nasal-cannula', 'NS-NSC-AD', [], 'Nasal oxygen cannula (10)', 'قنية أكسجين أنفية (10)', C.respiratory, U.box, 10, 10, 1, 1.3, { gen: [28, 36] }),
  p('prd-nebulizer-mask', 'NS-NEB-01', [], 'Nebulizer mask kit (10)', 'طقم قناع بخار (10)', C.respiratory, U.box, 10, 10, 1, 0.9, { gen: [46, 58] }),
  p('prd-elastic-bandage', 'NS-ELB-10', [], 'Elastic bandage 10 cm (12)', 'رباط ضاغط 10 سم (12)', C.dressings, U.box, 12, 10, 2, 1.8, { gen: [30, 38] }),
  p('prd-cotton-roll', 'NS-CTN-500', [], 'Cotton wool roll 500 g', 'لفة قطن طبي 500 جم', C.dressings, U.roll, 1, 20, 3, 3.1, { gen: [14, 19] }),
  p('prd-povidone', 'NS-PVI-500', [], 'Povidone-iodine 10% 500 ml', 'بوفيدون يود 10% 500 مل', C.antiseptics, U.bottle, 1, 20, 2, 2.3, { gen: [22, 29] }),
  p('prd-sanitizer', 'NS-HSN-500', [], 'Hand sanitizer gel 500 ml', 'جل معقم لليدين 500 مل', C.antiseptics, U.bottle, 1, 24, 6, 5.5, { gen: [12, 17] }),
  p('prd-chlorhexidine', 'NS-CHX-500', [], 'Chlorhexidine 4% wash 500 ml', 'غسول كلورهيكسيدين 4% 500 مل', C.antiseptics, U.bottle, 1, 20, 2, 1.9, { gen: [26, 34] }),
  p('prd-isolation-gown', 'NS-GWN-10', [], 'Isolation gowns (10)', 'أرواب عزل (10)', C.protection, U.box, 10, 10, 2, 2.4, { gen: [45, 58] }),
  p('prd-shoe-covers', 'NS-SHC-100', [], 'Shoe covers (100)', 'أغطية أحذية (100)', C.protection, U.box, 100, 20, 2, 2.1, { gen: [16, 22] }),
  p('prd-face-shield', 'NS-FSH-10', [], 'Face shields (10)', 'واقيات وجه (10)', C.protection, U.box, 10, 10, 1, 0.8, { gen: [35, 45] }),
  p('prd-n95', 'NS-N95-20', [], 'N95 respirators (20)', 'كمامات N95 (20)', C.protection, U.box, 20, 10, 2, 2.2, { gen: [36, 46] }),
  p('prd-ecg-electrodes', 'NS-ECG-50', [], 'ECG electrodes (50)', 'أقطاب تخطيط القلب (50)', C.consumables, U.box, 50, 20, 3, 2.6, { gen: [5.4, 8] }),
  p('prd-lancets', 'NS-LNC-100', [], 'Lancets (100)', 'إبر وخز (100)', C.consumables, U.box, 100, 20, 2, 2.1, { gen: [20, 27] }),
  p('prd-pulse-oximeter', 'NS-POX-01', [], 'Fingertip pulse oximeter', 'جهاز قياس الأكسجين للإصبع', C.devices, U.unit, 1, 10, 0.5, 0.6, { gen: [126.71, 165] }),
  p('prd-sharps-5l', 'NS-SHP-5L', [], 'Sharps container 5 L', 'حاوية أدوات حادة 5 لتر', C.consumables, U.piece, 1, 20, 2, 1.7, { gen: [11, 15] }),
  p('prd-bed-paper', 'NS-BDP-50', [], 'Exam table paper roll 50 cm', 'لفة ورق سرير الفحص 50 سم', C.consumables, U.roll, 1, 12, 2, 2.2, { gen: [18, 24] }),
  p('prd-dressing-pads', 'NS-DRP-1010', [], 'Sterile dressing pads 10×10 cm (50)', 'ضمادات معقمة 10×10 سم (50)', C.dressings, U.box, 50, 10, 2, 2.4, { gen: [27, 35] }),
  p('prd-suction-catheter', 'NS-SCT-14', [], 'Suction catheter 14Fr (50)', 'قسطرة شفط 14Fr (50)', C.consumables, U.box, 50, 10, 1, 1.1, { gen: [48, 60] }),
]

export const products = [...visibleProducts, ...otherSeenProducts, ...fillerProducts]
