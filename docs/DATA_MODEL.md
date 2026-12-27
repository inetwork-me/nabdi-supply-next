# Nabdi Supply · data model (Wave 1)

The JSON store (`src/lib/server/store.js`) keeps one file per collection: seed data in `data/seed/<name>.json`, a working copy in `data/db/` (gitignored). Every value comes from the approved Figma frames listed in `docs/WAVE1_SEED_MAP.md`. Where frames disagree, the decisions in §3 apply.

## 1. Conventions
- **Money** is an integer number of **halalas** (SAR × 100) in every field ending `…Halalas`, or named `cost`, `price`, `total`, `amount`, `subtotal`, `vat`. Display uses `formatMoney` from `src/lib/money.js`.
- **Dates** are ISO Gregorian strings (`2026-12-25`), computed from the Hijri date the frame shows with `fromHijri` in `src/lib/dates.js`. Figma's Gregorian twins are never copied, because several are wrong (§3.1). **Datetimes** are ISO with `+03:00`.
- **App today** is `settings.today = "2026-12-10"` (1 Rajab 1448). Every relative date in the frames ("in 15 days", "expired yesterday", "Today") resolves to that date. `FIXTURE_TODAY` in dates.js stays for the DS showcase only.
- **Bilingual text** is stored as `{ ar, en }`, copied word for word from the AR and EN frames.
- **IDs** are stable strings. Document numbers are shown as they are stored and stay LTR:
  - `PO-1448-125`, `SO-1448-074`, `RFQ-1448-058` (3 digits)
  - `INV-1448-0318` (4 digits)
  - `GRN-1448-087`, `RET-1448-009`
  - batches `B-2611-0290`
  - tickets `TCK-0142`
  - provider invoices keep the provider's own number (`WH-INV-20931`)

  Entity ids that are never shown use a slug: `prd-gloves-m`, `prv-al-waha`, `u-reem`, `br-nakheel`.
- **References** point at ids (`productId`, `batchId`, `providerId`, `poId`, …). The seed tests check that every reference resolves.
- **Aggregates are derived, never stored:** product stock, batch counts, stock value, totals, counts, ratings averages and the 6-month totals. The UI shows what the records add up to. Two exceptions are stored as `periodStats` (§2), and only for months before the seeded documents begin.
- **Ownership rule:** each kind of record is owned by one module, and that module's frames win:
  - batches and quantities: **Stock**
  - our listings: **Listings**
  - other providers' offers and market prices: **Marketplace / RFQ offers**
  - POs: **Purchase orders**
  - GRNs and returns: **Receiving**
  - SOs: **Sales orders**
  - invoices: **Invoices**
  - providers: **Providers**
  - org, users, thresholds: **Settings**

  Dashboard, Movements, Notifications and Reports only point at those records. When one of them shows different content under the same id, it gets re-pointed to the real record of the same type.
- **Detail frame > list frame > other module.** When two lists in the owning module give one id different content, the version with more corroborating frames keeps the id. The other version keeps its row under the next free number, so both stories survive.

