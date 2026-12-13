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
| `settings` (object) | currentUserId, currentBranchId, today, thresholds{targetCoverDays 30, leadTimeDays 3, safetyStockDays 7, nearExpiryWindowDays 90, minMarginPct 8, maxNearExpiryDiscountPct 25, autoApprovePoUnderHalalas 2000000, assistantDraftsListings true, nearExpiryAlerts{inApp, email, whatsapp}}, notifications{inApp, whatsapp{on, number, urgentOnly}, sms, email{on, dailyAt "08:00"}, quietHours{from "22:00", to "07:00"}} |
| `providers` | id, name{ar,en}, type{ar,en}, city{ar,en}, relations[] (`supplier`, `buyer`, `directory`), status (preferred / active / under-watch / late-payer / verified / in-review / regular), verified, rating, ratingsCount, onTimePct, ordersFulfilled, payDays, deliveryDays, coversMyProducts, cr, vatNo, contact{name{ar,en}, title, phone, email, whatsapp}, criteria{onTime, quality, prices, response} |
| `products` | id, code (canonical), aliases[], name{ar,en}, category{ar,en}, unit{ar,en}, packSize, cartonSize, leadTimeDays?, minMarginPct?, reorderPoint?, avgDaily30, avgDaily90, trendPct, marketMedianHalalas?, status hint (`listed`, `reorder`, …, used only when not derivable) |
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
