# Nabdi Supply · Wave 5 screen map: Invoices & payments, Reports, Providers

This is a read-only survey of the approved Figma file `JQwXya61gTBSESpw5yfQRy`, done 2026-12-14. It covers three pages: Invoices & payments `3:13`, Reports `3:14` and Providers `3:15`.
- **AR 1440:** every frame was dumped node by node: auto-layout, sizes, component sets and variants, text, icons and prototype links.
- **AR 768:** dumped for layout, hidden columns and the 768-only links.
- **EN 1440:** dumped for copy (every frame, overlays included).
- **EN 768:** not dumped (EN 1440 copy + AR 768 layout cover them; §5.7).

Nothing in Figma or the repo was changed except this file.

Companion docs. Don't repeat them here; reference them:
- `docs/WAVE4_SCREEN_MAP.md` §1 (and through it WAVE3 §1 / WAVE2 §1): the reading rules, the component tables and the patterns tables. They all apply unchanged here.
- `docs/WAVE0_DS_MAP.md`: the per-set DS spec, the shell (§3) and the known DS gaps (§6).
- `design-sync.json`: Figma set → code file.
- `docs/DATA_MODEL.md`: collections and the numbered decisions. This map cites them as "decision N" (the running numbers 1–52 in DATA_MODEL §3 / §6) and proposes 53–58 (§5.1 G).
- `docs/WAVE1_SEED_MAP.md` §3 (Providers), §14 (Invoices & payments), §15 (Reports): the Figma values. They are not repeated; this map points elements at fields and lists where the seed differs.
- `src/lib/domain/pnl.js`: `batchPnl`, `rollUp`, `marginPct` (Wave 1, lead). The Reports tie (§3.T) is built on it.
- `src/lib/server/outbound.js`: `sendToPartyLocked` (Wave 4) returns the `invoices.sentVia` shape `{whatsapp:{at}|null, sms:{at}|null, email:{at}|null, printed:boolean}`.
- `src/lib/server/sales-orders-core.js`: `deliverSoLocked` leaves `so.invoiceId` null for Wave 5 (line 189).
- `src/lib/server/procurement.js`: `businessNow`, `allocateDocNoLocked`, `advancePoLocked`.
- `src/lib/domain/sales-orders.js`: `picksOf`, `soNet`, `salesSummary`.

## 1. How to read this map

Same rules as `docs/WAVE4_SCREEN_MAP.md` §1:
- Reference = AR 1440. Frame ids are given AR / EN × 1440 / 768.
- **Order is logical (start → end).** Figma returns RTL row children visually left→right; every list here is already reversed into reading order. Example: the Invoices stats row reads in Figma `[Collected, You owe, Overdue, Owed to you]`; logically it is Owed to you → Overdue → You owe → Collected (the EN frame confirms).
- Button order: primary rightmost in AR, last (right) in EN, overlay footers included. Every footer and page header on these pages already follows it.
- Widths: content 1120 at 1440, 656 at 768. Fixed widths only for overlays (Dialog **512** for Record payment, **560** for Export report and Rate order, Sheet 400) and filter controls.
- Copy is word for word «AR» / "EN". LRM marks are not part of the messages. Numbers through `formatMoney` / `formatPercent` / `formatNumber` inside `<bdi>`. Ids (INV-, PAY-, PO-, SO-, B-, provider invoice numbers such as WH-INV-20931, TRX- refs) LTR via `ltr()` or `<bdi dir="ltr">`.
- Data cells name `collection.field` or say "derived".
  - Money: 2 decimals in tables, detail cards and overlays. **Reports KPIs show whole riyals** (Figma «52,380 ر.س»); the by-batch KPIs show 2 decimals (Figma «8,402.00 ر.س»). Invoices KPIs show 2 decimals.
  - Dates: Hijri first. List cells use the short numeric Hijri form Figma shows («29/06/1448»; `formatHijriNumeric`), detail headers the long form («29 رجب 1448»).
- **"Not wired"** = a target Figma can't link. The target given is a **proposal**.
- Message keys ending `_proposed` hold copy for undesigned flows; the design chat confirms them.
- **Page pattern** (`docs/CODING_CONVENTIONS.md`): tabs are sub-routes; overlays are client state mirrored in a query param; writes go through `src/app/api/actions/<module>/<action>/route.js` and run inside `withStoreLock`.
- **⚠ = Figma number ≠ seed.** Data wins; the seed value is given. A seed change is proposed only where the seed contradicts itself (§3.T, §5.5).

**Wave 5 additions to the component tables** (all in `design-sync.json` unless marked):

| Group | Components |
|---|---|
| Charts | `nabdi/chart-card.jsx` (Chart Card Type=Bar / Type=Donut) + `ui/chart.jsx` (Recharts). First use of Donut in the app |
| Choice | `nabdi/radio-card.jsx` (Pay sheet method, Export format), `ui/checkbox.jsx` (Rate dialog public rating) |
| Send / invite | `supply/channel-rows.jsx` (Send sheet, Invite sheet; never app-only) |
| Rating | `supply/rating.jsx` (`Rating` "★ 4.7" text and `RatingInput` 5-star radiogroup; Rate dialog `141:4533`) |
| Money input | `nabdi/currency-input.jsx` (Input Group Type=Currency: Record amount, Pay amount) |
| Dates | `nabdi/date-field.jsx` + `nabdi/date-picker.jsx` (Calendar=Hijri: payment date, export From / To, filter period) |
| Text | `ui/textarea.jsx` (Rate note, Invite message), `ui/field.jsx` (Field with description: reference number) |
| Totals / key-value | `supply/summary-box.jsx` (Record / Pay summaries), the key-value `Line` rows of Wave 3/4 detail cards |

**Patterns to reuse:**

| Need | File |
|---|---|
| Three-tab list page with stats + Filter Bar + Data Table + pager | `sales-orders/*` (Wave 4), `purchase-orders/*` |
| Detail page, columns of equal-height key-value cards with a `flex-1` spacer | `purchase-orders/po-detail.jsx`, `sales-orders/so-detail*.jsx` |
| Sheet with channel rows + message field + info alert | `sales-orders/ship-sheet.jsx` (channel picker) |
| Dialog with summary box + form + footer | `receiving/confirm-dialog.jsx`, `listings/pause-dialog.jsx` |
| Toast with an action button | `notify.success(title, { description, action })` |

---

## 2. Invoices & payments (page `3:13`)

Sections on the page: **Main** `117:57`, **Detail** `118:1827`, **States** `120:5367`.

**Routes** (new; `invoices/page.jsx` renders `ModulePlaceholder`):

| Route | Screen | Overlays (query) |
|---|---|---|
| `/invoices` | Sales invoices tab | `?record=1` (Record dialog from the page header, §2.7), `?send=<invoiceId>` (row ⋯ menu, proposal) |
| `/invoices/purchases` | Purchase invoices tab | `?pay=<invoiceId>` (Pay sheet; Figma: the WH-INV-20931 row → Pay sheet `119:4019`) |
| `/invoices/payments` | Payments tab | `?record=1` |
| `/invoices/[id]` | Invoice detail (sales designed; purchase = same layout, proposal) | `?send=1`, `?record=1` (sales); `?pay=1` (purchase) |

Filters / page in the URL: `?q=&branch=&period=90&status=&page=`. `[id]` is the invoice id (`invoices.id`, unique in the seed; provider numbers are stored as ids, decision §1 of DATA_MODEL). Encode with `encodeURIComponent` (ids contain only `A–Z 0–9 -`).

Visibility: module key `invoices` (`domain/visibility.js`). Roles with it: role-admin, role-accountant (check `roles.json` modules list); purchasing and sales roles don't. The Purchase invoices tab and Pay sheet need the purchasing side; the lead decides whether role-purchasing gets read access (§5.5 Q9).

### 2.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Sales invoices | `117:59` | `120:6628` | `123:9404` | `123:13207` |
| Purchase invoices | `117:1357` | `120:7634` | `123:11016` | `123:14268` |
| Payments | `117:2162` | `120:8298` | `123:12112` | `123:15120` |
| Invoice detail (INV-1448-0318) | `118:1829` | `120:8958` | `123:15972` | `123:24246` |
| Send sheet | `119:2940` | `120:9415` | `123:16812` | `123:24888` |
| Sent toast | `119:3236` | — | `123:17744` | — |
| Record dialog (from detail) | `119:3357` | `120:9560` | `123:18612` | `123:25610` |
| Record dialog (from list) | `119:3630` | `120:9755` | `123:19561` | `123:27360` |
| Recorded toast | `119:3812` | — | `123:20768` | — |
| Pay sheet (WH-INV-20931) | `119:4019` | `120:9697` | `123:21886` | `123:26364` |
| Paid toast | `119:4296` | — | `123:23130` | — |
| Loading | `120:5369` | — | `123:28324` | — |
| Empty | `120:5519` | — | `123:29039` | — |
| Error | `120:5671` | — | `123:29760` | — |

**Shell (all frames):** Sidebar item «الفواتير والمدفوعات» active (`receipt-2`, group المالية). No sidebar badge for this module. Dashboard Header crumb «الرئيسية › الفواتير والمدفوعات» / "Home › Invoices & payments"; detail adds the invoice id («… › INV-1448-0318»). Header search placeholder is the shell's.

**Page Header Desktop (the three tabs):**

| Element | DS → code | Icon | AR | EN | Data / link |
|---|---|---|---|---|---|
| Title | Page Header Desktop | — | الفواتير والمدفوعات | Invoices & payments | — |
| Subtitle | description | — | فواتيرك الضريبية للمشترين، وفواتير المزوّدين عليك، وكل دفعة دخلت أو طلعت. | Your tax invoices to buyers, providers’ invoices to you, and every payment in or out. | — |
| Secondary | Button Outline default, icon start | `document-download` | صدّر كشف حساب | Export statement | Not wired. Proposal: CSV (UTF-8 BOM) of the current tab with its filters, `GET /api/export/invoices?tab=sales\|purchases\|payments&…` (route handler, read-only; same shape as the Wave 4 export proposal, §5.1 F) |
| Primary | Button Default default, icon start | `wallet-money` | سجّل دفعة | Record payment | → Record dialog (list) `119:3630` (wired on all three tabs) → `?record=1` |

**768:** Page Header Mobile with one round **primary** Icon Button `wallet-money` (→ Record dialog `120:9755`; aria `actions.recordPayment`). Export statement is dropped at 768 (follow Figma).

**Tabs** (Tabs Segmented, 3 tabs, 317×37): «فواتير المبيعات · فواتير المشتريات · المدفوعات» / "Sales invoices · Purchase invoices · Payments". Tab 2 → `117:1357`, Tab 3 → `117:2162` (wired). Code: `ui/tabs.jsx` as links to the three sub-routes (Stock pattern). No count badges.

**Stats row** (Stat Card Trend=Neutral, `grid-cols-4 gap-6`; 768 `grid-cols-2 gap-4`: [Owed to you, Overdue], [You owe, Collected]). The same four cards on all three tabs:

