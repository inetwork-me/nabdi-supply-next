# Nabdi Supply · Wave 3 screen map: RFQ, Compare prices, Purchase orders, Receiving & returns

This is a read-only survey of the approved Figma file `JQwXya61gTBSESpw5yfQRy`, done 2026-12-13. It covers four pages: RFQ `3:6`, Compare prices `3:7`, Purchase orders `3:8` and Receiving & returns `3:9`.
- **AR 1440:** every frame was dumped node by node: auto-layout, sizes, tokens, component sets and variants, text and prototype links.
- **AR 768:** dumped for layout and hidden columns.
- **EN 1440:** dumped for copy.

Nothing in Figma or the repo was changed except this file.

Companion docs. Don't repeat them here; reference them:
- `docs/WAVE0_DS_MAP.md`: the per-set DS spec, the shell (§3) and the known DS gaps (§6).
- `docs/WAVE2_SCREEN_MAP.md`: the conventions this map reuses (§1). Its patterns are already built in `src/components/{dashboard,stock,assistant}`.
- `design-sync.json`: Figma set → code file.
- `docs/DATA_MODEL.md`: collections, fields and decisions §3 / §6. This map cites them as "decision N" or "decision 6.N".
- `docs/WAVE1_SEED_MAP.md` §9–12: the data values seen in these frames. They are not repeated here; this map points elements at fields.
- `src/lib/domain/po-status.js`: the PO state machine.
- `src/lib/server/procurement.js`: the shared purchasing writes, all lead-owned: `createPurchaseOrderLocked`, `advancePoLocked` and `allocateDocNoLocked`.

## 1. How to read this map

The rules are the same as WAVE2 §1:
- **Reference = AR 1440.** EN and 768 differences are listed per screen. Frame ids are given for AR / EN × 1440 / 768.
- **Order is logical (start → end).** Figma lists the children of RTL auto-layout rows in visual left→right order. Every list in this doc is already in reading order, so build with logical CSS and let `dir` mirror.
- **Button order:** the primary is rightmost in AR and last (right) in EN, overlay footers included.
- **Widths** are Figma px:
  - 1440: content 1120 (1440 − sidebar 256 − 2×32).
  - 768: content 656 (768 − rail 64 − 2×24).
  - Use grid fractions, except for the fixed widths that are called out: overlays (Dialog 512, Sheet 400) and filter controls.
- **Copy** is quoted word for word: «AR» / "EN".
  - The LRM marks (U+200E) seen in Figma are **not** part of the messages.
  - Format numbers with `formatMoney` / `formatPercent` and isolate them with `<bdi>`.
  - Ids (RFQ-, PO-, GRN-, RET-, B-, SHP-) are always LTR, through `ltr()` from `lib/domain/ids.js` or `<bdi dir="ltr">`.
- **Data cells** name the collection and field, or say "derived".
  - Money: whole riyals in KPIs and lists; 2 decimals in documents, overlays, unit prices and offer cards.
  - Dates: Hijri first (`dateTwin()`), with Gregorian under it where Figma shows a full date.
- **"Not wired"** = a cross-page target Figma can't link, because each module page is its own prototype flow. The targets given for these are **proposals**.
- Message keys ending `_proposed` hold copy for flows that aren't designed. The design chat should confirm them.
- **Page pattern:** `docs/CODING_CONVENTIONS.md`.
  - Tabs are **sub-routes**, as in Stock.
  - Overlays are client state mirrored in a query param, so links and reloads reopen them.
  - Writes go through `src/app/api/actions/<module>/<action>/route.js`, and use `procurement.js` / `stock-actions.js` inside `withStoreLock`.

**Code components used across the four modules** (all exist, per `design-sync.json`):

| Group | Components |
|---|---|
| Shell | `supply/app-shell.jsx`, `nabdi/dashboard-header.jsx`, `nabdi/page-header.jsx`, `supply/page-crumbs.jsx` (detail pages set their own crumb) |
| Data | `nabdi/stat-card.jsx`, `nabdi/data-table.jsx` + `ui/table.jsx`, `nabdi/pager.jsx` + `ui/pagination.jsx`, `ui/badge.jsx`, `supply/rating.jsx`, `supply/list-row.jsx` (history and offer lists) |
| Filters | `nabdi/filter-bar.jsx`, `nabdi/search-input.jsx`, `nabdi/filter-chip.jsx`, `ui/select.jsx` / `nabdi/responsive-select.jsx`, `ui/tabs.jsx` |
| Forms | `ui/field.jsx`, `ui/input.jsx`, `nabdi/currency-input.jsx`, `nabdi/date-field.jsx` + `nabdi/date-picker.jsx`, `ui/textarea.jsx`, `ui/checkbox.jsx`, `nabdi/radio-card.jsx`, `nabdi/quantity-stepper.jsx` (not used in these frames) |
| Overlays and feedback | `ui/dialog.jsx` / `nabdi/responsive-dialog.jsx`, `ui/sheet.jsx`, `ui/alert.jsx`, `ui/sonner.jsx` + `nabdi/notify.js`, `ui/skeleton.jsx`, `ui/empty.jsx` |
| Steps and totals | `nabdi/stepper.jsx` (the RFQ / PO status steppers; Figma relabels the Booking Stepper), `supply/summary-box.jsx`, `supply/action-row.jsx` (768 secondary actions) |

**Wave 2 patterns to reuse:**

| Need | Wave 2 file |
|---|---|
| URL state for tabs, filters and overlays | `assistant/use-url-state.js` |
| Table + filters + pager layout | `stock/stock-table.jsx`, `stock/stock-filters.jsx`, `stock/stock-frame.jsx` |
| Loading / Empty / Error blocks | `stock/stock-states.jsx`, `assistant/states.jsx`, `dashboard/states.jsx` |
| The dev `?state=` preview | `stock/_shared.jsx` `previewState` |
| Dialog and sheet shells with summary boxes | `stock/write-off-dialog.jsx`, `stock/add-batch-sheet.jsx` |
| Row ⋯ menu | `dashboard/row-menu.jsx` |

**Sidebar counts** (DATA_MODEL §4):
- **RFQ:** 3, the incoming RFQs awaiting my offer. Refresh it after Submit offer.
- **Compare, Purchase orders, Receiving:** no count.

---

## 2. RFQ

Figma page `3:6`. Sidebar item **RFQs / طلبات التسعير** (`clipboard-text`, count badge **3** = incoming RFQs awaiting my offer, DATA_MODEL §4) active on every frame. Sections: My RFQs `53:57`, Detail `54:912`, New `58:1394`, Incoming `60:2252`, States `64:23539`. AR 1440 is the reference; 768 and EN differences are listed per screen. Prototype: 43 links per language (DESIGN_LOG).

**Routes (proposal).** The Dashboard Header breadcrumb does **not** add a level per tab (My RFQs and Incoming both show «الرئيسية › طلبات التسعير» / "Home › RFQs"). Tabs are still routes (Wave 2 convention: reload/link keeps the tab), the crumb just stays two levels. Detail and New add a level.

| Screen | Route | Breadcrumb AR / EN (from the frames) |
|---|---|---|
| My RFQs tab (default) | `/[locale]/rfq` | الرئيسية › طلبات التسعير / Home › RFQs |
| Incoming tab | `/[locale]/rfq/incoming` | الرئيسية › طلبات التسعير / Home › RFQs (same; no tab level) |
| RFQ detail (mine) | `/[locale]/rfq/[id]` (e.g. `/rfq/RFQ-1448-058`) | الرئيسية › طلبات التسعير › RFQ-1448-058 / Home › RFQs › RFQ-1448-058 |
| New RFQ (full page) | `/[locale]/rfq/new` (`?draft=<rfqId>` edits a draft; `?from=reorder\|upload`) | الرئيسية › طلبات التسعير › طلب جديد / Home › RFQs › New RFQ |
| Send dialog | overlay on `/rfq/new`, client state (optionally `?send=1` so Back keeps the form) | — |
| Submit offer sheet | overlay on `/rfq/incoming?offer=<rfqId>` | — |
| Close RFQ confirm (not designed) | overlay on `/rfq/[id]`, client state | — |

Why `?offer=` and not a sub-route: Figma draws the sheet over the Incoming list (`61:2831` background = Incoming tab active), so the list must stay rendered; the query lets the Dashboard deep-link to one RFQ's sheet. Crumb items: «الرئيسية» → `/dashboard`, «طلبات التسعير» → `/rfq`. Detail/New set their crumbs with `PageCrumbs` (`supply/page-crumbs.jsx`). The id crumb is LTR (`<bdi>`).

Shared shell: `AppShell` (`supply/app-shell.jsx`) → Supply Sidebar (1440) / Supply Rail (768), Dashboard Header (`nabdi/dashboard-header.jsx`) with header search «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders" (hidden at 768). Content `p-8 gap-6` (32/24) at 1440 (1120 wide), `p-6 gap-6` (24/24) at 768 (656 wide).

Reusable Wave 2 code (currently inside `src/components/stock/**` and `assistant/**`; import or lift to `supply/` with the lead, see 2.X): `stock-table.jsx` (`TableCard`, `ToneBadge`, `RowMenu`, `TableFooter`, `NoResults`, `Cell2`), `stock-filters.jsx` (`FilterSelect`, `useDebouncedSearch`), `stock-states.jsx` (loading/empty/error layout), `stock-frame.jsx` (`StockPageTop` pattern: header + tabs row + export), `assistant/use-url-state.js` (`useUrlState`, `useDebouncedQuery`). Helpers: `formatMoney`, `formatPercent` (`lib/money.js`), `formatHijri`, `formatHijriNumeric`, `toHijri`, `addDays` (`lib/dates.js`), `dateTwin`, `daysBetween`, `pick` (`lib/format.js`), `ltr()` (`lib/domain/ids.js`), `allocateDocNoLocked` (`lib/server/procurement.js`).

### 2.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| My RFQs | `53:59` | `62:4556` | `65:7004` | `65:8796` |
| Incoming | `60:2254` | `62:5220` | `65:17530` | `65:20325` |
| Detail RFQ-1448-058 | `56:1388` | `63:4700` | `65:11890` | `65:13002` |
| New RFQ | `58:1396` | `64:4864` | `65:13890` | `65:15917` |
| Send dialog (over New) | `58:2630` (dialog `58:2785`) | `64:24774` | `65:14885` | `65:16696` |
| Submit offer sheet (over Incoming) | `61:2831` (sheet `61:3065`) | `64:5627` | `65:18799` | `65:21179` |
| Loading | `64:23541` | — | `65:22291` | — |
| Empty | `64:23696` | — | `65:23007` | — |
| Error | `64:23844` | — | `65:23725` | — |

Page top on both tabs and the three states (Page Header Desktop 1120×80; Mobile 656×72 at 768):

| Element | DS → code | Props | Icon | AR | EN | Notes |
|---|---|---|---|---|---|---|
| Title | Page Header (`nabdi/page-header.jsx`) | Desktop / Mobile | — | طلبات التسعير | RFQs | Heading 2 (1440), Heading 3 (768) |
| Subtitle | Page Header description (Body muted) | — | — | اطلب أسعار لمنتجات وكميات من مزوّدين تختارهم أو من السوق كله، وتوصلك العروض هنا. | Ask chosen providers or the whole market for prices on products and quantities. Offers arrive here. | — |
| Secondary (1440 only) | Button (`ui/button.jsx`) | Outline / default, no icon | — | من توصيات المساعد | From assistant tips | Not wired. Propose → `/assistant?type=reorder` (Recommendations filtered to Reorder; accepting a card creates a draft RFQ, 2.X) |
| Primary | Button | Default / default, icon start | `add` | طلب تسعير جديد | New RFQ | Figma → New RFQ `58:1396` (768 → `64:4864`). → `/rfq/new`. Primary rightmost in AR, last in EN (`ActionGroup` / `primaryRightmost`), `gap-2` |
| 768 primary | Icon Button | Default / Round / default | `add` | aria-label «طلب تسعير جديد» | "New RFQ" | Mobile header holds only this; «من توصيات المساعد» disappears at 768 (2.D #6) |
| Tabs | Tabs (`ui/tabs.jsx`) | Segmented, 2 tabs (Show tab 3/4 off), 175×37, logical start of the Tabs row | — | طلباتي · الطلبات الواردة | My RFQs · Incoming RFQs | Figma: each tab → its twin (1440↔1440, 768↔768). No counts on the triggers |
| Export | Button | Outline / sm, icon start, logical **end** of the Tabs row (`justify-between`) | `document-download` (768 frame uses `export`) | صدّر القائمة | Export list | Not wired, no flow designed. Propose: download the current tab as Excel with active filters. Hidden on Empty |

Tabs row: `flex items-center justify-between`, stays at 768.

---

### 2.1 My RFQs tab

**(a) Frames:** AR 1440 `53:59` · AR 768 `62:4556` · EN 1440 `65:7004` · EN 768 `65:8796`.

**(b) Layout 1440** (Content `gap-6`):
1. Page top (2.0).
2. **Stats**: 4 Stat Cards, `grid-cols-4 gap-6`, 262×166, equal height. Logical order: Open RFQs · Offers received · Average saving · Awaiting award. 768: `grid-cols-2 gap-4`, 320×166, rows [Open RFQs, Offers received], [Average saving, Awaiting award]. **At 768 the Filter Bar comes before the Stats** (frame order: header, tabs, filter bar, stats, card).
3. **Filter Bar** (`nabdi/filter-bar.jsx`, Desktop 1120×72): controls row in logical order Search (Input Group Search, fills = 428, ⌘K) · Branch Select 180 · period in the Date Field slot 200 · Status Select 160 · «مسح الفلاتر» Outline default `refresh` 120; results text «24 طلب». No chip row. 768: Filter Bar Mobile 656×86: Search 612 + Icon Button Outline default `filter` (layer "Filters (3)") + edge-fade mask.
4. **Card / My RFQs** (`TableCard`: `rounded-xl border bg-card shadow-sm p-6 gap-4`, 1120×624; 656×384 at 768): table container `rounded-lg border` (1070) with header + 8 rows (60 high), then footer row (`justify-between`): results text at start, Pagination at end.

**(c) Elements**

KPIs (Stat Card → `nabdi/stat-card.jsx`; icon tile `primary-soft` 36, label Body sm muted, value Heading 2, Caption muted, Badge soft):

| KPI | Trend | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| Open RFQs | Neutral | `document-text` | طلبات مفتوحة / Open RFQs | 9 | Secondary «4» | 4 تنتهي هالأسبوع / 4 close this week | count `rfqs` direction `mine`, status `sent` or `offers-in` with `closesAt ≥ today`; badge + caption = those with `closesAt` ≤ today + 7 |
| Offers received | Up | `calendar-tick` | عروض وصلتك / Offers received | 23 | Success «+7» | آخر 30 يوم / Last 30 days | count `rfqOffers` (providerId ≠ `org`) on my RFQs with `receivedAt` in the last 30 days; badge = received in the last 7 days (proposal) |
| Average saving | Up | `wallet-money` | متوسط التوفير / Average saving | «‎8.4%‎» → `formatPercent` | Success «‎+1.2%‎» | عن آخر سعر شريت فيه / vs your last purchase price | mean over RFQs awarded in the last 90 days of (Σ qty × last price − awarded offer total) ÷ Σ qty × last price; last price per DATA_MODEL decision 7 (last PO price for the product). Badge = change vs the previous 90 days (proposal). Same figure as Compare's KPI |
| Awaiting award | Neutral | `tick-circle` | بانتظار الترسية / Awaiting award | 4 | Secondary «4» | عروضها جاهزة للمقارنة / Offers ready to compare | count mine `offers-in` (data gives **7**, decision 6.14). Badge in Figma repeats the value; propose badge = those past `closesAt` (Compare shows "2 past the deadline") |

Filter Bar:

| Element | DS → code | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | Input Group Search (`nabdi/search-input.jsx`) + ⌘K (1440) | دوّر برقم الطلب أو المنتج | Search RFQ number or product | matches `rfqs.id`, `title.{ar,en}`, line product names/codes/aliases; 300 ms debounce (`useDebouncedQuery`), `?q=` |
| Branch | Select (`ui/select.jsx` / `nabdi/responsive-select.jsx`); Figma layer "Clinic" | كل الفروع | All branches | all + `org.branches[].name` → filters `rfqs.branchId`; `?branch=` |
| Period | **Date Field Hijri slot** showing a preset | آخر 90 يوم | Last 90 days | Rule break (DS controls only): use a Select of periods (`options.period`) on `sentAt` (drafts: `editedAt`). `?period=` (2.D #2) |
| Status | Select | كل الحالات | All statuses | all + draft / sent / offers in / awarded / closed; `?status=` |
| Reset | Button Outline default `refresh` | مسح الفلاتر | Clear filters | clears all filter params |
| Results | Body sm muted | {count} طلب («24 طلب») | "24 RFQs" | count after filters |
| 768 filters | Icon Button Outline `filter`, aria-label «الفلاتر» / "Filters" | — | — | opens a Sheet (End) with Branch / Period / Status (not designed; Stock pattern) |

Table (DataTable `nabdi/data-table.jsx` from Table Row; `Cell2` for two-line cells: value Body sm + Caption muted under it):

| Col (1440 width, logical order) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| RFQ (400, fills) | الطلب / RFQ | 2 lines: id Label sm «RFQ-1448-058» (LTR `<bdi>`) + Caption muted «مستهلكات شهر رجب · 6 منتجات · السوق كله» / "Rajab consumables · 6 products · Whole market" | `rfqs.id`; caption = `pick(title)` · plural products (`lines.length`) · scope: `scope:'market'` → «السوق كله» / "Whole market"; `scope:'selected'` → «{n} مزوّدين» / "{n} providers" (Figma also shows «مزوّدين محددين» / "Selected providers" on 050: use that when n is not shown); `source:'assistant'` → «من توصية المساعد» / "From assistant" (replaces scope). Closed 044 row has no scope part (`captionNoScope`) | shown |
| Offers (200) | العروض / Offers | 2 lines by status (table below) | `rfqOffers` count for the rfq (status ≠ declined); best total = min Σ qty × price of full offers | shown |
| Offers close (170) | آخر موعد للعروض / Offers close | 2 lines by status (table below); line 1 = Hijri long date «3 رجب 1448» | `closesAt` → `formatHijri`; relative from `settings.today` | hidden |
| Status (130) | الحالة / Status | Badge Soft | `rfqs.status`, tones below | shown |
| Est. value (120) | القيمة التقديرية / Est. value | Price style «15,600 ر.س» / "SAR 15,600" | Σ lines qty × `targetPriceHalalas` (decision 9 "estimate derived from its lines"), `formatMoney` whole riyals | hidden |
| Actions (48) | — | Icon Button Ghost / Square / sm `more` | `RowMenu`: content not designed. Propose «شوف الطلب» / «قارن العروض» (offers-in) / «عدّل المسودة» (draft) / «أغلق الطلب» | shown |

Status badges and the two status-driven cells (AR / EN, word for word from the frames):

| `status` | Badge | Offers cell (line 1 / line 2) | Offers-close cell (line 1 / line 2) |
|---|---|---|---|
| `offers-in` | Primary Soft «وصلت عروض» / "Offers in" | «5 عروض» / «أفضل إجمالي 14,860 ر.س» · "5 offers" / "Best total SAR 14,860" | date / «باقي يومين» "2 days left" (`plural.daysLeft`); after `closesAt`: «انتهت مهلة العروض» / "Offer window closed" |
| `sent` | Info Soft «مرسل» / "Sent" | «لا عروض للحين» / «بانتظار الردود» · "No offers yet" / "Waiting for replies" | date / days left |
| `draft` | Secondary Soft «مسودة» / "Draft" | «—» / «ما أرسلته للحين» · "—" / "Not sent yet" | «—» / «آخر تعديل أمس» · "—" / "Edited yesterday" (`editedAt` relative) |
| `awarded` | Success Soft «ترسية» / "Awarded" | «4 عروض» / «رسا على مستودع الخليج الطبي» · "4 offers" / "Won: Gulf Medical" (provider of `awardedOfferId`) | award date (`awardedAt`, Figma shows the RFQ date) / PO id «PO-1448-121» (`rfqs.poId`, LTR, link) |
| `closed` with a PO received | Outline Soft «مغلق» / "Closed" | «6 عروض» / «رسا على شركة الواحة للمستلزمات» · "Won: Al Waha" | date / «استلمت الطلب» / "Order received" |
| `closed` without award | Outline Soft «مغلق» | «عرض واحد» / «ما رسا على أحد» · "1 offer" / "Not awarded" | date / «انتهى بدون ترسية» / "Ended without award" |

Footer: Pagination Default (`nabdi/pager.jsx`) «السابق · 1 · 2 · 3 · التالي»; text «عرض 1 إلى 8 من 24 طلب» / "Showing 1 to 8 of 24 RFQs". **Page size 8** (the 768 frame shows 4 rows «عرض 1 إلى 4», cropped; keep 8). 768: Pagination stays Default (not Compact) in this frame.

Default sort (not designed): `offers-in` and `sent` by `closesAt` ascending, then drafts by `editedAt`, then awarded/closed by date descending — matches the Figma order.

**(d) Interactions**
- Row → Detail: Figma wires only row 058 → `56:1388` (768 → `63:4700`). Code: every non-draft row → `/rfq/[id]`; **draft rows → `/rfq/new?draft=<id>`** (proposal: a draft has no offers to show).
- PO id in an awarded row → `/purchase-orders/[poId]` (not wired; cross-page).
- Tabs → `/rfq/incoming`. New RFQ → `/rfq/new`. From assistant tips, Export, ⋯: not wired (proposals above).

---

### 2.2 Incoming tab

**(a) Frames:** AR 1440 `60:2254` · AR 768 `62:5220` · EN 1440 `65:17530` · EN 768 `65:20325`.

**(b) Layout:** identical to My RFQs (2.1 b): same Page top, Stats 4-up, Filter Bar, table card 1120×624, page size 8. 768: KPIs rows [Matching RFQs, Awaiting your offer], [Offers sent, Win rate]; table keeps RFQ · You can supply · Status (+ ⋯).

**(c) Elements**

KPIs (logical order):

| KPI | Trend | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| Matching RFQs | Neutral | `document-text` | طلبات تناسبك / Matching RFQs | 12 | Secondary «+3» | من 31 طلب في السوق / Of 31 open in the market | incoming `open` RFQs where ≥1 line is coverable from free stock (see "You can supply"); caption = all open incoming (data holds 9 incoming open, so numbers are smaller than Figma); badge = new in the last 7 days (proposal) |
| Awaiting your offer | Up | `calendar-tick` | بانتظار عرضك / Awaiting your offer | 3 | Success «3» | كلها تنتهي خلال 3 أيام / All close within 3 days | `myStatus:'awaiting'` (= sidebar count 3); caption days = max(`closesAt` − today) over them (`plural.days`) |
| Offers sent | Up | `wallet-money` | عروض قدّمتها / Offers sent | 18 | Success «+5» | هالشهر / This month | `rfqOffers` providerId `org` with `receivedAt` in the current Hijri month; badge vs last month (proposal). Data has 7 org offers |
| Win rate | Neutral | `tick-circle` | نسبة الفوز / Win rate | «‎34%‎» | Secondary «+4%» | 6 من 18 رسا عليك / 6 of 18 awarded to you | won ÷ (won + lost with an offer); `formatPercent` 0 decimals |

Filter Bar: same controls and copy as 2.1 (Search «دوّر برقم الطلب أو المنتج», Branch, Period, Status, Reset); results «31 طلب» / "31 RFQs". Status options for this tab: بانتظار عرضك / قدّمت عرض / انتهى. ⚠ The Branch Select has no meaning for other providers' RFQs (`branchId` null); propose filtering by the branch whose stock covers the lines, or hide it (2.C).

Table (same column widths as 2.1):

| Col | Header AR / EN | Cell AR / EN | Data / format | 768 |
|---|---|---|---|---|
| RFQ (400) | الطلب / RFQ | id + Caption «مستشفى الريان التخصصي · 3 منتجات» / "Al Rayyan Specialist Hospital · 3 products" | `rfqs.id`; `providers[buyerProviderId].name` (renamed, see 2.C) · plural products | shown |
| You can supply (200) | تقدر توفّر / You can supply | by `myStatus`, table below | derived: a line is coverable when Σ free qty of live batches of the product (any selling branch, FEFO) with expiry ≥ today + `minShelfLifeMonths` ≥ line qty | shown |
| Offers close (170) | آخر موعد للعروض / Offers close | Hijri date + «باقي 3 أيام» / "3 days left"; «باقي يوم» / "1 day left"; closed: «انتهت المهلة» / "Deadline passed" | `closesAt` | hidden |
| Status (130) | الحالة / Status | Badge Soft, below | `myStatus` + `status` | shown |
| Est. value (120) | القيمة التقديرية / Est. value | «8,200 ر.س» / "SAR 8,200" | Σ qty × `targetPriceHalalas` | hidden |
| Actions (48) | — | Ghost sm `more` | menu not designed | shown |

| `myStatus` | Badge | You-can-supply cell (line 1 / line 2) |
|---|---|---|
| `awaiting` | Warning Soft «بانتظار عرضك» / "Awaiting your offer" | «3 من 3 منتجات» / «من مخزونك الحالي» · "3 of 3 products" / "From your current stock"; when short: «3 من 4 منتجات» / «ناقصك مسحات كحولية» · "Missing alcohol swabs" (first uncovered product short name) |
| `submitted` | Success Soft «قدّمت عرض» / "Offer sent" | «عرضك 12,480 ر.س» / «الثاني من 6 عروض» · "Your offer SAR 12,480" / "2nd of 6 offers"; rank 1 → «الأفضل من 3 عروض» / "Best of 3 offers"; 3 → «الثالث من 4 عروض» / "3rd of 4 offers" (`myRank`, `offersCount`; offer total = Σ my offer lines) |
| `lost` (closed) | Secondary Soft «انتهى» / EN "Closed" | «ما قدّمت عرض» / «—» · "No offer sent" / "—" (when `myOfferId` null); if I offered and lost, propose «عرضك {amount}» / «ما رسا عليك» (not designed) |
| `won` (closed) | Secondary Soft «انتهى» / "Closed" | «رسا عليك» / order id · "Awarded to you" / id. Figma shows «PO-1448-118»; data links the buyer's award to our sales order `soId` (SO-1448-063) → show the SO id and link `/sales-orders/[soId]` (2.C) |

**(d) Interactions**
- Rows with `awaiting` → Submit offer sheet (Figma: rows 061, 060, 059 → `61:2831`; 768 rows → `64:5627`). Code: `/rfq/incoming?offer=<id>`.
- `submitted` rows: not wired. Propose the same sheet read-only (`offer.viewTitle_proposed`, fields disabled, footer only «إغلاق») — not designed.
- `won` rows: id → `/sales-orders/[soId]`. Tabs → `/rfq`.

---

### 2.3 RFQ detail (RFQ-1448-058)

**(a) Frames:** AR 1440 `56:1388` (1440×1552) · AR 768 `63:4700` · EN 1440 `65:11890` · EN 768 `65:13002`. Only `direction:'mine'` RFQs have a detail page.

**(b) Layout 1440** (Content `gap-6`):
1. Page Header Desktop: title, subtitle, actions (Close RFQ Outline + Compare offers Default).
2. **Card / Status** (`ui/card.jsx`, `p-6 gap-5`, 1120×188): header row (`gap-3`, items-center) = Titles (fills) + status Badge at the logical end; then the RFQ stepper full width (1070×62).
3. **Card / Items** (`p-6 gap-4`, 1120×524): card header titles; table (6 rows).
4. **Columns** row `grid-cols-2 gap-6`, **equal height** (each 548×560, `h-full`): logical order **Card / Offers** (start) · **Card / Details** (end). Details has a flexible spacer that pins the Note alert to the card bottom (`mt-auto`). The Offers card ends with a full-width Compare offers button.

**768:** Page Header Mobile (round Icon Button Default `arrow-swap-horizontal` = Compare offers, not wired); cards stack full width in this order: Status (stepper 606 wide, connectors 99) → Items (table keeps Product · Quantity · Offers + ⋯) → Offers (560) → Details (328). In the 768 Details card the «آخر موعد للعروض» line and the Note alert are **missing** and «أغلق الطلب» becomes a full-width Outline button (icon `close-circle`) at the bottom of the card (Figma → My RFQs 768). Keep the deadline line and note at 768 in code (they are data, not layout; 2.C).

**(c) Elements**

Page header:

| Element | DS → code | Props | Icon | AR | EN | Data |
|---|---|---|---|---|---|---|
| Title | Page Header | Desktop | — | RFQ-1448-058 · مستهلكات شهر رجب | RFQ-1448-058 · Rajab consumables | `rfqs.id` (LTR, `<bdi>`; RLM at line start in AR per the PO bidi lesson) · `pick(title)` |
| Subtitle | description | — | — | أرسلته ريم العتيبي 29 جمادى الآخرة 1448 · آخر موعد للعروض 3 رجب 1448 | Sent by Reem Al Otaibi on 29 Jumada II 1448 · Offers close 3 Rajab 1448 | sender = `users[rfqs.sentBy]` (**field missing**, 2.X), `formatHijri(sentAt)`, `formatHijri(closesAt)` |
| Secondary | Button | Outline / default, icon start | `close-circle` | أغلق الطلب | Close RFQ | Figma → My RFQs. Code: confirm dialog (proposed) → close flow (2.7). Hidden when status is `awarded`/`closed` |
| Primary | Button | Default / default, icon start | `arrow-swap-horizontal` | قارن العروض | Compare offers | not wired → `/compare/[id]`. Disabled/hidden when there are no offers (proposal) |

Status card:

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | Card title (Title) | حالة الطلب | RFQ status | — |
| Summary | Body sm muted | وصلك 5 عروض من 14 مزوّد شافوا الطلب. باقي يومين على آخر موعد. | 5 offers from 14 providers who saw it. 2 days until the deadline. | offers = count `rfqOffers` (status ≠ declined); viewers = `rfqs.viewedBy`; days = `closesAt − today`. Past the deadline / other statuses: not designed (propose dropping the last sentence) |
| Badge | Badge Soft | وصلت عروض | Offers in | status tone as 2.1 |
| Stepper | **Booking Stepper** (relabelled; no code twin, use `nabdi/stepper.jsx`), Horizontal, 5 steps | مسودة · مرسل · وصلت عروض · ترسية · مغلق | Draft · Sent · Offers in · Awarded · Closed | done steps = filled `primary` marker with `nabdi-check`, connector `primary`; current = `primary-soft` marker with border `primary`, number, Label sm; next = `card` marker with `border`, muted number. Index: draft 0, sent 1, offers-in 2, awarded 3, closed 4 |

Items table (logical; widths as 2.1 columns):

| Col | Header AR / EN | Cell AR / EN | Data / format | 768 |
|---|---|---|---|---|
| Product (400) | المنتج / Product | name Label sm «قفازات نيتريل مقاس M (100 قطعة)» + Caption code «NG-M-100» | `products.name`, `products.code` (canonical `NS-GLV-M100`, decision 2) LTR | shown |
| Quantity (200) | الكمية / Quantity | «200 علبة» / «آخر سعر 24.00 ر.س» · "200 boxes" / "Last price SAR 24.00" | `lines.qty` + `products.unit`; last price = product's last PO price (decision 7), `formatMoney` 2 decimals | shown |
| Shelf life (170) | الصلاحية / Shelf life | «بعد 6 أشهر» / «أقل صلاحية» · "6+ months" / "Min shelf life"; «بعد 12 شهر»; none: «—» / «بدون شرط» · "—" / "No condition" | `lines.minShelfLifeMonths` | hidden |
| Offers (130) | العروض / Offers | Badge Primary Soft «5 عروض» / "5 offers" («عرضين» / "2 offers") | count offers that price this product | shown |
| Best price (120) | أفضل سعر / Best price | Price style **`text-success`** «22.40 ر.س» / "SAR 22.40" | min `rfqOffers.lines.priceHalalas` for the product, 2 decimals | hidden |
| Actions (48) | — | Ghost sm `more` | not designed | shown |

Offers card (`p-6 gap-3`; list of `ListRow`s from `supply/list-row.jsx` with `ListRows` separators; each row `py-3 gap-3`):

| Part | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title / subtitle | Card header | العروض اللي وصلت / «5 عروض · مرتبة بالإجمالي» | Offers received / "5 offers · sorted by total" | count |
| Row icon | ListRow icon tile 40, `primary-soft`, `rounded-[10px]` | `shop` | — | — |
| Row title | Label | مستودع الخليج الطبي | Gulf Medical Depot | `providers[offer.providerId].name` |
| Row meta | Body sm muted, `Rating` (`supply/rating.jsx`, ★ in `text-warning`) | «★ 4.8 · 6 من 6 منتجات · يوصل خلال يومين»; others «★ 4.6 · 6 من 6 منتجات · 3 أيام» | "★ 4.8 · 6 of 6 products · Delivers in 2 days"; "★ 4.6 · 6 of 6 products · 3 days" | `providers.rating` (Providers values win, decision 15: Gulf 4.6, Al Waha 4.7); covered = offer lines ÷ rfq lines; `deliveryDays`. Use one pattern for all rows (2.C) |
| Row trailing | Label | «14,860 ر.س» | "SAR 14,860" | Σ qty × price before VAT, whole riyals. The lowest **full** offer total is `text-primary`, others `text-foreground` |
| Button | Button Default / default, full width, icon start `arrow-swap-horizontal` | قارن العروض | Compare offers | → `/compare/[id]` (not wired) |

Order: Figma lists Gulf, Al Waha, Al Shifa (5/6), Al Dawaa (4/6), Al Nukhba, which is not "sorted by total". Propose full offers by total ascending, then partial ones by coverage then total.

Details card (`p-6 gap-3`; label/value lines `flex justify-between`, label Body sm muted at start, value Label at end):

| Label AR / EN | Value AR / EN | Data |
|---|---|---|
| مين يشوفه / Visible to | السوق كله / Whole market | `scope` (`selected` → «{n} مزوّدين» / "{n} providers") |
| التوصيل لـ / Deliver to | فرع النخيل / Al Nakheel branch | `org.branches[branchId].name` |
| يوصل قبل / Deliver by | 10 رجب 1448 | `deliverBy` Hijri long |
| آخر موعد للعروض / Offers close | 3 رجب 1448 | `closesAt` |
| الدفع / Payment | آجل 30 يوم / Net 30 days | `paymentTerms` (`options.paymentTerms`) |
| الأسعار / Prices | قبل الضريبة / Before VAT | `pricesBeforeVat` |
| Note: Alert Default (`ui/alert.jsx`, `info-circle`, Show description) | «ملاحظة للمزوّدين» / «نبي التوصيل على دفعتين لو الكمية كبيرة.» | "Note to providers" / "We prefer two deliveries if the quantity is large." | `rfqs.note` (seed AR text differs, 2.C); hide when null |

**(d) Interactions:** Compare offers (header + card) → `/compare/[id]` (not wired). Close RFQ → 2.7. Crumb «طلبات التسعير» → `/rfq`. Language switch keeps the id.

---

### 2.4 New RFQ page

**(a) Frames:** AR 1440 `58:1396` · AR 768 `64:4864` · EN 1440 `65:13890` · EN 768 `65:15917`. Sample = the assistant's Rajab reorder prefill.

**(b) Layout 1440:** Page Header (title + subtitle, **no actions**). Then a **Columns** row `gap-6`, `items-start`: logical start **Main column** (736, fills, `flex-col gap-6`) · end **Side column** (360 fixed).
- Main column: Alert Info (from assistant, conditional) → Card / Line items (`p-6 gap-4`) → Card / Recipients (`p-6 gap-4`) → Actions row (`gap-3`, buttons hug: «أرسل الطلب» primary rightmost in AR / last in EN, then «احفظ مسودة»).
- Side column: Card / Delivery (`p-6 gap-4`, 360×532), not sticky in Figma (propose `lg:sticky lg:top-6`).
- Line-item grid (header row + one row per item, `gap-3`, items-center), logical: Product (fills, 226) · Quantity 96 · Target price 140 · Min shelf life 140 · Remove 32. Items footer `justify-between`: estimate text at start, «أضف منتج» at end.
- Recipients: 2 Radio Cards `grid-cols-2 gap-4`, equal height 113.

**768:** one column, order: Alert → Line items (grid gap 8: Product 214 · Qty 80 · Target 120 · Shelf 124 · Remove 36) → Recipients (Radio Cards 2-up, 295) → Delivery card full width with two `grid-cols-2 gap-4` pairs [Deliver to, Payment terms] and [Deliver by, Offers close], then Note full width → Actions. Page header Mobile has no button.

**(c) Elements**

| Element | DS → code | Props | Icon | AR | EN | Data |
|---|---|---|---|---|---|---|
| Title / subtitle | Page Header | Desktop / Mobile | — | طلب تسعير جديد / حدّد المنتجات والكميات، واختر مين يقدّم لك عروض | New RFQ / Pick products and quantities, then choose who can send offers | — |
| Assistant alert | Alert (`ui/alert.jsx`) | Info, Show description | `info-circle` | جاي من توصية المساعد / عبّينا لك 4 منتجات من توصية إعادة الطلب لشهر رجب. راجع الكميات والأسعار قبل الإرسال. | From an assistant recommendation / We filled in 4 products from the Rajab reorder recommendation. Check quantities and prices before sending. | shown only when the draft has `source:'assistant'`; count = lines; month = Hijri month name of `createdAt` |
| Line items title | Card header | — | — | المنتجات / أضف كل منتج تبي له سعر، مع الكمية وأقل صلاحية تقبلها | Products / Add each product you need a price for, with quantity and the minimum shelf life you accept | — |
| Column labels | Label (`ui/label.jsx`) | Required Yes on Product and Quantity (red `*`) | — | المنتج* · الكمية* · السعر المستهدف · أقل صلاحية | Product* · Quantity* · Target price · Min shelf life | — |
| Product | Select (`nabdi/responsive-select.jsx`), fills | Filled | `arrow-down-2` | «قفازات نيتريل مقاس M (100 قطعة)» | "Nitrile gloves size M (100 pcs)" | `lines[].productId`; options = `products` (name); propose searchable (Command) when the list is long, 2.D |
| Quantity | Input (`ui/input.jsx`), 96 | Filled, `inputMode="numeric"` | — | «200» | "200" | `lines[].qty` (integer > 0); unit not shown in the cell (propose suffix via Input Group text, 2.D) |
| Target price | Input Group Currency (`nabdi/currency-input.jsx`), 140 | Currency, «ر.س» / "SAR" addon | — | «22.50» | "22.50" | `lines[].targetPriceHalalas`, optional. Prefill = assistant price / last PO price |
| Min shelf life | Select, 140 | Filled | `arrow-down-2` | «بعد 6 أشهر» | "6+ months" | `lines[].minShelfLifeMonths`; options `options.minShelfLife` (proposed list: none/3/6/9/12/18/24) |
| Remove | Icon Button | **Outline** / Square / default 36 | `trash` | aria-label «احذف المنتج» | "Remove product" | removes the line; disabled when only one line |
| Estimate | Label | — | — | الإجمالي التقديري 13,433 ر.س قبل الضريبة | Estimated total SAR 13,433 before VAT | live Σ qty × target price (lines without a target price: last PO price, else excluded); whole riyals |
| Add product | Button | Outline / default, icon start | `add` | أضف منتج | Add product | appends an empty line, focuses its Product select |
| Recipients title | Card header | — | — | مين يقدّم عروض | Who can send offers | — |
| Whole market | Radio Card (`nabdi/radio-card.jsx`) | Selected Yes; icon box 40 `primary` bg (selected), `global` | `global` | السوق كله / كل المزوّدين في نبضي يشوفون الطلب ويقدّمون | Whole market / Every Nabdi provider can see it and send an offer | `scope:'market'` (default) |
| Chosen providers | Radio Card | Selected No; icon box `secondary` | `shop` | مزوّدين محددين / تختار أنت مين يوصله الطلب فقط | Chosen providers / Only the providers you pick get it | `scope:'selected'`, `invitedProviderIds[]`. **The provider picker is not designed** (2.D #3) |
| Delivery title | Card header | — | — | التوصيل والمواعيد | Delivery and dates | — |
| Deliver to* | Field + Select (`ui/field.jsx`) | Required | `arrow-down-2` | يوصل لـ / «فرع النخيل» | Deliver to / "Al Nakheel branch" | `branchId`, default `settings.currentBranchId` |
| Deliver by* | Field + Date Field Hijri (`nabdi/date-field.jsx` + Date Picker) | Required | `calendar-1` | يوصل قبل / «10/07/1448» | Deliver by / "10/07/1448" | `deliverBy` (store ISO), `formatHijriNumeric` |
| Offers close* | Field + Date Field Hijri, with description | Required | `calendar-1` | آخر موعد للعروض / «03/07/1448» / helper «بعده ما يقدر أحد يقدّم عرض» | Offers close / "03/07/1448" / "No offers accepted after this date" | `closesAt`; must be ≥ today and < `deliverBy` |
| Payment terms | Field + Select | Required No | `arrow-down-2` | طريقة الدفع / «آجل 30 يوم» | Payment terms / "Net 30 days" | `paymentTerms` (`net-30` default; options proposed) |
| Note | Field + Textarea (`ui/textarea.jsx`), height hugs (DESIGN_LOG Textarea fix) | Required No | — | ملاحظة للمزوّدين / «نبي التوصيل على دفعتين لو الكمية كبيرة.» | Note to providers / "We prefer two deliveries if the quantity is large." | `note` |
| Save draft | Button | Outline / default | — | احفظ مسودة | Save draft | Figma → My RFQs; flow 2.6 |
| Send | Button | Default / default, icon start | `send-2` | أرسل الطلب | Send RFQ | Figma → Send dialog; flow 2.6 |

No prices-before/after-VAT control is drawn, yet the detail shows «الأسعار: قبل الضريبة» → default `pricesBeforeVat: true` (2.D).

---

### 2.5 Send dialog

**(a) Frames:** AR 1440 `58:2630` (dialog `58:2785` 512×484, centred at 464,270) · AR 768 `64:24774` (same dialog at 128,270) · EN 1440 `65:14885` · EN 768 `65:16696`. Background = New RFQ; scrim `foreground` 40% → `bg-overlay`.

**(b) Layout:** Dialog (`ui/dialog.jsx`, default 512, `p-6 gap-5`). Header (`gap-4`): Title + description, close Icon Button Ghost sm `nabdi-x` (Figma → New RFQ). Body (`gap-4`): 5 label/value lines (`justify-between`, label Body sm muted, value Label) + Warning Alert. Footer (`gap-2`, buttons hug, end-aligned): «ارجع للتعديل» Outline · «أرسل الطلب» Default (primary rightmost in AR, last in EN). The 768 dialog stays a centred Dialog (bottom sheet only below 768).

**(c) Elements**

| Element | AR | EN | Data |
|---|---|---|---|
| Title | ترسل طلب التسعير؟ | Send this RFQ? | — |
| Description | راجع الملخص. بعد الإرسال يوصل الطلب للمزوّدين على طول. | Check the summary. Providers get the RFQ right after you send it. | — |
| Products | المنتجات · «4 منتجات · 690 وحدة» | Products · "4 products · 690 units" | lines count, Σ qty (units word is generic «وحدة» / "units") |
| Who | مين يقدّم عروض · «السوق كله · 214 مزوّد» | Who can send offers · "Whole market · 214 providers" | market: count of active Nabdi providers (**not in data**: seed has 47 providers; propose `marketStats`/`org` constant or count `providers`, 2.C); selected: «مزوّدين محددين · {n} مزوّدين» (proposed) |
| Deliver to | يوصل لـ · «فرع النخيل · قبل 10 رجب 1448» | Deliver to · "Al Nakheel branch · by 10 Rajab 1448" | branch name + `formatHijri(deliverBy)` |
| Offers close | آخر موعد للعروض · «3 رجب 1448» | Offers close · "3 Rajab 1448" | `closesAt` |
| Estimated total | الإجمالي التقديري · «13,433 ر.س» | Estimated total · "SAR 13,433" | as the page estimate |
| Alert | Warning, `danger`: «بعد الإرسال ما تقدر تعدّل المنتجات» / «تقدر تمدّد آخر موعد أو تلغي الطلب، بس ما تقدر تغيّر المنتجات أو الكميات.» | "Products are locked after sending" / "You can extend the deadline or cancel, but not change products or quantities." | static. ⚠ "Extend the deadline" has no designed UI (2.D) |
| Back | Outline «ارجع للتعديل» | "Back to edit" | Figma → New RFQ (closes dialog, form kept) |
| Send | Default «أرسل الطلب» | "Send RFQ" | Figma → My RFQs; flow 2.6 |

---

### 2.6 Flows: new RFQ, draft, send (writes)

Server: `src/lib/server/rfq.js` (reads) + actions `src/app/api/actions/rfq/{save-draft,send,close,submit-offer}/route.js`; all writes inside `withStoreLock`, ids via `allocateDocNoLocked('rfqs','RFQ')` / `('rfqOffers','OFR')`.

**A. Open New RFQ**
1. Entry points: page header «طلب تسعير جديد» → `/rfq/new`; Empty action; Dashboard `/rfq?new=1` (redirect, 2.X); draft row → `/rfq/new?draft=<id>`; assistant accept (reorder) → `/rfq/new?draft=<newRfqId>` (proposal: today the action returns `href:'/rfq'`).
2. With `?draft=`: load the rfq (must be `mine` + `draft`), prefill lines (`productId`, `qty`, `targetPriceHalalas`, `minShelfLifeMonths`), branch, dates, terms, scope, note. If `source:'assistant'` show the Info alert.
3. Without a draft: one empty line, branch = current branch, Whole market selected, payment terms `net-30`, dates empty (propose defaults: deliverBy = today + lead time + 7, closesAt = today + 2).

**B. Save draft** («احفظ مسودة») → POST `rfq/save-draft`:
1. Validate lightly (≥1 line with a product; integers). No date rules.
2. Create or update `rfqs` row: `{ id (new RFQ-1448-NNN or the draft id), direction:'mine', title{ar,en} (propose: first product short name + «+{n}», or the assistant title), lines[], status:'draft', branchId, paymentTerms, pricesBeforeVat:true, scope, invitedProviderIds, note, editedAt: now, createdBy: userId, source (kept), recommendationId (kept), sentAt:null, closesAt, deliverBy, viewedBy:0 }`.
3. Toast (proposed) «انحفظت المسودة {id}» / "Draft {id} saved" → `/rfq` (Figma → My RFQs). The row shows «مسودة» / «آخر تعديل …».

**C. Send** («أرسل الطلب» on the page → Send dialog):
1. Client validation (errors under Fields, `errors_proposed`): ≥1 line; each product chosen, no duplicates; qty integer > 0; prices integer halalas; Deliver by > today; Offers close ≥ today and < Deliver by; selected scope needs ≥1 provider.
2. Open the Send dialog with the summary (2.5). «ارجع للتعديل» closes it.
3. «أرسل الطلب» → POST `rfq/send` with the form (and `draftId` if any). Server re-validates, then writes the `rfqs` row: `status:'sent'`, `sentAt: now (+03:00)`, `sentBy: userId` (new field), `closesAt`, `deliverBy`, `branchId`, `paymentTerms`, `scope`, `invitedProviderIds` (`[]` for market), `lines`, `note`, `viewedBy: 0`. A draft keeps its id; a new one gets the next `RFQ-1448-NNN`.
4. If the draft came from a recommendation, leave `recommendations` untouched (already `accepted`); keep `recommendationId` on the rfq for the History tab's "RFQ number" impact.
5. Success: toast (proposed) «انرسل طلب التسعير {id}» / "RFQ {id} sent", `router.replace('/rfq')` (Figma → My RFQs). The row shows «مرسل» / «لا عروض للحين».
6. (Mock) offers arriving later turn status into `offers-in` (seed only; no provider-side app here). Propose a notification `kind:'rfq-offer'` when it happens.

**D. Close RFQ** (detail «أغلق الطلب»; the confirm dialog is not designed: copy `closeDialog_proposed`, footer Outline «إلغاء» + Default «أغلق الطلب», since nothing is deleted):
1. Allowed when status is `sent` or `offers-in` (not `awarded`).
2. POST `rfq/close` → `status:'closed'`, `closedAt: now`, `closedBy`. Received offers stay (`received`); propose setting them to `declined` only on award, not on close.
3. Toast (proposed) «انقفل طلب التسعير {id}» → `/rfq` (Figma → My RFQs).

**E. Award** belongs to Compare (`/compare/[id]`): it sets `rfqs.status:'awarded'`, `awardedOfferId`, `awardedAt`, `poId` and the RFQ stepper moves to «ترسية». Receiving the PO later moves the RFQ to `closed` (Figma 047 «استلمت الطلب»). See 2.X.

---

### 2.7 Submit offer sheet (incoming RFQ)

**(a) Frames:** AR 1440 `61:2831` (sheet `61:3065`, 400×1240, at the left = End side in RTL) · AR 768 `64:5627` (sheet kept, 400×1300) · EN 1440 `65:18799` · EN 768 `65:21179`. Background = Incoming tab; scrim `foreground` 40%.

**(b) Layout:** Sheet (`ui/sheet.jsx`, side End, 400, full height, `p-6 gap-6`, inner-edge border). Header (`gap-4`): Title + description + close Ghost sm `nabdi-x` (Figma → Incoming). Body (`gap-4`, scrolls, fills): one **offer-line block** per RFQ line (`rounded-[10px] border p-3 gap-3`): Titles (Label + Caption muted) → row `grid-cols-2 gap-3` [Quantity, Unit price] (logical; Figma visual order is price left of qty in RTL) → Batch Field full width. Then Terms row `grid-cols-2 gap-3` [Delivery within, Offer valid until], then the Summary box. Footer: two buttons `flex-1` (`gap-2`): «إلغاء» Outline · «أرسل العرض» Default (primary rightmost AR / last EN).

**(c) Elements**

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | Sheet title (Title) | قدّم عرضك · RFQ-1448-061 | Send your offer · RFQ-1448-061 | rfq id LTR |
| Description | Body sm muted | مستشفى الريان التخصصي · آخر موعد 4 رجب 1448 | Al Rayyan Specialist Hospital · Offers close 4 Rajab 1448 | buyer name, `formatHijri(closesAt)` |
| Line title | Label | قفازات نيتريل مقاس M (100 قطعة) | Nitrile gloves size M (100 pcs) | `products.name` |
| Line caption | Caption muted | مطلوب 200 علبة · أقل صلاحية 6 أشهر («12 شهر») | 200 boxes needed · min 6 months | line qty + unit; `minShelfLifeMonths` (none → proposed caption) |
| Quantity* | Field + Input | الكمية / «200» | Quantity / "200" | default = line qty; integer 1…line qty, ≤ batch free qty |
| Unit price* | Field + Input Group Currency | سعر العلبة / «22.00» ر.س | Unit price / "22.00" SAR | AR label uses the product unit «سعر {unit}» (علبة, عبوة); default = batch `priceHalalas` (propose), integer halalas |
| Batch* | Field + Select | التشغيلة / «B-2611-0412 · تنتهي 11/1449» | Batch / "B-2611-0412 · expires 11/1449" | options = live batches of the product with free qty > 0 and expiry ≥ today + min shelf life, **FEFO order (earliest eligible first, preselected)** via `lib/domain/fefo.js`; label = id (LTR) + Hijri `MM/YYYY` of expiry |
| Delivery within* | Field + Select | التوصيل خلال / «يومين» | Delivery within / "2 days" | `deliveryDays`; options `options.deliveryWithin` |
| Offer valid until* | Field + Date Field Hijri | العرض صالح لين / «06/07/1448» | Offer valid until / "06/07/1448" | `validUntil` ≥ today (propose ≥ `closesAt`) |
| Summary | `supply/summary-box.jsx` (`bg-muted`, `p-3 gap-2`) | «المجموع قبل الضريبة» 8,705.00 ر.س · «ضريبة القيمة المضافة ‎15%‎» 1,305.75 ر.س · **«الإجمالي»** (Label) **10,010.75 ر.س** (Title) | "Subtotal before VAT" SAR 8,705.00 · "VAT 15%" SAR 1,305.75 · "Total" SAR 10,010.75 | live: Σ qty × price; `vat()`, `withVat()` from `lib/money.js`; 2 decimals |
| Cancel | Button Outline, `flex-1` | إلغاء | Cancel | Figma → Incoming |
| Send offer | Button Default, `flex-1` | أرسل العرض | Send offer | Figma → Incoming; flow below |

RFQ lines the user can't cover (RFQ-060 "missing alcohol swabs"): not designed. Propose the block with the fields disabled and a Caption «ما عندك مخزون يكفي من هالمنتج» (`offer.cantSupply_proposed`), excluded from the offer (2.D #4).

**(d) Flow: submit offer** (POST `rfq/submit-offer`):
1. Validate: rfq is `incoming`, `status:'open'`, `myStatus:'awaiting'`, today ≤ `closesAt`; each offered line: batch belongs to the product, is live, `qty ≤` free qty and `≤` requested qty, expiry ≥ today + `minShelfLifeMonths` months; price integer > 0; `deliveryDays` in options; `validUntil` ≥ today.
2. Write `rfqOffers`: `{ id: next OFR-1448-NNNN, rfqId, providerId:'org', lines:[{productId, qty, priceHalalas, batchNo: batchId, expiry}], deliveryDays, deliveryAt:null, paymentTerms: rfq.paymentTerms, expiry: min line expiry, validUntil, note:null, status:'submitted', receivedAt: now }`.
3. Update the rfq: `myStatus:'submitted'`, `myOfferId`, `offersCount: +1`, `myRank` (derived from other offers' totals if known; else leave null and show «عرضك {amount}» only).
4. **No stock reservation** at offer time (reservation happens when the buyer awards and a Sales order is created, Sales module). Propose a soft warning later if the batch's free qty drops below the offered qty.
5. Toast (proposed) «انرسل عرضك على {id}» / "Your offer on {id} was sent"; close the sheet (drop `?offer=`), `router.refresh()`. The row turns «قدّمت عرض» and the sidebar RFQ count drops by 1 (`lib/domain/counts.js`).

---

### 2.8 States (1440 only; at 768 stack the same blocks: `grid-cols-2` KPIs, full-width card)

| State | Frames AR / EN | Layout | Copy AR / EN | Action |
|---|---|---|---|---|
| Loading | `64:23541` / `65:22291` | Page top (both header buttons + tabs + Export) → 4 Skeleton Card 262×150 `gap-6` → Skeleton 1120×48 (filter bar) → Skeleton 1120×640 (table). `ui/skeleton.jsx`; the Suspense fallback | — | — |
| Empty (no RFQs at all, My RFQs) | `64:23696` / `65:23007` | Page top **without Export** → card `p-6` 1120×416, centred `Empty` (`ui/empty.jsx`, icon `document-text` in a 48 `primary-soft` circle) 560 wide | «ما عندك طلبات تسعير للحين» / «اطلب أسعار لمنتجات تحتاجها من السوق كله أو من مزوّدين تختارهم، وتوصلك العروض خلال أيام.» · "No RFQs yet" / "Ask the whole market or chosen providers for prices on what you need, and offers arrive within days." | Button Default «طلب تسعير جديد» / "New RFQ" → `/rfq/new` |
| Error | `64:23844` / `65:23725` | Page top → Error row (`flex gap-4 items-center`): Alert Destructive (`info-circle`, fills) + Outline default `refresh` «حاول مرة ثانية» at the logical end → 4 Skeleton stats → Skeleton 1120×640 | «ما قدرنا نحمّل طلباتك» / «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» · "We couldn’t load your RFQs" / "Something went wrong with the connection. Try again, and contact support if it keeps happening." | "Try again" → `router.refresh()` (Figma → My RFQs) |

Not designed (keys `_proposed`): filtered-empty (`NoResults` from `stock-table.jsx`, `search-normal-1`, «ما لقينا طلبات تطابق بحثك» + «مسح الفلاتر»); Incoming empty «ما فيه طلبات واردة تناسبك للحين» and Incoming error «ما قدرنا نحمّل الطلبات الواردة»; detail not found (`notFound()` → Empty «ما لقينا طلب التسعير هذا» + «ارجع لطلبات التسعير»); detail/New loading → Skeleton cards in the same grid; detail with 0 offers → Offers card Empty line `detail.noOffers_proposed`, Compare disabled.

---

### 2.D DS gaps (RFQ)

| # | Item | Kind | What builders do |
|---|---|---|---|
| 1 | Booking Stepper relabelled as the 5-step RFQ status (WAVE0 §6.11) | Known | `nabdi/stepper.jsx` horizontal with step labels from messages; no booking semantics |
| 2 | Period preset «آخر 90 يوم» in the Filter Bar's Date Field slot | Rule break | Select of periods (`options.period`), as Stock/Assistant |
| 3 | **Provider picker for "Chosen providers"** is not designed (Radio Card only) | Not designed | Propose a Sheet with search + Checkbox rows of `providers` (relation supplier/directory); ask the design chat |
| 4 | **Submit offer for lines I can't cover** (RFQ-060) and partial quantity | Not designed | disabled block + caption (`offer.cantSupply_proposed`) |
| 5 | Line-item row (Select + Input + Currency + Select + Remove) has no DS "repeater" set; Figma uses a bare frame with a Label header row | Compose | CSS grid with the column widths above; header labels = `ui/label.jsx`; on <768 stack fields |
| 6 | 768 Mobile Page Header drops «من توصيات المساعد» (My RFQs) and «أغلق الطلب» moves into the Details card | Known (Wave 2 #7) | `supply/action-row.jsx` or keep Figma's in-card button |
| 7 | Close RFQ confirm, Extend deadline (promised by the Send alert), Export, row ⋯ menus, mobile filters sheet, toasts after send/draft/offer/close | Not designed | DS Dialog / Sheet / Dropdown Menu / Toast with `_proposed` copy |
| 8 | Product Select over 48+ products, no search | Gap | `nabdi/responsive-select.jsx` with Command search (WAVE0 §1.4) |
| 9 | Quantity Input shows no unit (boxes vs bags) | Gap | Input Group with a unit suffix, or Caption under the row |
| 10 | Detail table: Table Row fixed columns (400/200/170/130/120/48) and hidden columns at 768 | Known | DataTable column API `hideBelow` |
| 11 | Offers list rows = `supply/list-row.jsx` (no DS Item set) | Known (Wave 2 §5.1 #1) | `ListRow` + `ListRows` |
| 12 | No prices-before/after-VAT control on New RFQ, though detail shows it | Not designed | default `pricesBeforeVat:true`; ask design chat |
| 13 | Sheet / Dialog detached, scrim `foreground/40` | Known | `ui/sheet.jsx`, `ui/dialog.jsx`, `bg-overlay` |
| 14 | Read-only view of a submitted offer (Incoming «قدّمت عرض» rows) | Not designed | sheet in view mode (`offer.viewTitle_proposed`) |

### 2.C Copy-rule and consistency problems (RFQ), report only

**Copy rules**
- No formal «تم …», no ghost text buttons (only Ghost icon buttons for ⋯ / close), no gold. Button order: primary rightmost in AR (header, New RFQ actions, dialog/sheet footers) and last in EN: correct.
- AR plural error: «2 عروض» (My RFQs 057) → «عرضين» (the detail already uses «عرضين»). Also «2 من 2 منتجات» (Incoming 059) → grammatical «2 من 2» / keep Figma; and «كمامات … منتج واحد» fine.
- AR crumb «طلب جديد» vs title «طلب تسعير جديد» (EN both "New RFQ"): keep as drawn.
- Offers-list meta: first row «يوصل خلال يومين» / "Delivers in 2 days", the others just «3 أيام» / "3 days" — use one pattern.
- "sorted by total" while the list isn't sorted by total (Gulf 14,860, Al Waha 15,120, Al Shifa 12,380, Al Dawaa 9,940, Al Nukhba 15,480).
- Incoming closed badge: AR «انتهى» vs EN "Closed" (My RFQs "Closed" = «مغلق»). EN should be "Ended".
- EN "Won: Gulf Medical" drops "Depot" (shortened to fit, DESIGN_LOG); render the full provider short name if a short name exists.
- 768 Export icon is `export`, 1440 `document-download`.
- LRM marks in Figma copy («‎8.4%‎», «‎+1.2%‎», «‎34%‎», «‎15%‎», «محلول ملحي ‎0.9%‎ 500 مل») and leaked into EN («‎8.4%‎», «‎34%‎»). Use `formatPercent` + `<bdi>`, never literal marks. EN "+4%" lacks the marks: fine.
- Note text: Figma «نبي التوصيل على دفعتين لو الكمية كبيرة.» (Saudi) vs seed `rfqs.note.ar` «نفضّل التوصيل على دفعتين إذا كانت الكمية كبيرة.» (more formal): Figma wins → fix the seed.
- Detail 768 drops the «آخر موعد للعروض» line and the note alert (layout omission).
- Incoming Branch filter is meaningless for other providers' RFQs.

**Figma vs DATA_MODEL (data wins)**
- My RFQs rows: decision 6.14 moved the Figma rows 052/057/050/047/044 to 051/062/063/046/043; ids 052/057/050/048/047/044 now hold Compare's versions (e.g. 052 = "Clinic supplies", 5 products, PO-1448-121). "Awaiting award" derives to 7 (Figma 4). RFQ-058 and RFQ-048 stay `offers-in` although PO-126/PO-124 exist (decision 6.13).
- Buyer names renamed (decision 17/31): Al Rayyan → Al Wurud (`prv-al-wurud`), Al Faisaliah → Al Khuzama, Dar Al Shifa → Dar Al Afiya, Al Salama → Al Sanabel, First Care → Al Masar. Offer provider «صيدلية الدواء الأول / Al Dawaa Al Awal Pharmacy» → «صيدلية الياسمين الأولى / Al Yasmeen Al Oula Pharmacy» (`prv-al-yasmeen`).
- Ratings: Providers values win (decision 15): Gulf ★4.6 (Figma 4.8), Al Waha ★4.7 (Figma 4.6).
- Product code «NG-M-100» → canonical `NS-GLV-M100` (decision 2; alias).
- RFQ-041 won: Figma «PO-1448-118» (that's our purchase from Gulf); data links our sale `soId: SO-1448-063` (decision 32).
- Submit offer batches: B-2611-0412 expires 2027-04-29 = **11/1448** (Figma «11/1449»); B-2608-0221 and B-2703-0105 don't exist: the Select lists real FEFO batches.
- Detail subtitle «29 جمادى الآخرة 1448»: seed `sentAt` 2026-12-08 = 28 Jumada II (decision 30 month length). Render data.
- Send dialog «214 مزوّد»: no data source (47 providers in seed).
- Incoming KPIs (12 of 31, 18 offers, 6 of 18) exceed the seeded incoming rows (11 incoming, 7 org offers): counts derive from data.
- "Last price" on the detail = seed `targetPriceHalalas` today (2400 for gloves); decision 7 says derive it from the last PO. Pick one source (2.X).

### 2.M Messages (`messages/{ar,en}/rfq.json`)

Placeholders: `{count}`, `{amount}` (pre-formatted with `formatMoney`), `{date}` / `{deadline}` (formatted Hijri), `{id}`, `{title}`, `{products}` / `{offers}` / `{days}` (pre-rendered with the `plural.*` keys), `{scope}`, `{provider}`, `{buyer}`, `{product}`, `{have}`, `{total}`, `{rank}`, `{name}`, `{viewers}`, `{qty}`, `{unit}`, `{months}`, `{batch}`, `{expiry}`, `{pct}`, `{when}`, `{month}`, `{branch}`, `{units}`, `{won}`, `{from}`, `{to}`. Status keys are camelCase (`offersIn` ↔ data `offers-in`). Both blocks parse, ICU-validated with `intl-messageformat`, and have identical key sets (236 keys).


AR (`messages/ar/rfq.json`):

```json
{
  "title": "طلبات التسعير",
  "subtitle": "اطلب أسعار لمنتجات وكميات من مزوّدين تختارهم أو من السوق كله، وتوصلك العروض هنا.",
  "crumbs": { "home": "الرئيسية", "rfqs": "طلبات التسعير", "new": "طلب جديد" },
  "actions": {
    "fromAssistant": "من توصيات المساعد",
    "newRfq": "طلب تسعير جديد",
    "exportList": "صدّر القائمة",
    "compareOffers": "قارن العروض",
    "closeRfq": "أغلق الطلب",
    "addProduct": "أضف منتج",
    "removeProduct": "احذف المنتج",
    "saveDraft": "احفظ مسودة",
    "sendRfq": "أرسل الطلب",
    "backToEdit": "ارجع للتعديل",
    "cancel": "إلغاء",
    "sendOffer": "أرسل العرض",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "tryAgain": "حاول مرة ثانية"
  },
  "tabs": { "mine": "طلباتي", "incoming": "الطلبات الواردة" },
  "kpi": {
    "openRfqs": "طلبات مفتوحة",
    "closingThisWeek": "{count} تنتهي هالأسبوع",
    "offersReceived": "عروض وصلتك",
    "last30Days": "آخر 30 يوم",
    "averageSaving": "متوسط التوفير",
    "vsLastPrice": "عن آخر سعر شريت فيه",
    "awaitingAward": "بانتظار الترسية",
    "readyToCompare": "عروضها جاهزة للمقارنة",
    "matching": "طلبات تناسبك",
    "ofOpenInMarket": "من {count} طلب في السوق",
    "awaitingYourOffer": "بانتظار عرضك",
    "allCloseWithin": "كلها تنتهي خلال {days}",
    "offersSent": "عروض قدّمتها",
    "thisMonth": "هالشهر",
    "winRate": "نسبة الفوز",
    "wonOf": "{won} من {total} رسا عليك"
  },
  "filters": {
    "search": "دوّر برقم الطلب أو المنتج",
    "allBranches": "كل الفروع",
    "last90Days": "آخر 90 يوم",
    "allStatuses": "كل الحالات",
    "results": "{count} طلب"
  },
  "table": {
    "rfq": "الطلب",
    "offers": "العروض",
    "canSupply": "تقدر توفّر",
    "offersClose": "آخر موعد للعروض",
    "status": "الحالة",
    "estValue": "القيمة التقديرية",
    "showing": "عرض {from} إلى {to} من {total} طلب"
  },
  "status": {
    "draft": "مسودة",
    "sent": "مرسل",
    "offersIn": "وصلت عروض",
    "awarded": "ترسية",
    "closed": "مغلق"
  },
  "myStatus": { "awaiting": "بانتظار عرضك", "submitted": "قدّمت عرض", "ended": "انتهى" },
  "plural": {
    "products": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}}",
    "offers": "{count, plural, =0 {لا عروض} one {عرض واحد} two {عرضين} few {# عروض} many {# عرض} other {# عرض}}",
    "providers": "{count, plural, one {مزوّد واحد} two {مزوّدين} few {# مزوّدين} many {# مزوّد} other {# مزوّد}}",
    "days": "{count, plural, one {يوم} two {يومين} few {# أيام} many {# يوم} other {# يوم}}",
    "daysLeft": "{count, plural, =0 {آخر يوم} one {باقي يوم} two {باقي يومين} few {باقي # أيام} many {باقي # يوم} other {باقي # يوم}}",
    "shelfLife": "{count, plural, few {بعد # أشهر} other {بعد # شهر}}",
    "months": "{count, plural, few {# أشهر} other {# شهر}}"
  },
  "row": {
    "caption": "{title} · {products} · {scope}",
    "captionNoScope": "{title} · {products}",
    "scopeMarket": "السوق كله",
    "scopeSelected": "مزوّدين محددين",
    "scopeProviders": "{count} مزوّدين",
    "scopeAssistant": "من توصية المساعد",
    "bestTotal": "أفضل إجمالي {amount}",
    "noOffersYet": "لا عروض للحين",
    "waitingReplies": "بانتظار الردود",
    "notSentYet": "ما أرسلته للحين",
    "edited": "آخر تعديل {when}",
    "yesterday": "أمس",
    "wonBy": "رسا على {provider}",
    "notAwarded": "ما رسا على أحد",
    "windowClosed": "انتهت مهلة العروض",
    "orderReceived": "استلمت الطلب",
    "endedNoAward": "انتهى بدون ترسية",
    "buyerCaption": "{buyer} · {products}",
    "canSupplyOf": "{have} من {total} منتجات",
    "fromStock": "من مخزونك الحالي",
    "missing": "ناقصك {product}",
    "yourOffer": "عرضك {amount}",
    "rank": "{rank, select, 1 {الأفضل} 2 {الثاني} 3 {الثالث} 4 {الرابع} 5 {الخامس} other {رقم {rank}}} من {offers}",
    "noOfferSent": "ما قدّمت عرض",
    "awardedToYou": "رسا عليك",
    "deadlinePassed": "انتهت المهلة",
    "empty": "—"
  },
  "detail": {
    "title": "{id} · {title}",
    "subtitle": "أرسلته {name} {date} · آخر موعد للعروض {deadline}",
    "statusTitle": "حالة الطلب",
    "statusSummary": "وصلك {offers} من {viewers} مزوّد شافوا الطلب. باقي {days} على آخر موعد.",
    "steps": { "draft": "مسودة", "sent": "مرسل", "offersIn": "وصلت عروض", "awarded": "ترسية", "closed": "مغلق" },
    "itemsTitle": "المنتجات المطلوبة",
    "itemsSubtitle": "{products} · أفضل سعر لكل منتج من العروض اللي وصلت",
    "cols": { "product": "المنتج", "quantity": "الكمية", "shelfLife": "الصلاحية", "offers": "العروض", "bestPrice": "أفضل سعر" },
    "qty": "{qty} {unit}",
    "lastPrice": "آخر سعر {amount}",
    "minShelfLife": "أقل صلاحية",
    "noCondition": "بدون شرط",
    "offersTitle": "العروض اللي وصلت",
    "offersSubtitle": "{offers} · مرتبة بالإجمالي",
    "offerMeta": "{rating} · {covered} من {total} منتجات · {delivery}",
    "deliversIn": "يوصل خلال {days}",
    "detailsTitle": "تفاصيل الطلب",
    "visibleTo": "مين يشوفه",
    "deliverTo": "التوصيل لـ",
    "deliverBy": "يوصل قبل",
    "offersClose": "آخر موعد للعروض",
    "payment": "الدفع",
    "prices": "الأسعار",
    "beforeVat": "قبل الضريبة",
    "includingVat_proposed": "شامل الضريبة",
    "noteTitle": "ملاحظة للمزوّدين",
    "noOffers_proposed": "ما وصلتك عروض للحين. نبلّغك أول ما يوصل عرض."
  },
  "closeDialog_proposed": {
    "title": "تغلق طلب التسعير؟",
    "description": "المزوّدين ما يقدرون يقدّمون عروض بعد الإغلاق، والعروض اللي وصلت تبقى محفوظة.",
    "confirm": "أغلق الطلب"
  },
  "new": {
    "title": "طلب تسعير جديد",
    "subtitle": "حدّد المنتجات والكميات، واختر مين يقدّم لك عروض",
    "assistantTitle": "جاي من توصية المساعد",
    "assistantBody": "عبّينا لك {products} من توصية إعادة الطلب لشهر {month}. راجع الكميات والأسعار قبل الإرسال.",
    "itemsTitle": "المنتجات",
    "itemsSubtitle": "أضف كل منتج تبي له سعر، مع الكمية وأقل صلاحية تقبلها",
    "cols": { "product": "المنتج", "quantity": "الكمية", "targetPrice": "السعر المستهدف", "minShelfLife": "أقل صلاحية" },
    "productPlaceholder_proposed": "اختر منتج",
    "estimatedTotal": "الإجمالي التقديري {amount} قبل الضريبة",
    "recipientsTitle": "مين يقدّم عروض",
    "marketTitle": "السوق كله",
    "marketBody": "كل المزوّدين في نبضي يشوفون الطلب ويقدّمون",
    "chosenTitle": "مزوّدين محددين",
    "chosenBody": "تختار أنت مين يوصله الطلب فقط",
    "chooseProviders_proposed": "اختر المزوّدين",
    "deliveryTitle": "التوصيل والمواعيد",
    "deliverTo": "يوصل لـ",
    "deliverBy": "يوصل قبل",
    "offersClose": "آخر موعد للعروض",
    "offersCloseHelp": "بعده ما يقدر أحد يقدّم عرض",
    "paymentTerms": "طريقة الدفع",
    "note": "ملاحظة للمزوّدين"
  },
  "send": {
    "title": "ترسل طلب التسعير؟",
    "description": "راجع الملخص. بعد الإرسال يوصل الطلب للمزوّدين على طول.",
    "products": "المنتجات",
    "productsValue": "{products} · {units} وحدة",
    "who": "مين يقدّم عروض",
    "whoMarket": "السوق كله · {count} مزوّد",
    "whoChosen": "مزوّدين محددين · {providers}",
    "deliverTo": "يوصل لـ",
    "deliverToValue": "{branch} · قبل {date}",
    "offersClose": "آخر موعد للعروض",
    "estimatedTotal": "الإجمالي التقديري",
    "lockedTitle": "بعد الإرسال ما تقدر تعدّل المنتجات",
    "lockedBody": "تقدر تمدّد آخر موعد أو تلغي الطلب، بس ما تقدر تغيّر المنتجات أو الكميات."
  },
  "offer": {
    "title": "قدّم عرضك · {id}",
    "description": "{buyer} · آخر موعد {date}",
    "lineCaption": "مطلوب {qty} {unit} · أقل صلاحية {months}",
    "lineCaptionNoShelf_proposed": "مطلوب {qty} {unit} · بدون شرط صلاحية",
    "unitPrice": "سعر {unit}",
    "quantity": "الكمية",
    "batch": "التشغيلة",
    "batchOption": "{batch} · تنتهي {expiry}",
    "cantSupply_proposed": "ما عندك مخزون يكفي من هالمنتج",
    "deliveryWithin": "التوصيل خلال",
    "validUntil": "العرض صالح لين",
    "subtotal": "المجموع قبل الضريبة",
    "vat": "ضريبة القيمة المضافة {pct}",
    "total": "الإجمالي",
    "viewTitle_proposed": "عرضك · {id}"
  },
  "options": {
    "minShelfLife": { "none": "بدون شرط", "m3": "بعد 3 أشهر", "m6": "بعد 6 أشهر", "m9": "بعد 9 أشهر", "m12": "بعد 12 شهر", "m18": "بعد 18 شهر", "m24": "بعد 24 شهر" },
    "paymentTerms": { "cash": "كاش عند الاستلام", "net30": "آجل 30 يوم", "net60": "آجل 60 يوم", "net90": "آجل 90 يوم" },
    "deliveryWithin": { "d1": "يوم", "d2": "يومين", "d3": "3 أيام", "d5": "5 أيام", "d7": "7 أيام" },
    "period": { "d30": "آخر 30 يوم", "d90": "آخر 90 يوم", "all": "كل الفترات" }
  },
  "states": {
    "emptyTitle": "ما عندك طلبات تسعير للحين",
    "emptyBody": "اطلب أسعار لمنتجات تحتاجها من السوق كله أو من مزوّدين تختارهم، وتوصلك العروض خلال أيام.",
    "errorTitle": "ما قدرنا نحمّل طلباتك",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.",
    "noResults_proposed": "ما لقينا طلبات تطابق بحثك",
    "incomingEmptyTitle_proposed": "ما فيه طلبات واردة تناسبك للحين",
    "incomingEmptyBody_proposed": "أول ما يطلب أحد منتجات موجودة في مخزونك، توصلك هنا وتقدر تقدّم عرضك.",
    "incomingErrorTitle_proposed": "ما قدرنا نحمّل الطلبات الواردة",
    "notFoundTitle_proposed": "ما لقينا طلب التسعير هذا",
    "notFoundBody_proposed": "يمكن انحذف أو الرابط غلط. ارجع لطلباتك.",
    "backToRfqs_proposed": "ارجع لطلبات التسعير"
  },
  "toasts_proposed": {
    "sent": "انرسل طلب التسعير {id}",
    "draftSaved": "انحفظت المسودة {id}",
    "offerSent": "انرسل عرضك على {id}",
    "closed": "انقفل طلب التسعير {id}"
  },
  "errors_proposed": {
    "productRequired": "اختر منتج",
    "duplicateProduct": "هالمنتج مضاف قبل",
    "linesRequired": "أضف منتج واحد على الأقل",
    "qtyInvalid": "اكتب كمية صحيحة",
    "priceInvalid": "اكتب سعر صحيح",
    "deliverByPast": "تاريخ التوصيل لازم يكون بعد اليوم",
    "closesAfterDelivery": "آخر موعد للعروض لازم يكون قبل تاريخ التوصيل",
    "chooseProviders": "اختر مزوّد واحد على الأقل",
    "batchRequired": "اختر التشغيلة",
    "batchShelfLife": "صلاحية التشغيلة أقل من المطلوب",
    "qtyOverStock": "الكمية أكثر من المتوفر في التشغيلة",
    "qtyOverRequested": "الكمية أكثر من المطلوب",
    "validUntilPast": "تاريخ صلاحية العرض لازم يكون بعد اليوم",
    "rfqClosed": "انتهى موعد هالطلب",
    "rfqLocked": "الطلب مرسل، ما تقدر تعدّل المنتجات",
    "notFound": "ما لقينا الطلب",
    "generic": "صار خطأ، جرّب مرة ثانية"
  }
}
```

EN (`messages/en/rfq.json`):

```json
{
  "title": "RFQs",
  "subtitle": "Ask chosen providers or the whole market for prices on products and quantities. Offers arrive here.",
  "crumbs": { "home": "Home", "rfqs": "RFQs", "new": "New RFQ" },
  "actions": {
    "fromAssistant": "From assistant tips",
    "newRfq": "New RFQ",
    "exportList": "Export list",
    "compareOffers": "Compare offers",
    "closeRfq": "Close RFQ",
    "addProduct": "Add product",
    "removeProduct": "Remove product",
    "saveDraft": "Save draft",
    "sendRfq": "Send RFQ",
    "backToEdit": "Back to edit",
    "cancel": "Cancel",
    "sendOffer": "Send offer",
    "close": "Close",
    "clearFilters": "Clear filters",
    "filters": "Filters",
    "more": "More options",
    "tryAgain": "Try again"
  },
  "tabs": { "mine": "My RFQs", "incoming": "Incoming RFQs" },
  "kpi": {
    "openRfqs": "Open RFQs",
    "closingThisWeek": "{count} close this week",
    "offersReceived": "Offers received",
    "last30Days": "Last 30 days",
    "averageSaving": "Average saving",
    "vsLastPrice": "vs your last purchase price",
    "awaitingAward": "Awaiting award",
    "readyToCompare": "Offers ready to compare",
    "matching": "Matching RFQs",
    "ofOpenInMarket": "Of {count} open in the market",
    "awaitingYourOffer": "Awaiting your offer",
    "allCloseWithin": "All close within {days}",
    "offersSent": "Offers sent",
    "thisMonth": "This month",
    "winRate": "Win rate",
    "wonOf": "{won} of {total} awarded to you"
  },
  "filters": {
    "search": "Search RFQ number or product",
    "allBranches": "All branches",
    "last90Days": "Last 90 days",
    "allStatuses": "All statuses",
    "results": "{count, plural, one {# RFQ} other {# RFQs}}"
  },
  "table": {
    "rfq": "RFQ",
    "offers": "Offers",
    "canSupply": "You can supply",
    "offersClose": "Offers close",
    "status": "Status",
    "estValue": "Est. value",
    "showing": "Showing {from} to {to} of {total} RFQs"
  },
  "status": {
    "draft": "Draft",
    "sent": "Sent",
    "offersIn": "Offers in",
    "awarded": "Awarded",
    "closed": "Closed"
  },
  "myStatus": { "awaiting": "Awaiting your offer", "submitted": "Offer sent", "ended": "Closed" },
  "plural": {
    "products": "{count, plural, one {# product} other {# products}}",
    "offers": "{count, plural, =0 {No offers} one {# offer} other {# offers}}",
    "providers": "{count, plural, one {# provider} other {# providers}}",
    "days": "{count, plural, one {# day} other {# days}}",
    "daysLeft": "{count, plural, =0 {Last day} one {# day left} other {# days left}}",
    "shelfLife": "{count}+ months",
    "months": "{count, plural, one {# month} other {# months}}"
  },
  "row": {
    "caption": "{title} · {products} · {scope}",
    "captionNoScope": "{title} · {products}",
    "scopeMarket": "Whole market",
    "scopeSelected": "Selected providers",
    "scopeProviders": "{count} providers",
    "scopeAssistant": "From assistant",
    "bestTotal": "Best total {amount}",
    "noOffersYet": "No offers yet",
    "waitingReplies": "Waiting for replies",
    "notSentYet": "Not sent yet",
    "edited": "Edited {when}",
    "yesterday": "yesterday",
    "wonBy": "Won: {provider}",
    "notAwarded": "Not awarded",
    "windowClosed": "Offer window closed",
    "orderReceived": "Order received",
    "endedNoAward": "Ended without award",
    "buyerCaption": "{buyer} · {products}",
    "canSupplyOf": "{have} of {total} products",
    "fromStock": "From your current stock",
    "missing": "Missing {product}",
    "yourOffer": "Your offer {amount}",
    "rank": "{rank, select, 1 {Best} 2 {2nd} 3 {3rd} other {{rank}th}} of {offers}",
    "noOfferSent": "No offer sent",
    "awardedToYou": "Awarded to you",
    "deadlinePassed": "Deadline passed",
    "empty": "—"
  },
  "detail": {
    "title": "{id} · {title}",
    "subtitle": "Sent by {name} on {date} · Offers close {deadline}",
    "statusTitle": "RFQ status",
    "statusSummary": "{offers} from {viewers} providers who saw it. {days} until the deadline.",
    "steps": { "draft": "Draft", "sent": "Sent", "offersIn": "Offers in", "awarded": "Awarded", "closed": "Closed" },
    "itemsTitle": "Requested products",
    "itemsSubtitle": "{products} · best unit price from the offers received",
    "cols": { "product": "Product", "quantity": "Quantity", "shelfLife": "Shelf life", "offers": "Offers", "bestPrice": "Best price" },
    "qty": "{qty} {unit}",
    "lastPrice": "Last price {amount}",
    "minShelfLife": "Min shelf life",
    "noCondition": "No condition",
    "offersTitle": "Offers received",
    "offersSubtitle": "{offers} · sorted by total",
    "offerMeta": "{rating} · {covered} of {total} products · {delivery}",
    "deliversIn": "Delivers in {days}",
    "detailsTitle": "RFQ details",
    "visibleTo": "Visible to",
    "deliverTo": "Deliver to",
    "deliverBy": "Deliver by",
    "offersClose": "Offers close",
    "payment": "Payment",
    "prices": "Prices",
    "beforeVat": "Before VAT",
    "includingVat_proposed": "Including VAT",
    "noteTitle": "Note to providers",
    "noOffers_proposed": "No offers yet. We'll let you know as soon as one arrives."
  },
  "closeDialog_proposed": {
    "title": "Close this RFQ?",
    "description": "Providers can't send offers after you close it. The offers you already have are kept.",
    "confirm": "Close RFQ"
  },
  "new": {
    "title": "New RFQ",
    "subtitle": "Pick products and quantities, then choose who can send offers",
    "assistantTitle": "From an assistant recommendation",
    "assistantBody": "We filled in {products} from the {month} reorder recommendation. Check quantities and prices before sending.",
    "itemsTitle": "Products",
    "itemsSubtitle": "Add each product you need a price for, with quantity and the minimum shelf life you accept",
    "cols": { "product": "Product", "quantity": "Quantity", "targetPrice": "Target price", "minShelfLife": "Min shelf life" },
    "productPlaceholder_proposed": "Choose a product",
    "estimatedTotal": "Estimated total {amount} before VAT",
    "recipientsTitle": "Who can send offers",
    "marketTitle": "Whole market",
    "marketBody": "Every Nabdi provider can see it and send an offer",
    "chosenTitle": "Chosen providers",
    "chosenBody": "Only the providers you pick get it",
    "chooseProviders_proposed": "Choose providers",
    "deliveryTitle": "Delivery and dates",
    "deliverTo": "Deliver to",
    "deliverBy": "Deliver by",
    "offersClose": "Offers close",
    "offersCloseHelp": "No offers accepted after this date",
    "paymentTerms": "Payment terms",
    "note": "Note to providers"
  },
  "send": {
    "title": "Send this RFQ?",
    "description": "Check the summary. Providers get the RFQ right after you send it.",
    "products": "Products",
    "productsValue": "{products} · {units} units",
    "who": "Who can send offers",
    "whoMarket": "Whole market · {count} providers",
    "whoChosen": "Chosen providers · {providers}",
    "deliverTo": "Deliver to",
    "deliverToValue": "{branch} · by {date}",
    "offersClose": "Offers close",
    "estimatedTotal": "Estimated total",
    "lockedTitle": "Products are locked after sending",
    "lockedBody": "You can extend the deadline or cancel, but not change products or quantities."
  },
  "offer": {
    "title": "Send your offer · {id}",
    "description": "{buyer} · Offers close {date}",
    "lineCaption": "{qty} {unit} needed · min {months}",
    "lineCaptionNoShelf_proposed": "{qty} {unit} needed · no shelf-life condition",
    "unitPrice": "Unit price",
    "quantity": "Quantity",
    "batch": "Batch",
    "batchOption": "{batch} · expires {expiry}",
    "cantSupply_proposed": "You don't have enough stock of this product",
    "deliveryWithin": "Delivery within",
    "validUntil": "Offer valid until",
    "subtotal": "Subtotal before VAT",
    "vat": "VAT {pct}",
    "total": "Total",
    "viewTitle_proposed": "Your offer · {id}"
  },
  "options": {
    "minShelfLife": { "none": "No condition", "m3": "3+ months", "m6": "6+ months", "m9": "9+ months", "m12": "12+ months", "m18": "18+ months", "m24": "24+ months" },
    "paymentTerms": { "cash": "Cash on delivery", "net30": "Net 30 days", "net60": "Net 60 days", "net90": "Net 90 days" },
    "deliveryWithin": { "d1": "1 day", "d2": "2 days", "d3": "3 days", "d5": "5 days", "d7": "7 days" },
    "period": { "d30": "Last 30 days", "d90": "Last 90 days", "all": "All time" }
  },
  "states": {
    "emptyTitle": "No RFQs yet",
    "emptyBody": "Ask the whole market or chosen providers for prices on what you need, and offers arrive within days.",
    "errorTitle": "We couldn’t load your RFQs",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening.",
    "noResults_proposed": "No RFQs match your search",
    "incomingEmptyTitle_proposed": "No matching incoming RFQs yet",
    "incomingEmptyBody_proposed": "When someone asks for products you have in stock, their RFQ shows up here and you can send an offer.",
    "incomingErrorTitle_proposed": "We couldn’t load incoming RFQs",
    "notFoundTitle_proposed": "We couldn’t find this RFQ",
    "notFoundBody_proposed": "It may have been deleted, or the link is wrong. Go back to your RFQs.",
    "backToRfqs_proposed": "Back to RFQs"
  },
  "toasts_proposed": {
    "sent": "RFQ {id} sent",
    "draftSaved": "Draft {id} saved",
    "offerSent": "Your offer on {id} was sent",
    "closed": "RFQ {id} closed"
  },
  "errors_proposed": {
    "productRequired": "Choose a product",
    "duplicateProduct": "This product is already added",
    "linesRequired": "Add at least one product",
    "qtyInvalid": "Enter a valid quantity",
    "priceInvalid": "Enter a valid price",
    "deliverByPast": "Delivery date must be after today",
    "closesAfterDelivery": "Offers must close before the delivery date",
    "chooseProviders": "Choose at least one provider",
    "batchRequired": "Choose a batch",
    "batchShelfLife": "This batch's shelf life is shorter than requested",
    "qtyOverStock": "The quantity is more than the batch has",
    "qtyOverRequested": "The quantity is more than requested",
    "validUntilPast": "Offer validity must be after today",
    "rfqClosed": "This RFQ has closed",
    "rfqLocked": "This RFQ was sent, so its products can't change",
    "notFound": "RFQ not found",
    "generic": "Something went wrong. Try again."
  }
}
```

### 2.X Contracts and notes

**Contracts RFQ provides / needs**

| Contract | Direction | Proposal |
|---|---|---|
| Assistant reorder accept → draft RFQ | Assistant → RFQ (exists: `acceptLocked` writes `{direction:'mine', status:'draft', source:'assistant', recommendationId, lines:[1 line], branchId, scope:'market', paymentTerms:null, …}` and returns `href:'/rfq'`) | Return `href: '/rfq/new?draft=<rfqId>'` so the user lands on the prefilled New RFQ with the Info alert. Figma's alert says "4 products from the Rajab reorder recommendation": several reorder cards accepted together should merge into one open assistant draft for the same branch (append a line) instead of one draft per card. Lead decision. |
| Award → RFQ status | Compare → RFQ | Award writes `rfqs.status:'awarded'`, `awardedOfferId`, `awardedAt`, `poId`; winning offer `status:'awarded'`, others `declined`. Seed RFQ-058/048 already have PO-126/124 (decision 6.13): adopt them. |
| PO received → RFQ closed | Receiving → RFQ | When the PO of an awarded RFQ is fully received (`delivered`/`closed`), set `rfqs.status:'closed'` (row caption «استلمت الطلب» / "Order received"). |
| Incoming won → Sales order | RFQ ↔ Sales orders | `rfqs.soId` links the buyer's award to our SO (RFQ-041 → SO-1448-063). Row link → `/sales-orders/[soId]`. Awarding happens on the buyer side (mocked in seed). |
| New fields on `rfqs` | RFQ → lead (DATA_MODEL) | `sentBy` / `createdBy` (detail subtitle «أرسلته ريم العتيبي»), `closedAt`, `closedBy`; `editedAt` exists. `note` stored bilingual in seed; user notes are single-language: store `{ar, en}` with the same text, or a string + `lang`. |
| "Last price" source | RFQ ↔ PO | Decision 7 says derive from the last PO line price for the product; the seed puts that number in `targetPriceHalalas`. Pick: derive (preferred), keep target price for the buyer's target. |
| Market size «214 مزوّد» | RFQ → lead | Needs a stored number (e.g. `marketStats.providersCount`) or count `providers`. |
| Sidebar count | RFQ → counts.js | incoming `myStatus:'awaiting'` (3); refresh after submit-offer. |

**Dashboard links (`src/components/dashboard/links.js`) → RFQ routes.** Keep the old URLs working with a redirect at the top of `/rfq/page.jsx` (server `redirect()`), and update `links.js` to the new routes:

| Dashboard link | Today | Map to |
|---|---|---|
| `LINKS.newRfq` | `/rfq?new=1` | `/rfq/new` |
| `LINKS.uploadShortage` | `/rfq?new=1&from=upload` | `/rfq/new?from=upload` (upload flow not designed: open New RFQ, ignore `from`) |
| `LINKS.rfqFromReorder` | `/rfq?new=1&from=reorder` | `/rfq/new?from=reorder` → if an open assistant draft exists, `/rfq/new?draft=<id>`; else `/assistant?type=reorder` |
| `LINKS.rfq` | `/rfq` | `/rfq` |
| `LINKS.incoming` | `/rfq?tab=incoming` | `/rfq/incoming` |
| `LINKS.sendOffer(id)` | `/rfq?tab=incoming&rfq=<id>&sheet=offer` | `/rfq/incoming?offer=<id>` |
| `LINKS.compare(id)` | `/compare?rfq=<id>` | Compare's route (`/compare/<id>`) |

Also: Dashboard alert "4 new offers on RFQ-1448-031" → `/compare/RFQ-1448-031`; Stock/Assistant "Request quotes" → `/rfq/new` (with `?product=<id>&qty=` prefill, proposal).

**Top 3 DS gaps:** (1) provider picker for "Chosen providers" (not designed); (2) offer sheet for lines I can't cover + read-only submitted offer; (3) line-item repeater row (no DS set; product Select without search, Quantity without unit).

**Not read / not confirmed:** EN 768 frames were not dumped (EN 1440 text + AR 768 layout used); DESIGN_LOG lists them as plain conversions. Prototype links were read from AR frames only (43 per language per DESIGN_LOG). The 768 Incoming rows' cell texts were not read individually (header + row links only). The Remove/close icons were read; the row ⋯ icon is `more`. Hover/focus states and the Date Picker opened state aren't drawn.

---

## 3. Compare prices

Figma page `3:7`. Sidebar item **Compare prices / مقارنة الأسعار** active on every frame (Supply Sidebar at 1440, Supply Rail at 768). Sections: Main `67:57`, Detail `68:1285`, Award `68:2071`, States `68:5864`. AR 1440 is the reference; EN and 768 differences are listed per screen. Every list below is in **logical order** (start → end): Figma's RTL layer order was reversed.

Data: `rfqs` (direction `mine`), `rfqOffers`, `purchaseOrders`, `providers`, `products`. Seed holds every Figma row (DATA_MODEL decisions 9, 6.8, 6.13, 6.14).

**Routes (proposal).**

| Screen | Route | Breadcrumb AR / EN (Figma) |
|---|---|---|
| Awaiting award tab (default) | `/[locale]/compare` | الرئيسية › مقارنة الأسعار / Home › Compare prices |
| Awarded tab | `/[locale]/compare/awarded` | الرئيسية › مقارنة الأسعار / Home › Compare prices (Figma adds **no** tab level here, unlike Stock; keep the 2-level crumb, see 3.C) |
| Comparison of one RFQ | `/[locale]/compare/[rfqId]` (e.g. `/compare/RFQ-1448-058`) | الرئيسية › مقارنة الأسعار › RFQ-1448-058 / Home › Compare prices › RFQ-1448-058 |
| Award dialog | overlay on the comparison, `?award=<offerId>` (e.g. `?award=OFR-1448-0581`) | — |
| Awarded state + toast | the same `/compare/[rfqId]` after the write (state comes from data: `rfqs.status = 'awarded'`) | — |

Why: tabs as routes match Wave 2 and the other Wave 3 modules (the crumb stays at two levels as Figma draws it). The award dialog is a URL param so the Dashboard, the RFQ detail («قارن العروض») and the assistant can deep-link straight to a pre-selected offer; closing removes the param (`router.replace`). The awarded state is not its own URL: a reload after awarding shows the awarded comparison because it reads `rfqs.status`.

**Incoming links mapped onto these routes**
- Dashboard `LINKS.compare(id)` = `/compare?rfq=<id>` → `/compare` page redirects (server, `redirect()`) to `/compare/<id>` when `rfq` is set and the RFQ exists and is `direction: 'mine'`; unknown id → `/compare` (no error). Recommend the lead also changes `LINKS.compare` to `/compare/${id}` (shared file `src/components/dashboard/links.js`, Dashboard builder owns it).
- RFQ detail header «قارن العروض» / "Compare offers" (RFQ module, not wired in Figma) → `/compare/[rfqId]`.
- Empty state «افتح طلبات التسعير» → `/rfq`.
- «افتح أمر الشراء» / toast «افتحه» → `/purchase-orders/[poId]`.

Shared shell: `AppShell` (`src/components/supply/app-shell.jsx`), Dashboard Header (`nabdi/dashboard-header.jsx`) with header search «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders" (hidden at 768). Content `p-8 gap-6` (32/24) at 1440 (width 1120), `p-6 gap-6` (24/24) at 768 (width 656).

### 3.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Awaiting award | `67:59` | `68:3477` | `69:4883` | `69:7524` |
| Awarded | `67:1363` | `68:4433` | `69:6443` | `69:8539` |
| RFQ-1448-058 comparison | `68:1287` | `68:5099` | `69:9400` | `69:10391` |
| Award dialog | `68:2073` | `68:5660` | `69:11166` | `69:13219` |
| Awarded (toast) | `68:2499` | — | `69:12201` | — |
| Loading | `68:5866` | — | `69:14043` | — |
| Empty | `68:6010` | — | `69:14752` | — |
| Error | `68:6152` | — | `69:15463` | — |

Page top of the two tabs and the states (the comparison has its own header, §3.3):

| Element | DS → code | Props | Icon | AR | EN | Notes |
|---|---|---|---|---|---|---|
| Title | Page Header (`nabdi/page-header.jsx`) | Desktop (1440, Heading 2) / Mobile (768, Heading 3) | — | مقارنة الأسعار | Compare prices | No primary or secondary action on the list tabs (1440 and 768) |
| Subtitle | Page Header description (Body muted) | — | — | قارن العروض جنب بعض بالسعر والصلاحية والتوصيل والتقييم، ورسّي على الأفضل بضغطة. | Compare offers side by side on price, shelf life, delivery and rating, then award the best in one click. | — |
| Tabs | Tabs (`ui/tabs.jsx`) | Segmented, 2 tabs (Show tab 3/4 off), 203×37, logical start of the Tabs row | — | بانتظار الترسية · تمت الترسية | Awaiting award · Awarded | Active = route. No counts. Figma: each tab → its twin (1440 ↔ 1440, 768 ↔ 768) |
| Export | Button | Outline / sm, icon start, logical **end** of the Tabs row (`justify-between`) | `export` | صدّر القائمة | Export list | Not wired. Propose: current tab as Excel with the active filters. Hidden on Empty; kept on Loading/Error. Stays at 768 |

---

### 3.1 Awaiting award tab

**(a) Frames:** AR 1440 `67:59` · AR 768 `68:3477` · EN 1440 `69:4883` · EN 768 `69:7524`.

**(b) Layout (1440, content 1120, `gap-6`)**
1. Page top (§3.0).
2. **KPIs**: 4 Stat Cards `grid-cols-4 gap-6`, each 262×166. Logical order: Awaiting award · Expected saving · Average saving · Time to award. 768: `grid-cols-2 gap-4` (320 wide), rows [Awaiting award, Expected saving], [Average saving, Time to award].
3. **Filter Bar** (`nabdi/filter-bar.jsx`, Desktop, 1120×72). Controls row `gap-2`, logical order: Search (Input Group Search, fills = 428, ⌘K) · Branch Select 180 · period in the **Date Field slot** 200 · Status Select 160 · «مسح الفلاتر» Outline default (`refresh`). Results text below. No chips row. 768: Filter Bar Mobile = Search (fills) + Icon Button Outline `filter` (layer "Filters (3)"; opens the filters sheet, not designed → Sheet End with the same three controls, same as Stock).
4. **Card / Awaiting**: card `rounded-xl border bg-card shadow-sm p-6 gap-4` (`stock/stock-table.jsx` `TableCard`), table container `rounded-lg border` (1070) with header + 4 rows (60 high), footer row with only the results text (no Pagination: 4 of 4). 768: card 656, table 606.

**(c) Elements**

KPIs (Stat Card → `nabdi/stat-card.jsx`; icon tile `bg-primary-soft`; all `Trend=Neutral`, badge Secondary Soft):

| KPI | Icon | Label AR / EN | Value AR / EN | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Awaiting award | `timer-1` | بانتظار الترسية / Awaiting award | 4 | «2» | 2 انتهت مهلتها / 2 past the deadline | count `rfqs` mine, status `offers-in` (seed: 7, decision 6.14); badge + caption = those with `closesAt < today`. Caption ICU: «{count} انتهت مهلتها» / "{count} past the deadline"; hide badge+caption at 0 |
| Expected saving | `wallet-money` | التوفير المتوقع / Expected saving | «3,342 ر.س» / "SAR 3,342" | «4» | لو رسّيت على الأفضل / If you award the best | Σ over awaiting RFQs of `saving(rfq)` (see Assistant pick below: last-price total − best full-offer net total, floor 0); badge = number of RFQs in the sum. Whole riyals |
| Average saving | `chart` | متوسط التوفير / Average saving | «‎8.4%‎» / "8.4%" | «+1.2%» | آخر 90 يوم / Last 90 days | mean of saving% (saving ÷ last-price total) over RFQs awarded in the last 90 days; badge = Δ vs the previous 90 days (`formatPercent`, signed). ⚠ badge is Secondary though it's a positive trend — keep Figma |
| Time to award | `flash` | وقت الترسية / Time to award | «1.5 يوم» / "1.5 days" | «−0.5» | من وصول أول عرض / From the first offer | mean of (`rfqs.awardedAt` − first `rfqOffers.receivedAt`) in days, 1 decimal, last 90 days; badge = Δ days vs previous 90 days. ICU plural for «يوم/يومين/أيام» (1.5 → «1.5 يوم») |

Filter Bar:

| Element | DS → code | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | Input Group Search (`nabdi/search-input.jsx`) + ⌘K | دوّر برقم الطلب أو المنتج | Search by RFQ number or product | `rfqs.id`, `title`, product names of `lines`; debounce 300 ms; `?q=` |
| Branch | Select (`nabdi/responsive-select.jsx`) | كل الفروع | All branches | all + `org.branches`; `rfqs.branchId`; `?branch=` |
| Period | ⚠ Figma: Date Field Hijri holding «آخر 90 يوم» | آخر 90 يوم | Last 90 days | **Use a Select of presets** (DS rule, WAVE2 3.D #6): آخر 30 يوم / آخر 90 يوم / هالسنة / الكل; filter on `sentAt`; `?period=90d` |
| Status | Select | كل الحالات | All statuses | all · «جاهز للمقارنة» · «انتهت المهلة»; `?status=` |
| Reset | Button Outline default `refresh` | مسح الفلاتر | Clear filters | clears q + selects |
| Results | text Body sm muted | {count} طلبات («4 طلبات») | {count} RFQs | count after filters; ICU plural («طلب واحد / طلبين / 3 طلبات / 11 طلب») |

Table (`nabdi/data-table.jsx`; Table Row Header/Row; two-line cells via `TwoLine` / `stock/stock-table.jsx` `Cell2`). Figma column widths come from the DS Table Row (fixed cells: 400 / 200 / 170 / 130 / 120 / 48):

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| RFQ (400, fills) | الطلب / RFQ | 2 lines: id Label sm `<bdi>` «RFQ-1448-058» + Caption muted «مستهلكات شهر رجب · 6 منتجات» / "Rajab consumables · 6 products" | `rfqs.id` (LTR), `title`, `lines.length` (ICU: «منتج واحد / منتجين / 3 منتجات» / "1 product / 2 products") | shown (226) |
| Offers (200) | العروض / Offers | 2 lines Body sm: «5 عروض» / «أفضل إجمالي 14,860 ر.س» ("5 offers" / "Best total SAR 14,860") | count `rfqOffers` of the RFQ (AR plural: «عرض واحد / عرضين / 3 عروض»); best = min **net** total (Σ qty × price, before VAT) over **full** offers (all lines covered), whole riyals | shown |
| Offers close (170) | آخر موعد / Offers close | 2 lines: Hijri «3 رجب 1448» / relative «باقي يومين» ("3 Rajab 1448" / "2 days left"); past → «انتهت المهلة» / "Deadline passed" | `rfqs.closesAt` (`formatHijri`), days from `settings.today` (AR: «باقي يوم / باقي يومين / باقي 3 أيام») | hidden |
| Status (130) | الحالة / Status | Badge Soft | see below | shown |
| Expected saving (120) | التوفير المتوقع / Expected saving | Price style `text-success` «792 ر.س» / "SAR 792" | `saving(rfq)`, whole riyals; 0 → «—» muted | hidden |
| Actions (48) | — | Icon Button Ghost / Square / sm `more` | row menu (not designed). Propose: «قارن العروض» → `/compare/[id]`, «شوف الطلب» → `/rfq/[id]` | shown |

Status badges (derived):

| Condition | Badge | AR | EN |
|---|---|---|---|
| `offers-in`, `closesAt ≥ today` | Primary Soft | جاهز للمقارنة | Ready to compare |
| `offers-in`, `closesAt < today` | Warning Soft | انتهت المهلة | Deadline passed |

Default sort: `closesAt` ascending, ready before past-deadline (Figma order 058, 057, 050, 048). Page size 10; footer text «عرض 1 إلى 4 من 4 طلبات» / "Showing 1 to 4 of 4 RFQs"; Pagination (`nabdi/pager.jsx`) only when > 1 page.

**(d) Interactions**
- Row click → comparison (`68:1287`; 768 `68:5099`). Figma links only row 058 → in code every row → `/compare/[rfqId]`. Rows are links (`<Link>` on the RFQ cell + row click), keyboard focusable.
- Tab «تمت الترسية» → `67:1363` (768 `68:4433`) → `/compare/awarded`.
- Language Switch → EN twin. Export, row ⋯, filters: not wired.

---

### 3.2 Awarded tab

**(a) Frames:** AR 1440 `67:1363` · AR 768 `68:4433` · EN 1440 `69:6443` · EN 768 `69:8539`.

**(b) Layout:** same as §3.1 (page top, 4 KPIs, Filter Bar, table card). Footer = results text «عرض 1 إلى 4 من 18 طلب» + Pagination Default (323×36) at the logical end; 768 keeps Pagination **Default** (Figma, not Compact).

**(c) Elements**

KPIs (`Trend=Neutral`, badge Secondary Soft):

| KPI | Icon | Label AR / EN | Value AR / EN | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Awarded | `tick-circle` | تمت ترسيتها / Awarded | 18 | «+5» | آخر 90 يوم / Last 90 days | count `rfqs` mine, `awardedAt` in last 90 days; badge Δ vs previous 90 days |
| You saved | `wallet-money` | وفّرت / Saved | «12,640 ر.س» / "SAR 12,640" | «+8%» | مقارنة بآخر سعر شراء / Versus the last purchase price | Σ `saving` of those awarded RFQs (last-price total − awarded offer net total); badge Δ% vs previous period |
| Average saving | `chart` | متوسط التوفير / Average saving | «‎8.4%‎» | «+1.2%» | آخر 90 يوم / Last 90 days | as §3.1 |
| Top awarded provider | `shop` | أكثر مزوّد رسّيت عليه / Top awarded provider | «مستودع الخليج» / "Gulf Medical" | «7» | 7 من 18 طلب / 7 of 18 RFQs | provider with most awarded offers in the period; value = `providers.shortName` (propose a short name field, or truncate `name`; Figma shortens) ; caption «{count} من {total} طلب» |

Filter Bar: as §3.1 (same placeholder, Selects, period); results «18 طلب» / "18 RFQs". Status options (propose): all · by PO status of the linked PO («قيد التنفيذ», «مستلم», «مقفل»).

Table:

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| RFQ (400) | الطلب / RFQ | id + Caption «مستلزمات العيادات · 5 منتجات» / "Clinic supplies · 5 products" | as §3.1 | shown |
| Awarded to (200) | رسا على / Awarded to | 2 lines: provider name «مستودع الخليج الطبي» / Caption «★ 4.8 · من 4 عروض» ("★ 4.8 · of 4 offers") | `providers.name` of the awarded offer; `supply/rating.jsx` `Rating` (★ `text-warning`, amber) with suffix «· من {count} عروض»; `providers.rating` | shown |
| Awarded on (170) | تاريخ الترسية / Awarded on | 2 lines: Hijri «28 جمادى الآخرة 1448» / Gregorian «15 Dec 2026» | `rfqs.awardedAt` via `dateTwin()` (Gregorian in the locale: AR «8 ديسمبر 2026»; Figma prints the EN form in AR, see 3.C) | hidden |
| Purchase order (130) | أمر الشراء / Purchase order | Badge **Success** Soft with the PO id «PO-1448-121» | `rfqs.poId`, LTR `<bdi>`. Propose: the badge is a link → `/purchase-orders/[poId]`; tone could follow the PO status — keep Success as drawn | shown |
| Saved (120) | وفّرت / Saved | Price `text-success` «380 ر.س» / "SAR 380" | saving of the awarded offer, whole riyals | hidden |
| Actions (48) | — | Icon Button Ghost sm `more` | propose: «شوف المقارنة» → `/compare/[id]`, «افتح أمر الشراء» → `/purchase-orders/[poId]` | shown |

**(d) Interactions:** tab «بانتظار الترسية» → `67:59`. Rows not wired in Figma → propose row → `/compare/[rfqId]` (read-only awarded comparison). Pagination `?page=`.

---

### 3.3 Comparison (RFQ-1448-058)

**(a) Frames:** AR 1440 `68:1287` (1440×1375) · AR 768 `68:5099` (768×2873) · EN 1440 `69:9400` · EN 768 `69:10391`.

**(b) Layout (1440, `gap-6`)**
1. **Page Header** Desktop: title + subtitle (fill) + actions row `gap-2`: Outline «صدّر المقارنة» then Default «رسّي على الأفضل» (primary rightmost in AR, last in EN; use `ActionGroup`). 768: Mobile Page Header with **only** the round Icon Button Default `tick-circle` (aria «رسّي على الأفضل»); «صدّر المقارنة» is gone at 768 (gap, see 3.D).
2. **Alert** Info, Show description, full width (1120×78; 656×102 at 768).
3. **Offers row**: 3 full-offer cards, `grid grid-cols-3 gap-6 items-stretch` (each 357 wide, 733 high in Figma = the tallest). Logical order = **assistant pick first**, then by total with VAT ascending: Gulf · Al Waha · Al Nukhba. Card = `rounded-xl border bg-card shadow-sm p-6 gap-4 flex flex-col h-full`; a spacer (`flex-1` / `mt-auto` on the totals block) pins Totals + Award button to the bottom so they line up across cards. 768: cards stacked `flex-col gap-6`, 656 wide, height hugs (no spacer effect).
4. **Card / Partial offers**: full width, `p-6 gap-4`: card header (Title + Body sm muted) + table container. 768: table keeps Provider / Coverage / Status.

Offer card anatomy (local composition, 3.D #1), top to bottom, `gap-4`:
- **Card header** row `gap-3`: Titles column (fills, `gap-1`): provider name Title `card-foreground` (wraps; EN needed wrapping) + Rating row `gap-1.5`: `Rating` «★ 4.8» (Label sm, ★ `text-warning`) then Caption muted «126 طلب منفّذ». Tag Badge at the logical **end** (top corner).
- **Unit prices** `gap-2`: heading Label sm «سعر الوحدة قبل الضريبة»; 6 lines `flex justify-between gap-3`: product short name Body sm muted (start) · unit price (end). Cheapest price for that product among **all** offers (full + partial? Figma: only full offers — Al Shifa's saline 9.20 is cheaper than Gulf's 9.25, yet 9.25 is not green and nothing is green on saline… Gulf 9.25 and Nukhba 9.25 tie, neither green) → rule: **green = strictly lowest among the full offers, ties not marked** → Label `text-success`, else Body sm foreground.
- **Terms** `py-3 gap-2 border-y` (Figma: stroke on the frame, 0 side padding): 4 lines label Body sm muted (start) · value Label foreground (end).
- **Totals** box `rounded-lg bg-muted p-3 gap-1.5` (`supply/summary-box.jsx`, but last line is Title, see 3.D #2): before VAT · VAT 15% · total with VAT (Title).
- **Award** Button full width: Default on the assistant pick, Outline on the others; icon start `tick-circle`.

**(c) Elements**

Page header:

| Element | DS → code | Props | Icon | AR | EN | Data / notes |
|---|---|---|---|---|---|---|
| Title | Page Header | Desktop / Mobile | — | مقارنة عروض RFQ-1448-058 | Compare offers · RFQ-1448-058 | `rfqs.id` in `<bdi>`; ICU «مقارنة عروض {id}». Note bidi: AR title ends with an LTR id (fine); EN uses "·" |
| Subtitle | description | — | — | مستهلكات شهر رجب · 6 منتجات · 5 عروض · آخر موعد 3 رجب 1448 | Rajab consumables · 6 products · 5 offers · Offers close 3 Rajab 1448 | `title`, `lines.length`, offers count, `closesAt` Hijri |
| Secondary (1440) | Button | Outline / default, icon start | `export` | صدّر المقارنة | Export comparison | not wired; propose Excel/PDF of the three cards + partial table |
| Primary | Button | Default / default, icon start | `tick-circle` | رسّي على الأفضل | Award the best | → Award dialog for the assistant pick (`?award=<pickOfferId>`). Hidden once the RFQ is awarded (toast frame shows only the secondary) |
| 768 primary | Icon Button | Default / Round / default | `tick-circle` | aria «رسّي على الأفضل» | "Award the best" | → `68:5660` |

Assistant alert (Alert `ui/alert.jsx`, Info, icon `info-circle`):

| Part | AR | EN | Data |
|---|---|---|---|
| Title | المساعد يقترح ترسّي على مستودع الخليج الطبي | The assistant suggests awarding Gulf Medical Depot | pick provider name |
| Description | أقل إجمالي بين العروض الكاملة (17,089 ر.س مع الضريبة)، أرخص من آخر شراء بـ 792 ر.س، يوصل خلال يومين، وأطول صلاحية لين 11/1449. | Lowest total among full offers (SAR 17,089 with VAT), SAR 792 below your last purchase, delivers in 2 days, and the longest shelf life (to 11/1449). | `{total}` pick total with VAT (whole riyals here), `{saving}` = last-price total − pick net total, `{days}` = `deliveryDays` (ICU: يوم / يومين / 3 أيام), `{expiry}` = pick `expiry` as Hijri `MM/YYYY`. Clauses are conditional: "fastest delivery" and "longest shelf life" only when true (see the pick rule) |

**Assistant pick (derived; propose pure `src/lib/domain/compare.js`, lead-owned → request):**
- `fullOffers` = offers whose lines cover every RFQ line (`covers = lines.length === rfq.lines.length`); partial = the rest.
- `netTotal(offer)` = Σ qty × priceHalalas (`linesTotal`); `grossTotal` = `withVat(net)`.
- `lastPriceTotal(rfq)` = Σ `rfq.lines[].qty × targetPriceHalalas` (seed stores the "last price" there: 15,652.00 for RFQ-058). `saving(offer)` = lastPriceTotal − netTotal (792.00 for Gulf), `savingPct` = saving ÷ lastPriceTotal (5.1%).
- **pick** = full offer with the lowest gross total; tie → shorter `deliveryDays`, then later `expiry`, then higher provider rating. If there are no full offers → no pick (hide the alert and keep all Award buttons Outline; propose copy `pickNone_proposed`).
- Reason flags for the description: `cheapest` (always), `saving > 0`, `fastest` (min deliveryDays among full offers), `longestShelfLife` (max expiry among full offers).
- Per-product cheapest: for each RFQ line, the strictly lowest price among full offers (ties → none).
- Tags (Badge Soft, one per card, priority): pick → Primary «اقتراح المساعد» / "Assistant pick"; else cheapest on ≥ 2 items → Secondary «أرخص في {count} منتجات» («أرخص في منتجين» / "Cheapest on 2 items"); else `paymentTerms = 'cod'` → Secondary «دفع عند الاستلام» / "Pay on delivery"; else no tag. After award: awarded card → Success «رسا عليه» / "Awarded".

Offer card rows (Gulf shown; all three cards follow the same shape):

| Element | AR | EN | Data / format |
|---|---|---|---|
| Provider | مستودع الخليج الطبي | Gulf Medical Depot | `providers.name` |
| Rating + fulfilled | «★ 4.8» · «126 طلب منفّذ» | "★ 4.8" · "126 orders fulfilled" | `providers.rating` (seed 4.6, decision 15 wins), `providers.ordersFulfilled` |
| Prices heading | سعر الوحدة قبل الضريبة | Unit price before VAT | — |
| Price lines (6) | قفازات نيتريل M · 22.40 ر.س / شاش معقم 10×10 · 17.80 ر.س / سرنجات 5 مل · 17.20 ر.س / مسحات كحولية · 11.40 ر.س / لاصق طبي 2.5 سم · 14.90 ر.س / محلول ملحي 500 مل · 9.25 ر.س | Nitrile gloves M · SAR 22.40 / Sterile gauze 10×10 · SAR 17.80 / Syringes 5 ml · SAR 17.20 / Alcohol swabs · SAR 11.40 / Medical tape 2.5 cm · SAR 14.90 / Saline 500 ml · SAR 9.25 | rows in RFQ line order; label = product short name (propose `products.shortName{ar,en}`; Figma uses short forms of the Stock names); price `rfqOffers.lines[].priceHalalas`, 2 decimals. Missing line in a full card can't happen; in partial offers it's the table |
| Nearest expiry | أقرب انتهاء · «11/1449 · بعد 16 شهر» | Nearest expiry · "11/1449 · in 16 months" | `rfqOffers.expiry` → Hijri `MM/YYYY` + months from today (ICU: «بعد شهر / بعد شهرين / بعد 7 أشهر / بعد 13 شهر» / "in 1 month / in 7 months") |
| Delivery | التوصيل · «يومين · 3 رجب 1448» | Delivery · "2 days · 3 Rajab 1448" | `deliveryDays` (ICU «يوم / يومين / 5 أيام») + `deliveryAt` Hijri long |
| Payment | الدفع · «آجل 30 يوم» / «نقد عند الاستلام» | Payment · "Net 30 days" / "Cash on delivery" | `rfqOffers.paymentTerms` (`net-30` / `cod`); map in messages `paymentTerms.*` |
| Covers | يغطي · «6 من 6 منتجات» | Covers · "6 of 6 products" | offer lines ÷ RFQ lines |
| Totals | قبل الضريبة «14,860.00 ر.س» · ضريبة القيمة المضافة 15% «2,229.00 ر.س» · الإجمالي مع الضريبة «17,089.00 ر.س» | Before VAT "SAR 14,860.00" · VAT 15% "SAR 2,229.00" · Total with VAT "SAR 17,089.00" | `totals(net)` from `lib/money.js`; 2 decimals; total in Title |
| Award | رسّي على هالعرض | Award this offer | Default on pick, Outline otherwise, `tick-circle`, full width → `?award=<offerId>` |

Data check (seed): Gulf 14,860.00 / 17,089.00; Al Waha 15,120.00 / 17,388.00; Al Nukhba 15,480.00 / 17,802.00 — qty × price ties exactly.

Partial offers card:

| Element | AR | EN |
|---|---|---|
| Title | عروض جزئية | Partial offers |
| Description | ما تغطي كل المنتجات. تقدر تكمّل الناقص من عرض ثاني أو تطلب تسعير جديد له. | They don’t cover every product. You can fill the gap from another offer or a new RFQ. |

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Provider (400) | المزوّد / Provider | name Label sm «مجمع الشفاء الطبي» + Caption «★ 4.5 · 5 من 6 منتجات» | `providers.name`; `Rating` + coverage | shown (226) |
| Coverage (200) | التغطية / Coverage | 2 lines: «ناقص لاصق طبي» / «أرخص محلول ملحي 9.20 ر.س» ("Missing medical tape" / "Cheapest saline SAR 9.20") | missing = RFQ lines not in the offer («ناقص {items}», names joined with «و» / "and"; Figma shortens to «مسحات ولاصق»); 2nd line = the product where this offer beats every full offer («أرخص {product} {price}»), else «باقي الأسعار قريبة من الأفضل» / "Other prices near the best" (propose: when every price is within 5% of the best) | shown |
| Delivery (170) | التوصيل / Delivery | 2 lines: «4 أيام» / «أقرب انتهاء 05/1449» ("4 days" / "Nearest expiry 05/1449") | `deliveryDays`, `expiry` MM/YYYY | hidden |
| Status (130) | الحالة / Status | Badge Warning Soft «عرض جزئي» / "Partial offer" | — | shown |
| Total with VAT (120) | الإجمالي مع الضريبة / Total with VAT | Price «14,237.00 ر.س» (EN "SAR 14,237") | `withVat(net)` of the partial lines. ⚠ AR shows 2 decimals, EN whole riyals (EN fit fix); use whole riyals in both (list table rule) | hidden |
| Actions (48) | — | Icon Button Ghost sm `more` | not designed. Propose: «رسّي على هالعرض» (award partial → PO for covered lines only; then RFQ stays open for the rest — needs design, see 3.D) and «اطلب تسعير للناقص» → `/rfq/new?from=<rfqId>&missing=<productIds>` | shown |

**(d) Interactions (Figma: 23 links per language)**
- Crumb «مقارنة الأسعار» → Awaiting (`67:59`; 768 `68:3477`) → `/compare`.
- «رسّي على الأفضل» and Gulf's «رسّي على هالعرض» → Award dialog (`68:2073`; 768 `68:5660`). Code: every card's Award button opens the dialog for **its** offer (Figma wires only the pick's).
- Language Switch → EN twin.
- Not wired: Export comparison, partial row ⋯.

**(e) Awarded state of the comparison** (frame `68:2499` / EN `69:12201`; shown whenever `rfqs.status = 'awarded'`):
- Page Header: primary «رسّي على الأفضل» removed; only «صدّر المقارنة».
- Alert → **Success** (`tick-circle`): «رسا الطلب على مستودع الخليج الطبي» / "RFQ awarded to Gulf Medical Depot"; «أنشأنا أمر الشراء PO-1448-126 بـ 17,089.00 ر.س، وبلّغنا باقي المزوّدين.» / "We created purchase order PO-1448-126 for SAR 17,089.00 and told the other providers." (`{po}`, `{total}` 2 decimals). When "tell the others" was unchecked, drop the last clause (propose `awardedDescNoNotify_proposed`).
- Awarded card: tag → Success «رسا عليه» / "Awarded"; button → Default «افتح أمر الشراء» / "Open purchase order", icon `document-text` → `/purchase-orders/[poId]` (not wired in Figma).
- Other cards: tags unchanged, Award buttons Outline **Disabled**.
- Partial table unchanged (row ⋯ actions disabled, propose).

---

### 3.4 Award dialog

**(a) Frames:** AR 1440 `68:2073` (dialog 512×432 centred) · AR 768 `68:5660` · EN 1440 `69:11166` · EN 768 `69:13219`. Background = comparison. Scrim `foreground` 40% → `bg-overlay` (WAVE0 §4.4).

**(b) Layout:** Dialog (`ui/dialog.jsx`, 512, `p-6 gap-5`, `rounded-xl border shadow-lg`). Same at 768 (centred dialog, not a bottom sheet).
- Header `gap-4`: text column (Title + Body sm muted, `gap-1.5`) + close Icon Button Ghost sm `nabdi-x` at the logical end.
- Body `gap-4`: 5 summary lines `flex justify-between gap-3` (label Body sm muted at start, value Label at end; the total value Title) + Notify row (Checkbox + Body sm, `gap-2`). Plain lines, **no** muted box.
- Footer `gap-2`, buttons hug, at the logical end: Outline «إلغاء» then Default «رسّي وأنشئ أمر الشراء» (primary rightmost AR / last EN).

**(c) Elements**

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | DialogTitle (Title) | ترسّي الطلب على مستودع الخليج الطبي؟ | Award this RFQ to Gulf Medical Depot? | `{provider}` |
| Description | DialogDescription | يتحوّل العرض لأمر شراء، ونبلّغ المزوّد على طول. | The offer becomes a purchase order and the provider is notified right away. | — |
| RFQ | line | الطلب · «RFQ-1448-058 · 6 منتجات» | RFQ · "RFQ-1448-058 · 6 products" | id `<bdi>` + lines count |
| Deliver to | line | التوصيل لـ · «فرع النخيل · 3 رجب 1448» | Deliver to · "Al Nakheel branch · 3 Rajab 1448" | `rfqs.branchId` → branch name with «فرع» prefix (EN "… branch"); date = offer `deliveryAt` (the provider's promise, decision 16) |
| Payment | line | الدفع · «آجل 30 يوم» | Payment · "Net 30 days" | offer `paymentTerms` |
| Purchase order | line | أمر الشراء · «PO-1448-126 (جديد)» | Purchase order · "PO-1448-126 (new)" | the PO id that **will** be used: existing PO for this RFQ+provider (decision 6.13) else `nextDocNo(…, 'PO', 1448)`. «(جديد)» only when not yet created; the existing seeded PO-126 still shows «(جديد)» (it's new to the user) |
| Total with VAT | line, value Title | الإجمالي مع الضريبة · «17,089.00 ر.س» | Total with VAT · "SAR 17,089.00" | offer gross total, 2 decimals |
| Notify others | Checkbox (`ui/checkbox.jsx`) Checked by default + label | بلّغ باقي المزوّدين إن الطلب ما رسا عليهم | Tell the other providers their offers weren’t chosen | `notifyOthers` boolean |
| Cancel | Button Outline | إلغاء | Cancel | close → comparison |
| Award | Button Default | رسّي وأنشئ أمر الشراء | Award and create PO | submit; `loading` (Spinner) while posting |

**(d) Interactions:** close / Cancel → comparison (`68:1287`; 768 `68:5099`). Award → Awarded toast frame (`68:2499`) at 1440; at 768 Figma goes to Awaiting `68:3477` (no 768 toast frame) → code: same behaviour at every width = stay on the comparison in its awarded state + toast.

**Flow: comparison → Award dialog → PO created** (`POST /api/actions/compare/award`, body `{ rfqId, offerId, notifyOthers }`, one store lock):
1. **Validate**: RFQ exists, `direction: 'mine'`, status `offers-in` (also allow `sent` with offers); offer belongs to the RFQ, status `received`; user role may buy (Purchasing/Admin). Errors → `notify.error(t('errors.<code>'))`: `rfqNotOpen`, `offerNotFound`, `alreadyAwarded`.
2. **PO (adopt or create)**: find `purchaseOrders` with `rfqId === rfq.id && providerId === offer.providerId` and status not `cancelled` → **adopt** it (seed PO-1448-126 for RFQ-058, PO-1448-124 for RFQ-048, decision 6.13). Else create `{ id: nextDocNo(ids,'PO',hijriYear), providerId, rfqId, branchId: rfq.branchId, title: rfq.title, lines: offer.lines.map(({productId,qty,priceHalalas})=>…), status: 'draft', source: 'rfq', paymentTerms: offer.paymentTerms, expectedAt: offer.deliveryAt, approvals: [], history: [{status:'draft', at, byUserId}], createdBy, createdAt: at, receiptIds: [] }`, then `status = next(po, 'submit', { thresholds })` from `src/lib/domain/po-status.js`: gross < `settings.thresholds.autoApprovePoUnderHalalas` (20,000.00) → `approved` (+ approval `{userId, at, decision:'approved'}`, history row); else `pending-approval` (+ the finance manager's pending approval, as PO-124). Figma: 17,089.00 → approved, which the PO module shows as «بانتظار قبول المزوّد» (approved, waiting for the provider).
3. **rfqOffers**: chosen offer `status: 'awarded'`; every other offer of the RFQ `status: 'declined'`.
4. **rfqs**: `status: 'awarded'`, `awardedOfferId`, `poId`, `awardedAt: at`.
5. **Notify others** (if checked): mocked outbound message per declined provider (log + `notifications`/outbox entry, "never app-only" rule); nothing visible besides the alert clause.
6. **Response** `{ poId, status }` → client: `notify.success` toast, `router.replace('/compare/<rfqId>')` (drops `?award`) + `router.refresh()`.
7. The RFQ leaves the Awaiting tab and appears first on Awarded; Awaiting KPIs recompute. Sidebar counts unaffected (RFQ count = incoming awaiting my offer).
- Award when the PO is `pending-approval`: toast title switches to `toastPendingTitle_proposed` («رسا الطلب، وأمر الشراء ينتظر الاعتماد» / "RFQ awarded, the PO is waiting for approval") and the alert description to `awardedDescPending_proposed`; the toast action still opens the PO.

### 3.5 Awarded toast

**(a) Frames:** AR 1440 `68:2499` · EN 1440 `69:12201`. Toast (`ui/sonner.jsx` via `nabdi/notify.js` `notify.success`), Tone Success, Show description + action, 360×76, bottom-left in AR (x 24) / bottom-right in EN.

| Part | AR | EN | Data |
|---|---|---|---|
| Title | رسا الطلب وانرسل أمر الشراء | RFQ awarded, purchase order sent | — |
| Description | PO-1448-126 · مستودع الخليج الطبي | PO-1448-126 · Gulf Medical Depot | `{po} · {provider}` (id `<bdi>`) |
| Action | Button Outline sm «افتحه» | "Open" | → `/purchase-orders/[poId]` (not wired in Figma) |

---

### 3.6 States (1440 designed; at 768 stack the same blocks: `grid-cols-2` skeletons, full-width cards)

| State | Frames AR / EN | Layout | Copy AR / EN | Action |
|---|---|---|---|---|
| Loading | `68:5866` / `69:14043` | Page top (tabs + Export) → 4 Skeleton Card 262×150 `gap-6` → Skeleton 1120×48 (filter bar) → Skeleton 1120×560 (table). `ui/skeleton.jsx`; reuse `dashboard/states.jsx` `KpiSkeleton` pattern / `stock/stock-states.jsx` `StockLoading` | — | — |
| Empty (no RFQ has offers) | `68:6010` / `69:14752` | Page top **without Export** → card `p-6` 1120×416, Empty (`ui/empty.jsx`) centred 640 wide, icon `arrow-swap-horizontal` in a `bg-primary-soft` circle | «ما فيه عروض تقارنها للحين» / "No offers to compare yet"; «أول ما توصلك عروض على طلبات التسعير، تلقاها هنا جنب بعض عشان ترسّي على الأفضل.» / "As soon as offers arrive on your RFQs, they show up here side by side so you can award the best." | Button Default «افتح طلبات التسعير» / "Open RFQs" → `/rfq` (not wired) |
| Error | `68:6152` / `69:15463` | Page top → Error row `flex gap-4 items-center`: Alert Destructive (`info-circle`, fills) + Outline «حاول مرة ثانية» (`refresh`) at the logical end → 4 Skeleton stats → Skeleton 1120×560 | «ما قدرنا نحمّل العروض» / "We couldn’t load the offers"; «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» / "Something went wrong with the connection. Try again, and contact support if it keeps happening." | «حاول مرة ثانية» / "Try again" → `router.refresh()` (Figma → `67:59`) |

Not designed (proposed, `_proposed` keys):
- Awarded tab empty: «ما رسّيت على أي طلب للحين» / "You haven’t awarded any RFQ yet".
- Filtered empty: «ما لقينا طلبات تطابق بحثك» / "No RFQs match your search" + «مسح الفلاتر».
- Comparison with 0 offers (e.g. RFQ-056 sent): Empty «ما وصلت عروض على هالطلب للحين» / "No offers on this RFQ yet" + «شوف الطلب» → `/rfq/[id]`.
- Comparison for an unknown id → `notFound()`.
- Comparison loading: Page Header + Skeleton 1120×78 + 3 Skeleton cards 357×733 + Skeleton 1120×284.

---

### 3.D DS gaps (Compare)

| # | Item | Kind | What builders do |
|---|---|---|---|
| 1 | **Offer comparison card** (provider + rating + tag, price lines with green cheapest, terms list with border-y, totals box, full-width CTA, pinned bottom) — no DS set; Offer Card (36:235) is a marketplace deal card | Compose (local) | `src/components/compare/offer-card.jsx` from Card + Badge + `supply/rating.jsx` + Separator-like `border-y` + `supply/summary-box.jsx` + Button; `h-full flex flex-col`, totals `mt-auto` |
| 2 | Totals box: `p-3 gap-1.5`, last line in **Title** style (bigger total) — `SummaryBox` only has `py-3 px-4 gap-2` Label values | Small gap | Request (lead): `SummaryBox` line option `emphasis: 'total'` (Title) + `size="sm"` padding; or a `children` slot |
| 3 | Plain label/value "line list" (card Terms, dialog body) | Compose | `<dl>` rows `flex justify-between`; same as WAVE2 summary pattern without background |
| 4 | Period preset in the Date Field slot («آخر 90 يوم») | Rule break (known WAVE2 #6) | Select of presets |
| 5 | Fixed Table Row columns (400/200/170/130/120/48) and two-line cells; layer names still "Col / Patient", "Col / Doctor" | Known (WAVE0 §6.2) | `DataTable` column API + `hideBelow` |
| 6 | 768 Mobile Page Header drops «صدّر المقارنة» | Known (WAVE2 #7) | `supply/action-row.jsx` at page end, or omit |
| 7 | Partial-offer award / "request the missing items" flow, row ⋯ menus, Export list/comparison, mobile filters sheet, Awarded-tab row target | Not designed | DS Dropdown Menu / Sheet; `_proposed` copy |
| 8 | Badge used as a **link** (PO id badge on Awarded) | Gap | Badge inside `<Link>` with focus ring, or plain link text |
| 9 | Stat Card with a **text** value («مستودع الخليج») overflowing (EN shortened to "Gulf Medical") | Gap | `providers.shortName` or `truncate` + `title` |
| 10 | Dialog / Scrim detached; scrim `foreground/40` | Known | `ui/dialog.jsx`, `bg-overlay` |
| 11 | Disabled Outline buttons on non-awarded cards (only Disabled state used in Compare) | OK | `disabled` prop |

### 3.C Copy-rule and consistency problems (Compare) — report only

**Copy rules**
- Tab «تمت الترسية» uses the formal «تم …» (rule: never «تم»). Same root in KPI «تمت ترسيتها». Suggest «رسّيت عليها» for the tab and «رسّيتها» / «طلبات رسّيتها» for the KPI. EN unaffected.
- «أنشأنا أمر الشراء …» and «وانرسل أمر الشراء» are fine (Saudi). «حاول مرة ثانية» (Error button) vs Stock «جرّب مرة ثانية» — pick one across modules (Stock and the Error description itself use «جرّب»).
- «يغطي», «أرخص في منتجين», «لو رسّيت على الأفضل»: Saudi, OK. «التوصيل لـ» reads awkwardly; suggest «يوصل لـ» or «مكان التوصيل».
- No ghost text buttons; no gold anywhere (rating ★ is `warning` amber, correct). Tags use Primary / Secondary / Success soft; fine.
- LRM marks: «‎8.4%‎» in AR KPIs and leaked into EN ("‎8.4%‎"); «ضريبة القيمة المضافة ‎15%‎» in AR. In code: `formatPercent` + `<bdi>`, never literal marks in messages.
- EN loses meaning/formatting: KPI "Saved" for «وفّرت» (fine); "Gulf Medical" vs full name; partial totals "SAR 14,237" whole riyals while AR shows «14,237.00 ر.س» — use one format (whole riyals in tables).
- Awarded tab "Awarded on" shows the Gregorian twin in English month form inside the AR frame («15 Dec 2026»); `dateTwin('ar')` gives Arabic months — follow the convention, not the frame.
- Badge tones on KPIs: positive deltas («+1.2%», «+8%», «+5») are Secondary, not Success, unlike RFQ/Stock KPIs. Keep as drawn or align to the Stat Card rule (tone follows meaning) — design chat.
- Breadcrumb has no tab level on Awarded (Stock/Dashboard add one). Decide per module; proposal keeps Figma.

**Figma vs DATA_MODEL (data wins)**
- «صيدلية الدواء الأول» / "Al Dawaa Al Awal Pharmacy" (partial offer) → **صيدلية الياسمين الأولى / Al Yasmeen Al Oula Pharmacy** (`prv-al-yasmeen`, §3.17).
- Ratings: Figma Gulf ★4.8 / Al Waha ★4.6; seed (decision 15, Providers wins) Gulf **4.6**, Al Waha **4.7**. The Awarded table follows the seed too.
- Awarded row RFQ-1448-044 → Figma PO-1448-109; seed `poId` **PO-1448-107** (decision 6.8).
- Awarded dates: Figma 28 Jumada II = "15 Dec 2026" etc. are wrong twins; seed `awardedAt` 2026-12-08 (= 28 Jumada II). Render from data.
- Awaiting count: Figma 4 (058, 057, 050, 048); seed has 7 `offers-in` RFQs (+062, 063, 031: decision 6.14). The tab will list 7; KPIs follow.
- Awaiting row titles: 050 «أدوات تعقيم» (Figma) vs seed «مستلزمات التعقيم»; 048 «أدوية ضغط وسكر» vs seed «مستلزمات الضغط والسكري»; 047 «قفازات وأقنعة» vs seed «قفازات وكمامات». Render seed titles (seed avoids medicines).
- 057 «عرضين … 2,720» + saving 160 and 050 / 048 numbers: derived from seed offers; may differ from Figma.
- Partial offer totals: Al Shifa 14,237 / Al Yasmeen 11,431 are Figma's; derive from seed lines (e.g. Al Yasmeen 4 lines: 200×21.70 + 150×16.40 + 100×15.80 + 240×6.50 = 9,940.00 net → 11,431.00 gross ✓).
- Figma 768 Award → Awaiting tab; 1440 Award → toast on the comparison. Code: one behaviour (stay on the comparison).

### 3.M Messages (`compare.*`)

Placeholders: `{count}`, `{total}` (pre-formatted money), `{amount}`, `{saving}`, `{pct}`, `{days}`, `{months}`, `{date}` (formatted Hijri), `{expiry}` (MM/YYYY), `{id}`, `{po}`, `{provider}`, `{branch}`, `{product}`, `{items}`, `{price}`, `{from}`, `{to}`, `{covered}`, `{all}`, `{rating}`. Ids/money are passed already isolated (`<bdi>` via rich text or formatted strings).

```json
{
  "title": "مقارنة الأسعار",
  "subtitle": "قارن العروض جنب بعض بالسعر والصلاحية والتوصيل والتقييم، ورسّي على الأفضل بضغطة.",
  "crumbs": { "home": "الرئيسية", "compare": "مقارنة الأسعار" },
  "tabs": { "awaiting": "بانتظار الترسية", "awarded": "تمت الترسية" },
  "actions": {
    "exportList": "صدّر القائمة",
    "exportComparison": "صدّر المقارنة",
    "awardBest": "رسّي على الأفضل",
    "awardThis": "رسّي على هالعرض",
    "openPo": "افتح أمر الشراء",
    "clearFilters": "مسح الفلاتر",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "tryAgain": "حاول مرة ثانية",
    "openRfqs": "افتح طلبات التسعير",
    "viewComparison_proposed": "شوف المقارنة",
    "viewRfq_proposed": "شوف الطلب",
    "compareOffers_proposed": "قارن العروض",
    "requestMissing_proposed": "اطلب تسعير للناقص"
  },
  "kpi": {
    "awaiting": "بانتظار الترسية",
    "pastDeadline": "{count, plural, one {طلب واحد انتهت مهلته} other {# انتهت مهلتها}}",
    "expectedSaving": "التوفير المتوقع",
    "ifAwardBest": "لو رسّيت على الأفضل",
    "averageSaving": "متوسط التوفير",
    "last90Days": "آخر 90 يوم",
    "timeToAward": "وقت الترسية",
    "timeToAwardValue": "{days} يوم",
    "fromFirstOffer": "من وصول أول عرض",
    "awarded": "تمت ترسيتها",
    "saved": "وفّرت",
    "vsLastPrice": "مقارنة بآخر سعر شراء",
    "topProvider": "أكثر مزوّد رسّيت عليه",
    "topProviderCaption": "{count} من {total} طلب"
  },
  "filters": {
    "search": "دوّر برقم الطلب أو المنتج",
    "allBranches": "كل الفروع",
    "allStatuses": "كل الحالات",
    "period": { "30d": "آخر 30 يوم", "90d": "آخر 90 يوم", "year_proposed": "هالسنة", "all_proposed": "الكل" },
    "results": "{count, plural, zero {ما فيه طلبات} one {طلب واحد} two {طلبين} few {# طلبات} many {# طلب} other {# طلب}}"
  },
  "table": {
    "rfq": "الطلب",
    "offers": "العروض",
    "offersClose": "آخر موعد",
    "status": "الحالة",
    "expectedSaving": "التوفير المتوقع",
    "awardedTo": "رسا على",
    "awardedOn": "تاريخ الترسية",
    "purchaseOrder": "أمر الشراء",
    "saved": "وفّرت",
    "provider": "المزوّد",
    "coverage": "التغطية",
    "delivery": "التوصيل",
    "totalWithVat": "الإجمالي مع الضريبة",
    "rfqCaption": "{title} · {count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}}",
    "offersCount": "{count, plural, zero {لا عروض} one {عرض واحد} two {عرضين} few {# عروض} many {# عرض} other {# عرض}}",
    "bestTotal": "أفضل إجمالي {amount}",
    "daysLeft": "{days, plural, zero {آخر يوم} one {باقي يوم} two {باقي يومين} few {باقي # أيام} many {باقي # يوم} other {باقي # يوم}}",
    "deadlinePassed": "انتهت المهلة",
    "ofOffers": "· من {count, plural, one {عرض واحد} two {عرضين} few {# عروض} many {# عرض} other {# عرض}}",
    "coveredOf": "· {covered} من {all} منتجات",
    "missing": "ناقص {items}",
    "cheapestItem": "أرخص {product} {price}",
    "otherPricesNear": "باقي الأسعار قريبة من الأفضل",
    "nearestExpiry": "أقرب انتهاء {expiry}",
    "showing": "عرض {from} إلى {to} من {total, plural, one {طلب واحد} two {طلبين} few {# طلبات} many {# طلب} other {# طلب}}",
    "rowMenu": "خيارات الطلب"
  },
  "status": {
    "ready": "جاهز للمقارنة",
    "deadlinePassed": "انتهت المهلة",
    "partial": "عرض جزئي"
  },
  "detail": {
    "title": "مقارنة عروض {id}",
    "subtitle": "{title} · {products, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}} · {offers, plural, one {عرض واحد} two {عرضين} few {# عروض} many {# عرض} other {# عرض}} · آخر موعد {date}",
    "pickTitle": "المساعد يقترح ترسّي على {provider}",
    "pickDesc": "أقل إجمالي بين العروض الكاملة ({total} مع الضريبة)، أرخص من آخر شراء بـ {saving}، يوصل خلال {days, plural, one {يوم} two {يومين} few {# أيام} many {# يوم} other {# يوم}}، وأطول صلاحية لين {expiry}.",
    "pickNone_proposed": "ما فيه عرض يغطي كل المنتجات، قارن العروض الجزئية تحت.",
    "awardedTitle": "رسا الطلب على {provider}",
    "awardedDesc": "أنشأنا أمر الشراء {po} بـ {total}، وبلّغنا باقي المزوّدين.",
    "awardedDescNoNotify_proposed": "أنشأنا أمر الشراء {po} بـ {total}.",
    "awardedDescPending_proposed": "أنشأنا أمر الشراء {po} بـ {total}، وينتظر الاعتماد لأنه فوق الحد.",
    "tagPick": "اقتراح المساعد",
    "tagCheapestOn": "أرخص في {count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}}",
    "tagPayOnDelivery": "دفع عند الاستلام",
    "tagAwarded": "رسا عليه",
    "ordersFulfilled": "{count} طلب منفّذ",
    "unitPriceBeforeVat": "سعر الوحدة قبل الضريبة",
    "nearestExpiry": "أقرب انتهاء",
    "expiryValue": "{expiry} · بعد {months, plural, one {شهر} two {شهرين} few {# أشهر} many {# شهر} other {# شهر}}",
    "delivery": "التوصيل",
    "deliveryValue": "{days, plural, one {يوم} two {يومين} few {# أيام} many {# يوم} other {# يوم}} · {date}",
    "payment": "الدفع",
    "covers": "يغطي",
    "coversValue": "{covered} من {all} منتجات",
    "beforeVat": "قبل الضريبة",
    "vat": "ضريبة القيمة المضافة {pct}",
    "totalWithVat": "الإجمالي مع الضريبة",
    "partialTitle": "عروض جزئية",
    "partialDesc": "ما تغطي كل المنتجات. تقدر تكمّل الناقص من عرض ثاني أو تطلب تسعير جديد له.",
    "noOffersTitle_proposed": "ما وصلت عروض على هالطلب للحين",
    "noOffersDesc_proposed": "أول ما يرد المزوّدين بتلقى عروضهم هنا."
  },
  "paymentTerms": {
    "net-30": "آجل 30 يوم",
    "net-15_proposed": "آجل 15 يوم",
    "net-60_proposed": "آجل 60 يوم",
    "cod": "نقد عند الاستلام",
    "prepaid_proposed": "دفع مقدّم"
  },
  "award": {
    "title": "ترسّي الطلب على {provider}؟",
    "description": "يتحوّل العرض لأمر شراء، ونبلّغ المزوّد على طول.",
    "rfq": "الطلب",
    "rfqValue": "{id} · {count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}}",
    "deliverTo": "التوصيل لـ",
    "deliverToValue": "{branch} · {date}",
    "payment": "الدفع",
    "purchaseOrder": "أمر الشراء",
    "poNew": "{po} (جديد)",
    "totalWithVat": "الإجمالي مع الضريبة",
    "notifyOthers": "بلّغ باقي المزوّدين إن الطلب ما رسا عليهم",
    "cancel": "إلغاء",
    "confirm": "رسّي وأنشئ أمر الشراء",
    "close": "إغلاق"
  },
  "toast": {
    "awardedTitle": "رسا الطلب وانرسل أمر الشراء",
    "awardedDesc": "{po} · {provider}",
    "open": "افتحه",
    "pendingTitle_proposed": "رسا الطلب، وأمر الشراء ينتظر الاعتماد"
  },
  "errors": {
    "rfqNotOpen_proposed": "هالطلب ما عاد مفتوح للترسية.",
    "offerNotFound_proposed": "ما لقينا هالعرض، حدّث الصفحة وجرّب مرة ثانية.",
    "alreadyAwarded_proposed": "هالطلب رسّيته من قبل."
  },
  "states": {
    "emptyTitle": "ما فيه عروض تقارنها للحين",
    "emptyDesc": "أول ما توصلك عروض على طلبات التسعير، تلقاها هنا جنب بعض عشان ترسّي على الأفضل.",
    "errorTitle": "ما قدرنا نحمّل العروض",
    "errorDesc": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.",
    "awardedEmptyTitle_proposed": "ما رسّيت على أي طلب للحين",
    "awardedEmptyDesc_proposed": "أول ما ترسّي على عرض، تلقى الطلب وأمر الشراء هنا.",
    "noResultsTitle_proposed": "ما لقينا طلبات تطابق بحثك"
  }
}
```

```json
{
  "title": "Compare prices",
  "subtitle": "Compare offers side by side on price, shelf life, delivery and rating, then award the best in one click.",
  "crumbs": { "home": "Home", "compare": "Compare prices" },
  "tabs": { "awaiting": "Awaiting award", "awarded": "Awarded" },
  "actions": {
    "exportList": "Export list",
    "exportComparison": "Export comparison",
    "awardBest": "Award the best",
    "awardThis": "Award this offer",
    "openPo": "Open purchase order",
    "clearFilters": "Clear filters",
    "filters": "Filters",
    "more": "More options",
    "tryAgain": "Try again",
    "openRfqs": "Open RFQs",
    "viewComparison_proposed": "View comparison",
    "viewRfq_proposed": "View RFQ",
    "compareOffers_proposed": "Compare offers",
    "requestMissing_proposed": "Request quotes for the missing items"
  },
  "kpi": {
    "awaiting": "Awaiting award",
    "pastDeadline": "{count} past the deadline",
    "expectedSaving": "Expected saving",
    "ifAwardBest": "If you award the best",
    "averageSaving": "Average saving",
    "last90Days": "Last 90 days",
    "timeToAward": "Time to award",
    "timeToAwardValue": "{days} days",
    "fromFirstOffer": "From the first offer",
    "awarded": "Awarded",
    "saved": "Saved",
    "vsLastPrice": "Versus the last purchase price",
    "topProvider": "Top awarded provider",
    "topProviderCaption": "{count} of {total} RFQs"
  },
  "filters": {
    "search": "Search by RFQ number or product",
    "allBranches": "All branches",
    "allStatuses": "All statuses",
    "period": { "30d": "Last 30 days", "90d": "Last 90 days", "year_proposed": "This year", "all_proposed": "All time" },
    "results": "{count, plural, =0 {No RFQs} one {# RFQ} other {# RFQs}}"
  },
  "table": {
    "rfq": "RFQ",
    "offers": "Offers",
    "offersClose": "Offers close",
    "status": "Status",
    "expectedSaving": "Expected saving",
    "awardedTo": "Awarded to",
    "awardedOn": "Awarded on",
    "purchaseOrder": "Purchase order",
    "saved": "Saved",
    "provider": "Provider",
    "coverage": "Coverage",
    "delivery": "Delivery",
    "totalWithVat": "Total with VAT",
    "rfqCaption": "{title} · {count, plural, one {# product} other {# products}}",
    "offersCount": "{count, plural, =0 {No offers} one {# offer} other {# offers}}",
    "bestTotal": "Best total {amount}",
    "daysLeft": "{days, plural, =0 {Last day} one {# day left} other {# days left}}",
    "deadlinePassed": "Deadline passed",
    "ofOffers": "· of {count, plural, one {# offer} other {# offers}}",
    "coveredOf": "· {covered} of {all} products",
    "missing": "Missing {items}",
    "cheapestItem": "Cheapest {product} {price}",
    "otherPricesNear": "Other prices near the best",
    "nearestExpiry": "Nearest expiry {expiry}",
    "showing": "Showing {from} to {to} of {total, plural, one {# RFQ} other {# RFQs}}",
    "rowMenu": "RFQ options"
  },
  "status": {
    "ready": "Ready to compare",
    "deadlinePassed": "Deadline passed",
    "partial": "Partial offer"
  },
  "detail": {
    "title": "Compare offers · {id}",
    "subtitle": "{title} · {products, plural, one {# product} other {# products}} · {offers, plural, one {# offer} other {# offers}} · Offers close {date}",
    "pickTitle": "The assistant suggests awarding {provider}",
    "pickDesc": "Lowest total among full offers ({total} with VAT), {saving} below your last purchase, delivers in {days, plural, one {# day} other {# days}}, and the longest shelf life (to {expiry}).",
    "pickNone_proposed": "No offer covers every product. Compare the partial offers below.",
    "awardedTitle": "RFQ awarded to {provider}",
    "awardedDesc": "We created purchase order {po} for {total} and told the other providers.",
    "awardedDescNoNotify_proposed": "We created purchase order {po} for {total}.",
    "awardedDescPending_proposed": "We created purchase order {po} for {total}. It needs approval because it is over the limit.",
    "tagPick": "Assistant pick",
    "tagCheapestOn": "Cheapest on {count, plural, one {# item} other {# items}}",
    "tagPayOnDelivery": "Pay on delivery",
    "tagAwarded": "Awarded",
    "ordersFulfilled": "{count} orders fulfilled",
    "unitPriceBeforeVat": "Unit price before VAT",
    "nearestExpiry": "Nearest expiry",
    "expiryValue": "{expiry} · in {months, plural, one {# month} other {# months}}",
    "delivery": "Delivery",
    "deliveryValue": "{days, plural, one {# day} other {# days}} · {date}",
    "payment": "Payment",
    "covers": "Covers",
    "coversValue": "{covered} of {all} products",
    "beforeVat": "Before VAT",
    "vat": "VAT {pct}",
    "totalWithVat": "Total with VAT",
    "partialTitle": "Partial offers",
    "partialDesc": "They don’t cover every product. You can fill the gap from another offer or a new RFQ.",
    "noOffersTitle_proposed": "No offers on this RFQ yet",
    "noOffersDesc_proposed": "As soon as providers reply, their offers show up here."
  },
  "paymentTerms": {
    "net-30": "Net 30 days",
    "net-15_proposed": "Net 15 days",
    "net-60_proposed": "Net 60 days",
    "cod": "Cash on delivery",
    "prepaid_proposed": "Paid in advance"
  },
  "award": {
    "title": "Award this RFQ to {provider}?",
    "description": "The offer becomes a purchase order and the provider is notified right away.",
    "rfq": "RFQ",
    "rfqValue": "{id} · {count, plural, one {# product} other {# products}}",
    "deliverTo": "Deliver to",
    "deliverToValue": "{branch} · {date}",
    "payment": "Payment",
    "purchaseOrder": "Purchase order",
    "poNew": "{po} (new)",
    "totalWithVat": "Total with VAT",
    "notifyOthers": "Tell the other providers their offers weren’t chosen",
    "cancel": "Cancel",
    "confirm": "Award and create PO",
    "close": "Close"
  },
  "toast": {
    "awardedTitle": "RFQ awarded, purchase order sent",
    "awardedDesc": "{po} · {provider}",
    "open": "Open",
    "pendingTitle_proposed": "RFQ awarded, the PO is waiting for approval"
  },
  "errors": {
    "rfqNotOpen_proposed": "This RFQ is no longer open for award.",
    "offerNotFound_proposed": "We couldn’t find this offer. Refresh the page and try again.",
    "alreadyAwarded_proposed": "You already awarded this RFQ."
  },
  "states": {
    "emptyTitle": "No offers to compare yet",
    "emptyDesc": "As soon as offers arrive on your RFQs, they show up here side by side so you can award the best.",
    "errorTitle": "We couldn’t load the offers",
    "errorDesc": "Something went wrong with the connection. Try again, and contact support if it keeps happening.",
    "awardedEmptyTitle_proposed": "You haven’t awarded any RFQ yet",
    "awardedEmptyDesc_proposed": "Once you award an offer, the RFQ and its purchase order show up here.",
    "noResultsTitle_proposed": "No RFQs match your search"
  }
}
```

Notes on the blocks: `kpi.timeToAwardValue` takes a pre-formatted decimal (`1.5`); AR keeps «يوم» for decimals (Figma «1.5 يوم»). Branch names for `award.deliverToValue` come from `org.branches[].name` plus «فرع» / "branch" (propose `org.branches[].label{ar,en}` = «فرع النخيل» / "Al Nakheel branch"). `detail.vat` gets `{pct}` = formatted «15%».

### 3.X Contracts and notes

**Cross-module contracts**
- **Award → PO** (`POST /api/actions/compare/award`): adopts the existing PO for (rfqId, providerId) if any (decision 6.13: PO-1448-126 / RFQ-058, PO-1448-124 / RFQ-048), else creates one with `source: 'rfq'`, `rfqId`, offer lines/terms, `expectedAt = offer.deliveryAt`, status via `po-status.js` `next(po,'submit',{thresholds})` (approved under 20,000.00 gross, else pending-approval with the finance manager's pending approval). PO module must show `approved` as «بانتظار قبول المزوّد» and `source: 'rfq'` with the RFQ id.
- **RFQ status**: award sets `rfqs.status='awarded'`, `awardedOfferId`, `poId`, `awardedAt`; offers `awarded` / `declined`. The RFQ module's My RFQs list shows «ترسية» + PO id from these fields; RFQ detail «قارن العروض» → `/compare/[rfqId]`.
- **PO detail link**: «افتح أمر الشراء» and toast «افتحه» → `/purchase-orders/[poId]`; Awarded tab PO badge → same.
- **Dashboard**: `/compare?rfq=<id>` → redirect to `/compare/<id>` (or change `LINKS.compare`). Empty → `/rfq`. Partial «اطلب تسعير للناقص» → `/rfq/new?from=<rfqId>&missing=…` (RFQ New must accept it; proposal).
- Lead-owned requests: `src/lib/domain/compare.js` (fullOffers, netTotal, saving, pick, cheapestPerProduct, tags) with unit tests; `SummaryBox` total-line emphasis; optional `products.shortName`, `providers.shortName`, `org.branches[].label`.

**Top DS gaps:** (1) offer comparison card (local composition, pinned totals); (2) SummaryBox total line in Title + compact padding; (3) period preset in Date Field slot / no mobile filters sheet / Export flows undesigned.

**Couldn't read / assumptions:** column widths come from the DS Table Row cells (layer names "Col / Patient / Doctor …"), not per-table design. EN 768 frames not dumped (assumed = AR 768 layout with EN copy). Partial table row ⋯ and Awarded rows have no prototype targets. Toast has no 768 frame. The Filters (3) mobile button target and its count meaning are not designed.

---

## 4. Purchase orders

Figma page `3:8`. Sidebar item **Purchase orders / أوامر الشراء** (`task`) active on every frame. Sections: Main `72:57`, Detail `73:1809`, Approve `73:2600`, States `73:9061`. AR 1440 is the reference; EN and 768 differences are listed per screen.

**Routes (proposal).** Tabs are routes, as in Stock. Figma's header crumb on the tabs is only «الرئيسية › أوامر الشراء» (no tab level, unlike Stock), and the detail adds the PO id («الرئيسية › أوامر الشراء › PO-1448-125»). Sub-routes still win: tabs stay linkable and reloadable, and the crumb's tab level can simply be omitted.

| Screen | Route | Breadcrumb AR / EN (as Figma) |
|---|---|---|
| In progress (default) | `/[locale]/purchase-orders` | الرئيسية › أوامر الشراء / Home › Purchase orders |
| Awaiting approval | `/[locale]/purchase-orders/approval` | same (Figma adds no tab level) |
| Completed | `/[locale]/purchase-orders/completed` | same |
| PO detail | `/[locale]/purchase-orders/[id]` (id = `PO-1448-125`) | الرئيسية › أوامر الشراء › PO-1448-125 / Home › Purchase orders › PO-1448-125 (id in `<bdi>`; `supply/page-crumbs.jsx`) |
| Approve dialog | overlay `?approve=<poId>` on `/purchase-orders/approval` (and on the detail page) | — |
| Approved toast | client toast after the approve action (no URL) | — |

Why `?approve=` and not a route: the dialog sits on top of the Approval list in Figma (`73:2602` background = `72:1384`), closes back to it, and the Dashboard / Notifications can deep-link to it.

**Dashboard links** (`src/components/dashboard/links.js`, lead's file): `LINKS.po(id)` = `/purchase-orders?po=<id>` → the In progress page redirects (`redirect()` from `next/navigation`, server) to `/purchase-orders/<id>`; `LINKS.repeatOrder` = `/purchase-orders?tab=completed` → redirect to `/purchase-orders/completed`. Also honour `?tab=approval` → `/purchase-orders/approval`. Recommend the lead switches `links.js` to the new routes and keeps the redirects for old links.

Shell: `AppShell` (`supply/app-shell.jsx`), Supply Sidebar 1440 / Supply Rail 768, Dashboard Header (`nabdi/dashboard-header.jsx`) with the header search «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders" + ⌘K (hidden at 768). Content `p-8 gap-6` (1440, width 1120), `p-6 gap-6` (768, width 656); inner grids `gap-6` at 1440, `gap-4` at 768.

### 4.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| In progress | `72:59` | `73:6097` | `78:6092` | `78:9845` |
| Awaiting approval | `72:1384` | `73:6783` | `78:7743` | `78:10946` |
| Completed | `72:2162` | `73:7419` | `78:8749` | `78:11711` |
| PO-1448-125 detail | `73:1811` | `73:8082` | `78:12563` | `78:13524` |
| Approve dialog | `73:2602` (dialog 512×554 centred, x 464 y 235) | `73:8616` | `78:14289` | `78:16393` |
| Approved toast | `73:2883` | — | `78:15356` | — |
| Loading | `73:9063` | — | `78:17216` | — |
| Empty | `73:9201` | — | `78:17931` | — |
| Error | `73:9337` | — | `78:18652` | — |

Shared page top (all three tabs, the toast frame and the states):

| Element | DS → code | Props | Icon | AR | EN | Notes |
|---|---|---|---|---|---|---|
| Title | Page Header (`nabdi/page-header.jsx`) | Desktop (Heading 2) / Mobile at 768 (Heading 3) | — | أوامر الشراء | Purchase orders | — |
| Subtitle | Page Header description (Body muted) | — | — | تابع أوامرك من الاعتماد لين توصلك، واستلمها وتأكد إنها مطابقة. | Track your orders from approval until they arrive, then receive them and check they match. | — |
| Secondary (1440 only) | Button (`ui/button.jsx`) | Outline / default, icon start | `export` | صدّر القائمة | Export list | Not wired. Propose: Excel of the current tab with the active filters (Stock uses `document-download` for the same label, see 4.C) |
| Primary | Button | Default / default, icon start | `add` | أمر شراء جديد | New purchase order | Not wired, **no New PO flow designed** (4.D #1). Proposal: DS Dropdown Menu with «اطلب تسعير» → `/rfq/new`, «اشترِ من السوق» → `/marketplace`, «كرر طلب سابق» → `/purchase-orders/completed` (all `_proposed`). Primary rightmost in AR, last in EN (`ActionGroup`) |
| 768 primary | Icon Button | Default / Round / default | `add` | aria «أمر شراء جديد» | "New purchase order" | Mobile Page Header holds only this; Export list is gone at 768 |
| Tabs | Tabs (`ui/tabs.jsx`) | Segmented, 3 tabs, 236×37, at logical start; no counts | — | جارية · بانتظار الاعتماد · مكتملة | In progress · Awaiting approval · Completed | Active = route. Figma: each tab → its twin (1440 ↔ 1440, 768 ↔ 768). Tabs row `justify-start` (no tab-row action) |

Header actions row `gap-2`; Page Header row `gap-4`, actions bottom-aligned (same as Stock §3.0).

**PO status → tab, badge and label** (Badge `ui/badge.jsx`, Style Soft, no icon). One helper, e.g. `poDisplayStatus(po, { userId, limitHalalas, receipts })` in `src/lib/domain/po-status.js` (lead's file: request it).

| Stored status (+ condition) | Tab | Badge variant | AR | EN |
|---|---|---|---|---|
| `draft` | Awaiting approval | Secondary | مسودة | Draft |
| `pending-approval`, total < my limit | Awaiting approval | Warning | بانتظار الاعتماد | Awaiting approval |
| `pending-approval`, total ≥ my limit, my approval still pending | Awaiting approval | Warning | فوق حد الاعتماد | Over the limit |
| `pending-approval`, first approval done, second pending | Awaiting approval | Secondary | بانتظار المدير المالي | Awaiting finance |
| `approved` (sent, provider hasn't accepted) | In progress | Warning | بانتظار قبول المزوّد | Awaiting provider |
| `accepted` | In progress | Secondary | قبلها المزوّد | Accepted |
| `preparing` | In progress | Secondary | قيد التجهيز | Preparing |
| `shipped` | In progress | Primary | في الطريق | On the way |
| `delivered`, every GRN line matched | Completed | Success | مستلم | Received |
| `delivered`, a GRN line short or damaged (`receipts.status = discrepancy`) | Completed | Warning | مستلم بنواقص | Received short |
| `closed` | Completed | Secondary | مقفل | Closed |
| `cancelled` | Completed | Destructive | ملغي | Cancelled |

"My limit" = the current user's `roles.poLimitHalalas`, falling back to `settings.thresholds.autoApprovePoUnderHalalas` (2,000,000 = SAR 20,000, the "Approval limit" KPI). ⚠ Admin (Reem) has no `poLimitHalalas` in the seed while Figma says «حدّك 20,000 ر.س» — see 4.C.

**Stepper mapping** (detail Status card). Figma's 5 stages vs `STEPS` in `po-status.js` (`draft, approved, accepted, preparing, shipped, delivered, closed`):

| Figma stage AR / EN | Done when status is past it | Current when status is |
|---|---|---|
| اعتماد / Approved | `approved` and later | `draft`, `pending-approval` |
| قبول المزوّد / Accepted | `accepted` and later | `approved` |
| تجهيز / Preparing | `shipped` and later | `accepted`, `preparing` |
| شحن / Shipped | `delivered` and later | `shipped` (Figma: PO-125) |
| استلام / Received | `delivered`, `closed` (all 5 done) | — |

`cancelled`: no current step; show the badge only and dim the stepper (proposal). Propose a pure helper `poStage(status)` → 0…5 next to `stepIndex` (draft/closed live in the badge, per DESIGN_LOG).

---

### 4.1 In progress tab

**(a) Frames:** AR 1440 `72:59` · AR 768 `73:6097` · EN 1440 `78:6092` · EN 768 `78:9845`.

**(b) Layout, 1440** (Content `gap-6`):
1. Page top (4.0).
2. **KPIs**: 4 Stat Cards `grid-cols-4 gap-6`, each 262×166. Logical order: Orders in progress · Value in progress · Arriving today · On-time delivery. 768: `grid-cols-2 gap-4` (320×166), rows [Orders in progress, Value in progress], [Arriving today, On-time delivery].
3. **Filter Bar** (`nabdi/filter-bar.jsx`, Desktop 1120×72): logical order Search (Input Group Search, fills = 428, ⌘K) · Branch Select 180 · Period (Date Field slot, 200) · Status Select 160 · «مسح الفلاتر» Outline default `refresh`; results text under it. No chips row. 768: Filter Bar Mobile = Search 612 + Icon Button Outline `filter` + empty chips scroller with edge fade (filters sheet not designed, as Stock).
4. **Card / In progress**: `rounded-xl border bg-card shadow-sm p-6 gap-4` (1120×444; 656 at 768) → table container `rounded-lg border` (1070) + footer row (results text at start, Pagination at end).

**(c) Elements**

KPIs (Stat Card → `nabdi/stat-card.jsx`, all Trend Neutral, badge Secondary Soft, icon tile `primary-soft`):

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Orders in progress | `box` | أوامر جارية / Orders in progress | 7 | «3» | 3 منها في الطريق / 3 of them on the way | count status ∈ {approved, accepted, preparing, shipped}; badge and caption = count `shipped` (seed: 5 and 2) |
| Value in progress | `wallet-money` | قيمة الأوامر الجارية / Value in progress | «86,420 ر.س» / "SAR 86,420" | «7» | مع الضريبة / With VAT | Σ `poTotalWithVat` of those POs, whole riyals; badge = same count as KPI 1 |
| Arriving today | `truck-fast` | توصل اليوم / Arriving today | 2 | «2» | فرع النخيل / Al Nakheel branch | `shipped` (or accepted/preparing) with `expectedAt = settings.today`; caption = the branch name when all share one branch, else «{n} فروع» / "{n} branches" (`_proposed`) |
| On-time delivery | `calendar-tick` | الالتزام بالموعد / On-time delivery | «94%» | «+2%» | آخر 90 يوم / Last 90 days | delivered/closed POs with `deliveredAt` in the last 90 days and `deliveredAt ≤ expectedAt` (end of day) ÷ all of them; badge = delta vs the previous 90 days (`formatPercent`, `<bdi>`) |

Filter Bar:

| Element | DS → code | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | Input Group Search (`nabdi/search-input.jsx`) + ⌘K | دوّر برقم الأمر أو المزوّد | Search by order number or provider | matches `id`, `providers.name.{ar,en}`, `rfqId`; URL `?q=`, debounce 300 ms |
| Branch | Select (`nabdi/responsive-select.jsx`) | كل الفروع | All branches | `org.branches`; `?branch=` |
| Period | ⚠ Date Field slot showing «آخر 90 يوم» / "Last 90 days" | — | — | Use a Select of presets (آخر 30 / 90 يوم، هالسنة) per Wave 2 gap #6; filters on `createdAt`; `?period=90` |
| Status | Select | كل الحالات | All statuses | options = this tab's display statuses (table above) |
| Clear | Button Outline default `refresh` | مسح الفلاتر | Clear filters | resets q, branch, period, status |
| Results | text Body sm muted | {count} أوامر («7 أوامر») | {count} orders | count after filters; AR plural: أمر واحد / أمرين / 3 أوامر / 11 أمر |

Table (`nabdi/data-table.jsx`, Table Row Header + Row; row 60 high). Columns in logical order (Figma column widths, `p-3` cells):

| Col (1440 width) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| PO (400, fills) | أمر الشراء / Purchase order | 2 lines: id Label sm «PO-1448-126» + Caption muted provider «مستودع الخليج الطبي» | `po.id` (`<bdi dir="ltr">`), `providers.name` | shown (226) |
| Products (200) | المنتجات / Products | 2 lines (Body sm): «6 منتجات · 1,030 وحدة» / source «من RFQ-1448-058» | count lines + Σ qty + unit word (see below); source caption by `po.source` | shown (200) |
| Delivery (170) | التوصيل / Delivery | 2 lines: Hijri «3 رجب 1448» / relative «بعد يومين» | `expectedAt` (`dateTwin(...).hijri`); relative from `settings.today` | hidden |
| Status (130) | الحالة / Status | Badge | status table above | shown |
| Total (120) | الإجمالي مع الضريبة / Total with VAT | AR/Price «17,089.00 ر.س» | `poTotalWithVat` | hidden |
| ⋯ (48) | — | Icon Button Ghost sm `more` | row menu (not designed) | shown |

Designed rows (AR / EN): PO-1448-126 · Gulf · «6 منتجات · 1,030 وحدة / من RFQ-1448-058» "6 products · 1,030 units / From RFQ-1448-058" · «3 رجب 1448 / بعد يومين» "3 Rajab 1448 / In 2 days" · بانتظار قبول المزوّد · 17,089.00 | PO-1448-125 · Al Waha · «3 منتجات · 670 وحدة / من السوق» "… / From the marketplace" · «1 رجب 1448 / اليوم» "Today" · في الطريق · 8,452.50 | PO-1448-123 · Gulf · «منتجين · 480 عبوة / إعادة طلب من المساعد» "2 products · 480 bags / Reorder from the assistant" · اليوم · في الطريق · 5,354.40 | PO-1448-121 · Gulf · «5 منتجات · 860 وحدة / من RFQ-1448-052» · «2 رجب 1448 / بكرة» "Tomorrow" · قيد التجهيز · 22,310.00 | PO-1448-119 · Al Shifa · «4 منتجات · 520 وحدة / من السوق» · «5 رجب 1448 / بعد 4 أيام» "In 4 days" · قبلها المزوّد · 11,960.00.

Products cell rules:
- One line → product short name + qty + unit: «قفازات نيتريل M · 200 علبة» / "Nitrile gloves M · 200 boxes" (PO-127). With a PO `title` and > 1 line (PO-124/122) Figma shows «{title} · {n} منتجات» / "{title} · {n} products"; otherwise «{n} منتجات · {qty} وحدة» / "{n} products · {qty} units". Unit word: «وحدة / units» for mixed units, the product unit when all lines share it («480 عبوة» / "480 bags").
- Source caption: `rfq` → «من {rfqId}» / "From {rfqId}" (id is a link proposal → `/rfq/[id]`); `market` → «من السوق» / "From the marketplace" (Approval tab: «من سلة السوق» / "From the marketplace cart" for cart POs); `assistant` → «إعادة طلب من المساعد» / "Reorder from the assistant"; `manual` → none (propose «يدوي» / "Manual").
- Relative day: «اليوم / Today», «بكرة / Tomorrow», «بعد يومين / In 2 days», «بعد {n} أيام / In {n} days»; past → «متأخر {n} يوم» (proposal).

Footer: text «عرض 1 إلى 5 من 7 أوامر» / "Showing 1 to 5 of 7 orders" + Pagination Default (`nabdi/pager.jsx`) «السابق · 1 · 2 · التالي» / "Previous … Next" (EN Previous uses `arrow-left-2`). ⚠ Figma page size is 5 on this tab but 8 elsewhere; use **10** (Stock) and the real count. 768: same Pagination Default (Figma), not Compact.

**(d) Interactions**
- Row → detail. Figma wires only PO-125 (→ `73:1811`, 768 → `73:8082`); code: every row → `/purchase-orders/[id]` (`rowHref`).
- Tabs → `72:1384` / `72:2162` (768: `73:6783` / `73:7419`).
- Row ⋯ (proposal, DS Dropdown Menu via `stock/stock-table.jsx` `RowMenu` pattern): «افتح الأمر» / "Open order"; `shipped` → «استلم الشحنة» / "Receive shipment" → `/receiving/[poId]`; «اطبع الأمر» / "Print order"; `approved`/`accepted`/`preparing` → «ألغِ الأمر» / "Cancel order" (Destructive confirm, not designed). All `_proposed`.
- `RFQ-1448-058` in the source caption → `/rfq/RFQ-1448-058` (proposal, not wired).
- Export, New purchase order, mobile filter button: not wired (4.0).

---

### 4.2 Awaiting approval tab

**(a) Frames:** AR 1440 `72:1384` · AR 768 `73:6783` · EN 1440 `78:7743` · EN 768 `78:10946`.

**(b) Layout:** as 4.1. Table card 1120×312, 3 rows, footer = results text only (no Pagination when one page).

**(c) Elements**

KPIs (logical order; 768 rows [Awaiting your approval, Their value], [Approval limit, Oldest waiting]):

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Awaiting your approval | `timer-1` | بانتظار اعتمادك / Awaiting your approval | 3 | «3» | واحد فوق حد الاعتماد / One over the approval limit | count of this tab's rows (draft + pending-approval); caption = those over my limit: «واحد فوق حد الاعتماد» / «{n} فوق حد الاعتماد» ("{n} over the approval limit"); none → «كلها ضمن حدّك» / "All within your limit" `_proposed` |
| Their value | `wallet-money` | قيمتها / Their value | «34,730 ر.س» / "SAR 34,730" | «3» | مع الضريبة / With VAT | Σ `poTotalWithVat` of those rows |
| Approval limit | `shield-tick` | حد الاعتماد / Approval limit | «20,000 ر.س» / "SAR 20,000" | «—» | للأمر الواحد / Per order | my limit (4.0 note) |
| Oldest waiting | `calendar-tick` | أقدم أمر ينتظر / Oldest waiting | «يومين» / "2 days" | «2» | PO-1448-122 | max days since `createdAt` (or the last `pending-approval` history entry) among `pending-approval` rows; caption = its id (`<bdi>`); value «اليوم / يوم / يومين / {n} أيام» |

Filter Bar: same as 4.1, results «3 أوامر» / "3 orders".

Table: same columns as 4.1. Delivery 2nd line = lead time instead of relative date: «يوصل خلال 3 أيام» / "Delivers in 3 days" (`po.deliveryDays` or `expectedAt − today`). Designed rows: PO-1448-127 Al Waha «قفازات نيتريل M · 200 علبة / إعادة طلب من المساعد» · «8 رجب 1448 / يوصل خلال 3 أيام» · مسودة · 4,968.00 | PO-1448-124 Gulf «أدوية ضغط وسكر · 3 منتجات / من RFQ-1448-048» "BP & diabetes · 3 products / From RFQ-1448-048" · «6 رجب 1448 / يوصل خلال يومين» "Delivers in 2 days" · فوق حد الاعتماد · 26,450.00 | PO-1448-122 «صيدلية الدواء الأول» (⚠ renamed, render `providers.name` = صيدلية الياسمين الأولى / Al Yasmeen Al Oula Pharmacy) «مسحات وشاش · منتجين / من سلة السوق» "Swabs & gauze · 2 products / From the marketplace cart" · «4 رجب 1448 / يوصل خلال يومين» · بانتظار الاعتماد · 3,312.00. Footer «عرض 1 إلى 3 من 3 أوامر» / "Showing 1 to 3 of 3 orders".

**(d) Interactions**
- Row PO-1448-124 → Approve dialog (`73:2602`; 768 `73:8616`). Code: a row I can approve (status `pending-approval` with my approval pending) → `?approve=<id>`; any other row (draft, awaiting finance) → `/purchase-orders/[id]`.
- Draft row (PO-127): no draft editor designed. Proposal: detail page with primary «أرسله للاعتماد» / "Submit for approval" `_proposed` (event `submit`, 4.6).
- Tabs → `72:59` / `72:2162`.

---

### 4.3 Completed tab

**(a) Frames:** AR 1440 `72:2162` · AR 768 `73:7419` · EN 1440 `78:8749` · EN 768 `78:11711`.

**(b) Layout:** as 4.1 (table card 1120×384, 4 rows, Pagination «… 11»).

**(c) Elements**

KPIs (logical; 768 rows [Completed orders, Purchases value], [Arrived on time, With receiving notes]):

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Completed orders | `tick-circle` | أوامر مكتملة / Completed orders | 42 | «+6» | آخر 90 يوم / Last 90 days | count delivered + closed + cancelled with their end date in the last 90 days; badge = delta vs previous 90 days |
| Purchases value | `wallet-money` | قيمة المشتريات / Purchases value | «318,640 ر.س» / "SAR 318,640" | «+9%» | مع الضريبة / With VAT | Σ `poTotalWithVat` of delivered + closed (exclude cancelled); badge delta % |
| Arrived on time | `calendar-tick` | وصلت بموعدها / Arrived on time | «94%» | «+2%» | 40 من 42 أمر / 40 of 42 orders | on-time ÷ delivered + closed; caption «{on} من {all} أمر» / "{on} of {all} orders" |
| With receiving notes | `danger` | فيها ملاحظات استلام / With receiving notes | 3 | «3» | نواقص أو تالف / Shortages or damage | POs whose receipts have `status = discrepancy` |

Table: same columns. Delivery 2nd line = punctuality: «بموعده» / "On time", «متأخر يوم» / "1 day late" («متأخر {n} أيام» / "{n} days late"), cancelled «—». Products 2nd line = outcome: «سند GRN-1448-091» / "Receipt GRN-1448-091" (`receiptIds[0]`), «ناقص 20 علبة كمامات» / "20 mask boxes short" (from the GRN issue line), «الفاتورة مدفوعة» / "Invoice paid" (closed, `invoices.status = paid`), «ألغاه المزوّد: نفدت الكمية» / "Provider cancelled: no stock" (`po.cancelReason`; ⚠ seed text «المزوّد ألغاه: ما عنده مخزون» differs — Figma wording should win, 4.C). Designed rows: PO-118 Gulf مستلم 15,640.00 · PO-116 Al Waha مستلم بنواقص 7,820.00 · PO-112 Al Shifa مقفل 9,215.75 · PO-110 Al Nukhba ملغي 4,140.00. Footer «عرض 1 إلى 4 من 42 أمر» / "Showing 1 to 4 of 42 orders".

**(d) Interactions:** rows not wired in Figma → `/purchase-orders/[id]`. GRN id → `/receiving/receipts?q=GRN-1448-091` (proposal); «الفاتورة مدفوعة» → `/invoices/...` (proposal). Row ⋯ proposal: «افتح الأمر», «كرر الطلب» / "Repeat order" (Dashboard "Repeat a past order"; flow not designed), «اطبع الأمر».

---

### 4.4 PO detail (PO-1448-125)

**(a) Frames:** AR 1440 `73:1811` · AR 768 `73:8082` · EN 1440 `78:12563` · EN 768 `78:13524`.

**(b) Layout, 1440** (Content `gap-6`):
1. Page Header: title «‏PO-1448-125 · شركة الواحة للمستلزمات» (leading RLM in Figma; in code render `<bdi>{id}</bdi> · {provider}`), subtitle, actions.
2. **Card / Status** (1120×188, `p-6 gap-5`): header row (Titles fill + Badge at logical end, `gap-3`), then the Stepper (1070×62).
3. **Card / Items** (1120×344, `p-6 gap-4`): titles + table container.
4. **Columns**: 3 cards `grid-cols-3 gap-6`, **equal height** (486; `items-stretch`, each `h-full flex flex-col`, a `flex-1` spacer pins the bottom block). Logical order: Order history · Provider · Delivery & payment. Each card `p-6 gap-3`.

**768:** Page Header Mobile (title Heading 3; one round primary `tick-circle` = Receive shipment; Print order gone). Status card full width (stepper keeps 5 steps horizontal, connectors 104). Items table: Product 226 · «الكمية والتشغيلة» / "Quantity & batch" 200 (2 lines «250 علبة» / «B-2612-0318 · تنتهي 08/1449», EN "250 boxes" / "B-2612-0318 · Exp. 08/1449") · Status 130 · ⋯ 48 (price, batch, total columns merged/hidden). The three cards stack full width (`gap-6`), heights hug, in this order: **Delivery & payment → Provider → Order history** (reverse of 1440 logical order; use `order-*` at `<lg` or render the 768 order with `flex-col-reverse`).

**(c) Elements**

Page Header:

| Element | DS → code | Props | Icon | AR | EN | Data / notes |
|---|---|---|---|---|---|---|
| Title | Page Header | Desktop / Mobile | — | ‏PO-1448-125 · شركة الواحة للمستلزمات | PO-1448-125 · Al Waha Supplies Co. | `po.id` + `providers.name` |
| Subtitle | description | — | — | أنشأته ريم العتيبي من السوق 26 جمادى الآخرة 1448 · يوصل فرع النخيل اليوم | Created by Reem Al Otaibi from the marketplace on 26 Jumada II 1448 · Arrives at Al Nakheel branch today | `users[createdBy].name` + source phrase («من السوق» / «من RFQ-…» / «من توصية المساعد») + `createdAt` Hijri + branch + relative `expectedAt` («اليوم / بكرة / بعد {n} أيام»; delivered → «وصل فرع النخيل {date}» `_proposed`) |
| Secondary (1440) | Button Outline default, icon start | — | `printer` | اطبع الأمر | Print order | Not wired. Propose `window.print()` on a print stylesheet of this page (org identity on top), or a PDF route later |
| Primary | Button Default default, icon start | — | `tick-circle` | استلم الشحنة | Receive shipment | Not wired (cross-page) → `/receiving/PO-1448-125`. Show only when status ∈ {shipped} (also accepted/preparing as Outline? no: keep only shipped). Other statuses (proposal): `pending-approval` I can approve → «اعتمد الأمر» / "Approve order" (opens `?approve=`); `draft` → «أرسله للاعتماد» `_proposed`; else no primary |
| 768 primary | Icon Button Default Round | — | `tick-circle` | aria «استلم الشحنة» | "Receive shipment" | same rule |

Card / Status:

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | card title (AR/Title) | حالة الأمر | Order status | — |
| Description | Body sm muted | شحنه المزوّد 29 جمادى الآخرة 1448 برقم شحنة SHP-77412، ويوصل اليوم قبل الساعة 4 العصر. | The provider shipped it on 29 Jumada II 1448 (shipment SHP-77412); it arrives today before 4 PM. | per status: `shippedAt` Hijri, `trackingNo` (`<bdi>`), `expectedBy` time. Other statuses `_proposed` (4.M `statusCard.*`) |
| Badge | Badge Soft (status table) | في الطريق | On the way | display status |
| Stepper | `nabdi/stepper.jsx` `Stepper` (`variant="horizontal"` at md+, Figma keeps it horizontal at 768) | اعتماد · قبول المزوّد · تجهيز · شحن · استلام | Approved · Accepted · Preparing · Shipped · Received | `current = poStage(status)` (4.0 table). Done markers `bg-primary` + `nabdi-check`; current `primary-soft` + `border-primary` + number, label Label sm foreground; upcoming `bg-card border` + number muted; connectors 2 px `primary` (done) / `border` |

Card / Items:

| Element | AR | EN | Data |
|---|---|---|---|
| Title | المنتجات | Products | — |
| Subtitle | 3 منتجات · 670 وحدة · التشغيلات اللي حددها المزوّد عند الشحن | 3 products · 670 units · batches the provider set when shipping | lines count + Σ qty; last clause only once batches are set (`lines[].batchNo`), else «التشغيلات تنحدد عند الشحن» / "Batches are set when the provider ships" `_proposed` |

| Col (1440 width) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Product (400) | المنتج / Product | name Label sm «قفازات نيتريل مقاس L (100 قطعة)» + Caption code «NG-L-100» | `products.name`, `products.code` (⚠ Figma shows the alias NG-L-100; decision 2: canonical code) | shown |
| Qty & price (200) | الكمية والسعر / Quantity & price | «250 علبة» / «22.80 ر.س للعلبة» ("250 boxes" / "SAR 22.80 per box") | `qty` + unit; `priceHalalas` 2 decimals + «للعلبة» / "per {unit}" | merged into «الكمية والتشغيلة» |
| Batch (170) | التشغيلة / Batch | «B-2612-0318» / «تنتهي 08/1449» ("Expires 08/1449") | `lines[].batchNo` (`<bdi>`), `lines[].expiry` Hijri numeric month/year; none yet → «—» | merged |
| Status (130) | الحالة / Status | Badge Primary «مشحون» / "Shipped" | line status = PO status mapped: shipped → مشحون / Shipped (Primary); delivered → مستلم (Success) or «ناقص {n}» (Warning) from the GRN; earlier → «بانتظار الشحن» / "Not shipped yet" Secondary `_proposed` | shown |
| Total (120) | الإجمالي قبل الضريبة / Total before VAT | AR/Price «5,700.00 ر.س» | qty × price | hidden |
| ⋯ (48) | — | Icon Button Ghost sm `more` | not designed (propose «شوف المنتج» → `/stock/products/[id]`) | shown |

Rows: gloves L 250 × 22.80 = 5,700.00 · masks 3-ply 300 × 3.90 = 1,170.00 · caps 120 × 4.00 = 480.00 (decision 8).

Card / Order history (list = `supply/list-row.jsx` `ListRows` + `ListRow`, icon tile 40 `primary-soft`, title Label, meta Body sm muted; newest first):

| Event | Icon | AR | EN | Data |
|---|---|---|---|---|
| shipped | `truck-fast` | شحنه المزوّد | Shipped by the provider | `history[]` status `shipped` |
| preparing | `box` | بدأ التجهيز | Preparation started | `preparing` |
| accepted | `tick-circle` | قبله المزوّد | Accepted by the provider | `accepted` |
| approved | `shield-tick` | اعتمده فهد القحطاني | Approved by Fahad Al Qahtani | each `approvals[]` with decision `approved` (name = `users`) |
| created | `document-text` | أنشأته ريم العتيبي من السوق | Created by Reem Al Otaibi from the marketplace | `draft` entry + `createdBy` + source |
| meta | — | 29 جمادى الآخرة 1448 · 3:10 م | 29 Jumada II 1448 · 3:10 PM | `at` → Hijri + `formatTime` |

Proposed extra events (`_proposed`): pending second approval «ينتظر اعتماد فهد القحطاني» (`timer-1`), delivered «استلمناه · GRN-1448-092» (`tick-circle`), cancelled «انلغى: {reason}» (`close-circle`, destructive tile), auto-approved «اعتمد تلقائياً (تحت الحد)». ⚠ Gendered verbs («أنشأته / اعتمده») depend on a gender the `users` collection doesn't have (Wave 2 gap #10).

Card / Provider:

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | — | المزوّد | Provider | — |
| Provider row | `ListRow` icon `shop`, `primary-soft` | شركة الواحة للمستلزمات / «★ 4.6 · 84 طلب منفّذ · الرياض» | Al Waha Supplies Co. / "★ 4.6 · 84 orders fulfilled · Riyadh" | `providers.name`, rating via `supply/rating.jsx` (★ `text-warning`), `ordersFulfilled`, `city`. Link → `/providers/[id]` (proposal) |
| Line | key-value row (label Body sm muted at start, value Label at end, `justify-between gap-3`, 28 high) | المسؤول · خالد الشهري | Contact · Khalid Al Shehri | `providers.contact.name` |
| Line | same | الجوال · ‎+966 55 214 7730‎ | Mobile · +966 55 214 7730 | `contact.phone`, `<bdi dir="ltr">`, EN/Label style |
| Line | same | يرد عادة · خلال ساعة | Usually replies · Within an hour | no field: propose `providers.replyWithin {ar,en}` (seed has `po.contactReplies` «يرد خلال ساعة» on PO-125 only) |
| Button | Button Outline default, full width, icon start, pinned to bottom | راسل المزوّد | Message provider | icon `message`. No messaging module: propose WhatsApp deep link `https://wa.me/<contact.whatsapp>` (Providers map makes the same call) |

Card / Delivery & payment (key-value rows as above; then `flex-1` spacer; then totals box):

| Label AR / EN | Value AR / EN | Data |
|---|---|---|
| التوصيل لـ / Deliver to | فرع النخيل · المستودع الرئيسي / Al Nakheel branch · Main store | `org.branches[branchId].name` + `po.deliverTo` (seed «النخيل · المستودع الرئيسي»: use the branch name + store part) |
| الموعد المتوقع / Expected | 1 رجب 1448 · 18 ديسمبر 2026 / 1 Rajab 1448 · 18 Dec 2026 | `dateTwin(expectedAt)` on one line «Hijri · Gregorian». ⚠ 1 Rajab 1448 = **10 Dec 2026**; Figma's "18 Dec" is wrong (DATA_MODEL §1) |
| الشحنة / Shipment | SHP-77412 · توصيل المزوّد / SHP-77412 · Provider delivery | `trackingNo` (`<bdi>`) + delivery method; before shipping «—» |
| الدفع / Payment | آجل 30 يوم / Net 30 days | `paymentTerms` (`net-30` → these labels; `cod` → «الدفع عند الاستلام» / "Cash on delivery") |
| الفاتورة / Invoice | تصدر بعد الاستلام / Issued after receipt | when `invoiceId` set → the number as a link `/invoices/...` (⚠ seed PO-125 already has WH-INV-20931; Invoices frames say it's issued today) |

Totals box (`supply/summary-box.jsx`, tone muted, `rounded-lg p-3 gap-1.5`): «قبل الضريبة» / "Before VAT" 7,350.00 · «ضريبة القيمة المضافة 15%» / "VAT 15%" 1,102.50 · «الإجمالي مع الضريبة» / "Total with VAT" **8,452.50** (Title style). `linesTotal` / `vat` / `withVat` from `src/lib/money.js`, 2 decimals.

**(d) Interactions**
- Crumb «أوامر الشراء» → `/purchase-orders` (Figma → `72:59`); «الرئيسية» → `/dashboard`.
- Receive shipment → `/receiving/[poId]` (not wired). Print order, Message provider, row ⋯: not wired (proposals above).
- Provider name → `/providers/[id]`; RFQ id (when `rfqId`) shown in the subtitle source phrase → `/rfq/[id]` (proposals).
- Language Switch → EN twin `78:12563`.

---

### 4.5 Approve dialog

**(a) Frames:** AR 1440 `73:2602` (dialog `Dialog / Approve` 512×554) · AR 768 `73:8616` · EN 1440 `78:14289` · EN 768 `78:16393`. Background = Awaiting approval (768: Awaiting approval 768).

**(b) Layout:** Scrim (`foreground` 40 % in Figma → `bg-overlay`, WAVE0 §4.4). Dialog (`ui/dialog.jsx`, default 512, `p-6 gap-5`, `rounded-xl border bg-card shadow-lg`), centred. 768: same 512 dialog (md keeps Dialog). Header: Titles (fill) + close Icon Button Ghost sm `nabdi-x` at logical end. Body `gap-4`: 6 key-value rows (label Body sm muted at start, value Label at end; total value Title) + Alert. Footer: buttons hug, end-aligned, `gap-2`, primary rightmost (AR) / last (EN).

**(c) Elements**

| Element | DS → code | AR | EN | Data |
|---|---|---|---|---|
| Title | Dialog title (AR/Title) | تعتمد أمر الشراء هذا؟ | Approve this purchase order? | No PO id in the title (DESIGN_LOG bidi note) |
| Description | Body sm muted | بعد الاعتماد ينرسل للمزوّد يقبله ويبدأ التجهيز. | Once approved, it goes to the provider to accept and start preparing. | — |
| Row | key-value | أمر الشراء · PO-1448-124 | Purchase order · PO-1448-124 | `po.id` `<bdi>` |
| Row | | المزوّد · مستودع الخليج الطبي | Provider · Gulf Medical Depot | `providers.name` |
| Row | | المنتجات · أدوية ضغط وسكر · 3 منتجات | Products · BP & diabetes · 3 products | same rule as the table Products cell |
| Row | | التوصيل لـ · فرع النخيل · 6 رجب 1448 | Deliver to · Al Nakheel branch · 6 Rajab 1448 | branch + `expectedAt` Hijri |
| Row | | الدفع · آجل 30 يوم | Payment · Net 30 days | `paymentTerms` |
| Row (Title value) | | الإجمالي مع الضريبة · 26,450.00 ر.س | Total with VAT · SAR 26,450.00 | `poTotalWithVat`, 2 decimals |
| Alert (only when over my limit) | Alert Warning (`ui/alert.jsx`), icon `danger`, description on | الأمر فوق حد اعتمادك / حدّك 20,000 ر.س للأمر. لما تعتمده يروح لفهد القحطاني (المدير المالي) يعتمده بعدك، وبعدها ينرسل للمزوّد. | This order is over your approval limit / Your limit is SAR 20,000 per order. Once you approve, it goes to Fahad Al Qahtani (finance manager) for a second approval, then to the provider. | limit (whole riyals) + second approver name + title from `users` |
| Cancel | Button Outline default | إلغاء | Cancel | close, back to the list |
| Approve | Button Default default | اعتمد الأمر | Approve order | POST approve (4.6); loading = Spinner in button |

**(d) Interactions:** close / Cancel → Awaiting approval (`72:1384`; 768 `73:6783`). Approve → toast frame `73:2883` (1440); at 768 Figma returns straight to the list (no toast drawn) — show the same toast.

---

### 4.6 Approval flow, step by step (data writes)

Proposed data shape (fits the seed: PO-122 and PO-124 already carry `pending` entries):
`approvals: [{ userId, at, decision: 'approved' | 'pending' | 'rejected' | 'auto-approved', step: 1 | 2 }]`. A PO needs 2 approvals when `poTotalWithVat ≥` the first approver's limit; the second approver is the finance manager (propose `settings.thresholds.secondApproverUserId = 'u-fahad-q'`, or the first user with role `role-accountant` and title finance manager).

1. **Submit (draft → pending-approval / approved).** Not designed (proposal «أرسله للاعتماد»). `next(po,'submit',{thresholds})` → `approved` when under `autoApprovePoUnderHalalas` (append `{userId:null, decision:'auto-approved'}`), else `pending-approval` and append `{userId: <approver>, at:null, decision:'pending', step:1}`. Already implemented by `createPurchaseOrderLocked` in `src/lib/server/procurement.js` for new POs (award / checkout).
2. **Open dialog.** Row or detail primary → `?approve=PO-1448-124`. Server checks: status `pending-approval` and the session user has a `pending` approval (else 403 `notYourApproval`).
3. **Approve, within my limit (single step).** POST `/api/actions/purchase-orders/approve` `{ poId }` → `advancePoLocked(poId,'approve',{userId})`: status `approved` (= «بانتظار قبول المزوّد», moves to In progress), my pending entry → `{decision:'approved', at}`, history `{status:'approved', at, byUserId}`. Toast `_proposed`: «اعتمدت أمر الشراء» + «راح للمزوّد يقبله» / "You approved the purchase order" + "Sent to the provider to accept"; action «افتحه» → `/purchase-orders/[id]`.
4. **Approve, over my limit (two steps).** Same POST. Because a second approval is required and pending, **status stays `pending-approval`**: my entry → approved (step 1), append `{userId:'u-fahad-q', at:null, decision:'pending', step:2}` if missing, history note `{status:'pending-approval', at, byUserId, note:'first-approval'}`. Row badge becomes Secondary «بانتظار المدير المالي» / "Awaiting finance" (frame `73:2883`). Toast (designed): «اعتمدت أمر الشراء» / "You approved the purchase order" + «راح لفهد القحطاني يعتمده بعدك» / "Sent to Fahad Al Qahtani for the second approval"; action Outline sm «افتحه» / "Open" → `/purchase-orders/PO-1448-124` (not wired in Figma). Toast = Sonner via `nabdi/notify.js`, Success, bottom-**end** (AR x 24 = bottom-left; EN bottom-right).
5. **Second approval (finance manager).** Same dialog without the Alert → status `approved` (step 2 done), history. Toast «اعتمدت أمر الشراء» + «راح للمزوّد يقبله» `_proposed`.
6. **Reject / send back** (not designed): `next(po,'reject')` → `draft`, approvals entry `rejected` + note. Copy `_proposed`: «رجّعه للتعديل» / "Send back for changes".
7. **Cancel** (not designed): allowed until `shipped` (`PO_TRANSITIONS`). Destructive confirm `_proposed` «تلغي أمر الشراء؟» / "Cancel this purchase order?".
8. After any write: `router.refresh()`; counts on the tabs/KPIs recompute; Notifications may get an `orders` entry (proposal).

⚠ **Shared-file change needed** (lead): `advancePoLocked` and `next(po,'approve')` jump straight to `approved` and append a new approvals row instead of resolving the pending one. They need the two-step rule above (a pure helper `applyApproval(po, userId, { limitHalalas, secondApproverId })` in `po-status.js`, with tests).

Later events driven by other modules (contract, see 4.X): accept / prepare / ship are provider-side (no UI here; seed only); `deliver` comes from Receiving's confirm; `close` when the purchase invoice is paid.

---

### 4.7 States (1440 designed; 768 = same blocks stacked, KPIs `grid-cols-2`)

| State | Frames AR / EN | Layout | Copy AR / EN | Action |
|---|---|---|---|---|
| Loading | `73:9063` / `78:17216` | Page top (both actions stay) + Tabs → 4 Skeleton Card 262×193 `gap-6` → Skeleton 1120×48 (filters) → Skeleton 1120×560 (table). `ui/skeleton.jsx` | — | — |
| Empty (no POs at all) | `73:9201` / `78:17931` | Page top + Tabs → card 1120×416 (`p-6`, Empty centred, 680 wide), icon `box` | ما عندك أوامر شراء للحين / No purchase orders yet · أوامر الشراء تنشأ لما ترسّي على عرض، أو تشتري من السوق، أو تقبل إعادة طلب من المساعد. / Purchase orders are created when you award an offer, buy from the marketplace, or accept a reorder from the assistant. | Button Default «تصفّح السوق» / "Browse the marketplace" → `/marketplace` (not wired) |
| Error | `73:9337` / `78:18652` | Page top + Tabs → Error row `flex gap-4`: Alert Destructive (`info-circle`, fills) + Outline `refresh` button at logical end → 4 Skeleton stats → Skeleton 1120×560 | ما قدرنا نحمّل أوامر الشراء / We couldn’t load your purchase orders · صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم. / Something went wrong with the connection. Try again, and contact support if it keeps happening. | «حاول مرة ثانية» / "Try again" → `router.refresh()` (Figma → `72:59`) |

Not designed (`_proposed`): empty tab with filters cleared — Approval «ما فيه أوامر تنتظر اعتمادك» / "No orders waiting for your approval"; In progress «ما عندك أوامر جارية» / "No orders in progress"; Completed «ما فيه أوامر مكتملة بهالفترة» / "No completed orders in this period"; filtered-empty (Stock `NoResults` pattern) «ما لقينا أمر يطابق بحثك» / "No order matches your search" + «مسح الفلاتر»; detail not found «ما لقينا أمر الشراء هذا» / "We couldn’t find this purchase order" + «ارجع لأوامر الشراء» / "Back to purchase orders"; detail loading = Skeletons in the card shapes.

Reuse: Stock's `stock/stock-states.jsx` + `stock/stock-table.jsx` (`TableCard`, `ToneBadge`, `RowMenu`, `TableFooter`, `NoResults`, `Cell2`), `nabdi/data-table.jsx` `TwoLine`, Dashboard `dashboard/parts.jsx` `SectionCard`. Move shared bits to `supply/` only through the lead.

---

### 4.D DS gaps (Purchase orders)

| # | Item | Kind | What builders do |
|---|---|---|---|
| 1 | **New purchase order** (page primary) has no flow or target | Not designed | Dropdown Menu with the 3 creation paths (RFQ, marketplace, repeat), `_proposed` copy; ask design chat |
| 2 | **Two-step approval** (second approver, "Awaiting finance" sub-state) has no data field or helper | Logic gap | `approvals[].step` + `applyApproval` in `po-status.js` (lead) |
| 3 | Booking Stepper detached and relabelled for 5 PO stages | Known (WAVE0 §6.11) | `nabdi/stepper.jsx` `Stepper` with `poStage()` |
| 4 | Key-value line rows (label muted start / value end) in detail cards and the dialog | Compose | Reuse the Summary box line layout without background, or a local `KeyValue` in `src/components/purchase-orders/` |
| 5 | History timeline = list rows with icon tiles | Supply-local | `supply/list-row.jsx` |
| 6 | Period preset «آخر 90 يوم» in the Date Field slot | Rule break (Wave 2 #6) | Select of periods |
| 7 | 768 drops Export list and Print order; mobile filter sheet not designed | Gap (Wave 2 #7, #8) | `supply/action-row.jsx` at page end or ⋯ menu; Sheet End with the Selects |
| 8 | Row ⋯ menus, Print, Message provider, Cancel/Reject, Submit draft, within-limit toast, per-tab empty states | Not designed | DS Dropdown Menu / Dialog / Toast / Empty with `_proposed` copy |
| 9 | Toast with action button (Outline sm «افتحه») | Check | Sonner action via `nabdi/notify.js` (confirm it supports an Outline action) |
| 10 | Fixed Table Row columns; 768 merges Qty + Batch into one column | Known (WAVE0 §6.2) | DataTable columns with `hideBelow` + a merged 768 cell |
| 11 | Equal-height 3-card row with pinned bottom blocks | Pattern | `grid-cols-3 items-stretch`, cards `h-full flex-col`, `flex-1` spacer |

### 4.C Copy-rule problems (Purchase orders), report only

**Copy rules**
- No formal «تم …», no ghost text buttons (Ghost only on ⋯ and close icon buttons), no gold. Button order correct (primary rightmost AR, last EN) on the page, dialog and toast frames.
- Retry label «حاول مرة ثانية» differs from Stock/Assistant «جرّب مرة ثانية» (same EN "Try again"). Pick one (recommend «جرّب مرة ثانية», which the Error description itself uses).
- Export icon `export` here vs `document-download` in Stock for the same "Export list".
- Stat badges «+2%», «+9%», «+6» are Secondary although they are good news; the Stat Card rule (Wave 2) says the tone follows meaning (Success). «—» badge on Approval limit is a filler.
- In progress KPI 1 repeats «3» in the badge and in the caption «3 منها في الطريق».
- Gendered verbs from the user record: «أنشأته ريم», «اعتمده فهد» (Wave 2 gap #10).
- EN "Awaiting finance" drops "manager" («بانتظار المدير المالي»); EN 768 "Exp. 08/1449" vs AR «تنتهي».
- Money decimals: AR tables show «17,089.00 ر.س», EN tables whole riyals "SAR 17,089" but "SAR 8,452.50" keeps decimals (DESIGN_LOG "EN fit"). Use one rule: 2 decimals in PO tables (amounts are documents), both languages.
- LRM marks: «‎94%‎» in AR and leaked into EN ("‎94%‎", "‎+966 55 214 7730‎"); «ضريبة القيمة المضافة ‎15%‎». Use `formatPercent` / `<bdi>`, never literal marks in messages.
- Bidi: titles starting with a PO id need `<bdi>` (Figma used an RLM). The dialog title already avoids the id.
- Delivery Gregorian twin «18 ديسمبر 2026» for 1 Rajab 1448 is wrong (= 10 Dec 2026).

**Figma vs DATA_MODEL (data wins)**
- PO-1448-122 provider «صيدلية الدواء الأول / Al Dawaa Al Awal Pharmacy» → Al Yasmeen Al Oula Pharmacy (§3.17).
- KPIs/footers: In progress 7 (seed 5: approved 1, accepted 1, preparing 1, shipped 2), 86,420, completed 42 / 318,640 (seed 40 delivered+closed+cancelled) — derive.
- Al Waha rating 4.6 → 4.7 (decision 15); contact «خالد الشهري +966 55 214 7730» → seed `contact` Fahad Al Shammari / placeholder 055 000 1201 (decision 14, 17).
- Item code NG-L-100 is an alias; show the canonical `products.code` (decision 2).
- **PO-1448-124 seed is already past the first approval** (`approvals: [u-reem approved, u-fahad-q pending]`), so the app opens on «بانتظار المدير المالي» and Reem can't run the designed approve flow. Lead decision: reset it to `[{u-reem, pending, step 1}]` (Figma start state) or accept the post-toast state.
- **PO-1448-122 (3,312 SAR) is pending approval** although the rule auto-approves under 20,000 (brief §6). Either the rule applies only to some sources/roles, or the seed should be `approved`. Lead decision.
- Admin role (Reem) has no `poLimitHalalas`, but the dialog says her limit is 20,000; Purchasing role has 2,000,000. Add `poLimitHalalas: 2000000` to admin or define "limit = threshold".
- PO-110 cancel reason: Figma «ألغاه المزوّد: نفدت الكمية» vs seed «المزوّد ألغاه: ما عنده مخزون» (EN same "Provider cancelled: no stock"). Same record → Figma copy should be in the seed.
- PO-125 already has `invoiceId: WH-INV-20931` while the card says «تصدر بعد الاستلام». Show the invoice link when set.

### 4.M Messages (`purchaseOrders.*`)

Full content of `messages/ar/purchaseOrders.json` and `messages/en/purchaseOrders.json` (no wrapper key). Placeholders: `{count}`, `{amount}` (formatted money), `{date}` (formatted Hijri), `{time}`, `{days}`, `{n}`, `{qty}`, `{unit}`, `{id}`, `{name}`, `{title}`, `{provider}`, `{branch}`, `{limit}`, `{pct}`, `{from}`, `{to}`, `{on}`, `{all}`, `{price}`, `{reason}`, `{shipment}`. Both blocks parse and have the same keys.

```json
{
  "title": "أوامر الشراء",
  "subtitle": "تابع أوامرك من الاعتماد لين توصلك، واستلمها وتأكد إنها مطابقة.",
  "crumbs": { "home": "الرئيسية", "purchaseOrders": "أوامر الشراء" },
  "actions": {
    "exportList": "صدّر القائمة",
    "newPo": "أمر شراء جديد",
    "printOrder": "اطبع الأمر",
    "receiveShipment": "استلم الشحنة",
    "messageProvider": "راسل المزوّد",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "حاول مرة ثانية",
    "browseMarketplace": "تصفّح السوق",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "approveOrder": "اعتمد الأمر",
    "cancel": "إلغاء",
    "close": "إغلاق",
    "open": "افتحه",
    "newFromRfq_proposed": "اطلب تسعير",
    "newFromMarket_proposed": "اشترِ من السوق",
    "repeatOrder_proposed": "كرر طلب سابق",
    "submitForApproval_proposed": "أرسله للاعتماد",
    "sendBack_proposed": "رجّعه للتعديل",
    "cancelOrder_proposed": "ألغِ الأمر",
    "openOrder_proposed": "افتح الأمر",
    "viewProduct_proposed": "شوف المنتج",
    "backToList_proposed": "ارجع لأوامر الشراء"
  },
  "tabs": { "inProgress": "جارية", "approval": "بانتظار الاعتماد", "completed": "مكتملة" },
  "kpi": {
    "ordersInProgress": "أوامر جارية",
    "onTheWayCaption": "{count} منها في الطريق",
    "valueInProgress": "قيمة الأوامر الجارية",
    "withVat": "مع الضريبة",
    "arrivingToday": "توصل اليوم",
    "branchesCaption_proposed": "{count, plural, one {فرع واحد} two {فرعين} few {# فروع} other {# فرع}}",
    "onTimeDelivery": "الالتزام بالموعد",
    "last90Days": "آخر 90 يوم",
    "awaitingYourApproval": "بانتظار اعتمادك",
    "overLimitCaption": "{count, plural, one {واحد فوق حد الاعتماد} two {اثنين فوق حد الاعتماد} other {# فوق حد الاعتماد}}",
    "allWithinLimit_proposed": "كلها ضمن حدّك",
    "theirValue": "قيمتها",
    "approvalLimit": "حد الاعتماد",
    "perOrder": "للأمر الواحد",
    "oldestWaiting": "أقدم أمر ينتظر",
    "completedOrders": "أوامر مكتملة",
    "purchasesValue": "قيمة المشتريات",
    "arrivedOnTime": "وصلت بموعدها",
    "onOfAll": "{on} من {all} أمر",
    "withReceivingNotes": "فيها ملاحظات استلام",
    "shortagesOrDamage": "نواقص أو تالف"
  },
  "filters": {
    "search": "دوّر برقم الأمر أو المزوّد",
    "allBranches": "كل الفروع",
    "allStatuses": "كل الحالات",
    "last30Days_proposed": "آخر 30 يوم",
    "last90Days": "آخر 90 يوم",
    "thisYear_proposed": "هالسنة",
    "results": "{count, plural, one {أمر واحد} two {أمرين} few {# أوامر} many {# أمر} other {# أمر}}"
  },
  "table": {
    "po": "أمر الشراء",
    "products": "المنتجات",
    "delivery": "التوصيل",
    "status": "الحالة",
    "totalWithVat": "الإجمالي مع الضريبة",
    "showing": "عرض {from} إلى {to} من {count, plural, one {أمر واحد} two {أمرين} few {# أوامر} many {# أمر} other {# أمر}}",
    "productsCount": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}}",
    "productsQty": "{products} · {qty} {unit}",
    "units": "وحدة",
    "singleLine": "{name} · {qty} {unit}",
    "titledLines": "{title} · {products}",
    "source": {
      "rfq": "من {id}",
      "market": "من السوق",
      "marketCart": "من سلة السوق",
      "assistant": "إعادة طلب من المساعد",
      "manual_proposed": "يدوي"
    },
    "relative": {
      "today": "اليوم",
      "tomorrow": "بكرة",
      "inDays": "{days, plural, two {بعد يومين} few {بعد # أيام} other {بعد # يوم}}",
      "lateDays_proposed": "{days, plural, one {متأخر يوم} two {متأخر يومين} few {متأخر # أيام} other {متأخر # يوم}}"
    },
    "deliversIn": "{days, plural, one {يوصل خلال يوم} two {يوصل خلال يومين} few {يوصل خلال # أيام} other {يوصل خلال # يوم}}",
    "onTime": "بموعده",
    "late": "{days, plural, one {متأخر يوم} two {متأخر يومين} few {متأخر # أيام} other {متأخر # يوم}}",
    "receipt": "سند {id}",
    "short": "ناقص {qty} {unit} {name}",
    "invoicePaid": "الفاتورة مدفوعة",
    "cancelledReason": "{reason}",
    "dash": "—"
  },
  "status": {
    "draft": "مسودة",
    "pendingApproval": "بانتظار الاعتماد",
    "overLimit": "فوق حد الاعتماد",
    "awaitingFinance": "بانتظار المدير المالي",
    "approved": "بانتظار قبول المزوّد",
    "accepted": "قبلها المزوّد",
    "preparing": "قيد التجهيز",
    "shipped": "في الطريق",
    "delivered": "مستلم",
    "deliveredShort": "مستلم بنواقص",
    "closed": "مقفل",
    "cancelled": "ملغي"
  },
  "lineStatus": {
    "shipped": "مشحون",
    "received_proposed": "مستلم",
    "short_proposed": "ناقص {qty}",
    "notShipped_proposed": "بانتظار الشحن"
  },
  "detail": {
    "subtitle": "{created} {date} · {arrival}",
    "createdFrom": {
      "market": "أنشأته {name} من السوق",
      "rfq": "أنشأته {name} من {id}",
      "assistant": "أنشأته {name} من توصية المساعد",
      "manual": "أنشأته {name}"
    },
    "arrivesToday": "يوصل {branch} اليوم",
    "arrivesTomorrow_proposed": "يوصل {branch} بكرة",
    "arrivesOn_proposed": "يوصل {branch} {date}",
    "arrivedOn_proposed": "وصل {branch} {date}",
    "statusCard": {
      "title": "حالة الأمر",
      "shipped": "شحنه المزوّد {date} برقم شحنة {shipment}، ويوصل اليوم قبل الساعة {time}.",
      "draft_proposed": "الأمر مسودة، أرسله للاعتماد عشان يروح للمزوّد.",
      "pendingApproval_proposed": "ينتظر اعتماد {name}.",
      "approved_proposed": "انرسل للمزوّد وينتظر قبوله.",
      "accepted_proposed": "قبله المزوّد {date} وبيبدأ التجهيز.",
      "preparing_proposed": "المزوّد يجهّز الأمر ويوصل {date}.",
      "delivered_proposed": "استلمته {date} بسند {id}.",
      "closed_proposed": "الأمر مقفل والفاتورة مدفوعة.",
      "cancelled_proposed": "انلغى الأمر: {reason}"
    },
    "steps": {
      "approval": "اعتماد",
      "providerAccept": "قبول المزوّد",
      "preparing": "تجهيز",
      "shipping": "شحن",
      "receiving": "استلام"
    },
    "items": {
      "title": "المنتجات",
      "subtitle": "{products} · {qty} وحدة · التشغيلات اللي حددها المزوّد عند الشحن",
      "subtitleNoBatches_proposed": "{products} · {qty} وحدة · التشغيلات تنحدد عند الشحن",
      "product": "المنتج",
      "qtyPrice": "الكمية والسعر",
      "qtyBatch": "الكمية والتشغيلة",
      "batch": "التشغيلة",
      "status": "الحالة",
      "totalBeforeVat": "الإجمالي قبل الضريبة",
      "perUnit": "{price} لل{unit}",
      "expires": "تنتهي {date}"
    },
    "history": {
      "title": "سجل الأمر",
      "shipped": "شحنه المزوّد",
      "preparing": "بدأ التجهيز",
      "accepted": "قبله المزوّد",
      "approvedBy": "اعتمده {name}",
      "created": "أنشأته {name} من السوق",
      "createdRfq_proposed": "أنشأته {name} من {id}",
      "createdAssistant_proposed": "أنشأته {name} من توصية المساعد",
      "awaitingApprovalBy_proposed": "ينتظر اعتماد {name}",
      "autoApproved_proposed": "اعتمد تلقائياً لأنه تحت الحد",
      "delivered_proposed": "استلمناه · {id}",
      "cancelled_proposed": "انلغى: {reason}",
      "at": "{date} · {time}"
    },
    "provider": {
      "title": "المزوّد",
      "meta": "★ {rating} · {count} طلب منفّذ · {city}",
      "contact": "المسؤول",
      "mobile": "الجوال",
      "usuallyReplies": "يرد عادة",
      "withinHour": "خلال ساعة"
    },
    "delivery": {
      "title": "التوصيل والدفع",
      "deliverTo": "التوصيل لـ",
      "expected": "الموعد المتوقع",
      "shipment": "الشحنة",
      "providerDelivery": "{shipment} · توصيل المزوّد",
      "payment": "الدفع",
      "net30": "آجل 30 يوم",
      "cod_proposed": "الدفع عند الاستلام",
      "invoice": "الفاتورة",
      "issuedAfterReceipt": "تصدر بعد الاستلام",
      "beforeVat": "قبل الضريبة",
      "vat": "ضريبة القيمة المضافة {pct}",
      "totalWithVat": "الإجمالي مع الضريبة"
    }
  },
  "approve": {
    "title": "تعتمد أمر الشراء هذا؟",
    "description": "بعد الاعتماد ينرسل للمزوّد يقبله ويبدأ التجهيز.",
    "po": "أمر الشراء",
    "provider": "المزوّد",
    "products": "المنتجات",
    "deliverTo": "التوصيل لـ",
    "deliverToValue": "{branch} · {date}",
    "payment": "الدفع",
    "totalWithVat": "الإجمالي مع الضريبة",
    "overLimitTitle": "الأمر فوق حد اعتمادك",
    "overLimitBody": "حدّك {limit} للأمر. لما تعتمده يروح لـ{name} ({title}) يعتمده بعدك، وبعدها ينرسل للمزوّد.",
    "submit": "اعتمد الأمر",
    "cancel": "إلغاء"
  },
  "toast": {
    "approvedTitle": "اعتمدت أمر الشراء",
    "sentToSecond": "راح لـ{name} يعتمده بعدك",
    "sentToProvider_proposed": "راح للمزوّد يقبله",
    "open": "افتحه"
  },
  "states": {
    "emptyTitle": "ما عندك أوامر شراء للحين",
    "emptyBody": "أوامر الشراء تنشأ لما ترسّي على عرض، أو تشتري من السوق، أو تقبل إعادة طلب من المساعد.",
    "errorTitle": "ما قدرنا نحمّل أوامر الشراء",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.",
    "emptyInProgress_proposed": "ما عندك أوامر جارية",
    "emptyApproval_proposed": "ما فيه أوامر تنتظر اعتمادك",
    "emptyCompleted_proposed": "ما فيه أوامر مكتملة بهالفترة",
    "noResults_proposed": "ما لقينا أمر يطابق بحثك",
    "notFound_proposed": "ما لقينا أمر الشراء هذا"
  },
  "confirmCancel_proposed": {
    "title": "تلغي أمر الشراء؟",
    "body": "المزوّد يوصله إشعار بالإلغاء، وما تقدر ترجعه بعدها.",
    "submit": "ألغِ الأمر"
  },
  "errors": {
    "poNotFound": "ما لقينا أمر الشراء",
    "poTransition": "حالة الأمر تغيّرت، حدّث الصفحة وجرّب مرة ثانية",
    "notYourApproval": "هذا الأمر ما ينتظر اعتمادك"
  }
}
```

```json
{
  "title": "Purchase orders",
  "subtitle": "Track your orders from approval until they arrive, then receive them and check they match.",
  "crumbs": { "home": "Home", "purchaseOrders": "Purchase orders" },
  "actions": {
    "exportList": "Export list",
    "newPo": "New purchase order",
    "printOrder": "Print order",
    "receiveShipment": "Receive shipment",
    "messageProvider": "Message provider",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "browseMarketplace": "Browse the marketplace",
    "filters": "Filters",
    "more": "More options",
    "approveOrder": "Approve order",
    "cancel": "Cancel",
    "close": "Close",
    "open": "Open",
    "newFromRfq_proposed": "Request quotes",
    "newFromMarket_proposed": "Buy from the marketplace",
    "repeatOrder_proposed": "Repeat a past order",
    "submitForApproval_proposed": "Submit for approval",
    "sendBack_proposed": "Send back for changes",
    "cancelOrder_proposed": "Cancel order",
    "openOrder_proposed": "Open order",
    "viewProduct_proposed": "View product",
    "backToList_proposed": "Back to purchase orders"
  },
  "tabs": { "inProgress": "In progress", "approval": "Awaiting approval", "completed": "Completed" },
  "kpi": {
    "ordersInProgress": "Orders in progress",
    "onTheWayCaption": "{count} of them on the way",
    "valueInProgress": "Value in progress",
    "withVat": "With VAT",
    "arrivingToday": "Arriving today",
    "branchesCaption_proposed": "{count, plural, one {# branch} other {# branches}}",
    "onTimeDelivery": "On-time delivery",
    "last90Days": "Last 90 days",
    "awaitingYourApproval": "Awaiting your approval",
    "overLimitCaption": "{count, plural, one {One over the approval limit} other {# over the approval limit}}",
    "allWithinLimit_proposed": "All within your limit",
    "theirValue": "Their value",
    "approvalLimit": "Approval limit",
    "perOrder": "Per order",
    "oldestWaiting": "Oldest waiting",
    "completedOrders": "Completed orders",
    "purchasesValue": "Purchases value",
    "arrivedOnTime": "Arrived on time",
    "onOfAll": "{on} of {all} orders",
    "withReceivingNotes": "With receiving notes",
    "shortagesOrDamage": "Shortages or damage"
  },
  "filters": {
    "search": "Search by order number or provider",
    "allBranches": "All branches",
    "allStatuses": "All statuses",
    "last30Days_proposed": "Last 30 days",
    "last90Days": "Last 90 days",
    "thisYear_proposed": "This year",
    "results": "{count, plural, one {# order} other {# orders}}"
  },
  "table": {
    "po": "Purchase order",
    "products": "Products",
    "delivery": "Delivery",
    "status": "Status",
    "totalWithVat": "Total with VAT",
    "showing": "Showing {from} to {to} of {count, plural, one {# order} other {# orders}}",
    "productsCount": "{count, plural, one {# product} other {# products}}",
    "productsQty": "{products} · {qty} {unit}",
    "units": "units",
    "singleLine": "{name} · {qty} {unit}",
    "titledLines": "{title} · {products}",
    "source": {
      "rfq": "From {id}",
      "market": "From the marketplace",
      "marketCart": "From the marketplace cart",
      "assistant": "Reorder from the assistant",
      "manual_proposed": "Manual"
    },
    "relative": {
      "today": "Today",
      "tomorrow": "Tomorrow",
      "inDays": "{days, plural, one {In # day} other {In # days}}",
      "lateDays_proposed": "{days, plural, one {# day late} other {# days late}}"
    },
    "deliversIn": "{days, plural, one {Delivers in # day} other {Delivers in # days}}",
    "onTime": "On time",
    "late": "{days, plural, one {# day late} other {# days late}}",
    "receipt": "Receipt {id}",
    "short": "{qty} {name} {unit} short",
    "invoicePaid": "Invoice paid",
    "cancelledReason": "{reason}",
    "dash": "—"
  },
  "status": {
    "draft": "Draft",
    "pendingApproval": "Awaiting approval",
    "overLimit": "Over the limit",
    "awaitingFinance": "Awaiting finance",
    "approved": "Awaiting provider",
    "accepted": "Accepted",
    "preparing": "Preparing",
    "shipped": "On the way",
    "delivered": "Received",
    "deliveredShort": "Received short",
    "closed": "Closed",
    "cancelled": "Cancelled"
  },
  "lineStatus": {
    "shipped": "Shipped",
    "received_proposed": "Received",
    "short_proposed": "{qty} short",
    "notShipped_proposed": "Not shipped yet"
  },
  "detail": {
    "subtitle": "{created} on {date} · {arrival}",
    "createdFrom": {
      "market": "Created by {name} from the marketplace",
      "rfq": "Created by {name} from {id}",
      "assistant": "Created by {name} from an assistant recommendation",
      "manual": "Created by {name}"
    },
    "arrivesToday": "Arrives at {branch} today",
    "arrivesTomorrow_proposed": "Arrives at {branch} tomorrow",
    "arrivesOn_proposed": "Arrives at {branch} on {date}",
    "arrivedOn_proposed": "Arrived at {branch} on {date}",
    "statusCard": {
      "title": "Order status",
      "shipped": "The provider shipped it on {date} (shipment {shipment}); it arrives today before {time}.",
      "draft_proposed": "This order is a draft. Submit it for approval to send it to the provider.",
      "pendingApproval_proposed": "Waiting for {name} to approve it.",
      "approved_proposed": "Sent to the provider and waiting for them to accept.",
      "accepted_proposed": "The provider accepted it on {date} and will start preparing.",
      "preparing_proposed": "The provider is preparing the order; it arrives on {date}.",
      "delivered_proposed": "Received on {date} with receipt {id}.",
      "closed_proposed": "This order is closed and the invoice is paid.",
      "cancelled_proposed": "This order was cancelled: {reason}"
    },
    "steps": {
      "approval": "Approved",
      "providerAccept": "Accepted",
      "preparing": "Preparing",
      "shipping": "Shipped",
      "receiving": "Received"
    },
    "items": {
      "title": "Products",
      "subtitle": "{products} · {qty} units · batches the provider set when shipping",
      "subtitleNoBatches_proposed": "{products} · {qty} units · batches are set when the provider ships",
      "product": "Product",
      "qtyPrice": "Quantity & price",
      "qtyBatch": "Quantity & batch",
      "batch": "Batch",
      "status": "Status",
      "totalBeforeVat": "Total before VAT",
      "perUnit": "{price} per {unit}",
      "expires": "Expires {date}"
    },
    "history": {
      "title": "Order history",
      "shipped": "Shipped by the provider",
      "preparing": "Preparation started",
      "accepted": "Accepted by the provider",
      "approvedBy": "Approved by {name}",
      "created": "Created by {name} from the marketplace",
      "createdRfq_proposed": "Created by {name} from {id}",
      "createdAssistant_proposed": "Created by {name} from an assistant recommendation",
      "awaitingApprovalBy_proposed": "Waiting for {name} to approve",
      "autoApproved_proposed": "Approved automatically: under the limit",
      "delivered_proposed": "Received · {id}",
      "cancelled_proposed": "Cancelled: {reason}",
      "at": "{date} · {time}"
    },
    "provider": {
      "title": "Provider",
      "meta": "★ {rating} · {count} orders fulfilled · {city}",
      "contact": "Contact",
      "mobile": "Mobile",
      "usuallyReplies": "Usually replies",
      "withinHour": "Within an hour"
    },
    "delivery": {
      "title": "Delivery & payment",
      "deliverTo": "Deliver to",
      "expected": "Expected",
      "shipment": "Shipment",
      "providerDelivery": "{shipment} · Provider delivery",
      "payment": "Payment",
      "net30": "Net 30 days",
      "cod_proposed": "Cash on delivery",
      "invoice": "Invoice",
      "issuedAfterReceipt": "Issued after receipt",
      "beforeVat": "Before VAT",
      "vat": "VAT {pct}",
      "totalWithVat": "Total with VAT"
    }
  },
  "approve": {
    "title": "Approve this purchase order?",
    "description": "Once approved, it goes to the provider to accept and start preparing.",
    "po": "Purchase order",
    "provider": "Provider",
    "products": "Products",
    "deliverTo": "Deliver to",
    "deliverToValue": "{branch} · {date}",
    "payment": "Payment",
    "totalWithVat": "Total with VAT",
    "overLimitTitle": "This order is over your approval limit",
    "overLimitBody": "Your limit is {limit} per order. Once you approve, it goes to {name} ({title}) for a second approval, then to the provider.",
    "submit": "Approve order",
    "cancel": "Cancel"
  },
  "toast": {
    "approvedTitle": "You approved the purchase order",
    "sentToSecond": "Sent to {name} for the second approval",
    "sentToProvider_proposed": "Sent to the provider to accept",
    "open": "Open"
  },
  "states": {
    "emptyTitle": "No purchase orders yet",
    "emptyBody": "Purchase orders are created when you award an offer, buy from the marketplace, or accept a reorder from the assistant.",
    "errorTitle": "We couldn’t load your purchase orders",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening.",
    "emptyInProgress_proposed": "No orders in progress",
    "emptyApproval_proposed": "No orders waiting for your approval",
    "emptyCompleted_proposed": "No completed orders in this period",
    "noResults_proposed": "No order matches your search",
    "notFound_proposed": "We couldn’t find this purchase order"
  },
  "confirmCancel_proposed": {
    "title": "Cancel this purchase order?",
    "body": "The provider gets a cancellation notice, and you can’t undo it.",
    "submit": "Cancel order"
  },
  "errors": {
    "poNotFound": "We couldn’t find this purchase order",
    "poTransition": "This order’s status changed. Refresh the page and try again",
    "notYourApproval": "This order isn’t waiting for your approval"
  }
}
```

Notes on the strings: `detail.items.perUnit` AR «{price} لل{unit}» needs the unit noun with its article («للعلبة», «للكيس»); pass `{unit}` already joined or add a per-unit form to `products.unit`. `approve.overLimitBody` `{limit}` comes pre-formatted («20,000 ر.س» / "SAR 20,000", whole riyals). `table.short` word order follows Figma («ناقص 20 علبة كمامات» / "20 mask boxes short"); EN needs the product as an adjective: pass `{name}` = "mask".

### 4.X Contracts and notes

**Cross-module contracts**
- **Compare award → PO.** Award calls `createPurchaseOrderLocked({ source:'rfq', rfqId, offerId, providerId, branchId, lines, paymentTerms, expectedAt })` (exists in `src/lib/server/procurement.js`). Decision 6.13: PO-1448-126 is seeded for RFQ-1448-058 → the award must **adopt** the existing PO (status approved), not create a second one. Sets `rfqs.awardedOfferId`, `rfqs.poId`, offer `awarded`. The new row appears on In progress with «بانتظار قبول المزوّد» (auto-approved under 20,000) or on Approval when over.
- **Assistant reorder.** Today it creates a draft **RFQ**, not a PO; Figma's PO-127 «إعادة طلب من المساعد» is a draft **PO** with `source:'assistant'`. Both sources exist; Products caption keys on `po.source`.
- **Marketplace checkout → PO** (`source:'market'`, PO-1448-131/132 per seed map §11), Wave 4.
- **Receiving → PO.** Confirm receipt: `advancePoLocked(poId,'deliver',{ patch:{ receiptIds:[…, grnId], deliveredAt } })`; status `delivered`; display «مستلم» or «مستلم بنواقص» from the GRN status (`discrepancy`). Only `shipped` POs can be delivered (`PO_TRANSITIONS`); Receiving's "Awaiting receipt" also lists `preparing`/`accepted` POs (PO-121/119) — those must not be receivable until shipped, or the transition table must allow `accepted|preparing → delivered`. Lead decision.
- **Invoices → PO.** `po.invoiceId` links to the purchase invoice; paying it fires `close`. The detail «الفاتورة» line links to `/invoices/...` (Invoices route TBD in Wave 4).
- **Links into this module:** Dashboard `LINKS.po` / `repeatOrder` (redirects in the routes section); Receiving rows «PO-…» → `/purchase-orders/[id]`; Compare toast «افتح أمر الشراء» → `/purchase-orders/[id]`; Notifications `po-shipped` → detail.
- **Links out:** Receive shipment → `/receiving/[poId]`; RFQ source → `/rfq/[id]`; provider → `/providers/[id]`; GRN → `/receiving/receipts?q=`.

**Top 3 DS gaps:** (1) New purchase order has no flow; (2) two-step approval logic + "Awaiting finance" state missing from `po-status.js` / `procurement.js`; (3) 768 drops Export/Print with no replacement, plus the period preset in the Date Field slot.

**Lead decisions requested:** PO-124 seed approvals (start state), PO-122 pending under the auto-approve threshold, admin `poLimitHalalas`, `deliver` allowed from which statuses, retry label wording.

**Not read / not confirmed:** EN 768 list frames (`78:9845`, `78:10946`, `78:11711`) and EN Approve 768 (`78:16393`) were not dumped (EN 1440 copy + AR 768 layout cover them). Prototype links were read with the dump script (reactions on visible nodes); links on the detail page: only the crumb («أوامر الشراء» → `72:59`) and the Language Switch — Receive shipment, Print order and Message provider carry no links. The Mobile filter Icon Button icon was assumed `filter` (as Stock).

---

## 5. Receiving & returns

Figma page `3:9`. Sidebar item **Receiving & returns / الاستلام والمرتجعات** active on every frame. Sections: Main `74:57`, Receive `75:3107`, Confirm `76:3490`, Return `76:4233`, States `76:7537`. AR 1440 is the reference; every AR 1440 frame was dumped node by node, AR 768 for layout and hidden columns, EN 1440 for copy.

**Routes (proposal).** Unlike Stock, the breadcrumb does **not** add a level per tab: all three tabs show «الرئيسية › الاستلام والمرتجعات» / "Home › Receiving & returns". Tabs are still sub-routes (same pattern as Stock and Purchase orders: reload-safe, linkable); the nav-based crumb stays two levels on every tab. Only the receive page adds a third crumb (the PO id).

| Screen | Route | Breadcrumb AR / EN |
|---|---|---|
| Awaiting receipt (default) | `/[locale]/receiving` | الرئيسية › الاستلام والمرتجعات / Home › Receiving & returns |
| Receipts (GRN) | `/[locale]/receiving/receipts` | same (no tab crumb) |
| Returns | `/[locale]/receiving/returns` | same (no tab crumb) |
| Receive page | `/[locale]/receiving/[poId]` (e.g. `/receiving/PO-1448-125`) | الرئيسية › الاستلام والمرتجعات › PO-1448-125 / Home › Receiving & returns › PO-1448-125 (set with `supply/page-crumbs.jsx`; id in `<bdi>`) |
| Confirm dialog | client state on the receive page (`?confirm=1` optional, so a refresh keeps it open) | — |
| Received toast | `notify.success` after confirm, then `router.push('/receiving/receipts')` | — |
| Return sheet | overlay on any Receiving route: `?return=new` (+ optional `&grn=GRN-…&batch=B-…` to prefill) | — |

Why overlays are query params: the sheet opens from all three tabs (Figma: «طلب إرجاع جديد» on every tab), so it must not be a route of its own; a query keeps deep links from the Dashboard and from a receipt row ⋯ menu.

**Legacy / Dashboard links** (`src/components/dashboard/links.js`, keep them working without editing that file):

| Incoming link | Resolve in `receiving/page.jsx` (server, `redirect`) |
|---|---|
| `LINKS.receive(id)` = `/receiving?po=<id>` | PO status `shipped` → `/receiving/<id>`; any other status → `/purchase-orders/<id>` (nothing to receive yet); unknown id → `/receiving` |
| `LINKS.ret(id)` = `/receiving?tab=returns&ret=<id>` | `/receiving/returns?ret=<id>` → the Returns tab with search = the id and that row highlighted (`bg-primary-soft` flash, scrolled into view). **No return detail is designed**: propose the highlighted row + its ⋯ menu; a return detail sheet is a gap (5.D #6) |
| `/receiving?tab=receipts` / `?tab=returns` | `/receiving/receipts` / `/receiving/returns` (keep the query rest) |

Shell for every screen: `AppShell` (`supply/app-shell.jsx`) → Supply Sidebar (1440) / Supply Rail (768), Dashboard Header (`nabdi/dashboard-header.jsx`, search «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders", hidden at 768). Content `p-8 gap-6` (32/24) at 1440, `p-6 gap-6` (24/24) at 768; inner grids `gap-6` at 1440, `gap-4` at 768.

### 5.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Awaiting receipt | `74:59` | `74:2966` | `78:25956` | `78:29149` |
| Receipts | `74:1357` | `74:3811` | `78:27005` | `78:29955` |
| Returns | `74:2161` | `74:4473` | `78:28100` | `78:30807` |
| Receive PO-1448-125 | `75:3109` (1440×1303) | `76:5788` (768×2128) | `78:31613` | `78:32546` |
| Confirm dialog | `76:3492` (dialog 512×476) | `76:6553` | `78:33371` | `78:35462` |
| Received toast | `76:3842` | — | `78:34336` | — |
| Return sheet | `76:4235` (sheet 400) | `76:6671` | `78:36337` | `78:37545` |
| Loading | `76:7539` | — | `78:38510` | — |
| Empty | `76:7676` | — | `78:39225` | — |
| Error | `76:7811` | — | `78:39937` | — |

Shared page top (the three tabs and the states):

| Element | DS → code | Props | Icon | AR | EN | Notes |
|---|---|---|---|---|---|---|
| Title | Page Header (`nabdi/page-header.jsx`) | Desktop 1440 (Heading 2) / Mobile 768 (Heading 3) | — | الاستلام والمرتجعات | Receiving & returns | — |
| Subtitle | Page Header description (Body muted) | — | — | استلم الشحنات وطابقها مع أمر الشراء، وتنضاف تشغيلاتها للمخزون. وأي تالف أو غلط رجّعه للمزوّد. | Receive shipments, match them to the purchase order, and their batches go into stock. Send anything damaged or wrong back to the provider. | — |
| Secondary (1440 only) | Button (`ui/button.jsx`) | Outline / default, icon start | `export` | صدّر القائمة | Export list | Not wired. Propose: Excel of the current tab with its filters (same as Stock). Gone at 768 |
| Primary | Button | Default / default, icon start | `refresh` | طلب إرجاع جديد | New return request | → Return sheet (`76:4235`; 768 `76:6671`), on every tab. Primary rightmost (AR) / last (EN), `gap-2` |
| 768 primary | Icon Button | Default / Round / default (36) | same as desktop (`refresh`, not re-read) | aria «طلب إرجاع جديد» | aria "New return request" | Mobile Page Header holds only this; Export disappears |
| Tabs | Tabs (`ui/tabs.jsx`) | Segmented, 3 tabs (Show tab 3), 309×37, at the logical start of the Tabs row | — | بانتظار الاستلام · سندات الاستلام · المرتجعات | Awaiting receipt · Receipts · Returns | No counts. No tab-row action (row is Tabs only). Figma: each tab → its twin |

---

### 5.1 Awaiting receipt tab

**(a) Frames:** AR 1440 `74:59` · AR 768 `74:2966` · EN 1440 `78:25956` · EN 768 `78:29149`.

**(b) Layout, 1440** (Content `gap-6`):
1. Page top.
2. **KPIs**: 4 Stat Cards, `grid-cols-4 gap-6`, 262×166. Logical order: Awaiting receipt · Their value · Average receiving time · Discrepancies this month. 768: `grid-cols-2 gap-4`, 320×166, rows [Awaiting receipt, Their value], [Average receiving time, Discrepancies].
3. **Filter Bar** (`nabdi/filter-bar.jsx`, Desktop 1120×72): logical order Search (Input Group Search + ⌘K, fills ≈428) · Branch Select 180 · Date Field slot 200 («آخر 90 يوم») · Status Select 160 · Reset Outline default (`refresh`); results text «4 شحنات». No chips row. 768: Filter Bar Mobile = Search 612 + filters Icon Button (opens the filters sheet, not designed) + edge-fade chip scroller (empty).
4. **Card / Awaiting receipt** `rounded-xl border bg-card shadow-sm p-6 gap-4`: table container `rounded-lg border` (1070) with header + 4 rows; footer = results text only («عرض 1 إلى 4 من 4 شحنات»), **no Pagination** (≤ 10 rows). Show Pagination when > 10.

**(c) Elements**

KPIs (`nabdi/stat-card.jsx`, all Trend Neutral, Secondary soft badges):

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Awaiting receipt | `box` | بانتظار الاستلام / Awaiting receipt | 4 | «2» | 2 توصل اليوم / 2 arrive today | count POs status ∈ {`accepted`, `preparing`, `shipped`}; badge + caption = those with `expectedAt` = `settings.today` |
| Their value | `wallet-money` | قيمتها / Their value | «48,077 ر.س» / "SAR 48,077" | «4» | مع الضريبة / With VAT | Σ `poTotalWithVat` of the same POs (`lib/domain/po-status.js`), whole riyals (48,076.90 → 48,077); badge = count |
| Average receiving time | `timer-1` | متوسط وقت الاستلام / Average receiving time | «25 دقيقة» / "25 min" | «−5» | من الوصول للتأكيد / From arrival to confirmation | mean `receipts.durationMin` over the last 90 days; badge = difference vs the 90 days before (minutes, signed, `<bdi>`) |
| Discrepancies this month | `danger` | فروقات هالشهر / Discrepancies this month | 3 | «3» | نواقص أو تالف / Shortages or damage | `receipts.status = discrepancy` in the current Hijri month. ⚠ today is 1 Rajab: data gives 0 this month (2 in the last 30 days). Propose "last 30 days", label unchanged (see 5.C) |

Filter Bar:

| Element | DS → code | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | `nabdi/search-input.jsx` (Input Group Search, ⌘K at 1440) | دوّر برقم الأمر أو السند أو المزوّد | Search by order, receipt or provider | matches PO id, `trackingNo`, provider name {ar,en}; (receipts tab: GRN + PO id; returns: RET + GRN id) |
| Branch | Select (`nabdi/responsive-select.jsx`) | كل الفروع | All branches | `org.branches` (PO `branchId`) |
| Period | Date Field slot (Hijri) holding a preset | آخر 90 يوم | Last 90 days | ⚠ preset in a Date Field (known gap WAVE2 5.1 #6): use a Select of periods (30 / 90 days / this year). On this tab the period filters `expectedAt` (mostly meaningless for open POs: propose hiding it here) |
| Status | Select | كل الحالات | All statuses | options: all + the 4 row statuses below |
| Reset | Button Outline default `refresh` | مسح الفلاتر | Clear filters | clears all |
| Results | Body sm muted | {count} شحنة («4 شحنات») | {count} shipments | after filters |

Table (DataTable `nabdi/data-table.jsx` + `TwoLine`; Table Row Header/Row). Columns in logical order, widths from the Table Row slots:

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Purchase order (400, fills) | أمر الشراء / Purchase order | 2 lines: id Label sm «PO-1448-125» + Caption muted provider «شركة الواحة للمستلزمات» | `purchaseOrders.id` (`<bdi>`), `providers.name` | shown (226) |
| Products (200) | المنتجات / Products | 2 lines: «3 منتجات · 670 وحدة» / «شحنة SHP-77412»; not shipped: «لسا ما انشحنت» | lines count (AR plural: منتج واحد / منتجين / 3 منتجات) · Σ qty + unit (all lines same unit → that unit plural, e.g. «480 عبوة» / "480 bags"; else «وحدة» / "units"); caption = `trackingNo` in `<bdi>` | shown (200) |
| Arrival (170) | الوصول / Arrival | 2 lines: Hijri date «1 رجب 1448» + relative/time caption | `expectedAt` (`formatHijri`); caption: `arrivedAt` → «وصلت 10:20 ص» / "Arrived 10:20 AM"; today + `expectedBy` → «اليوم قبل 4 العصر» / "Today before 4 PM"; else «بكرة» / "Tomorrow", «بعد 4 أيام» / "In 4 days". (Figma shows relative, not the Gregorian twin) | hidden |
| Status (130) | الحالة / Status | Badge Soft | see below | shown |
| Total with VAT (120) | الإجمالي مع الضريبة / Total with VAT | AR/Price «8,452.50 ر.س» | `poTotalWithVat`, 2 decimals (EN drops ".00": "SAR 22,310") | hidden |
| Actions (48) | — | Icon Button Ghost sm `more` | row ⋯ (content not designed; propose «استلم الشحنة» (shipped only), «شوف أمر الشراء», «تواصل مع المزوّد») | shown |

Row status (derived from the PO):

| PO state | Badge | AR | EN |
|---|---|---|---|
| `shipped` + `arrivedAt` set | Warning Soft | وصلت، استلمها | Arrived, receive it |
| `shipped` | Primary Soft | في الطريق | On the way |
| `preparing` | Secondary Soft | قيد التجهيز | Preparing |
| `accepted` | Secondary Soft | قبلها المزوّد | Accepted |

Sort: arrived first, then `expectedAt` ascending (Figma order 125, 123, 121, 119).

**(d) Interactions**
- Row PO-1448-125 → Receive page (`75:3109`; 768 `76:5788`). Code: rows with status `shipped` → `/receiving/[poId]`; other rows → `/purchase-orders/[poId]` (not wired: cross-page).
- Tabs → `74:1357` / `74:2161`. «طلب إرجاع جديد» → Return sheet. Export, ⋯, filters icon (768): not wired.

---

### 5.2 Receipts tab (GRN)

**(a) Frames:** AR 1440 `74:1357` · AR 768 `74:3811` · EN 1440 `78:27005` · EN 768 `78:29955`.

**(b) Layout:** same skeleton as 5.1. Card footer = results text «عرض 1 إلى 4 من 38 سند» at the logical start + **Pagination Default** at the end (`nabdi/pager.jsx`; «السابق · 1 · 2 · … · 10 · التالي»). ⚠ 768 keeps Pagination **Default** (Stock used Compact at 768): follow Figma, or use Compact for consistency (5.C). Page size 10 (Figma shows 4 rows on page 1 of "10" pages: sample only).

**(c) Elements**

KPIs (all Neutral, Secondary soft badges). Logical order: Receipts · Matched the order · Batches added to stock · Received value. 768 rows: [Receipts, Matched], [Batches added, Received value].

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Receipts | `document-text` | سندات الاستلام / Receipts | 38 | «+6» | آخر 90 يوم / Last 90 days | count `receipts` (status ≠ draft) with `receivedAt` in the last 90 days; badge = vs the 90 days before |
| Matched the order | `tick-circle` | مطابقة للأمر / Matched the order | «92%» (`formatPercent`, 0 dp) | «+3%» | 35 من 38 سند / 35 of 38 receipts | matched ÷ all in the period |
| Batches added to stock | `box` | تشغيلات انضافت للمخزون / Batches added to stock | 126 | «+18» | بتواريخ انتهائها / With their expiry dates | count distinct `receipts.lines.batchId` in the period (⚠ Figma 126 = the live-batch total, coincidence; data will differ) |
| Received value | `wallet-money` | قيمة المستلم / Received value | «289,410 ر.س» | «+9%» | مع الضريبة / With VAT | Σ receipt value with VAT (below), whole riyals |

Filter Bar: as 5.1 (same search placeholder); results «38 سند» / "38 receipts". Period filters `receivedAt`. Status options: all · مطابق · فيه فرق.

Table:

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Receipt (400) | سند الاستلام / Receipt | 2 lines: «GRN-1448-091» + Caption «مستودع الخليج الطبي · PO-1448-118» | `receipts.id`, provider name, `poId` (both ids `<bdi>`) | shown |
| Received (200) | المستلم / Received | 2 lines: matched «5 منتجات · 740 وحدة» / «5 تشغيلات للمخزون»; discrepancy «580 من 600 وحدة» / «20 علبة كمامات تالفة» | lines count · Σ qtyReceived; caption = batch count (AR plural) or the issue: Σ qtyDamaged + unit + product short name + «تالفة» (EN "580 of 600 units" / "20 mask boxes damaged") | shown |
| Received on (170) | تاريخ الاستلام / Received on | 2 lines: «27 جمادى الآخرة 1448» / «استلمها سعد الدوسري» | `receivedAt` Hijri; caption «استلمها {name}» / "By {name}" from `byUserId`. ⚠ Figma uses feminine «استلمتها نورة الحربي»: `users` has no gender (WAVE2 gap #10) → neutral «استلام: {name}» until decided | hidden |
| Match (130) | المطابقة / Match | Badge | `receipts.status` | shown |
| Received value (120) | قيمة المستلم / Received value | AR/Price «15,640.00 ر.س» | derived: Σ qtyReceived × PO line `priceHalalas` → `withVat` (GRN-089: 280×3.90 + 200×22.80 + 100×10.70 = 6,722.00 → 7,730.30 ✓) | hidden |
| Actions (48) | — | Ghost sm `more` | propose «شوف أمر الشراء» → `/purchase-orders/[poId]`, «طلب إرجاع» → `?return=new&grn=<id>`, «شوف التشغيلات» → `/stock/batches?q=<grnId>` (batch search must match `grnId`; else first batch id) | shown |

| `receipts.status` | Badge | AR | EN |
|---|---|---|---|
| `matched` | Success Soft | مطابق | Matched |
| `discrepancy` | Warning Soft | فيه فرق | Discrepancy |
| `draft` (proposed, see 5.4) | Secondary Soft | مسودة | Draft |

**(d) Interactions:** rows not wired (no receipt detail designed, 5.D #6). Propose row click → `/purchase-orders/[poId]` (the PO detail shows batch + expiry per line). Tabs → `74:59` / `74:2161`.

---

### 5.3 Returns tab

**(a) Frames:** AR 1440 `74:2161` · AR 768 `74:4473` · EN 1440 `78:28100` · EN 768 `78:30807`.

**(b) Layout:** as 5.1 (footer text only, no Pagination: «عرض 1 إلى 4 من 4 مرتجعات»).

**(c) Elements**

KPIs (Neutral, Secondary soft). Logical order: Open returns · Returns value · Returned as credit · Average resolution. 768 rows: [Open returns, Returns value], [Returned as credit, Average resolution].

| KPI | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| Open returns | `refresh` | مرتجعات مفتوحة / Open returns | 2 | «2» | بانتظار رد المزوّد / Awaiting the provider | status ∈ {`awaiting-provider`, `provider-agreed`, `replacement-offered`}. ⚠ data = 3 (RET-009 replacement offered, RET-013 agreed, RET-014 awaiting): either count only `awaiting-provider` (=1) or all open (=3); caption says "awaiting the provider" → propose open = not credited/rejected, caption «مفتوحة» semantics, flag |
| Returns value | `wallet-money` | قيمة المرتجعات / Returns value | «2,937 ر.س» | «4» | آخر 90 يوم / Last 90 days | Σ return value with VAT (below) of returns created in the period; badge = count |
| Returned as credit | `info-circle` | رجعت كرصيد / Returned as credit | «1,352 ر.س» | «1» | عند المزوّدين / With providers | Σ value of `credited` returns; badge = count |
| Average resolution | `timer-1` | متوسط وقت الحل / Average resolution | «3 أيام» / "3 days" | «−1» | من الطلب للرد / From request to reply | mean (`resolvedAt` − `createdAt`) days over resolved returns; badge vs previous period |

Filter Bar: as 5.1; results «4 مرتجعات» / "4 returns"; period filters `createdAt`; Status options: all + 4 (5) statuses.

Table:

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Return (400) | المرتجع / Return | 2 lines: «RET-1448-014» + Caption provider «شركة الواحة للمستلزمات» | `returns.id`, provider | shown |
| Product & reason (200) | المنتج والسبب / Product & reason | 2 lines: «كمامات 3 طبقات · 20 علبة» / «تالف عند الاستلام» | first line: product short name · qty + unit; caption `lines[0].reason` (`pick`) | shown |
| Date (170) | التاريخ / Date | 2 lines: «24 جمادى الآخرة 1448» / «من GRN-1448-089» | `createdAt` Hijri; caption «من {grnId}» / "From {grnId}" | hidden |
| Status (130) | الحالة / Status | Badge | below | shown |
| Value with VAT (120) | القيمة مع الضريبة / Value with VAT | AR/Price «89.70 ر.س» | derived: Σ qty × PO line price → `withVat` (20 × 3.90 = 78.00 → 89.70 ✓) | hidden |
| Actions (48) | — | Ghost sm `more` | propose «شوف السند» → `/receiving/receipts?q=<grnId>`, «تواصل مع المزوّد», «ألغِ الطلب» (awaiting only) | shown |

| `returns.status` | Badge | AR | EN |
|---|---|---|---|
| `awaiting-provider` | Warning Soft | بانتظار المزوّد | Awaiting provider |
| `provider-agreed` | Primary Soft | وافق المزوّد | Provider agreed |
| `credited` | Success Soft | رجع كرصيد | Credited |
| `rejected` | Destructive Soft | رفضه المزوّد | Rejected |
| `replacement-offered` (in data: RET-1448-009; **not designed**) | Info Soft (proposed) | عرض يبدّلها (proposed) | Replacement offered (proposed) |

**(d) Interactions:** rows not wired. `?ret=<id>` highlights a row (Dashboard link). Tabs → `74:59` / `74:1357`.

---

### 5.4 Receive page (PO-1448-125)

**(a) Frames:** AR 1440 `75:3109` · AR 768 `76:5788` · EN 1440 `78:31613` · EN 768 `78:32546`.

**(b) Layout, 1440** (Content `gap-6`):
1. **Page Header** Desktop, **no buttons** (actions sit at the page end).
2. **Alert Info** full width (1120×78).
3. **Card / Lines** (1120, `p-6 gap-4`): Card header (Title + Body sm muted) → Lines header row → 3 line rows → Alert Warning → checkbox row. Line rows are a **form grid**, not a DataTable: `grid` with columns (logical order) Product `1fr` (≈304) · Ordered 96 · Received 120 · Batch number 170 · Expiry date 170 · Condition 150, `gap-3` (12), rows 46 high, `items-center`. Header cells are DS Label (sm) with the required «*» (Received, Batch, Expiry; Condition Required=No at 1440 but Yes at 768: make it required).
4. **Columns** row `flex gap-6`, **equal height** (`items-stretch`): **Card / Receiver** (fills, ≈696) first, **Card / Summary** (400 fixed) second. Each card has a Spacer (`flex-1`) so the Summary totals box + caption stay pinned to the bottom and the Receiver card grows to the same height.
5. **Actions** row at the logical **end** (AR: left; EN: right), `gap-3`: Outline «احفظ مسودة» + Default «أكّد الاستلام» (primary rightmost AR / last EN; use `primaryRightmost`).

**Layout, 768** (Content `p-6 gap-6`, 656): Page Header Mobile (no buttons, no round primary) → Alert → **Card / Lines** with **one bordered block per product** (`rounded-lg border p-3 gap-3`, 606): Titles (name Label + Caption «NG-L-100 · المطلوب 250 علبة») → Row A `grid-cols-2 gap-3`: Batch number Field · Received Field → Row B: Condition Field · Expiry date Field (every control wrapped in a DS Field with its Label, since there is no header row) → Warning Alert → checkbox row → **Card / Receiver** → **Card / Summary** (stacked, Receiver first) → Actions row (same two buttons, at the logical end). Use `supply/action-row.jsx` with `showFrom="all"`, or a plain end-aligned row: the buttons are the page's only actions at both sizes.

**(c) Elements**

| Element | DS → code | Props | Icon | AR | EN | Data / notes |
|---|---|---|---|---|---|---|
| Title | Page Header | Desktop / Mobile | — | استلام شحنة PO-1448-125 | Receive shipment PO-1448-125 | id in `<bdi>`; AR line starts with Arabic so no RLM needed |
| Subtitle | Page Header description | — | — | شركة الواحة للمستلزمات · شحنة SHP-77412 · وصلت 1 رجب 1448 الساعة 10:20 ص | Al Waha Supplies Co. · Shipment SHP-77412 · Arrived 1 Rajab 1448 at 10:20 AM | provider name · `trackingNo` · `arrivedAt` (Hijri + `formatTime`). Not arrived yet → drop the «وصلت…» clause (propose «متوقعة {date}» / "Expected {date}") |
| How-to alert | Alert (`ui/alert.jsx`) | Info, Show description | `info-circle` | طابق اللي وصل فعلاً / لكل منتج اكتب الكمية المستلمة ورقم التشغيلة وتاريخ الانتهاء من الكرتون. اللي تأكده ينضاف لمخزون فرع النخيل على طول. | Match what actually arrived / For each product, enter the received quantity, batch number and expiry date from the carton. Whatever you confirm goes straight into Al Nakheel stock. | branch = PO `branchId` short name |
| Lines card title | Card header (Title + Body sm muted) | — | — | المنتجات المستلمة / 3 منتجات · 670 وحدة مطلوبة | Received products / 3 products · 670 units ordered | count + Σ qty ordered |
| Header labels | Label (`ui/label.jsx`) sm, Required | — | — | المنتج · المطلوب · المستلم* · رقم التشغيلة* · تاريخ الانتهاء* · الحالة | Product · Ordered · Received* · Batch number* · Expiry date* · Condition | 1440 only |
| Product cell | text | Label + Caption muted | — | «قفازات نيتريل مقاس L (100 قطعة)» / «NG-L-100» | "Nitrile gloves size L (100 pcs)" / "NG-L-100" | `products.name`, `products.code` (data: `NS-GLV-L100`, aliases hold `NG-L-100`; render the canonical code, 5.C) |
| Ordered cell | text Body sm | — | — | «250 علبة» | "250 boxes" | PO line qty + unit |
| Received qty | Input (`ui/input.jsx`) | default; **`aria-invalid` (Invalid) when received < ordered** (masks row) | — | «250» / «280» | same | integer 0…ordered; LTR digits. Invalid here is a "check this" highlight, not an error: it doesn't block confirm (5.D #2) |
| Batch number | Input | Filled | — | «B-2612-0318» | same | prefilled from PO line `batchNo` (provider's shipping notice); LTR input; regex `B-YYMM-NNNN` |
| Expiry date | Date Field Hijri (`nabdi/date-field.jsx` + `nabdi/date-picker.jsx`) | Filled | `calendar-1` | «29/08/1449» | same | prefilled from PO line `expiry`; store ISO Gregorian; must be after today |
| Condition | Select (`nabdi/responsive-select.jsx`) | Filled | `arrow-down-2` | سليم · فيه تالف | Good · Damaged | propose options: `good` سليم / Good · `damaged` فيه تالف / Damaged · `short` ناقص / Short · `wrong` صنف غلط / Wrong item (last two `_proposed`) |
| Discrepancy alert | Alert | Warning, Show description | `danger` | فيه فرق في الكمامات / وصل 280 علبة سليمة من 300، و20 علبة تالفة لأن الكرتون رقم 4 مبلول. بنسجّل الفرق في سند الاستلام. | Mismatch on the masks / 280 of 300 boxes arrived in good condition; 20 are damaged because carton 4 is wet. We record the difference on the receipt. | shown when any line received < ordered; one alert per affected line (or one combined). The cause clause («لأن الكرتون رقم 4 مبلول») comes from the user's note and can't be generated: use the template without it (`discrepancy.body`, 5.M) |
| Open return | Checkbox (`ui/checkbox.jsx`) + Body sm label | Checked by default | — | افتح طلب إرجاع للـ 20 علبة التالفة وأرسله للمزوّد | Open a return request for the 20 damaged boxes and send it to the provider | shown only when Σ damaged > 0 |
| Receiver card title | Card header | — | — | بيانات الاستلام | Receipt details | — |
| Received by* | Field + Select | Required | — | استلمها / «سعد الدوسري» | Received by / "Saad Al Dosari" | `users` of the PO branch with a stock or admin role; default = current user |
| Received on* | Field + Date Field Hijri | Required | — | تاريخ الاستلام / «01/07/1448» | Received on / "01/07/1448" | default `settings.today`; not in the future |
| Notes | Field + Textarea (`ui/textarea.jsx`, height hugs) | optional | — | ملاحظات / «الكرتون رقم 4 مبلول من تحت، صوّرناه وأرفقنا الصورة.» | Notes / "Carton 4 is wet at the bottom; we photographed it and attached the photo." | `receipts.note`. "Attached the photo": no attachment control designed (5.D #5) |
| Summary card | Card + Summary lines (`supply/summary-box.jsx` for the totals) | — | — | ملخص الاستلام | Receipt summary | — |
| Summary lines | label Body sm muted (start) · value Label (end) | — | — | المطلوب «670 وحدة» · المستلم سليم «650 وحدة» (`text-success`) · تالف «20 علبة كمامات» (`text-warning`) · ينضاف للمخزون «3 تشغيلات · فرع النخيل» | Ordered "670 units" · Received in good condition "650 units" · Damaged "20 mask boxes" · Added to stock "3 batches · Al Nakheel" | live: Σ ordered, Σ received, Σ damaged (+ product short name when one product), distinct batch count with qty > 0 · branch |
| Totals box | SummaryBox `bg-muted` | — | — | قبل الضريبة «7,272.00 ر.س» · ضريبة القيمة المضافة 15% «1,090.80 ر.س» · قيمة المستلم مع الضريبة «8,362.80 ر.س» (Title) | Before VAT · VAT 15% · Received value with VAT | Σ qtyReceived × PO line price; `vat`, `withVat` (`lib/money.js`) |
| Footnote | Caption muted | — | — | الفاتورة تصدر على الكمية المستلمة السليمة. | The invoice is issued on the quantity received in good condition. | — |
| Save draft | Button | Outline / default | — | احفظ مسودة | Save draft | see flow |
| Confirm | Button | Default / default, icon start | `tick-circle` | أكّد الاستلام | Confirm receipt | → Confirm dialog |

**(d) Interactions:** Save draft → Awaiting receipt (`74:59`; 768 `74:2966`). Confirm → Confirm dialog (`76:3492`; 768 `76:6553`). Header has no back button: the breadcrumb «الاستلام والمرتجعات» returns to the tab. Leaving with unsaved edits: propose a confirm (not designed).

**Who can open it:** only POs with status `shipped` (the only legal move into `delivered`, `po-status.js`). Other statuses → redirect to `/purchase-orders/[id]`. A PO with a saved draft receipt reopens with the draft values.

---

### 5.5 Confirm dialog

**(a) Frames:** AR 1440 `76:3492` (dialog 512×476, centred, scrim `foreground/40` → `bg-overlay`) · AR 768 `76:6553` (same dialog, centred at 768) · EN `78:33371` / `78:35462`. Background = the receive page.

**(b) Layout:** `nabdi/responsive-dialog.jsx` `kind="dialog"` (Dialog 512 from 768 up, Bottom Sheet below), `p-6 gap-5`. Header: Title + description + close (Icon Button Ghost sm `nabdi-x`). Body `gap-4` of label/value lines (no muted box): label Body sm muted at the start, value Label at the end. Footer: buttons hug, end-aligned: Outline «إلغاء» + Default «أكّد الاستلام».

| Line | AR label → value | EN | Data |
|---|---|---|---|
| Title | تأكّد الاستلام؟ | Confirm the receipt? | — |
| Description | بعد التأكيد تنضاف التشغيلات للمخزون، وما تقدر تعدّل الكميات. | Once confirmed, the batches go into stock and the quantities can’t be edited. | — |
| PO | أمر الشراء → «PO-1448-125» | Purchase order → "PO-1448-125" | `<bdi>` |
| GRN | سند الاستلام → «GRN-1448-092 (جديد)» | Receipt → "GRN-1448-092 (new)" | preview = `nextDocNo(receipts ids, 'GRN', 1448)`; the server allocates the real one inside the lock (may differ if someone confirms first) |
| Good | المستلم سليم → «650 وحدة» (`text-success`) | Received in good condition → "650 units" | Σ qtyReceived |
| Damaged | تالف → «20 علبة كمامات» (`text-warning`) | Damaged → "20 mask boxes" | hide when 0 |
| Return | طلب إرجاع → «RET-1448-015 (جديد)» | Return request → "RET-1448-015 (new)" | only when the checkbox is on and damaged > 0 |
| Batches | ينضاف للمخزون → «3 تشغيلات · فرع النخيل» | Added to stock → "3 batches · Al Nakheel" | — |
| Value | قيمة المستلم مع الضريبة → «8,362.80 ر.س» (Title) | Received value with VAT → "SAR 8,362.80" | — |

**(d) Interactions:** close / Cancel → receive page (`75:3109`). Confirm → Received toast frame (`76:3842`): toast over the Receipts tab with the new GRN row on top, count «عرض 1 إلى 4 من 39 سند».

### 5.6 Flow 5: receive → confirm → GRN + batches + movements (step by step)

1. **Open** `/receiving/PO-1448-125` (row click or Dashboard `?po=`). Server reads PO, provider, products, branch users. Form defaults: per PO line `qtyReceived = qty`, `batchId = line.batchNo ?? ''`, `expiry = line.expiry ?? null`, `condition = 'good'`; `byUserId = session user`; `receivedOn = today`; or the saved draft.
2. **Edit** (client only). Live: Invalid on received < ordered; `damaged = condition==='damaged' ? ordered − received : 0`; `short = condition!=='damaged' ? ordered − received : 0`; discrepancy alert, checkbox and summary update.
3. **Validate on Confirm click** (client, then server): every line with qtyReceived > 0 needs a valid batch number and an expiry after today (or none for no-expiry products, as Add batch); qty integer 0…ordered (over-receipt not designed → error `qtyOverOrdered_proposed`); at least one line > 0; date not in the future.
4. **Dialog** shows previews (5.5).
5. **POST** `/api/actions/receiving/confirm` `{ poId, receivedOn, byUserId, note, openReturn, lines:[{ productId, qtyReceived, batchId, expiry, condition }] }`. Server, inside one `withStoreLock`:
   1. PO must be `shipped` (else `poTransition`, 409).
   2. **Batches** (`batches`), per line with qtyReceived > 0:
      - batch id new → insert `{ id, productId, branchId: po.branchId, qtyOnHand: qtyReceived, qtyReserved: 0, costHalalas: PO line priceHalalas, priceHalalas: <see note>, expiry, status: derived (in-stock, or near-expiry inside `nearExpiryWindowDays`, DATA_MODEL decision 6.40), receivedAt: at, grnId, providerId: po.providerId }`;
      - batch id exists with the same productId, branch and expiry → **top up** `qtyOnHand += qtyReceived` (⚠ needed for the seed: B-2612-0318 and B-2611-0907 already exist from GRN-1448-089 with the same expiries, 5.C);
      - exists with another product / expiry → `batchExists` (409).
      - **Selling price** of a new batch: not in the form. Propose the product's latest live batch `priceHalalas`; else cost × (1 + `minMarginPct`). Stock › Batches lets the user change it.
   3. **Movements**: one `receive` row per line, `qty: +qtyReceived`, `ref: { type: 'receipt', id: GRN }`, `partyId: providerId`, `byUserId` (same shape as the seed `mv-0001`). Damaged units never enter stock: no movement.
   4. **Receipt** (`receipts`): `{ id: GRN-1448-NNN (nextDocNo), poId, providerId, branchId, receivedAt: receivedOn + time, byUserId, lines:[{ productId, qtyOrdered, qtyReceived, qtyDamaged, batchId, expiry, condition, issue: {ar,en} | null }], status: any line short or damaged ? 'discrepancy' : 'matched', durationMin: minutes from po.arrivedAt (null if not set), note }`.
   5. **PO**: `status = next(po, 'deliver')` → `delivered`; `deliveredAt = at`; `receiptIds.push(GRN)`; `history.push({ status: 'delivered', at, byUserId })`. "Received short" (مستلم بنواقص) is **not a PO status**: the PO module derives it from `delivered` + a `discrepancy` receipt.
   6. **Return** (when `openReturn` and Σ damaged > 0): `returns` row `{ id: RET-1448-NNN, providerId, poId, grnId, lines:[{ productId, batchId, qty: damaged, reason: { ar: 'تالف عند الاستلام', en: 'Damaged on arrival' }, reasonKey: 'damaged' }], compensation: 'credit', status: 'awaiting-provider', createdAt: at, resolvedAt: null, fromReceipt: true }`. No movement (the goods never entered stock).
   7. **Invoice** (Invoices module contract): the payable is the **good** quantity. If no purchase invoice exists for the PO → create a draft `kind: 'purchase'` invoice from the receipt lines (status `awaiting-payment` once the provider's number arrives). If one exists (seed: WH-INV-20931 was issued for the full 8,452.50) → leave the provider's document, add `expectedTotal` = received value with VAT so Invoices can flag the 89.70 difference (5.C). Lead decision.
   8. Optional notification (`notifications` kind `po-received`, proposed) for the purchasing user.
   Return `{ grnId, returnId?, batchIds }`.
6. **Client**: close dialog → `notify.success({ title: «استلمت الشحنة وانضافت للمخزون», description: «3 تشغيلات انضافت لمخزون فرع النخيل», action: «افتحه» → /receiving/receipts?grn=<id> })` → `router.push('/receiving/receipts')` (new GRN on top). Toast position: bottom-start in AR (x 24), bottom-right in EN (sonner default per `dir`).
7. **Errors**: `notify.error(t(code))` with `common.errors.*` (`poTransition`, `batchExists`, `batchNoInvalid`, `expiryInvalid`, `qtyInvalid`) + the new receiving codes (5.M `errors`).

**Save draft** (not in DATA_MODEL): propose `receipts` row with `status: 'draft'` and the form values, no stock, PO unchanged; Awaiting row then shows the PO with caption «فيه مسودة استلام» (proposed); toast `_proposed` «حفظنا المسودة» / "Draft saved"; → `/receiving`. Drafts are excluded from Receipts lists and KPIs.

---

### 5.7 Received toast

**(a) Frames:** AR `76:3842` · EN `78:34336` (1440 only). Background = Receipts tab with the new row GRN-1448-092 on top (Warning «فيه فرق», «650 من 670 وحدة» / «20 علبة كمامات تالفة», «1 رجب 1448» / «استلمها سعد الدوسري», «8,362.80 ر.س»), footer «عرض 1 إلى 4 من 39 سند».

| Element | DS → code | AR | EN |
|---|---|---|---|
| Toast | Toast Success (`ui/sonner.jsx` via `nabdi/notify.js`), Show description + action, `tick-circle` in a success-soft circle | استلمت الشحنة وانضافت للمخزون | Shipment received and added to stock |
| Description | Caption muted | {count} تشغيلات انضافت لمخزون {branch} («3 تشغيلات انضافت لمخزون فرع النخيل») | {count} batches added to {branch} stock |
| Action | Button Outline sm | افتحه | Open |

Action not wired in Figma → propose `/receiving/receipts?grn=<id>` (row highlight), since no receipt detail exists.

---

### 5.8 Return sheet

**(a) Frames:** AR 1440 `76:4235` (sheet 400 at the logical end = left in AR, full height) · AR 768 `76:6671` (side sheet kept at md) · EN `78:36337` / `78:37545` (sheet on the right). Background = Returns tab.

**(b) Layout:** `nabdi/responsive-dialog.jsx` `kind="sheet"` side end, 400, `p-6 gap-6`. Header: Title + description + close `nabdi-x`. Body `gap-4` (scrolls). Footer: 2 equal-width buttons (Outline «إلغاء» + Default «أرسل طلب الإرجاع»).

| Field | Control (DS → code) | AR label / value / helper | EN | Data |
|---|---|---|---|---|
| Title / description | — | طلب إرجاع جديد / رجّع منتج تالف أو غلط أو قريب انتهاء للمزوّد اللي اشتريته منه. | New return request / Send a damaged, wrong or near-expiry product back to the provider you bought it from. | — |
| Receipt* | Field + Select | سند الاستلام / «GRN-1448-091 · مستودع الخليج الطبي» | Receipt / "GRN-1448-091 · Gulf Medical Depot" | `receipts` (status ≠ draft), newest first; option = id `<bdi>` · provider. Prefill from `?grn=` |
| Product and batch* | Field + Select | المنتج والتشغيلة / «شاش معقم 10×10 · B-2612-0544» | Product and batch / "Sterile gauze 10×10 · B-2612-0544" | lines of the chosen receipt: product short name · batchId. Disabled until a receipt is picked |
| Quantity* + Reason* | row `grid-cols-2 gap-3` (logical order Quantity, Reason) | الكمية «15» + helper «من 150 علبة مستلمة» · السبب «تالف» | Quantity "15" + "Of 150 boxes received" · Reason "Damaged" | qty Input: integer 1…min(line qtyReceived − already returned, batch free qty). Reason Select options (proposed keys): `damaged` تالف / Damaged · `wrong-item` صنف غلط / Wrong item · `near-expiry` قريب انتهاء / Near expiry · `short-dated` (no) · `other` غير كذا / Other |
| Compensation* | Field + Select | طريقة التعويض / «رصيد عند المزوّد» | Compensation / "Credit with the provider" | options (proposed keys): `credit` رصيد عند المزوّد / Credit with the provider · `refund` استرجاع المبلغ / Refund · `replacement` تبديل الكمية / Replacement |
| Details | Field + Textarea (hug) | التفاصيل / «العبوات مفتوحة من المصنع ومو معقمة، أرفقنا الصور.» | Details / "Packs arrived open and not sterile; photos attached." | `returns.details` (new field). "Photos attached": no upload control (5.D #5) |
| Summary | `supply/summary-box.jsx` muted | قيمة المرتجع قبل الضريبة «267.00 ر.س» · ضريبة القيمة المضافة 15% «40.05 ر.س» · الإجمالي «307.05 ر.س» (Title) | Return value before VAT · VAT 15% · Total | qty × PO line price; `vat` / `withVat` |
| What happens alert | Alert Info, description | وش يصير بعدين؟ / المزوّد يرد خلال 3 أيام عمل. لو وافق، تطلع الكمية من المخزون لما يستلمها. | What happens next? / The provider replies within 3 working days. If they agree, the quantity leaves your stock when they collect it. | static |
| Footer | Buttons `flex-1` | إلغاء · أرسل طلب الإرجاع | Cancel · Send return request | primary rightmost AR / last EN |

**(d) Interactions:** close / Cancel / Send → Returns tab (`74:2161`). Opened from Awaiting/Receipts it still lands on Returns after sending.

### 5.9 Flow 6: return sheet → return request (step by step)

1. Open (`?return=new`, optional `grn`, `batch`). Pick receipt → product/batch → qty/reason/compensation; summary updates live.
2. **POST** `/api/actions/receiving/return` `{ grnId, productId, batchId, qty, reasonKey, compensation, details }`. Server (`withStoreLock`): receipt exists; line exists; qty integer 1…max (`qtyTooHigh`); allocate `RET-1448-NNN` (`nextDocNo`, 3 digits).
3. **Writes**: `returns` row `{ id, providerId: receipt.providerId, poId, grnId, lines:[{ productId, batchId, qty, reason: {ar,en} from reasonKey, reasonKey }], compensation, details, status: 'awaiting-provider', createdAt: at, resolvedAt: null }`.
4. **Stock**: per the Figma alert, stock leaves only when the provider collects. Proposal: at request, **hold** the qty (`batches.qtyReserved += qty`, so it can't be sold or listed; release on `rejected`); when the provider collects (`credited` / `replacement` done) → `qtyOnHand −= qty`, `qtyReserved −= qty`, `movements` `{ type: 'return', qty: −qty, ref: { type: 'return', id } }` (as seed RET-1448-012 / `mv-0144`). Holding via `qtyReserved` needs the lead's OK (Stock owns batches; reserve is today SO-only).
5. **Client**: toast not drawn → `_proposed` «أرسلنا طلب الإرجاع RET-1448-016 للمزوّد» / "Return request RET-1448-016 sent to the provider"; `router.push('/receiving/returns')` with the new row on top.
6. Provider-side transitions (agree / reject / credit / replacement) are outside this build (no provider portal); they stay seed-only. A manual «سجّل رد المزوّد» row action is a proposal, not designed.

---

### 5.10 States (1440 only; at 768 reuse the blocks stacked: KPIs 2×2)

| State | Frames AR / EN | Layout | Copy AR / EN | Action |
|---|---|---|---|---|
| Loading | `76:7539` / `78:38510` | Page top (Export + New return stay; Tabs) → 4 Skeleton Card 262×193 `gap-6` → Skeleton 1120×48 (filter bar) → Skeleton 1120×560 (table). `ui/skeleton.jsx` | — | — |
| Empty (Awaiting tab, nothing to receive) | `76:7676` / `78:39225` | Page top → card `rounded-xl border p-6` 1120×416, Empty (`ui/empty.jsx`) centred, 680 wide, icon tile `truck-fast` (primary-soft circle) | «ما فيه شحنات تنتظر الاستلام» / "No shipments waiting to be received"; «أول ما يشحن المزوّد أمر شراء، تلقى الشحنة هنا عشان تستلمها وتطابقها.» / "As soon as a provider ships a purchase order, the shipment shows up here for you to receive and match." | Button Default «شوف أوامر الشراء» / "View purchase orders" → `/purchase-orders` (not wired) |
| Error | `76:7811` / `78:39937` | Page top → Error row `flex gap-4 items-center`: Alert Destructive (`info-circle`, fills) + Outline default `refresh` «حاول مرة ثانية» at the logical end → 4 Skeleton stats → Skeleton 1120×560 | «ما قدرنا نحمّل الشحنات» / "We couldn’t load the shipments"; «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» / "Something went wrong with the connection. Try again, and contact support if it keeps happening." | Try again → `router.refresh()` (Figma → `74:59`) |

Not designed (`_proposed`): Receipts empty «ما عندك سندات استلام للحين» / "No receipts yet"; Returns empty «ما عندك مرتجعات» / "No returns" + «طلب إرجاع جديد»; filtered-empty «ما لقينا شي يطابق بحثك» + «مسح الفلاتر»; receive page loading (skeleton of the Lines card) and error; receive page for a PO that's not shipped → redirect (5.4); Empty/Error per tab reuse the same pattern with the tab noun («ما قدرنا نحمّل السندات» / «المرتجعات»).

---

### 5.D DS gaps (Receiving)

| # | Item | Kind | What builders do |
|---|---|---|---|
| 1 | **Editable line grid** (header Labels + one row of controls per product at 1440; one bordered block with 2×2 Fields per product at 768). No DS set; the DataTable is read-only | Compose | local `receiving/receive-lines.jsx` from Label, Input, DateField, ResponsiveSelect, Field; CSS grid with the column widths in 5.4 |
| 2 | **Input "Invalid" used as a warning** (short qty is allowed). DS Input has no warning state | Gap | use `aria-invalid` styling as Figma shows, but never block submit; ask the design chat for a Warning input state |
| 3 | **Two equal-height cards with a pinned totals box** (Receiver fills, Summary 400) | Compose | `flex items-stretch`, `flex-1` spacer; already the Supply convention |
| 4 | **Label/value list in a dialog body** (Confirm dialog, no muted box) | Compose | `supply/summary-box.jsx` with a transparent tone, or a `dl` with the same line styles (propose `tone="plain"` on SummaryBox: lead-owned) |
| 5 | **Attachments** ("صوّرناه وأرفقنا الصورة", "أرفقنا الصور"): copy implies photo upload, no control designed | Not designed | leave out; flag to the design chat |
| 6 | **Receipt detail and return detail** don't exist (rows and toast action «افتحه» have no target) | Not designed | row highlight + ⋯ menu (5.2/5.3); a detail sheet needs design |
| 7 | Row ⋯ menus (all three tables), filters sheet (768), Export, Save-draft toast, return toast, unsaved-changes guard, provider-reply actions | Not designed | DS Dropdown Menu (`ui/dropdown-menu.jsx` / ResponsiveMenu) / Sheet / Toast with `_proposed` copy |
| 8 | Period preset «آخر 90 يوم» in the Date Field slot | Known (WAVE2 #6) | Select of periods |
| 9 | Detached Dialog 512 / Sheet 400 and scrim `foreground/40` | Known | `nabdi/responsive-dialog.jsx`, `bg-overlay` |
| 10 | Status badge for `replacement-offered` (RET-1448-009) has no design | Gap | Info Soft «عرض يبدّلها» (proposed) |
| 11 | Mobile Page Header on the receive page has no actions at all (the round primary is gone); the page's actions are the end row | OK / pattern | `supply/action-row.jsx` `showFrom="all"` or a plain end row |
| 12 | Fixed Table Row columns (400/200/170/130/120/48; 768 keeps 226/200/130/48) | Known | DataTable `hideBelow: 'lg'` on Arrival/Date and Value |

### 5.C Copy-rule and consistency problems (Receiving), report only

**Copy rules**
- No formal «تم …» anywhere. No ghost text buttons (Ghost only on ⋯ and close). No gold. Button order correct in all footers and the receive actions.
- **Retry wording**: Error button «حاول مرة ثانية» while Stock/Dashboard use «جرّب مرة ثانية» (and this very alert says «جرّب مرة ثانية»). Pick «جرّب مرة ثانية».
- **Gendered verbs**: «استلمها سعد» / «استلمتها نورة» (Receipts caption) and the field label «استلمها». `users` has no gender (WAVE2 gap #10).
- «المستلم» is ambiguous: header of the quantity column in Receipts and in the receive form, and reads as "the receiver" (person). EN uses "Received". Suggest «الكمية المستلمة» in the receive header.
- **LRM leaks**: «‎92%‎» reached EN ("‎92%‎"); AR «ضريبة القيمة المضافة ‎15%‎». In code use `formatPercent` + `<bdi>`, never literal marks.
- **Status vs Condition collision** (DESIGN_LOG): AR uses «الحالة» for both the row Status and the receive-form Condition; EN distinguishes them. Message keys must stay separate (`table.status` vs `receive.condition`); suggest the AR form label «حالة البضاعة».
- Condition column label is Required=No at 1440 and Yes at 768.
- Icons: header primary «طلب إرجاع جديد» uses `refresh`, the Open-returns KPI uses `refresh` too, and Returned-as-credit uses `info-circle` (placeholder-looking; suggest `money-recive`/`wallet-add`). Export uses `export` here vs `document-download` in Stock.
- **EN meaning shifts**: AR «تالف عند الاستلام» vs data reason «وصلت تالفة»; AR «قرب الانتهاء: أقل من 6 أشهر» vs data «قريبة الانتهاء، أقل من 6 شهور»; EN "Near expiry: under 6 months". Render the data `reason` (Returns own the text).
- Unit nouns vary: «480 عبوة» / "480 bags" vs «670 وحدة» / "units": derive from product units (5.1).
- Receipts at 768 keeps Pagination Default (Stock uses Compact at 768).
- Discrepancy alert cause («لأن الكرتون رقم 4 مبلول») is user-note content inside system copy.

**Figma vs DATA_MODEL (data wins)**
- **Batch ids collide**: PO-125's lines carry B-2612-0318 and B-2611-0907, which already exist in the seed from GRN-1448-089 / PO-116 (same product, same expiry). Receiving must top them up (5.6 §5.2) or the seed should give PO-125 new batch numbers. B-2610-0221 (caps) is new. Lead decision.
- **Product codes**: Figma NG-L-100 / MS-3P-50 / CP-SRG-100 → canonical NS-GLV-L100 / NS-MSK-3P50 / NS-CAP-100 (decision 2). Mask name: Figma «كمامات طبية 3 طبقات (50 قطعة)» / "Medical masks 3-ply (50 pcs)" vs data «كمامات جراحية 3 طبقات (50)» / "Surgical masks 3-ply (50)".
- **Invoice**: WH-INV-20931 is seeded for the full 8,452.50 (decision 8), while the receive page says the invoice follows the good quantity (8,362.80). See 5.6 step 5.7.
- KPIs that won't match: Discrepancies this month 3 (data 0 in Rajab / 2 in 30 days); Open returns 2 (data 3 with RET-009); Receipts 38 (data 39 before the new one; `matched` 37 / `discrepancy` 2 vs Figma 35 / 3); Batches added 126; Received value 289,410; Returns value 2,937 (data Σ of 5 returns differs). All derived; numbers will differ from the frames.
- Awaiting receipt excludes the `approved` PO-1448-126 (awaiting provider acceptance): Figma shows accepted / preparing / shipped only. Keep that rule.
- `receipts` already carries `providerId`, `qtyDamaged`, `condition`, `durationMin`, `note` (beyond DATA_MODEL §2): document them. `returns` needs `compensation`, `details`, `reasonKey`, `fromReceipt` (new).

### 5.M Messages (`receiving.*`)

Placeholders: `{count}`, `{qty}`, `{ordered}`, `{received}`, `{damaged}`, `{unit}` (already pluralised by the caller), `{product}`, `{provider}`, `{branch}`, `{id}`, `{grn}`, `{po}`, `{date}`, `{time}`, `{name}`, `{days}`, `{minutes}`, `{amount}`, `{from}`, `{to}`, `{total}`. Ids and amounts are passed pre-formatted (bidi-isolated by the component).

AR (`messages/ar/receiving.json`):

```json
{
  "title": "الاستلام والمرتجعات",
  "subtitle": "استلم الشحنات وطابقها مع أمر الشراء، وتنضاف تشغيلاتها للمخزون. وأي تالف أو غلط رجّعه للمزوّد.",
  "crumbs": { "home": "الرئيسية", "module": "الاستلام والمرتجعات" },
  "actions": {
    "exportList": "صدّر القائمة",
    "newReturn": "طلب إرجاع جديد",
    "clearFilters": "مسح الفلاتر",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "tryAgain": "حاول مرة ثانية",
    "viewPurchaseOrders": "شوف أوامر الشراء",
    "saveDraft": "احفظ مسودة",
    "confirmReceipt": "أكّد الاستلام",
    "cancel": "إلغاء",
    "close": "إغلاق",
    "sendReturn": "أرسل طلب الإرجاع",
    "open": "افتحه"
  },
  "tabs": { "awaiting": "بانتظار الاستلام", "receipts": "سندات الاستلام", "returns": "المرتجعات" },
  "filters": {
    "search": "دوّر برقم الأمر أو السند أو المزوّد",
    "allBranches": "كل الفروع",
    "allStatuses": "كل الحالات",
    "last90Days": "آخر 90 يوم",
    "last30Days_proposed": "آخر 30 يوم",
    "thisYear_proposed": "هالسنة",
    "resultsShipments": "{count, plural, one {شحنة واحدة} two {شحنتين} few {# شحنات} many {# شحنة} other {# شحنة}}",
    "resultsReceipts": "{count, plural, one {سند واحد} two {سندين} few {# سندات} many {# سند} other {# سند}}",
    "resultsReturns": "{count, plural, one {مرتجع واحد} two {مرتجعين} few {# مرتجعات} many {# مرتجع} other {# مرتجع}}"
  },
  "footer": {
    "shipments": "عرض {from} إلى {to} من {total} شحنات",
    "receipts": "عرض {from} إلى {to} من {total} سند",
    "returns": "عرض {from} إلى {to} من {total} مرتجعات"
  },
  "kpi": {
    "awaiting": "بانتظار الاستلام",
    "arriveToday": "{count} توصل اليوم",
    "theirValue": "قيمتها",
    "withVat": "مع الضريبة",
    "avgReceivingTime": "متوسط وقت الاستلام",
    "minutes": "{minutes} دقيقة",
    "arrivalToConfirm": "من الوصول للتأكيد",
    "discrepanciesMonth": "فروقات هالشهر",
    "shortagesOrDamage": "نواقص أو تالف",
    "receipts": "سندات الاستلام",
    "last90Days": "آخر 90 يوم",
    "matched": "مطابقة للأمر",
    "matchedOf": "{count} من {total} سند",
    "batchesAdded": "تشغيلات انضافت للمخزون",
    "withExpiry": "بتواريخ انتهائها",
    "receivedValue": "قيمة المستلم",
    "openReturns": "مرتجعات مفتوحة",
    "awaitingProviderReply": "بانتظار رد المزوّد",
    "returnsValue": "قيمة المرتجعات",
    "credited": "رجعت كرصيد",
    "withProviders": "عند المزوّدين",
    "avgResolution": "متوسط وقت الحل",
    "days": "{days, plural, one {يوم واحد} two {يومين} few {# أيام} many {# يوم} other {# يوم}}",
    "requestToReply": "من الطلب للرد"
  },
  "table": {
    "purchaseOrder": "أمر الشراء",
    "products": "المنتجات",
    "arrival": "الوصول",
    "status": "الحالة",
    "totalWithVat": "الإجمالي مع الضريبة",
    "receipt": "سند الاستلام",
    "received": "المستلم",
    "receivedOn": "تاريخ الاستلام",
    "match": "المطابقة",
    "receivedValue": "قيمة المستلم",
    "return": "المرتجع",
    "productAndReason": "المنتج والسبب",
    "date": "التاريخ",
    "valueWithVat": "القيمة مع الضريبة",
    "productsQty": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}} · {qty} {unit}",
    "shipment": "شحنة {id}",
    "notShipped": "لسا ما انشحنت",
    "arrivedAt": "وصلت {time}",
    "todayBefore": "اليوم قبل {time}",
    "tomorrow": "بكرة",
    "inDays": "{days, plural, one {بعد يوم} two {بعد يومين} few {بعد # أيام} many {بعد # يوم} other {بعد # يوم}}",
    "batchesToStock": "{count, plural, one {تشغيلة وحدة للمخزون} two {تشغيلتين للمخزون} few {# تشغيلات للمخزون} many {# تشغيلة للمخزون} other {# تشغيلة للمخزون}}",
    "receivedOf": "{received} من {ordered} وحدة",
    "damagedLine": "{qty} {unit} {product} تالفة",
    "receivedBy": "استلمها {name}",
    "fromGrn": "من {grn}",
    "providerPo": "{provider} · {po}",
    "highlighted_proposed": "هذا الطلب اللي فتحته"
  },
  "poStatus": {
    "arrived": "وصلت، استلمها",
    "shipped": "في الطريق",
    "preparing": "قيد التجهيز",
    "accepted": "قبلها المزوّد"
  },
  "receiptStatus": { "matched": "مطابق", "discrepancy": "فيه فرق", "draft_proposed": "مسودة" },
  "returnStatus": {
    "awaitingProvider": "بانتظار المزوّد",
    "providerAgreed": "وافق المزوّد",
    "credited": "رجع كرصيد",
    "rejected": "رفضه المزوّد",
    "replacementOffered_proposed": "عرض يبدّلها"
  },
  "rowMenu_proposed": {
    "receive": "استلم الشحنة",
    "viewPo": "شوف أمر الشراء",
    "contactProvider": "تواصل مع المزوّد",
    "newReturn": "طلب إرجاع",
    "viewBatches": "شوف التشغيلات",
    "viewReceipt": "شوف السند",
    "cancelReturn": "ألغِ الطلب"
  },
  "receive": {
    "title": "استلام شحنة {po}",
    "subtitle": "{provider} · شحنة {shipment} · وصلت {date} الساعة {time}",
    "subtitleExpected_proposed": "{provider} · شحنة {shipment} · متوقعة {date}",
    "howTitle": "طابق اللي وصل فعلاً",
    "howBody": "لكل منتج اكتب الكمية المستلمة ورقم التشغيلة وتاريخ الانتهاء من الكرتون. اللي تأكده ينضاف لمخزون {branch} على طول.",
    "linesTitle": "المنتجات المستلمة",
    "linesSubtitle": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} many {# منتج} other {# منتج}} · {qty} وحدة مطلوبة",
    "product": "المنتج",
    "ordered": "المطلوب",
    "received": "المستلم",
    "batchNumber": "رقم التشغيلة",
    "expiryDate": "تاريخ الانتهاء",
    "condition": "الحالة",
    "orderedLine": "{code} · المطلوب {qty} {unit}",
    "conditions": {
      "good": "سليم",
      "damaged": "فيه تالف",
      "short_proposed": "ناقص",
      "wrong_proposed": "صنف غلط"
    },
    "discrepancyTitle": "فيه فرق في {product}",
    "discrepancyBody": "وصل {received} {unit} سليمة من {ordered}، و{damaged} {unit} تالفة. بنسجّل الفرق في سند الاستلام.",
    "shortBody_proposed": "وصل {received} {unit} من {ordered}. بنسجّل النقص في سند الاستلام.",
    "openReturn": "افتح طلب إرجاع للـ {damaged} {unit} التالفة وأرسله للمزوّد",
    "receiverTitle": "بيانات الاستلام",
    "receivedBy": "استلمها",
    "receivedOn": "تاريخ الاستلام",
    "notes": "ملاحظات",
    "summaryTitle": "ملخص الاستلام",
    "sumOrdered": "المطلوب",
    "sumGood": "المستلم سليم",
    "sumDamaged": "تالف",
    "sumAdded": "ينضاف للمخزون",
    "units": "{qty} وحدة",
    "damagedValue": "{qty} {unit} {product}",
    "batchesBranch": "{count, plural, one {تشغيلة وحدة} two {تشغيلتين} few {# تشغيلات} many {# تشغيلة} other {# تشغيلة}} · {branch}",
    "beforeVat": "قبل الضريبة",
    "vat": "ضريبة القيمة المضافة {pct}",
    "receivedValueWithVat": "قيمة المستلم مع الضريبة",
    "invoiceNote": "الفاتورة تصدر على الكمية المستلمة السليمة.",
    "draftSaved_proposed": "حفظنا المسودة",
    "draftCaption_proposed": "فيه مسودة استلام",
    "leaveTitle_proposed": "تطلع بدون ما تحفظ؟",
    "leaveBody_proposed": "التعديلات اللي سويتها بتضيع."
  },
  "confirm": {
    "title": "تأكّد الاستلام؟",
    "description": "بعد التأكيد تنضاف التشغيلات للمخزون، وما تقدر تعدّل الكميات.",
    "po": "أمر الشراء",
    "grn": "سند الاستلام",
    "newId": "{id} (جديد)",
    "good": "المستلم سليم",
    "damaged": "تالف",
    "returnRequest": "طلب إرجاع",
    "added": "ينضاف للمخزون",
    "value": "قيمة المستلم مع الضريبة"
  },
  "toast": {
    "receivedTitle": "استلمت الشحنة وانضافت للمخزون",
    "receivedBody": "{count, plural, one {تشغيلة وحدة انضافت} two {تشغيلتين انضافت} few {# تشغيلات انضافت} many {# تشغيلة انضافت} other {# تشغيلة انضافت}} لمخزون {branch}",
    "returnSent_proposed": "أرسلنا طلب الإرجاع {id} للمزوّد"
  },
  "returnSheet": {
    "title": "طلب إرجاع جديد",
    "description": "رجّع منتج تالف أو غلط أو قريب انتهاء للمزوّد اللي اشتريته منه.",
    "receipt": "سند الاستلام",
    "receiptOption": "{grn} · {provider}",
    "productBatch": "المنتج والتشغيلة",
    "productBatchOption": "{product} · {batch}",
    "quantity": "الكمية",
    "quantityHelp": "من {qty} {unit} مستلمة",
    "reason": "السبب",
    "reasons": {
      "damaged": "تالف",
      "wrongItem_proposed": "صنف غلط",
      "nearExpiry_proposed": "قريب انتهاء",
      "other_proposed": "غير كذا"
    },
    "damagedOnArrival": "تالف عند الاستلام",
    "compensation": "طريقة التعويض",
    "compensations": {
      "credit": "رصيد عند المزوّد",
      "refund_proposed": "استرجاع المبلغ",
      "replacement_proposed": "تبديل الكمية"
    },
    "details": "التفاصيل",
    "valueBeforeVat": "قيمة المرتجع قبل الضريبة",
    "vat": "ضريبة القيمة المضافة {pct}",
    "total": "الإجمالي",
    "nextTitle": "وش يصير بعدين؟",
    "nextBody": "المزوّد يرد خلال 3 أيام عمل. لو وافق، تطلع الكمية من المخزون لما يستلمها."
  },
  "states": {
    "emptyAwaitingTitle": "ما فيه شحنات تنتظر الاستلام",
    "emptyAwaitingBody": "أول ما يشحن المزوّد أمر شراء، تلقى الشحنة هنا عشان تستلمها وتطابقها.",
    "emptyReceiptsTitle_proposed": "ما عندك سندات استلام للحين",
    "emptyReceiptsBody_proposed": "لما تستلم أول شحنة، يطلع سندها هنا مع تشغيلاتها.",
    "emptyReturnsTitle_proposed": "ما عندك مرتجعات",
    "emptyReturnsBody_proposed": "لو وصلك شي تالف أو غلط، افتح طلب إرجاع وأرسله للمزوّد.",
    "noResultsTitle_proposed": "ما لقينا شي يطابق بحثك",
    "errorTitle": "ما قدرنا نحمّل الشحنات",
    "errorReceiptsTitle_proposed": "ما قدرنا نحمّل السندات",
    "errorReturnsTitle_proposed": "ما قدرنا نحمّل المرتجعات",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم."
  },
  "errors": {
    "poNotShipped": "أمر الشراء لسا ما انشحن، ما تقدر تستلمه.",
    "batchRequired": "اكتب رقم التشغيلة.",
    "expiryRequired": "اختر تاريخ الانتهاء.",
    "qtyOverOrdered_proposed": "الكمية المستلمة أكثر من المطلوب.",
    "nothingReceived": "اكتب كمية مستلمة لمنتج واحد على الأقل.",
    "batchOtherProduct": "رقم التشغيلة مسجّل لمنتج ثاني أو بتاريخ انتهاء ثاني.",
    "receiptNotFound": "ما لقينا سند الاستلام.",
    "returnQtyTooHigh": "الكمية أكثر من المستلم في السند.",
    "receivedOnFuture": "تاريخ الاستلام ما يصير بعد اليوم."
  }
}
```

EN (`messages/en/receiving.json`):

```json
{
  "title": "Receiving & returns",
  "subtitle": "Receive shipments, match them to the purchase order, and their batches go into stock. Send anything damaged or wrong back to the provider.",
  "crumbs": { "home": "Home", "module": "Receiving & returns" },
  "actions": {
    "exportList": "Export list",
    "newReturn": "New return request",
    "clearFilters": "Clear filters",
    "filters": "Filters",
    "more": "More options",
    "tryAgain": "Try again",
    "viewPurchaseOrders": "View purchase orders",
    "saveDraft": "Save draft",
    "confirmReceipt": "Confirm receipt",
    "cancel": "Cancel",
    "close": "Close",
    "sendReturn": "Send return request",
    "open": "Open"
  },
  "tabs": { "awaiting": "Awaiting receipt", "receipts": "Receipts", "returns": "Returns" },
  "filters": {
    "search": "Search by order, receipt or provider",
    "allBranches": "All branches",
    "allStatuses": "All statuses",
    "last90Days": "Last 90 days",
    "last30Days_proposed": "Last 30 days",
    "thisYear_proposed": "This year",
    "resultsShipments": "{count, plural, one {# shipment} other {# shipments}}",
    "resultsReceipts": "{count, plural, one {# receipt} other {# receipts}}",
    "resultsReturns": "{count, plural, one {# return} other {# returns}}"
  },
  "footer": {
    "shipments": "Showing {from} to {to} of {total} shipments",
    "receipts": "Showing {from} to {to} of {total} receipts",
    "returns": "Showing {from} to {to} of {total} returns"
  },
  "kpi": {
    "awaiting": "Awaiting receipt",
    "arriveToday": "{count} arrive today",
    "theirValue": "Their value",
    "withVat": "With VAT",
    "avgReceivingTime": "Average receiving time",
    "minutes": "{minutes} min",
    "arrivalToConfirm": "From arrival to confirmation",
    "discrepanciesMonth": "Discrepancies this month",
    "shortagesOrDamage": "Shortages or damage",
    "receipts": "Receipts",
    "last90Days": "Last 90 days",
    "matched": "Matched the order",
    "matchedOf": "{count} of {total} receipts",
    "batchesAdded": "Batches added to stock",
    "withExpiry": "With their expiry dates",
    "receivedValue": "Received value",
    "openReturns": "Open returns",
    "awaitingProviderReply": "Awaiting the provider",
    "returnsValue": "Returns value",
    "credited": "Returned as credit",
    "withProviders": "With providers",
    "avgResolution": "Average resolution",
    "days": "{days, plural, one {# day} other {# days}}",
    "requestToReply": "From request to reply"
  },
  "table": {
    "purchaseOrder": "Purchase order",
    "products": "Products",
    "arrival": "Arrival",
    "status": "Status",
    "totalWithVat": "Total with VAT",
    "receipt": "Receipt",
    "received": "Received",
    "receivedOn": "Received on",
    "match": "Match",
    "receivedValue": "Received value",
    "return": "Return",
    "productAndReason": "Product & reason",
    "date": "Date",
    "valueWithVat": "Value with VAT",
    "productsQty": "{count, plural, one {# product} other {# products}} · {qty} {unit}",
    "shipment": "Shipment {id}",
    "notShipped": "Not shipped yet",
    "arrivedAt": "Arrived {time}",
    "todayBefore": "Today before {time}",
    "tomorrow": "Tomorrow",
    "inDays": "{days, plural, one {In # day} other {In # days}}",
    "batchesToStock": "{count, plural, one {# batch to stock} other {# batches to stock}}",
    "receivedOf": "{received} of {ordered} units",
    "damagedLine": "{qty} {product} {unit} damaged",
    "receivedBy": "By {name}",
    "fromGrn": "From {grn}",
    "providerPo": "{provider} · {po}",
    "highlighted_proposed": "The request you opened"
  },
  "poStatus": {
    "arrived": "Arrived, receive it",
    "shipped": "On the way",
    "preparing": "Preparing",
    "accepted": "Accepted"
  },
  "receiptStatus": { "matched": "Matched", "discrepancy": "Discrepancy", "draft_proposed": "Draft" },
  "returnStatus": {
    "awaitingProvider": "Awaiting provider",
    "providerAgreed": "Provider agreed",
    "credited": "Credited",
    "rejected": "Rejected",
    "replacementOffered_proposed": "Replacement offered"
  },
  "rowMenu_proposed": {
    "receive": "Receive shipment",
    "viewPo": "View purchase order",
    "contactProvider": "Contact the provider",
    "newReturn": "Return request",
    "viewBatches": "View batches",
    "viewReceipt": "View receipt",
    "cancelReturn": "Cancel the request"
  },
  "receive": {
    "title": "Receive shipment {po}",
    "subtitle": "{provider} · Shipment {shipment} · Arrived {date} at {time}",
    "subtitleExpected_proposed": "{provider} · Shipment {shipment} · Expected {date}",
    "howTitle": "Match what actually arrived",
    "howBody": "For each product, enter the received quantity, batch number and expiry date from the carton. Whatever you confirm goes straight into {branch} stock.",
    "linesTitle": "Received products",
    "linesSubtitle": "{count, plural, one {# product} other {# products}} · {qty} units ordered",
    "product": "Product",
    "ordered": "Ordered",
    "received": "Received",
    "batchNumber": "Batch number",
    "expiryDate": "Expiry date",
    "condition": "Condition",
    "orderedLine": "{code} · {qty} {unit} ordered",
    "conditions": {
      "good": "Good",
      "damaged": "Damaged",
      "short_proposed": "Short",
      "wrong_proposed": "Wrong item"
    },
    "discrepancyTitle": "Mismatch on the {product}",
    "discrepancyBody": "{received} of {ordered} {unit} arrived in good condition; {damaged} are damaged. We record the difference on the receipt.",
    "shortBody_proposed": "{received} of {ordered} {unit} arrived. We record the shortage on the receipt.",
    "openReturn": "Open a return request for the {damaged} damaged {unit} and send it to the provider",
    "receiverTitle": "Receipt details",
    "receivedBy": "Received by",
    "receivedOn": "Received on",
    "notes": "Notes",
    "summaryTitle": "Receipt summary",
    "sumOrdered": "Ordered",
    "sumGood": "Received in good condition",
    "sumDamaged": "Damaged",
    "sumAdded": "Added to stock",
    "units": "{qty} units",
    "damagedValue": "{qty} {product} {unit}",
    "batchesBranch": "{count, plural, one {# batch} other {# batches}} · {branch}",
    "beforeVat": "Before VAT",
    "vat": "VAT {pct}",
    "receivedValueWithVat": "Received value with VAT",
    "invoiceNote": "The invoice is issued on the quantity received in good condition.",
    "draftSaved_proposed": "Draft saved",
    "draftCaption_proposed": "Draft receipt saved",
    "leaveTitle_proposed": "Leave without saving?",
    "leaveBody_proposed": "Your changes will be lost."
  },
  "confirm": {
    "title": "Confirm the receipt?",
    "description": "Once confirmed, the batches go into stock and the quantities can’t be edited.",
    "po": "Purchase order",
    "grn": "Receipt",
    "newId": "{id} (new)",
    "good": "Received in good condition",
    "damaged": "Damaged",
    "returnRequest": "Return request",
    "added": "Added to stock",
    "value": "Received value with VAT"
  },
  "toast": {
    "receivedTitle": "Shipment received and added to stock",
    "receivedBody": "{count, plural, one {# batch} other {# batches}} added to {branch} stock",
    "returnSent_proposed": "Return request {id} sent to the provider"
  },
  "returnSheet": {
    "title": "New return request",
    "description": "Send a damaged, wrong or near-expiry product back to the provider you bought it from.",
    "receipt": "Receipt",
    "receiptOption": "{grn} · {provider}",
    "productBatch": "Product and batch",
    "productBatchOption": "{product} · {batch}",
    "quantity": "Quantity",
    "quantityHelp": "Of {qty} {unit} received",
    "reason": "Reason",
    "reasons": {
      "damaged": "Damaged",
      "wrongItem_proposed": "Wrong item",
      "nearExpiry_proposed": "Near expiry",
      "other_proposed": "Other"
    },
    "damagedOnArrival": "Damaged on arrival",
    "compensation": "Compensation",
    "compensations": {
      "credit": "Credit with the provider",
      "refund_proposed": "Refund",
      "replacement_proposed": "Replacement"
    },
    "details": "Details",
    "valueBeforeVat": "Return value before VAT",
    "vat": "VAT {pct}",
    "total": "Total",
    "nextTitle": "What happens next?",
    "nextBody": "The provider replies within 3 working days. If they agree, the quantity leaves your stock when they collect it."
  },
  "states": {
    "emptyAwaitingTitle": "No shipments waiting to be received",
    "emptyAwaitingBody": "As soon as a provider ships a purchase order, the shipment shows up here for you to receive and match.",
    "emptyReceiptsTitle_proposed": "No receipts yet",
    "emptyReceiptsBody_proposed": "When you receive your first shipment, its receipt shows up here with its batches.",
    "emptyReturnsTitle_proposed": "No returns",
    "emptyReturnsBody_proposed": "If something arrives damaged or wrong, open a return request and send it to the provider.",
    "noResultsTitle_proposed": "Nothing matches your search",
    "errorTitle": "We couldn’t load the shipments",
    "errorReceiptsTitle_proposed": "We couldn’t load the receipts",
    "errorReturnsTitle_proposed": "We couldn’t load the returns",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening."
  },
  "errors": {
    "poNotShipped": "This purchase order hasn’t shipped yet, so it can’t be received.",
    "batchRequired": "Enter the batch number.",
    "expiryRequired": "Pick the expiry date.",
    "qtyOverOrdered_proposed": "The received quantity is more than ordered.",
    "nothingReceived": "Enter a received quantity for at least one product.",
    "batchOtherProduct": "This batch number belongs to another product or expiry date.",
    "receiptNotFound": "We couldn’t find the receipt.",
    "returnQtyTooHigh": "The quantity is more than what the receipt received.",
    "receivedOnFuture": "The received date can’t be after today."
  }
}
```

### 5.X Contracts and notes

**Cross-module contracts**
- **PO module → Receiving:** Awaiting receipt = POs `accepted | preparing | shipped`; only `shipped` opens the receive page. PO detail's «استلم الشحنة» / "Receive shipment" → `/receiving/[poId]` (Figma: not wired). Receiving moves the PO with `next(po, 'deliver')` and appends `history` / `receiptIds`; the PO module's "Received / Received short" badges derive from `delivered` + the latest receipt's `status` (`matched` / `discrepancy`). Closing (`delivered → closed`) stays with Invoices/PO.
- **Stock (lead-owned files):** need a shared `receiveIntoBatchLocked({ batchId, productId, branchId, qty, costHalalas, priceHalalas, expiry, grnId, providerId, userId, at })` in `src/lib/server/stock-actions.js` (insert or top-up + `receive` movement with `ref {type:'receipt'}`), reusing `nextMovementId`, `isRealIsoDate`, `BATCH_NO`, and batch status derivation; and a `returnOutLocked` for collected returns (`return` movement, −qty). Also `withStoreLock` across receipts + batches + movements + purchaseOrders + returns in one action. Batch search in `/stock/batches?q=` should match `grnId`.
- **Invoices:** receipt confirms → purchase invoice on good quantity (create draft, or flag the difference on an existing provider invoice such as WH-INV-20931). Decision needed (5.6 step 5.7).
- **Dashboard links:** `/receiving?po=<id>` → `/receiving/<id>` (shipped) else `/purchase-orders/<id>`; `/receiving?tab=returns&ret=<id>` → `/receiving/returns?ret=<id>` (row highlight). Implement as server redirects in `receiving/page.jsx`; no change to `dashboard/links.js`.
- **DATA_MODEL additions:** `receipts.status 'draft'`; `returns.compensation`, `details`, `reasonKey`, `fromReceipt`, status `replacement-offered` (already in seed); `common.errors` reuse (`poTransition`, `batchExists`, `batchNoInvalid`, `expiryInvalid`, `qtyInvalid`, `qtyTooHigh`, `poNotFound`).
- **Seed fix to decide:** PO-125 batch numbers B-2612-0318 / B-2611-0907 already exist (GRN-1448-089).

**Top 3 DS gaps:** (1) editable receive-line grid (1440 row grid / 768 per-product block), (2) Input warning state (short qty shown as Invalid but allowed), (3) no receipt/return detail view (rows and the toast «افتحه» have no target).

**Not read / assumed:** the 768 round primary's icon (assumed `refresh`, as desktop); EN 768 frames not diffed (EN 1440 copy used); row ⋯ menu content and the Date Picker open state are not designed; the toast frame's action has no prototype link.

---

## 6. Cross-module summary

### 6.1 Contracts between the four modules (and Wave 2)

**Shared writes.** They all live in `src/lib/server/procurement.js`, which the lead owns and which already exists:
- `createPurchaseOrderLocked`: submit plus auto-approve.
- `advancePoLocked(poId, event, { patch })`: the status machine plus history and approvals.
- `allocateDocNoLocked`: document numbers allocated inside the lock.

Stock writes go through `src/lib/server/stock-actions.js`, also lead-owned. Every action that touches more than one collection runs inside one `withStoreLock`.

| # | Contract | From → to | What it writes / reads | Section |
|---|---|---|---|---|
| 1 | **Assistant reorder → draft RFQ** (exists) | Assistant → RFQ | `acceptLocked` already writes `rfqs` `{ direction:'mine', status:'draft', source:'assistant', recommendationId, lines:[1], branchId, scope:'market' }` and returns `href:'/rfq'`. **Request:** return `href:'/rfq/new?draft=<rfqId>'`, so the user lands on the prefilled New RFQ, which shows the Info alert «من توصية المساعد». Figma shows one draft holding 4 products: decide whether several accepted reorder cards for the same branch append lines to one open assistant draft | 2.4, 2.6 |
| 2 | **Send RFQ** | RFQ | `rfqs.status: draft → sent`, `sentAt`, `sentBy`, `closesAt`, `deliverBy`, `scope`, `invitedProviderIds`. Incoming offers arrive in the seed only; there's no live provider side | 2.6 |
| 3 | **Submit offer on an incoming RFQ** | RFQ | New `rfqOffers` row with `providerId:'org'`, `status:'submitted'`, lines with FEFO `batchNo`; `rfqs.myStatus → submitted`. No stock is reserved until the buyer awards it. The RFQ sidebar count (3) drops by one | 2.7 |
| 4 | **Award → PO** | Compare → PO | 1. Adopt the existing PO for `(rfqId, providerId)` (decision 6.13: PO-1448-126 / RFQ-058, PO-1448-124 / RFQ-048). Otherwise call `createPurchaseOrderLocked({ source:'rfq', rfqId, offerId, … })`. Status comes from `next(po,'submit')`: `approved` under 20,000 incl. VAT, else `pending-approval`.<br>2. Offers: the winner becomes `awarded`, the others `declined`. "Tell the other providers" sends a mocked message.<br>3. RFQ: `status:'awarded'`, `awardedOfferId`, `awardedAt`, `poId`.<br>4. Toast «افتح أمر الشراء» → `/purchase-orders/[poId]` | 3.4, 4.X |
| 5 | **Approve PO** | PO | `advancePoLocked(id,'approve')` appends `approvals[]`. Over the limit, it takes **two steps**: the first approval keeps `pending-approval`, shown as «بانتظار المدير المالي»; the finance manager's approval moves it to `approved`. **Request (lead):** `approvals[].step` + a helper in `po-status.js` / `procurement.js`, because today `approve` jumps straight to `approved` | 4.6 |
| 6 | **Receive → GRN + batches + movements + PO delivered** | Receiving → Stock, PO | 1. `receipts` GRN-1448-NNN, status `matched` or `discrepancy`.<br>2. A new batch per line, or a top-up of an existing batch with the same product and expiry (see 6.4 #6).<br>3. A `receive` movement per batch, ref GRN.<br>4. `advancePoLocked(poId,'deliver',{ patch:{ receiptIds, deliveredAt } })`.<br>5. If the "open a return" checkbox is ticked, a `returns` row (no movement, because damaged goods never enter stock).<br>Only `shipped` POs are receivable. **Request (lead):** `receiveIntoBatchLocked(...)` in `stock-actions.js` | 5.6 |
| 7 | **Received short / received** | Receiving → PO | The PO list derives «مستلم» / «مستلم بنواقص» from `delivered` + the latest receipt `status`. This is not a separate PO status | 4.0, 5.6 |
| 8 | **Return request** | Receiving → Stock | `returns` row with `status:'awaiting-provider'`, `compensation`, `reasonKey`, `fromReceipt`. Proposal: hold the qty via `qtyReserved` until the provider collects it, then write a `return` movement (−qty) with `returnOutLocked` (lead) | 5.9 |
| 9 | **PO received → RFQ closed** | Receiving → RFQ | When the PO of an awarded RFQ is `delivered`/`closed`, set `rfqs.status:'closed'`, `closedAt`. Row caption «استلمت الطلب» | 2.X |
| 10 | **Purchase invoice** | Receiving → Invoices (Wave 4) | The receive summary says the invoice follows the good quantity (8,362.80). WH-INV-20931 is seeded at 8,452.50 (decision 8). Decide: either create or adjust a draft purchase invoice on confirm, or flag the difference on the provider's invoice. `po.invoiceId` links the PO detail to `/invoices/...`, and paying it fires `close` | 5.6, 4.4 |
| 11 | **Incoming RFQ won → our sales order** | RFQ → Sales orders (Wave 4) | `rfqs.soId` (RFQ-041 → SO-1448-063, decision 32); the row links to `/sales-orders/[soId]` | 2.2 |

**Unwired cross-page targets these modules must wire in code:**

| From | Click | To |
|---|---|---|
| RFQ detail | «قارن العروض» | `/compare/[rfqId]` |
| RFQ detail / My RFQs | Awarded PO id | `/purchase-orders/[poId]` |
| My RFQs | «من توصيات المساعد» | `/assistant?type=reorder` |
| Compare | Awarded state «افتح أمر الشراء», toast, PO badge | `/purchase-orders/[poId]` |
| Compare | Empty state action | `/rfq` |
| Compare | Comparison crumb / RFQ id | `/rfq/[rfqId]` |
| PO detail | «استلم الشحنة» | `/receiving/[poId]` |
| PO detail | Source RFQ | `/rfq/[id]` |
| PO detail | Provider | `/providers/[id]` |
| PO detail | GRN | `/receiving/receipts?q=` |
| PO detail | Invoice | `/invoices/...` (Wave 4) |
| Receiving | PO id | `/purchase-orders/[id]` |
| Receiving | Batch | `/stock/batches?q=` |

### 6.2 Dashboard and other legacy links → Wave 3 routes

Today `src/components/dashboard/links.js` uses query URLs, and Notifications (Wave 4) will need the same targets. Do two things:
1. Each module's index `page.jsx` honours the old query params with a server `redirect()`, so old links keep working.
2. The Dashboard owner updates `links.js` to the new routes in this wave.

| `LINKS.*` | Today | Wave 3 route |
|---|---|---|
| `newRfq` | `/rfq?new=1` | `/rfq/new` |
| `uploadShortage` | `/rfq?new=1&from=upload` | `/rfq/new?from=upload` (the upload flow isn't designed; open New RFQ) |
| `rfqFromReorder` | `/rfq?new=1&from=reorder` | `/rfq/new?draft=<id>` when an open assistant draft exists, else `/assistant?type=reorder` |
| `rfq` | `/rfq` | `/rfq` |
| `incoming` | `/rfq?tab=incoming` | `/rfq/incoming` |
| `sendOffer(id)` | `/rfq?tab=incoming&rfq=<id>&sheet=offer` | `/rfq/incoming?offer=<id>` |
| `compare(id)` | `/compare?rfq=<id>` | `/compare/<id>` |
| `purchaseOrders` | `/purchase-orders` | `/purchase-orders` |
| `po(id)` | `/purchase-orders?po=<id>` | `/purchase-orders/<id>` |
| `repeatOrder` | `/purchase-orders?tab=completed` | `/purchase-orders/completed` |
| `receive(id)` | `/receiving?po=<id>` | `/receiving/<id>` when the PO is `shipped`, else `/purchase-orders/<id>` |
| `ret(id)` | `/receiving?tab=returns&ret=<id>` | `/receiving/returns?ret=<id>`. No return detail is designed, so this highlights the row and scrolls to it |

Also: the Dashboard alert "4 new offers on RFQ-1448-031" → `/compare/RFQ-1448-031`. Stock and Assistant "Request quotes" → `/rfq/new?product=<id>&qty=<n>` (a prefill proposal).

### 6.3 Top DS gaps (all four modules)

**True gaps: take these to the design chat.**

| # | Gap | Where | Builder fallback |
|---|---|---|---|
| 1 | **Editable line-item grid / repeater**: a row of controls per product at 1440 and a bordered block per product at 768. There's no DS set, and the DataTable is read-only | RFQ New (Select + qty + Currency + Select + remove), Receive page (qty + batch + expiry + condition), Submit offer sheet | Local `rfq/line-items.jsx` and `receiving/receive-lines.jsx` built from Field / Input / CurrencyInput / DateField / ResponsiveSelect on a CSS grid |
| 2 | **Offer comparison card**: provider + rating + tag, per-product prices with the cheapest in green, terms, a totals box and a CTA pinned to the bottom. The DS Offer Card is a marketplace deal card | Compare | Local `compare/offer-card.jsx`, `h-full flex-col`, totals `mt-auto` |
| 3 | **Provider picker** for "Chosen providers" | RFQ New | A Sheet with search + Checkbox rows (proposal) |
| 4 | **Input warning state**: a short received qty is shown as Invalid but is allowed | Receive page | `aria-invalid` styling that never blocks submit; ask for a Warning state |
| 5 | **Two-step approval** has no data shape or helper (see 6.1 #5) | PO | Lead adds `approvals[].step` + a helper |
| 6 | **No detail view** for receipts (GRN) or returns. The toast «افتحه» and the table rows have no target | Receiving | Row highlight + ⋯ menu; a detail sheet needs design |
| 7 | **Not designed:** New purchase order (header primary), Close RFQ confirm, Extend deadline, partial-offer award / "request the missing items", read-only submitted offer, offer lines I can't cover, row ⋯ menus, mobile filters sheet, Export / Print, most success toasts, filtered-empty states, attachments (Receiving copy implies photos) | all four | DS Dropdown Menu / Dialog / Sheet / Toast / Empty with the `_proposed` copy |
| 8 | **SummaryBox variants**: a total line in Title style with compact padding (Compare), and a plain tone without the muted background (Confirm dialog, detail cards) | Compare, PO, Receiving | Lead extends `supply/summary-box.jsx` (`emphasis:'total'`, `tone:'plain'`), or a local `<dl>` |
| 9 | **Product Select** over 48+ products has no search, and the quantity field shows no unit | RFQ New, Submit offer | `responsive-select` with Command search; a unit suffix or caption |
| 10 | **Badge as a link** (PO id) and a **Stat Card with a text value** (top provider name) | Compare | `<Link>` around the Badge with a focus ring; `providers.shortName` / truncate |

**Known (WAVE0 §6 / WAVE2 §5.1), seen again here:**
- the relabelled Booking Stepper (RFQ 5 steps, PO 5 stages) → `nabdi/stepper.jsx` with labels from messages;
- the period preset «آخر 90 يوم» in the Filter Bar's Date Field slot on every list → use a Select of periods;
- the 768 Mobile Page Header drops secondary actions (From the assistant's recommendations, Export, Print order) → `supply/action-row.jsx`;
- fixed Table Row columns and two-line cells → the DataTable column API with `hideBelow`;
- detached Dialog 512 / Sheet 400 with the `foreground/40` scrim → `bg-overlay`;
- list/history rows → `supply/list-row.jsx`.

### 6.4 Copy-rule problems and lead decisions (report only)

**Copy rules**
1. **Formal «تم …»:** only in Compare. The tab «تمت الترسية» and the KPI «تمت ترسيتها»; suggest «رسّيت عليها» / «طلبات رسّيتها». RFQ, PO and Receiving are clean.
2. **Retry label:** Compare, PO and Receiving use «حاول مرة ثانية», while Stock, Dashboard, Assistant and these same Error descriptions use «جرّب مرة ثانية». Use «جرّب مرة ثانية» everywhere; the message blocks keep Figma's text, so change it there if the design chat agrees.
3. **No ghost text buttons and no gold** in any of the four modules. Ratings use the amber `warning` ★, and Ghost appears only on ⋯ and close icon buttons. Button order is correct everywhere.
4. **Arabic grammar and Saudi tone:**
   - «2 عروض» → «عرضين» (My RFQs).
   - Gendered verbs drawn from user records: «أنشأته ريم», «اعتمده فهد», «استلمها سعد / استلمتها نورة» (WAVE2 gap #10).
   - «المستلم» is ambiguous in Receiving (it can read as the receiving person) → «الكمية المستلمة».
   - «الحالة» means both Status and Condition in Receiving → keep separate keys and suggest «حالة البضاعة».
5. **EN meaning:**
   - The incoming closed badge «انتهى» is "Closed" in EN → "Ended".
   - "Awaiting finance" drops "manager".
   - "Won: Gulf Medical" and the "Gulf Medical" KPI are truncated names.
   - "sorted by total" is shown on a list that isn't sorted.
6. **Formats:**
   - LRM marks leaked into EN («‎8.4%‎», «‎34%‎», «‎92%‎», «‎94%‎», the phone number).
   - Money decimals differ between AR and EN tables (PO, partial offers).
   - The Gregorian twin of 1 Rajab 1448 is drawn as «18 ديسمبر 2026» (it's 10 Dec).
   - The AR Awarded tab prints the Gregorian date in English.
   - Use `formatMoney` / `formatPercent` / `dateTwin` + `<bdi>` and never literal marks.
7. **Badge tone:** positive KPI deltas are Secondary in Compare and PO, but Success in RFQ and Stock. The Stat Card rule says tone follows meaning.
8. **Icons:** «صدّر القائمة» uses `export` here and `document-download` in Stock and the RFQ 1440 frame. Receiving's `refresh` on «طلب إرجاع جديد» and `info-circle` on the credit KPI look like placeholders.

**Figma vs data (data wins; render the seed):**
- Renamed companies: «صيدلية الدواء الأول» → Al Yasmeen Al Oula, along with the RFQ buyer renames (§3.17, decision 31).
- Ratings Gulf 4.6 / Al Waha 4.7 (decision 15).
- Canonical product codes (decision 2).
- My-RFQs and Compare ids moved (decision 6.14): Compare's Awaiting tab lists 7, and "awaiting award" = 7 (Figma 4).
- RFQ-044's PO is PO-1448-107 (decision 6.8).
- B-2611-0412 expires 11/1448, not 11/1449.
- KPIs and footers derive from the data, so they will differ from the frames.

**Lead decisions requested (shared files or seed):**

| # | Decision | Raised in |
|---|---|---|
| 1 | Assistant reorder `href` → `/rfq/new?draft=<id>`, and whether reorder cards merge into one draft (6.1 #1). Also, Figma's PO-1448-127 is a draft **PO** with `source:'assistant'`: is it still seeded, or should every assistant reorder go through an RFQ? | 2.X, 4.X |
| 2 | Two-step approval shape and helper (6.1 #5). PO-124's seed is already past the first approval, so the designed flow can't be shown; reset it to the Figma start state? | 4.6, 4.C |
| 3 | PO-1448-122 (3,312) is `pending-approval` although it is under the 20,000 auto-approve threshold. Admin (Reem) has no `poLimitHalalas`, but the dialog says 20,000 | 4.C |
| 4 | `deliver` stays `shipped`-only, so accepted/preparing POs show on Awaiting receipt but can't be received. Confirm the rule | 4.X, 5.X |
| 5 | `receiveIntoBatchLocked` and `returnOutLocked` in `stock-actions.js`. Return quantities are held via `qtyReserved` until collection | 5.6, 5.9 |
| 6 | **PO-125 batch ids collide:** B-2612-0318 and B-2611-0907 already exist from GRN-1448-089. Either top them up, or give PO-125 new numbers in the seed | 5.C |
| 7 | Purchase invoice on good quantity vs WH-INV-20931 at the full 8,452.50 | 5.6 |
| 8 | "Last price" source: derive it from the last PO (decision 7), or keep the seed's `targetPriceHalalas` | 2.X |
| 9 | New fields: `rfqs.sentBy/closedAt/closedBy/soId/awardedAt`, `approvals[].step`, `receipts.status 'draft'`, `returns.compensation/details/reasonKey/fromReceipt`. Also `marketStats.providersCount` for «214 مزوّد», and `SummaryBox` variants | all |
| 10 | Unit-tested pure helper `src/lib/domain/compare.js`: full offers, net total, saving, pick, cheapest per product, tags | 3.X |

### 6.5 Messages

Each module section ends with two JSON blocks, AR then EN. Each block is the **full content** of one namespace file, with no wrapper key, the same shape as `messages/ar/stock.json`:
- `messages/{ar,en}/rfq.json` (§2.M, 236 keys)
- `compare.json` (§3.M, 133 keys)
- `purchaseOrders.json` (§4.M, 201 keys)
- `receiving.json` (§5.M, 202 keys)

The four files exist today as `{}`. All eight blocks parse, and AR and EN have the same key set in each module.

Keys ending `_proposed` cover flows that aren't designed. Keep them, and mark them in the PR for the design chat. Shared words (Try again, Export, All branches, row menu) are repeated per namespace on purpose, as in Wave 2, so each module stays self-contained.

### 6.6 What couldn't be read or confirmed

- **EN 768 frames** were not dumped for any of the four modules. EN copy comes from EN 1440 and the 768 layout from AR 768. DESIGN_LOG lists them as plain conversions.
- **Prototype links** were read from the AR frames, using the reactions on visible nodes. The DESIGN_LOG counts are 43 for RFQ, 23 for Compare, 34 for PO and 48 for Receiving. Links buried inside instance sublayers may be missing; this is the known `findAll` gotcha.
- **Table Row column widths** are the DS row's fixed cells; the layer names are still "Col / Patient" and the like. They aren't widths designed per table.
- **The 768 Incoming rows'** cell texts were not read one by one.
- **Not designed, so not readable:** hover and focus states, the opened Date Picker, menus, states below 768, the 768 toast frames, and the action targets of the toasts.
- **Assumed:**
  - the icon on the 768 round primary on Receiving is `refresh`;
  - the 768 mobile filter Icon Button icon is `filter`, as in Stock.