## 2. Collections
| Collection | Key fields |
|---|---|
| `org` (object) | id, name{ar,en}, shortName{ar,en}, type{ar,en}, cr, vatNo, city, nationalAddress, address{ar,en}, mobile, whatsapp, purchasingEmail, onNabdiSince (Hijri year), documents{printLogo, hijriFirst}, bank{iban, holder, payoutLabel}, invoicePrefix, nextInvoiceNo, paymentMethods{bankTransfer, card, cardSettlementDays, termsDays, termsLimitHalalas, pricesIncludeVat, eInvoiceQr}, creditAvailableHalalas, branches[{id, name{ar,en}, shortName{ar,en}, area{ar,en}, managerId, isMain, status, sell (bool), modules{<key>:false when off}}] |
| `users` | id, name{ar,en}, initials{ar,en}, title{ar,en}, roleId, branchIds[] or "all", status (active / invited), mobile, email, lastSignInAt |
| `roles` | id, name{ar,en}, permissions{ar,en}, modules ("*" or [keys]), poLimitHalalas? |
| `settings` (object) | currentUserId, currentBranchId, today, now ("10:40", where the demo clock starts), clockAt (the last stamp handed out; absent in the seed — see domain/clock.js: writes get the live Riyadh time when later, else +1 min, so the newest write is always newest and the display "now" follows it), thresholds{targetCoverDays 30, leadTimeDays 3, safetyStockDays 7, nearExpiryWindowDays 90, minMarginPct 8, maxNearExpiryDiscountPct 25, autoApprovePoUnderHalalas 2000000, assistantDraftsListings true, nearExpiryAlerts{inApp, email, whatsapp}}, notifications{inApp, whatsapp{on, number, urgentOnly}, sms, email{on, dailyAt "08:00"}, quietHours{from "22:00", to "07:00"}} |
| `providers` | id, name{ar,en}, type{ar,en}, city{ar,en}, relations[] (`supplier`, `buyer`, `directory`), status (preferred / active / under-watch / late-payer / verified / in-review / regular), verified, rating, ratingsCount, onTimePct, ordersFulfilled, payDays, deliveryDays, coversMyProducts, cr, vatNo, contact{name{ar,en}, title, phone, email, whatsapp}, criteria{onTime, quality, prices, response} |
| `products` | id, code (canonical), aliases[], name{ar,en}, category{ar,en}, unit{ar,en}, packSize, cartonSize, leadTimeDays?, minMarginPct?, reorderPoint?, avgDaily30, avgDaily90, trendPct, marketMedianHalalas?, image? (v1.6: `{ id, name, type, size, width, height }` of the copy kept in the browser's IndexedDB, or null/absent → the shared placeholder `public/images/products/placeholder.webp`; listings, offers, cart and order lines read it through `productId`, never copy it), status hint (`listed`, `reorder`, …, used only when not derivable) |
| `batches` | id, productId, branchId, qtyOnHand, qtyReserved, costHalalas, priceHalalas, dealPriceHalalas?, expiry (ISO or null), receivedAt, grnId?, providerId?, status (`in-stock`, `listed`, `reserved`, `near-expiry`, `expired`, `written-off`) |
| `movements` | id, at, type (`receive`, `sale`, `reserve`, `transfer`, `adjust`, `write-off`, `return`), productId, batchId, branchId, qty (signed), ref{type, id}, byUserId |
| `listings` | id, productId, batchIds[], branchId, qtyListed, priceHalalas, minPriceHalalas, status (`active`, `paused`, `ended`, `draft`), channel, startedAt, endsAt?, views, createdBy (`user` / `assistant`) |
| `marketOffers` | id, providerId, productId, batchNo?, expiry?, priceHalalas, wasPriceHalalas?, isDeal, minQty, available, deliveryDays, boughtBefore (bool), lastPriceHalalas? |
| `cart` (object) | lines[{offerId, qty}], deliveryBranchId, paymentMethod |
| `rfqs` | id, direction (`mine` / `incoming`), title{ar,en}, buyerProviderId? (incoming), lines[{productId, qty, targetPriceHalalas?}], status, myStatus? (incoming: `awaiting`, `submitted`, `won`, `lost`), deliverBy, sentAt, closesAt, invitedProviderIds[], awardedOfferId?, poId? |
| `rfqOffers` | id, rfqId, providerId (ours = `org`), lines[{productId, qty, priceHalalas, batchNo?, expiry?}], deliveryDays, validUntil, note, status (`received`, `awarded`, `declined`, `submitted`) |
| `purchaseOrders` | id, providerId, rfqId?, branchId, title{ar,en}, lines[{productId, qty, priceHalalas}], status (`draft`, `pending-approval`, `approved`, `accepted`, `preparing`, `shipped`, `delivered`, `closed`, `cancelled`), approvals[{userId, at, decision}], createdAt, expectedAt, deliveredAt?, invoiceId?, source (`rfq` / `market` / `assistant` / `manual`) |
| `receipts` | id (GRN-…), poId, branchId, receivedAt, byUserId, lines[{productId, qtyOrdered, qtyReceived, batchId, expiry, issue?}], status |
| `returns` | id (RET-…), poId, grnId?, providerId, lines[{productId, batchId, qty, reason{ar,en}}], status, createdAt |
| `salesOrders` | id, buyerProviderId, branchId, lines[{productId, batchId, qty, priceHalalas}], status (`new`, `accepted`, `preparing`, `shipped`, `delivered`, `declined`, `cancelled`), createdAt, dueAt, shipping{method, driver?, trackingNo?}, rfqId?, invoiceId? |
| `invoices` | id, kind (`sales` / `purchase`), number (ours or the provider's), counterpartyId, orderRef{type, id}, issuedAt, dueAt, lines[{productId, qty, priceHalalas}], subtotal, vat, total, status (`draft`, `sent`, `paid`, `partly-paid`, `overdue`, `awaiting-payment`) |
| `payments` | id, invoiceId, direction (`in` / `out`), amount, method, at, ref |
| `recommendations` | id, type (`list`, `reorder`, `sell-first`, `drop-price`, `write-off`), productId, batchId?, branchId, title{ar,en}, action{qty, priceHalalas?, discountPct?, costHalalas?}, effect{profitHalalas, lossIfUnsoldHalalas?}, confidence (`high`, `medium`, `low`), why[{ar,en}], inputs{…numbers the math sheet shows}, status (`open`, `accepted`, `edited`, `dismissed`, `expired`), createdAt, decidedAt?, decidedBy?, outcome{…}? |
| `assistantHistory` | (folded into `recommendations` with status ≠ open) |
| `notifications` | id, at, type (`orders`, `stock`, `payments`), kind (`po-shipped`, `so-new`, `batch-expiring`, `payment-received`, `reorder`, `rfq-offer`, `invoice-overdue`, `low-stock`, `provider-invoice-due`), ref{type, id}, params{…}, read |
| `helpTopics`, `articles`, `tickets` | topic{id, title{ar,en}, icon, articleIds[]}; article{id, topicId, title{ar,en}, body{ar,en} (markdown), popular, top}; ticket{id, subject{ar,en}, topicId, orderRef?, status, lastReplyAt, channel{whatsapp, email}} |
| `periodStats` | month (Hijri `1448-01` … `1448-06`), per-branch sales, purchases, cogs, fees, and stock value at month end, for the 6-month charts and the P&L of months before the seeded documents. The current month is always derived. |

## 3. Decisions on Figma conflicts (numbering follows the seed map's "Inconsistencies")
1. **Today = 1 Rajab 1448 = 2026-12-10.** Every Gregorian date is computed from Umm al-Qura.
2. **One code per product.** The Stock code is canonical (`NS-GLV-M100`). The other codes go in `aliases` (`NG-M-100`, `GZ-10-100`, `AS-100`, `CN-22G`, `CN-22`, `TH-DGT`, `BP-DG-01`, `MS-3P-50`, `SL-500`). Products seen only outside Stock get an `NS-` code built the same way, with the seen code as an alias. Names come from Stock. Alcohol swabs are **(200 pcs)**.
3. **Alcohol swabs.** Cost is **12.00** and list price **17.50** for all swab batches: the math sheet, Listings and SO-074 agree, and only the Stock row says 8.00 / 10.50. The 610 boxes are split as follows:
   - B-2611-0290: 250, Al Nakheel, 22 Dhu al-Qadah 1448, status in-stock
   - B-2611-0457: 300, Al Nakheel, 15 Rabi I 1449, listed
   - B-2612-0061: 60, Al Olaya, 6 Jumada II 1449

   Recommendation #1 lists from B-2611-0290 first (FEFO).
4. **Gauze B-2609-0233.** Expires **16 Rajab 1448 (2026-12-25)**, as in Stock, Dashboard and Assistant ("in 15 days"). Qty 180, Al Nakheel, cost 19.00, price 23.00, deal 18.40. B-2609-0251 has 60 boxes and expires 22 Shaban 1448. The product total is derived from its batches.
5. **Nitrile gloves M.** The Batches tab wins: B-2610-0156 (800, Al Nakheel, 24.10 / 27.50, 11 Ramadan 1448), B-2611-0412 (1,000, Al Nakheel, 22 Dhu al-Qadah 1448), B-2612-0077 (600, Al Olaya, 24.60 / 27.50, 13 Muharram 1449) = 2,400. The product page's other batch set is not seeded. Gulf's market batch is renamed B-2611-0458, so B-2611-0412 is only ours.
6. **Thresholds.** Settings stay as Figma shows them: lead 3 days, minimum margin 8%. Products may override with `leadTimeDays` / `minMarginPct`:
   - gloves M, syringes and masks have lead 14, as on the assistant cards and the product page
   - swabs have minMarginPct 15, as on the math sheet and the listing floor of 13.80

   Swab daily use is 6 (math sheet). The listing frame's "3 a day" is not seeded.
7. **Prices across modules.** Ownership rule: batch cost and price come from Stock; offer and market prices from Marketplace / RFQ; PO prices from PO. "Last price" and "market median" labels are derived from those records, never typed separately. The assistant's reorder cost uses the last PO / offer price.
8. **PO-1448-125 = 7,350.00 + VAT 1,102.50 = 8,452.50.** This is the figure on the PO detail and Receiving (gloves L 22.80, masks 3.90, caps 4.00). Purchase invoice WH-INV-20931 follows the PO. Al Waha's 6-month total is derived (≈ 18,136.50). Notification #9 points at WH-INV-20931.
9. **Reused PO and RFQ ids.**
   - The PO module keeps PO-118 (Gulf, 5 products, 15,640), PO-121 (Gulf, 22,310, from RFQ-052) and PO-125.
   - The Dashboard, Invoices and Movements rows that use those ids with other content are re-pointed to real POs. Where a real purchase is needed (Nova swabs NV-77804, Al Riaya RM-3318), it gets a new PO number.
   - RFQ-052 / 057 / 050 / 047 / 044: Compare's version (with its POs) keeps the id, and the My RFQs row keeps its content under a new free number.
   - Incoming RFQs from Dashboard lists use their own new numbers.
   - "RFQ-1448-031" becomes an existing RFQ with new offers.
   - PO-126 lines are fixed to the RFQ-058 award (990).
   - The new-RFQ estimate is derived from its lines.
10. **Sales order ids.** The Sales module frames win (SO-074 = Al Shifa, swabs + gauze, 1,842.30). Dashboard and Movements rows are re-pointed to real SOs of the right status (ready SO-077 / SO-078, late SO-069).
11. **Notifications** keep their 9 slots: type, time, and read state (4 today + the first one from yesterday unread = 5). Each one points at a real record: PO-125 shipped, SO new, B-2609-0233 expiring, INV-0312 payment 634.80 from Al Nukhba, the syringes reorder, an offer on a real RFQ, INV-0297 overdue (Al Riaya Dispensary, 518.00), low gauze at Al Olaya, and WH-INV-20931 due. The text is built from the Figma sentence pattern with the real names. No medicines and no 4-digit ids.
12. **Scale.**
    - Sales and purchases are derived from seeded documents plus `periodStats`. That puts them on the Sales / Reports / Providers scale (52,380 sales over 6 months, 68,940 purchases). The Dashboard's 342,180 is not reproduced.
    - Stock value is derived from batches, and the seed hits the branch values 612,000 / 438,000 / 234,000 (= 1,284,000, as in Reports and Settings). That needs 48 products and 126 batches in 3 branches.
    - Batches beyond the visible rows are generated, deterministically, from the catalogue seen in the frames plus common medical consumables.
13. **Org identity:** the Settings values (CR 1010563278, VAT 310563278900003). Invoices read the org record.
14. **People.**
    - 12 users = the 4 visible + Fahad Al Qahtani (finance manager, accountant role, 2nd approver), Fahad Al Dosari (purchasing officer), Noura Al Harbi (stock officer) + 5 more. Role counts match: Admin 1, Purchasing 3, Stock 4, Sales 2, Accountant 2.
    - Majed stays invite-pending.
    - Al Waha's contact is Fahad Al Shammari 0551234567 (Providers). Al Shifa's WhatsApp gets its own number.
15. **Ratings:** the Providers values (Al Waha 4.7, Gulf 4.6).
16. **Other.**
    - Gauze roll expires 23 Shaban 1448 (Stock).
    - Cannula listing: 36 listed, sold count derived from SOs.
    - INV-0297 stays 518.00.
    - Award delivery 3 Rajab is the provider's promise, before the 10 Rajab deadline (not a conflict).
    - Dashboard «تم الشحن» → «انشحن» (copy rule); flagged for the design chat.

17. **Fictional demo data (user decision 2026-12-13).**
    - Every seed file is labelled fictional demo data. A header comment goes on each fixture, and `org.demo = true` is set.
    - VAT and CR numbers, including the org's, are **placeholders**: same length and format, obviously not real. VAT is `3000000000000NN` with a 15-digit pattern; CR is `10000000NN` (10 digits). IBANs and account numbers are placeholders too: `SA00 0000 0000 0000 0000 00NN`.
    - Provider names that match a well-known real Saudi company are replaced by fictional names, AR + EN. Al Dawaa Al Awal, Hayat Pharma Distribution and Dar Al Shifa Clinics are among them. The mapping is logged in §4.
    - Generic names stay (Al Waha Supplies, Gulf Medical Depot, Al Shifa Medical Complex, …).
    - Phone numbers use the 05x 000 xxxx placeholder range, and emails use `.example` domains.
    - This overrides §3.13 for the numbers only. The Figma screens still match in layout and copy.

## 4. Sidebar counts (from data)
- assistant = open recommendations created today (6, "+6 new today")
- rfq = incoming RFQs awaiting my offer (3)
- sales-orders = status new (2)
- notifications = unread (5)

## 5. Seed build
`scripts/seed/build.mjs` writes `data/seed/*.json` deterministically (fixed PRNG seed):
- Hand-written records for every row that is visible in Figma live in `scripts/seed/fixtures/*.mjs`.
- Generated filler covers only what tables count beyond page 1: products, batches, users, history, periodStats, directory providers.

`npm run seed` rebuilds the JSON; `POST /api/dev/reset` copies seed → db. `tests/unit/seed.test.js` checks that references resolve, ids are unique, branch stock values hit their targets, the counts in §4 hold, and PO / invoice totals agree.

## 6. Builder A decisions
Seed-build choices made while writing `scripts/seed/**`. Code comments cite them as "decision 6.N".

1. Month-only expiries (Figma shows "Rajab 1449") are stored on the 15th of that Hijri month.
2. INV-1448-0297 is stored VAT-inclusive (40 × 12.95, `pricesIncludeVat: true`, VAT = total × 15/115); SO-1448-055 carries the same flag.
3. WO-1448-012 writes off its own gauze batch B-2605-0109; B-2605-0117 stays `expired` (yesterday) for the Stock banner.
4. Card 3's newer cannula batch is B-2611-0644.
5. The masks listing sells from B-2611-0907; the gloves L draft uses B-2612-0318 (both arrive on PO-1448-125).
6. Dashboard "incoming RFQs" are RFQ-1448-033…035, with our offers submitted.
7. The 600 gloves receipt comes from PO-1448-106 / GRN-1448-083; its movement date follows the GRN (8 Jumada II), not 1 Rajab.
8. RFQ-1448-044's award is PO-1448-107 (Al Malaz); PO-1448-109 stays with Al Waha.
9. SO-1448-065 (Al Yasmeen Al Oula, 120 gloves) is delivered today instead of shipped, so in-progress stays 5. It has no invoice yet.
10. "Ready to ship" = status `preparing` + `readyAt` set.
11. Card 6 (masks) costs at the last PO price 3.90 (585 SAR).
12. `periodStats` are authoritative for the closed months Muharram–Jumada II 1448 and include the seeded documents of those months; `feesHalalas` is 0.
13. PO-1448-126 is seeded while RFQ-1448-058 stays "offers in" (option C); same for PO-1448-124 / RFQ-1448-048. Awarding in the app should adopt the existing PO instead of creating one.
14. My-RFQs rows moved to free numbers: 052 → 051, 057 → 062, 050 → 063, 047 → 046, 044 → 043. RFQ-1448-031 is a real RFQ with 4 offers. Effect: derived "awaiting award" = 7 (Figma 4).
15. Extra suppliers and buyers were added so Providers counts reach 12 suppliers / 18 buyers.
16. Re-pointed POs: PO-1448-101 → Nova (NV-77804), PO-1448-100 → Al Riaya (RM-3318), PO-1448-099, PO-1448-103; PO-1448-088 is N95 ("medical masks").
17. Al Waha PO-097 / PO-088 totals are derived from their lines (the frame's 1,644 and 2,980 are impossible with 15% VAT). PO-1448-112 = 9,215.76 (Figma 9,215.75); GRN-1448-085 = 5,245.84 (Figma 5,246); INV-1448-0288 = 1,120.10 (Figma 1,120.00).
18. New batch status `sold-out` for qty-0 batches that are not written off.
19. B-2612-0044 is an Olaya syringes batch (the syringes draft listing needs stock); syringes total becomes 88 (Figma 38), masks 124 (Figma 64).
20. Listing `soldQty` is stored, not derived.
21. The swabs listing is seeded with batches B-2611-0457 + B-2611-0290; recommendation #1 stays open.
22. Card 2 / card 7 Figma numbers override the engine's output.
23. "126 batches" = live batches (qty > 0, not written off); 151 batch records in total.
24. New collections: `stockDocs`, `marketStats` (one row per product, keyed by `productId`, no `id`), `helpContact`. `boughtBefore` / `lastPrice` are derived, not stored.
25. Movements: the reservation is re-pointed to SO-1448-063 on B-2611-0457 qty 60; the cannula sale → SO-1448-064 (INV-1448-0315 unpaid); the thermometer receipt → GRN-1448-091.
26. RET-1448-009 is seeded (Al Riaya, replacement offered).
27. The help article example uses syringes instead of Omeprazole; the support phone is the placeholder 920 000 000.
28. Notifications are re-pointed per §3.11; stored as `type` / `kind` / `ref` / `params` / `at` / `read`.
29. Card 5's surplus is the engine's 71 (Al Nakheel), not Figma's 83.
30. 30 Jumada II 1448 does not exist (the month has 29 days); Figma dates on that day are seeded on 29 Jumada II.

### Known gaps (data does not tie to every Figma number)
- Owed by buyers: 3 unpaid sales invoices in data vs the Figma KPI.
- Invoice / payment / receipt list counts are whatever the seed holds (76 / 71 / 39), not the Figma "of N" footers.
- Movements: 188 rows vs Figma's 312.
- Near-expiry banner value is derived from 14 live near-expiry batches and will not match the frame exactly.

### Rename mapping (DATA_MODEL §3.17: no real-company names)
| Old (EN / AR) | New (EN / AR) | New id |
|---|---|---|
| Al Dawaa Al Awal Pharmacy / صيدلية الدواء الأول | Al Yasmeen Al Oula Pharmacy / صيدلية الياسمين الأولى | `prv-al-yasmeen` |
| Hayat Pharma Distribution Co. / شركة حياة لتوزيع الأدوية | Al Murjan Pharma Distribution Co. / شركة المرجان لتوزيع الأدوية | `prv-al-murjan` |
| Dar Al Shifa Clinics / عيادات دار الشفاء | Dar Al Afiya Clinics / عيادات دار العافية | `prv-dar-al-afiya` |
| Al Rayyan Specialist Hospital / مستشفى الريان التخصصي | Al Wurud Specialist Hospital / مستشفى الورود التخصصي | `prv-al-wurud` |
| Al Faisaliah Clinic / مستوصف الفيصلية | Al Khuzama Clinic / مستوصف الخزامى | `prv-al-khuzama` (was `prv-al-faisaliah`) |
| Al Salama General Hospital / مستشفى السلامة العام | Al Sanabel General Hospital / مستشفى السنابل العام | `prv-al-sanabel` (was `prv-al-salama`) |
| First Care Center / مركز الرعاية الأولى | Al Masar Care Center / مركز المسار للرعاية | `prv-al-masar` (was `prv-first-care`) |

### Review fixes after the assistant engine change (commit 92317ce), decisions 31–43
31. Three more buyer names that read like real Saudi companies are renamed (table above): Al Faisaliah Clinic, Al Salama General Hospital and First Care Center. The ids change too. `seed.test.js` greps **every** collection for all old names and ids, both EN and AR.
32. **No swab box is reserved.** SO-1448-063 (RFQ-1448-041 award, accepted) used to reserve 60 swabs on B-2611-0457. That line is now **75 urine bags @ 14.00 from B-2610-0688**, which keeps the same 1,050.00, so the order, RFQ and offer stay at 9,760.00 with 6 lines. RFQ-1448-041's line and OFR-1448-0410's price follow. The Movements reservation row (decision 25) becomes 75 urine bags on B-2610-0688.
33. **Lead decision: rec #1 comes out of the engine exactly.** lst-001 (swabs, 380 @ 17.50) is a `draft` with `createdBy: 'assistant'` and `recommendationId: 'rec-065'`. Settings has "assistant drafts listings" on, and accepting the card publishes the draft (Wave 4 flow). All 610 boxes are free, so 610 − 180 − 42 = 388 → 380, FEFO B-2611-0290 (250) + B-2611-0457 (130), +2,090, High. This supersedes decision 21. B-2611-0457 is now `in-stock`; Figma showed it as "Listed". SO-1448-074 (status new) is a direct order and reserves nothing.
34. **INV-1448-0297 / SO-1448-055 sell 40 tourniquets, not masks.** Batch B-2604-0733 is now a sold-out tourniquet batch (cost 8.00, list 12.50). 12.95 VAT-inclusive is 11.26 net, a plausible price above cost. The 3.90-cost mask price made no sense. The invoice stays 518.00 VAT-inclusive (decision 2). Figma's line text "medical masks" is not reproduced.
35. **The other five Figma listings are the open cards' drafts too.** lst-002 (gauze deal 180 @ 18.40, rec-068), lst-003 (bandage deal 75 @ 17.00, rec-071), lst-004 (gauze roll 66 @ 24.00, rec-072), lst-005 (thermometers 40 @ 45.00, rec-069) and lst-006 (cannula 28 @ 72.00, rec-067) duplicate exactly what their card proposes.
    - The engine plans on free stock, so an active listing on those batches would erase the card. For cards 4, 5 and 7 there is no quantity that keeps both.
    - So they are assistant drafts linked by `recommendationId`, with no sales or views yet. The earlier gauze, bandage, gauze roll and cannula sales orders stay as direct orders.
    - Active stays at 14: the generator now makes 12 active listings instead of 6. There are 8 drafts, 2 paused and 22 ended.
36. **`qtyListed` = the units a listing holds now (still on offer).** `soldQty` is what has already left through it. Active and paused listings hold stock, and Σ qtyListed must fit the free qty (on hand − reserved) of their batches, spread FEFO. That means:
    - lst-008 masks 100 → 60
    - lst-009 saline 150 → 80
    - the generated gloves M listing 600 → 200

    A draft's qtyListed is the quantity it will hold once published, which is its card's qty.
37. **Engine context per card.** The engine gets `listings` and `sellableBranchIds: ['br-nakheel', 'br-olaya']`. The last buy price and qty on order are taken **as of the card's createdAt**: last buy price from the branch's own latest PO first, then any branch.
    - rec-066's 18.00 is now derived: PO-1448-099 is Al Nakheel's last syringes PO before the card. PO-1448-126 (17.20, 100 on order) was created after the card.
    - rec-078 now asks for 230 @ 19.00. PO-1448-122's 80 boxes were placed after that card, so its title changed from 150.
38. **Card overrides are explicit.** When a Figma card differs from the engine, the build applies the card's qty / price / confidence and rebuilds action, effect, `why` and `inputs` from them. `inputs.override = { reason, engine, card }` keeps the engine's own values.
    - rec-066: qty 160 vs the engine's 170.
    - rec-079: 280 @ 27.50 (our gloves listing price), Medium, +952 vs the engine's 340 @ 23.10 (market median under cost), Low.
    - rec-079's first pick is B-2611-0412 (expiry 2027-04-29). B-2610-0156 expires within the near-expiry window, so the engine never lists it. This fixes the null `fefoFirst` expiry.
39. **Bandages sell 2.5 a day** (avgDaily30 2.5, avgDaily90 2.6). B-2609-0310 (75, 22 days) then has 20 left over (27%), and the engine's own 15% tier gives card 7 exactly: 17.00, +150, −1,125 if not sold. The `why` no longer says 10% / 18.00.
40. **Batch status precedence:**
    1. `written-off`
    2. `sold-out` (qty 0)
    3. `expired` (expiry < today)
    4. on an **active** listing: `near-expiry` if it expires within 45 days, otherwise `listed`
    5. not on an active listing: a stale `listed` becomes `near-expiry` inside the 90-day window, otherwise `in-stock`
    6. otherwise, as stored

    Paused listings hold stock but don't change the status. Effects: B-2612-0077 is now `listed`; B-2611-0533, B-2611-0457 and B-2608-0129 / B-2609-0251 left `listed`.
41. **PAY-1448-0141** (Al Nukhba, INV-1448-0312, 634.80) is dated today 05:35, just before notification ntf-006 at 05:40, so INV-0312 is paid today. Generated PAY-0142 / 0143 (7–8 Dec) are now numbered after it but dated before it.
42. **Notification ntf-001** ("provider invoice due", 25 Jumada II) can't point at WH-INV-20931, which is issued today. It points at Nova's NV-77804 (2,185.00, due 4 Rajab). Every notification's `at` now falls on or after its event and at or before now.
43. **Generated drop-price history** uses the engine formula: profit = qty × (new price − cost), with new price = round(price × (1 − d%)). The new price is stored in `action.priceHalalas`.
    - The counts hold: 18 open, 6 today; List 6 · Reorder 4 · Near expiry 8.
    - Cards 3 and 8 keep the engine's free qty (28 and 66; Figma 36 and 90) because of reservations, as before.
    - The filler list card rec-082 is now N95 at Al Olaya, because the engine changed.

### Wave 3 decisions (lead)

44. **PO approval rounds.** `settings.thresholds.approverUserId` (u-reem) is the step-1 approver. Every PO that is submitted and not auto-approved gets `{userId, at:null, decision:'pending', step:1}`, both on create and on resubmit after a send-back. A resubmit starts a fresh `approvals` round; the old round stays in `history`. Over the approver's role `poLimitHalalas` a pending step 2 goes to `thresholds.secondApproverUserId` (u-fahad-q). Market POs are never auto-approved.
45. **Returns follow Figma: goods leave stock when the provider collects them.** A return request only holds the units (`batch.qtyReserved += qty`, line `qtyHeld`), with no movement. Collection (`collectReturnLocked`) releases the hold and writes the negative `return` movement; a rejected or cancelled return releases the hold (`releaseReturnHoldLocked`). Returns opened at receiving (`fromReceipt: true`) hold nothing, because the damaged or short units never entered stock.
46. **Receipt fields** (Receiving): `status: 'draft' | 'matched' | 'discrepancy'`; a draft is `DRAFT-<poId>`, one per PO. Lines carry `qtyOrdered, qtyReceived, qtyDamaged, qtyShort, batchId, expiry, condition, issue`. Totals: `netHalalas, vatHalalas, payableHalalas` (good qty × PO price, incl. VAT). Also `invoiceId` (as billed), `returnId`, `confirmedAt`. **Return fields:** `compensation, details, reasonKey, fromReceipt, createdBy`.
47. **Separation of duties (user OK 2026-12-14: "go with the logical choice").** Whoever created a PO, by awarding an RFQ or ordering from the market, can't approve it: `advancePoLocked(...,'approve')` gives 403 `ownOrder`, though sending it back is still allowed. When the creator is the step-1 approver (`thresholds.approverUserId`), the PO goes straight to `secondApproverUserId` as `{step: 2, reason: 'ownOrder'}`, which has no limit. The seed's pending POs (PO-122 by u-turki, PO-124 by u-fahad-d) are not affected.

### Wave 4 decisions (lead; see docs/WAVE4_SCREEN_MAP.md §5.5)

48. **Listing price band** (`domain/listings.js`):
    - **Normal listing:** floor = max pick cost × (1 + minMarginPct), where the product's own margin wins over thresholds. Below the floor gives `priceBelowFloor`. The ceiling is the market median and only warns (`priceAboveCeiling`).
    - **Near-expiry deal** (a picked batch expires inside `nearExpiryWindowDays`): floor = was-price × (1 − `maxNearExpiryDiscountPct`), the same cap the assistant uses (Q4). Below the floor gives `dealTooDeep`. A price below cost is allowed, and a price at or above the was-price is not a deal. Figma's 15.20 (cost × 0.80) becomes 17.25 on publish.
    - **Free to list** = on hand − reserved − held by other active/paused listings (`listingFreeQty`).
    - **Shared writes:** `server/listings-core.js`. `reconcileListingsLocked` runs after write-off, return hold, and SO accept / cancel / ship. It ends listings whose batches are gone, trims holds to stock (newest first), and auto-pauses active non-deal listings when the product's stock (on hand − reserved) drops below safety stock (`below-safety-stock`).
49. **Sales orders** (`domain/sales-orders.js`, `server/sales-orders-core.js`):
    - **Reservation (Q1):** stock is reserved on accept, FEFO then FIFO (`planSoPicks`). A new order only shows the plan. Holds by other listings are off limits; the line's own listing hold is not.
    - **Accept** writes `lines[].picks` / `listingId` and `reserve` movements, takes the units off the listing (qtyListed −, soldQty +; an emptied listing ends sold-out) and notifies the buyer.
    - **Decline** (new only) frees nothing.
    - **Cancel** (accepted or preparing) releases the reservation and gives listing holds back. A listing that ended sold-out comes back paused.
    - **Ship** (accepted is prepared first) takes the picks out with `sale` movements and sends the shipment number on chosen channels (never app-only, `sentVia`).
    - **Deliver** is marked by the seller; the invoice is Wave 5.
    - **SO transitions:** an order must ship before it's delivered (a Wave 3 slip that loosened this is reverted).
    - **Reply window (Q5):** `thresholds.soReplyHours: 4`, with no auto-cancel in v1. Shipment numbers are free text, defaulting to SHP-NNNNN (Q3). Drivers are in `org.drivers` (Q9).
50. **Marketplace** (`server/market-core.js`):
    - **Cart:** one cart document: the store's cart, shared by every user who can buy (v1.2 user decision 2026-12-15; was owned by `cart.userId`, Q10). `cart.userId` = who changed it last.
    - **Checkout** gives one market PO per provider, the bigger order first. POs always wait for approval, and the creator never approves (44 / 47). Offers' `available` goes down; a cancelled market PO gives it back (Q12, `lines[].offerId`).
    - **Payment:** `terms-30` must fit within `org.creditAvailableHalalas` (Q14). Card and bank are mocked (Q11).
    - **Deliver-by:** today + the slowest provider's fastest delivery.
51. **Seed additions:**
    - `listings.views30` / `views30Prev`: the holding listings' views split so the totals are 1,329 / 1,089, matching Figma's +240 (Q7).
    - `org.drivers`: 3 fictional drivers.
    - `cart.userId`.
    - `thresholds.soReplyHours`.
    - Outbound messages go through `server/outbound.js` `sendToPartyLocked`: mocked, returning the `sentVia` shape that invoices use.
52. **Wave 4 review fixes:**
    - **Branch access on writes:** `server/access.js` `assertBranchAccess(userId, branchId)` returns 403 `notAllowed` when the user isn't on the record's branch. It applies to SO writes (`so.branchId`), listing create / edit / status (`listing.branchId`), the checkout branch and the cart's delivery branch. A null userId (assistant rules, reconcile) passes.
    - **SO picks:** a line takes stock in this order, each step FEFO→FIFO:
      1. the batches of the listing it was bought from;
      2. the line's own batch;
      3. any other stock.
    - **Ended listings are history:** accepting or cancelling an SO leaves ended listings alone. The one exception is the sold-out revive on cancel.
    - **Listing checks:** going active (publishing a draft or resuming) runs the full check: batches, free qty and price band. It then re-stores the floor, `isDeal` and was-price.
      - Edits and resumes drop batches that have since sold out or expired; `batchNotListable` is raised only when none is left.
      - Free qty never counts expired batches.
    - **Listing statuses:**
      - A draft can be **deleted** (`status: 'deleted'`, `deletedAt` / `deletedBy`). Deleted listings show nowhere.
      - `minOrderQty` above the qty returns 409 `minAboveQty`.
      - A listing made from an assistant card must match the card's product and branch, and the card must be open (409 `recMismatch`).
    - **Ship:** a shipment number already used on another order returns 409 `trackingTaken`. The number must reach the buyer by at least one channel or be printed, else 409 `notSent`.
    - **Checkout credit:** the check adds each PO's own VAT.
    - **Sidebar badge:** the new sales-orders badge counts the branch in view.

### Wave 5 decisions (lead; see docs/WAVE5_SCREEN_MAP.md §5)

53. **Invoice status is derived.** What screens show comes from `domain/invoices.js` `invoiceDisplayStatus(inv, payments, {today})`, using payments, `dueAt` and the app's today.
    - Sales: paid · overdue{days} · partlyPaid · notSent · due.
    - Purchases: paid · transferring · overdue{days} · dueSoon{days} (≤ 7 days) · awaiting.
    - The stored `invoices.status` is re-stored after every write (`storedStatusFor`) for old readers, but never trusted for display.
54. **When invoices are created:**
    - **Sales invoice:** issued when an SO is delivered (`deliverSoLocked` → `issueSalesInvoiceLocked`, idempotent). It's numbered `INV-1448-NNNN` from the invoices collection, and `org.nextInvoiceNo` follows.
    - **Purchase invoice:** recorded when a receipt is confirmed (`confirmReceipt` → `recordPurchaseInvoiceLocked`). It covers good units × PO price, numbered in the provider's own series (mocked) and due after `provider.payDays`. A PO billed on dispatch (WH-INV-20931) keeps its invoice.
    - **Backfill:** the seed build issues INV-1448-0319 for SO-1448-065, WH-INV-20932 for PO-1448-116 and GMD-INV-48611 for PO-1448-118.
    - Every invoice stores `branchId` (its order's).
    - **Credit:** a purchase invoice on net terms takes `org.creditAvailableHalalas`; a settled payment out gives it back.
55. **Payment status:** payments gain `status: 'settled' | 'pending'`, plus `byUserId` and `note`.
    - A bank transfer out stays `pending` (shown as «قيد التحويل») until the provider confirms (`confirmPaymentOutLocked`, mocked). mada settles at once.
    - Pending payments out don't count in «عليك للمزوّدين», and only one pending payment per invoice is allowed (409 `paymentPending`).
    - Payments out are dated today. Money in can be dated back, but not before the invoice.
56. **periodStats from the records:** the seed build re-derives `periodStats` sales / cogs / fees / expiryLoss / purchases from the records with the Reports functions (`periodStatsFromRecords`), so Dashboard and Reports tie. This supersedes 6.12 for those fields; `stockValueHalalas` is unchanged.
    - New 6-month totals: sales 43,719.43, cost 34,631.20, gross 9,088.23, expiry 2,190.00.
    - Purchases are now the real invoice totals, much larger than before (seed realism note, data wins).
57. **Ratings and invites:**
    - **`ratings`** `{id RAT-NNNN, poId, providerId, byOrgId, scores{onTime,quality,prices,response}, overall, note, public, at, byUserId}`. There is one per delivered PO of ours. Rating adds a running mean into the provider's `rating`, `criteria` and `ratingsCount` ("ratings on Nabdi"). The seed rates 37 POs and leaves PO-116 / PO-118 as the "rate now" path.
    - **`invites`** `{id INVT-NNNN, name, mobile, email, channels, message, sentVia, at, expiresAt (+14 d), status}`; `expired` is derived on read.
    - **Providers gain:**
      - `joinedAt` (Al Waha 1445);
      - `sells {ar,en}` (their top categories);
      - `listedCount` (offers on the marketplace, else their Nabdi rating count as a stand-in).
    - **Write-off docs** carry `reasonKey` (expired / damaged / recalled / countShortage).
58. **Reports definitions** (`domain/reports.js`):
    - **Windows:** month presets are whole Hijri months (m3 / m6 = the last N closed months); day presets are rolling. "Before" is the same length just before.
    - **Revenue** is recognised at `deliveredAt`, net of VAT, one event per batch pick.
    - **Profit and losses:**
      - Gross = revenue − batch cost; deal sales below cost stay inside gross.
      - Expiry loss = expired write-offs at cost; other write-offs are `otherLoss`. Both sit outside gross.
      - Net = gross − losses − fees = `rollUp(rows).profit` = Dashboard profit.
    - **Near-expiry deals:** "saved" = Σ min(cost, revenue) over deal sales actually sold.
    - **Stock ageing:** live batches only. A product is «راكد» after 60 days without a sale and «بطيء» when it sold < 10% of on hand in 60 days.
    - **Margin badge:** < 0 destructive, < 10 warning, < 14 secondary, ≥ 14 success.
    - **Exports:** CSV with a UTF-8 BOM ("Excel"), and a print page for PDF.
59. **Wave 5 review fixes:**
    - **Transfers out settle by themselves:** a pending transfer counts as settled from its next business day (Friday and Saturday skipped). Reads use `paymentStatus(p, today)`. Writes on invoices first run `settlePendingTransfersLocked()`, which stores the new status, gives back credit and notifies.
    - **Credit:** a purchase invoice on terms takes `org.creditAvailableHalalas` and stores `creditTakenHalalas`. A settled payment out gives back at most what that invoice still holds. Seed invoices took none, so absent = 0.
    - **Prepaid market POs** (card / bank at checkout) get their invoice with a settled `prepaid: true` payment out, so the invoice is paid from the start.
    - **Terms and VAT:** sales invoice terms come from the SO (`net-N`, `termsDaysOf`). The "prices include VAT" flag is read from the SO first, then the org. Reports and periodStats use the org flag.
    - **Losses:** `batchPnl` rows split `writeOffLoss` into `expiryLoss` (expired or no kind) and `otherLoss`. periodStats store `expiryLossHalalas` (expired only) and `otherLossHalalas`; Dashboard profit subtracts both.
    - **Stored invoice status:** the seed re-stores status with `storedStatusFor`, so overdue / due soon are never stored. Sales invoices the fixtures mark sent went by WhatsApp and email on their issue day, as INV-1448-0318 in Figma.
    - **Order pages derive the invoice state too:**
      - SO list: issued, sent, partly paid, overdue or paid;
      - PO detail: the stored status is re-derived;
      - SO detail and the receipt sheet link to the invoice;
      - Dashboard «المشتريات» KPI → `/invoices/purchases`.
    - **Ratings:** providers keep `ratingExact` / `criteriaExact` (unrounded running means) next to the one-decimal values shown.
    - **CSV:** a text cell that starts with `= + - @`, a tab or a CR gets a leading apostrophe; numbers are left alone.

### Wave 6 (Settings, Notifications, Help). Map: docs/WAVE6_SCREEN_MAP.md; open questions taken as the map proposes (§5.3)
60. **Settings writes are admin only:** `actionSession('settings')`, plus `role.modules === '*'`, else 403 `adminOnly`. Non-admins don't have Settings in the sidebar. A direct URL renders a no-access state (`noAccess_proposed`), not a redirect.
61. **Branch modules:**
    - **Switchable (11):** assistant, marketplace, rfq, compare, purchase-orders, receiving, listings, sales-orders, invoices, reports, providers.
    - **Locked on:** dashboard, notifications and help (`ALWAYS_ON`); settings and stock (`BRANCH_LOCKED_ON`). Switching a locked key → 409 `moduleLocked`.
    - **Group switches** (buying, selling) write each `branch.modules[key]` and the `branch.buy` / `branch.sell` flag together. On = key removed.
    - **Off means new work only:** a module that is off hides it for new work. Open records keep working; new records → `branchDoesNotBuy` / `branchDoesNotSell` / `moduleOff`.
62. **User invites:**
    - A new user has `status: 'invited'` plus `invitedAt`, `inviteExpiresAt` (+7 days), `invitedBy` and `inviteSentVia`. "Expired" is derived. Activation isn't built.
    - The invite goes by `sendToAddressLocked` (WhatsApp / SMS / email, no print).
    - Branch "all" stores `branchIds: 'all'`.
63. **Notification read state is per user:**
    - `readBy: userId[]` replaces `read`.
    - A user sees a row when their **role** has the kind's module (a module switched off only for the branch doesn't hide it, and the row still opens) and they may use the row's branch.
    - The badge and the lists use the same filter (`domain/notifications.js` `unreadCount`).
64. **One notification writer:**
    - `server/notifications-core.js` `notifyLocked({kind, ref, params, at, branchId, dedupeKey})`. One table in `domain/notifications.js` `KINDS` gives each kind's tab, module, icon, tone and urgency. `notificationTarget(n)` gives the route.
    - **Current writers:**
      - payment-received / payment-confirmed (invoices-core);
      - po-shipped, on the PO's `shipped` transition (procurement `advancePoLocked`).
      - so-new and rfq-offer come from other parties, so this build has no writer for them (seed rows only).
    - **Daily sweep:** `sweepNotificationsLocked` runs from `getSession` on the first visit of a business day (`settings.notificationsSweptOn` < today; the seed sets it to its today). It adds, once each by dedupe key:
      - invoice-overdue (sales);
      - provider-invoice-due (purchase, ≤ 3 days, unpaid);
      - batch-expiring, when a batch crosses 30 / 15 / 7 days since the last sweep.
    - Payment kinds carry `ref {type:'payment'}` with `params.invoiceId`.
65. **Notification preferences are org-level** (`settings.notifications` `{types, inApp, whatsapp{on, number, urgentOnly}, sms{on, number}, email{on, address, summary 'daily'|'instant', dailyAt}, quietHours{on, from, to}}`) and only admins can edit them.
    - Types gate the outbound channels only; the in-app list shows everything.
    - Urgent kinds (invoice-overdue, batch-expiring, low-stock, provider-invoice-due) bypass quiet hours and WhatsApp "urgent only".
    - Email goes out per notification only with summary `instant`; otherwise it waits for the daily summary.
66. **Support tickets** are org-level (everyone sees them), numbered `TCK-NNNN` after the highest id (`ids.js` `nextTicketId`; the next demo ticket is TCK-0143, not Figma's TCK-0151).
    - New fields: `description`, `attachments` (metadata only), `channels`, `sentVia`, `byUserId`, `branchId`; status adds `open`.
    - The confirmation goes out on at least one outbound channel (never app-only). The subject comes from the description (first 60 characters).
67. **Help content follows Figma's copy** (topic and article titles, descriptions, the FAQ, art-034 fully structured). Numbers in examples follow the seed (decision 27: syringes). Contact details stay placeholders. `helpContact.hours` is structured `{days, from, to}` and the text is built with `formatClockWords`.
68. **Thresholds** apply from the assistant's next run; saved recommendations aren't recalculated.
    - Bounds: cover 1–180, lead time 0–60, safety 0–60, window 7–365, margin 0–90, discount 0–90.
    - The auto-approve limit can't be above the purchasing role's `poLimitHalalas`.
69. **Payment & VAT:**
    - `vatRatePct`, `invoicePrefix` and `nextInvoiceNo` are read-only.
    - New `paymentMethods.terms` switch and `org.initials`.
    - `org.logo` is a data URL (≤ 1 MB, PNG/JPG/SVG).
    - `pricesIncludeVat` affects new listings and invoices only.
70. **Help search and feedback:**
    - Search runs on the server over titles and bodies in the current locale, with Arabic normalisation; title hits come first.
    - Feedback goes in a new `articleFeedback` collection `{articleId, userId, helpful, at}`, one vote per user and article (upsert).