| # | Icon | Label AR / EN | Value (Figma) | Caption AR / EN | Badge (Secondary Soft) | Data |
|---|---|---|---|---|---|---|
| 1 | `wallet-money` | لك عند المشترين / Owed to you by buyers | 1,364.40 ر.س | فاتورتين ما انسدّت / 2 unpaid invoices | «2» | Σ **balance** (total − Σ payments in) of sales invoices with balance > 0, in the user's branches. Caption = count (`kpi.owedCount`, ICU plural). ⚠ Seed: **2,523.60** from **3** invoices (INV-0318 846.40, INV-0315 1,159.20, INV-0297 518.00; DATA_MODEL known gap) |
| 2 | `danger` | متأخرة عن موعدها / Overdue | 518.00 ر.س | فاتورة وحدة متأخرة 10 أيام / 1 invoice, 10 days late | «1» | Σ balance of sales invoices with `dueAt < today` and balance > 0; caption = count + days late of the **oldest** (`today − dueAt`). Seed ✓ INV-0297, due 2026-11-30 → 10 days |
| 3 | `receipt-2` | عليك للمزوّدين / You owe providers | 14,421.00 ر.س | أقربها تستحق بعد 3 أيام / The nearest is due in 3 days | «2» | Σ balance of purchase invoices with balance > 0 **and no pending payment** (a transfer in progress no longer counts: Figma's Paid toast frame shows 2,185.00 after paying WH-INV-20931). Caption = days to the nearest `dueAt` (`kpi.nearestDue`; `nearestOverdue_proposed` when it is past). ⚠ Seed **10,637.50** (WH-INV-20931 8,452.50 per decision 8 + NV-77804 2,185.00); nearest NV-77804 due 2026-12-13 → 3 days ✓ |
| 4 | `tick-circle` | تحصيل آخر 30 يوم / Collected, last 30 days | 2,178.00 ر.س | من 3 دفعات وصلتك / From 3 payments received | «3» | Σ `payments.amount` with `direction:'in'` and `at` in (today − 30 days, today]. Seed ✓ **2,178.10** (PAY-0131 1,120.10 per decision 6.17, PAY-0138 423.20, PAY-0141 634.80) |

⚠ All four badges repeat a number already on the card (same issue as Wave 4 §4.C #3; report only). Badges are Secondary Soft, never toned.

**Filter Bar Desktop** (`nabdi/filter-bar.jsx`), controls in logical order:

| Control | Sales | Purchases | Payments | Behaviour |
|---|---|---|---|---|
| Search (⌘K) | دوّر برقم الفاتورة أو المشتري / Search invoice number or buyer | دوّر برقم الفاتورة أو المزوّد / Search invoice number or provider | دوّر برقم الدفعة أو الطرف / Search payment number or party | id, `orderRef.id`, party name AR/EN; payments also `ref` and `invoiceId`. `?q=` |
| Branch Select | كل الفروع / All branches | same | same | user's branches. Invoice branch = the order's `branchId` (SO / PO); payment branch = its invoice's |
| Period (Date Field slot) | آخر 90 يوم / Last 90 days | same | same | ⚠ Date Field slot holding a preset (WAVE4 §2.D-5) → **Select** `filters.period.*`: 30 / 90 / year / all. By `issuedAt` (payments `at`) |
| Status Select | كل الحالات / All statuses | same | الداخل والطالع / In and out | Sales/Purchases: display statuses (§2.1 table). Payments: direction in / out |
| Clear | مسح الفلاتر / Clear filters (Outline, `refresh`) | | | |
| Results (logical end) | 38 فاتورة / 38 invoices | 22 فاتورة | 46 دفعة / 46 payments | `filters.results.*` plural. ⚠ With the default «آخر 90 يوم» the seed gives **17 / 15 / 35**; all-time **38 / 38 / 71** (DATA_MODEL known gap: counts are whatever the seed holds). Proposal: default period **90** as Figma, counts derived |

**768:** Filter Bar Mobile = Search Input Group + Icon Button Outline `filter` (opens the Stock mobile filter sheet pattern with Branch, Period, Status).

**Table** (`nabdi/data-table.jsx`), page size **4** at both widths (Figma «عرض 1 إلى 4 من 38 فاتورة», pager 10 pages). Default sort: `issuedAt` desc (payments `at` desc). Each row ends with an Icon Button Ghost sm `more` (aria `actions.more`): menu not designed (proposals per tab).

### 2.1 Sales invoices tab

**(a) Frames:** AR 1440 `117:59` · AR 768 `120:6628` · EN 1440 `123:9404` · EN 768 `123:13207`.

**(b) Layout, 1440** (Content `gap-6`, padding 32): Page Header · Tabs row · Stats (4) · Filter Bar · Card / Sales invoices (`p-6 gap-4`: table + footer [summary text at start, pager at end]).

**768:** Page Header Mobile · Tabs · Stats 2×2 · Filter Bar Mobile · table card with 3 columns · footer (summary + pager).

**(c) Table:**

| Col (logical) | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Buyer and invoice | المشتري والفاتورة / Buyer and invoice | «مجمع الشفاء الطبي» Label sm + «INV-1448-0318» Caption | `providers.name` (`counterpartyId`), `invoices.id` (`<bdi>`) | shown |
| Order | الطلب / Order | «طلب SO-1448-071» + «شاش معقم · 40 علبة» | `orderRef.id` (`cells.order`); first line's product short name + qty + unit, «+N» when more lines (`cells.lineSummary`, `lineSummaryMore`) | hidden |
| Date | التاريخ / Date | «صدرت 29/06/1448» + «تستحق 29/07/1448» | line 1 `issuedAt` (`cells.issued`); line 2 by status: due → `dueAt` (`cells.due`), overdue → «استحقت …» (`cells.wasDue`), paid → «انسدّت …» = last payment `at` (`cells.paidOn`) | hidden |
| Invoice status | حالة الفاتورة / Invoice status | Badge Soft | display status (table below) | shown |
| Total with VAT | الإجمالي مع الضريبة / Total with VAT | «846.40 ر.س» | `invoices.total` (VAT-inclusive invoices: `total` as stored, decision 6.2) | shown |
| ⋯ | — | Icon Button Ghost sm `more` | proposal menu: «شوف الفاتورة» / «أرسل الفاتورة» (→ `?send=<id>`) / «سجّل دفعة» (unpaid only, → `?record=1&invoice=<id>`) / «نزّل PDF» | shown |

**Sales display status** (pure `invoiceDisplayStatus(inv, payments, {today})` in `domain/invoices.js`, §5.1 E):

| Condition (first match) | Key | Badge | AR / EN |
|---|---|---|---|
| balance = 0 | paid | Success Soft | انسدّت / Paid |
| `dueAt < today` and balance > 0 | overdue | Destructive Soft | متأخرة 10 أيام / 10 days overdue (`status.overdue`, `{days}` plural) |
| some payment and balance > 0 | partlyPaid | Warning Soft | `partlyPaid_proposed` «مدفوعة جزئياً» / "Partly paid" |
| never sent (`sentVia` empty) | notSent | Outline | `notSent_proposed` «ما انرسلت» / "Not sent" |
| otherwise | due | Info Soft | مستحقة / Due |

Stored `invoices.status` keeps being written (`sent`, `paid`, `partly-paid`, `overdue`) for compatibility (Sales orders `invoiceState`, Dashboard), but **display is always derived** from payments and `dueAt` (decision 53 proposal): `overdue` is never trusted from storage because the app clock moves with `settings.today`.

Rows seen (logical order, Figma ids): INV-0318 Al Shifa · SO-071 · Due · 846.40; INV-0297 Al Riaya Dispensary · SO-055 «كمامات طبية · 40 علبة» · 10 days overdue · 518.00; INV-0312 Al Nukhba · SO-066 · Paid · 634.80; INV-0305 Al Basma · SO-062 · Paid · 423.20.
- ⚠ INV-0297 line is **40 tourniquets** in the seed (decision 34), so the cell reads the tourniquet name.
- ⚠ INV-0312 is paid by PAY-1448-0141 **today 05:35** (decision 41) → «انسدّت 1/07/1448», not 25/06.
- ✓ INV-0318: issued 2026-12-09 = 29/06/1448, due 2027-01-07 = 29/07/1448 (Jumada II has 29 days, decision 6.30).
- Seed has 38 sales invoices (2 sent, 35 paid, 1 overdue). INV-1448-0315 (Riyadh Smile, 1,159.20, due 2027-01-06) is the second unpaid invoice, not in Figma.

Row click → `/invoices/[id]` (Figma: INV-0318 row → detail `118:1829`; 768 → `120:8958`).

**(d) Interactions:** tabs (wired) · Record payment (wired → dialog) · row → detail · Export (not wired) · ⋯ (proposal).

### 2.2 Purchase invoices tab

**(a) Frames:** AR 1440 `117:1357` · AR 768 `120:7634` · EN 1440 `123:11016` · EN 768 `123:14268`.

**(b) Layout:** same as 2.1.

**(c) Table:**

| Col (logical) | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Provider and invoice | المزوّد والفاتورة / Provider and invoice | «شركة الواحة للمستلزمات» + «WH-INV-20931» | `providers.name`, `invoices.number` (the provider's own number, LTR) | shown |
| Purchase order | أمر الشراء / Purchase order | «أمر PO-1448-125» + «قفازات وكمامات وأغطية رأس» | `orderRef.id` (`cells.po`); `purchaseOrders.title` when set, else the line summary | hidden |
| Date | التاريخ / Date | «وصلت 1/07/1448» + «تستحق 1/08/1448» | `issuedAt` (`cells.received`); due / was due / paid as 2.1 | hidden |
| Invoice status | حالة الفاتورة / Invoice status | Badge | table below | shown |
| Total with VAT | الإجمالي مع الضريبة / Total with VAT | «12,236.00 ر.س» | `total` | shown |
| ⋯ | — | `more` | proposal: «شوف الفاتورة» / «سدّد الفاتورة» (→ `?pay=<id>`) / «شوف أمر الشراء» (→ `/purchase-orders/<poId>`) | shown |

**Purchase display status:**

| Condition (first match) | Key | Badge | AR / EN |
|---|---|---|---|
| balance = 0 and no pending payment | paid | Success Soft | انسدّت / Paid |
| an outgoing payment with `status:'pending'` covers the balance | transferring | Info Soft | قيد التحويل / `transferring` "Transfer in progress" (EN not drawn; proposal) |
| `dueAt < today` and balance > 0 | overdue | Destructive Soft | `overdue` (same key as sales) |
| `dueAt − today ≤ 7` days | dueSoon | Warning Soft | تستحق بعد 3 أيام / Due in 3 days (`status.dueIn`, `{days}` plural) |
| otherwise | awaiting | Secondary Soft | بانتظار السداد / Awaiting payment |

Rows seen: WH-INV-20931 Al Waha · PO-125 · Awaiting payment · 12,236.00; NV-77804 Nova · PO-121 «مسحات كحولية · 100 علبة» · Due in 3 days · 2,185.00; RM-3318 Al Riaya Medical Trading · PO-118 «شاش معقم · 120 علبة» · Paid · 3,450.00; WH-INV-20544 Al Waha · PO-109 «قفازات نيتريل · 200 علبة» · Paid 10/06/1448 · 5,060.00.
- ⚠ WH-INV-20931 = **8,452.50** (decision 8: 7,350.00 + 1,102.50). Figma's 12,236.00 is the pre-decision number.
- ⚠ NV-77804 points at **PO-1448-101** and RM-3318 at **PO-1448-100** (decision 6.16 re-pointing), not PO-121 / PO-118.
- ⚠ Count 22 → seed 38 purchase invoices (36 paid, 2 awaiting). The generated ones are large (§3.T-6).
- ⚠ WH-INV-20931 exists while PO-1448-125 is still `shipped` (not received). Keep: the provider billed on dispatch; "Pay" is allowed before receipt (proposal: show a Warning alert in the Pay sheet when the PO isn't received yet, `pay.notReceived_proposed`).

Row click: WH-INV-20931 row → **Pay sheet** `119:4019` (wired; 768 `120:9697`). Proposal: unpaid rows open the Pay sheet over the list (`?pay=<id>`), paid rows → `/invoices/[id]` (purchase detail, not designed; §2.4 note).

### 2.3 Payments tab

**(a) Frames:** AR 1440 `117:2162` · AR 768 `120:8298` · EN 1440 `123:12112` · EN 768 `123:15120`.

**(c) Table:**

| Col (logical) | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Party and payment | الطرف والدفعة / Party and payment | «مؤسسة النخبة الطبية» + «PAY-1448-0141» | the invoice's `counterpartyId` → `providers.name`; `payments.id` | shown |
| Method | الطريقة / Method | «تحويل بنكي» + «لفاتورة INV-1448-0312» | `method` label (`methods.*`); `invoiceId` (`cells.forInvoice`) | hidden |
| Date | التاريخ / Date | «25/06/1448 10:15 ص» | `at`: Hijri numeric + `formatTime` | hidden |
| Direction | الاتجاه / Direction | Badge | in → «وصلتك» Success / "Received"; out → «انصرفت منك» Secondary / "Paid out"; out + `status:'pending'` → «قيد التحويل» Info (proposal) | shown |
| Amount | المبلغ / Amount | «+634.80 ر.س» / «−3,450.00 ر.س» | `amount` signed by direction (`formatMoney(…, {sign:'always'})`); EN "+SAR 634.80" | shown |
| ⋯ | — | `more` | proposal: «شوف الفاتورة» / «نزّل الإيصال» | shown |

⚠ The Payments header «الطريقة» is not in the AR dump (the header row read «المبلغ | الاتجاه | التاريخ | … | الطرف والدفعة» at 768 only); AR 1440 header = «الطرف والدفعة · الطريقة · التاريخ · الاتجاه · المبلغ» by analogy with EN "Party and payment · Method · Date · Direction · Amount". The AR word «الطريقة» is a proposal (`table.method`), confirm with the design chat.

Rows seen: PAY-0141 Al Nukhba bank transfer INV-0312 +634.80; PAY-0138 Al Basma mada INV-0305 +423.20; PAY-0136 Al Riaya Medical Trading bank transfer RM-3318 −3,450.00; PAY-0131 Al Shifa bank transfer INV-0288 +1,120.00.
- ⚠ PAY-0141 is dated **1/07/1448 5:35 ص** (decision 41), PAY-0131 is **+1,120.10** (decision 6.17).
- ⚠ Count 46 → seed 71 (35 in 90 days).
- Seed `payments` has no `status` / `branchId`; Wave 5 adds optional `status` (`'settled'` default, `'pending'` for an unconfirmed transfer out) and `byUserId`, `note` (decision 55 proposal).

No row link in Figma. Proposal: row → the invoice detail.

### 2.4 Invoice detail (INV-1448-0318, sales)

**(a) Frames:** AR 1440 `118:1829` · AR 768 `120:8958` · EN 1440 `123:15972` · EN 768 `123:24246`.

**(b) Layout, 1440** (`gap-6`):
1. Crumb (Dashboard Header): «الرئيسية › الفواتير والمدفوعات › INV-1448-0318» (`supply/page-crumbs.jsx`).
2. **Page Header Desktop**: title + subtitle + Outline «سجّل دفعة» (`wallet-money`, → Record dialog `119:3357`) + Default «أرسل الفاتورة» (`send-2`, → Send sheet `119:2940`).
3. **Alert Info** (`info-circle`), full width.
4. **Parties** row, `grid-cols-3 gap-6`, equal height (`h-full` + Spacer): logical **Seller → Buyer → Invoice details**.
5. **Card / Invoice lines** full width: header + Data Table + Totals block (360 wide at the logical end).
6. **Payment** row, `grid-cols-2 gap-6`, equal height: logical **Payment status → Where it was sent**.

**768:** Page Header Mobile with one round primary Icon Button `send-2` (→ Send sheet `120:9415`); then Alert; cards stacked in order Seller → Buyer → Invoice details → Invoice lines → Payment status → Where it was sent; then an **Actions** row at the bottom: Outline «سجّل دفعة» (→ `120:9560`) + Default «أرسل الفاتورة» (→ `120:9415`), primary rightmost. Invoice lines at 768 show 3 columns (Product [name + «40 علبة · GZ-10-100»], Batch, Before VAT); VAT and Qty-and-price columns hidden.

**(c) Elements**

Page Header:

| Element | AR | EN | Data |
|---|---|---|---|
| Title | فاتورة ضريبية INV-1448-0318 | Tax invoice INV-1448-0318 | `detail.title` + `id`. Purchase invoices: `detail.titlePurchase_proposed` «فاتورة مزوّد {number}» |
| Subtitle | مجمع الشفاء الطبي · طلب SO-1448-071 · تستحق 29 رجب 1448 | Al Shifa Medical Complex · Order SO-1448-071 · Due 29 Rajab 1448 | party name · `orderRef.id` · `dueAt` long Hijri (`detail.subtitle`) |
| Secondary | سجّل دفعة | Record payment | hidden when balance = 0 |
| Primary | أرسل الفاتورة | Send invoice | always (re-send allowed) |

Alert Info «فاتورة إلكترونية معتمدة» / "Approved e-invoice", body «انرفعت لهيئة الزكاة والضريبة والجمارك 29/06/1448 الساعة 4:12 م، ورمز QR مطبوع على نسخة PDF.» / "Reported to ZATCA on 29/06/1448 at 4:12 PM; the QR code is printed on the PDF copy." Data: `zatcaReportedAt` (date + time). Hidden when null (purchase invoices: not ours to report; proposal: no alert). Mocked: issuing an invoice stamps `zatcaReportedAt = at` (§5.1 A).

Card / Seller («البائع» / "Seller"), key-value lines (label at start, value at end):

| Label AR / EN | Value (Figma) | Data |
|---|---|---|
| المنشأة / Business | صيدلية الريحان · فرع النخيل | `org.shortName` · `org.branches[so.branchId].name` (`detail.businessBranch`). EN shows only "Al Rayhan Pharmacy" (no branch) ⚠ EN/AR differ: proposal use the AR pattern in both |
| الرقم الضريبي / VAT number | 310245873600003 | `org.vatNo` ⚠ seed placeholder **300000000000001** (decision 17) |
| السجل التجاري / Commercial reg. | 1010458721 | `org.cr` ⚠ seed **1000000001** |
| العنوان / Address | الرياض · حي النخيل | `org.city` · branch `area` (`detail.address`) |

Card / Buyer («المشتري» / "Buyer"): same four lines from `providers[counterpartyId]`: Business = name · `so.deliverTo` («فرع الملز»); VAT `vatNo` (⚠ placeholder 300000000000011, decision 17); CR `cr`; Address `city` · `area`. ⚠ EN again drops the branch.

Card / Invoice details («بيانات الفاتورة» / "Invoice details"): Issue date `issuedAt` · Supply date `supplyDate` · Due date `dueAt` (all short numeric Hijri) · Payment terms «آجل 30 يوم» / "30-day terms" (`so.paymentTerms` 'net-30' → `terms.net` `{days}`; purchase: `po.paymentTerms`).

Card / Invoice lines: title «بنود الفاتورة» / "Invoice lines", subtitle «منتج واحد من طلب SO-1448-071» / "1 product from order SO-1448-071" (`lines.subtitle`, `{count}` plural + `{order}`). Table:

| Col (logical) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | «شاش معقم مقاس 10 سم (100 قطعة)» + «GZ-10-100» | `products.name` + **canonical** `products.code` (decision 2: NS-GZE-1010; GZ-10-100 is an alias) ⚠ | shown (+ qty under the name) |
| Quantity and price | الكمية والسعر / Quantity and price | «40 علبة» + «18.40 ر.س للعلبة» | `lines[].qty` + unit; `priceHalalas` (`lines.perUnit`) | hidden |
| Batch | التشغيلة / Batch | «B-2609-0233» + «تنتهي 15 شعبان 1448» | the line's picks (`picksOf(so.lines[i])`; stored on the invoice line as `batchIds` at issue, §5.1 A), each batch id + `expiry` long Hijri. ⚠ Seed expiry 2026-12-25 = **16 رجب 1448** (decision 4) | shown |
| VAT | الضريبة / VAT | Badge Outline «15%» | `org.vatRatePct` | hidden |
| Before VAT | قبل الضريبة / Before VAT | «736.00 ر.س» | round(qty × price) (VAT-inclusive invoices: `netFromGross`) | shown |

Totals (logical end, 360): «المجموع قبل الضريبة» 736.00 (`subtotal`) · «ضريبة القيمة المضافة 15%» 110.40 (`vat`) · «الإجمالي مع الضريبة» 846.40 (`total`, Label weight). Seed ✓.

Card / Payment status («حالة الدفع» / "Payment status"), subtitle «آجل 30 يوم، باقي لها 28 يوم» / "30-day terms, 28 days left" (`pay.subtitle`; overdue → `pay.subtitleOverdue_proposed`; paid → `pay.subtitlePaid_proposed`). Lines: المبلغ / Amount = `total`; المدفوع / Paid = Σ payments in; الباقي / Balance = total − paid (Label weight). Bottom: Button Outline full width «ذكّرهم بالدفع» / "Send a reminder" (`sms` icon) → **Send sheet** (wired) in reminder mode (proposal: same sheet, message prefilled with `send.reminderMessage_proposed`, template `invoice-reminder`). Hidden when balance = 0.

Card / Where it was sent («وين انرسلت» / "Where it was sent", subtitle «نسخة PDF ورابط يفتحونه بدون حساب» / "A PDF copy and a link they open without an account"). One line per channel, label = channel + address, value = state:

| Channel line (label) | Value | Data |
|---|---|---|
| واتساب · 0551234567 / WhatsApp · 0551234567 | انرسلت 29/06/1448 / Sent 29/06/1448 | `sentVia.whatsapp.at`; address = party `contact.whatsapp` (⚠ seed placeholder 055 000 1102) |
| الإيميل · accounts@alshifa.sa / Email · … | انفتحت 30/06/1448 / Opened 30/06/1448 | `sentVia.email.openedAt` ?? `.at` («انرسلت»); address `contact.email` (⚠ seed accounts@alshifa-complex.example) |
| رسالة SMS / SMS | ما انرسلت / Not sent | `sentVia.sms` null |
| (printed) | — | not drawn; proposal: line «نسخة مطبوعة» with «انطبعت» when `sentVia.printed` |

Seed: only INV-0318 has `sentVia`; others → every line «ما انرسلت».

**Purchase invoice detail** (not designed): proposal = same layout with Seller = the provider, Buyer = us, no ZATCA alert, Payment card button «سدّد الفاتورة» (→ `?pay=1`) instead of the reminder, no "Where it was sent" card (Payment row becomes one full-width card). Lines from the invoice (as billed); batch column = the GRN batches for that PO (`receipts.lines[].batchId`).

### 2.5 Send sheet (INV-1448-0318)

**(a) Frames:** AR 1440 `119:2940` · AR 768 `120:9415` · EN 1440 `123:16812` · EN 768 `123:24888`.

**(b) Layout:** Sheet 400, full height, `p-6 gap-6`: Header (title + description, Close Icon Button Ghost sm `nabdi-x` at the logical end) · Body `gap-4` · Footer `gap-2` [Outline «إلغاء», Default «أرسل الفاتورة»] (primary rightmost). 768: same Sheet 400 from the logical end.

**(c) Elements**

| Element | DS | AR | EN | Data / behaviour |
|---|---|---|---|---|
| Title | Sheet title | أرسل الفاتورة INV-1448-0318 | Send invoice INV-1448-0318 | `send.title` `{id}` |
| Description | — | مجمع الشفاء الطبي · 846.40 ر.س | Al Shifa Medical Complex · SAR 846.40 | party name · `total` |
| Legend | Label | وين ترسلها؟ | Where to send it? | `ChannelRows legend` |
| Rows | `supply/channel-rows.jsx` | واتساب 0551234567 ☑ · رسالة SMS 0551234567 ☐ · الإيميل accounts@alshifa.sa ☑ · نسخة مطبوعة «تنطبع على ورق A4 مع رمز QR من طابعة الفرع» ☐ | WhatsApp · SMS · Email · Printed copy "Printed on A4 with the QR code, from the branch printer" | details from party `contact` (whatsapp ?? phone, phone, email). Default checked = channels used last time for this party, else WhatsApp + Email (Figma). ⚠ `channel-rows.jsx` EN print detail reads "Printed on A4 with a QR code at the branch printer": update to Figma's EN (lead file) |
| Message | Field + Textarea (Field Show description=off) | رسالة مع الفاتورة (اختياري) · «السلام عليكم، مرفقة فاتورة طلبكم SO-1448-071 وتستحق 29 رجب 1448. شاكرين لكم.» | Message with the invoice (optional) · "Hello, attached is the invoice for your order SO-1448-071, due 29 Rajab 1448. Thank you." | prefilled `send.defaultMessage` `{order}`, `{due}`; editable, max 500 |
| Alert Info | Alert | يوصلهم PDF ورابط · «يفتحون الفاتورة من الرابط بدون حساب في نبضي، وتشوف هنا إذا انفتحت.» | They get a PDF and a link · "They open the invoice from the link without a Nabdi account, and you see here when it is opened." | static |
| Cancel | Button Outline | إلغاء | Cancel | → detail (wired) |
| Send | Button Default | أرسل الفاتورة | Send invoice | → Sent toast (wired). Disabled with no channel checked. POST `invoices/send` → `sendInvoiceLocked` (§5.1 A) |

Validation: ≥ 1 channel (`channelsInvalid`); a channel with no address is skipped by `sendToPartyLocked` (`skipped`) → toast description lists only the channels that went; all skipped → 409 `notSent`.

### 2.6 Sent toast

Frames `119:3236` / EN `123:17744`. Toast Tone=Success, `tick-circle`, button Outline sm «تمام» / "OK" (dismiss; wired → detail).
- Title «انرسلت الفاتورة لمجمع الشفاء الطبي» / "Invoice sent to Al Shifa Medical Complex" (`toasts.sentTitle` `{party}`).
- Body «بالواتساب والإيميل، وبنعلمك إذا انفتحت.» / "By WhatsApp and email; we’ll let you know when it is opened." (`toasts.sentBody` `{channels}` = an ICU list built from the sent channels: `channels.*` joined with «و» / "and"). Printed only → `toasts.sentPrinted_proposed`.

### 2.7 Record payment dialog (sales, money in)

**(a) Frames:** from detail AR 1440 `119:3357` · 768 `120:9560` · EN `123:18612` / `123:25610`; from the list AR 1440 `119:3630` · 768 `120:9755` · EN `123:19561` / `123:27360`. Both variants show the same INV-0318 content.

**(b) Layout:** Dialog **512**, `p-6 gap-5`: Header (title + description + Close) · Body `gap-4` · Footer [Outline «إلغاء», Default «سجّل الدفعة»]. 768: same dialog width 512 centred (Figma); code: `nabdi/responsive-dialog.jsx` (Drawer below md, as Wave 3/4).

**(c) Elements**

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title | — | سجّل دفعة وصلتك | Record a payment you received | `record.title` |
| Description | — | تنقفل الفاتورة إذا وصلك المبلغ كامل. | The invoice closes when the full amount is received. | |
| Invoice picker (list only) | **not drawn** | — | — | From the page header there is no invoice yet. Proposal: a DS **Select** «الفاتورة» / "Invoice" (`record.invoice_proposed`) above the summary, options = sales invoices with balance > 0 (id · party · balance), default = the oldest overdue, else the nearest due. From the ⋯ menu / detail the invoice is fixed and the Select is hidden. Figma's list variant shows INV-0318 preselected (⚠ seed: the default would be INV-0297, overdue) |
| Summary | `supply/summary-box.jsx` | الفاتورة INV-1448-0318 · المشتري مجمع الشفاء الطبي · الباقي عليهم 846.40 ر.س | Invoice · Buyer · Balance due | `id`, party, balance |
| Amount | Field (required) + Input Group Type=Currency | المبلغ اللي وصلك * · 846.40 ر.س | Amount received * · 846.40 SAR | default = balance. Integer halalas > 0 and ≤ balance (`amountTooHigh`); partial allowed → `partly-paid` |
| Payment date | Field (required) + Date Field Calendar=Hijri | تاريخ الدفعة * · 1 رجب 1448 | Payment date * · 1 Rajab 1448 | default today; not after today (`dateInFuture`), not before `issuedAt` (`dateBeforeInvoice`) |
| Method | Field (required) + Select | طريقة الدفع * · تحويل بنكي | Payment method * · Bank transfer | options `methods.bankTransfer` / `methods.mada` / `methods.cash_proposed` |
| Reference | Field with description + Input | رقم المرجع · TRX-55102 · «من إشعار التحويل البنكي» | Reference number · TRX-55102 · "From the bank transfer notice" | optional, max 40, LTR. Description changes with method (mada → `record.refHintMada_proposed`) |
| Cancel | Outline | إلغاء | Cancel | → back (wired) |
| Record | Default | سجّل الدفعة | Record payment | POST `invoices/record-payment` → `recordPaymentLocked` (§5.1 B) → Recorded toast (wired) |

Pair row order: the AR children list is `[Payment date, Payment method]` visually left→right, so logically **Method → Date**, matching the EN frame ("Payment method" then "Payment date"). Build Method first, Date second.

### 2.8 Recorded toast

Frames `119:3812` / EN `123:20768`. Title «سجّلنا دفعة مجمع الشفاء الطبي» / "Al Shifa Medical Complex’s payment is recorded" (`toasts.recordedTitle` `{party}`); body «846.40 ر.س، والفاتورة انسدّت كاملة.» / "SAR 846.40; the invoice is fully paid." (`toasts.recordedBody`; partial → `toasts.recordedPartial_proposed` with `{balance}`). Button «تمام» / "OK". After it: stats 1 / 2 / 4 and the row update on `router.refresh()` (WAVE1 §14: owed 518.00 → seed 1,677.20; collected +846.40).

### 2.9 Pay sheet (purchase, money out)

**(a) Frames:** AR 1440 `119:4019` · AR 768 `120:9697` · EN 1440 `123:21886` · EN 768 `123:26364`.

**(b) Layout:** Sheet 400, `p-6 gap-6`, Footer [Outline «إلغاء», Default «سدّد 12,236.00 ر.س»].

**(c) Elements**

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title | — | سدّد فاتورة شركة الواحة للمستلزمات | Pay Al Waha Supplies Co.’s invoice | `pay.title` `{party}` |
| Description | — | تستحق 1 شعبان 1448 · WH-INV-20931 | Due 1 Shaban 1448 · WH-INV-20931 | `dueAt` long Hijri · `number` |
| Summary | summary-box | أمر الشراء PO-1448-125 · قبل الضريبة 10,640.00 ر.س · ضريبة القيمة المضافة 15% 1,596.00 ر.س · الإجمالي 12,236.00 ر.س | Purchase order · Before VAT · VAT 15% · Total | `orderRef.id`, `subtotal`, `vat`, `total`. ⚠ Seed 7,350.00 / 1,102.50 / **8,452.50** (decision 8). With a part already paid: add a «الباقي» line (proposal) |
| Legend | Label | طريقة الدفع | Payment method | |
| Bank transfer | Radio Card Selected=Yes, `wallet-money` | تحويل بنكي · «يوصلهم خلال يوم عمل، بدون رسوم» | Bank transfer · "Arrives within 1 business day, no fees" | method `bank-transfer` → payment `status:'pending'` (§5.1 B) |
| mada card | Radio Card, `card` | بطاقة مدى للشركة · «يوصلهم فوراً» | Company mada card · "Arrives instantly" | method `mada` → `status:'settled'`, invoice paid at once |
| From account | Field + Select | من حساب * · الحساب الجاري ····4821 | From account * · Current account ····4821 | `org.bank.payoutLabel` (⚠ seed «الحساب الجاري ····0001», decision 17). One option in v1. Hidden for mada (proposal; the card is the account) |
| Payment date | Field + Date Field Hijri | تاريخ الدفع * · 1 رجب 1448 | Payment date * · 1 Rajab 1448 | default today; not in the past before `issuedAt`, not after `dueAt + 365` (sanity); future dates allowed = scheduled (proposal: v1 allows only today, `dateNotToday_proposed`) |
| Amount | Field + Input Group Currency | المبلغ * · 12,236.00 ر.س | Amount * · 12,236.00 SAR | default balance; > 0 and ≤ balance |
| Alert Info | Alert | المزوّد يوصله إشعار بالدفعة · «مع رقم المرجع، والفاتورة تنقفل أول ما يأكد الاستلام.» | The provider is notified of the payment · "With the reference number; the invoice closes once they confirm receipt." | static. The notice goes out via `sendToPartyLocked` (template `payment-sent`, channels whatsapp + email; never app-only) |
| Pay | Default | سدّد 12,236.00 ر.س | Pay SAR 12,236.00 | `pay.submit` `{amount}` (live with the Amount field). POST `invoices/pay` → `payPurchaseInvoiceLocked` → Paid toast |

EN order: "Amount" then "Payment date" (EN Pair row); AR children `[Payment date, Amount]` → logical Amount → Date. Build Amount first.

⚠ «يأكد» in the alert body is a spelling slip for «يأكّد/يؤكد»; Saudi register keeps «يأكد»: report only (§2.C #6).

### 2.10 Paid toast

Frames `119:4296` / EN `123:23130`. Title «انصرفت دفعة شركة الواحة للمستلزمات» / "Payment to Al Waha Supplies Co. sent" (`toasts.paidTitle`); body «12,236.00 ر.س بتحويل بنكي، توصلهم خلال يوم عمل.» / "SAR 12,236.00 by bank transfer; arrives within 1 business day." (`toasts.paidBodyTransfer`; mada → `toasts.paidBodyMada_proposed`). Button «تمام». The frame's background shows the row badge «قيد التحويل» (Info) and stat 3 = 2,185.00 (read from the screenshot; the background is not a live dump).

### 2.11 States (1440 designed; 768 = same blocks stacked)

| State | Frame | Blocks | Copy |
|---|---|---|---|
| Loading | `120:5369` / EN `123:28324` | real page top + tabs; 4 **Skeleton Type=Card** 262×166 (stats); Skeleton 1120×48 (filter); Skeleton 1120×420 (table) | aria `states.loading` |
| Empty (sales) | `120:5519` / EN `123:29039` | page top + tabs; Card 1120×416 with `ui/empty.jsx` icon `receipt-2` | «ما عندك فواتير مبيعات للحين» / "No sales invoices yet"; «أول ما ينسلّم طلب بيع، تطلع فاتورته الضريبية هنا تلقائياً وتقدر ترسلها للمشتري.» / "As soon as a sales order is delivered, its tax invoice appears here automatically and you can send it to the buyer."; Button Default «شوف طلبات البيع» / "View sales orders" → `/sales-orders/completed` (not wired) |
| Error | `120:5671` / EN `123:29760` | page top; Error row: Alert Destructive (`info-circle`) + Button Outline «حاول مرة ثانية» (`refresh`) at the logical end; skeleton stats + table | «ما قدرنا نحمّل الفواتير» / "We couldn’t load the invoices"; «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» / "Something went wrong with the connection. Try again, and contact support if it keeps happening."; retry label = `actions.tryAgain` «جرّب مرة ثانية» (WAVE4 §5.4 #1) |

Purchase / Payments empties not designed → `states.noPurchases*_proposed`, `states.noPayments*_proposed` (same Empty block, icons `receipt-2` / `wallet-money`). No-results (filters) → `states.noResults*_proposed` with «مسح الفلاتر».

### 2.D DS gaps (Invoices)

1. **Invoice picker in the Record dialog** (list entry point) is not drawn (§2.7). Compose with Field + Select.
2. **Purchase invoice detail** is not designed (§2.4 note). Reuse the sales layout.
3. **Row ⋯ menus** are not designed on any tab (proposals per tab).
4. **Toast with a single "OK" button** («تمام»): the button only dismisses. Sonner toasts close themselves; keep the action as a dismiss (`notify.success(title, {description, action:{label, onClick: dismiss}})`). Layer name "Toast / Received" everywhere (WAVE4 §5.3 #7).
5. **Printed line in "Where it was sent"** is missing (only WhatsApp / Email / SMS lines are drawn).
6. **Transfer-in-progress badge** exists only in the toast background (screenshot), no EN copy.
7. **Filter Bar period slot** holds a preset in a Date Field (Select in code, as Waves 3/4).
8. **Dialog width** 512 (Record) vs 560 (Export, Rate) on the next pages: follow Figma per dialog.

### 2.C Copy-rule and consistency problems (Invoices), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Error state | «حاول مرة ثانية» vs shipped «جرّب مرة ثانية» | keep «جرّب مرة ثانية» (lead decision since Wave 3) |
| 2 | Detail Seller / Buyer (EN) | EN drops the branch ("Al Rayhan Pharmacy") while AR shows «صيدلية الريحان · فرع النخيل» | show the branch in both |
| 3 | Detail lines | alias GZ-10-100 shown as the code | canonical `products.code` (decision 2) |
| 4 | Detail batch | «تنتهي 15 شعبان 1448» vs seed 16 Rajab (decision 4) | data wins |
| 5 | Stats | badges repeat the value / caption count | drop them (design chat) |
| 6 | Pay sheet alert | «يأكد» | «يأكّد» (spelling); Saudi register fine |
| 7 | Sales row 2 | «كمامات طبية» on INV-0297 vs seed tourniquets (decision 34) | data wins |
| 8 | Figma numbers | 12,236.00, 14,421.00, 1,364.40, 38/22/46 counts, PAY-0141 date | data wins (§2.0–2.3) |
| 9 | `channel-rows.jsx` | EN print detail differs from Figma | Figma's EN (lead file) |
| 10 | All toasts | «تمام» is fine; no «تم» anywhere ✓. «الإشعارات» not used on this page | — |

Checked and fine: Saudi Arabic throughout («وصلتك», «انصرفت منك», «ما انسدّت», «ذكّرهم بالدفع»); «تشغيلة» on the detail line; Outline secondaries (no ghost text buttons; the only Ghost is the icon-only `more` / Close, as in the DS); no gold; Hijri date fields; Latin digits.

### 2.M Messages (`messages/{ar,en}/invoices.json`, both `{}` today)

Word for word from Figma; `_proposed` = undesigned. Arabic plurals use `one / two / few / other` (add `many` = `other` text where the ICU engine wants it); EN `one / other`. Amounts and dates arrive pre-formatted (`{amount}`, `{date}`) from `lib/format.js`.

**AR**

```json
{
  "title": "الفواتير والمدفوعات",
  "subtitle": "فواتيرك الضريبية للمشترين، وفواتير المزوّدين عليك، وكل دفعة دخلت أو طلعت.",
  "crumbs": { "home": "الرئيسية", "invoices": "الفواتير والمدفوعات" },
  "actions": {
    "exportStatement": "صدّر كشف حساب",
    "recordPayment": "سجّل دفعة",
    "sendInvoice": "أرسل الفاتورة",
    "sendReminder": "ذكّرهم بالدفع",
    "payInvoice_proposed": "سدّد الفاتورة",
    "viewInvoice_proposed": "شوف الفاتورة",
    "viewPo_proposed": "شوف أمر الشراء",
    "downloadPdf_proposed": "نزّل PDF",
    "downloadReceipt_proposed": "نزّل الإيصال",
    "viewSalesOrders": "شوف طلبات البيع",
    "cancel": "إلغاء",
    "ok": "تمام",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر"
  },
  "tabs": { "label": "أقسام الفواتير", "sales": "فواتير المبيعات", "purchases": "فواتير المشتريات", "payments": "المدفوعات" },
  "kpi": {
    "owed": "لك عند المشترين",
    "owedCount": "{count, plural, one {فاتورة وحدة ما انسدّت} two {فاتورتين ما انسدّت} few {{count} فواتير ما انسدّت} other {{count} فاتورة ما انسدّت}}",
    "overdue": "متأخرة عن موعدها",
    "overdueCount": "{count, plural, one {فاتورة وحدة متأخرة {days} أيام} two {فاتورتين، أقدمها متأخرة {days} أيام} few {{count} فواتير، أقدمها متأخرة {days} أيام} other {{count} فاتورة، أقدمها متأخرة {days} أيام}}",
    "overdueNone_proposed": "ما عندك متأخرات",
    "youOwe": "عليك للمزوّدين",
    "nearestDue": "{days, plural, one {أقربها تستحق بكرة} two {أقربها تستحق بعد يومين} few {أقربها تستحق بعد {days} أيام} other {أقربها تستحق بعد {days} يوم}}",
    "nearestDueToday_proposed": "أقربها تستحق اليوم",
    "nearestOverdue_proposed": "وحدة منها فات موعدها",
    "collected": "تحصيل آخر 30 يوم",
    "collectedCount": "{count, plural, one {من دفعة وحدة وصلتك} two {من دفعتين وصلتك} few {من {count} دفعات وصلتك} other {من {count} دفعة وصلتك}}"
  },
  "filters": {
    "searchSales": "دوّر برقم الفاتورة أو المشتري",
    "searchPurchases": "دوّر برقم الفاتورة أو المزوّد",
    "searchPayments": "دوّر برقم الدفعة أو الطرف",
    "allBranches": "كل الفروع",
    "period": { "d30_proposed": "آخر 30 يوم", "d90": "آخر 90 يوم", "year_proposed": "هالسنة", "all_proposed": "كل الفترات" },
    "allStatuses": "كل الحالات",
    "inAndOut": "الداخل والطالع",
    "in_proposed": "الداخل بس",
    "out_proposed": "الطالع بس",
    "invoices": "{count, plural, one {فاتورة وحدة} two {فاتورتين} few {{count} فواتير} other {{count} فاتورة}}",
    "payments": "{count, plural, one {دفعة وحدة} two {دفعتين} few {{count} دفعات} other {{count} دفعة}}"
  },
  "table": {
    "buyerInvoice": "المشتري والفاتورة",
    "providerInvoice": "المزوّد والفاتورة",
    "partyPayment": "الطرف والدفعة",
    "order": "الطلب",
    "po": "أمر الشراء",
    "date": "التاريخ",
    "status": "حالة الفاتورة",
    "total": "الإجمالي مع الضريبة",
    "method": "الطريقة",
    "direction": "الاتجاه",
    "amount": "المبلغ",
    "summaryInvoices": "عرض {from} إلى {to} من {total, plural, one {فاتورة وحدة} two {فاتورتين} few {{total} فواتير} other {{total} فاتورة}}",
    "summaryPayments": "عرض {from} إلى {to} من {total, plural, one {دفعة وحدة} two {دفعتين} few {{total} دفعات} other {{total} دفعة}}"
  },
  "cells": {
    "order": "طلب {id}",
    "po": "أمر {id}",
    "lineSummary": "{product} · {qty} {unit}",
    "lineSummaryMore_proposed": "{product} و{count, plural, one {منتج ثاني} two {منتجين ثانيين} few {{count} منتجات ثانية} other {{count} منتج ثاني}}",
    "issued": "صدرت {date}",
    "received": "وصلت {date}",
    "due": "تستحق {date}",
    "wasDue": "استحقت {date}",
    "paidOn": "انسدّت {date}",
    "forInvoice": "لفاتورة {id}"
  },
  "status": {
    "due": "مستحقة",
    "paid": "انسدّت",
    "overdue": "{days, plural, one {متأخرة يوم} two {متأخرة يومين} few {متأخرة {days} أيام} other {متأخرة {days} يوم}}",
    "awaiting": "بانتظار السداد",
    "dueIn": "{days, plural, one {تستحق بكرة} two {تستحق بعد يومين} few {تستحق بعد {days} أيام} other {تستحق بعد {days} يوم}}",
    "transferring": "قيد التحويل",
    "partlyPaid_proposed": "مدفوعة جزئياً",
    "notSent_proposed": "ما انرسلت"
  },
  "direction": { "in": "وصلتك", "out": "انصرفت منك" },
  "methods": { "bankTransfer": "تحويل بنكي", "mada": "بطاقة مدى", "cash_proposed": "كاش" },
  "terms": { "net": "آجل {days} يوم", "cash_proposed": "كاش عند الاستلام" },
  "detail": {
    "title": "فاتورة ضريبية {id}",
    "titlePurchase_proposed": "فاتورة مزوّد {number}",
    "subtitle": "{party} · طلب {order} · تستحق {due}",
    "zatcaTitle": "فاتورة إلكترونية معتمدة",
    "zatcaBody": "انرفعت لهيئة الزكاة والضريبة والجمارك {date} الساعة {time}، ورمز QR مطبوع على نسخة PDF.",
    "seller": "البائع",
    "buyer": "المشتري",
    "invoiceDetails": "بيانات الفاتورة",
    "business": "المنشأة",
    "businessBranch": "{name} · {branch}",
    "vatNo": "الرقم الضريبي",
    "cr": "السجل التجاري",
    "address": "العنوان",
    "issueDate": "تاريخ الإصدار",
    "supplyDate": "تاريخ التوريد",
    "dueDate": "الاستحقاق",
    "paymentTerms": "شروط الدفع"
  },
  "lines": {
    "title": "بنود الفاتورة",
    "subtitle": "{count, plural, one {منتج واحد} two {منتجين} few {{count} منتجات} other {{count} منتج}} من طلب {order}",
    "product": "المنتج",
    "qtyPrice": "الكمية والسعر",
    "batch": "التشغيلة",
    "vat": "الضريبة",
    "beforeVat": "قبل الضريبة",
    "perUnit": "{price} للعلبة",
    "expires": "تنتهي {date}",
    "subtotal": "المجموع قبل الضريبة",
    "vatLine": "ضريبة القيمة المضافة {rate}",
    "total": "الإجمالي مع الضريبة"
  },
  "pay": {
    "statusTitle": "حالة الدفع",
    "subtitle": "آجل {terms} يوم، باقي لها {days} يوم",
    "subtitleOverdue_proposed": "فات موعدها من {days} يوم",
    "subtitlePaid_proposed": "انسدّت كاملة {date}",
    "amount": "المبلغ",
    "paid": "المدفوع",
    "balance": "الباقي"
  },
  "sentCard": {
    "title": "وين انرسلت",
    "subtitle": "نسخة PDF ورابط يفتحونه بدون حساب",
    "sent": "انرسلت {date}",
    "opened": "انفتحت {date}",
    "notSent": "ما انرسلت",
    "printed_proposed": "انطبعت {date}"
  },
  "send": {
    "title": "أرسل الفاتورة {id}",
    "description": "{party} · {amount}",
    "legend": "وين ترسلها؟",
    "message": "رسالة مع الفاتورة (اختياري)",
    "defaultMessage": "السلام عليكم، مرفقة فاتورة طلبكم {order} وتستحق {due}. شاكرين لكم.",
    "reminderMessage_proposed": "السلام عليكم، نذكّركم بفاتورة طلبكم {order} وتستحق {due}. شاكرين لكم.",
    "infoTitle": "يوصلهم PDF ورابط",
    "infoBody": "يفتحون الفاتورة من الرابط بدون حساب في نبضي، وتشوف هنا إذا انفتحت.",
    "submit": "أرسل الفاتورة"
  },
  "record": {
    "title": "سجّل دفعة وصلتك",
    "description": "تنقفل الفاتورة إذا وصلك المبلغ كامل.",
    "invoice_proposed": "الفاتورة",
    "summaryInvoice": "الفاتورة",
    "summaryBuyer": "المشتري",
    "summaryBalance": "الباقي عليهم",
    "amount": "المبلغ اللي وصلك",
    "date": "تاريخ الدفعة",
    "method": "طريقة الدفع",
    "ref": "رقم المرجع",
    "refHint": "من إشعار التحويل البنكي",
    "refHintMada_proposed": "من إيصال جهاز مدى",
    "submit": "سجّل الدفعة"
  },
  "payOut": {
    "title": "سدّد فاتورة {party}",
    "description": "تستحق {due} · {number}",
    "po": "أمر الشراء",
    "beforeVat": "قبل الضريبة",
    "vat": "ضريبة القيمة المضافة {rate}",
    "total": "الإجمالي",
    "balance_proposed": "الباقي",
    "methodLegend": "طريقة الدفع",
    "bankTransfer": "تحويل بنكي",
    "bankTransferHint": "يوصلهم خلال يوم عمل، بدون رسوم",
    "mada": "بطاقة مدى للشركة",
    "madaHint": "يوصلهم فوراً",
    "fromAccount": "من حساب",
    "date": "تاريخ الدفع",
    "amount": "المبلغ",
    "infoTitle": "المزوّد يوصله إشعار بالدفعة",
    "infoBody": "مع رقم المرجع، والفاتورة تنقفل أول ما يأكد الاستلام.",
    "notReceived_proposed": "أمر الشراء ما وصل للحين. تقدر تسدّد الحين أو تستنى لين تستلمه.",
    "submit": "سدّد {amount}"
  },
  "channels": { "whatsapp": "الواتساب", "sms": "رسالة SMS", "email": "الإيميل", "print": "نسخة مطبوعة" },
  "toasts": {
    "sentTitle": "انرسلت الفاتورة ل{party}",
    "sentBody": "ب{channels}، وبنعلمك إذا انفتحت.",
    "sentPrinted_proposed": "انطبعت الفاتورة من طابعة الفرع.",
    "recordedTitle": "سجّلنا دفعة {party}",
    "recordedBody": "{amount}، والفاتورة انسدّت كاملة.",
    "recordedPartial_proposed": "{amount}، وباقي عليهم {balance}.",
    "paidTitle": "انصرفت دفعة {party}",
    "paidBodyTransfer": "{amount} بتحويل بنكي، توصلهم خلال يوم عمل.",
    "paidBodyMada_proposed": "{amount} ببطاقة مدى، وصلتهم الحين.",
    "reminderTitle_proposed": "انرسل التذكير ل{party}",
    "exported_proposed": "نزل كشف الحساب"
  },
  "states": {
    "loading": "نحمّل الفواتير",
    "emptySalesTitle": "ما عندك فواتير مبيعات للحين",
    "emptySalesBody": "أول ما ينسلّم طلب بيع، تطلع فاتورته الضريبية هنا تلقائياً وتقدر ترسلها للمشتري.",
    "emptyPurchasesTitle_proposed": "ما عندك فواتير مشتريات للحين",
    "emptyPurchasesBody_proposed": "أول ما تستلم أمر شراء، تطلع فاتورة المزوّد هنا وتقدر تسدّدها.",
    "emptyPaymentsTitle_proposed": "ما فيه دفعات للحين",
    "emptyPaymentsBody_proposed": "كل دفعة تسجّلها أو تسدّدها تطلع هنا.",
    "noResultsTitle_proposed": "ما لقينا شي بهالفلاتر",
    "noResultsBody_proposed": "غيّر الفلاتر أو امسحها وشوف الكل.",
    "errorTitle": "ما قدرنا نحمّل الفواتير",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم."
  },
  "errors": {
    "invoiceNotFound": "ما لقينا الفاتورة.",
    "notSalesInvoice": "هذي فاتورة مزوّد، تسدّدها من فواتير المشتريات.",
    "notPurchaseInvoice": "هذي فاتورة مبيعات، تسجّل دفعتها من فواتير المبيعات.",
    "alreadyPaid": "الفاتورة انسدّت كاملة.",
    "amountInvalid": "اكتب مبلغ أكبر من صفر.",
    "amountTooHigh": "المبلغ أكبر من الباقي على الفاتورة.",
    "methodInvalid": "اختر طريقة الدفع.",
    "dateInFuture": "تاريخ الدفعة ما يكون بعد اليوم.",
    "dateBeforeInvoice": "تاريخ الدفعة قبل تاريخ الفاتورة.",
    "channelsInvalid": "اختر طريقة وحدة على الأقل.",
    "notSent": "ما قدرنا نرسلها، ما عندنا رقم أو إيميل للطرف الثاني.",
    "paymentPending": "فيه دفعة قيد التحويل على هالفاتورة.",
    "notAllowed": "ما عندك صلاحية على هالفرع."
  }
}
```

**EN**

```json
{
  "title": "Invoices & payments",
  "subtitle": "Your tax invoices to buyers, providers’ invoices to you, and every payment in or out.",
  "crumbs": { "home": "Home", "invoices": "Invoices & payments" },
  "actions": {
    "exportStatement": "Export statement",
    "recordPayment": "Record payment",
    "sendInvoice": "Send invoice",
    "sendReminder": "Send a reminder",
    "payInvoice_proposed": "Pay invoice",
    "viewInvoice_proposed": "View invoice",
    "viewPo_proposed": "View purchase order",
    "downloadPdf_proposed": "Download PDF",
    "downloadReceipt_proposed": "Download receipt",
    "viewSalesOrders": "View sales orders",
    "cancel": "Cancel",
    "ok": "OK",
    "close": "Close",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options"
  },
  "tabs": { "label": "Invoice sections", "sales": "Sales invoices", "purchases": "Purchase invoices", "payments": "Payments" },
  "kpi": {
    "owed": "Owed to you by buyers",
    "owedCount": "{count, plural, one {1 unpaid invoice} other {# unpaid invoices}}",
    "overdue": "Overdue",
    "overdueCount": "{count, plural, one {1 invoice, {days} days late} other {# invoices, oldest {days} days late}}",
    "overdueNone_proposed": "Nothing overdue",
    "youOwe": "You owe providers",
    "nearestDue": "{days, plural, one {The nearest is due tomorrow} other {The nearest is due in # days}}",
    "nearestDueToday_proposed": "The nearest is due today",
    "nearestOverdue_proposed": "One of them is past due",
    "collected": "Collected, last 30 days",
    "collectedCount": "{count, plural, one {From 1 payment received} other {From # payments received}}"
  },
  "filters": {
    "searchSales": "Search invoice number or buyer",
    "searchPurchases": "Search invoice number or provider",
    "searchPayments": "Search payment number or party",
    "allBranches": "All branches",
    "period": { "d30_proposed": "Last 30 days", "d90": "Last 90 days", "year_proposed": "This year", "all_proposed": "All time" },
    "allStatuses": "All statuses",
    "inAndOut": "In and out",
    "in_proposed": "In only",
    "out_proposed": "Out only",
    "invoices": "{count, plural, one {1 invoice} other {# invoices}}",
    "payments": "{count, plural, one {1 payment} other {# payments}}"
  },
  "table": {
    "buyerInvoice": "Buyer and invoice",
    "providerInvoice": "Provider and invoice",
    "partyPayment": "Party and payment",
    "order": "Order",
    "po": "Purchase order",
    "date": "Date",
    "status": "Invoice status",
    "total": "Total with VAT",
    "method": "Method",
    "direction": "Direction",
    "amount": "Amount",
    "summaryInvoices": "Showing {from} to {to} of {total, plural, one {1 invoice} other {# invoices}}",
    "summaryPayments": "Showing {from} to {to} of {total, plural, one {1 payment} other {# payments}}"
  },
  "cells": {
    "order": "Order {id}",
    "po": "PO {id}",
    "lineSummary": "{product} · {qty} {unit}",
    "lineSummaryMore_proposed": "{product} and {count, plural, one {1 more product} other {# more products}}",
    "issued": "Issued {date}",
    "received": "Received {date}",
    "due": "Due {date}",
    "wasDue": "Was due {date}",
    "paidOn": "Paid {date}",
    "forInvoice": "For invoice {id}"
  },
  "status": {
    "due": "Due",
    "paid": "Paid",
    "overdue": "{days, plural, one {1 day overdue} other {# days overdue}}",
    "awaiting": "Awaiting payment",
    "dueIn": "{days, plural, one {Due tomorrow} other {Due in # days}}",
    "transferring": "Transfer in progress",
    "partlyPaid_proposed": "Partly paid",
    "notSent_proposed": "Not sent"
  },
  "direction": { "in": "Received", "out": "Paid out" },
  "methods": { "bankTransfer": "Bank transfer", "mada": "mada card", "cash_proposed": "Cash" },
  "terms": { "net": "{days}-day terms", "cash_proposed": "Cash on delivery" },
  "detail": {
    "title": "Tax invoice {id}",
    "titlePurchase_proposed": "Provider invoice {number}",
    "subtitle": "{party} · Order {order} · Due {due}",
    "zatcaTitle": "Approved e-invoice",
    "zatcaBody": "Reported to ZATCA on {date} at {time}; the QR code is printed on the PDF copy.",
    "seller": "Seller",
    "buyer": "Buyer",
    "invoiceDetails": "Invoice details",
    "business": "Business",
    "businessBranch": "{name} · {branch}",
    "vatNo": "VAT number",
    "cr": "Commercial reg.",
    "address": "Address",
    "issueDate": "Issue date",
    "supplyDate": "Supply date",
    "dueDate": "Due date",
    "paymentTerms": "Payment terms"
  },
  "lines": {
    "title": "Invoice lines",
    "subtitle": "{count, plural, one {1 product} other {# products}} from order {order}",
    "product": "Product",
    "qtyPrice": "Quantity and price",
    "batch": "Batch",
    "vat": "VAT",
    "beforeVat": "Before VAT",
    "perUnit": "{price} per box",
    "expires": "Expires {date}",
    "subtotal": "Subtotal",
    "vatLine": "VAT {rate}",
    "total": "Total with VAT"
  },
  "pay": {
    "statusTitle": "Payment status",
    "subtitle": "{terms}-day terms, {days} days left",
    "subtitleOverdue_proposed": "Past due by {days} days",
    "subtitlePaid_proposed": "Fully paid {date}",
    "amount": "Amount",
    "paid": "Paid",
    "balance": "Balance"
  },
  "sentCard": {
    "title": "Where it was sent",
    "subtitle": "A PDF copy and a link they open without an account",
    "sent": "Sent {date}",
    "opened": "Opened {date}",
    "notSent": "Not sent",
    "printed_proposed": "Printed {date}"
  },
  "send": {
    "title": "Send invoice {id}",
    "description": "{party} · {amount}",
    "legend": "Where to send it?",
    "message": "Message with the invoice (optional)",
    "defaultMessage": "Hello, attached is the invoice for your order {order}, due {due}. Thank you.",
    "reminderMessage_proposed": "Hello, a reminder about the invoice for your order {order}, due {due}. Thank you.",
    "infoTitle": "They get a PDF and a link",
    "infoBody": "They open the invoice from the link without a Nabdi account, and you see here when it is opened.",
    "submit": "Send invoice"
  },
  "record": {
    "title": "Record a payment you received",
    "description": "The invoice closes when the full amount is received.",
    "invoice_proposed": "Invoice",
    "summaryInvoice": "Invoice",
    "summaryBuyer": "Buyer",
    "summaryBalance": "Balance due",
    "amount": "Amount received",
    "date": "Payment date",
    "method": "Payment method",
    "ref": "Reference number",
    "refHint": "From the bank transfer notice",
    "refHintMada_proposed": "From the mada terminal receipt",
    "submit": "Record payment"
  },
  "payOut": {
    "title": "Pay {party}’s invoice",
    "description": "Due {due} · {number}",
    "po": "Purchase order",
    "beforeVat": "Before VAT",
    "vat": "VAT {rate}",
    "total": "Total",
    "balance_proposed": "Balance",
    "methodLegend": "Payment method",
    "bankTransfer": "Bank transfer",
    "bankTransferHint": "Arrives within 1 business day, no fees",
    "mada": "Company mada card",
    "madaHint": "Arrives instantly",
    "fromAccount": "From account",
    "date": "Payment date",
    "amount": "Amount",
    "infoTitle": "The provider is notified of the payment",
    "infoBody": "With the reference number; the invoice closes once they confirm receipt.",
    "notReceived_proposed": "This purchase order hasn’t arrived yet. You can pay now or wait until you receive it.",
    "submit": "Pay {amount}"
  },
  "channels": { "whatsapp": "WhatsApp", "sms": "SMS", "email": "email", "print": "Printed copy" },
  "toasts": {
    "sentTitle": "Invoice sent to {party}",
    "sentBody": "By {channels}; we’ll let you know when it is opened.",
    "sentPrinted_proposed": "The invoice was printed at the branch printer.",
    "recordedTitle": "{party}’s payment is recorded",
    "recordedBody": "{amount}; the invoice is fully paid.",
    "recordedPartial_proposed": "{amount}; {balance} still due.",
    "paidTitle": "Payment to {party} sent",
    "paidBodyTransfer": "{amount} by bank transfer; arrives within 1 business day.",
    "paidBodyMada_proposed": "{amount} by mada card; it has arrived.",
    "reminderTitle_proposed": "Reminder sent to {party}",
    "exported_proposed": "Statement downloaded"
  },
  "states": {
    "loading": "Loading invoices",
    "emptySalesTitle": "No sales invoices yet",
    "emptySalesBody": "As soon as a sales order is delivered, its tax invoice appears here automatically and you can send it to the buyer.",
    "emptyPurchasesTitle_proposed": "No purchase invoices yet",
    "emptyPurchasesBody_proposed": "As soon as you receive a purchase order, the provider’s invoice appears here and you can pay it.",
    "emptyPaymentsTitle_proposed": "No payments yet",
    "emptyPaymentsBody_proposed": "Every payment you record or make appears here.",
    "noResultsTitle_proposed": "Nothing matches these filters",
    "noResultsBody_proposed": "Change or clear the filters to see everything.",
    "errorTitle": "We couldn’t load the invoices",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening."
  },
  "errors": {
    "invoiceNotFound": "We couldn’t find this invoice.",
    "notSalesInvoice": "This is a provider invoice; pay it from Purchase invoices.",
    "notPurchaseInvoice": "This is a sales invoice; record its payment from Sales invoices.",
    "alreadyPaid": "This invoice is fully paid.",
    "amountInvalid": "Enter an amount above zero.",
    "amountTooHigh": "The amount is more than the invoice balance.",
    "methodInvalid": "Choose a payment method.",
    "dateInFuture": "The payment date can’t be after today.",
    "dateBeforeInvoice": "The payment date is before the invoice date.",
    "channelsInvalid": "Choose at least one way to send it.",
    "notSent": "We couldn’t send it: there’s no number or email for the other party.",
    "paymentPending": "A transfer is already in progress for this invoice.",
    "notAllowed": "You don’t have access to this branch."
  }
}
```

Notes: `channels.*` here are the in-sentence forms for the toast list (AR «الواتساب والإيميل» with the «ب» prefix in `sentBody`; build the list with `Intl.ListFormat(locale, {type:'conjunction'})`); the channel **rows** keep their labels in `supply/channel-rows.jsx` (lead file, via `common` messages).

### 2.X Contracts (Invoices)

| Action route | Body | Server function | Success | Errors |
|---|---|---|---|---|
| `POST /api/actions/invoices/send` | `{invoiceId, channels:['whatsapp'\|'sms'\|'email'\|'print'], message?, reminder?:boolean}` | `sendInvoiceLocked` (§5.1 A) | `{invoice}` with merged `sentVia`; toast lists `sentVia` keys that went | 404 `invoiceNotFound`, 400 `channelsInvalid`, 409 `notSent`, 403 `notAllowed` |
| `POST /api/actions/invoices/record-payment` | `{invoiceId, amountHalalas, at (ISO date), method, ref?}` | `recordPaymentLocked` | `{payment, invoice, balanceHalalas}` | 404, 400 `notSalesInvoice` / `amountInvalid` / `amountTooHigh` / `methodInvalid` / `dateInFuture` / `dateBeforeInvoice`, 409 `alreadyPaid`, 403 |
| `POST /api/actions/invoices/pay` | `{invoiceId, amountHalalas, at, method, fromAccount}` | `payPurchaseInvoiceLocked` | `{payment (status pending\|settled), invoice}` | 404, 400 `notPurchaseInvoice` / amount / method / date, 409 `alreadyPaid` / `paymentPending`, 403 |
| `POST /api/actions/invoices/confirm-payment` (dev / mock "provider confirmed") | `{paymentId}` | `confirmPaymentOutLocked` | `{payment settled, invoice}` | 404, 409 |
| `GET /api/export/invoices` | `?tab&q&branch&period&status&format=csv\|pdf` | read-only route handler | file | 400 |

Reads (server components): `invoicesList({tab, filters, page, userId})`, `invoicesKpis({branchIds, today})`, `invoiceDetail(id, userId)`, all pure over `readAll` + `domain/invoices.js` (§5.1 E).

---

## 3. Reports (page `3:14`)

Sections: **Main** `130:57`, **Detail** `131:2488`, **States** `132:3593`.

**Routes** (new; `reports/page.jsx` renders `ModulePlaceholder`):

| Route | Screen | Overlays / query |
|---|---|---|
| `/reports` | P&L tab | `?export=1`; filters `?period=6m&branch=&view=product\|batch\|period&q=&page=` |
| `/reports/ageing` | Stock ageing tab | `?export=1`; `?sort=oldest\|value\|slow` |
| `/reports/expiry` | Expiry losses tab | `?export=1`; `?sort=loss\|date` |
| `/reports/products/[productId]` | P&L by batch for one product | `?export=1`; `?period=` carried from the list |

`[productId]` = `products.id` (e.g. `prd-gauze-10`), not the code. Existing link `dashboard/links.js` `reports: '/reports'` stays valid. Module key `reports`.

### 3.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| P&L | `130:59` | `132:4865` | `134:25266` | `134:29097` |
| Stock ageing | `130:1484` | `132:5935` | `134:26719` | `134:30099` |
| Expiry losses | `130:2413` | `132:6664` | `134:27935` | `134:31073` |
| P&L by batch (gauze) | `131:2490` | `132:7387` | `134:31995` | `134:35594` |
| Export dialog | `131:3260` | `132:7935` | `134:33001` | `134:36388` |
| Exported toast | `131:3499` | — | `134:34361` | — |
| Loading | `132:3595` | — | `134:37483` | — |
| Empty | `132:3751` | — | `134:38199` | — |
| Error | `132:3902` | — | `134:38916` | — |

**Shell:** Sidebar «التقارير» active (`chart`). Crumb «الرئيسية › التقارير»; by-batch adds the product («… › شاش معقم مقاس 10 سم» / "Sterile gauze 10 cm").

**Page Header Desktop:** title «التقارير» / "Reports"; subtitle «اعرف وين تربح ووين تخسر: حسب التشغيلة والمنتج والفترة، وعمر مخزونك، وخسائر الانتهاء.» / "See where you make and lose money: by batch, product and period, plus stock age and expiry losses."; one Button Default `document-download` «صدّر التقرير» / "Export report" → Export dialog `131:3260` (wired) → `?export=1`. No secondary. **768:** round primary Icon Button `document-download` (→ `132:7935`).

**Tabs** (Segmented, 309 wide): «الربح والخسارة · عمر المخزون · خسائر الانتهاء» / "Profit & loss · Stock age · Expiry losses". Wired twin frames. Links to the sub-routes.

**Filter Bar Desktop** (logical order): Search (P&L «دوّر على منتج أو تشغيلة» / "Search a product or batch"; same on the other tabs) · Branch «كل الفروع» · Period slot «آخر 6 أشهر» / "Last 6 months" (⚠ Date Field slot with a preset → Select `filters.period.*`: this month / last 3 / last 6 / this Hijri year / custom → opens Date Picker range, proposal) · View/Sort Select (P&L «حسب المنتج» / "By product"; ageing «الأقدم أول» / "Oldest first"; expiry «الأكبر خسارة» / "Biggest loss first") · Clear · results («24 منتج», «14 منتج», «4 تشغيلات»). 768: Filter Bar Mobile.

**Charts row:** two **Chart Card** 548×460, `grid-cols-2 gap-6`, logical **Bar first, Donut second**, equal height. 768: stacked, Bar 656×440 then Donut 656×384 (unequal heights are fine when stacked). Code: `nabdi/chart-card.jsx` + Recharts via `ui/chart.jsx`; bars use `--chart-1` (purple), donut segments `--chart-1…4`; **never gold**. ⚠ Every bar chart in Figma reuses the same placeholder bar heights and leftover layer names (Insurance / mada, Bar Dental): draw from data, take only labels, axis style and footers from Figma.

Chart rules (all three tabs):
- Bar: top 5 by the metric, descending from the logical start (AR: the highest bar is at the right; EN at the left). Axis in **thousands of riyals** («بالألف ر.س»), ticks = nice steps (Figma 0, 0.5, 1, 1.5, 2). Labels = product short names (`products.shortName`; EN short names from the EN frames).
- Donut: centre = total, legend rows with % (rounded so the four add to 100: largest-remainder). Footer = one sentence insight (templates below, data-filled).

### 3.1 P&L tab (`/reports`)

**(a) Frames:** `130:59` · `132:4865` · `134:25266` · `134:29097`.

**(c) Stats** (Stat Card; Neutral; 768 2×2):

| # | Icon | Label AR / EN | Figma | Caption AR / EN | Badge | Data (§3.T) |
|---|---|---|---|---|---|---|
| 1 | `money` | المبيعات / Sales | 52,380 ر.س | عن الـ6 أشهر اللي قبلها / vs the previous 6 months | «+12%» Success Soft (Stat Card Trend=Up) | Σ revenue (net of VAT) of delivered SO lines in the window. Badge = `pctChange(prev window)`; ⚠ the previous window (before 1448-01) has no records → show `kpi.noCompare_proposed` «أول فترة فيها أرقام» and no badge. Seed-derived ≈ **43,719** (records) vs periodStats 52,380 (§3.T-5) |
| 2 | `receipt-minus` | تكلفة المبيعات / Cost of sales | 44,910 ر.س | من تكلفة التشغيلات الفعلية / From actual batch costs | «85.7%» Secondary | Σ qty × `batches.costHalalas` of those lines; badge = cost ÷ sales. Records ≈ **34,631** |
| 3 | `chart-success` | الربح الإجمالي / Gross profit | 7,470 ر.س | هامش الربح / Profit margin | «14.3%» Secondary | sales − cost; badge `marginPct`. Records ≈ **9,088** (20.8%) |
| 4 | `danger` | خسائر الانتهاء / Expiry losses | 1,860 ر.س | 3 تشغيلات انتهت قبل تنباع / 3 batches expired before they sold | «3» Secondary | Σ write-off loss of `reason:'expired'` write-offs in the window; caption count = batches. ⚠ Seed **2,190 from 4 batches** (WO-003 420, WO-006 980, WO-008 460, WO-010 330); periodStats has 1,860 (misses WO-010, 2026-11-28) |

Icons for cards 2/3 were read as `receipt-minus` / `chart-success` from the dump list; if the builder's Iconsax set lacks one, use `receipt-2` / `chart` (report only).

**Bar «الربح حسب المنتج»** / "Profit by product", description «أعلى 5 منتجات · بالألف ر.س» / "Top 5 products · SAR thousands". Figma labels قفازات / مسحات / كمامات / شاش / لاصق (Gloves / Swabs / Masks / Gauze / Tape). Footer «قفازات نيتريل L أعلى ربح: 1,707 ر.س» / "Nitrile gloves L made the most profit: SAR 1,707" (`charts.topProfit` `{product}`, `{amount}`). ⚠ Records top 3 are insulin syringes, pulse oximeter, BP monitor (data wins; labels come from data).

**Donut «الربح حسب الفئة»** / "Profit by category", «آخر 6 أشهر», centre «7,470 ر.س»; legend قفازات وكمامات 43% · مسحات ومطهرات 26% · شاش وضمادات 24% · أجهزة قياس 7%. Data: rollUp by `products.categoryId` (`categories.name`). Negative category profit: shown in the legend with «−», excluded from the ring (proposal), footer «أجهزة القياس أقل فئة، وفيها خسارة بميزان الحرارة» / "Measuring devices are the lowest category, with a loss on the thermometer" → template `charts.lowestCategory` `{category}` + optional `charts.lossOn` `{product}`.

**Table** (page size 4; «عرض 1 إلى 4 من 24 منتج»; 6 pages):

| Col (logical) | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | «قفازات نيتريل مقاس L (100 قطعة)» + «NG-L-100» | `products.name` + canonical `code` (⚠ aliases shown) | shown |
| Sales and cost | المبيعات والتكلفة / Sales and cost | «مبيعات 18,600.00 ر.س» + «تكلفة 16,893.00 ر.س» | product row revenue / cost | hidden |
| Sold | المباع / Sold | «850 علبة» + «من 4 تشغيلات» | Σ qty + distinct batches (`cells.fromBatches`) | hidden |
| Margin | الهامش / Margin | Badge «9.2%» | `marginPct`; tone: < 10% Warning, 10–14.9% Secondary, ≥ 15% Success, < 0 Destructive (Figma: 9.2 Warning, 11.3/11.8 Secondary, 14.6 Success; ⚠ 14.6 → Success breaks a 15% cut, so the cut is **14%** proposal) | shown |
| Profit | الربح / Profit | «+1,707.00 ر.س» (Success text) | profit, signed; negative Destructive text | shown |
| ⋯ | — | `more` | proposal: «شوف حسب التشغيلة» / «شوف المنتج في المخزون» | shown |

Row click → `/reports/products/[productId]` (Figma: gauze row → `131:2490`; 768 → `132:7387`). Default sort profit desc. Write-off losses are **not** in these rows (they go to the Expiry tab) — see §3.T for why.

View Select (proposal values): «حسب المنتج» (default) / «حسب التشغيلة» (`batchPnl` rows flat) / «حسب الشهر» (`rollUp('period')` with `hijriMonthKey`).

### 3.2 Stock ageing tab (`/reports/ageing`)

**(a) Frames:** `130:1484` · `132:5935` · `134:26719` · `134:30099` (768 stats/charts not dumped; same layout as P&L assumed).

**Stats:**

| # | Icon | Label AR / EN | Figma | Caption AR / EN | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `box` | قيمة المخزون / Stock value | 1,284,000 ر.س | 186 منتج في 3 فروع / 186 products in 3 branches | «186» | Σ qtyOnHand × cost of live batches (`stockValue`, Dashboard). Seed ✓ **1,284,021.53**; ⚠ caption seed **45 products** (126 live batches) |
| 2 | `clock` | متوسط عمر المخزون / Average stock age | 64 يوم | الهدف أقل من 60 يوم / Target under 60 days | «60» | value-weighted mean of `today − receivedAt`. ⚠ Seed **135 days**; target from `settings.thresholds.stockAgeTargetDays_proposed` (60) |
| 3 | `danger` | أكثر من 6 أشهر / Over 6 months | 98,000 ر.س | من قيمة المخزون / Of stock value | «7.6%» | value of batches aged > 180 days; badge share. ⚠ Seed **142,037 (11.1%)** |
| 4 | `timer-pause` | بطيئة الحركة / Slow-moving | 14 منتج | ما انباعت من 60 يوم أو أكثر / No sales in 60 days or more | «14» | products with stock and no sale movement in ≥ 60 days (`thresholds.slowDays` 60). ⚠ Seed **31** |

**Bar «أكبر 5 منتجات راكدة»** / "Top 5 slow-moving products", «بقيمة التكلفة · بالألف ر.س» / "At cost · SAR thousands"; labels ضغط / جراحية / لاصق / كانيولا / حرارة (BP / Gloves / Tape / Cannula / Temp); footer «جهاز قياس الضغط راكد من 205 يوم» / "The BP monitor hasn’t moved in 205 days" (`charts.oldest` `{product}` `{days}` = age of its oldest batch).

**Donut «المخزون حسب العمر»** / "Stock by age", «بقيمة التكلفة», centre «1,284 ألف ر.س» (`charts.thousands`); legend أقل من شهر 40% · من شهر إلى 3 أشهر 34% · من 3 إلى 6 أشهر 18% · أكثر من 6 أشهر 8% (buckets 0–30 / 31–90 / 91–180 / > 180 days). ⚠ Seed 5 / 5 / 80 / 11 %. Footer «8% من مخزونك عمره أكثر من 6 أشهر» (`charts.over6` `{pct}`).

**Table** (14 rows Figma; seed 31 slow products → one row per **batch** of a slow product, proposal; default sort oldest first):

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | «جهاز قياس ضغط رقمي» + «BP-DG-01» | name + code | shown |
| Batch | التشغيلة / Batch | «B-2512-0044» + «استلمتها 03/12/1447» | `batches.id`, `receivedAt` (`cells.receivedOn`) | hidden |
| Age | العمر / Age | «205 يوم» + «آخر بيع قبل 74 يوم» | `today − receivedAt`; last sale movement of the **product** (`cells.lastSale`, `cells.neverSold_proposed`) | hidden |
| Movement | الحركة / Movement | Badge Destructive «راكد» / Warning «بطيء» | not moving = no sale in ≥ 60 days; slow = sold < `slowMonthlyQty` in 60 days (proposal: < 10% of on-hand) | shown |
| Value at cost | القيمة بالتكلفة / Value at cost | «3,780.00 ر.س» | qtyOnHand × cost | shown |

⚠ Seed: B-2512-0044 value 6,750, age 204, last sale 164 days; SG-75 3,180 ✓ / 176 ✓ / 56; AB-100 2,820 ✓ / 111 / 2; CN-22 2,160 / 82 / 3 (AB-100 and CN-22 sold recently → by the rule they aren't slow; the table shows what the rule gives).

### 3.3 Expiry losses tab (`/reports/expiry`)

**(a) Frames:** `130:2413` · `132:6664` · `134:27935` · `134:31073`.

**Stats:**

| # | Icon | Label AR / EN | Figma | Caption | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `danger` | خسائر الانتهاء / Expiry losses | 1,860 ر.س | 3 تشغيلات انتهت قبل تنباع | «3» | = P&L card 4 (same function, §3.T). Seed 2,190 / 4 |
| 2 | `tick-circle` | وفّرتها بعروض قرب الانتهاء / Saved with near-expiry deals | 3,366 ر.س | تشغيلة الشاش انباعت بخصم / The gauze batch sold at a discount | «1» | Σ over deal sales (sold below list price on a batch with an active near-expiry offer) of qty × cost − deal loss. ⚠ Figma uses the whole 180-box batch (180 × 19 = 3,420 − 54); seed gives **1,656** (90 × 19 − 54). Proposal: count only boxes sold (data) — §5.5 Q7 |
| 3 | `calendar-remove` | تنتهي خلال 90 يوم / Expiring within 90 days | 21,640 ر.س | 7 تشغيلات تحتاج عرض / 7 batches need an offer | «7» | value of live batches with `expiry ≤ today + 90`; caption = those with **no active offer**. ⚠ Seed **34,637 / 14 batches** |
| 4 | `percentage-square` | نسبة الخسارة من المبيعات / Loss as share of sales | 3.6% | الهدف أقل من 2% / Target under 2% | «2%» | card 1 ÷ P&L sales. Seed 2,190 ÷ 43,719 = **5.0%** |

**Bar «تنتهي خلال 90 يوم»** / "Expiring within 90 days", «أكبر 5 منتجات · بالألف ر.س»; labels محلول / لاتكس / تعقيم / جل / خافض (Saline / Latex / Bags / Gel / Spatula); footer «محلول الملحي يحتاج عرض قبل نهاية رجب» / "Saline solution needs an offer before the end of Rajab" (`charts.needsOffer` `{product}` `{month}` = the Hijri month of the nearest expiry among the top bar).

**Donut «متى تنتهي»** / "When it expires", «قيمة التكلفة · خلال 90 يوم», centre «21.6 ألف ر.س»; legend by Hijri month (رجب 18% · شعبان 37% · رمضان 45%). Footer «3,850 ر.س تنتهي هالشهر» / "SAR 3,850 expires this month" (`charts.thisMonth`). ⚠ Seed this month (to 2027-01-08) **5,313**.

**Table** («عرض 1 إلى 4 من 4 تشغيلات», pager hidden when one page):

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | «محلول ملحي 500 مل» + «SL-500» | name + code | shown |
| Batch | التشغيلة / Batch | «B-2511-0090» + «انتهت 28/04/1448» | batch id; `expiry` (`cells.expired` / `cells.expires`) | hidden |
| Quantity | الكمية / Quantity | «40 كرتون» + «تكلفة 24.50 للكرتون» | write-off qty + unit; cost per unit. Deal rows: «90 علبة» + «بعتها بـ18.40 بدل 23.00» (`cells.soldAtInsteadOf`) | hidden |
| What happened | وش صار / What happened | Badge Destructive «انتهت» / Success «انباعت بخصم» | expired write-off / deal sale | shown |
| Loss | الخسارة / Loss | «−980.00 ر.س» | write-off loss; deal row = profit when negative (−54.00) | shown |

Rows: expired write-offs in the window + **deal sales at a loss** (informational, not summed into card 1). ⚠ Seed rows: SL-500 −980 ✓, ST-BAG-200 −460 ✓, LG-M-100 −420 ✓, **LS-S-100 B-2605-0112 −330** (missing in Figma), GZ B-2609-0233 −54 ✓ → 5 rows. Dates: SL-500 expiry 2026-10-09 = 28/04 ✓; ST-BAG 2026-10-20 = 9/05 ✓; LG-M 2026-07-28 = 14/02 ✓; gauze «تنتهي 15/08/1448» ⚠ = **16/07/1448** (decision 4). Gauze row → by-batch (wired).

### 3.4 P&L by batch (`/reports/products/[productId]`, gauze)

**(a) Frames:** `131:2490` · `132:7387` · `134:31995` · `134:35594`.

**(b) Layout:** crumb · Page Header (title + subtitle + Default «صدّر التقرير»; no tabs, no filter bar) · Stats (4) · Alert Info (only when a batch sold below cost) · Card «الربح حسب التشغيلة» (table, no pager when ≤ 10 batches) · bottom row `grid-cols-2` equal height: **Period summary → How we calculate** (768 stacked, same order).

**(c) Elements**

| Element | AR | EN | Data |
|---|---|---|---|
| Title | ربح وخسارة شاش معقم مقاس 10 سم | Profit & loss: sterile gauze 10 cm | `byBatch.title` `{product}` (`products.shortName`) |
| Subtitle | حسب التشغيلة · آخر 6 أشهر · GZ-10-100 | By batch · last 6 months · GZ-10-100 | period label + canonical code (⚠ NS-GZE-1010) |
| Stat «المباع» / Sold | 390 علبة · من 4 تشغيلات [4] | 390 boxes · From 4 batches | Σ qty, batches with sales. ⚠ Seed **155 boxes from 5 batches** |
| Stat «المبيعات» / Sales | 8,402.00 ر.س · متوسط 21.54 للعلبة [390] | Average 21.54 per box | revenue; revenue ÷ qty. ⚠ Seed **2,958.00**, average 19.08 |
| Stat «التكلفة» / Cost | 7,410.00 ر.س · 19.00 للعلبة شامل الشحن [390] | 19.00 per box incl. shipping | cost; cost ÷ qty. ⚠ Seed **2,905.00** (18.74 average; B-2611-0640 cost 18.00) |
| Stat «الربح» / Profit | +992.00 ر.س · هامش الربح [11.8%] | Profit margin | profit, margin. ⚠ Seed **+53.00 (1.8%)** |
| Alert Info title | تشغيلة B-2609-0233 انباعت بخسارة صغيرة | Batch B-2609-0233 sold at a small loss | first batch with profit < 0 (`byBatch.lossTitle` `{batch}`) |
| Alert body | بعتها بـ18.40 للعلبة عشان تخلص قبل 15 شعبان. لو انتهت كانت الخسارة 3,420 ر.س، يعني وفّرت 3,366 ر.س. | You sold it at 18.40 per box to clear it before 15 Shaban. Had it expired, the loss would have been SAR 3,420, so you saved SAR 3,366. | `{price}`, `{expiry}` (⚠ 16 Rajab), `{wouldLose}` = qty sold × cost (seed 90 × 19 = 1,710), `{saved}` = wouldLose − |loss| (seed 1,656). Same formula as the Expiry card 2 |
| Card title / subtitle | الربح حسب التشغيلة · التشغيلات تنباع الأقرب انتهاءً أول | Profit by batch · Batches sell nearest-expiry first | static (FEFO) |

Batch table:

| Col | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Batch | التشغيلة / Batch | «B-2602-0071» + «استلمتها 10/01/1448» | id; `receivedAt`, or «تنتهي …» for batches still in stock | shown |
| Sold | المباع / Sold | «100 علبة» + «من 100 استلمتها» | qty sold in window; `qtyReceived` (`cells.ofReceived`); in-stock rows «من 180 معروضة» / «180 بالمخزون» (`cells.onOffer`, `cells.inStock`) | hidden |
| Price and cost | السعر والتكلفة / Price and cost | «بيع 22.10 للعلبة» + «تكلفة 19.00 للعلبة» | average sale price; `batches.costHalalas` | hidden |
| Status | الحالة / Status | Success «انباعت كلها» / **Offer** Soft «عرض قرب الانتهاء» / Secondary «بالمخزون» | sold out (qtyOnHand 0) / active near-expiry offer on the batch (`offers.kind==='near-expiry'`) / else. Offer badge = the only gold on the page ✓ | shown |
| Profit | الربح / Profit | «+310.00 ر.س» | batch profit; 0.00 for unsold | shown |

⚠ Seed batch rows: B-2602-0071 10 sold (+31.00), B-2604-0112 5 (+20.00), B-2605-0117 10 (+40.00, not in Figma), B-2609-0233 90 @ 18.40 (−54.00 ✓), B-2611-0640 40 @ 18.40 cost 18.00 (+16.00, not in Figma); B-2606-0188 and B-2609-0251 have no sales in the window (show with 0 sold only if they have stock: B-2609-0251 60 on hand ⚠ Figma 180). B-2605-0109 has a write-off today (WO-012, Rajab: outside the 6-month window, appears when the period includes Rajab, as a write-off line «انتهت» with −760.00 — proposal: write-off rows appear in this table with Destructive «انتهت» and their loss, and the summary adds a «خسائر الانتهاء» line so the page still ties to the Expiry tab).

Bottom cards:
- «ملخص الفترة» / "Period summary", subtitle «محرم إلى جمادى الآخرة 1448» / "Muharram to Jumada II 1448" (`byBatch.periodRange` `{from}` `{to}`): المبيعات / التكلفة / الهامش / الربح (= the P&L product row exactly; invariant I3).
- «كيف نحسب الربح» / "How we calculate profit": three lines «الربح = سعر البيع − تكلفة التشغيلة.» / "Profit = sale price − batch cost."; «تكلفة التشغيلة = سعر الشراء + نصيبها من الشحن، بدون ضريبة.» / "Batch cost = purchase price + its share of shipping, excluding VAT."; «التشغيلة اللي انتهت قبل تنباع تنحسب خسارة في تقرير خسائر الانتهاء.» / "A batch that expires before it sells counts as a loss in the expiry losses report."

### 3.5 Export dialog

**(a) Frames:** `131:3260` · `132:7935` · `134:33001` · `134:36388`. Dialog **560** at both widths (⚠ DS default 512; follow Figma).

| Element | DS | AR | EN | Data |
|---|---|---|---|---|
| Title / description | — | صدّر التقرير · يطلع بشكل رسمي مع اسم المنشأة والفترة ورقم الصفحة. | Export report · It comes out in a formal layout with your business name, the period and page numbers. | |
| Report * | Select | الربح والخسارة حسب المنتج | Profit & loss by product | options `export.reports.*`: pnlProduct, pnlBatch_proposed, pnlMonth_proposed, ageing_proposed, expiry_proposed; default = current tab/view |
| Format | Radio Cards horizontal | ملف PDF رسمي · مقاس A4، جاهز للطباعة (`document-text`, selected) / ملف Excel · أرقام بجداول تقدر تعدّل عليها (`document-table`) | Formal PDF · A4, ready to print / Excel file · Numbers in tables you can edit | ⚠ card heights 89 vs 112: make them equal (`items-stretch`) |
| From * / To * | Date Field Hijri ×2 | من · 1 محرم 1448 / إلى · 29 جمادى الآخرة 1448 | From / To | default = the current period filter; To ≥ From, To ≤ today |
| Branch | Select | كل الفروع | All branches | user's branches |
| Footer | Outline / Default | إلغاء / صدّر | Cancel / Export | GET `/api/export/reports?...` → download; toast |

Formal output (as Treasury ledger v15.1 in Medical System): header with `org.name`, VAT no, CR, report name, Hijri period (Gregorian second), branch, generated at; table; totals; footer «صفحة {n} من {total}». PDF = print-styled HTML route (`/print/reports/...`) the browser prints to PDF, mocked download; Excel = `.xlsx` is out of scope → **CSV with UTF-8 BOM** named `.csv` (proposal; the radio label says Excel — Excel opens CSV) — §5.5 Q10.

### 3.6 Exported toast

`131:3499` / `134:34361`: «جهز التقرير» / "Your report is ready"; «نزل ملف PDF من 6 صفحات، ووصلتك نسخة بالإيميل.» / "A 6-page PDF downloaded, and a copy was emailed to you." (`toasts.exportedBody` `{pages}` plural; Excel → `toasts.exportedExcel_proposed`). Button Outline sm «افتحه» / "Open" (opens the file / print view). The email copy goes through `sendToAddressLocked` to the user's email (mock), never only in-app.

### 3.7 States

| State | Frame | Copy |
|---|---|---|
| Loading | `132:3595` / `134:37483` | page top + tabs; 4 stat skeletons; filter skeleton; 2 chart skeletons 548×420; table skeleton |
| Empty | `132:3751` / `134:38199` | icon `chart`; «ما فيه أرقام لهالفترة» / "No figures for this period"; «ما انباع ولا انشرى شي بين التاريخين اللي اخترتهم. وسّع الفترة أو غيّر الفرع.» / "Nothing was sold or bought between the dates you picked. Widen the period or change the branch."; Default «شوف آخر 6 أشهر» / "View the last 6 months" (→ `?period=6m`) |
| Error | `132:3902` / `134:38916` | «ما قدرنا نجهّز التقرير» / "We couldn’t prepare the report" + the Invoices error body + «جرّب مرة ثانية» |

### 3.T Batch P&L ties to the reports (acceptance: "Batch P&L ties to the reports")

**T-1. One ledger, one set of pure functions.** Every money figure on Reports (and the Providers "sales / purchases 6 months" cards, and the Dashboard profit KPI after the seed fix) comes from the same event list:

```
pnlEvents({ salesOrders, batches, movements, today, from, to, branchIds })
  → { sales: [{ batchId, productId, at, qty, priceHalalas, feesHalalas, pricesIncludeVat, soId, branchId, buyerId, dealOfferId|null }],
      writeOffs: [{ batchId, productId, at, qty, reason, woId, branchId }] }
```
- **Sales** = lines of SOs with `deliveredAt` in [from, to] (revenue is recognised on delivery = the invoice's `supplyDate`, decision 49), one event per pick (`picksOf(line)` → `{batchId, qty}`), price = the line price; `pricesIncludeVat` → `netFromGross`. Fees = `so.feesHalalas` spread over picks by revenue (largest remainder, so Σ = the SO fee).
- **Write-offs** = `stockMovements` of type `write-off` with `at` in the window (qty positive), with `reason` from the write-off doc (`expired` / `damaged` / `recalled`). Only `expired` counts as an expiry loss; others go to an «تالف» line (proposal; none in the seed window).
- Branch filter = the SO's / movement's branch.

Then, all in `src/lib/domain/pnl.js` (existing) + new `src/lib/domain/reports.js`:

| Function | Purpose |
|---|---|
| `batchPnl(events, {batchesById, periodOf})` (exists) | one row per batch: qty, revenue, cost (= qty × `batches.costHalalas`), fees, writeOffQty, writeOffLoss, profit |
| `rollUp(rows, 'product' \| 'period' \| 'overall')` (exists) | sums the batch rows; never recomputes from lines |
| `grossOf(row)` (new) | revenue − cost (what the P&L table and stats 1–3 show) |
| `pnlKpis(rows)` (new) | `{sales, cost, gross, costPct, marginPct, expiryLoss, expiryBatches, fees, net}` from `rollUp(rows,'overall')` |
| `expiryRows(rows, events)` (new) | expired write-off rows + deal sales with profit < 0 (informational) |
| `dealSavings(events, batchesById)` (new) | Σ over deal sales: qty × cost − max(0, −profit) |
| `ageingRows(batches, movements, {today, slowDays})`, `ageingKpis`, `ageBuckets` (new) | live batches only; value-weighted age; last sale per product from sale movements |
| `expiringSoon(batches, offers, {today, days:90})` (new) | value, count, without offer, by Hijri month |
| `topN(rows, metric, n=5)`, `donutShares(rows, key)` (new) | chart data; largest-remainder percentages |

**T-2. Definitions** (one place, `reports.js` doc comment, cited by the "How we calculate" card):
- Gross profit = revenue − cost. A batch sold below cost (deal) is a negative gross line, **inside** gross profit.
- Expiry loss = qty written off as expired × batch cost. **Outside** gross profit (separate KPI; `batchPnl` puts it into `profit`, so the P&L table uses `grossOf`, not `row.profit`).
- Net profit (Dashboard "Profit" KPI) = gross − expiry loss − fees = `rollUp(rows,'overall').profit` — the same definition as `monthTotals` in `domain/dashboard.js` (sales − cogs − fees − expiryLoss).

**T-3. Invariants (unit tests in `src/lib/domain/reports.test.js`, run on the full seed):**
1. Σ product rows (revenue, cost, gross) = P&L stats 1–3, for every window and branch filter.
2. Σ batch rows of a product = that product's P&L row (by-batch page = list row).
3. By-batch Period summary = the product row (same object, not a second computation).
4. P&L stat 4 = Expiry stat 1 = Σ Expiry rows where `kind:'expired'`.
5. Expiry stat 4 = stat 1 ÷ P&L stat 1.
6. Gross − expiry − fees = Dashboard profit for the same months and branches (after T-5).
7. Providers «مبيعاتك آخر 6 أشهر» = P&L stat 1 for the same window; per buyer Σ = total.
8. Sum of rounded % in each donut = 100.
9. Ageing stat 1 = Dashboard `stockValue` = Σ ageing rows over all live batches.

**T-4. Fees.** `salesOrders.feesHalalas` (platform fee) is a cost of the sale but is not shown on the Reports P&L page (no column in Figma). Proposal: keep fees out of gross, show them only in net (Dashboard) and in the export (column «رسوم نبضي»); §5.5 Q6.

**T-5. Seed contradiction (impossible numbers → re-derive).** `periodStats` (18 rows, month × branch) is authoritative by decision 6.12 and "includes the seeded documents", but the records it should include don't fit: per month and branch the records total is sometimes **above** periodStats (1448-02 nakheel: records 6,567.50 vs 4,740.00; 1448-04 olaya 6,305.00 vs 3,560.00), so no "other sales" residual can make them tie; periodStats month 06 has 0 expiry while WO-010 (330.00, 18 Jumada II) is in the records. Records over the window: sales 43,719.43 (= the subtotals of the 38 sales invoices), cost 34,631.20, gross 9,088.23, expiry 2,190.00. `purchasesHalalas` (68,940 in 6 months) is also impossible against 37 purchase invoices worth 1,474,276.68 net.

Proposed decision 56: **the seed build re-derives `periodStats.salesHalalas`, `cogsHalalas`, `feesHalalas`, `expiryLossHalalas` and `purchasesHalalas` from the records with the same `pnlEvents` + `batchPnl` functions** (and keeps `stockValueHalalas` as is). The Dashboard keeps reading periodStats (fast), Reports reads the ledger, and invariant 6 holds by construction. Figma's 52,380 / 44,910 / 7,470 / 1,860 become ≈ 43,719 / 34,631 / 9,088 / 2,190. Alternative (not recommended): Reports reads periodStats for the stats and the ledger for rows, with an «مبيعات خارج نبضي» residual row — residuals go negative, so it can't tie.

**T-6. Purchases scale.** The 37 generated purchase invoices in the window (1.69 M incl. VAT; al-manar 437 k, al-rawabi 389 k) dwarf the sales (44 k). That's a seed realism issue, not a contradiction; flag for the seed owner, no change proposed (data wins on the Providers purchases card).

### 3.D DS gaps (Reports)

1. Chart Card bars are placeholders with leftover layer names; no axis/tooltip spec for Donut beyond the legend.
2. Period slot preset in a Date Field (Select + custom range Date Picker in code).
3. Export dialog 560 vs DS 512; Radio Card heights 89 vs 112 (equal-height rule).
4. No designed row ⋯ menus; no View="By batch" / "By month" table layouts (proposals reuse the product table).
5. Stat Card with a signed trend badge «+12%» uses Trend=Up; other stat badges repeat values (report only).
6. Ageing / Expiry 768 stats and charts not dumped (assumed same as P&L 768).

### 3.C Copy problems (Reports), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Error | retry label | «جرّب مرة ثانية» |
| 2 | Toast | «جهز التقرير» | «جهّز التقرير» (shadda) |
| 3 | Product codes | aliases (GZ-10-100, NG-L-100, SL-500 …) | canonical codes (decision 2) |
| 4 | Gauze expiry | «15 شعبان» / «15/08/1448» | 16 رجب (decision 4) |
| 5 | Stat badges | repeat captions (186, 14, 390, 60) | drop (design chat) |
| 6 | Expiry footer | «محلول الملحي» | «المحلول الملحي» (article) |
| 7 | EN chart labels | "Spatula" for «خافض» (tongue depressor) | "Depressor" (proposal; fine either way) |
| 8 | Figma numbers | most KPIs, chart shares, table rows | data wins (⚠ above) |

Fine: «تشغيلة» everywhere; «وش صار» Saudi; gold only on the deal badge; Outline/Default buttons only; Hijri Date Fields in Export; Latin digits.

### 3.M Messages (`messages/{ar,en}/reports.json`)

**AR**

```json
{
  "title": "التقارير",
  "subtitle": "اعرف وين تربح ووين تخسر: حسب التشغيلة والمنتج والفترة، وعمر مخزونك، وخسائر الانتهاء.",
  "crumbs": { "home": "الرئيسية", "reports": "التقارير" },
  "actions": {
    "export": "صدّر التقرير",
    "exportSubmit": "صدّر",
    "open": "افتحه",
    "viewLast6": "شوف آخر 6 أشهر",
    "viewByBatch_proposed": "شوف حسب التشغيلة",
    "viewInStock_proposed": "شوف المنتج في المخزون",
    "cancel": "إلغاء",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر"
  },
  "tabs": { "label": "أقسام التقارير", "pnl": "الربح والخسارة", "ageing": "عمر المخزون", "expiry": "خسائر الانتهاء" },
  "filters": {
    "search": "دوّر على منتج أو تشغيلة",
    "allBranches": "كل الفروع",
    "period": { "month_proposed": "هالشهر", "m3_proposed": "آخر 3 أشهر", "m6": "آخر 6 أشهر", "year_proposed": "هالسنة الهجرية", "custom_proposed": "فترة تحددها" },
    "view": { "product": "حسب المنتج", "batch_proposed": "حسب التشغيلة", "month_proposed": "حسب الشهر" },
    "sort": { "oldest": "الأقدم أول", "value_proposed": "الأعلى قيمة", "biggestLoss": "الأكبر خسارة", "nearest_proposed": "الأقرب انتهاءً" },
    "products": "{count, plural, one {منتج واحد} two {منتجين} few {{count} منتجات} other {{count} منتج}}",
    "batches": "{count, plural, one {تشغيلة وحدة} two {تشغيلتين} few {{count} تشغيلات} other {{count} تشغيلة}}"
  },
  "kpi": {
    "sales": "المبيعات",
    "vsPrevious": "عن الـ6 أشهر اللي قبلها",
    "noCompare_proposed": "أول فترة فيها أرقام",
    "cost": "تكلفة المبيعات",
    "costHint": "من تكلفة التشغيلات الفعلية",
    "gross": "الربح الإجمالي",
    "margin": "هامش الربح",
    "expiryLoss": "خسائر الانتهاء",
    "expiredBatches": "{count, plural, one {تشغيلة وحدة انتهت قبل تنباع} two {تشغيلتين انتهت قبل تنباع} few {{count} تشغيلات انتهت قبل تنباع} other {{count} تشغيلة انتهت قبل تنباع}}",
    "stockValue": "قيمة المخزون",
    "stockValueHint": "{products, plural, one {منتج واحد} two {منتجين} few {{products} منتجات} other {{products} منتج}} في {branches, plural, one {فرع واحد} two {فرعين} few {{branches} فروع} other {{branches} فرع}}",
    "avgAge": "متوسط عمر المخزون",
    "days": "{days, plural, one {يوم واحد} two {يومين} few {{days} أيام} other {{days} يوم}}",
    "ageTarget": "الهدف أقل من {days} يوم",
    "over6": "أكثر من 6 أشهر",
    "over6Hint": "من قيمة المخزون",
    "slow": "بطيئة الحركة",
    "slowValue": "{count, plural, one {منتج واحد} two {منتجين} few {{count} منتجات} other {{count} منتج}}",
    "slowHint": "ما انباعت من {days} يوم أو أكثر",
    "saved": "وفّرتها بعروض قرب الانتهاء",
    "savedHint": "تشغيلة {product} انباعت بخصم",
    "savedHintMany_proposed": "{count, plural, two {تشغيلتين انباعت بخصم} few {{count} تشغيلات انباعت بخصم} other {{count} تشغيلة انباعت بخصم}}",
    "expiring": "تنتهي خلال 90 يوم",
    "needOffer": "{count, plural, one {تشغيلة وحدة تحتاج عرض} two {تشغيلتين تحتاج عرض} few {{count} تشغيلات تحتاج عرض} other {{count} تشغيلة تحتاج عرض}}",
    "lossShare": "نسبة الخسارة من المبيعات",
    "lossTarget": "الهدف أقل من {pct}"
  },
  "charts": {
    "profitByProduct": "الربح حسب المنتج",
    "top5Thousands": "أعلى 5 منتجات · بالألف ر.س",
    "topProfit": "{product} أعلى ربح: {amount}",
    "profitByCategory": "الربح حسب الفئة",
    "last6": "آخر 6 أشهر",
    "lowestCategory": "{category} أقل فئة",
    "lowestCategoryLoss": "{category} أقل فئة، وفيها خسارة ب{product}",
    "slowTop5": "أكبر 5 منتجات راكدة",
    "atCostThousands": "بقيمة التكلفة · بالألف ر.س",
    "oldest": "{product} راكد من {days} يوم",
    "stockByAge": "المخزون حسب العمر",
    "atCost": "بقيمة التكلفة",
    "thousands": "{amount} ألف ر.س",
    "buckets": { "lt1m": "أقل من شهر", "m1to3": "من شهر إلى 3 أشهر", "m3to6": "من 3 إلى 6 أشهر", "gt6m": "أكثر من 6 أشهر" },
    "over6Footer": "{pct} من مخزونك عمره أكثر من 6 أشهر",
    "expiring90": "تنتهي خلال 90 يوم",
    "needsOffer": "{product} يحتاج عرض قبل نهاية {month}",
    "whenExpires": "متى تنتهي",
    "atCost90": "قيمة التكلفة · خلال 90 يوم",
    "thisMonth": "{amount} تنتهي هالشهر"
  },
  "table": {
    "product": "المنتج",
    "salesCost": "المبيعات والتكلفة",
    "sold": "المباع",
    "margin": "الهامش",
    "profit": "الربح",
    "batch": "التشغيلة",
    "age": "العمر",
    "movement": "الحركة",
    "valueAtCost": "القيمة بالتكلفة",
    "quantity": "الكمية",
    "whatHappened": "وش صار",
    "loss": "الخسارة",
    "priceCost": "السعر والتكلفة",
    "status": "الحالة",
    "summaryProducts": "عرض {from} إلى {to} من {total, plural, one {منتج واحد} two {منتجين} few {{total} منتجات} other {{total} منتج}}",
    "summaryBatches": "عرض {from} إلى {to} من {total, plural, one {تشغيلة وحدة} two {تشغيلتين} few {{total} تشغيلات} other {{total} تشغيلة}}"
  },
  "cells": {
    "sales": "مبيعات {amount}",
    "cost": "تكلفة {amount}",
    "qty": "{qty} {unit}",
    "fromBatches": "من {count, plural, one {تشغيلة وحدة} two {تشغيلتين} few {{count} تشغيلات} other {{count} تشغيلة}}",
    "receivedOn": "استلمتها {date}",
    "lastSale": "آخر بيع قبل {days} يوم",
    "neverSold_proposed": "ما انباع منها شي",
    "expired": "انتهت {date}",
    "expires": "تنتهي {date}",
    "costPer": "تكلفة {price} لل{unit}",
    "soldAtInsteadOf": "بعتها بـ{price} بدل {list}",
    "salePer": "بيع {price} للعلبة",
    "costPerBox": "تكلفة {price} للعلبة",
    "ofReceived": "من {qty} استلمتها",
    "onOffer": "من {qty} معروضة",
    "inStock": "{qty} بالمخزون"
  },
  "badges": {
    "notMoving": "راكد",
    "slow": "بطيء",
    "expired": "انتهت",
    "discounted": "انباعت بخصم",
    "soldOut": "انباعت كلها",
    "nearExpiryOffer": "عرض قرب الانتهاء",
    "inStock": "بالمخزون",
    "damaged_proposed": "تالفة"
  },
  "byBatch": {
    "title": "ربح وخسارة {product}",
    "subtitle": "حسب التشغيلة · {period} · {code}",
    "sold": "المباع",
    "soldValue": "{qty} علبة",
    "avgPer": "متوسط {price} للعلبة",
    "costPerShipping": "{price} للعلبة شامل الشحن",
    "lossTitle": "تشغيلة {batch} انباعت بخسارة صغيرة",
    "lossBody": "بعتها بـ{price} للعلبة عشان تخلص قبل {expiry}. لو انتهت كانت الخسارة {wouldLose}، يعني وفّرت {saved}.",
    "cardTitle": "الربح حسب التشغيلة",
    "cardSubtitle": "التشغيلات تنباع الأقرب انتهاءً أول",
    "summaryTitle": "ملخص الفترة",
    "periodRange": "{from} إلى {to}",
    "howTitle": "كيف نحسب الربح",
    "how1": "الربح = سعر البيع − تكلفة التشغيلة.",
    "how2": "تكلفة التشغيلة = سعر الشراء + نصيبها من الشحن، بدون ضريبة.",
    "how3": "التشغيلة اللي انتهت قبل تنباع تنحسب خسارة في تقرير خسائر الانتهاء."
  },
  "export": {
    "title": "صدّر التقرير",
    "description": "يطلع بشكل رسمي مع اسم المنشأة والفترة ورقم الصفحة.",
    "report": "التقرير",
    "reports": { "pnlProduct": "الربح والخسارة حسب المنتج", "pnlBatch_proposed": "الربح والخسارة حسب التشغيلة", "pnlMonth_proposed": "الربح والخسارة حسب الشهر", "ageing_proposed": "عمر المخزون", "expiry_proposed": "خسائر الانتهاء" },
    "formatLegend_proposed": "شكل الملف",
    "pdf": "ملف PDF رسمي",
    "pdfHint": "مقاس A4، جاهز للطباعة",
    "excel": "ملف Excel",
    "excelHint": "أرقام بجداول تقدر تعدّل عليها",
    "from": "من",
    "to": "إلى",
    "branch": "الفرع",
    "page_proposed": "صفحة {n} من {total}",
    "generatedAt_proposed": "طلع التقرير {date} الساعة {time}"
  },
  "toasts": {
    "exportedTitle": "جهز التقرير",
    "exportedBody": "نزل ملف PDF من {pages, plural, one {صفحة وحدة} two {صفحتين} few {{pages} صفحات} other {{pages} صفحة}}، ووصلتك نسخة بالإيميل.",
    "exportedExcel_proposed": "نزل ملف Excel، ووصلتك نسخة بالإيميل."
  },
  "states": {
    "loading": "نجهّز التقرير",
    "emptyTitle": "ما فيه أرقام لهالفترة",
    "emptyBody": "ما انباع ولا انشرى شي بين التاريخين اللي اخترتهم. وسّع الفترة أو غيّر الفرع.",
    "errorTitle": "ما قدرنا نجهّز التقرير",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم."
  },
  "errors": {
    "periodInvalid": "تاريخ النهاية قبل تاريخ البداية.",
    "periodInFuture": "الفترة ما تكون بعد اليوم.",
    "productNotFound": "ما لقينا المنتج.",
    "notAllowed": "ما عندك صلاحية على هالفرع."
  }
}
```

**EN**

```json
{
  "title": "Reports",
  "subtitle": "See where you make and lose money: by batch, product and period, plus stock age and expiry losses.",
  "crumbs": { "home": "Home", "reports": "Reports" },
  "actions": {
    "export": "Export report",
    "exportSubmit": "Export",
    "open": "Open",
    "viewLast6": "View the last 6 months",
    "viewByBatch_proposed": "View by batch",
    "viewInStock_proposed": "View the product in stock",
    "cancel": "Cancel",
    "close": "Close",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options"
  },
  "tabs": { "label": "Report sections", "pnl": "Profit & loss", "ageing": "Stock age", "expiry": "Expiry losses" },
  "filters": {
    "search": "Search a product or batch",
    "allBranches": "All branches",
    "period": { "month_proposed": "This month", "m3_proposed": "Last 3 months", "m6": "Last 6 months", "year_proposed": "This Hijri year", "custom_proposed": "Custom period" },
    "view": { "product": "By product", "batch_proposed": "By batch", "month_proposed": "By month" },
    "sort": { "oldest": "Oldest first", "value_proposed": "Highest value", "biggestLoss": "Biggest loss first", "nearest_proposed": "Nearest expiry" },
    "products": "{count, plural, one {1 product} other {# products}}",
    "batches": "{count, plural, one {1 batch} other {# batches}}"
  },
  "kpi": {
    "sales": "Sales",
    "vsPrevious": "vs the previous 6 months",
    "noCompare_proposed": "First period with figures",
    "cost": "Cost of sales",
    "costHint": "From actual batch costs",
    "gross": "Gross profit",
    "margin": "Profit margin",
    "expiryLoss": "Expiry losses",
    "expiredBatches": "{count, plural, one {1 batch expired before it sold} other {# batches expired before they sold}}",
    "stockValue": "Stock value",
    "stockValueHint": "{products, plural, one {1 product} other {# products}} in {branches, plural, one {1 branch} other {# branches}}",
    "avgAge": "Average stock age",
    "days": "{days, plural, one {1 day} other {# days}}",
    "ageTarget": "Target under {days} days",
    "over6": "Over 6 months",
    "over6Hint": "Of stock value",
    "slow": "Slow-moving",
    "slowValue": "{count, plural, one {1 product} other {# products}}",
    "slowHint": "No sales in {days} days or more",
    "saved": "Saved with near-expiry deals",
    "savedHint": "The {product} batch sold at a discount",
    "savedHintMany_proposed": "{count, plural, one {1 batch sold at a discount} other {# batches sold at a discount}}",
    "expiring": "Expiring within 90 days",
    "needOffer": "{count, plural, one {1 batch needs an offer} other {# batches need an offer}}",
    "lossShare": "Loss as share of sales",
    "lossTarget": "Target under {pct}"
  },
  "charts": {
    "profitByProduct": "Profit by product",
    "top5Thousands": "Top 5 products · SAR thousands",
    "topProfit": "{product} made the most profit: {amount}",
    "profitByCategory": "Profit by category",
    "last6": "Last 6 months",
    "lowestCategory": "{category} is the lowest category",
    "lowestCategoryLoss": "{category} is the lowest category, with a loss on {product}",
    "slowTop5": "Top 5 slow-moving products",
    "atCostThousands": "At cost · SAR thousands",
    "oldest": "{product} hasn’t moved in {days} days",
    "stockByAge": "Stock by age",
    "atCost": "At cost",
    "thousands": "SAR {amount}k",
    "buckets": { "lt1m": "Under 1 month", "m1to3": "1 to 3 months", "m3to6": "3 to 6 months", "gt6m": "Over 6 months" },
    "over6Footer": "{pct} of your stock is over 6 months old",
    "expiring90": "Expiring within 90 days",
    "needsOffer": "{product} needs an offer before the end of {month}",
    "whenExpires": "When it expires",
    "atCost90": "At cost · within 90 days",
    "thisMonth": "{amount} expires this month"
  },
  "table": {
    "product": "Product",
    "salesCost": "Sales and cost",
    "sold": "Sold",
    "margin": "Margin",
    "profit": "Profit",
    "batch": "Batch",
    "age": "Age",
    "movement": "Movement",
    "valueAtCost": "Value at cost",
    "quantity": "Quantity",
    "whatHappened": "What happened",
    "loss": "Loss",
    "priceCost": "Price and cost",
    "status": "Status",
    "summaryProducts": "Showing {from} to {to} of {total, plural, one {1 product} other {# products}}",
    "summaryBatches": "Showing {from} to {to} of {total, plural, one {1 batch} other {# batches}}"
  },
  "cells": {
    "sales": "Sales {amount}",
    "cost": "Cost {amount}",
    "qty": "{qty} {unit}",
    "fromBatches": "From {count, plural, one {1 batch} other {# batches}}",
    "receivedOn": "Received {date}",
    "lastSale": "Last sale {days} days ago",
    "neverSold_proposed": "Never sold",
    "expired": "Expired {date}",
    "expires": "Expires {date}",
    "costPer": "Cost {price} per {unit}",
    "soldAtInsteadOf": "Sold at {price} instead of {list}",
    "salePer": "Sold at {price} per box",
    "costPerBox": "Cost {price} per box",
    "ofReceived": "Of {qty} received",
    "onOffer": "Of {qty} on offer",
    "inStock": "{qty} in stock"
  },
  "badges": {
    "notMoving": "Not moving",
    "slow": "Slow",
    "expired": "Expired",
    "discounted": "Discounted",
    "soldOut": "Sold out",
    "nearExpiryOffer": "Near-expiry offer",
    "inStock": "In stock",
    "damaged_proposed": "Damaged"
  },
  "byBatch": {
    "title": "Profit & loss: {product}",
    "subtitle": "By batch · {period} · {code}",
    "sold": "Sold",
    "soldValue": "{qty} boxes",
    "avgPer": "Average {price} per box",
    "costPerShipping": "{price} per box incl. shipping",
    "lossTitle": "Batch {batch} sold at a small loss",
    "lossBody": "You sold it at {price} per box to clear it before {expiry}. Had it expired, the loss would have been {wouldLose}, so you saved {saved}.",
    "cardTitle": "Profit by batch",
    "cardSubtitle": "Batches sell nearest-expiry first",
    "summaryTitle": "Period summary",
    "periodRange": "{from} to {to}",
    "howTitle": "How we calculate profit",
    "how1": "Profit = sale price − batch cost.",
    "how2": "Batch cost = purchase price + its share of shipping, excluding VAT.",
    "how3": "A batch that expires before it sells counts as a loss in the expiry losses report."
  },
  "export": {
    "title": "Export report",
    "description": "It comes out in a formal layout with your business name, the period and page numbers.",
    "report": "Report",
    "reports": { "pnlProduct": "Profit & loss by product", "pnlBatch_proposed": "Profit & loss by batch", "pnlMonth_proposed": "Profit & loss by month", "ageing_proposed": "Stock age", "expiry_proposed": "Expiry losses" },
    "formatLegend_proposed": "File format",
    "pdf": "Formal PDF",
    "pdfHint": "A4, ready to print",
    "excel": "Excel file",
    "excelHint": "Numbers in tables you can edit",
    "from": "From",
    "to": "To",
    "branch": "Branch",
    "page_proposed": "Page {n} of {total}",
    "generatedAt_proposed": "Generated {date} at {time}"
  },
  "toasts": {
    "exportedTitle": "Your report is ready",
    "exportedBody": "A {pages, plural, one {1-page} other {#-page}} PDF downloaded, and a copy was emailed to you.",
    "exportedExcel_proposed": "An Excel file downloaded, and a copy was emailed to you."
  },
  "states": {
    "loading": "Preparing the report",
    "emptyTitle": "No figures for this period",
    "emptyBody": "Nothing was sold or bought between the dates you picked. Widen the period or change the branch.",
    "errorTitle": "We couldn’t prepare the report",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening."
  },
  "errors": {
    "periodInvalid": "The end date is before the start date.",
    "periodInFuture": "The period can’t be after today.",
    "productNotFound": "We couldn’t find this product.",
    "notAllowed": "You don’t have access to this branch."
  }
}
```

### 3.X Contracts (Reports)

Reports are read-only; no actions. Server components call:

| Read | Signature | Notes |
|---|---|---|
| `reportWindow` | `({period, from, to, today}) → {from, to, label, months:[hijriMonthKey]}` | `6m` = last 6 **closed** Hijri months (`reportingMonths`, Dashboard), i.e. Muharram–Jumada II 1448 on 1 Rajab; `custom` = Date Picker range |
| `pnlReport` | `({window, branchIds, view, q, page}) → {kpis, byProduct, byCategory, rows, total}` | §3.T functions only |
| `byBatchReport` | `({productId, window, branchIds}) → {kpis, rows, lossAlert, summary}` | summary = the product row |
| `ageingReport` | `({branchIds, today, sort, q, page})` | not windowed (stock now) |
| `expiryReport` | `({window, branchIds, today, sort, q, page})` | KPIs 1/2/4 windowed; KPI 3 and charts look forward 90 days |
| `GET /api/export/reports` | `?report&format=pdf\|csv&from&to&branch` | CSV with BOM, or redirects to the print route; then `sendToAddressLocked` emails the user a copy (mock) |

---

## 4. Providers (page `3:15`)

Sections: **Main** `140:57`, **Detail** `141:3706`, **Invite** `143:5671`, **States** `143:7444`.

**Routes** (new; `providers/page.jsx` renders `ModulePlaceholder`):

| Route | Screen | Overlays (query) |
|---|---|---|
| `/providers` | I buy from (suppliers) | `?invite=1` |
| `/providers/buyers` | They buy from me | `?invite=1` |
| `/providers/directory` | Nabdi directory | `?invite=1` |
| `/providers/[id]` | Provider detail (supplier designed; buyer and directory variants = proposal) | `?rate=<poId>` |

`[id]` = `providers.id` (e.g. `prv-al-waha`). Module key `providers`. Filters `?q=&city=&period=6m&status=&covers=1&page=`.

### 4.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| I buy from | `140:59` | `140:2975` | `144:7846` | `144:11642` |
| They buy from me | `140:1364` | `140:3820` | `144:9457` | `144:12703` |
| Directory | `140:2171` | `140:4486` | `144:10553` | `144:13555` |
| Al Waha detail | `141:3708` | `142:4621` | `144:14407` | `144:17748` |
| Rate dialog | `141:4533` | `142:5293` | `144:15471` | `144:18599` |
| Rated toast | `141:4751` | — | `144:16653` | — |
| Invite sheet | `143:5673` | `143:5889` | `144:19551` | `144:21893` |
| Invite sent toast | `143:5854` | — | `144:20775` | — |
| Loading | `143:7446` | — | `144:22873` | — |
| Empty | `143:7583` | — | `144:23588` | — |
| Error | `143:7720` | — | `144:24309` | — |

**Shell:** Sidebar «المزوّدون» active (`profile-2-user`). Crumb «الرئيسية › المزوّدون»; detail «… › شركة الواحة للمستلزمات».

**Page Header Desktop:** title «المزوّدون» / "Providers"; subtitle «كل منشأة تشتري منها أو تشتري منك على نبضي، بتقييمها وتاريخ تعاملك معها.» / "Every business you buy from or sell to on Nabdi, with its rating and your history together."; Outline `document-download` «صدّر القائمة» / "Export list" (not wired → `GET /api/export/providers?tab=…`); Default `user-add` «ادعُ مزوّد» / "Invite a provider" → Invite sheet `143:5673` (wired) → `?invite=1`. 768: round primary `user-add` → `143:5889`.

**Tabs** (Segmented 276): «أشتري منهم · يشترون مني · دليل نبضي» / "I buy from · They buy from me · Nabdi directory".

**Who is on which tab** (`providers.roles` or derived — seed has `kind`/flags; lead picks): I buy from = providers with ≥ 1 PO from us (seed 12 ✓, 2 preferred ✓); They buy from me = providers with ≥ 1 SO to us (seed 18 ✓); Directory = every provider on Nabdi **not** already on tab 1 (seed 20 ✓ shown as `directory: true`). A provider on both tabs 1 and 2 shows on both.

### 4.1 I buy from (`/providers`)

**(a) Frames:** `140:59` · `140:2975` · `144:7846` · `144:11642`.

**Stats:**

| # | Icon | Label AR / EN | Figma | Caption AR / EN | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `profile-2-user` | مزوّدين تشتري منهم / Providers you buy from | 12 | 2 منهم مفضّلين / 2 of them preferred | «2» | count tab rows; `providers.preferred` count. Seed ✓ |
| 2 | `shopping-cart` | مشترياتك آخر 6 أشهر / Your purchases, last 6 months | 68,940 ر.س | 61% منها من مزوّدين اثنين / 61% of it from 2 providers | «61%» | Σ purchase invoices `total` with `issuedAt` in the window; caption = top-2 share. ⚠ Seed **1,695,418.19** (37 invoices), top 2 al-manar + al-rawabi = 48.7% (§3.T-6) |
| 3 | `truck-fast` | التوصيل في وقته / On-time delivery | 91% | من 58 شحنة وصلتك / From 58 shipments received | «58» | delivered POs in the window with `deliveredAt ≤ expectedAt`. ⚠ Seed **95% of 39** |
| 4 | `star-1` | متوسط تقييمك لهم / Your average rating of them | ★ 4.4 | من 5 · 37 تقييم منك / Out of 5 · 37 ratings from you | «37» | mean of `ratings.overall` by us. ⚠ No `ratings` collection in the seed: proposal decision 57 seeds ratings for the delivered POs (§5.1 C); until then «ما قيّمت أحد للحين» (`kpi.noRatings_proposed`) |

**Filter:** search «دوّر باسم المزوّد» / "Search provider name"; «كل المدن» / "All cities" (`providers.city`); period «آخر 6 أشهر» (Select); status «كل الحالات» (preferred / active / watch); results «12 مزوّد» / "12 providers".

**Table** (page size 4, 3 pages):

| Col | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Provider | المزوّد / Provider | «شركة الواحة للمستلزمات» + «الرياض · مستلزمات طبية» | `name`; `city` · `categoryLabel` | shown |
| Dealings | التعامل / Dealings | «14 أمر شراء» + «آخر أمر PO-1448-125» | count POs (all time) + latest by `createdAt`. ⚠ Seed Al Waha **7 POs**, latest PO-1448-127 (draft) → exclude drafts: **6**, latest **PO-1448-125** ✓ | hidden |
| Performance | الأداء / Performance | «★ 4.7 من 5» + «في وقته 93%» | `providers.rating` (Nabdi-wide) + `onTimePct` (`Rating` text, amber star) | hidden |
| Status | الحالة / Status | Primary Soft «مفضّل» / Success «نشط» / Warning «تحت المراقبة» | `preferred` → مفضّل; `onTimePct < 75` or rating < 4.0 → تحت المراقبة (proposal rule; Al Riaya 71% ✓); else نشط | shown |
| Purchases 6 months | مشترياتك 6 أشهر / Your purchases, 6 months | «21,920.00 ر.س» | Σ purchase invoices total in window for this provider. ⚠ Seed Al Waha **31,936.65** | shown |
| ⋯ | — | `more` | proposal: «شوف المزوّد» / «اطلب أسعار» (→ `/rfq/new?provider=<id>`) / «أضف للمفضّلين» / «شيل من المفضّلين» | shown |

Row → `/providers/[id]` (Al Waha → `141:3708` wired).

### 4.2 They buy from me (`/providers/buyers`)

**(a) Frames:** `140:1364` · `140:3820` · `144:9457` · `144:12703`.

**Stats:**

| # | Icon | Label | Figma | Caption | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `profile-2-user` | مشترين منك / Buyers | 18 | 3 جدد هالشهر / 3 new this month | «3» | count; new = first delivered SO on or after the 1st of the current Hijri month. ⚠ Seed **0 new** (caption → `kpi.noNew_proposed`) |
| 2 | `money` | مبيعاتك آخر 6 أشهر / Your sales, last 6 months | 52,380 ر.س | عن الـ6 أشهر اللي قبلها | «+12%» | = Reports P&L stat 1 (invariant 7). ⚠ ≈ 43,719 |
| 3 | `heart-tick` | مشترين يرجعون لك / Returning buyers | 11 | يعني 61% من المشترين / That’s 61% of buyers | «61%» | buyers with ≥ 2 delivered SOs. ⚠ Seed **10 of 14** with delivered SOs (71%) |
| 4 | `clock` | متوسط مدة السداد / Average time to pay | 22 يوم | شروطك 30 يوم / Your terms: 30 days | «30» | mean(last payment `at` − `issuedAt`) over paid sales invoices; terms from `org.paymentMethods.termsDays`. ⚠ Seed **8.4 days** (35 invoices) |

**Table:**

| Col | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Buyer | المشتري / Buyer | «مجمع الشفاء الطبي» + «الرياض · مجمع طبي» | name; city · type | shown |
| Dealings | التعامل / Dealings | «12 طلب» + «آخر طلب SO-1448-074» | count SOs (not declined/cancelled) + latest. ⚠ Seed Al Shifa **6**, SO-1448-074 ✓ | hidden |
| Payment | السداد / Payment | «يسدّد خلال 21 يوم» + «ما عليه متأخرات» / «عليه فاتورة متأخرة» + «متأخرة 10 أيام · 518.00 ر.س» | per-buyer average days to pay; overdue invoices | hidden |
| Status | الحالة / Status | Primary Soft «مشتري دائم» / Success «نشط» / Destructive «متأخر بالسداد» | overdue invoice → متأخر; ≥ 5 delivered SOs → دائم (proposal); else نشط | shown |
| Sales 6 months | مبيعاتك له 6 أشهر / Your sales to them, 6 months | «14,880.00 ر.س» | Σ invoice subtotal (net, as Reports) in window. ⚠ Seed Al Shifa **5,007.50** | shown |

⚠ Column "Sales 6 months" uses **net** (before VAT) to tie with Reports; Figma doesn't say. Row link not wired → proposal `/providers/[id]` (buyer variant: same detail page with «سجل الطلبات» = SOs and the Payment card from Invoices).

### 4.3 Nabdi directory (`/providers/directory`)

**(a) Frames:** `140:2171` · `140:4486` · `144:10553` · `144:13555`.

**Stats:**

| # | Icon | Label | Figma | Caption | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `shop` | مزوّدين على نبضي / Providers on Nabdi | 214 | في 9 مدن / In 9 cities | «9» | directory count + distinct cities. ⚠ Seed **20 in 10 cities** |
| 2 | `box` | يغطّون منتجاتك / Cover your products | 63 | يبيعون منتج واحد على الأقل من مخزونك / Sell at least one product you stock | «63» | providers whose `catalogProductIds` ∩ our product ids ≠ ∅. ⚠ Seed **20** (all) |
| 3 | `shield-tick` | موثّقين / Verified | 188 | سجل تجاري ورخصة متحقق منها / CR and licence checked | «88%» | `verified`. ⚠ Seed **19 (95%)** |
| 4 | `location` | قريبين منك / Near you | 41 | بالرياض، يوصلون خلال يومين / In Riyadh, delivering within 2 days | «2» | same city as `org.city` and `deliveryDays ≤ 2`. ⚠ Seed **4** |

**Filter:** search «دوّر باسم المزوّد أو المنتج»; «كل المدن»; Select «يغطّون منتجاتي» / "Cover my products" (default on); Clear; «63 مزوّد». No period.

**Table:**

| Col | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| Provider | المزوّد / Provider | «مؤسسة المدى الطبية» + «الرياض · مستلزمات طبية» | name, city · category | shown |
| Sells | يبيع / Sells | «قفازات وكمامات وشاش» + «يغطي 18 من منتجاتك» | `sellsLabel` (⚠ no field: proposal `providers.sells` AR/EN short text, decision 57) + overlap count | hidden |
| Rating and delivery | التقييم والتوصيل / Rating and delivery | «★ 4.8 من 5» + «يوصل خلال يومين» | `rating`; `deliveryDays` (`cells.deliversIn` plural) | hidden |
| Verification | التوثيق / Verification | Success «موثّق» / Secondary «التوثيق قيد المراجعة» | `verified` | shown |
| Listed products | منتجات معروضة / Listed products | «126» | ⚠ Figma values 126 / 342 / 58 / 87 are the seed's `ratingsCount`, not listings. Proposal: count of active `listings`/`offers` by the provider; when 0 in the seed, add `providers.listedCount` (decision 57) | shown |

⚠ Row 2 «مؤسسة الحياة» / «أدوية ومحاليل» → renamed **Al Murjan** (`prv-al-murjan`, decision 31/§4) and no medicines in Nabdi Supply (decision 11) → its `sells` text must not name medicines. Row link not wired → proposal `/providers/[id]` (directory variant: no history card; CTAs «اطلب أسعار منهم» primary, «راسلهم» outline).

### 4.4 Provider detail (`/providers/[id]`, Al Waha)

**(a) Frames:** `141:3708` · `142:4621` · `144:14407` · `144:17748`.

**(b) Layout:** crumb · Page Header (title + subtitle + Outline «راسلهم» `message` + Default «اطلب أسعار منهم» `document-text`; 768 one round primary `document-text`) · tags row · Stats (4) · Card «سجل التعامل» (table + footer) · bottom row `grid-cols-2` equal height: **Rating detail → About** (768 stacked: About first, then Rating — Figma order).

**(c) Elements**

| Element | AR | EN | Data / link |
|---|---|---|---|
| Title | شركة الواحة للمستلزمات | Al Waha Supplies Co. | `name` |
| Subtitle | مستلزمات طبية · الرياض · على نبضي من 1445 | Medical supplies · Riyadh · On Nabdi since 1445 | category · city · `onNabdiSince` (⚠ no field: proposal `providers.joinedAt` ISO, shown as Hijri year) |
| Message them | راسلهم | Message them | not wired. Proposal: a small menu «واتساب» / «إيميل» / «اتصال» opening the provider contact (`https://wa.me/…`, `mailto:`, `tel:`), since in-app messaging doesn't exist (§5.5 Q11) |
| Request prices | اطلب أسعار منهم | Request prices | not wired → `/rfq/new?provider=<id>` (Wave 3 RFQ create) |
| Tags | Primary Soft «مفضّل» · Success «موثّق» (`shield-tick`) · text «آخر تعامل اليوم · 1 رجب 1448» | Preferred · Verified · "Last dealing today · 1 Rajab 1448" | `preferred`, `verified`; last PO/SO/invoice/payment date (`detail.lastDealing`, «اليوم» / «أمس» / date) |
| Stat «أوامر الشراء» / Purchase orders | 14 · 4 منها في آخر 6 أشهر [4] | 4 of them in the last 6 months | ⚠ Seed 6 non-draft, in window 6 |
| Stat «مشترياتك منهم» / Your purchases from them | 21,920 ر.س · آخر 6 أشهر [6] | Last 6 months | ⚠ Seed 31,936.65 |
| Stat «التوصيل في وقته» / On-time delivery | 93% · 13 من 14 أمر وصلت في وقتها [13] | 13 of 14 orders arrived on time | `onTimePct` (Nabdi-wide, seed 93 ✓); caption from our POs (proposal) |
| Stat «تقييمهم على نبضي» / Their Nabdi rating | ★ 4.7 · من 41 منشأة اشترت منهم [41] | From 41 businesses that bought from them | `rating` 4.7 ✓, `ratingsCount` 41 ✓ |

Card «سجل التعامل» / "Dealings history", subtitle «أوامر الشراء من الأحدث، مع الفاتورة وتقييمك لكل أمر» / "Purchase orders, newest first, with the invoice and your rating for each":

| Col | Header AR / EN | Cell (row 1) | Data | 768 |
|---|---|---|---|---|
| PO | أمر الشراء / Purchase order | «PO-1448-125» + «قفازات وكمامات وأغطية رأس» | id + title / line summary | shown |
| Arrival | الوصول / Arrival | «وصل 1/07/1448» + «في وقته» / «متأخر يوم» | `deliveredAt`; vs `expectedAt`. ⚠ PO-125 is **shipped**, not delivered → «بالطريق · يوصل {date}» (`cells.onTheWay_proposed`) | hidden |
| Invoice | الفاتورة / Invoice | «فاتورة WH-INV-20931» + «بانتظار السداد» | `invoiceId` + display status (§2.2); none → «ما وصلت فاتورة» (`cells.noInvoice_proposed`, PO-116) | hidden |
| Your rating | تقييمك / Your rating | Warning Soft button-badge «قيّمه الحين» / Success «★ 5» / Secondary «★ 3» | our `ratings` row for the PO; not rated and delivered → «قيّمه الحين» opens `?rate=<poId>`; not delivered → «—» | shown |
| Total | الإجمالي مع الضريبة / Total with VAT | «12,236.00 ر.س» | invoice `total` (⚠ 8,452.50), else PO total | shown |

⚠ Rows seen: PO-125 / PO-109 ★5 5,060.00 / PO-097 ★4 1,644.00 (seed 1,644.27) / PO-088 «متأخر يوم» ★3 2,980.00 (seed 2,979.88); «…من 14 أمر» → seed 6. «قيّمه الحين» on PO-125 is the wired entry to the Rate dialog (`141:4533`); since PO-125 isn't delivered in the seed, the builder's demo path is **PO-1448-116** (delivered 2026-12-04, unrated) — report.

Card «تقييمهم بالتفصيل» / "Their rating in detail", subtitle «من 41 منشأة اشترت منهم، 12 منها تقييماتك» / "From 41 businesses that bought from them, 12 of them your ratings": four lines with `Rating` values — الالتزام بالموعد / On time ★ 4.8 · جودة التشغيلات وصلاحيتها / Batch quality and shelf life ★ 4.7 · الأسعار / Prices ★ 4.4 · سرعة الرد على الطلبات / Response to requests ★ 4.9 (`providers.criteria` ✓) · footer «أعلى من متوسط مزوّدي الرياض (★ 4.3).» / "Above the Riyadh provider average (★ 4.3)." (`cityAverageRating` ✓; below → `rating.belowCity_proposed`).

Card «عن المزوّد» / "About the provider", subtitle «بيانات متحقق منها من نبضي» / "Details verified by Nabdi": السجل التجاري / CR 1010845221 (⚠ seed 1000000002) · الرقم الضريبي / VAT 310845221000003 (⚠ placeholder) · المستودعات / Warehouses «الرياض · 3 مستودعات» (`warehouses` 3 ✓) · التوصيل لفرع النخيل / Delivery to Al Nakheel branch «خلال يومين» (⚠ seed `deliveryDays` 1 → «خلال يوم») · شروط الدفع / Payment terms «آجل 30 يوم» (`payDays` 30 ✓) · المسؤول / Contact «فهد الشمري · مسؤول المبيعات» ✓ · الجوال / Mobile 0551234567 (⚠ seed 055 000 1201).

### 4.5 Rate dialog (`?rate=<poId>`)

**(a) Frames:** `141:4533` · `142:5293` · `144:15471` · `144:18599`. Dialog 560.

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title | — | قيّم أمر PO-1448-125 | Rate order PO-1448-125 | `rate.title` `{po}` |
| Description | — | شركة الواحة للمستلزمات · وصل اليوم | Al Waha Supplies Co. · Arrived today | party · `deliveredAt` relative |
| 4 criteria rows | label + `RatingInput` (5 × `star-1`, amber `warning`, filled from the logical start) | الالتزام بالموعد (5) · جودة التشغيلات وصلاحيتها (5) · الأسعار (4) · سرعة الرد على الطلبات (5) | On time · Batch quality and shelf life · Prices · Response to requests | all four required 1–5; default 0 (Figma shows a filled example) |
| Note | Field + Textarea | ملاحظتك (اختياري) · «وصل كامل وفي وقته، والتشغيلات صلاحيتها طويلة. الأسعار أعلى شوي من السوق.» | Your note (optional) · "Arrived complete and on time, and the batches have long shelf life. Prices are a bit above market." | max 500 |
| Public | Checkbox ✓ | اعرض تقييمي باسم منشأتي | Show my rating under my business name | `ratings.public` default true |
| Footer | Outline / Default | إلغاء / أرسل التقييم | Cancel / Send rating | POST `providers/rate` → Rated toast |

### 4.6 Rated toast

`141:4751` / `144:16653`: «وصل تقييمك» / "Rating sent"; «تقييمك لأمر PO-1448-125 صار من تقييمهم على نبضي.» / "Your rating of PO-1448-125 now counts in their Nabdi rating."; «تمام». The row's badge becomes «★ {overall}» and the stats/criteria update (running mean, §5.1 C).

### 4.7 Invite sheet (`?invite=1`)

**(a) Frames:** `143:5673` · `143:5889` · `144:19551` · `144:21893`. Sheet 400.

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title / description | — | ادعُ مزوّد لنبضي · يوصلهم رابط تسجيل، ولما يسجّلون يصيرون في دليل نبضي. | Invite a provider to Nabdi · They get a sign-up link, and once they register they join the Nabdi directory. | |
| Business name * | Field + Input | اسم المنشأة · مؤسسة الندى للمستلزمات الطبية | Business name | 2–120 chars |
| Mobile * | Field + Input (LTR, `inputMode=tel`) | جوال المسؤول · 0559876543 | Contact’s mobile | Saudi mobile `^05\d{8}$` (normalise +9665…) |
| Email * | Field + Input (LTR) | الإيميل · sales@alnada-med.sa | Email | email format |
| Channels | `ChannelRows` channels `['whatsapp','sms','email']` (no print) | وين نرسل الدعوة؟ · واتساب ✓ · رسالة SMS ☐ · الإيميل ✓ | Where should we send the invite? | ≥ 1; details = the typed mobile / email |
| Message | Field + Textarea | رسالة مع الدعوة (اختياري) · «حياكم على نبضي، نبي نشتري منكم شاش وكمامات كل شهر.» | Message with the invite (optional) · "Welcome to Nabdi; we’d like to buy gauze and masks from you every month." | max 500 |
| Alert Info | Alert | ما يحتاجون حساب عشان يفتحون الرابط · «الدعوة صالحة 14 يوم، ويوصلك إشعار أول ما يسجّلون.» | They don’t need an account to open the link · "The invite is valid for 14 days, and you’ll be notified as soon as they register." | expiry 14 days |
| Footer | Outline / Default | إلغاء / أرسل الدعوة | Cancel / Send invite | POST `providers/invite` → toast |

Duplicate check: mobile / email / name matching an existing provider → 409 `alreadyOnNabdi` with a link to `/providers/[id]` (`errors.alreadyOnNabdi`); an open invite to the same mobile → 409 `alreadyInvited`.

### 4.8 Invite sent toast

`143:5854` / `144:20775`: «انرسلت الدعوة» / "Invite sent"; «وصلت لمؤسسة الندى على واتساب والإيميل.» / "Sent to Al Nada by WhatsApp and email." (`toasts.invitedBody` `{name}` `{channels}`; use the typed name as is — Figma's short form «مؤسسة الندى» is a design shortcut, report only).

### 4.9 States

| State | Frame | Copy |
|---|---|---|
| Loading | `143:7446` / `144:22873` | stat skeletons 262×193; filter; table 1120×560 |
| Empty (I buy from) | `143:7583` / `144:23588` | icon `profile-2-user`; «ما اشتريت من أي مزوّد للحين» / "You have not bought from any provider yet"; «أول ما يوصلك أمر شراء من السوق أو من طلب تسعير، يظهر المزوّد هنا بتقييمه وتاريخ تعاملك معه.» / "As soon as a purchase order arrives from the marketplace or a price request, the provider appears here with its rating and your history together."; Default «تصفّح دليل نبضي» / "Browse the Nabdi directory" → `/providers/directory` (wired to the directory frame) |
| Error | `143:7720` / `144:24309` | «ما قدرنا نحمّل المزوّدين» / "We couldn’t load the providers" + shared body + «جرّب مرة ثانية» |

### 4.D DS gaps (Providers)

1. Star rating input isn't a DS set (covered by `supply/rating.jsx`, built for `141:4533`).
2. «قيّمه الحين» is a Badge used as a button (Warning Soft) — code: Button Outline sm with a warning tone is **not** allowed (no custom tones); use Badge inside a `<button>` with focus ring (as Wave 4 clickable badges) — report.
3. Buyer-detail and directory-detail variants not designed.
4. Rate dialog 560 (DS 512).
5. No ⋯ menus designed; no favourite toggle designed (proposal in ⋯).
6. Directory "Listed products" has no source field.

### 4.C Copy problems (Providers), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Directory row 2 | «مؤسسة الحياة» + «أدوية ومحاليل» | Al Murjan (decision 31) and non-medicine text (decision 11) |
| 2 | Error | retry label | «جرّب مرة ثانية» |
| 3 | Detail About | placeholder numbers (CR, VAT, mobile) | seed placeholders (decision 17) |
| 4 | Invite toast | «لمؤسسة الندى» short name vs typed full name | typed name |
| 5 | Stats | badges repeat values | drop (design chat) |
| 6 | «ادعُ مزوّد» | fine (imperative with damma) | — |

Fine: Saudi register («يشترون مني», «قيّمه الحين», «حياكم»), no «تم», gold not used (stars are amber `warning`, not gold), Outline/Default buttons only, Latin digits.

### 4.M Messages (`messages/{ar,en}/providers.json`)

**AR**

```json
{
  "title": "المزوّدون",
  "subtitle": "كل منشأة تشتري منها أو تشتري منك على نبضي، بتقييمها وتاريخ تعاملك معها.",
  "crumbs": { "home": "الرئيسية", "providers": "المزوّدون" },
  "actions": {
    "exportList": "صدّر القائمة",
    "invite": "ادعُ مزوّد",
    "message": "راسلهم",
    "requestPrices": "اطلب أسعار منهم",
    "rateNow": "قيّمه الحين",
    "sendRating": "أرسل التقييم",
    "sendInvite": "أرسل الدعوة",
    "browseDirectory": "تصفّح دليل نبضي",
    "viewProvider_proposed": "شوف المزوّد",
    "addPreferred_proposed": "أضف للمفضّلين",
    "removePreferred_proposed": "شيل من المفضّلين",
    "whatsapp_proposed": "واتساب",
    "email_proposed": "إيميل",
    "call_proposed": "اتصال",
    "cancel": "إلغاء",
    "ok": "تمام",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر"
  },
  "tabs": { "label": "أقسام المزوّدين", "suppliers": "أشتري منهم", "buyers": "يشترون مني", "directory": "دليل نبضي" },
  "kpi": {
    "suppliers": "مزوّدين تشتري منهم",
    "preferredCount": "{count, plural, one {واحد منهم مفضّل} two {2 منهم مفضّلين} few {{count} منهم مفضّلين} other {{count} منهم مفضّلين}}",
    "purchases6": "مشترياتك آخر 6 أشهر",
    "topTwoShare": "{pct} منها من مزوّدين اثنين",
    "onTime": "التوصيل في وقته",
    "fromShipments": "{count, plural, one {من شحنة وحدة وصلتك} two {من شحنتين وصلتك} few {من {count} شحنات وصلتك} other {من {count} شحنة وصلتك}}",
    "yourAvgRating": "متوسط تقييمك لهم",
    "ratingsFromYou": "من 5 · {count, plural, one {تقييم واحد منك} two {تقييمين منك} few {{count} تقييمات منك} other {{count} تقييم منك}}",
    "noRatings_proposed": "ما قيّمت أحد للحين",
    "buyers": "مشترين منك",
    "newThisMonth": "{count, plural, one {واحد جديد هالشهر} two {2 جدد هالشهر} few {{count} جدد هالشهر} other {{count} جديد هالشهر}}",
    "noNew_proposed": "ما فيه جدد هالشهر",
    "sales6": "مبيعاتك آخر 6 أشهر",
    "vsPrevious": "عن الـ6 أشهر اللي قبلها",
    "returning": "مشترين يرجعون لك",
    "returningShare": "يعني {pct} من المشترين",
    "avgPayDays": "متوسط مدة السداد",
    "days": "{days, plural, one {يوم واحد} two {يومين} few {{days} أيام} other {{days} يوم}}",
    "yourTerms": "شروطك {days} يوم",
    "onNabdi": "مزوّدين على نبضي",
    "inCities": "في {count, plural, one {مدينة وحدة} two {مدينتين} few {{count} مدن} other {{count} مدينة}}",
    "cover": "يغطّون منتجاتك",
    "coverHint": "يبيعون منتج واحد على الأقل من مخزونك",
    "verified": "موثّقين",
    "verifiedHint": "سجل تجاري ورخصة متحقق منها",
    "near": "قريبين منك",
    "nearHint": "ب{city}، يوصلون خلال يومين"
  },
  "filters": {
    "searchProvider": "دوّر باسم المزوّد",
    "searchBuyer_proposed": "دوّر باسم المشتري",
    "searchDirectory": "دوّر باسم المزوّد أو المنتج",
    "allCities": "كل المدن",
    "period": { "m6": "آخر 6 أشهر", "year_proposed": "هالسنة الهجرية", "all_proposed": "كل الفترات" },
    "allStatuses": "كل الحالات",
    "coversMine": "يغطّون منتجاتي",
    "allProviders_proposed": "كل المزوّدين",
    "providers": "{count, plural, one {مزوّد واحد} two {مزوّدين} few {{count} مزوّدين} other {{count} مزوّد}}",
    "buyersCount_proposed": "{count, plural, one {مشتري واحد} two {مشتريين} few {{count} مشترين} other {{count} مشتري}}"
  },
  "table": {
    "provider": "المزوّد",
    "buyer": "المشتري",
    "dealings": "التعامل",
    "performance": "الأداء",
    "status": "الحالة",
    "purchases6": "مشترياتك 6 أشهر",
    "payment": "السداد",
    "sales6": "مبيعاتك له 6 أشهر",
    "sells": "يبيع",
    "ratingDelivery": "التقييم والتوصيل",
    "verification": "التوثيق",
    "listed": "منتجات معروضة",
    "po": "أمر الشراء",
    "arrival": "الوصول",
    "invoice": "الفاتورة",
    "yourRating": "تقييمك",
    "total": "الإجمالي مع الضريبة",
    "summaryProviders": "عرض {from} إلى {to} من {total, plural, one {مزوّد واحد} two {مزوّدين} few {{total} مزوّدين} other {{total} مزوّد}}",
    "summaryBuyers_proposed": "عرض {from} إلى {to} من {total, plural, one {مشتري واحد} two {مشتريين} few {{total} مشترين} other {{total} مشتري}}",
    "summaryOrders": "عرض {from} إلى {to} من {total, plural, one {أمر واحد} two {أمرين} few {{total} أوامر} other {{total} أمر}}"
  },
  "cells": {
    "cityCategory": "{city} · {category}",
    "pos": "{count, plural, one {أمر شراء واحد} two {أمرين شراء} few {{count} أوامر شراء} other {{count} أمر شراء}}",
    "lastPo": "آخر أمر {id}",
    "sos": "{count, plural, one {طلب واحد} two {طلبين} few {{count} طلبات} other {{count} طلب}}",
    "lastSo": "آخر طلب {id}",
    "rating": "★ {rating} من 5",
    "onTime": "في وقته {pct}",
    "paysWithin": "يسدّد خلال {days} يوم",
    "noOverdue": "ما عليه متأخرات",
    "hasOverdue": "عليه فاتورة متأخرة",
    "overdueDetail": "متأخرة {days} أيام · {amount}",
    "covers": "يغطي {count} من منتجاتك",
    "deliversIn": "{days, plural, one {يوصل خلال يوم} two {يوصل خلال يومين} few {يوصل خلال {days} أيام} other {يوصل خلال {days} يوم}}",
    "arrived": "وصل {date}",
    "onTimeArrival": "في وقته",
    "lateBy": "{days, plural, one {متأخر يوم} two {متأخر يومين} few {متأخر {days} أيام} other {متأخر {days} يوم}}",
    "onTheWay_proposed": "بالطريق · يوصل {date}",
    "invoiceNo": "فاتورة {number}",
    "noInvoice_proposed": "ما وصلت فاتورة",
    "notRatable_proposed": "—"
  },
  "status": {
    "preferred": "مفضّل",
    "active": "نشط",
    "watch": "تحت المراقبة",
    "regular": "مشتري دائم",
    "late": "متأخر بالسداد",
    "verified": "موثّق",
    "inReview": "التوثيق قيد المراجعة"
  },
  "detail": {
    "subtitle": "{category} · {city} · على نبضي من {year}",
    "lastDealing": "آخر تعامل {when} · {date}",
    "today": "اليوم",
    "yesterday_proposed": "أمس",
    "pos": "أوامر الشراء",
    "posInWindow": "{count, plural, one {واحد منها في آخر 6 أشهر} two {2 منها في آخر 6 أشهر} few {{count} منها في آخر 6 أشهر} other {{count} منها في آخر 6 أشهر}}",
    "purchasesFrom": "مشترياتك منهم",
    "last6": "آخر 6 أشهر",
    "onTime": "التوصيل في وقته",
    "onTimeOf": "{on} من {total} أمر وصلت في وقتها",
    "nabdiRating": "تقييمهم على نبضي",
    "fromBusinesses": "من {count} منشأة اشترت منهم",
    "historyTitle": "سجل التعامل",
    "historySubtitle": "أوامر الشراء من الأحدث، مع الفاتورة وتقييمك لكل أمر",
    "ratingTitle": "تقييمهم بالتفصيل",
    "ratingSubtitle": "من {count} منشأة اشترت منهم، {mine} منها تقييماتك",
    "aboveCity": "أعلى من متوسط مزوّدي {city} (★ {avg}).",
    "belowCity_proposed": "أقل من متوسط مزوّدي {city} (★ {avg}).",
    "aboutTitle": "عن المزوّد",
    "aboutSubtitle": "بيانات متحقق منها من نبضي",
    "cr": "السجل التجاري",
    "vatNo": "الرقم الضريبي",
    "warehouses": "المستودعات",
    "warehousesValue": "{city} · {count, plural, one {مستودع واحد} two {مستودعين} few {{count} مستودعات} other {{count} مستودع}}",
    "deliveryTo": "التوصيل ل{branch}",
    "within": "{days, plural, one {خلال يوم} two {خلال يومين} few {خلال {days} أيام} other {خلال {days} يوم}}",
    "paymentTerms": "شروط الدفع",
    "terms": "آجل {days} يوم",
    "contact": "المسؤول",
    "contactValue": "{name} · {role}",
    "mobile": "الجوال"
  },
  "criteria": {
    "onTime": "الالتزام بالموعد",
    "quality": "جودة التشغيلات وصلاحيتها",
    "prices": "الأسعار",
    "response": "سرعة الرد على الطلبات"
  },
  "rate": {
    "title": "قيّم أمر {po}",
    "description": "{party} · وصل {when}",
    "note": "ملاحظتك (اختياري)",
    "public": "اعرض تقييمي باسم منشأتي",
    "starsLabel": "{criterion}: {value} من 5"
  },
  "invite": {
    "title": "ادعُ مزوّد لنبضي",
    "description": "يوصلهم رابط تسجيل، ولما يسجّلون يصيرون في دليل نبضي.",
    "name": "اسم المنشأة",
    "mobile": "جوال المسؤول",
    "email": "الإيميل",
    "legend": "وين نرسل الدعوة؟",
    "message": "رسالة مع الدعوة (اختياري)",
    "infoTitle": "ما يحتاجون حساب عشان يفتحون الرابط",
    "infoBody": "الدعوة صالحة 14 يوم، ويوصلك إشعار أول ما يسجّلون."
  },
  "channels": { "whatsapp": "واتساب", "sms": "رسالة SMS", "email": "الإيميل" },
  "toasts": {
    "ratedTitle": "وصل تقييمك",
    "ratedBody": "تقييمك لأمر {po} صار من تقييمهم على نبضي.",
    "invitedTitle": "انرسلت الدعوة",
    "invitedBody": "وصلت ل{name} على {channels}.",
    "preferredAdded_proposed": "صار {name} من المفضّلين",
    "preferredRemoved_proposed": "شلنا {name} من المفضّلين"
  },
  "states": {
    "loading": "نحمّل المزوّدين",
    "emptyTitle": "ما اشتريت من أي مزوّد للحين",
    "emptyBody": "أول ما يوصلك أمر شراء من السوق أو من طلب تسعير، يظهر المزوّد هنا بتقييمه وتاريخ تعاملك معه.",
    "emptyBuyersTitle_proposed": "ما اشترى منك أحد للحين",
    "emptyBuyersBody_proposed": "أول ما ينسلّم طلب بيع، يظهر المشتري هنا مع مدة سداده.",
    "noResultsTitle_proposed": "ما لقينا مزوّد بهالفلاتر",
    "noResultsBody_proposed": "غيّر الفلاتر أو امسحها وشوف الكل.",
    "errorTitle": "ما قدرنا نحمّل المزوّدين",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم."
  },
  "errors": {
    "providerNotFound": "ما لقينا المزوّد.",
    "poNotFound": "ما لقينا أمر الشراء.",
    "notYourProvider": "هالأمر مو من هالمزوّد.",
    "poNotDelivered": "تقدر تقيّم الأمر بعد ما يوصلك.",
    "alreadyRated": "قيّمت هالأمر من قبل.",
    "scoresInvalid": "قيّم كل البنود من نجمة إلى 5.",
    "nameInvalid": "اكتب اسم المنشأة.",
    "mobileInvalid": "اكتب رقم جوال سعودي يبدأ بـ05.",
    "emailInvalid": "اكتب إيميل صحيح.",
    "channelsInvalid": "اختر طريقة وحدة على الأقل.",
    "alreadyOnNabdi": "هالمزوّد موجود على نبضي.",
    "alreadyInvited": "أرسلت له دعوة وما انتهت للحين.",
    "notAllowed": "ما عندك صلاحية."
  }
}
```

**EN**

```json
{
  "title": "Providers",
  "subtitle": "Every business you buy from or sell to on Nabdi, with its rating and your history together.",
  "crumbs": { "home": "Home", "providers": "Providers" },
  "actions": {
    "exportList": "Export list",
    "invite": "Invite a provider",
    "message": "Message them",
    "requestPrices": "Request prices",
    "rateNow": "Rate it now",
    "sendRating": "Send rating",
    "sendInvite": "Send invite",
    "browseDirectory": "Browse the Nabdi directory",
    "viewProvider_proposed": "View provider",
    "addPreferred_proposed": "Add to preferred",
    "removePreferred_proposed": "Remove from preferred",
    "whatsapp_proposed": "WhatsApp",
    "email_proposed": "Email",
    "call_proposed": "Call",
    "cancel": "Cancel",
    "ok": "OK",
    "close": "Close",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options"
  },
  "tabs": { "label": "Provider sections", "suppliers": "I buy from", "buyers": "They buy from me", "directory": "Nabdi directory" },
  "kpi": {
    "suppliers": "Providers you buy from",
    "preferredCount": "{count, plural, one {1 of them preferred} other {# of them preferred}}",
    "purchases6": "Your purchases, last 6 months",
    "topTwoShare": "{pct} of it from 2 providers",
    "onTime": "On-time delivery",
    "fromShipments": "{count, plural, one {From 1 shipment received} other {From # shipments received}}",
    "yourAvgRating": "Your average rating of them",
    "ratingsFromYou": "Out of 5 · {count, plural, one {1 rating from you} other {# ratings from you}}",
    "noRatings_proposed": "You haven’t rated anyone yet",
    "buyers": "Buyers",
    "newThisMonth": "{count, plural, one {1 new this month} other {# new this month}}",
    "noNew_proposed": "None new this month",
    "sales6": "Your sales, last 6 months",
    "vsPrevious": "vs the previous 6 months",
    "returning": "Returning buyers",
    "returningShare": "That’s {pct} of buyers",
    "avgPayDays": "Average time to pay",
    "days": "{days, plural, one {1 day} other {# days}}",
    "yourTerms": "Your terms: {days} days",
    "onNabdi": "Providers on Nabdi",
    "inCities": "In {count, plural, one {1 city} other {# cities}}",
    "cover": "Cover your products",
    "coverHint": "Sell at least one product you stock",
    "verified": "Verified",
    "verifiedHint": "CR and licence checked",
    "near": "Near you",
    "nearHint": "In {city}, delivering within 2 days"
  },
  "filters": {
    "searchProvider": "Search provider name",
    "searchBuyer_proposed": "Search buyer name",
    "searchDirectory": "Search provider or product",
    "allCities": "All cities",
    "period": { "m6": "Last 6 months", "year_proposed": "This Hijri year", "all_proposed": "All time" },
    "allStatuses": "All statuses",
    "coversMine": "Cover my products",
    "allProviders_proposed": "All providers",
    "providers": "{count, plural, one {1 provider} other {# providers}}",
    "buyersCount_proposed": "{count, plural, one {1 buyer} other {# buyers}}"
  },
  "table": {
    "provider": "Provider",
    "buyer": "Buyer",
    "dealings": "Dealings",
    "performance": "Performance",
    "status": "Status",
    "purchases6": "Your purchases, 6 months",
    "payment": "Payment",
    "sales6": "Your sales to them, 6 months",
    "sells": "Sells",
    "ratingDelivery": "Rating and delivery",
    "verification": "Verification",
    "listed": "Listed products",
    "po": "Purchase order",
    "arrival": "Arrival",
    "invoice": "Invoice",
    "yourRating": "Your rating",
    "total": "Total with VAT",
    "summaryProviders": "Showing {from} to {to} of {total, plural, one {1 provider} other {# providers}}",
    "summaryBuyers_proposed": "Showing {from} to {to} of {total, plural, one {1 buyer} other {# buyers}}",
    "summaryOrders": "Showing {from} to {to} of {total, plural, one {1 order} other {# orders}}"
  },
  "cells": {
    "cityCategory": "{city} · {category}",
    "pos": "{count, plural, one {1 purchase order} other {# purchase orders}}",
    "lastPo": "Latest {id}",
    "sos": "{count, plural, one {1 order} other {# orders}}",
    "lastSo": "Latest {id}",
    "rating": "★ {rating} of 5",
    "onTime": "On time {pct}",
    "paysWithin": "Pays within {days} days",
    "noOverdue": "Nothing overdue",
    "hasOverdue": "Has an overdue invoice",
    "overdueDetail": "{days} days overdue · {amount}",
    "covers": "Covers {count} of your products",
    "deliversIn": "{days, plural, one {Delivers within 1 day} other {Delivers within # days}}",
    "arrived": "Arrived {date}",
    "onTimeArrival": "On time",
    "lateBy": "{days, plural, one {1 day late} other {# days late}}",
    "onTheWay_proposed": "On the way · arrives {date}",
    "invoiceNo": "Invoice {number}",
    "noInvoice_proposed": "No invoice yet",
    "notRatable_proposed": "—"
  },
  "status": {
    "preferred": "Preferred",
    "active": "Active",
    "watch": "Under watch",
    "regular": "Regular buyer",
    "late": "Late payer",
    "verified": "Verified",
    "inReview": "In review"
  },
  "detail": {
    "subtitle": "{category} · {city} · On Nabdi since {year}",
    "lastDealing": "Last dealing {when} · {date}",
    "today": "today",
    "yesterday_proposed": "yesterday",
    "pos": "Purchase orders",
    "posInWindow": "{count, plural, one {1 of them in the last 6 months} other {# of them in the last 6 months}}",
    "purchasesFrom": "Your purchases from them",
    "last6": "Last 6 months",
    "onTime": "On-time delivery",
    "onTimeOf": "{on} of {total} orders arrived on time",
    "nabdiRating": "Their Nabdi rating",
    "fromBusinesses": "From {count} businesses that bought from them",
    "historyTitle": "Dealings history",
    "historySubtitle": "Purchase orders, newest first, with the invoice and your rating for each",
    "ratingTitle": "Their rating in detail",
    "ratingSubtitle": "From {count} businesses that bought from them, {mine} of them your ratings",
    "aboveCity": "Above the {city} provider average (★ {avg}).",
    "belowCity_proposed": "Below the {city} provider average (★ {avg}).",
    "aboutTitle": "About the provider",
    "aboutSubtitle": "Details verified by Nabdi",
    "cr": "Commercial reg.",
    "vatNo": "VAT number",
    "warehouses": "Warehouses",
    "warehousesValue": "{city} · {count, plural, one {1 warehouse} other {# warehouses}}",
    "deliveryTo": "Delivery to {branch}",
    "within": "{days, plural, one {Within 1 day} other {Within # days}}",
    "paymentTerms": "Payment terms",
    "terms": "{days}-day terms",
    "contact": "Contact",
    "contactValue": "{name} · {role}",
    "mobile": "Mobile"
  },
  "criteria": {
    "onTime": "On time",
    "quality": "Batch quality and shelf life",
    "prices": "Prices",
    "response": "Response to requests"
  },
  "rate": {
    "title": "Rate order {po}",
    "description": "{party} · Arrived {when}",
    "note": "Your note (optional)",
    "public": "Show my rating under my business name",
    "starsLabel": "{criterion}: {value} of 5"
  },
  "invite": {
    "title": "Invite a provider to Nabdi",
    "description": "They get a sign-up link, and once they register they join the Nabdi directory.",
    "name": "Business name",
    "mobile": "Contact’s mobile",
    "email": "Email",
    "legend": "Where should we send the invite?",
    "message": "Message with the invite (optional)",
    "infoTitle": "They don’t need an account to open the link",
    "infoBody": "The invite is valid for 14 days, and you’ll be notified as soon as they register."
  },
  "channels": { "whatsapp": "WhatsApp", "sms": "SMS", "email": "email" },
  "toasts": {
    "ratedTitle": "Rating sent",
    "ratedBody": "Your rating of {po} now counts in their Nabdi rating.",
    "invitedTitle": "Invite sent",
    "invitedBody": "Sent to {name} by {channels}.",
    "preferredAdded_proposed": "{name} is now preferred",
    "preferredRemoved_proposed": "{name} removed from preferred"
  },
  "states": {
    "loading": "Loading providers",
    "emptyTitle": "You have not bought from any provider yet",
    "emptyBody": "As soon as a purchase order arrives from the marketplace or a price request, the provider appears here with its rating and your history together.",
    "emptyBuyersTitle_proposed": "No one has bought from you yet",
    "emptyBuyersBody_proposed": "As soon as a sales order is delivered, the buyer appears here with how fast they pay.",
    "noResultsTitle_proposed": "No providers match these filters",
    "noResultsBody_proposed": "Change or clear the filters to see everything.",
    "errorTitle": "We couldn’t load the providers",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening."
  },
  "errors": {
    "providerNotFound": "We couldn’t find this provider.",
    "poNotFound": "We couldn’t find this purchase order.",
    "notYourProvider": "This order isn’t from this provider.",
    "poNotDelivered": "You can rate the order once it arrives.",
    "alreadyRated": "You’ve already rated this order.",
    "scoresInvalid": "Rate every item from 1 to 5 stars.",
    "nameInvalid": "Enter the business name.",
    "mobileInvalid": "Enter a Saudi mobile number starting with 05.",
    "emailInvalid": "Enter a valid email.",
    "channelsInvalid": "Choose at least one way to send it.",
    "alreadyOnNabdi": "This provider is already on Nabdi.",
    "alreadyInvited": "You’ve already sent them an invite that hasn’t expired.",
    "notAllowed": "You don’t have permission."
  }
}
```

### 4.X Contracts (Providers)

| Action route | Body | Server function | Success | Errors |
|---|---|---|---|---|
| `POST /api/actions/providers/rate` | `{poId, scores:{onTime,quality,prices,response} (1–5 ints), note?, public:boolean}` | `rateOrderLocked` (§5.1 C) | `{rating, provider:{rating, ratingsCount, criteria}}` | 404 `poNotFound`, 409 `poNotDelivered` / `alreadyRated`, 400 `scoresInvalid`, 403 `notAllowed` |
| `POST /api/actions/providers/invite` | `{name, mobile, email, channels:['whatsapp'\|'sms'\|'email'], message?}` | `inviteProviderLocked` (§5.1 D) | `{invite}` (sentVia) | 400 `nameInvalid` / `mobileInvalid` / `emailInvalid` / `channelsInvalid`, 409 `alreadyOnNabdi` / `alreadyInvited` |
| `POST /api/actions/providers/preferred` (proposal) | `{providerId, preferred:boolean}` | `setPreferredLocked` | `{provider}` | 404 |
| `GET /api/export/providers` | `?tab&q&city&period&status&covers&format=csv` | read-only | file | 400 |

Reads: `suppliersList`, `buyersList`, `directoryList`, `providerDetail(id, {today, userId})`, all pure over `readAll` + `domain/providers.js` (§5.1 E).

---

## 5. Cross-module summary

### 5.1 Shared plumbing the lead writes before the builders

All writes run inside `withStoreLock`; ids from `allocateDocNoLocked(collection, prefix, {today})` (`server/procurement.js`); time from `businessNow()`; branch checks with `assertBranchAccess`; errors as `ActionError(code, status)` (`lib/server/http.js`). Builders own only their module folders + `messages/{ar,en}/<ns>.json`.

**A. Invoices — new `src/lib/server/invoices-core.js`**

| Function | Collections | Notes |
|---|---|---|
| `issueSalesInvoiceLocked(soId, {userId, at})` | invoices, salesOrders, settings(org) | Called **inside** `deliverSoLocked` after the advance (replaces the "Wave 5" comment). Id `INV-1448-NNNN` via `allocateDocNoLocked('invoices','INV')`; keep `org.nextInvoiceNo` in step (or drop it: decision 54). Lines from `so.lines`: `{productId, qty, priceHalalas, batchIds: picksOf(line).map(p=>p.batchId)}`; `subtotal`/`vat`/`total` with `soNet` and `org.vatRatePct` (VAT-inclusive SOs: `pricesIncludeVat:true`, decision 6.2); `supplyDate = issuedAt = at`; `dueAt = at + org.paymentMethods.termsDays` (30); `zatcaReportedAt = at` (mock); `status:'issued'`; `sentVia:{}`; sets `so.invoiceId`. **Idempotent** (returns the existing one when `so.invoiceId`). Notification `invoice-issued_proposed` to the sales team |
| `backfillMissingSalesInvoicesLocked()` | invoices, salesOrders | dev action `POST /api/dev/backfill-invoices` (or seed build): SO-1448-065 is delivered today with no invoice (decision 6.9) → INV-1448-0319 |
| `recordPurchaseInvoiceLocked({poId, number, issuedAt, dueAt, lines?})` | invoices, purchaseOrders | Called from `confirmReceipt` (`server/receiving.js`) when `po.invoiceId` is null: provider number = `{providerPrefix}-INV-{n}` mock; lines = **good qty received** × PO price (receiving `invoiceNote`); `dueAt = issuedAt + provider.payDays`; sets `po.invoiceId` and the receipt's `invoiceId`. Seed POs PO-118 / PO-116 delivered without invoices → same backfill action |
| `sendInvoiceLocked(id, {channels, message, reminder, userId, at})` | invoices, outbound mock | `sendToPartyLocked({partyId: counterpartyId, channels, template: reminder ? 'invoice-reminder' : 'invoice', params:{id, total, due, link}, ref:{type:'invoice', id}, at, kind:'invoice'})`; merge `sentVia` per channel (keep older `openedAt`); `status` `issued` → `sent` |
| `remindPaymentLocked(id, …)` | | = `sendInvoiceLocked` with `reminder:true`; reminder count on the invoice (`remindersSent`) |
| credit (Wave 4 Q14) | settings(org) | purchase invoice issued → `org.creditAvailableHalalas -= total`; payment settled → `+= amount`. Only when the provider allows credit (all seed POs are net-30) |

**B. Payments — same file**

| Function | Collections | Notes |
|---|---|---|
| `recordPaymentLocked({invoiceId, amountHalalas, at, method, ref, userId})` | payments, invoices, notifications | sales only; `PAY-1448-NNNN` (next **0144**); `direction:'in'`, `status:'settled'`; balance after → invoice `status` `paid` / `partly-paid`; notification kind `payment-received` → link `/invoices/<id>` |
| `payPurchaseInvoiceLocked({invoiceId, amountHalalas, at, method, fromAccount, userId})` | payments, invoices, outbound | purchase only; `direction:'out'`; bank transfer → `status:'pending'` (invoice shows «قيد التحويل»; KPI 3 excludes it), mada → `settled`; provider notified via `sendToPartyLocked` template `payment-sent` (whatsapp + email). Refuses a second pending payment (`paymentPending`) |
| `confirmPaymentOutLocked(paymentId, {at})` | payments, invoices | mock of the provider confirming; dev button / automatic at the next business day (`at + 1 working day` evaluated lazily on read: proposal) → `settled`, invoice paid |
| `invoiceBalance(inv, payments)` (pure, domain) | — | `total − Σ settled payments − Σ pending out` (for purchase display) |

**C. Ratings — new `src/lib/server/ratings-core.js`**

| Function | Collections | Notes |
|---|---|---|
| `rateOrderLocked({poId, scores, note, public, userId, at})` | **ratings** (new), providers, purchaseOrders | PO must be `delivered`/`closed` and ours; one per PO; `overall = round(mean(scores), 1)`; provider `criteria[k] = (criteria[k] × ratingsCount + score) / (ratingsCount + 1)`, `rating` likewise from overall, `ratingsCount += 1` (all rounded to 1 decimal for display, stored unrounded); `po.ratingId` |

`ratings`: `{id:'RAT-NNNN', poId, providerId, byOrgId, scores:{onTime,quality,prices,response}, overall, note, public, at, byUserId}`. Seed (decision 57): ratings for our delivered Al Waha POs PO-109 (5), PO-097 (4), PO-088 (3) as Figma, others random 3–5, so «تقييمك» and KPI 4 are populated; Al Waha's stored `rating`/`ratingsCount` stay as the Nabdi-wide figure (our ratings are already "inside" it).

**D. Invites + outbound**

| Function | Collections | Notes |
|---|---|---|
| `sendToAddressLocked({to:{whatsapp?, sms?, email?}, channels, template, params, ref, at})` (new, `server/outbound.js`) | outbound mock | same return shape as `sendToPartyLocked`; used by invites and report email copies |
| `inviteProviderLocked({name, mobile, email, channels, message, userId, at})` | **invites** (new), providers | duplicate checks; `{id:'INVT-NNNN', name, mobile, email, channels, message, sentVia, at, expiresAt: at + 14 d, status:'sent'\|'joined'\|'expired', byUserId}`; status `expired` derived on read |
| `setPreferredLocked(providerId, preferred)` (proposal) | providers | for the ⋯ menu |

**E. Pure read models (lead) — `src/lib/domain/invoices.js`, `reports.js`, `providers.js`**

| Function | Used by |
|---|---|
| `invoiceDisplayStatus(inv, payments, {today})`, `invoiceBalance`, `daysLate`, `daysToDue` | Invoices lists/detail, Providers buyers tab, Sales orders `invoiceState` (refactor to call it) |
| `invoicesKpis(invoices, payments, {today, branchIds})` | Invoices stats |
| `pnlEvents`, `grossOf`, `pnlKpis`, `expiryRows`, `dealSavings`, `ageingRows`, `ageingKpis`, `ageBuckets`, `expiringSoon`, `topN`, `donutShares`, `reportWindow` | Reports (§3.T) + Providers sales card + seed build |
| `supplierStats(provider, pos, invoices, ratings, {window})`, `buyerStats(provider, sos, invoices, payments, {window, today})`, `directoryStats(providers, products, {orgCity})` | Providers tabs + detail |
| `windowOf(period, today)` | all three modules (one definition of "last 6 months" = last 6 closed Hijri months; "last 90 / 30 days" rolling) |

**F. Exports** — `src/app/api/export/[module]/route.js` (GET, read-only): CSV (UTF-8 BOM, `;`-free, Arabic headers from messages, amounts in riyals with 2 decimals, Hijri + Gregorian date columns) and a print route `src/app/[locale]/(print)/print/[module]/page.jsx` with the formal A4 layout (org header, period, page numbers via CSS `@page`). Report email copy via `sendToAddressLocked`.

**G. Decisions to add to `docs/DATA_MODEL.md`** (proposals; numbering continues after 52)

| # | Decision |
|---|---|
| 53 | Invoice and payment **display status is derived** (`invoiceDisplayStatus`) from payments, `dueAt` and `settings.today`; stored `status` is kept for compatibility but never read for display. |
| 54 | A sales invoice is issued **on delivery** (`deliverSoLocked` → `issueSalesInvoiceLocked`), numbered `INV-1448-NNNN` from the invoices collection (`org.nextInvoiceNo` becomes derived); a purchase invoice is recorded **on receipt** from good quantities. Backfill SO-065, PO-118, PO-116. |
| 55 | `payments` gains `status` (`settled` default \| `pending`), `byUserId`, `note`. A bank transfer out stays `pending` until the provider confirms; pending outs don't count in «عليك للمزوّدين». |
| 56 | `periodStats` sales / cogs / fees / expiryLoss / purchases are **re-derived from the records** by the seed build with the Reports functions (supersedes 6.12's "authoritative" for those fields); `stockValueHalalas` unchanged. |
| 57 | New collections `ratings` and `invites`; providers gain `joinedAt`, `sells:{ar,en}`, `listedCount` (directory), and `ratingsCount` keeps meaning "ratings on Nabdi". Seed ratings for our delivered POs. |
| 58 | Reports windows are whole Hijri months (last N **closed** months); P&L recognises revenue at `deliveredAt`, cost at batch cost, expiry loss at write-off; gross excludes expiry and fees, net = gross − expiry − fees (= Dashboard profit). |

**Error codes (new, `ActionError`):** `invoiceNotFound` 404, `notSalesInvoice` 400, `notPurchaseInvoice` 400, `alreadyPaid` 409, `paymentPending` 409, `amountInvalid` 400, `amountTooHigh` 400, `methodInvalid` 400, `dateInFuture` 400, `dateBeforeInvoice` 400, `channelsInvalid` 400, `notSent` 409, `invoiceExists` 409 (backfill), `poNotFound` 404, `poNotDelivered` 409, `notYourProvider` 400, `alreadyRated` 409, `scoresInvalid` 400, `nameInvalid` / `mobileInvalid` / `emailInvalid` 400, `alreadyOnNabdi` 409, `alreadyInvited` 409, `periodInvalid` 400, `productNotFound` 404, `notAllowed` 403 (existing).

**Notifications** (Wave 6 owns the page; Wave 5 writes rows): `payment-received` → `/invoices/<id>`; `invoice-overdue` → `/invoices/<id>` (derived daily on read, proposal); `provider-invoice-due` → `/invoices/<id>` (purchase); `invite-joined_proposed` → `/providers/<id>`; `payment-confirmed_proposed` → `/invoices/<id>`. All copy in «الإشعارات» namespace (Wave 6).

### 5.2 Legacy links → new routes

| Where | Today | After Wave 5 |
|---|---|---|
| `src/app/[locale]/(app)/invoices/page.jsx`, `reports/page.jsx`, `providers/page.jsx` | `<ModulePlaceholder module="…"/>` | real pages + sub-routes (§2–4) |
| `purchase-orders/po-detail-view.jsx:368` | `/invoices` | `/invoices/<po.invoiceId>` (fallback `/invoices/purchases`) |
| `marketplace/product-view.jsx:98` | `/providers` | `/providers/<providerId>` |
| `dashboard/links.js` `reports` | `/reports` | unchanged; Dashboard "expiry" links → `/reports/expiry`, "stock age" → `/reports/ageing` |
| Sales orders detail invoice cell (`invoiceState`) | text only | link `/invoices/<so.invoiceId>` |
| Receiving `invoiceNote` | text | link to the created purchase invoice |
| `nav-config.js` | hrefs already `/invoices`, `/reports`, `/providers` | unchanged; active state must match sub-routes (`startsWith`) |
| Notification kinds `payment-received`, `invoice-overdue`, `provider-invoice-due` | `/invoices` | `/invoices/<id>` |
| RFQ create | — | accepts `?provider=<id>` (Providers «اطلب أسعار منهم») |

### 5.3 DS gaps (all three)

1. Filter Bar period slot holds presets in a Date Field → Select (+ Date Picker range for custom) — all three.
2. Row ⋯ menus not designed anywhere.
3. Toast with a dismiss-only action («تمام»); report toast with «افتحه».
4. Chart Card: placeholder bars, leftover layer names, no tooltip/axis spec for data (Reports).
5. Dialog widths 512 vs 560 (Export, Rate); Export radio cards unequal heights.
6. Star rating input (code: `supply/rating.jsx`), clickable Warning badge «قيّمه الحين».
7. Missing designs: Record-dialog invoice picker, purchase-invoice detail, buyer/directory provider detail, empties for purchases/payments/buyers, no-results states, 768 mobile filter sheet, printed line in «وين انرسلت».
8. Skeleton Type=Card used for stats (exists in DS; ok).

### 5.4 Copy problems (all three), report only

1. «حاول مرة ثانية» → shipped «جرّب مرة ثانية» (all error states).
2. Product aliases shown as codes → canonical codes (decision 2).
3. Gauze B-2609-0233 expiry 15 Shaban → 16 Rajab (decision 4).
4. Hayat / medicines in the directory → Al Murjan, no medicines (decisions 11, 31).
5. Placeholder numbers (VAT, CR, phones, emails, bank ····4821) → seed placeholders (decision 17).
6. «جهز التقرير» → «جهّز»; «يأكد» → «يأكّد»; «محلول الملحي» → «المحلول الملحي».
7. EN Seller/Buyer drop the branch that AR shows.
8. Stat badges repeating values (every page).
9. Paid toast «انصرفت دفعة» vs alert «تنقفل أول ما يأكد الاستلام» — consistent once the badge says «قيد التحويل» (keep both).
10. Checked fine: no «تم»; «تشغيلة» everywhere; Outline/Default only (Ghost only for icon-only); gold only on the near-expiry offer badge; Hijri Date Fields; Latin digits; Saudi register.

### 5.5 Open questions (each with a proposed decision)

| # | Question | Proposed decision |
|---|---|---|
| Q1 | periodStats can't tie with the records (gaps both ways, WO-010 missing). Re-derive or keep? | **Re-derive** sales/cogs/fees/expiry/purchases from records in the seed build (decision 56). Reports, Dashboard, Providers then tie by construction. |
| Q2 | When is a sales invoice created? | On **delivery**, inside `deliverSoLocked`, idempotent; backfill SO-065 (decision 54). |
| Q3 | When is a purchase invoice created? | On **receipt confirm**, from good qty × PO price; provider number mocked; backfill PO-118 / PO-116. WH-INV-20931 (billed on dispatch) stays. |
| Q4 | Trust stored `invoices.status`? | No — display derived (decision 53); stored status kept in step for other modules. |
| Q5 | Payment out: paid at once or pending? | Bank transfer **pending** until the provider confirms (badge «قيد التحويل»); mada settled at once (decision 55). Mock confirm via a dev action / next business day. |
| Q6 | Platform fees on the Reports P&L? | Not on screen (no column); gross excludes fees; net (Dashboard) and the export include them. |
| Q7 | "Saved with deals" formula (Figma uses the whole batch: 3,366)? | **Boxes actually sold** at the deal × cost − deal loss (seed 1,656). Unsold deal boxes aren't "saved" yet. |
| Q8 | Default list period and counts (Figma 38 / 22 / 46)? | Keep Figma's default «آخر 90 يوم» (Invoices) and «آخر 6 أشهر» (Reports, Providers); counts derived (seed 17 / 15 / 35). |
| Q9 | Who sees Invoices / purchase side? | Module `invoices` for admin + accountant; purchasing role gets read-only Purchase invoices tab (no Pay). Confirm with `roles.json`. |
| Q10 | "Excel" export format? | CSV with UTF-8 BOM (Excel opens it); real `.xlsx` later. PDF = print route. |
| Q11 | «راسلهم» target (no messaging module)? | Menu with WhatsApp / email / call from the provider contact; in-app chat is out of v1. |
| Q12 | Directory "Listed products" source (Figma shows ratingsCount values)? | New `providers.listedCount` in the seed (decision 57); show active listings count when the provider has listings. |
| Q13 | Ratings / invites storage? | New `ratings` and `invites` collections; running-mean update of provider rating (decision 57). |
| Q14 | Rate entry on PO-125 (not delivered in seed)? | Only delivered/closed POs are ratable; demo path = PO-1448-116. |
| Q15 | Reports "+12%" with no previous-period data? | Hide the badge, caption «أول فترة فيها أرقام». |
| Q16 | Slow-moving rule (Figma 14 vs seed 31)? | No sale movement in ≥ 60 days on a product with stock = «راكد»; «بطيء» = sold < 10% of on-hand in 60 days. Thresholds in `settings.thresholds`. |
| Q17 | Margin badge tone cut-offs? | < 0 Destructive, < 10% Warning, 10–13.9% Secondary, ≥ 14% Success (fits all Figma rows). |
| Q18 | Credit limit movement (Wave 4 Q14)? | Purchase invoice decrements `org.creditAvailableHalalas`; settled payment restores it. |

### 5.6 Messages

Three namespaces, full AR + EN in §2.M, §3.M, §4.M (`invoices`, `reports`, `providers`; files exist as `{}`). Keys match between AR and EN. Shared labels (channel rows, crumbs «الرئيسية», «إلغاء», «جرّب مرة ثانية») may move to `common` at the lead's choice; Wave 5 builders don't edit `common.json`. Notification copy belongs to Wave 6 (`notifications.json`).

### 5.7 What couldn't be read

1. **EN 768 frames** were not dumped (EN copy from EN 1440, layout from AR 768), same as Wave 4.
2. **Toast frame backgrounds** couldn't be text-read; the Paid toast background was read from a screenshot (`119:4296`: row «قيد التحويل», «عليك للمزوّدين» 2,185.00). The Recorded toast background values come from WAVE1 §14.
3. **Icons inside round mobile Icon Buttons**: `wallet-money` / `send-2` confirmed; Reports `document-download`, Providers `user-add`, provider detail `document-text` assumed from the desktop primary.
4. **Star fill state** in the Rate dialog and the detail table read from the screenshot.
5. **Reports Ageing / Expiry 768** stats and charts not dumped (P&L 768 layout assumed).
6. Some stat icons (`receipt-minus`, `chart-success`, `timer-pause`, `calendar-remove`, `percentage-square`) read from layer names; verify they exist in the Iconsax set in code.
7. Chart bar values are placeholders in Figma (only labels, footers and legends were read).
8. Cross-page links (Invoices ↔ Sales orders / POs, Providers → RFQ) are not wired in Figma; all such targets here are proposals.
9. The Payments table AR header «الطريقة» was inferred from EN "Method".
