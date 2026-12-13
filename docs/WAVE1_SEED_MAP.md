# Nabdi Supply · Wave 1 seed map (from approved Figma)

Source: Figma `JQwXya61gTBSESpw5yfQRy`. Text was read from the EN 1440 frames (ids below). Arabic names come from the AR 1440 twins. Read-only: nothing in Figma or code was changed.
Money is SAR. "‎" LRM marks are dropped here. Hijri dates are copied exactly as the frames show them.

**"Today" in the design.** Every relative date in the frames ("in 15 days", "expired yesterday", "Today") works out to **1 Rajab 1448 = Thu 10 Dec 2026** (Umm al-Qura, checked with Intl `islamic-umalqura`). The brief says today is 28 Jumada II 1448 = 8 Dec 2026, and that date is 2 days earlier. See Inconsistency #1. Jumada II 1448 has 29 days, so 29 Jumada II = 9 Dec and 1 Rajab = 10 Dec.

Hijri → Gregorian for dates used below (Umm al-Qura): 6 Jumada II=16 Nov · 14 Jumada II=24 Nov · 20 Jumada II=30 Nov · 22 Jumada II=2 Dec · 25 Jumada II=5 Dec · 26 Jumada II=6 Dec · 27 Jumada II=7 Dec · 28 Jumada II=8 Dec · 29 Jumada II=9 Dec · 1 Rajab=10 Dec · 2 Rajab=11 Dec · 3 Rajab=12 Dec · 4 Rajab=13 Dec · 5 Rajab=14 Dec · 6 Rajab=15 Dec · 7 Rajab=16 Dec · 8 Rajab=17 Dec · 10 Rajab=19 Dec 2026 · 16 Rajab=25 Dec · 23 Rajab=1 Jan 2027 · 1 Shaban=9 Jan · 9 Shaban=17 Jan · 15 Shaban=23 Jan · 20 Shaban=28 Jan · 22 Shaban=30 Jan · 23 Shaban=31 Jan · 11 Ramadan=18 Feb · 7 Shawwal=15 Mar · 2 Dhu al-Qadah=9 Apr · 11 Dhu al-Qadah=18 Apr · 22 Dhu al-Qadah=29 Apr 2027 · 13 Muharram 1449=18 Jun 2027 · 25 Rabi I 1449=27 Aug 2027 · 6 Jumada II 1449=5 Nov 2027.

Frame ids (EN 1440 / AR 1440):
- Dashboard: 27:14393 / 7:69 section · 27:18500 / 12:849 · 27:22577 / 13:1332
- Stock: Products 43:12991 / 31:60 · Batches 43:15483 / 34:986 · Near expiry 43:17761 / 35:1578 · Movements 43:20038 / 36:2163 · Product 43:22141 / 39:2712 · Add batch 43:26352 / 40:3200 · Write-off 43:27926 / 40:4389
- Assistant: Recs 51:8693 / 47:59 · Math 51:18712 / 48:893 · Edit 51:20311 · Dismiss 51:21904 · Analysis 51:12237 / 49:3188 · History 51:14433 / 49:4310
- RFQ: My 65:7004 / 53:59 · Detail 65:11890 / 56:1388 · New 65:13890 · Send 65:14885 · Incoming 65:17530 / 60:2254 · Submit offer 65:18799
- Compare: Awaiting 69:4883 · Awarded 69:6443 · RFQ-058 69:9400 · Award 69:11166 · Toast 69:12201
- PO: In progress 78:6092 / 72:59 · Approval 78:7743 · Completed 78:8749 · PO-125 78:12563 · Approve 78:14289 · Toast 78:15356
- Receiving: Awaiting 78:25956 · Receipts 78:27005 · Returns 78:28100 · Receive 78:31613 · Confirm 78:33371 · Return sheet 78:36337
- Market: All 95:7247 / 84:929 · Deals 95:9031 / 86:927 · Bought before 95:10283 · Product 95:14460 · Cart 95:16257 · Checkout 95:17162 · Placed 95:17995
- Listings: Active 106:8534 / 98:59 · Paused 106:10228 / 98:1409 · Ended 106:11275 / 98:2216 · Gauze 106:15171 · New 106:16256 · Pause 106:18820 · Edit 106:19957
- Sales: New 115:7351 / 109:1773 · In progress 115:8827 / 109:2749 · Completed 115:9915 / 109:3559 · SO-074 115:13640 · Decline 115:14500 · Ship 115:16549
- Invoices: Sales 123:9404 / 117:59 · Purchase 123:11016 / 117:1357 · Payments 123:12112 · INV-0318 123:15972 · Send 123:16812 · Record 123:18612 · Pay 123:21886
- Reports: P&L 134:25266 / 130:59 · Ageing 134:26719 / 130:1484 · Expiry 134:27935 / 130:2413 · Gauze 134:31995 · Export 134:33001
- Providers: I buy 144:7846 / 140:59 · Buy from me 144:9457 / 140:1364 · Directory 144:10553 / 140:2171 · Al Waha 144:14407 · Rate 144:15471 · Invite 144:19551
- Settings: Company 151:6349 / 147:60 · Branches 151:8501 / 147:2030 · Users 151:10111 / 147:3136 · Payment 151:11895 · Thresholds 151:13463 · Invite user 151:15020
- Notifications/Help: All 161:7935 / 155:2900 · Help 161:14475 · Article 161:16155 · Ticket 161:20380

---

## 1. Org (our provider)
| Field | Value | Frame |
|---|---|---|
| Name | Al Rayhan Medical Pharmacy · «صيدلية الريحان الطبية» (initials RO in the sidebar) | 151:6349 / 147:60 |
| Type | Pharmacy · «صيدلية» | 151:6349 |
| CR | 1010563278 | 151:6349 |
| VAT | 310563278900003 (VAT 15%) | 151:6349, 151:11895 |
| City / address | Riyadh · RHNA3251 · Al Nakheel, Riyadh 12382 («حي النخيل، الرياض 12382») | 151:6349 |
| Contact mobile | +966 55 418 7721 (WhatsApp 0554187721 in Notifications and Ticket) | 151:6349, 161:7935 |
| Purchasing email | purchasing@alrayhan-pharma.sa | 151:6349 |
| On Nabdi since | 1446 · 3 branches | 151:6349 |
| Documents | print the logo = on; Hijri first, Gregorian below = on | 151:6349 |
| IBAN | SA44 8000 0123 4567 8901 2345, holder Al Rayhan Medical Pharmacy | 151:11895 |
| Invoice prefix / next | INV-1448- / 0319 | 151:11895 |
| Payment methods accepted | bank transfer; mada or credit card (2 working days); 30-day terms for trusted buyers, up to SAR 20,000 per buyer. Listed prices include VAT = toggle (state not read); e-invoice QR = on | 151:11895 |
| Pay-out account | Current account ····4821 | 123:21886 |
| Credit limit (buying on 30-day terms) | SAR 42,000.00 available | 95:17162 |
| On invoice INV-1448-0318 (seller card) | "Al Rayhan Pharmacy", **VAT 310245873600003, CR 1010458721**, Riyadh · Al Nakheel (differs from Settings, see Inconsistency #13) | 123:15972 |

### Branches (151:8501 / 147:2030)
| Branch EN / AR | Area | Manager | Users | Modules | Status | Stock value at cost |
|---|---|---|---|---|---|---|
| Al Nakheel · «فرع النخيل» | Riyadh · Al Nakheel | Reem Al Otaibi | 6 | All on · 11 modules | Main branch | 612,000 |
| Al Olaya · «فرع العليا» | Riyadh · Al Olaya | Majed Al Harbi | 4 | All on · 11 modules | Active | 438,000 |
| Al Malaz · «فرع الملز» | Riyadh · Al Malaz | Saad Al Dosari | 2 | 9 of 11, Selling on Nabdi off | Buying only | 234,000 |
Total 1,284,000. Al Malaz module card shows: Marketplace and buying (on), Selling on Nabdi (off), Smart assistant (on, judging by the 9/11 caption). The other 8 module switches aren't shown.

## 2. Users & roles (151:10111 / 147:3136)
12 users in 3 branches; only 4 rows are visible (page 1 of 3).
| Name EN / AR | Job title | Branch | Role | Status | Last sign-in |
|---|---|---|---|---|---|
| Reem Al Otaibi · ريم العتيبي | Purchasing lead · «مديرة المشتريات» | All branches (3) | Admin · All permissions | Active | Today 9:12 AM |
| Saad Al Dosari · سعد الدوسري | Storekeeper · «أمين المستودع» | Al Nakheel and Al Malaz | Stock officer · Receiving and batches | Active | Today 8:40 AM |
| Nouf Al Qahtani · نوف القحطاني | Accountant · «محاسبة» | All branches (3) | Accountant · Invoices and reports | Active | Yesterday 4:15 PM |
| Majed Al Harbi · ماجد الحربي | Pharmacist · «صيدلي» | Al Olaya (1) | Sales officer · Listings and sales orders | Invite pending | Not yet signed in |
| Lama Al Shehri (invite sheet sample) | — | Al Olaya branch | Purchasing officer | (new invite) 0561237788 · lama@alrayhan-pharma.sa | 151:15020 |
Other people named in the frames (the other 8 users aren't visible): Fahad Al Qahtani (finance manager, 2nd approver, 78:12563/78:14289), Fahad Al Dosari (assistant history), Noura Al Harbi (GRN-087), Fahad Al Anazi (own driver, 115:16549).

Roles (5):
| Role EN / AR | Permissions | Users |
|---|---|---|
| Admin · مدير النظام | Everything, incl. branches and users | 1 |
| Purchasing officer · مسؤول مشتريات | RFQs and purchase orders up to SAR 20,000 | 3 |
| Stock officer · مسؤول مخزون | Receiving, returns and batches | 4 |
| Sales officer · مسؤول مبيعات | Listings and sales orders | 2 |
| Accountant · محاسب | Invoices, payments and reports | 2 |

## 3. Providers (other businesses)
| Name EN / AR | Type · city | Relationship | Rating | On-time | Status | Totals / notes | Frames |
|---|---|---|---|---|---|---|---|
| Al Waha Supplies Co. · شركة الواحة للمستلزمات | Medical supplies · Riyadh (3 warehouses) | I buy from | ★4.7 (41 buyers; 4.6 on Compare/PO/Market) | 93% (13/14) | Preferred, Verified | 14 POs, SAR 21,920 / 6 months; 84 orders fulfilled; CR 1010845221, VAT 310845221000003; contact Fahad Al Shammari, Sales lead, 0551234567 (PO-125 shows Khalid Al Shehri +966 55 214 7730); criteria: on-time 4.8, batch quality and shelf life 4.7, prices 4.4, response 4.9; Riyadh average ★4.3 | 144:7846, 144:14407 |
| Gulf Medical Depot · مستودع الخليج الطبي | Medical depot · Jeddah | I buy from | ★4.6 (4.8 on Compare/Market) | 94% | Preferred | 16 POs, SAR 21,480; 126 orders fulfilled; last PO-1448-126 | 144:7846 |
| Nova Medical Co. · شركة نوفا الطبية | Devices and consumables · Dammam | I buy from | ★4.3 | 88% | Active | 6 POs, 7,210; last PO-1448-121 | 144:7846 |
| Al Riaya Medical Trading Est. · مؤسسة الرعاية الطبية التجارية | Distributor · Riyadh | I buy from | ★3.9 | 71% | Under watch | 5 POs, 6,450; last PO-1448-118 | 144:7846 |
| Al Shifa Medical Complex · مجمع الشفاء الطبي | Medical complex · Riyadh · Al Malaz | They buy from me (also sells: RFQ offers, PO-119, deals) | ★4.5, 57 orders fulfilled | — | Regular buyer | 12 orders, 14,880; pays in 21 days; VAT 300987214500003, CR 1010336419; accounts@alshifa.sa, WhatsApp 0551234567; bought from me 5 times | 144:9457, 123:15972 |
| Al Nukhba Medical Est. · مؤسسة النخبة الطبية | Medical supplies · Riyadh | Buys from me, and also sells (RFQ/PO-110) | ★4.3, 41 orders fulfilled | — | Active | 8 orders, 9,620; pays in 18 days | 144:9457 |
| Al Basma Clinics · عيادات البسمة | Dental clinics · Riyadh | Buys from me | — | — | Active | 6 orders, 6,340; pays in 25 days | 144:9457 |
| Al Riaya Dispensary · مستوصف الرعاية | Dispensary · Al Kharj | Buys from me | — | — | Late payer | 5 orders, 4,210; INV-0297 overdue 10 days, 518.00 | 144:9457 |
| Al Dawaa Al Awal Pharmacy · صيدلية الدواء الأول | Pharmacy | Buys from me + sells (RFQ offer, deals, PO-122) | ★4.9, 212 orders fulfilled | — | — | — | 115:8827, 69:9400 |
| Al Mada Medical Supplies Co. · شركة المدى للمستلزمات الطبية | Supplies depot · Riyadh | Directory | ★4.8 | — | Verified | covers 18 of my products; delivers within 2 days; 126 (ratings count) | 144:10553 |
| Hayat Pharma Distribution Co. · شركة حياة لتوزيع الأدوية | Pharma distributor · Jeddah | Directory | ★4.5 | — | Verified | covers 11; 3 days; 342 | 144:10553 |
| Al Salam Specialist Hospital · مستشفى السلام التخصصي | Hospital · Riyadh (sells surplus) | Directory | ★4.4 | — | Verified | covers 7; 1 day; 58 | 144:10553 |
| Al Aman Medical Devices Est. · مؤسسة الأمان للأجهزة الطبية | Medical devices · Al Khobar | Directory | ★4.1 | — | In review | covers 5; 4 days; 87 | 144:10553 |
| Al Noor Central Pharmacy · صيدلية النور المركزية | — | Sold PO-1448-118 (Dashboard only) | — | | | | 27:18500 |
| Al Nada Medical Supplies Est. | — | Invite sample (0559876543, sales@alnada-med.sa) | | | | | 144:19551 |
| RFQ buyers (incoming): Al Rayyan Specialist Hospital «مستشفى الريان التخصصي», Al Nada Clinics Complex «مجمع عيادات الندى», Al Faisaliah Clinic «مستوصف الفيصلية», Al Amal Private Hospital «مستشفى الأمل الأهلي», Dar Al Shifa Clinics «عيادات دار الشفاء», Al Nukhba Medical Complex «مجمع النخبة الطبي», Al Salama General Hospital «مستشفى السلامة العام», First Care Center «مركز الرعاية الأولى»; Dashboard: Riyadh Smile Dental Clinic «عيادة ابتسامة الرياض للأسنان», Al Amal Dispensary «مستوصف الأمل» | | | | | | | 65:17530, 27:22577 |
Tab KPIs: I buy from: 12 providers (2 preferred), purchases 68,940 (61% from two), 91% on time (58 shipments), my average rating ★4.4 (37 ratings). Buy from me: 18 buyers (3 new this month), sales 52,380 (+12%), 11 repeat buyers (61%), 22 days average time to pay. Directory: 214 providers in 9 cities, 63 cover my products, 188 verified (88%), 41 near me.
Al Waha PO history: PO-1448-125 «Gloves, masks and caps», arrived 1/07/1448, invoice WH-INV-20931 awaiting payment, 12,236.00, "Rate it now" · PO-1448-109 nitrile gloves 200, arrived 12/05/1448, WH-INV-20544 paid 10/06/1448, ★5, 5,060.00 · PO-1448-097 sterile gauze 60, 21/04/1448, WH-INV-20217 paid 20/05/1448, ★4, 1,644.00 · PO-1448-088 medical masks 80, 3/04/1448, 1 day late, WH-INV-19980 paid 2/05/1448, ★3, 2,980.00. These four sum to 21,920.

## 4. Products (catalogue)
Stock shows "48 products / 126 batches"; 10 rows are visible. Codes differ by module (see Inconsistency #2).
| Stock code | Other codes seen | EN name | AR name | Category | Unit | Stock (Products tab) | Batches | Nearest expiry | Status | Value (at cost) | Daily sales 30d / 90d · cover · analysis |
|---|---|---|---|---|---|---|---|---|---|---|---|
| NS-GLV-M100 | NG-M-100 (Analysis, RFQ, Market) | Nitrile gloves size M (100 pcs) | قفازات نيتريل مقاس M (100 قطعة) | Consumables · مستهلكات | box علبة | 2,400 | 3 | 11 Ramadan 1448 (70 d) | Listed | 57,840 | 42 / 39 · 44 d · Surplus, List 280 (Analysis shows 1,840 boxes) |
| NS-GZE-1010 | GZ-10-100 (Listings/Sales/Invoice/Reports) | Sterile gauze 10×10 cm (100) / "Sterile gauze 10 cm (100 pcs)" | شاش معقم 10×10 سم (100) / شاش معقم مقاس 10 سم (100 قطعة) | Dressings · ضمادات | box | 420 | 2 | 16 Rajab 1448 (15 d) | Near expiry | 7,980 | 6 / 6.2 · 70 d · Near expiry, Drop 20% |
| NS-SYR-05 | — | Syringes 5 ml (100 pcs) | سرنجات 5 مل (100 حبة) | Consumables | box | 38 | 1 | 13 Muharram 1449 (190 d) | Reorder | 1,520 | 4 / 3.8 · 9 d · Short, Reorder 160; reorder at 120 (Dashboard) |
| NS-MSK-3P50 | MS-3P-50 ("Medical masks 3-ply (50 pcs)", PO/Listings/Reports) | Surgical masks 3-ply (50) | كمامات جراحية 3 طبقات (50) / كمامات طبية 3 طبقات (50 قطعة) | Protection · وقاية | box | 64 | 1 | 25 Rabi I 1449 (260 d) | Reorder | 1,152 | 5 / 4.6 · 13 d · Short, Reorder 150; reorder at 200 (Dashboard) |
| NS-CAN-22G | CN-22G (Listings), CN-22 (Reports) | IV cannula 22G (50) | كانيولا وريدية 22G (50) | Consumables | box | 86 | 2 | 9 Shaban 1448 (38 d) | Near expiry | 5,160 | 3 / 2.8 · 29 d · Near expiry, Sell first |
| NS-SAL-500 | SL-500 (Reports) | Saline 0.9% 500 ml | محلول ملحي 0.9% 500 مل | Solutions · محاليل | bag عبوة | 140 | 2 | 7 Shawwal 1448 (95 d) | In stock | 1,820 | 5 / 4.4 · 28 d · Balanced; reorder at 300 (Dashboard) |
| NS-ALC-200 | AS-100 "Alcohol swabs (100 pcs)" (Listings/Sales/Reports) | Alcohol swabs (200 pcs) | مسحات كحولية (200 قطعة) / (100 قطعة) | Consumables | box | 610 | 3 | 22 Dhu al-Qadah 1448 (140 d) | Listed | 4,880 | 6 / 5.4 · 102 d · Surplus, List 380 (trend +11%) |
| NS-TAP-25 | — | Medical tape 2.5 cm (12 rolls) | لاصق طبي 2.5 سم (12 لفة) | Dressings | box | 230 | 1 | 6 Jumada II 1449 (330 d) | In stock | 3,450 | 8 / 7.5 · 29 d · Balanced |
| NS-BPM-01 | BP-DG-01 (Reports) | Digital upper-arm BP monitor | جهاز ضغط رقمي للعضد | Devices · أجهزة | unit جهاز | 45 | 1 | none | Partly reserved | 6,750 | 1 / 0.8 · 45 d · Balanced |
| NS-THM-02 | TH-DGT (Listings) | Digital thermometer | ميزان حرارة رقمي (Market: مقياس حرارة رقمي) | Devices | unit | 120 | 2 | none | In stock | 3,600 | 1 / 1.3 · 120 d · Surplus, List 40 |
Seen elsewhere (not in the Stock product list): Nitrile gloves size L (100 pcs) NG-L-100 «قفازات نيتريل مقاس L»; Surgical caps (100 pcs) CP-SRG-100 «أغطية رأس طبية»; Adhesive bandages (100 pcs) BD-100 / AB-100 «لاصق جروح»; Gauze roll bandage 10 cm (12) GR-10-12 «رباط شاش ملفوف 10 سم (12 حبة)»; Medical alcohol 70% 500 ml «كحول طبي 70%» (bottle); Wooden tongue depressors (100) «خافض لسان خشبي»; Latex gloves S LG-S-100 / M LG-M-100; Glucose test strips (50) GL-STR-50 «شرائط فحص السكر»; Rubber tourniquet TQ-RBR «ضاغط رباط مطاطي»; Sterile surgical gloves size 7.5 SG-75; Sterilisation bags (200) ST-BAG-200 «أكياس تعقيم»; Syringes 3 ml (100).
Market median prices: swabs 18.20 (math sheet); bandages 18.50; gauze 23.00 (Listings), market average gloves M 23.10 (Market product).
Product page (gloves M, 43:22141): available 1,840 boxes in 4 batches, value at cost 42,780 (avg 23.25), sales 30 d 1,260 (+12.4%, 42/day), expected profit 10,970 (25.6%), daily average 42 (90 d), lasts 44 days, reorder point 900 (14-day lead + 7 d buffer), suggested 1,500 (covers 45 days). Monthly sales chart: Jumada II 1,260 boxes.

## 5. Batches («تشغيلة»)
Batches tab (43:15483 / 34:986): 126 batches; 10 visible.
| Batch | Product | Branch | Qty | Unit cost | Price | Expiry (Hijri) | Greg | Status | Expected profit |
|---|---|---|---|---|---|---|---|---|---|
| B-2605-0117 | Sterile gauze 10×10 | Al Nakheel | 40 | 19.00 | 23.00 | 29 Jumada II 1448 (expired yesterday) | 9 Dec 2026 | Expired | −760 |
| B-2609-0233 | Sterile gauze 10×10 | Al Nakheel | 180 | 19.00 | 23.00 (deal 18.40) | 16 Rajab 1448 (Listings/Invoice: 15 Shaban 1448) | 25 Dec 2026 | Near expiry | +720 |
| B-2607-0381 | IV cannula 22G | Al Olaya | 36 | 60.00 | 72.00 | 9 Shaban 1448 | 17 Jan 2027 | Near expiry | +432 |
| B-2610-0156 | Nitrile gloves M | Al Nakheel | 800 | 24.10 | 27.50 | 11 Ramadan 1448 | 18 Feb 2027 | Listed | +2,720 |
| B-2610-0402 | Saline 0.9% 500 ml | Al Olaya | 60 bags | 13.00 | 16.50 | 7 Shawwal 1448 | 15 Mar 2027 | In stock | +210 |
| B-2611-0412 | Nitrile gloves M | Al Nakheel | 1,000 | 24.10 | 27.50 | 22 Dhu al-Qadah 1448 | 29 Apr 2027 | Listed | +3,400 |
| B-2611-0290 | Alcohol swabs (200) | Al Nakheel | 250 | 8.00 | 10.50 | 22 Dhu al-Qadah 1448 | 29 Apr 2027 | Reserved | +625 |
| B-2612-0077 | Nitrile gloves M | Al Olaya | 600 | 24.60 | 27.50 | 13 Muharram 1449 | 18 Jun 2027 | In stock | +1,740 |
| B-2612-0115 | Syringes 5 ml | Al Nakheel | 38 | 40.00 | 48.00 | 13 Muharram 1449 | 18 Jun 2027 | In stock | +304 |
| B-2612-0198 | Surgical masks 3-ply | Al Nakheel | 64 | 18.00 | 22.00 | 25 Rabi I 1449 | 27 Aug 2027 | In stock | +256 |
Near-expiry tab (43:17761): 17 batches (14 near, 3 expired). The extra rows:
| B-2606-0044 | Medical alcohol 70% 500 ml | Al Olaya | 12 bottles | 13.00 (156/12) | — | 25 Jumada II 1448 | 5 Dec | Expired · Write off | 156 |
| B-2604-0251 | Wooden tongue depressors (100) | Al Nakheel | 9 | 9.00 | — | 22 Jumada II 1448 | 2 Dec | Expired · Write off | 81 |
| B-2609-0310 | Adhesive bandages (100) | Al Olaya | 75 | 15.00 | 20.00 → 17.00 (−15%) | 23 Rajab 1448 | 1 Jan 2027 | Suggest 15% off | 1,125 |
| B-2608-0129 | Gauze roll bandage 10 cm (12) | Al Nakheel | 90 | 15.00 (1,350/90) | 24.00 | 23 Shaban 1448 (Sales ship sheet: 20 Shaban 1448) | 31 Jan 2027 | List first | 1,350 |
(B-2605-0117 760; B-2609-0233 "Suggest 20% off" 3,420; B-2607-0381 2,160; B-2610-0156 "Listed" 19,280.)
Banner: 14 batches within 90 days worth 23,850; the assistant suggests discounting 4 and writing off 3 expired batches.
Product page batches for gloves M (43:22141), which conflict with the table above: B-2610-0156 Al Nakheel 640, cost 22.50, price 29.00, 23 Shaban 1448, Sell first, 4,160 · B-2611-0233 Al Olaya 420, 23.00/29.00, 14 Ramadan 1448, Available, 2,520 · B-2612-0077 Al Olaya 600, 24.00/29.50, 2 Dhu al-Qadah 1448, New, 3,300 · B-2612-0091 Al Nakheel 180, 24.00/29.50, 11 Dhu al-Qadah 1448, New, 990 (this is also the Add-batch sheet sample, margin 22.9%).
Batches named elsewhere: B-2611-0457 swabs, expires 03/1449 (listing, SO-074) · B-2609-0251 gauze, 60 boxes, cost 19.00, 22 Shaban 1448 (Reports: expires 02/11/1448, 180 in stock) · B-2611-0533 thermometer · B-2610-0377 medical tape · B-2612-0318 gloves L, 08/1449 (receive: 29/08/1449) · B-2611-0907 masks, 05/1449 (15/05/1449) · B-2610-0221 caps, 02/1450 (10/02/1450) · B-2612-0544 gauze (GRN-091) · B-2610-0112 saline (listing) · B-2612-0044 syringes (draft listing) · B-2606-0205 caps · B-2605-0112 latex S · B-2607-0021 strips · B-2604-0190 tourniquet · gauze history B-2602-0071 / B-2604-0112 / B-2606-0188 · ageing B-2512-0044 BP (received 03/12/1447), B-2601-0215 SG-75 (02/01/1448), B-2603-0219 AB-100 (08/03/1448), B-2607-0381 (received 08/04/1448) · expiry B-2511-0090 saline, B-2512-0130 bags, B-2510-0412 latex M · submit-offer batches B-2608-0221 gauze 08/1449, B-2703-0105 syringes 03/1450.
Stock KPIs: stock value 1,284,560 (+4.2%), 48 products / 126 batches "in 2 branches", near expiry 23,850 (14), reorder 17 (3 run out within a week).

## 6. Stock movements (43:20038 / 36:2163), 312 in 30 days, 8 visible
| Date · time | Type | Product | Batch · branch | Qty | Ref | Party |
|---|---|---|---|---|---|---|
| 1 Rajab 1448 10:40 AM | Received استلام | Nitrile gloves M | B-2612-0077 · Al Olaya | +600 | PO-1448-118 | Gulf Medical Depot |
| 1 Rajab 9:15 AM | Write-off إتلاف | Sterile gauze 10×10 | B-2605-0117 · Al Nakheel | −40 | WO-1448-012 | Write-off · expired |
| 29 Jumada II 4:20 PM | Reserved حجز | Alcohol swabs (200) | B-2611-0290 · Al Nakheel | 250 | SO-1448-078 | Al Shifa Medical Complex |
| 29 Jumada II 1:05 PM | Sale بيع | Nitrile gloves M | B-2610-0156 · Al Nakheel | −120 | SO-1448-077 | Al Dawaa Al Awal Pharmacy |
| 28 Jumada II 11:30 AM | Transfer تحويل | Saline 0.9% | B-2610-0402 · Al Olaya | +60 | TR-1448-006 | Transfer from Al Nakheel |
| 28 Jumada II 8:45 AM | Adjustment تعديل | Syringes 5 ml | B-2612-0115 · Al Nakheel | −2 | ADJ-1448-021 | Monthly count |
| 27 Jumada II 3:10 PM | Sale | IV cannula 22G | B-2607-0381 · Al Olaya | −14 | SO-1448-074 | Riyadh Smile Dental Clinic |
| 26 Jumada II 12:20 PM | Received | Digital thermometer | B-2611-0533 · Al Nakheel | +120 | PO-1448-114 | Al Waha Supplies Co. |
Write-off dialog: B-2605-0117, 40 boxes, reason Expired, cost 19.00, loss −760.

## 7. Listings (My listings)
KPIs: listed value now 24,860 (14 active), sales 30 d 9,420 (+18%), profit on sales 1,240 (13.2%), views 1,329 (+240).
| Product (code · batch) | Status | Listed | Sold | Left | Views | Last event | Price/box |
|---|---|---|---|---|---|---|---|
| Alcohol swabs (100) AS-100 · B-2611-0457 | New جديد | 380 | 0 | 380 | 12 | Listed today | 17.50 |
| Sterile gauze 10 cm (100) GZ-10-100 · B-2609-0233 (+B-2609-0251) | Near-expiry deal (gold) | 180 | 90 | 90 | 412 | Sold 29 Jumada II 1448 | 18.40 |
| Adhesive bandages (100) BD-100 · B-2609-0310 | Near-expiry deal | 75 | 30 | 45 | 268 | 28 Jumada II | 17.00 |
| Gauze roll 10 cm (12) GR-10-12 · B-2608-0129 | Almost sold out يخلص قريب | 90 | 64 | 26 | 351 | 29 Jumada II | 24.00 |
| Digital thermometer TH-DGT · B-2611-0533 | Active | 40 | 12 | 28 | 190 | 26 Jumada II | 45.00 |
| IV cannula 22G CN-22G · B-2607-0381 | Active | 36 | 8 | 28 | 96 | 25 Jumada II | 72.00 |
| Nitrile gloves L NG-L-100 · B-2612-0318 | Draft (from assistant) | 120 ready | — | — | — | not listed yet | 25.50 |
| 3-ply masks (50) MS-3P-50 · B-2611-0907 | Paused (by you) | 100 | 40 | 60 | 220 | Paused 27 Jumada II | 4.20 |
| Saline 500 ml NS-SAL-500 · B-2610-0112 | Auto-paused (below safety stock) | 150 | 60 | 90 | 305 | 28 Jumada II | 9.60 |
| Syringes 5 ml NS-SYR-05 · B-2612-0044 | Draft | 50 ready | — | — | — | — | 16.50 |
| Surgical caps CP-SRG-100 · B-2606-0205 | Sold out | 120 | 120 | 0 | 640 | Sold 18 Jumada II | 21.00 |
| Latex gloves S LG-S-100 · B-2605-0112 | Expired (removed before expiry) | 100 | 70 | — | 310 | 15 Jumada II | 14.00 |
| Glucose strips GL-STR-50 · B-2607-0021 | Sold out | 60 | 60 | 0 | 288 | 10 Jumada II | 38.00 |
| Rubber tourniquet TQ-RBR · B-2604-0190 | Removed | 30 | 5 | — | 74 | 2 Jumada II | 12.50 |
Counts: Active 14 (6 visible), Paused & drafts 4, Ended 22.
Gauze detail (106:15171): batches B-2609-0233 cost 19.00, 30 of 120 left (90 sold), expires 15 Shaban 1448, "in 45 days", Sells first, 570.00 · B-2609-0251 cost 19.00, 60 of 60, 22 Shaban 1448, "in 52 days", Next, 1,140.00. P&L: 90×18.40 = 1,656.00 − 90×19.00 = 1,710.00 = −54.00 (vs −3,420 at expiry). Market: median 23.00, next cheapest 22.40, lowest allowed 15.20. Recent sales: SO-1448-071 Al Shifa 40 (29 Jumada II, 736.00) · SO-1448-066 Al Nukhba 30 (25 Jumada II, 552.00) · SO-1448-062 Al Basma 20 (22 Jumada II, 368.00). 6 providers ordered.
New listing sheet: swabs, B-2611-0457, expires 03/1449, qty 380 of 610 available at Al Nakheel, 17.50 (suggested 13.80 to 18.20), min order 20, delivery within 2 days; 6,650.00 − 380×12.00 = 4,560.00 = +2,090.00; "you use 3 boxes a day … lasts 76 days". Edit sheet: gauze 90 left, 18.40 (suggested 15.20 to 23.00), min order 10.

## 8. Marketplace offers, deals, cart
All products (248; 8 visible): Nitrile gloves M from 22.40 (5 providers, top ★4.8, 2 days, 3,200 boxes) · Sterile gauze 10×10 from 17.80 (4, ★4.7, 2 days, 1,850) · Syringes 5 ml from 16.80 (6, ★4.9, 3 days, 2,400) · Saline 500 ml from 9.20 (3, ★4.8, 2 days, 5,600 bags) · 3-ply masks from 3.90 (7, ★4.6, 1 day, 9,000) · BP monitor from 145.00 (2, ★4.5, 4 days, 60 units) · Glucose strips from 38.50 (4, ★4.7, 2 days, 900) · Thermometer from 18.00 (3, ★4.4, 3 days, 420). Assistant tip: gloves M last 9 days; cheapest 22.40 at Gulf, 1.60 under the last purchase; order 200.
Deals (36; 6 visible), as provider · qty · deal price / was · off · batch expiry: Al Shifa gauze 10×10 320 · 13.80/18.40 −25% · 10/1448 (3 months) · Gulf saline 1,200 bags · 6.70/9.60 −30% · 09/1448 · Al Waha swabs (200) 400 · 9.60/12.00 −20% · 11/1448 · Al Nukhba syringes 3 ml 250 · 10.00/15.40 −35% · 09/1448 · Al Dawaa strips 180 · 34.00/40.00 −15% · 12/1448 · Al Waha tape 300 · 11.60/14.50 −20% · 11/1448.
Bought before (34; 6 visible): gloves M NG-M-100 200 boxes PO-1448-118 27 Jumada II, last 24.00 at Gulf, now 22.40 Cheaper · gauze NS-GZE-1010 150 PO-118, last 18.20, Gulf, now 17.80 Cheaper · masks MS-3P-50 300 PO-1448-116, 3.90, Al Waha, Same · saline 240 PO-1448-112, 9.80, Al Shifa, now 9.20 · syringes 100 PO-112, 16.20, Al Shifa, now 16.80 Pricier · strips GL-STR-50 60 PO-1448-104, 38.50, Al Dawaa, Same.
Product page (gloves M) offers, by price per box before VAT: Gulf B-2611-0412, exp 11/1449, 2 days (3 Rajab), Lowest price, 22.40 · Al Dawaa B-2701-0033, 01/1450, 2 days, Longest shelf life, 23.20 · Al Waha B-2609-0715, 09/1449, 1 day (2 Rajab), Fastest, 23.00 · Al Shifa B-2608-1120, 08/1449, 3 days, 23.60 · Al Nukhba B-2605-0418, 05/1449, 5 days, 23.90. Market average 23.10, sold 12,400, available 3,200; my stock 380, 42/day, lasts 9 days; suggest 200 (lasts until 6 Shaban 1448, saves 320). Buy box: 200 × 22.40 = 4,480.00 + 672.00 = 5,152.00; minimum 50, 1,200 available.
Cart (Cart · 3): Gulf (delivers 3 Rajab): gloves M 200 × 22.40 = 4,480.00 (exp 11/1449) + masks 3-ply 100 × 18.50 = 1,850.00 (exp 02/1450) = 6,330.00 · Al Waha (2 Rajab): sterile gauze 10 cm 50 × 34.00 = 1,700.00 (exp 09/1449). Subtotal 8,030.00, delivery free, VAT 1,204.50, total 9,234.50. Checkout: Al Nakheel branch, deliver by 5 Rajab 1448, note "Receiving at the back warehouse door, 8 AM to 2 PM", 30-day terms selected, auto-approved (< 20,000). Order placed: PO-1448-131 Gulf 7,279.50 (2 products, arrives 3 Rajab) + PO-1448-132 Al Waha 1,955.00 (1 product, 2 Rajab) = 9,234.50.

## 9. RFQs
### Mine (65:7004 / 53:59): 24 total; KPIs open 9, offers 23 (+7), saving 8.4%, awaiting award 4
| RFQ | Title EN / AR | Products · scope | Offers / note | Deadline | Status | Est. value |
|---|---|---|---|---|---|---|
| RFQ-1448-058 | Rajab consumables · مستهلكات شهر رجب | 6 · Whole market | 5 offers, best 14,860 | 3 Rajab 1448 (2 days) | Offers in | 15,600 |
| RFQ-1448-057 | Syringes 5 ml · سرنجات 5 مل | 1 · From assistant | 2, best 2,720 | 4 Rajab | Offers in | 2,880 |
| RFQ-1448-056 | Surgical masks | 1 · 3 providers | none yet | 5 Rajab | Sent | 1,950 |
| RFQ-1448-055 | BP monitors | 2 · Whole market | — | edited yesterday | Draft | 6,400 |
| RFQ-1448-052 | Sterile gauze | 1 · Whole market | 4, won Gulf Medical, PO-1448-121 | 28 Jumada II | Awarded | 4,180 |
| RFQ-1448-050 | IV fluids · محاليل وريدية | 3 · Selected | 3, best 9,860 | 27 Jumada II (closed) | Offers in | 10,400 |
| RFQ-1448-047 | Nitrile gloves M | 1 · Whole market | 6, won Al Waha, order received | 20 Jumada II | Closed | 11,250 |
| RFQ-1448-044 | Tape & dressings | 4 | 1, not awarded | 15 Jumada II | Closed | 3,300 |
RFQ-1448-058 detail: whole market, deliver to Al Nakheel by 10 Rajab 1448, offers close 3 Rajab 1448, Net 30, prices before VAT, note "We prefer two deliveries if the quantity is large." 14 providers saw it. Items, as qty · last price · minimum shelf life · offers · best unit: gloves M NG-M-100 200 · 24.00 · 6+ m · 5 · 22.40 | gauze NS-GZE-1010 150 · 19.00 · 6+ · 4 · 17.80 | syringes NS-SYR-05 100 · 18.00 · 12+ · 5 · 17.00 | swabs NS-ALC-200 200 · 12.00 · 6+ · 3 · 11.40 | tape NS-TAP-25 100 · 14.50 · none · 2 · 13.90 | saline NS-SAL-500 240 bags · 9.80 · 9+ · 4 · 9.20. Offers by total: Gulf 14,860 (★4.8, 6/6, 2 days) · Al Waha 15,120 (★4.6, 6/6, 3 days) · Al Shifa 12,380 (★4.5, 5/6, 4 days) · Al Dawaa 9,940 (★4.9, 4/6, 2 days) · Al Nukhba 15,480 (★4.3, 6/6, 5 days).
New RFQ sample (65:13890): from the assistant's Rajab reorder: gloves M 200 @ 22.50 6+ m · gauze 150 @ 18.00 6+ · syringes 100 @ 17.00 12+ · saline 240 @ 9.20 9+; "Estimated total SAR 13,433"; whole market (214 providers); Al Nakheel, 10/07/1448, close 03/07/1448, Net 30. Send dialog: 4 products · 690 units.
### Incoming (65:17530 / 60:2254): matching 12 (of 31 open), awaiting 3, sent 18, win rate 34% (6 of 18)
| RFQ | Buyer | Products | Match / my offer | Deadline | Status | Value |
|---|---|---|---|---|---|---|
| RFQ-1448-061 | Al Rayyan Specialist Hospital | 3 | 3 of 3 from current stock | 4 Rajab (3 days) | Awaiting your offer | 8,200 |
| RFQ-1448-060 | Al Nada Clinics Complex | 4 | 3 of 4, missing alcohol swabs | 3 Rajab | Awaiting | 5,640 |
| RFQ-1448-059 | Al Faisaliah Clinic | 2 | 2 of 2 | 2 Rajab | Awaiting | 3,900 |
| RFQ-1448-054 | Al Amal Private Hospital | 5 | my offer 12,480, 2nd of 6 | 5 Rajab | Offer sent | 13,100 |
| RFQ-1448-053 | Dar Al Shifa Clinics | 3 | 4,350, best of 3 | 6 Rajab | Offer sent | 4,600 |
| RFQ-1448-049 | Al Nukhba Medical Complex | 4 | 7,920, 3rd of 4 | 7 Rajab | Offer sent | 8,300 |
| RFQ-1448-045 | Al Salama General Hospital | 2 | no offer sent | 27 Jumada II | Closed | 2,150 |
| RFQ-1448-041 | First Care Center | 6 | awarded to you, PO-1448-118 | 24 Jumada II | Closed | 9,760 |
Submit-offer sheet (which RFQ isn't stated; 3 lines): gloves M 200 @ 22.00 B-2611-0412 exp 11/1449 · gauze 150 @ 17.50 B-2608-0221 08/1449 · syringes 100 @ 16.80 B-2703-0105 03/1450; delivery within 2 days; valid until 06/07/1448; 8,705.00 + 1,305.75 = 10,010.75.
Dashboard incoming list: RFQ-1448-044 Riyadh Smile Dental (gloves 20 cartons + 2 items, closes in 6 h) · RFQ-1448-042 Al Shifa (masks 40, tomorrow) · RFQ-1448-039 Al Amal Dispensary (gauze 60, 2 days). Dashboard also uses RFQ-1448-031 (gloves, 4 new offers, best 2,280).

## 10. Compare (RFQ-1448-058, 69:9400) and awards
Full offers. Columns: gloves M / gauze / syringes / swabs / tape / saline. Rows give the per-product unit prices, then expiry · delivery · payment · totals.
| Provider | Unit prices | Nearest expiry | Delivery | Payment | Before VAT | VAT | Total |
|---|---|---|---|---|---|---|---|
| Gulf Medical Depot (★4.8, 126 fulfilled, Assistant pick) | 22.40 / 17.80 / 17.20 / 11.40 / 14.90 / 9.25 | 11/1449 (16 m) | 2 days · 3 Rajab | Net 30 | 14,860.00 | 2,229.00 | 17,089.00 |
| Al Waha (★4.6, 84, Cheapest on 2 items) | 23.00 / 18.20 / 17.00 / 12.10 / 13.90 / 9.50 | 08/1449 (13 m) | 3 days · 4 Rajab | Net 30 | 15,120.00 | 2,268.00 | 17,388.00 |
| Al Nukhba (★4.3, 41, Pay on delivery) | 23.90 / 19.00 / 17.80 / 12.00 / 14.50 / 9.25 | 02/1449 (7 m) | 5 days · 6 Rajab | Cash on delivery | 15,480.00 | 2,322.00 | 17,802.00 |
Partial: Al Shifa (5/6, missing tape, cheapest saline 9.20, 4 days, exp 05/1449) total with VAT 14,237 · Al Dawaa (4/6, missing swabs and tape, 2 days, 09/1449) 11,431. Last purchase total 15,652 → saving 792 (5.1%). (qty × unit ties for all three full offers.)
Award dialog: PO-1448-126 (new), Al Nakheel · 3 Rajab 1448, Net 30, 17,089.00, "tell the other providers" checkbox. Toast: PO-1448-126 · Gulf Medical Depot.
Awaiting tab: KPIs time to award 1.5 days, saving 8.4%, expected saving 3,342, awaiting 4 (2 past deadline). Rows: 058 Rajab consumables 6 products, 5 offers, best 14,860, 3 Rajab, saving 792 · 057 "IV fluids · 2 products", 2 offers, 2,720, 4 Rajab, 160 · 050 "Sterilisation supplies · 4 products", 3 offers, 9,860, 27 Jumada II, deadline passed, 540 · 048 "Blood pressure & diabetes meds · 3 products", 4 offers, 21,300, 26 Jumada II, deadline passed, 1,850.
Awarded tab (18; top provider Gulf 7 of 18; saved 12,640): 052 Clinic supplies · 5 products → Gulf ★4.8 of 4 offers, 28 Jumada II 1448 / "15 Dec 2026", PO-1448-121, saved 380 · 047 Gloves & masks · 3 → Al Waha, 20 Jumada II / "7 Dec 2026", PO-1448-114, 1,120 · 044 IV fluids · 2 → Gulf, 14 Jumada II / "1 Dec 2026", PO-1448-109, 610 · 039 Gauze & dressings · 4 → Al Shifa, 6 Jumada II / "23 Nov 2026", PO-1448-102, 2,040.

## 11. Purchase orders
| PO | Provider | Source | Lines summary | Date (expected / created) | Status EN / AR | Total with VAT | Frame |
|---|---|---|---|---|---|---|---|
| PO-1448-127 | Al Waha | Assistant reorder | gloves M 200 | 8 Rajab, delivers in 3 days | Draft مسودة | 4,968 | 78:7743 |
| PO-1448-126 | Gulf | RFQ-1448-058 | 6 products · 1,030 units | 3 Rajab, in 2 days | Awaiting provider بانتظار قبول المزوّد | 17,089 | 78:6092 |
| PO-1448-125 | Al Waha | Marketplace | 3 products · 670 units | 1 Rajab, today | On the way في الطريق (arrived 10:20 on Receiving) | 8,452.50 | 78:6092 |
| PO-1448-124 | Gulf | RFQ-1448-048 | BP & diabetes · 3 products | 6 Rajab | Over the limit فوق حد الاعتماد | 26,450 | 78:7743 |
| PO-1448-123 | Gulf | Assistant reorder | 2 products · 480 bags | 1 Rajab, today (SHP-77398) | On the way | 5,354.40 | 78:6092 |
| PO-1448-122 | Al Dawaa | Marketplace cart | Swabs & gauze · 2 | 4 Rajab, waiting 2 days | Awaiting approval | 3,312 | 78:7743 |
| PO-1448-121 | Gulf | RFQ-1448-052 | 5 products · 860 units | 2 Rajab, tomorrow | Preparing قيد التجهيز | 22,310 | 78:6092 |
| PO-1448-119 | Al Shifa | Marketplace | 4 products · 520 units | 5 Rajab, in 4 days | Accepted قبلها المزوّد | 11,960 | 78:6092 |
| PO-1448-118 | Gulf | — | 5 products · 740 units, GRN-1448-091 | 27 Jumada II, on time | Received مستلم | 15,640 | 78:8749 |
| PO-1448-116 | Al Waha | — | 3 products · 600 units, 20 mask boxes short | 24 Jumada II, 1 day late | Received short مستلم بنواقص | 7,820 | 78:8749 |
| PO-1448-112 | Al Shifa | — | 4 products · 410 units, invoice paid | 18 Jumada II | Closed مقفل | 9,215.75 | 78:8749 |
| PO-1448-110 | Al Nukhba | — | 2 products · 300 units, provider cancelled: no stock | 15 Jumada II | Cancelled ملغي | 4,140 | 78:8749 |
| PO-1448-131 / 132 | Gulf / Al Waha | Marketplace checkout | see §8 | 3 / 2 Rajab | (new) | 7,279.50 / 1,955.00 | 95:17995 |
Dashboard "Latest purchase orders" uses other data for the same ids: PO-121 Gulf gloves 20 cartons, in shipping, 2,450 · PO-120 Al Waha gauze & dressings 3 items, preparing, 1,980 · PO-118 **Al Noor Central Pharmacy** syringes 30 boxes, delivered today, 3,120 · PO-114 Gulf saline 120 bags, closed, 4,860.
Tab KPIs: in progress 7 (3 on the way), value 86,420, arriving today 2, on-time 94% · approval 3, value 34,730, limit 20,000, oldest 2 days (PO-122) · completed 42, 318,640, 94% (40/42), 3 with notes.
**PO-1448-125 detail** (78:12563): shipped 29 Jumada II 1448 3:10 PM, SHP-77412, arrives today before 4 PM. Lines: Nitrile gloves size L (100) NG-L-100 250 × 22.80 = 5,700, B-2612-0318, exp 08/1449 · Medical masks 3-ply (50) MS-3P-50 300 × 3.90 = 1,170, B-2611-0907, 05/1449 · Surgical caps (100) CP-SRG-100 120 × 4.00 = 480, B-2610-0221, 02/1450. 7,350.00 + 1,102.50 = 8,452.50. History: created by Reem Al Otaibi from the marketplace 26 Jumada II 12:45 PM → approved by Fahad Al Qahtani 26 Jumada II 1:20 PM → accepted 27 Jumada II 11:05 AM → preparing 28 Jumada II 9:40 AM → shipped 29 Jumada II 3:10 PM. Deliver to Al Nakheel · Main store, expected "1 Rajab 1448 · 18 Dec 2026", Net 30, invoice after receipt. Contact Khalid Al Shehri +966 55 214 7730, replies within an hour.
Approve dialog: PO-1448-124, 26,450.00, Al Nakheel · 6 Rajab, over the 20,000 limit → second approval by Fahad Al Qahtani (finance manager).

## 12. Receipts (GRN) & returns
Awaiting receipt (4, value 48,077; average receiving time 25 min; 3 discrepancies): PO-125 (SHP-77412, arrived 10:20 AM, "Arrived, receive it", 8,452.50) · PO-123 (SHP-77398, today before 4 PM, 5,354.40) · PO-121 (preparing, 22,310) · PO-119 (accepted, 11,960).
| GRN | Provider · PO | Lines | Date · by | Status | Value |
|---|---|---|---|---|---|
| GRN-1448-092 (new) | Al Waha · PO-125 | 650 good + 20 damaged masks; 3 batches to Al Nakheel | 01/07/1448 · Saad Al Dosari | (new) | 7,272.00 + 1,090.80 = 8,362.80 |
| GRN-1448-091 | Gulf · PO-118 | 5 products · 740 units, 5 batches | 27 Jumada II · Saad Al Dosari | Matched | 15,640 |
| GRN-1448-089 | Al Waha · PO-116 | 580 of 600, 20 mask boxes damaged | 24 Jumada II · Saad | Discrepancy | 7,730.30 |
| GRN-1448-087 | Al Shifa · PO-112 | 4 · 410 | 18 Jumada II · Noura Al Harbi | Matched | 9,215.75 |
| GRN-1448-085 | Al Nukhba · PO-108 | 260 of 300, 40 gauze boxes damaged | 12 Jumada II · Saad | Discrepancy | 5,246 |
Receipts KPIs: 38 receipts, 92% matched (35/38), 126 batches added, received value 289,410.
Receive form PO-125 lines (ordered / received / batch / expiry / condition): gloves L 250 / 250 / B-2612-0318 / 29/08/1449 / Good · masks 300 / 280 (Invalid) / B-2611-0907 / 15/05/1449 / Damaged · caps 120 / 120 / B-2610-0221 / 10/02/1450 / Good. Note: "Carton 4 is wet at the bottom…". Value = 250×22.80 + 280×3.90 + 120×4.00 = 7,272 (ties).
| Return | Provider | Item | Reason | Date · from | Status EN / AR | Value |
|---|---|---|---|---|---|---|
| RET-1448-015 (new) | Al Waha | masks 20 boxes | damaged on arrival | from GRN-092 | (new) | — |
| RET-1448-014 | Al Waha | masks 3-ply 20 | Damaged on arrival | 24 Jumada II · GRN-089 | Awaiting provider بانتظار المزوّد | 89.70 |
| RET-1448-013 | Al Nukhba | gauze 10×10 40 | Damaged batch B-2609-1102 | 12 Jumada II · GRN-085 | Provider agreed وافق المزوّد | 874 |
| RET-1448-012 | Gulf | saline 500 ml 120 bags | Near expiry, under 6 months | 8 Jumada II · GRN-081 | Credited رجع كرصيد | 1,352.40 |
| RET-1448-010 | Al Shifa | syringes 5 ml 30 | Wrong item, 3 ml arrived | 2 Jumada II · GRN-078 | Rejected رفضه المزوّد | 621 |
Returns KPIs: open 2, value 2,937 (4), credited 1,352, resolution 3 days. Return-sheet sample: GRN-1448-091 · Gulf, gauze 10×10 B-2612-0544, 15 of 150 received, Damaged, credit, 267.00 + 40.05 = 307.05. Dashboard: RET-1448-009 (provider offers to replace 12 cartons).

## 13. Sales orders
KPIs: new 2 (1 has 2 hours left), in progress 5 (1 ready to ship), sales 30 d 9,420 (+18%), average accept time 1.8 h (target under 4). Completed 41.
| SO | Buyer | Lines | Received/accepted · needed by | Status EN / AR | Total with VAT |
|---|---|---|---|---|---|
| SO-1448-074 | Al Shifa Medical Complex | swabs AS-100 60 × 17.50 = 1,050 (B-2611-0457, exp 03/1449) + gauze GZ-10-100 30 × 18.40 = 552 (B-2609-0233, exp 15 Shaban, sells first) | Today 9:40 AM · due 4 Rajab 1448 · reply before 1:40 PM | Awaiting your reply بانتظار قبولك | 1,602.00 + 240.30 = 1,842.30; batch cost 1,290.00; profit +312.00 |
| SO-1448-072 | Al Nukhba Medical Est. | adhesive bandages 40 (×17.00) | Yesterday 4:30 PM · 4 Rajab | 2 hours left to reply | 782.00 |
| SO-1448-070 | Al Dawaa Al Awal Pharmacy | gauze roll 24 (×24.00, B-2608-0129, exp 20 Shaban) | accepted yesterday 11:20 AM · arrives 2 Rajab | Ready to ship جاهز للشحن | 662.40 |
| SO-1448-069 | Al Riaya Dispensary | cannula + thermometer, 16 boxes | yesterday 2:05 PM · 3 Rajab | Preparing قيد التجهيز | 1,076.40 |
| SO-1448-068 | Al Shifa | adhesive bandages 30 | shipped 2 days ago · today (1 Rajab) | On the way في الطريق | 586.50 |
| SO-1448-067 | Al Basma Clinics | gauze roll 40 | shipped 2 days ago · today | On the way | 1,104.00 |
| SO-1448-071 | Al Shifa | sterile gauze 40 | delivered 29/06/1448 · 30-day terms | Delivered انسلّم | 846.40 |
| SO-1448-066 | Al Nukhba | sterile gauze 30 | delivered 25/06/1448 · invoice paid | Delivered | 634.80 |
| SO-1448-062 | Al Basma | sterile gauze 20 | delivered 22/06/1448 · paid | Delivered | 423.20 |
| SO-1448-058 | Al Riaya Dispensary | saline 500 ml 10 | declined 18/06/1448 · not enough stock | Declined مرفوض | 110.40 |
SO-074 detail: buyer Riyadh · Al Malaz, ordered 5 times before, last delivered 29/06/1448; deliver to Al Malaz branch by 4 Rajab, from Al Nakheel, own driver, 30-day terms. Decline reason sample "Not enough quantity". Ship sheet for SO-070: SHP-88214, own driver Fahad Al Anazi, ship 1 Rajab → arrives 2 Rajab, 2 cartons, note "The driver arrives between 9 AM and 12 noon". (The 5th in-progress order isn't shown.)
Dashboard "Latest sales orders" (other data again): SO-078 Al Shifa gloves 12 cartons, ready, 3,300 · SO-077 Al Dawaa gauze 40, ready, 1,120 · SO-074 **Riyadh Smile Dental** syringes 25, delivered today, 1,375 · SO-069 **Al Amal Dispensary** saline 80, late, 2,640.

## 14. Invoices & payments
KPIs: owed by buyers 1,364.40 (2 unpaid), overdue 518.00 (1, 10 days), owed to providers 14,421.00 (2, nearest due in 3 days), collected 30 d 2,178.00 (3 payments). Sales 38 · purchase 22 · payments 46.
Sales invoices:
| Invoice | Buyer | SO | Line | Issued | Due / paid | Status | Total |
|---|---|---|---|---|---|---|---|
| INV-1448-0318 | Al Shifa | SO-071 | gauze GZ-10-100 40 × 18.40 = 736.00, B-2609-0233, VAT 110.40 | 29/06/1448 | due 29/07/1448 | Due | 846.40 |
| INV-1448-0297 | Al Riaya Dispensary | SO-055 | medical masks 40 | 20/05/1448 | was due 20/06/1448 | 10 days overdue | 518.00 |
| INV-1448-0312 | Al Nukhba | SO-066 | gauze 30 | 25/06/1448 | paid 25/06/1448 | Paid | 634.80 |
| INV-1448-0305 | Al Basma | SO-062 | gauze 20 | 22/06/1448 | paid 22/06/1448 | Paid | 423.20 |
INV-0318: reported to ZATCA 29/06/1448 4:12 PM; supply date 29/06/1448, 30-day terms, 28 days left. Send channels: WhatsApp 0551234567 sent 29/06/1448 · Email accounts@alshifa.sa opened 30/06/1448 · SMS not sent · Printed copy (option). Record payment sample: 846.40, bank transfer, 1 Rajab 1448, TRX-55102 → invoice paid; stats become owed 518.00, collected 3,024.40 from 4 payments (log).
Purchase invoices:
| Invoice | Provider | PO | Summary | Received | Due / paid | Status | Total |
|---|---|---|---|---|---|---|---|
| WH-INV-20931 | Al Waha | PO-125 | gloves, masks and caps; pay sheet 10,640.00 + 1,596.00 | 1/07/1448 | due 1/08/1448 | Awaiting payment | 12,236.00 |
| NV-77804 | Nova Medical Co. | PO-121 | alcohol swabs 100 | 4/06/1448 | due 4/07/1448 | Due in 3 days | 2,185.00 |
| RM-3318 | Al Riaya Medical Trading | PO-118 | sterile gauze 120 | 20/05/1448 | paid 20/06/1448 | Paid | 3,450.00 |
| WH-INV-20544 | Al Waha | PO-109 | nitrile gloves 200 | 12/05/1448 | paid 10/06/1448 | Paid | 5,060.00 |
Pay sheet: bank transfer (selected) / company mada card; from ····4821; 12,236.00 on 1 Rajab 1448 → row "Transfer in progress «قيد التحويل»", owed becomes 2,185.00.
Payments:
| Payment | Party | Method | For | Date | Dir | Amount |
|---|---|---|---|---|---|---|
| PAY-1448-0141 | Al Nukhba | Bank transfer | INV-1448-0312 | 25/06/1448 10:15 AM | in | +634.80 |
| PAY-1448-0138 | Al Basma | mada card | INV-1448-0305 | 22/06/1448 1:40 PM | in | +423.20 |
| PAY-1448-0136 | Al Riaya Medical Trading | Bank transfer | RM-3318 | 20/06/1448 11:05 AM | out | −3,450.00 |
| PAY-1448-0131 | Al Shifa | Bank transfer | INV-1448-0288 | 16/06/1448 9:30 AM | in | +1,120.00 |
(634.80 + 423.20 + 1,120.00 = 2,178.00, which ties to the "collected" KPI.)

## 15. Reports (period: last 6 months = Muharram to Jumada II 1448)
- **P&L** (hard numbers): sales 52,380 (+12%), cost 44,910 (85.7%), gross profit 7,470 (14.3%), expiry losses 1,860 (3 batches). 24 products. Bar (profit, SAR thousand): gloves 1,707 · swabs 1,435 · masks 1,272 · gauze 992 · bandages 815. Donut: gloves & masks 43%, swabs & antiseptics 26%, gauze & dressings 24%, measuring devices 7% (loss on thermometers). Rows: NG-L-100 gloves L sales 18,600.00 / cost 16,893.00 / 850 boxes / 4 batches / 9.2% / +1,707.00 · AS-100 swabs 9,850.00 / 8,415.00 / 560 / 3 / 14.6% / +1,435.00 · MS-3P-50 masks 11,240.00 / 9,968.00 / 780 / 3 / 11.3% / +1,272.00 · GZ-10-100 gauze 8,402.00 / 7,410.00 / 390 / 4 / 11.8% / +992.00. Only the gauze row can be derived from batch-level data (below).
- **Gauze by batch** (134:31995), derivable: B-2602-0071 received 10/01/1448, 100 sold @22.10, cost 19 → +310 · B-2604-0112 22/02/1448, 120 @23.00 → +480 · B-2606-0188 05/04/1448, 80 @22.20 → +256 · B-2609-0233 exp 15/08/1448, 90 of 180 listed @18.40 → −54 · B-2609-0251 exp 02/11/1448, 0 sold, 180 in stock → 0. Sum: 390 boxes, sales 8,402.00 (average 21.54), cost 7,410.00, profit 992.00 (11.8%). The batch rows tie to the totals.
- **Stock ageing** (hard): value 1,284,000 (186 products in 3 branches), average age 64 days, over 6 months 98,000 (7.6%), 14 slow movers. Donut 40/34/18/8%. Rows: BP-DG-01 B-2512-0044 received 03/12/1447, 205 d, last sale 74 d ago, Not moving راكد, 3,780.00 · SG-75 B-2601-0215 02/01/1448, 176 d, 63 d, Not moving, 3,180.00 · AB-100 B-2603-0219 08/03/1448, 121 d, 9 d, Slow بطيء, 2,820.00 · CN-22 B-2607-0381 08/04/1448, 92 d, 5 d, Slow, 2,190.00.
- **Expiry losses**: losses 1,860 (derivable: 40 cartons × 24.50 = 980 + 20 × 23 = 460 + 30 × 14 = 420), saved with deals 3,366 (= 3,420 − 54), expiring within 90 days 21,640 (7 batches), losses 3.6% of sales (1,860 / 52,380 = 3.55%). Donut Rajab 18 / Shaban 37 / Ramadan 45%; 3,850 expires this month. Rows: SL-500 saline B-2511-0090 expired 28/04/1448 −980 · ST-BAG-200 B-2512-0130 09/05/1448 −460 · LG-M-100 B-2510-0412 14/02/1448 −420 · GZ-10-100 B-2609-0233 expires 15/08/1448, 90 boxes, discounted −54.
- Export dialog sample: P&L by product, Formal PDF A4, 1 Muharram 1448 to 29 Jumada II 1448, all branches.

## 16. Smart assistant
KPIs: open 18 (+6 new today), expected profit if applied 9,840 (+12%), avoidable loss 23,850 (14 batches), acceptance rate 72% (+8%). Filter counts: All 18 · List 6 · Reorder 4 · Near expiry 8.
| # | Type | Title | Product · batch · branch | Key numbers | Confidence | Why (short) |
|---|---|---|---|---|---|---|
| 1 | List | List 380 boxes of alcohol swabs | swabs (200) · B-2611-0290 · Al Nakheel | 380 @ 17.50, +2,090 | High | 610 boxes, 102 d cover vs 30 target; market sold 900, 300 available |
| 2 | Reorder | Reorder 160 boxes of 5 ml syringes | syringes · 38 in stock · Al Nakheel | 160, cost 2,880, lasts 9 d | High | 4/day, 14-day lead, covers 30 + 7 safety |
| 3 | Sell first | Sell batch B-2607-0381 first | IV cannula · 36 · Al Olaya | 36, expires in 38 d, 72.00 | High | "newer batch of the same product (B-2611-0412) expires in 140 days" |
| 4 | Drop price | Drop gauze price by 20% | gauze · 180 · Al Nakheel · B-2609-0233 | new 18.40; if sold −108; if not −3,420 | Medium | expires in 15 d at 6/day → 90 left; 0.60 under cost |
| 5 | List | List 40 digital thermometers | thermometer · B-2611-0533 · Al Nakheel | 40 units @ 45.00, +520 | Medium | surplus 83, market asked 40 |
| 6 | Reorder | Reorder 150 boxes of surgical masks | masks · 64 in stock · Al Olaya | 150, cost 1,950, lasts 13 d | High | 5/day, lead 14 d |
| 7 | Drop price | Drop adhesive bandage price by 15% | bandages · 75 · Al Olaya · B-2609-0310 | new 17.00, +150, expires in 22 d | Medium | below median 18.50, above cost 15.00 |
| 8 | Sell first | Sell batch B-2608-0129 first | gauze roll · 90 · Al Nakheel | 90, expires in 52 d, 24.00 | Low | low sales (1/day) |
Math sheet (card 1): own daily 30 d 6, 90 d 5.4, trend +11%; market sold 900, available 300, median 18.20; 610 − 180 (30 × 6) − 42 (7 d safety) = 388 surplus → 380 (20-box cartons); batch cost 12.00, floor (cost + 15% margin) 13.80, ceiling 18.20, suggested 17.50; +2,090; High. Edit dialog: 300 @ 18.00 → +1,800, 310 left (max 388). Dismiss reason "I have another plan for this stock". Accepted toast: 380 boxes listed, count → 17.
Product analysis (48 products; columns daily 30 d / 90 d / cover / status / recommendation) is in §4.
History (64 in 30 days):
| Recommendation | Branch · batch | By | Outcome | Date | Impact |
|---|---|---|---|---|---|
| List 200 boxes of nitrile gloves M | Al Olaya · B-2612-0077 | Reem Al Otaibi | Accepted | 29 Jumada II 11:20 AM | +1,100 |
| Reorder 300 boxes of sterile gauze | Al Nakheel | Fahad Al Dosari | Edited (changed to 250) | 28 Jumada II 9:05 AM | RFQ-1448-052 |
| Drop medical alcohol 70% by 10% | Al Olaya · B-2606-0044 | Reem | Dismissed | 27 Jumada II 2:40 PM | — |
| Sell batch B-2605-0117 first | Al Nakheel · gauze | Assistant | Expired (timed out) | 25 Jumada II 6:00 AM | −760 |
| List 120 thermometers | Al Nakheel · B-2611-0533 | Reem | Accepted | 22 Jumada II 10:15 AM | +780 |
| Reorder 500 boxes of nitrile gloves M | Al Olaya | Fahad Al Dosari | Accepted | 20 Jumada II 8:30 AM | RFQ-1448-047 |
| List 60 bags of saline | Al Olaya · B-2610-0402 | Reem | Edited (changed to 40) | 18 Jumada II 1:50 PM | +210 |
| Drop medical tape price by 10% | Al Nakheel · B-2610-0377 | Reem | Dismissed | 15 Jumada II 12:05 PM | — |
Dashboard top 3: gloves M B-2611-0412 · 2,400 boxes → List 600 @ 27.50, +3,900 (46 days of surplus cover) · gauze B-2609-0233 → drop 20%, list 180, −540 · syringes → reorder 300, SAR 4,350.
Thresholds (151:13463): target cover 30 d · lead time 3 d · safety stock 7 d · near-expiry window 90 d · minimum margin 8% · maximum near-expiry discount 25% · auto-approve POs under 20,000 · assistant drafts listings = on · near-expiry alerts by notification, email and WhatsApp. Formula: Surplus = stock − (cover days × average daily sales) − safety stock; list up to market demand, FEFO.

## 17. Notifications (161:7935 / 155:2900): 9, 5 new; sidebar badge 5
| # | Group | Type (tab) | EN | AR | Time | New |
|---|---|---|---|---|---|---|
| 1 | Today | Orders | Purchase order PO-1448-0212 shipped — Al Waha Supply shipped 12 items; they reach Al Nakheel tomorrow. | أمر الشراء PO-1448-0212 انشحن — شركة الواحة للتوريد شحنت 12 صنف، ويوصل فرع النخيل بكرة. | 20 min ago | yes |
| 2 | Today | Orders | New sales order SO-1448-0087 — Al Shifa Pharmacy ordered 40 boxes of Paracetamol 500 mg. | طلب بيع جديد SO-1448-0087 — صيدلية الشفاء طلبت 40 علبة باراسيتامول 500 ملغ. | 1 h ago | yes |
| 3 | Today | Stock & expiry | A batch is nearing expiry — Amoxicillin 500 mg · batch B2207 expires in 45 days; 120 boxes left. | تشغيلة قربت تنتهي — أموكسيسيلين 500 ملغ · التشغيلة B2207 … | 3 h ago | yes |
| 4 | Today | Payments | Payment received — Al Shifa Pharmacy paid SAR 4,860.00 for INV-1448-0312. | وصلتك دفعة — صيدلية الشفاء دفعت 4,860.00 ر.س لفاتورة INV-1448-0312 | 5 h ago | yes |
| 5 | Yesterday | Stock & expiry | The assistant suggests a reorder — Omeprazole 20 mg covers only 6 days. Suggested 300 boxes. | المساعد يقترح تعيد الطلب — أوميبرازول 20 ملغ … | Yesterday 6:40 PM | yes |
| 6 | Yesterday | Orders | New quote on RFQ-1448-0031 — Al Nada Medical Store offered SAR 18.50 a box, 6% under market average. | عرض سعر جديد على RFQ-1448-0031 — مستودع الندى الطبي … | Yesterday 2:15 PM | no |
| 7 | Yesterday | Payments | Invoice 10 days overdue — Al Rahma Clinic hasn't paid INV-1448-0298 (SAR 518.00). | فاتورة متأخرة 10 أيام — مستوصف الرحمة … | Yesterday 9:05 AM | no |
| 8 | This week | Stock & expiry | Low stock at Al Olaya — Sterile gauze is down to 14 boxes, enough for 3 days. | مخزون منخفض في فرع العليا — شاش طبي معقّم باقي منه 14 علبة … | Sun 11:30 AM | no |
| 9 | This week | Payments | Provider invoice due in 3 days — Al Waha Supply · SAR 12,400.00 | فاتورة مزوّد تستحق بعد 3 أيام — شركة الواحة للتوريد · 12,400.00 | Sat 4:00 PM | no |
(The "New" flags are inferred: 5 new = the 4 from today plus the first one from yesterday, per the "5 new of 9" header. Which rows carry the badge in the Yesterday group isn't certain.) Link targets: not wired in Figma (cross-page). Use PO / SO / batch / invoice / RFQ detail per type.
Channels: in-app always on · WhatsApp 0554187721, urgent only, on · SMS off · email daily summary at 8 AM, on · quiet hours 10 PM to 7 AM.

## 18. Help (161:14475, 161:16155, 161:20380)
Topics (6), with article counts: Getting started 6 · Buying and RFQs 9 · Receiving and returns 7 · Selling and listings 8 · Stock and the smart assistant 11 · Invoices and payments 8. Popular chips: Receiving a shipment · Adding a batch · Overdue invoice · Adding a user. Top questions: How do I receive a shipment and match it to the PO? (answer shown) · Why does the assistant suggest less than market demand? · How do I add a new batch with its expiry date? · When do I get paid for an order I sold? Contact: WhatsApp 0533 210 400 (replies within 10 min) · phone 920 001 234 · support@nabdisupply.sa · Sunday to Thursday 8 AM to 10 PM. Tickets: TCK-0142 "Short shipment from Al Waha", In progress, last reply 2 h ago · TCK-0137 "Changing the IBAN", Resolved, closed yesterday. Article: "how the assistant works out the suggested quantity" (Omeprazole example 900 − 740 = 160; market asked 400). Ticket sheet sample: topic Receiving and returns, order PO-1448-0212, reply via WhatsApp 0554187721 + email purchasing@alrayhan-pharma.sa.

## 19. Dashboard
Overview: alerts (3 batches expire within 30 days, worth 8,420 · B-2605-0117 expired yesterday · 4 new offers on RFQ-1448-031). KPIs: stock value 1,284,560 (+4.2%) · listed on market 186,420 (+12%) · sales this month 342,180 (+8.6%) · net profit 61,940 (+5.1%, margin 18.1%) · near-expiry 23,850 (14 batches) · open RFQs 7 (3 with new offers). Sales chart Muharram to Jumada II; Jumada II 342,180, best month this year (the other month values come from the chart shape and can't be read as text). Stock donut 1,284 K: in stock 72% · listed 15% · reserved 11% · near expiry 2%.
Purchasing: RFQs in pricing 4 (11 offers) · in shipping 2 (1 arrives tomorrow) · purchases this month 214,630 (+6.4%) · savings 12,840 (5.6% vs median). Decisions: 3 offers awaiting approval (RFQ-031, best 2,280) · PO-118 arrived 10:40 AM · RET-1448-009. Stock alerts: 17 below reorder point (syringes 38/120/9 d, masks 64/200/6 d, saline 140/300/11 d).
Sales: sales value 342,180 · win rate 38% (+4 pts) · fill rate 96% · preparation time 1.4 days (target 2). Shipping: ready 2 (SO-077, SO-078), shipped 5 (SO-074 delivered today), late 1 (SO-069).

---

## Inconsistencies (Figma vs Figma). The coder decides; recommended choice in brackets
1. **Today / Gregorian.** Relative dates in every module put today at **1 Rajab 1448 (10 Dec 2026)**, but the brief says 28 Jumada II (8 Dec). The Gregorian twins shown are wrong for Umm al-Qura: Compare Awarded has 28 Jumada II = "15 Dec 2026", 20 Jumada II = "7 Dec", 14 Jumada II = "1 Dec", 6 Jumada II = "23 Nov" (each 7 days late), and PO-125 has 1 Rajab = "18 Dec 2026" (real: 10 Dec). [Use today = 1 Rajab 1448 and compute Gregorian from Umm al-Qura.]
2. **Product codes and names differ by module.** Stock uses NS-GLV-M100 / NS-GZE-1010 / NS-ALC-200 / NS-CAN-22G / NS-THM-02 / NS-BPM-01. Elsewhere the same products are NG-M-100 (Analysis/RFQ/Market), GZ-10-100, AS-100 (also "Alcohol swabs (100 pcs)" vs "(200 pcs)"), CN-22G / CN-22, TH-DGT, BP-DG-01, BD-100 / AB-100 (bandages), MS-3P-50 vs NS-MSK-3P50. [Pick one code per product and keep the others as aliases.]
3. **Alcohol swabs batch.** Stock: B-2611-0290, 250 boxes, cost 8.00, price 10.50, 22 Dhu al-Qadah 1448, Reserved. Assistant card: the same batch, but stock 610, cost 12.00, list at 17.50. Listings/SO-074 list batch **B-2611-0457** (exp 03/1449, cost 12.00). The product total is 610 boxes in 3 batches, and only one of those batches is visible.
4. **Gauze B-2609-0233.** Expiry is **16 Rajab 1448** in Stock, Dashboard and Assistant ("in 15 days") but **15 Shaban 1448** in Listings, SO-074, INV-0318 and Reports (15/08/1448, "in 45 days"; it's actually 44). Qty: 180 in Stock vs the listing's "first batch 120 + B-2609-0251 60 = 180". Reports show B-2609-0251 with 180 in stock, expiring 02/11/1448 (listing: 60, 22 Shaban). Loss if sold: Assistant −108 vs Dashboard −540 vs listing −54 so far. Stock's gauze product total of 420 boxes / 2 batches doesn't tie to the batches shown (40 + 180).
5. **Nitrile gloves M.** Products tab: 2,400 boxes; the batch rows give 800 + 1,000 + 600 = 2,400, but the value is 57,840 vs 58,140 from the rows. Product page: 1,840 boxes in 4 batches, with B-2610-0156 at 640 boxes, cost 22.50, price 29.00, 23 Shaban, and the new B-2611-0233 / B-2612-0091; Batches tab has B-2610-0156 at 800 boxes, 24.10, 27.50, 11 Ramadan. Market product page says "your stock 380 boxes, lasts 9 days". Dashboard: list 600 @ 27.50 = +3,900, but 600 × (27.50 − 24.10) = 2,040. Analysis says "List 280". B-2611-0412 is our batch in Stock (exp 22 Dhu al-Qadah 1448) and is also Gulf's offered batch (exp 11/1449) in Market, and our batch in the submit-offer sheet with exp 11/1449. Assistant card 3 calls it "a newer batch of the same product" as the cannula.
6. **Lead time.** Settings: 3 days. Assistant cards and the product page: 14-day lead time. **Min margin**: Settings 8%, but the math sheet and listing use a floor of cost + 15% (13.80). Gauze "lowest allowed 15.20" = cost − 20%, which is not cost + margin. **Daily use** for swabs: 6/day (math) vs "3 boxes a day … 76 days" (New listing).
7. **Unit prices clash across modules.** Syringes: batch cost 40.00 / price 48.00 vs RFQ last price 18.00, market 16.80, assistant reorder 160 = 2,880 (18.00); Dashboard reorder 300 = 4,350 (14.50). Masks: batch cost 18.00 / price 22.00 vs PO-125 3.90/box, market from 3.90, listing 4.20, **cart 18.50/box**; assistant 150 = 1,950 (13.00). Gauze in cart: Al Waha 34.00/box vs market from 17.80. Saline: stock cost 13.00 vs RFQ last 9.80, market 9.20, expiry report 24.50 per carton. Masks days left: 6 (Dashboard) vs 13 (Assistant).
8. **PO-1448-125 totals.** PO detail and Receiving give 7,350.00 + VAT = **8,452.50** (gloves L 22.80, masks 3.90, caps 4.00; received value 8,362.80). Purchase invoice WH-INV-20931, the pay sheet and Providers › Al Waha give **10,640.00 + 1,596.00 = 12,236.00** (the log says 250 × 22.00 + 280 × 14.50 + 120 × 9.00). Notification #9 says Al Waha 12,400.00. The Al Waha 21,920 total relies on 12,236.
9. **PO and RFQ ids reused with different content.**
   - PO-118: Gulf, 5 products, 15,640 (PO/GRN) vs Al Noor Central Pharmacy syringes 3,120 (Dashboard) vs RM-3318 from Al Riaya Trading, 3,450 (Invoices; Providers say Al Riaya's last order is PO-118) vs incoming RFQ-041 "awarded to you, PO-1448-118" (a sale).
   - PO-121: Gulf 22,310, 5 products, from RFQ-052 vs Dashboard gloves 20 cartons 2,450 vs NV-77804 Nova swabs 2,185 (Nova "last order PO-121").
   - PO-114: Gulf saline 4,860 (Dashboard) vs Al Waha thermometers +120 (Movements) vs Al Waha from RFQ-047 (Compare).
   - PO-109: Al Waha gloves 5,060 (Invoices/Providers) vs Gulf from RFQ-044 (Compare).
   - PO-126 shows 1,030 units, but the RFQ-058 lines sum to 990.
   - RFQ-052: "Sterile gauze · 1 product · 4,180" (My RFQs) vs "Clinic supplies · 5 products" (Compare) vs PO-121 with 5 products / 22,310.
   - RFQ-057: syringes, 1 product (My RFQs) vs "IV fluids · 2 products" (Compare).
   - RFQ-050: IV fluids, 3 products vs "Sterilisation supplies · 4 products".
   - RFQ-047: gloves M, 1 product vs "Gloves & masks · 3 products".
   - RFQ-044: mine, closed, not awarded vs awarded to Gulf with PO-109 (Compare) vs an incoming RFQ from Riyadh Smile Dental (Dashboard).
   - RFQ-039: awarded Al Shifa PO-102 vs incoming from Al Amal Dispensary (Dashboard).
   - RFQ-1448-031 (Dashboard) and RFQ-1448-0031 (Notification) use other formats and aren't in the RFQ lists.
   - New RFQ "Estimated total 13,433" doesn't match its lines (4 × target price = 11,108).
10. **Sales order ids.**
   - SO-074 is Al Shifa swabs + gauze 1,842.30 (Sales; the frame says "today"), but Dashboard has it as Riyadh Smile Dental syringes 1,375, delivered today, and Movements has a cannula sale −14 to Riyadh Smile Dental.
   - SO-069 is Al Riaya Dispensary, cannula + thermometer (Sales) vs Al Amal Dispensary saline 2,640, late (Dashboard).
   - SO-077 and SO-078: Dashboard gives gauze 40 / gloves 12 cartons, but Movements gives gloves −120 / swabs reserved 250.
   - Notifications: SO-1448-0087 Paracetamol from "Al Shifa Pharmacy".
11. **Notifications use off-model data.** Medicines (Paracetamol, Amoxicillin B2207, Omeprazole), PO-1448-0212, 4-digit SO/RFQ ids, "Al Waha Supply" «شركة الواحة للتوريد», "Al Shifa Pharmacy", Al Nada Medical Store, Al Rahma Clinic INV-1448-0298 (the real overdue invoice is INV-0297 from Al Riaya Dispensary, 518.00), and payment 4,860.00 for INV-0312 (the real one is 634.80 from Al Nukhba). [Re-point the seed to real records, keeping the type / time / read state.]
12. **Scale of sales and stock figures.** Dashboard: sales this month 342,180, listed on market 186,420, net profit 61,940. Listings/Sales: sales over 30 days 9,420 and listed value 24,860. Reports: 6-month sales 52,380 (matches Providers). Stock value: 1,284,560 (Stock/Dashboard) vs 1,284,000 (Reports/Settings, = branch sum). Product counts: 48 products / 126 batches "in 2 branches" (Stock) vs 186 products in 3 branches (Reports) vs 24 products in P&L. Near-expiry: 23,850 / 14 batches (Stock, Assistant) vs 21,640 / 7 batches within 90 days (Reports). Expired batches in Stock (gauze 760, alcohol 156, depressors 81) don't appear in Reports' expiry losses (saline, bags, latex). Ageing has the cannula B-2607-0381 at value 2,190, but 36 × 60 = 2,160.
13. **Org identity.** The Settings VAT / CR are 310563278900003 / 1010563278. The invoice seller card shows 310245873600003 / 1010458721 and the name "Al Rayhan Pharmacy".
14. **People and contacts.** Al Waha's contact is Khalid Al Shehri +966 55 214 7730 on PO-125 but Fahad Al Shammari 0551234567 in Providers. 0551234567 is also Al Shifa's WhatsApp on INV-0318. Al Olaya's manager Majed Al Harbi is listed as invite pending / never signed in. Fahad Al Qahtani (finance manager) and Fahad Al Dosari aren't among the 4 visible users.
15. **Ratings.** Al Waha is ★4.7 (Providers) vs ★4.6 (Compare/PO/Market); Gulf is ★4.6 (Providers) vs ★4.8 (Compare/Market).
16. **Other.**
   - Gauze roll B-2608-0129 expiry: 23 Shaban (Stock) vs 20 Shaban (ship sheet).
   - Listing cannula shows 36 listed, 8 sold, 28 left, while Stock still shows 36 boxes in the batch.
   - INV-0297 is 518.00 for 40 masks (450.43 before VAT, 11.26/box), which doesn't match the mask prices (3.90 to 4.20).
   - GRN-091 gauze: 150 received vs the "Bought before" last price of 18.20 vs RFQ 17.80.
   - Delivery date for the Compare award: 3 Rajab (dialog) vs RFQ "deliver by 10 Rajab".
   - Dashboard Sales AR uses the formal «تم الشحن» (copy rule).

Couldn't read: chart point values (they're shapes), the hidden rows on pages 2+ of every table (only the counts are known), the other 8 users, and the module switch states for Al Nakheel and Al Olaya.
