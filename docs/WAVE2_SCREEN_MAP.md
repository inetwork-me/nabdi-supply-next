# Nabdi Supply · Wave 2 screen map: Dashboard, Stock, Smart assistant

Read-only survey of the approved Figma file `JQwXya61gTBSESpw5yfQRy` (pages Dashboard `3:3`, Stock `3:4`, Smart assistant `3:5`), done 2026-12-13. Every AR 1440 frame was dumped node by node: auto-layout, sizes, tokens, component sets and variants, text and prototype links. The AR 768 frames were dumped for layout and hidden columns, and the EN frames for copy. Nothing in Figma or the repo was changed except this file.

Companion docs (don't repeat them, reference them):
- `docs/WAVE0_DS_MAP.md`: the per-set DS spec (sizes, tokens, states), the shell (§3) and the known DS gaps (§6).
- `design-sync.json`: Figma set → code file.
- `docs/DATA_MODEL.md`: collections, fields, and decisions §3 / §6 (numbered "decision N" below).
- `docs/WAVE1_SEED_MAP.md` §4–5, 16, 19: the data values seen in the frames.

## 1. How to read this map

- **Reference = AR 1440.** EN and 768 differences are listed per screen. Frame ids are given for AR / EN × 1440 / 768.
- **Order is logical (start → end).** Figma lists children of RTL auto-layout rows in visual left→right order, so the raw layer order is reversed in AR. Every list and grid in this doc is already in reading order: the first item is on the right in AR and on the left in EN. Build with logical CSS (`ms-*`, `ps-*`, `start/end`, flex in DOM order) and let `dir` mirror.
- **Button order:** in AR the primary is rightmost; in EN it is last (right). Overlay footers follow the same rule.
- **Widths** are Figma px at 1440 (content 1120 = 1440 − sidebar 256 − padding 2×32) and 768 (content 656 = 768 − rail 64 − 2×24). Use grid fractions, not fixed px, except where a fixed width is called out (overlays, filter controls).
- **Copy** is quoted word for word: «AR» / "EN". LRM marks (U+200E) seen in Figma around numbers are **not** part of the message strings. Format numbers through `formatMoney` / `formatPercent` and isolate them with `<bdi>`.
- **Data cells** name the collection and field (`batches.qtyOnHand`), or say "derived". Formats:
  - Money: `formatMoney` → «1,284,560 ر.س» / "SAR 1,284,560". Whole riyals in KPIs and compact tables; 2 decimals in documents, overlays and unit prices.
  - Dates: Hijri first (`formatHijri`), Gregorian below in Caption muted where a table shows a full date.
  - Ids (PO-, SO-, RFQ-, B-…): always LTR, in `<bdi>`.
  - Badge tones per status are given per table.
- **"Not wired"** = a cross-page target Figma can't link (each module page is its own prototype flow). These targets are **proposals** for the builders and are marked as such.
- Message keys ending `_proposed` are copy for states or flows that aren't designed in Figma. The design chat should confirm them.

**Code components used across the three modules** (all exist, per `design-sync.json`):
- Shell: `supply/app-shell.jsx`, `supply/supply-sidebar.jsx`, `supply/supply-rail.jsx`, `nabdi/dashboard-header.jsx`, `nabdi/page-header.jsx`.
- Data display: `nabdi/stat-card.jsx`, `nabdi/chart-card.jsx` + `ui/chart.jsx`, `nabdi/data-table.jsx` + `ui/table.jsx`, `nabdi/pager.jsx` + `ui/pagination.jsx`.
- Filters and navigation: `nabdi/filter-bar.jsx`, `nabdi/filter-chip.jsx`, `nabdi/search-input.jsx`, `ui/tabs.jsx`.
- Feedback: `ui/alert.jsx`, `ui/badge.jsx`, `ui/progress.jsx`, `ui/skeleton.jsx`, `ui/empty.jsx`, `ui/sonner.jsx` + `nabdi/notify.js`.
- Overlays: `ui/sheet.jsx`, `ui/dialog.jsx`, `ui/dropdown-menu.jsx`.
- Form controls: `ui/field.jsx`, `ui/select.jsx` / `nabdi/responsive-select.jsx`, `nabdi/currency-input.jsx`, `nabdi/date-field.jsx` + `nabdi/date-picker.jsx`, `ui/input.jsx`, `ui/textarea.jsx`.
- Basics: `ui/button.jsx`, `ui/card.jsx`, `ui/separator.jsx`.
- Supply-local compositions: `supply/summary-box.jsx`, `supply/action-row.jsx`.
- Domain helpers: `lib/domain/stock.js`, `fefo.js`, `assistant.js`, `pnl.js`, `counts.js`.

**Sidebar counts** on these pages (DATA_MODEL §4): Smart assistant 6, RFQ 3, Sales orders 2, Notifications 5.

---

## 2. Dashboard

Figma page `3:3`. Sidebar item **Dashboard / لوحة التحكم** (`element-3`) active on every frame. Sections: Overview `7:69`, Purchasing `12:849`, Sales `13:1332`, States `16:3209`.

**Routes (proposal).** The breadcrumb adds a level per tab («الرئيسية › لوحة التحكم › المشتريات»), so use sub-routes, as Stock does:

| Screen | Route | Breadcrumb AR / EN |
|---|---|---|
| Overview (default) | `/[locale]/dashboard` | الرئيسية › لوحة التحكم / Home › Dashboard |
| Purchasing | `/[locale]/dashboard/purchasing` | الرئيسية › لوحة التحكم › المشتريات / Home › Dashboard › Purchasing |
| Sales | `/[locale]/dashboard/sales` | الرئيسية › لوحة التحكم › المبيعات / Home › Dashboard › Sales |

Breadcrumb «الرئيسية» and «لوحة التحكم» both link to `/dashboard` (Figma: crumb "Dashboard" → Overview on every tab).

### 2.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Overview | `7:72` | `14:1818` | `27:14393` | `27:15551` |
| Purchasing | `12:852` | `14:2773` | `27:18500` | `27:19611` |
| Sales | `13:1335` | `14:3527` | `27:22577` | `27:23709` |
| Loading | `16:3214` | — | `27:24637` | — |
| Empty | `16:3800` | — | `27:25367` | — |
| Error | `16:4317` | — | `27:26138` | — |

Shell: `AppShell` (`src/components/supply/app-shell.jsx`): Supply Sidebar at 1440, Supply Rail at 768, and the Dashboard Header (`nabdi/dashboard-header.jsx`) with the breadcrumb. The header search «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders" + ⌘K is hidden at 768. Language Switch: AR frame ↔ EN twin, same tab.
Content: `p-8 gap-6` (32/24) at 1440 (width 1120); `p-6 gap-6` (24/24) at 768 (width 656). Inner grids use 24 at 1440 and 16 at 768.

**Reading order.** Figma lists RTL children in visual left→right order. Every order below is **logical** (start → end), so in AR the first item sits on the right. It is the same in EN, where the first item sits on the left.

| Element | DS → code | Props | Icon | AR | EN | Data / notes |
|---|---|---|---|---|---|---|
| Title | Page Header (`nabdi/page-header.jsx`) | Desktop at 1440 (Heading 2), Mobile at 768 (Heading 3) | — | لوحة التحكم | Dashboard | — |
| Subtitle (tabs) | Page Header description (Body, muted) | — | — | صباح الخير يا ريم، عندك 3 قرارات تنتظرك اليوم · 1 رجب 1448 هـ | Good morning Reem, 3 decisions are waiting for you today · 1 Rajab 1448 AH | Greeting + first name of `users[settings.currentUserId]`; «3» = count of Purchasing › "Needs your decision" items (§2.2); date = `formatHijri(settings.today)` + «هـ» / "AH". The greeting is fixed in Figma: propose «مساء الخير» / "Good evening" after 12:00 (Saudi tone) |
| Subtitle (states) | same | — | — | صباح الخير يا ريم · 1 رجب 1448 هـ | Good morning Reem · 1 Rajab 1448 AH | Loading / Empty / Error drop the decisions clause |
| Secondary action (1440 only) | Button | Outline / default, icon start | `document-upload` | رفع قائمة نواقص | Upload shortage list | Not wired in Figma. Propose → `/rfq/new?from=upload` (the RFQ module's New RFQ with a file import). The upload flow is not designed: see 2.D |
| Primary action | Button | Default / default, icon start | `add` | طلب تسعير جديد | New RFQ | Not wired (cross-page) → `/rfq/new`. Primary is rightmost in AR and last (right) in EN; row `gap-2` |
| 768 primary | Icon Button | Default / Round / default (36) | `add` | aria-label «طلب تسعير جديد» | aria-label "New RFQ" | The Mobile Page Header holds only this button, so "Upload shortage list" is gone at 768 |
| Tabs | Tabs (`ui/tabs.jsx`) | Segmented, 3 tabs, 248×37, at the logical start of the "Tabs row" | — | نظرة عامة · المشتريات · المبيعات | Overview · Purchasing · Sales | Active trigger = current route. No counts. Figma: each tab links to its twin (1440 ↔ 1440, 768 ↔ 768) |
| Tab-row action (Purchasing only) | Button | Outline / sm, icon start, at the logical **end** of the Tabs row | `refresh` | إعادة طلب سابق | Repeat a past order | Not wired. Propose → `/purchase-orders?tab=completed` (pick an order and repeat it). The repeat flow is not designed |
| Tab-row action (Sales only) | Button | Outline / sm, icon start, at the logical end | `tag` | اعرض منتج | List a product | Not wired → `/listings?sheet=new` (My listings › New listing sheet) |

Tabs row: `flex justify-between items-center` with the Tabs at the start. On Overview the row holds the Tabs only. The tab-row action stays at 768.

---

### 2.1 Overview tab

**(b) Layout, 1440.** Content `gap-6`, sections in order:
1. Page top (§2.0).
2. **Alerts**: 3 Alerts in one row, `grid-cols-3 gap-4` (16), each 363×102, equal height. Logical order: Warning · Destructive · Info. At 768 they stack in one column (`gap-4`), same order, 656 wide.
3. **KPIs**: 6 Stat Cards, `grid-cols-3 gap-6` (24), 2 rows, each 357×166. Order: Stock value · Listed on market · Sales this month | Net profit · Near-expiry value · Open RFQs. At 768: `grid-cols-2 gap-4`, 320×166, rows [Stock value, Listed on market], [Sales this month, Net profit], [Near-expiry value, Open RFQs].
4. **Charts**: 2 Chart Cards, equal height 384. Logical order: Sales (Area, 616 wide) · Stock by status (Donut, 480 wide), `gap-6`. Code: `grid-cols-[616fr_480fr]`, or `col-span-7 / col-span-5` of 12 (≈ the same split). At 768 they stack (`gap-4`), each 656×384: Sales first, then Donut.
5. **Card / Assistant recommendations**: a card frame, full width (1120×344; 656 at 768), `rounded-xl border bg-card shadow-sm p-6 gap-4`. It holds a Card header row (titles + Outline sm action at the logical end) and a table container (`rounded-lg border`, 1070 wide) with a header + 3 rows.

**(c) Elements**

Alerts (Alert → `ui/alert.jsx`; Show description on; borders `/40`, see WAVE0 §4.3):

| # | Variant | Icon | Title AR / EN | Description AR / EN | Data |
|---|---|---|---|---|---|
| 1 | Warning | `danger` | 3 تشغيلات تنتهي خلال 30 يوم / 3 batches expire within 30 days | قيمتها 8,420 ر.س، والمساعد يقترح تخفّض سعرها وتعرضها أول. / Worth SAR 8,420. The assistant suggests a lower price and listing them first. | `batches` with qty > 0 and expiry within today…today+30, status `near-expiry`; count + Σ qtyOnHand × costHalalas (`formatMoney`, whole riyals). Hide the alert when the count is 0. Click (propose) → `/stock/near-expiry` |
| 2 | Destructive | `info-circle` | تشغيلة انتهت صلاحيتها / A batch has expired | شاش معقم 10×10 · B-2605-0117 انتهت أمس، سجّلها كإتلاف. / Sterile gauze 10×10 · B-2605-0117 expired yesterday. Record it as a write-off. | Most recent `batches.status = expired` with qty > 0 (B-2605-0117, decision 6.3): product short name + `<bdi>` batch id + relative day («أمس» / "yesterday"; else «قبل {n} أيام»). If more than 1: «{n} تشغيلات انتهت صلاحيتها». Click → `/stock/near-expiry?writeOff=B-2605-0117` (Write-off dialog) |
| 3 | Info | `info-circle` | وصلتك 4 عروض جديدة / 4 new offers arrived | على طلب التسعير RFQ-1448-031 (قفازات نيتريل)، قارنها الحين. / On RFQ-1448-031 (nitrile gloves). Compare them now. | `rfqOffers` with status `received` on the newest `rfqs` (direction `mine`) with unseen offers (RFQ-1448-031 has 4, decision 14); product short name from the first line. Click → `/compare/RFQ-1448-031` |

The Alerts carry no link or button in Figma. Make each alert's title a link, or add an Alert action (Button Link sm). Both are compositions: see 2.D.

KPIs (Stat Card → `nabdi/stat-card.jsx`; label Body sm muted, value Heading 2, Badge soft + Caption):

| KPI | Trend | Icon | Label AR / EN | Value AR / EN | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| Stock value | Up | `box` | قيمة المخزون / Stock value | 1,284,560 ر.س / SAR 1,284,560 (768: «1.28 مليون ر.س» / "SAR 1.28M") | Success «+4.2%» | عن الشهر الماضي / vs last month | Σ live batches qtyOnHand × cost (= 1,284,000 seed, decision 12); delta vs `periodStats` stock value at end of last month. **768 uses compact money**: `Intl` compact (`notation:'compact'`), AR «مليون» |
| Listed on market | Up | `shop` | المعروض بالسوق / Listed on market | 186,420 ر.س / SAR 186,420 | Success «+12%» | عن الشهر الماضي / vs last month | Σ active `listings` qtyListed × priceHalalas; delta vs last month (no stored history: propose `periodStats.listedHalalas`, or hide the badge) |
| Sales this month | Up | `money` | مبيعات الشهر / Sales this month | 342,180 ر.س / SAR 342,180 | Success «+8.6%» | عن الشهر الماضي / vs last month | Σ sales invoices / delivered SOs net of VAT in the current Hijri month vs the previous one. ⚠ Today is 1 Rajab, so "this month" is almost empty; Figma's value is Jumada II's. Decide: current month to date, or last 30 days (recommended, label unchanged). Seed scale differs (decision 12) |
| Net profit | Up | `wallet-money` | صافي الربح / Net profit | 61,940 ر.س / SAR 61,940 | Success «+5.1%» | هامش الربح ‎18.1%‎ / Margin 18.1% | `lib/domain/pnl.js`: sales − COGS − fees for the same period; margin = profit ÷ sales (`formatPercent`, 1 decimal, LRM in AR) |
| Near-expiry value | Neutral | `timer-1` | قيمة قرب الانتهاء / Near-expiry value | 23,850 ر.س / SAR 23,850 | Secondary «14» | تشغيلة خلال 90 يوم / batches within 90 days | Same as the Stock KPI (§3.1): Σ cost of `near-expiry` batches within `thresholds.nearExpiryWindowDays`; badge = count |
| Open RFQs | Neutral | `clipboard-text` | طلبات تسعير مفتوحة / Open RFQs | 7 | Secondary «3» | فيها عروض جديدة / with new offers | `rfqs` direction `mine`, status sent / offers-in; badge = those with unseen offers |

Delta badges: the tone follows meaning (Success when good, Destructive when bad, Secondary for counts), per the Stat Card rule. The KPIs have no links in Figma. Propose making each card a link: Stock value → `/stock`, Listed → `/listings`, Sales → `/reports`, Net profit → `/reports`, Near-expiry → `/stock/near-expiry`, Open RFQs → `/rfq`.

Charts (Chart Card → `nabdi/chart-card.jsx` over `ui/chart.jsx`; header titles + trend Badge Success Soft at the logical end; plot 220 high; footer Body sm muted; spacer hidden):

| Chart | Type | Title AR / EN | Subtitle AR / EN | Badge | Footer AR / EN |
|---|---|---|---|---|---|
| Sales | Area | المبيعات / Sales | آخر 6 أشهر · 1448 هـ / Last 6 months · 1448 AH | Success «+8.6%» (same as the KPI) | مبيعات جمادى الآخرة 342,180 ر.س، أعلى شهر هالسنة. / Jumada II sales SAR 342,180, the best month this year. |
| Stock by status | Donut | قيمة المخزون حسب الحالة / Stock value by status | بسعر التكلفة / At batch cost | none | معروض بالسوق ‎15%‎ من مخزونك، والمساعد يقترح ترفعه لـ ‎22%‎. / 15% of your stock is listed; the assistant suggests raising it to 22%. |

- **Sales area:**
  - Series: one, sales per Hijri month (net), from `periodStats` (Muharram–Jumada II 1448) + derived documents.
  - X axis: 6 month labels, short Hijri: «محرم · صفر · ربيع 1 · ربيع 2 · جمادى 1 · جمادى 2» / "Muh · Saf · Rab I · Rab II · Jum I · Jum II" (`hijriMonthName(m, locale, 'short')`; check that the short names match these exactly). RTL: the X axis is reversed (Muharram at the right).
  - Y axis: 4 gridlines, 0 / 100K / 200K / 300K, labels «0 · 100 ألف · 200 ألف · 300 ألف» / "0 · 100K · 200K · 300K" (Caption muted). The Y axis sits on the right in RTL.
  - Style: stroke 2 px `--chart-1`, fill `--chart-1` at 15%, last-point dot 8 px `chart-1` with a 2 px `card` ring; gridlines 1 px `border`.
  - Tooltip (not drawn; Chart Tooltip `ui/chart.jsx`): «{شهر} 1448 · {amount} ر.س» / "{Month} 1448 · SAR {amount}".
  - Footer: the latest month + whether it is the best month this Hijri year (derived; when it isn't the best, propose «مبيعات {شهر} {amount} ر.س، {±n%} عن الشهر اللي قبله.» / "{Month} sales SAR {amount}, {±n%} vs the month before.").
- **Donut, stock value by status:**
  - Ring 200; slices `chart-1…4`.
  - Centre: «1,284» (EN:Heading 3, LTR) + «ألف ر.س» / "SAR K" (Caption muted). The value is in thousands, rounded.
  - Legend column (`gap-3`); each item is a 10 px dot + label (Body sm) + % (Label sm), in this order:
    - متوفر / In stock 72% (chart-1)
    - معروض بالسوق / Listed 15% (chart-2)
    - محجوز / Reserved 11% (chart-3)
    - قرب الانتهاء / Near expiry 2% (chart-4)
  - Data: Σ qty × cost per derived batch status (decision 40): `in-stock` · `listed` · reserved (= qtyReserved across batches) · `near-expiry`. `expired`, `sold-out` and `written-off` are excluded.
  - Tooltip: label · amount · %.
  - The «22%» target in the footer has no data source. Propose: (listed value + value of open `list` recommendations) ÷ stock value, else drop the clause.
  - ⚠ The slice layer names in Figma are leftovers from the DS sample (Insurance / mada / Apple Pay / Cash); ignore them.

Assistant recommendations card:

| Element | DS → code | AR | EN | Notes |
|---|---|---|---|---|
| Card title | card frame (`ui/card.jsx` styling), Title | توصيات المساعد الذكي | Smart assistant recommendations | — |
| Card subtitle | Body sm muted | مبنية على مبيعاتك ومخزونك وحركة السوق آخر 30 يوم | Based on your sales, stock and market movement over the last 30 days | — |
| Card action | Button Outline / sm, icon **end** | كل التوصيات | All recommendations | `arrow-left-2` in AR / `arrow-right-2` in EN. Not wired → `/assistant` |
| Table | DataTable (`nabdi/data-table.jsx`), header + 3 rows, no pagination | — | — | Rows = the top 3 open `recommendations` by \|effect.profitHalalas\| (or the newest 3). Row click (propose) → `/assistant?rec={id}` opens the Math sheet |

Columns (logical order, 1440 widths; 768 hides Reason and Type):

| Col | 1440 / 768 width | Header AR / EN | Cell | Data / format |
|---|---|---|---|---|
| Product | 400 (fill) / 236 | المنتج / Product | 2 lines: name Label sm + Caption muted (EN:Caption, LTR ids) | `products.name`; caption per type: list → «{batchId} · {qty} علبة» / "{batch} · {n} boxes"; drop-price → «{batchId} · تنتهي {d} {month}» / "{batch} · expires {d} {Month}"; reorder → «المتوفر يكفي {n} أيام» / "Stock covers {n} days" |
| Recommendation | 200 | التوصية / Recommendation | Body sm | list «اعرض {qty} علبة بـ {price} ر.س» / "List {qty} boxes at SAR {price}"; drop-price «خفّض ‎{pct}%‎ واعرض {qty} علبة» / "Drop price {pct}%, list {qty} boxes"; reorder «أعد طلب {qty} علبة» / "Reorder {qty} boxes" |
| Reason | 170 (hidden at 768) | السبب / Reason | Body sm | list «فائض {n} يوم تغطية» / "{n} days of surplus cover"; drop-price «تنتهي خلال {n} يوم» / "Expires within {n} days"; reorder «أقل من حد إعادة الطلب» / "Below reorder point" |
| Type | 130 (hidden at 768) | النوع / Type | Badge Soft | list: Primary «اعرض بالسوق» / "List"; drop-price: **Sale** «خفّض السعر» / "Drop price"; reorder: Info «أعد الطلب» / "Reorder". (sell-first is not shown here: propose Warning «بِع أول» / "Sell first", the same as the Assistant badge) |
| Impact | 120 | الأثر / Impact | Price style (16 semibold) | profit: `text-success` «+3,900 ر.س» / "+SAR 3,900"; loss: `text-destructive` «‎−540‎ ر.س» / "−SAR 540"; reorder: `text-foreground` «تكلفة 4,350 ر.س» / "SAR 4,350" (EN drops the word "cost") |
| Actions | 48 | — | Icon Button Ghost sm `more` | Row menu (not designed). Propose: Accept · Edit · Dismiss · See the math (the same actions as the Assistant card) |

⚠ Figma's three rows (gloves M list 600 / gauze drop 20% / syringes reorder 300) don't match the Assistant cards or the seed (rec #1 = swabs 380, syringes reorder 160). Render from `recommendations`: the data wins (Assistant owns the records).

**(d) Interactions (Figma: tabs only, plus the language switch and the "Dashboard" crumb → Overview).**
- Tabs → `/dashboard`, `/dashboard/purchasing`, `/dashboard/sales` (client navigation, keep scroll at top).
- Cross-page, not wired in Figma: New RFQ, Upload shortage list, All recommendations, alerts, KPI cards and rows, as proposed above.
- No filters, search, sort or pagination on any Dashboard tab. The data is always "my branch(es)" per `settings.currentBranchId` / the user's branchIds. No branch switcher is designed (gap).

**(f) States.** See §2.4 (designed for the Overview layout only).

**768 summary (Overview):**
- Page Header goes Mobile (round + only).
- Alerts stack.
- KPIs 2 per row; Stock value uses compact money.
- Charts stack.
- The table drops Reason and Type; Product shrinks to 236.

---

### 2.2 Purchasing tab

**(b) Layout, 1440.**
1. Page top. The Tabs row adds «إعادة طلب سابق» at the end.
2. **KPIs**: 4 Stat Cards, `grid-cols-4 gap-6`, each 262×166, in this order: RFQs in pricing · In shipping · Purchases this month · Savings. At 768: `grid-cols-2 gap-4` (320×166), rows [RFQs in pricing, In shipping], [Purchases this month, Savings].
3. **Decisions row**: 2 cards, `grid-cols-2 gap-6`, **equal height 382** (both are FILL in height), each 548 wide, `p-6 gap-2` (8). Order: **Needs your decision** · **Stock alerts**. At 768 they stack (`gap-4`), 656 wide: Decisions (350) then Stock alerts (382).
4. **Card / Latest purchase orders**: full width (1120×380), `p-6 gap-4`: Card header (title only + Outline sm action) and a table with 4 rows.

List rows in both decision cards: `flex items-center gap-3 py-3` (12/0), 78 high, Separator between rows. Logical order: icon tile (40, `rounded-lg`, soft tone; decisions only) · text column (`gap-0.5`, Label 16 title + Body sm muted meta, fills) · trailing control.

**(c) Elements**

KPIs:

| KPI | Trend | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| RFQs in pricing | Neutral | `clipboard-text` | طلبات قيد التسعير / RFQs in pricing | 4 | Secondary «11» | عرض وصل لك / offers received | `rfqs` mine with status sent / offers-in; badge = Σ `rfqOffers` received on them |
| In shipping | Neutral | `truck-fast` | قيد الشحن / In shipping | 2 | Secondary «1» | يوصل غداً / arrives tomorrow | `purchaseOrders` status `shipped`; badge = count with expectedAt = today + 1 |
| Purchases this month | Up | `bag-2` | مشتريات الشهر / Purchases this month | 214,630 ر.س / SAR 214,630 | Success «+6.4%» | عن الشهر الماضي / vs last month | Σ PO totals (net) in the period; the same period rule as Sales this month (§2.1) |
| Savings | Up | `discount-circle` | التوفير / Savings | 12,840 ر.س / SAR 12,840 | Success «‎5.6%‎» | عن متوسط سعر السوق / vs market median | Σ (market median − paid price) × qty on the period's PO lines (`marketStats` median); badge = savings ÷ purchases at median. ⚠ AR says «متوسط» (average) while EN says "median": align to «الوسيط» or "market average" (2.C) |

Card **Needs your decision** (no header action):

| Element | AR | EN | Tile (bg / icon) | Trailing control | Data → target |
|---|---|---|---|---|---|
| Title | تحتاج قرارك | Needs your decision | — | — | — |
| Subtitle | 3 أمور تنتظرك قبل نهاية اليوم | 3 things are waiting for you today | — | — | count of items below (also feeds the page subtitle). ⚠ EN drops "before the end of the day" |
| Row 1 | 3 عروض بانتظار اعتمادك / RFQ-1448-031 · قفازات نيتريل · أفضل عرض 2,280 ر.س | 3 offers awaiting approval / RFQ-1448-031 · nitrile gloves · best offer SAR 2,280 | `primary-soft` / `arrow-swap-horizontal` | Button **Default** sm «قارن العروض» / "Compare offers" | RFQs with offers awaiting award; best = the lowest full-offer total with VAT → `/compare/RFQ-1448-031` |
| Row 2 | شحنة وصلت للفرع / PO-1448-118 · مستودع الخليج الطبي · وصلت 10:40 ص | A shipment has arrived / PO-1448-118 · Gulf Medical Depot · arrived 10:40 AM | `info-soft` / `truck` | Button Outline sm «استلم» / "Receive" | POs `delivered` without a GRN → `/receiving/PO-1448-118` (receive form). Time `h:mm ص/م` / "h:mm AM/PM" |
| Row 3 | مرتجع بانتظار ردّك / RET-1448-009 · المزوّد عرض استبدال 12 كرتون | A return needs your reply / RET-1448-009 · the provider offers to replace 12 cartons | `warning-soft` / `refresh` | Button Outline sm «راجع» / "Review" | `returns` with a provider response pending (RET-1448-009, decision 26) → `/receiving/returns?ret=RET-1448-009` |

Only the first row's button is the primary (Default); the others are Outline. Propose: the newest or most urgent item gets Default. Hide rows whose count is 0. The empty card state isn't designed: propose Empty inline «ما عندك قرارات معلّقة» / "Nothing is waiting for you".

Card **Stock alerts**:

| Element | DS → code | AR | EN | Data / notes |
|---|---|---|---|---|
| Title | Title | تنبيهات المخزون | Stock alerts | — |
| Subtitle | Body sm muted | 17 منتج أقل من حد إعادة الطلب | 17 products below the reorder point | count of products with stock < `reorderPoint` (same as the Stock "Reorder" KPI) |
| Header action | Button Outline / sm, icon start `clipboard-text` | اطلب تسعير للكل | RFQ for all | Not wired → `/rfq/new?from=reorder` prefilled with the 17 products (quantities from the reorder recommendations) |
| Row (×3) | text column + Progress (`ui/progress.jsx`, 120 wide, trailing) | سرنجات 5 مل (100 حبة) / المتوفر 38 علبة · الحد 120 · يكفي 9 أيام | Syringes 5 ml (100 pcs) / 38 boxes left · reorder at 120 · 9 days | stock = Σ live qty; limit = `products.reorderPoint`; days = stock ÷ avgDaily30 (floor). Progress value = stock ÷ reorderPoint × 100 (⚠ Figma fixes it at 25 on every row) |
| Row 2 | — | كمامات جراحية 3 طبقات (50) / المتوفر 64 علبة · الحد 200 · يكفي 6 أيام | Surgical masks 3-ply (50) / 64 boxes left · reorder at 200 · 6 days | unit from `products.unit` («علبة / عبوة» ↔ "boxes / bags") |
| Row 3 | — | محلول ملحي ‎0.9%‎ 500 مل / المتوفر 140 عبوة · الحد 300 · يكفي 11 يوم | Saline 0.9% 500 ml / 140 bags left · reorder at 300 · 11 days | sort: lowest days of cover first; show 3 |
| Footnote badge | Badge Outline / Solid | قريباً: إعادة طلب تلقائي عبر NabdiTech | Soon: auto-reorder via NabdiTech | Static teaser at the bottom of the card. ⚠ "NabdiTech" isn't a known Nabdi product name (2.C) |

Rows have no link in Figma. Propose: row → `/stock/products/{id}`.

Card **Latest purchase orders**:

| Element | AR | EN | Notes |
|---|---|---|---|
| Title | آخر أوامر الشراء | Latest purchase orders | No subtitle |
| Action | كل الأوامر (Outline sm, icon end `arrow-left-2`) | All orders (`arrow-right-2`) | → `/purchase-orders` |

| Col | 1440 / 768 | Header AR / EN | Cell | Data / format |
|---|---|---|---|---|
| Order & provider | 400 / 136 | رقم الطلب والمزوّد / Order & provider | 2 lines: `<bdi>` PO id (Body sm) + provider (Caption muted) | `purchaseOrders.id`, `providers.name` |
| Items | 200 / hidden | البنود / Items | Body sm | first line's product short name + « · {qty} {unit}» or «{n} أصناف» / "{n} items" when > 1 line («شاش وضمادات · 3 أصناف» / "Gauze & dressings · 3 items" uses the PO title) |
| Delivery | 170 | التوصيل / Delivery | Body sm, relative | expectedAt / deliveredAt: «غداً / بعد يومين / وصلت اليوم / 28 جمادى الآخرة» ↔ "Tomorrow / In 2 days / Arrived today / 28 Jumada II" (relative within ±2 days, else Hijri day + month; no Gregorian line in this compact table) |
| Status | 130 | الحالة / Status | Badge Soft | `shipped` Info «قيد الشحن» / "In shipping"; `preparing` Warning «جاري التجهيز» / "Preparing"; `delivered` Success «تم التسليم» / "Delivered" (⚠ formal «تم», 2.C → «توصّل» / «انستلم»); `closed` Secondary «مغلق» / "Closed". For the other statuses use the PO module badge map |
| Value | 120 | القيمة / Value | Body sm, whole riyals | PO total with VAT, `formatMoney(…, {decimals:false})` («2,450 ر.س» / "SAR 2,450") |
| Actions | 48 | — | Icon Button Ghost sm `more` | Menu not designed. Propose: Open · Receive (if delivered) · Track |

Rows: the 4 newest POs by createdAt. Row click (propose) → `/purchase-orders/{id}`. ⚠ The Figma row content (PO-118 "Al Noor Central Pharmacy", PO-121 2,450…) is re-pointed by decision 9: show the real records.

**768:**
- KPIs 2×2.
- The decision cards stack: Decisions first.
- The PO table drops Items; "Order & provider" becomes 136.
- The tab-row action stays.

---

### 2.3 Sales tab

**(b) Layout, 1440.**
1. Page top. The Tabs row adds «اعرض منتج».
2. **KPIs**: 4 Stat Cards, `grid-cols-4 gap-6`, in this order: Sales value · Win rate · Order fill rate · Preparation time. At 768: 2×2, rows [Sales value, Win rate], [Order fill rate, Preparation time].
3. **Work row**: 2 cards, `grid-cols-2 gap-6`, **equal height 350**, each 548, `p-6 gap-2`. Order: **RFQs waiting for your offer** · **Shipping status**. At 768 they stack: Incoming RFQs first.
4. **Card / Latest sales orders**: full width, 4 rows (the same anatomy as the PO card).

**(c) Elements**

KPIs:

| KPI | Trend | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| Sales value | Up | `money` | قيمة المبيعات / Sales value | 342,180 ر.س / SAR 342,180 | Success «+8.6%» | عن الشهر الماضي / vs last month | same as Overview "Sales this month" |
| Win rate | Up | `cup` | نسبة الفوز / Win rate | ‎38%‎ | Success «+4» | نقاط · من العروض المرسلة / pts · of offers sent | incoming `rfqs` myStatus `won` ÷ (won + lost) in the period; delta in percentage points |
| Order fill rate | Up | `tick-circle` | اكتمال الطلبات / Order fill rate | ‎96%‎ | Success «+2» | نقاط عن الشهر الماضي / pts vs last month | delivered SO lines qty ÷ ordered qty |
| Preparation time | Neutral | `timer-1` | زمن التجهيز / Preparation time | 1.4 يوم / 1.4 days | Secondary «2» | الهدف يومين / Target: 2 days | average (shippedAt − acceptedAt) in days, 1 decimal; target is a constant 2 (no setting exists; propose `settings.thresholds.prepTargetDays`). ⚠ The badge "2" repeats the target: propose dropping the badge or using Success/Warning against the target |

Card **RFQs waiting for your offer** (title / subtitle / action):

| Element | AR | EN | Notes |
|---|---|---|---|
| Title | طلبات تسعير تحتاج ردّك | RFQs waiting for your offer | — |
| Subtitle | 9 طلبات جديدة تناسب فئاتك ومدينتك | 9 new requests match your categories and city | count of incoming `rfqs` myStatus `awaiting` that match (data has 3 awaiting, decision 6.6; the sidebar RFQ badge = 3) |
| Action | كل الطلبات الواردة (Outline sm, icon end) | All incoming | → `/rfq/incoming` (the RFQ module's «الطلبات الواردة» tab) |
| Row (×3) | «RFQ-1448-044 · عيادة ابتسامة الرياض للأسنان» / «قفازات نيتريل 20 كرتون + صنفين · ينتهي بعد 6 ساعات» | "RFQ-1448-044 · Riyadh Smile Dental Clinic" / "Nitrile gloves 20 cartons + 2 items · closes in 6 hours" | tile `primary-soft` / `clipboard-text`; title = `<bdi>`id · buyer name; meta = first line + «+ صنفين / + {n} أصناف» ("+ {n} items") + time left to `closesAt` («ينتهي بعد 6 ساعات / ينتهي بكرة / ينتهي بعد يومين» ↔ "closes in 6 hours / closes tomorrow / closes in 2 days") |
| Row 2 | RFQ-1448-042 · مجمع الشفاء الطبي / كمامات 3 طبقات 40 علبة · ينتهي بكرة | RFQ-1448-042 · Al Shifa Medical Complex / Surgical masks 40 boxes · closes tomorrow | — |
| Row 3 | RFQ-1448-039 · مستوصف الأمل / شاش معقم 60 علبة · ينتهي بعد يومين | RFQ-1448-039 · Al Amal Dispensary / Sterile gauze 60 boxes · closes in 2 days | — |
| Row button | قدّم عرض: row 1 **Default** sm, rows 2–3 Outline sm | Send offer | → `/rfq/incoming/{id}?sheet=offer` (the Submit offer sheet). Sort by `closesAt` ascending; the soonest gets Default |

⚠ The Figma ids (044/042/039) clash with the seed: Dashboard incoming RFQs are RFQ-1448-033…035 (decision 6.6). Render from data.

Card **Shipping status** (no action):

| Element | AR | EN | Tile | Button | Data → target |
|---|---|---|---|---|---|
| Title / subtitle | حالة الشحن / طلبات البيع هالأسبوع | Shipping status / Sales orders this week | — | — | SOs with createdAt or dueAt in the current week |
| Ready | جاهز للشحن · 2 / SO-1448-077 و SO-1448-078 | Ready to ship · 2 / SO-1448-077 and SO-1448-078 | `info-soft` / `box` | Outline sm «اطبع البوليصة» / "Print waybill" | `preparing` + `readyAt` (decision 6.10); list up to 2 ids, else «{n} طلبات». The waybill print isn't designed: propose → `/sales-orders?tab=in-progress` (or the print view of the first) |
| Shipped | تم الشحن · 5 / آخرها SO-1448-074 وصل اليوم | Shipped · 5 / Latest SO-1448-074 delivered today | `success-soft` / `truck-fast` | Outline sm «تتبّع» / "Track" | `shipped` + `delivered` this week; latest = most recent delivery. ⚠ «تم الشحن» is formal: DATA_MODEL §3.16 says «انشحن» (→ «انشحن · 5»). → `/sales-orders?tab=in-progress` |
| Late | متأخر · 1 / SO-1448-069 متأخر يوم عن الموعد | Late · 1 / SO-1448-069 is 1 day late | `destructive-soft` / `danger` | Outline sm «تابع» / "Follow up" | not delivered with dueAt < today; days late = today − dueAt («يوم / يومين / {n} أيام»). → `/sales-orders/SO-1448-069` |

Card **Latest sales orders**: title «آخر طلبات البيع» / "Latest sales orders"; action «كل الطلبات» / "All orders" → `/sales-orders`.

| Col | 1440 / 768 | Header AR / EN | Cell / data |
|---|---|---|---|
| Order & buyer | 400 / 136 | رقم الطلب والمشتري / Order & buyer | `<bdi>`SO id + buyer (Caption muted) |
| Items | 200 / hidden | البنود / Items | «قفازات نيتريل · 12 كرتون» / "Nitrile gloves · 12 cartons" |
| Due | 170 | موعد التسليم / Due | dueAt relative: «اليوم / وصل اليوم / 29 جمادى الآخرة» ↔ "Today / Delivered today / 29 Jumada II" |
| Status | 130 | الحالة / Status | Badge Soft: ready → Info «جاهز للشحن» / "Ready to ship"; delivered → Success «تم التسليم» / "Delivered" (⚠ «تم»); late → Destructive «متأخر» / "Late". Others: the Sales orders module map |
| Value | 120 | القيمة / Value | SO total, whole riyals |
| Actions | 48 | — | Ghost sm `more` (menu not designed) |

⚠ Figma row 2's buyer «صيدلية الدواء الأول» / "Al Dawaa Al Awal Pharmacy" must render as the renamed **Al Yasmeen Al Oula Pharmacy / صيدلية الياسمين الأولى** (DATA_MODEL §3.17). SO ids follow decision 10 (ready SO-077 / SO-078, late SO-069).

**768:**
- KPIs 2×2.
- The work cards stack.
- The SO table drops Items.

---

### 2.4 States (1440 designed; at 768 stack the same blocks: `grid-cols-2` KPIs, full-width cards)

All three states keep the page top: title, the states subtitle, both header actions and the Tabs. The Tabs stay usable: Figma links Tab 1/2/3 to the three tabs.

| State | AR 1440 / EN 1440 | Layout | Copy AR | Copy EN | Action |
|---|---|---|---|---|---|
| Loading | `16:3214` / `27:24637` | Skeleton (`ui/skeleton.jsx`, Card type) blocks: KPIs `grid-cols-3 gap-6` × 2 rows, each 357×193 · Charts row 480×460 + 616×460 (`gap-6`; order: the 616 block first) · one full-width 1120×320 block for the table. No Alerts row. `animate-pulse`; mirror the block alignment in RTL (Skeleton has no Dir, see 2.D) | — | — | — |
| Empty | `16:3800` / `27:25367` | (1) **Card / Empty**: card frame `p-12 px-6` (48/24), 1120×360, centred Empty (`ui/empty.jsx`, 360 wide). (2) **Getting started**: 3 step cards, `grid-cols-3 gap-6`, 357×252 each, equal height, card `p-6 gap-4`: icon tile 40 `primary-soft` · Title · Body sm muted · Outline default button (bottom) | Empty: title «لوحتك فاضية للحين»; text «أضف مخزونك أو ارفع ملف Excel، والمساعد يبدأ يحلل مبيعاتك ويقترح لك وش تعرض بالسوق.»; action «أضف مخزونك». Steps (logical order): «1. أضف مخزونك» / «يدوي أو من ملف Excel، مع رقم التشغيلة وتاريخ الانتهاء لكل دفعة.» / button «ارفع ملف Excel» (icon tile `box`) · «2. أرسل أول طلب تسعير» / «اختار المنتجات والكميات، ويوصلك عروض من مزوّدين معتمدين.» / «طلب تسعير جديد» (`clipboard-text`) · «3. اعرض منتج بالسوق» / «خل غيرك من المنشآت يشوف فائضك ويشتريه.» / «اعرض منتج» (`tag`) | Empty: "Your dashboard is empty for now" / "Add your stock or upload an Excel file, and the assistant will start analysing your sales and suggesting what to list." / "Add your stock". Steps: "1. Add your stock" / "Manually or from Excel, with batch number and expiry for each lot." / "Upload Excel" · "2. Send your first RFQ" / "Pick products and quantities, and receive offers from verified providers." / "New RFQ" · "3. List a product" / "Let other providers see and buy your surplus." / "List a product" | Empty icon `box`, action Button Default → `/stock?sheet=add-batch`; step 1 → Excel upload (not designed; propose `/stock?upload=1`); step 2 → `/rfq/new`; step 3 → `/listings?sheet=new`. Show it when the org has no batches, no RFQs and no listings |
| Error | `16:4317` / `27:26138` | **Error row** `flex gap-4 items-center`: Alert Destructive (fills, 988×78) + Button Outline sm «أعد المحاولة» (`refresh`) at the logical end. Below it: the KPI skeleton (2×3, 357×193) | Alert title «ما قدرنا نحدّث الأرقام»; description «آخر تحديث 9:12 ص. تأكد من الاتصال وجرّب مرة ثانية.» | "We couldn’t refresh the numbers" / "Last updated 9:12 AM. Check your connection and try again." / button "Try again" | Try again → refetch (Figma → Overview). «9:12 ص» = the time of the last successful load (`h:mm ص/م`). If cached data exists, show it under the alert instead of the skeleton (proposal) |

Loading and Error are designed for the Overview shape only. Purchasing and Sales reuse the pattern with their own block shapes (KPIs `grid-cols-4`, two 548 cards, a 1120 table).

---

### 2.D DS gaps (Dashboard)

| # | Item | Kind | What to do |
|---|---|---|---|
| 1 | **Content cards** (recommendations, decisions, stock alerts, shipping, incoming RFQs, latest PO/SO, empty-state steps) are plain frames `rounded-xl border bg-card shadow-sm p-6 gap-4` (decision cards `gap-2`), not DS Card instances | Compose | `ui/card.jsx` (Card + CardHeader + CardTitle/Description + CardAction + CardContent), override the gap to 16/8. No new component |
| 2 | **List row with icon tile + 2-line text + trailing button** (decisions, incoming RFQs, shipping), and **list row with Progress** (stock alerts), separated by Separator | Compose; candidate pattern | Build one local `supply/list-row.jsx` from DS parts: icon tile (the Stat Card tile style, 40 `rounded-lg`, tone-soft bg), Label + Body sm muted, Button / Progress trailing, Separator between rows. No DS set exists ("item/list" exists only in the Figma builder lib): **flag to the design chat** as a missing "Item" pattern |
| 3 | **Progress** fixed at 25 on all stock-alert rows; no tone (red when very low) | DS limit | Use the real ratio; a tone variant isn't in the DS (true gap if wanted) |
| 4 | **Chart Card**: the plot shapes are fixed samples; no Chart Tooltip in frames; the Y-axis "100 ألف" labels use the EN:Caption style inside AR | Known (WAVE0 §6.5) | Render real Recharts series in `chart-card.jsx`; tooltip from the DS Chart Tooltip; AR axis labels in the AR font |
| 5 | **Alerts have no action** (title/description only), yet each one implies a target | Compose | Wrap the title in a link, or add a trailing Button Link sm inside the Alert. The DS Alert has no action slot (minor gap: confirm with the design chat) |
| 6 | **Error row** = Alert + separate Outline button side by side | Compose | Flex row; no new component |
| 7 | **Empty + "Getting started" step cards** | Compose | Empty inside a card + 3 Cards |
| 8 | **Stat Card as a link**: no hover/focus state for a clickable KPI | Gap (if KPIs link) | Either keep KPIs static, or use the Card hover rule (`shadow-md`) + focus ring (design chat) |
| 9 | **Compact money at 768** («1.28 مليون ر.س» / "SAR 1.28M") | Code helper | Add a `compact` option to `formatMoney` (not in `lib/money.js` today) |
| 10 | **Skeleton** has no Dir variant | Known | Mirror in code with logical classes |
| 11 | **Mobile Page Header** drops «رفع قائمة نواقص» | Known (WAVE0 §6.15) | No replacement designed: propose the `supply/action-row.jsx` end-of-page row, or accept the loss |
| 12 | **Row ⋯ menus** (recommendations, PO, SO tables): content not designed | Behaviour | DS Dropdown Menu (`ui/dropdown-menu.jsx`) with the items proposed above |
| 13 | **Branch scope**: no branch switcher on the Dashboard, while the data has 3 branches | Design question | Default to all of the user's branches; ask the design chat |
| 14 | **Upload shortage list / Repeat a past order / Print waybill** flows | Not designed | Route to the closest existing screen (see the proposals); list them for the design chat |

### 2.C Copy-rule and consistency problems (Dashboard): report only

1. **Formal «تم …»:** «تم التسليم» (PO and SO status badges, Purchasing + Sales tables) and «تم الشحن · 5» (Sales › Shipping status). DATA_MODEL §3.16 already decided «تم الشحن» → «انشحن». Suggest «انشحن» and «توصّل» / «وصل» for delivered, matching the rest of the app.
2. **Renamed company still in Figma:** SO-1448-077 buyer «صيدلية الدواء الأول» / "Al Dawaa Al Awal Pharmacy". Render «صيدلية الياسمين الأولى» / "Al Yasmeen Al Oula Pharmacy" (§3.17).
3. **"NabdiTech"** in the Stock alerts teaser «قريباً: إعادة طلب تلقائي عبر NabdiTech»: not a Nabdi product name used anywhere else (Nabdi / نبضي). Confirm the name; the badge is also Outline/**Solid** (Outline has no soft/solid difference, fine).
4. **Savings caption mismatch:** AR «عن متوسط سعر السوق» (average) vs EN "vs market median". The data uses the market **median** (`marketStats`).
5. **EN drops meaning:** «3 أمور تنتظرك قبل نهاية اليوم» → "3 things are waiting for you today"; «تكلفة 4,350 ر.س» → "SAR 4,350" (the "cost" label is lost, so a reorder cost reads like a profit). Suggest "Cost SAR 4,350".
6. **LRM leaking into EN:** the Savings badge is "‎5.6%‎" in EN (LRM marks copied from AR). Strip LRM in EN; `formatPercent` should add it only for `ar`.
7. **Badge tone mismatch with the Assistant:** «خفّض السعر» is **Sale** soft here but Destructive on the Assistant cards (§4). Pick one (the DS rule: Sale = discounts, so Sale is right).
8. **Hard-coded greeting** «صباح الخير» on every frame: propose a time-aware greeting (morning / evening only, Saudi tone «مساء الخير»).
9. **"Sales this month" on 1 Rajab** shows Jumada II's total, and the chart footer calls Jumada II the latest month. Define the period (2.1).
10. **Figma vs data** (render data): the top-3 recommendations differ from the Assistant cards; the PO rows (PO-118 provider), the SO and RFQ ids, and the 342,180 / 214,630 scale (decision 12); 9 incoming RFQs vs 3 awaiting in the seed.
11. **Progress at 25** on every stock alert, whatever the stock: a design placeholder, not data.
12. AR «يوصل غداً» and «ينتهي بكرة» mix «غداً» (MSA) and «بكرة» (Saudi) on the same page. Suggest «بكرة» everywhere (Saudi tone), also for the PO table «غداً».
13. «اختار المنتجات» in the empty step 2: the imperative is «اختر» (or Saudi «اختار» is acceptable colloquially). Flag only.

### 2.M Messages (`dashboard.*`)

Placeholders: `{name}`, `{date}` (preformatted Hijri), `{count}`, `{amount}` (preformatted money), `{pct}`, `{id}`, `{product}`, `{days}`, `{qty}`, `{unit}`, `{time}`, `{price}`. Plurals use ICU in EN; AR uses ICU `plural` with `one / two / few / many / other` where the count is visible.

```json
{
  "dashboard": {
    "title": "لوحة التحكم",
    "greeting": "صباح الخير يا {name}، عندك {count} قرارات تنتظرك اليوم · {date} هـ",
    "greetingShort": "صباح الخير يا {name} · {date} هـ",
    "greetingEvening_proposed": "مساء الخير يا {name}، عندك {count} قرارات تنتظرك اليوم · {date} هـ",
    "actions": { "uploadShortage": "رفع قائمة نواقص", "newRfq": "طلب تسعير جديد", "repeatOrder": "إعادة طلب سابق", "listProduct": "اعرض منتج" },
    "tabs": { "overview": "نظرة عامة", "purchasing": "المشتريات", "sales": "المبيعات" },
    "crumbs": { "home": "الرئيسية", "dashboard": "لوحة التحكم", "purchasing": "المشتريات", "sales": "المبيعات" },
    "common": { "vsLastMonth": "عن الشهر الماضي", "allRecommendations": "كل التوصيات", "rowMenu": "خيارات" },
    "overview": {
      "alerts": {
        "expiringTitle": "{count} تشغيلات تنتهي خلال 30 يوم",
        "expiringText": "قيمتها {amount}، والمساعد يقترح تخفّض سعرها وتعرضها أول.",
        "expiredTitle": "تشغيلة انتهت صلاحيتها",
        "expiredText": "{product} · {id} انتهت أمس، سجّلها كإتلاف.",
        "offersTitle": "وصلتك {count} عروض جديدة",
        "offersText": "على طلب التسعير {id} ({product})، قارنها الحين."
      },
      "kpi": {
        "stockValue": "قيمة المخزون",
        "listed": "المعروض بالسوق",
        "salesMonth": "مبيعات الشهر",
        "netProfit": "صافي الربح",
        "margin": "هامش الربح {pct}",
        "nearExpiry": "قيمة قرب الانتهاء",
        "nearExpiryCaption": "تشغيلة خلال 90 يوم",
        "openRfqs": "طلبات تسعير مفتوحة",
        "openRfqsCaption": "فيها عروض جديدة"
      },
      "salesChart": {
        "title": "المبيعات",
        "subtitle": "آخر 6 أشهر · {year} هـ",
        "footerBest": "مبيعات {month} {amount}، أعلى شهر هالسنة.",
        "footerDelta_proposed": "مبيعات {month} {amount}، {pct} عن الشهر اللي قبله.",
        "thousands": "{n} ألف",
        "tooltip_proposed": "{month} · {amount}"
      },
      "stockChart": {
        "title": "قيمة المخزون حسب الحالة",
        "subtitle": "بسعر التكلفة",
        "centreUnit": "ألف ر.س",
        "inStock": "متوفر",
        "listed": "معروض بالسوق",
        "reserved": "محجوز",
        "nearExpiry": "قرب الانتهاء",
        "footer": "معروض بالسوق {pct} من مخزونك، والمساعد يقترح ترفعه لـ {target}."
      },
      "recs": {
        "title": "توصيات المساعد الذكي",
        "subtitle": "مبنية على مبيعاتك ومخزونك وحركة السوق آخر 30 يوم",
        "colProduct": "المنتج",
        "colRecommendation": "التوصية",
        "colReason": "السبب",
        "colType": "النوع",
        "colImpact": "الأثر",
        "captionList": "{id} · {qty} علبة",
        "captionExpiry": "{id} · تنتهي {date}",
        "captionCover": "المتوفر يكفي {days} أيام",
        "doList": "اعرض {qty} علبة بـ {price}",
        "doDrop": "خفّض {pct} واعرض {qty} علبة",
        "doReorder": "أعد طلب {qty} علبة",
        "whySurplus": "فائض {days} يوم تغطية",
        "whyExpiry": "تنتهي خلال {days} يوم",
        "whyBelowReorder": "أقل من حد إعادة الطلب",
        "typeList": "اعرض بالسوق",
        "typeDrop": "خفّض السعر",
        "typeReorder": "أعد الطلب",
        "typeSellFirst_proposed": "بِع أول",
        "impactCost": "تكلفة {amount}"
      }
    },
    "purchasing": {
      "kpi": {
        "inPricing": "طلبات قيد التسعير",
        "inPricingCaption": "عرض وصل لك",
        "inShipping": "قيد الشحن",
        "inShippingCaption": "يوصل غداً",
        "purchasesMonth": "مشتريات الشهر",
        "savings": "التوفير",
        "savingsCaption": "عن متوسط سعر السوق"
      },
      "decisions": {
        "title": "تحتاج قرارك",
        "subtitle": "{count} أمور تنتظرك قبل نهاية اليوم",
        "offersTitle": "{count} عروض بانتظار اعتمادك",
        "offersMeta": "{id} · {product} · أفضل عرض {amount}",
        "compare": "قارن العروض",
        "arrivedTitle": "شحنة وصلت للفرع",
        "arrivedMeta": "{id} · {provider} · وصلت {time}",
        "receive": "استلم",
        "returnTitle": "مرتجع بانتظار ردّك",
        "returnMeta": "{id} · المزوّد عرض استبدال {qty} كرتون",
        "review": "راجع",
        "empty_proposed": "ما عندك قرارات معلّقة"
      },
      "alerts": {
        "title": "تنبيهات المخزون",
        "subtitle": "{count} منتج أقل من حد إعادة الطلب",
        "rfqAll": "اطلب تسعير للكل",
        "row": "المتوفر {qty} {unit} · الحد {limit} · يكفي {days} أيام",
        "autoReorderSoon": "قريباً: إعادة طلب تلقائي عبر NabdiTech"
      },
      "orders": {
        "title": "آخر أوامر الشراء",
        "all": "كل الأوامر",
        "colOrder": "رقم الطلب والمزوّد",
        "colItems": "البنود",
        "colDelivery": "التوصيل",
        "colStatus": "الحالة",
        "colValue": "القيمة",
        "itemsMore": "{product} · {count} أصناف",
        "tomorrow": "غداً",
        "inDays": "بعد {days}",
        "arrivedToday": "وصلت اليوم",
        "status": { "shipped": "قيد الشحن", "preparing": "جاري التجهيز", "delivered": "تم التسليم", "closed": "مغلق" }
      }
    },
    "sales": {
      "kpi": {
        "salesValue": "قيمة المبيعات",
        "winRate": "نسبة الفوز",
        "winRateCaption": "نقاط · من العروض المرسلة",
        "fillRate": "اكتمال الطلبات",
        "fillRateCaption": "نقاط عن الشهر الماضي",
        "prepTime": "زمن التجهيز",
        "prepTimeValue": "{n} يوم",
        "prepTimeCaption": "الهدف يومين"
      },
      "incoming": {
        "title": "طلبات تسعير تحتاج ردّك",
        "subtitle": "{count} طلبات جديدة تناسب فئاتك ومدينتك",
        "all": "كل الطلبات الواردة",
        "rowTitle": "{id} · {buyer}",
        "moreItems": "+ {count} أصناف",
        "twoMoreItems": "+ صنفين",
        "closesInHours": "ينتهي بعد {n} ساعات",
        "closesTomorrow": "ينتهي بكرة",
        "closesInTwoDays": "ينتهي بعد يومين",
        "sendOffer": "قدّم عرض"
      },
      "shipping": {
        "title": "حالة الشحن",
        "subtitle": "طلبات البيع هالأسبوع",
        "ready": "جاهز للشحن · {count}",
        "readyMeta": "{a} و {b}",
        "printWaybill": "اطبع البوليصة",
        "shipped": "تم الشحن · {count}",
        "shippedMeta": "آخرها {id} وصل اليوم",
        "track": "تتبّع",
        "late": "متأخر · {count}",
        "lateMeta": "{id} متأخر يوم عن الموعد",
        "followUp": "تابع"
      },
      "orders": {
        "title": "آخر طلبات البيع",
        "all": "كل الطلبات",
        "colOrder": "رقم الطلب والمشتري",
        "colDue": "موعد التسليم",
        "today": "اليوم",
        "deliveredToday": "وصل اليوم",
        "status": { "ready": "جاهز للشحن", "delivered": "تم التسليم", "late": "متأخر" }
      }
    },
    "states": {
      "emptyTitle": "لوحتك فاضية للحين",
      "emptyText": "أضف مخزونك أو ارفع ملف Excel، والمساعد يبدأ يحلل مبيعاتك ويقترح لك وش تعرض بالسوق.",
      "emptyAction": "أضف مخزونك",
      "step1Title": "1. أضف مخزونك",
      "step1Text": "يدوي أو من ملف Excel، مع رقم التشغيلة وتاريخ الانتهاء لكل دفعة.",
      "step1Action": "ارفع ملف Excel",
      "step2Title": "2. أرسل أول طلب تسعير",
      "step2Text": "اختار المنتجات والكميات، ويوصلك عروض من مزوّدين معتمدين.",
      "step2Action": "طلب تسعير جديد",
      "step3Title": "3. اعرض منتج بالسوق",
      "step3Text": "خل غيرك من المنشآت يشوف فائضك ويشتريه.",
      "step3Action": "اعرض منتج",
      "errorTitle": "ما قدرنا نحدّث الأرقام",
      "errorText": "آخر تحديث {time}. تأكد من الاتصال وجرّب مرة ثانية.",
      "retry": "أعد المحاولة"
    }
  }
}
```

```json
{
  "dashboard": {
    "title": "Dashboard",
    "greeting": "Good morning {name}, {count, plural, one {# decision is} other {# decisions are}} waiting for you today · {date} AH",
    "greetingShort": "Good morning {name} · {date} AH",
    "greetingEvening_proposed": "Good evening {name}, {count, plural, one {# decision is} other {# decisions are}} waiting for you today · {date} AH",
    "actions": { "uploadShortage": "Upload shortage list", "newRfq": "New RFQ", "repeatOrder": "Repeat a past order", "listProduct": "List a product" },
    "tabs": { "overview": "Overview", "purchasing": "Purchasing", "sales": "Sales" },
    "crumbs": { "home": "Home", "dashboard": "Dashboard", "purchasing": "Purchasing", "sales": "Sales" },
    "common": { "vsLastMonth": "vs last month", "allRecommendations": "All recommendations", "rowMenu": "Options" },
    "overview": {
      "alerts": {
        "expiringTitle": "{count, plural, one {# batch expires} other {# batches expire}} within 30 days",
        "expiringText": "Worth {amount}. The assistant suggests a lower price and listing them first.",
        "expiredTitle": "A batch has expired",
        "expiredText": "{product} · {id} expired yesterday. Record it as a write-off.",
        "offersTitle": "{count, plural, one {# new offer arrived} other {# new offers arrived}}",
        "offersText": "On {id} ({product}). Compare them now."
      },
      "kpi": {
        "stockValue": "Stock value",
        "listed": "Listed on market",
        "salesMonth": "Sales this month",
        "netProfit": "Net profit",
        "margin": "Margin {pct}",
        "nearExpiry": "Near-expiry value",
        "nearExpiryCaption": "batches within 90 days",
        "openRfqs": "Open RFQs",
        "openRfqsCaption": "with new offers"
      },
      "salesChart": {
        "title": "Sales",
        "subtitle": "Last 6 months · {year} AH",
        "footerBest": "{month} sales {amount}, the best month this year.",
        "footerDelta_proposed": "{month} sales {amount}, {pct} vs the month before.",
        "thousands": "{n}K",
        "tooltip_proposed": "{month} · {amount}"
      },
      "stockChart": {
        "title": "Stock value by status",
        "subtitle": "At batch cost",
        "centreUnit": "SAR K",
        "inStock": "In stock",
        "listed": "Listed",
        "reserved": "Reserved",
        "nearExpiry": "Near expiry",
        "footer": "{pct} of your stock is listed; the assistant suggests raising it to {target}."
      },
      "recs": {
        "title": "Smart assistant recommendations",
        "subtitle": "Based on your sales, stock and market movement over the last 30 days",
        "colProduct": "Product",
        "colRecommendation": "Recommendation",
        "colReason": "Reason",
        "colType": "Type",
        "colImpact": "Impact",
        "captionList": "{id} · {qty} boxes",
        "captionExpiry": "{id} · expires {date}",
        "captionCover": "Stock covers {days} days",
        "doList": "List {qty} boxes at {price}",
        "doDrop": "Drop price {pct}, list {qty} boxes",
        "doReorder": "Reorder {qty} boxes",
        "whySurplus": "{days} days of surplus cover",
        "whyExpiry": "Expires within {days} days",
        "whyBelowReorder": "Below reorder point",
        "typeList": "List",
        "typeDrop": "Drop price",
        "typeReorder": "Reorder",
        "typeSellFirst_proposed": "Sell first",
        "impactCost": "{amount}"
      }
    },
    "purchasing": {
      "kpi": {
        "inPricing": "RFQs in pricing",
        "inPricingCaption": "offers received",
        "inShipping": "In shipping",
        "inShippingCaption": "arrives tomorrow",
        "purchasesMonth": "Purchases this month",
        "savings": "Savings",
        "savingsCaption": "vs market median"
      },
      "decisions": {
        "title": "Needs your decision",
        "subtitle": "{count, plural, one {# thing is} other {# things are}} waiting for you today",
        "offersTitle": "{count, plural, one {# offer} other {# offers}} awaiting approval",
        "offersMeta": "{id} · {product} · best offer {amount}",
        "compare": "Compare offers",
        "arrivedTitle": "A shipment has arrived",
        "arrivedMeta": "{id} · {provider} · arrived {time}",
        "receive": "Receive",
        "returnTitle": "A return needs your reply",
        "returnMeta": "{id} · the provider offers to replace {qty} cartons",
        "review": "Review",
        "empty_proposed": "Nothing is waiting for you"
      },
      "alerts": {
        "title": "Stock alerts",
        "subtitle": "{count} products below the reorder point",
        "rfqAll": "RFQ for all",
        "row": "{qty} {unit} left · reorder at {limit} · {days} days",
        "autoReorderSoon": "Soon: auto-reorder via NabdiTech"
      },
      "orders": {
        "title": "Latest purchase orders",
        "all": "All orders",
        "colOrder": "Order & provider",
        "colItems": "Items",
        "colDelivery": "Delivery",
        "colStatus": "Status",
        "colValue": "Value",
        "itemsMore": "{product} · {count} items",
        "tomorrow": "Tomorrow",
        "inDays": "In {days} days",
        "arrivedToday": "Arrived today",
        "status": { "shipped": "In shipping", "preparing": "Preparing", "delivered": "Delivered", "closed": "Closed" }
      }
    },
    "sales": {
      "kpi": {
        "salesValue": "Sales value",
        "winRate": "Win rate",
        "winRateCaption": "pts · of offers sent",
        "fillRate": "Order fill rate",
        "fillRateCaption": "pts vs last month",
        "prepTime": "Preparation time",
        "prepTimeValue": "{n} days",
        "prepTimeCaption": "Target: 2 days"
      },
      "incoming": {
        "title": "RFQs waiting for your offer",
        "subtitle": "{count} new requests match your categories and city",
        "all": "All incoming",
        "rowTitle": "{id} · {buyer}",
        "moreItems": "+ {count} items",
        "twoMoreItems": "+ 2 items",
        "closesInHours": "closes in {n} hours",
        "closesTomorrow": "closes tomorrow",
        "closesInTwoDays": "closes in 2 days",
        "sendOffer": "Send offer"
      },
      "shipping": {
        "title": "Shipping status",
        "subtitle": "Sales orders this week",
        "ready": "Ready to ship · {count}",
        "readyMeta": "{a} and {b}",
        "printWaybill": "Print waybill",
        "shipped": "Shipped · {count}",
        "shippedMeta": "Latest {id} delivered today",
        "track": "Track",
        "late": "Late · {count}",
        "lateMeta": "{id} is 1 day late",
        "followUp": "Follow up"
      },
      "orders": {
        "title": "Latest sales orders",
        "all": "All orders",
        "colOrder": "Order & buyer",
        "colDue": "Due",
        "today": "Today",
        "deliveredToday": "Delivered today",
        "status": { "ready": "Ready to ship", "delivered": "Delivered", "late": "Late" }
      }
    },
    "states": {
      "emptyTitle": "Your dashboard is empty for now",
      "emptyText": "Add your stock or upload an Excel file, and the assistant will start analysing your sales and suggesting what to list.",
      "emptyAction": "Add your stock",
      "step1Title": "1. Add your stock",
      "step1Text": "Manually or from Excel, with batch number and expiry for each lot.",
      "step1Action": "Upload Excel",
      "step2Title": "2. Send your first RFQ",
      "step2Text": "Pick products and quantities, and receive offers from verified providers.",
      "step2Action": "New RFQ",
      "step3Title": "3. List a product",
      "step3Text": "Let other providers see and buy your surplus.",
      "step3Action": "List a product",
      "errorTitle": "We couldn’t refresh the numbers",
      "errorText": "Last updated {time}. Check your connection and try again.",
      "retry": "Try again"
    }
  }
}
```

---

## 3. Stock

Figma page `3:4`. Sidebar item **Stock / المخزون** (`box`) active on every frame. AR 1440 is the reference; EN and 768 differences are listed per screen.

**Routes (proposal).** The breadcrumb adds a level per tab («الرئيسية › المخزون › التشغيلات»), so use sub-routes, not `?tab=`:

| Screen | Route | Breadcrumb AR / EN |
|---|---|---|
| Products tab (default) | `/[locale]/stock` | الرئيسية › المخزون / Home › Stock |
| Batches tab | `/[locale]/stock/batches` | الرئيسية › المخزون › التشغيلات / Home › Stock › Batches |
| Near expiry tab | `/[locale]/stock/near-expiry` | … › قرب الانتهاء / … › Near expiry |
| Movements tab | `/[locale]/stock/movements` | … › الحركات / … › Movements |
| Product detail | `/[locale]/stock/products/[productId]` | الرئيسية › المخزون › المنتجات › {product name} / Home › Stock › Products › {name} |
| Add batch sheet | overlay on any Stock route, `?sheet=add-batch` (optional `&productId=`) | — |
| Write-off dialog | overlay on Near expiry, `?writeOff=<batchId>` | — |

Shared shell for every Stock screen: `AppShell` (`src/components/supply/app-shell.jsx`) → Supply Sidebar (1440) / Supply Rail (768), Dashboard Header (`src/components/nabdi/dashboard-header.jsx`) with the breadcrumb above, header search placeholder «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders" (hidden at 768). Content `p-8 gap-6` (32/24) at 1440, `p-6 gap-6` (24/24) at 768 — note: Stock keeps **gap 24 at 768** between sections (only the grids inside use 16).

### 3.0 Shared page top (all 4 tabs + states)

| Element | DS → code | Props | Icon | AR | EN | Notes |
|---|---|---|---|---|---|---|
| Page title | Page Header (`nabdi/page-header.jsx`) | Desktop (1440) / Mobile (768) | — | المخزون | Stock | Heading 2 at 1440, Heading 3 at 768 |
| Subtitle | Page Header description | — | — | كل منتجاتك وتشغيلاتها في كل الفروع. الأقرب انتهاءً يُباع أول. | All your products and batches across branches. Nearest expiry sells first. | Body muted |
| Secondary action (1440 only) | Button | Outline / default, icon start | `document-upload` | ارفع ملف Excel | Upload Excel | No target designed (upload flow not designed — gap) |
| Primary action | Button | Default / default, icon start | `add` | أضف تشغيلة | Add batch | → Add batch sheet (`40:3200`, 768 `43:8741`). Primary rightmost in AR, last (right) in EN |
| 768 primary | Icon Button | Default / Round / default | `add` | aria-label «أضف تشغيلة» | "Add batch" | Mobile Page Header holds only this; Upload Excel disappears at 768 |
| Tabs row | `Tabs` (`ui/tabs.jsx`) | Segmented, 4 tabs (Show tab 4 = true), 328×37, aligned to logical start | — | المنتجات · التشغيلات · قرب الانتهاء · الحركات | Products · Batches · Near expiry · Movements | Order is logical (start → end). No counts |
| Export | Button | Outline / sm, icon start, at the logical **end** of the tabs row | `document-download` | صدّر القائمة | Export list | No target designed. Propose: downloads the current tab as Excel with the active filters. Hidden on the Empty state |

Page header actions row is `gap-2` (8); title column fills; row `gap-4` (16), actions aligned to the bottom (`items-end`).

---

### 3.1 Products tab

**(a) Frames**

| | 1440 | 768 |
|---|---|---|
| AR | `31:60` | `41:6627` |
| EN | `43:12991` | `43:14387` |

**(b) Layout (1440, content width 1120)**
1. Page top (§3.0).
2. **KPIs** row: 4 Stat Cards, `grid-cols-4 gap-6` (24), each 262×166. Logical order (start → end): Stock value · Products · Near expiry · Reorder. At 768: `grid-cols-2 gap-4` (16), 320 wide, rows: [Stock value, Products], [Near expiry, Reorder].
3. **Filter Bar** (`nabdi/filter-bar.jsx`, Desktop, 1120×86, `gap-3`):
   - Controls row `gap-2`, logical order: Search (Input Group Search, fills = 636) · Branch Select 180 · Status Select 160 · «مسح الفلاتر» Outline default (`refresh`). (No Date slot on this tab.)
   - Active row `gap-2`, wraps: results text «48 منتج» (Body sm muted) · Filter Chip Selected «مستهلكات» (with ✓ and ×) · «مسح الكل» Outline sm.
   - 768: Filter Bar Mobile — Search 612 + Icon Button Outline default `filter` (opens the filters; not designed → use Sheet End with the two Selects, see gaps); chips scroller with edge-fade mask below.
4. **Card / Products**: card frame `rounded-xl border bg-card shadow-sm p-6 gap-4` (1120×744; 656 at 768). Inside: table container `rounded-lg border` (1070 wide) + table footer row (Pagination at logical end, «عرض 1 إلى 10 من 48 منتج» at start).

**(c) Elements**

KPIs (Stat Card → `nabdi/stat-card.jsx`):

| KPI | Trend | Icon | Label AR / EN | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|---|
| Stock value | Up | `box` | قيمة المخزون / Stock value | «1,284,560 ر.س» / "SAR 1,284,560" | Success soft «‎+4.2%‎» | بسعر التكلفة / at batch cost | Σ live `batches.qtyOnHand × costHalalas` (all branches or the branch filter); delta vs `periodStats` stock value at end of last month. `formatMoney` whole riyals |
| Products | Neutral | `category` | المنتجات / Products | 48 | Secondary soft «126» | تشغيلة في فرعين / batches in 2 branches | count products with ≥1 live batch; badge = live batches (decision 23); caption branch count derived (⚠ data has 3 branches, see 3.C) |
| Near expiry | Neutral | `timer-1` | قرب الانتهاء / Near expiry | «23,850 ر.س» | Secondary soft «14» | تشغيلة خلال 90 يوم / batches within 90 days | Σ cost of batches with status `near-expiry` within `settings.thresholds.nearExpiryWindowDays` (90); badge = count |
| Reorder | Neutral | `refresh` | تحتاج إعادة طلب / Reorder | 17 | Secondary soft «3» | تخلص خلال أسبوع / run out within a week | products with stock < reorder point; badge = those with cover (stock ÷ avgDaily30) < 7 days |

Filter Bar:

| Element | DS → code | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | Input Group Search (`nabdi/search-input.jsx`) + ⌘K | دوّر باسم المنتج، الرمز أو رقم التشغيلة | Search product, SKU or batch no. | matches `products.name.{ar,en}`, `code`, `aliases`, and `batches.id` of the product; debounce 300 ms; ⌘K hint only at 1440 |
| Branch | Select (`ui/select.jsx` / `nabdi/responsive-select.jsx`) | كل الفروع | All branches | options: all + `org.branches[].name` |
| Status | Select | كل الحالات | All statuses | options: all + the 5 product statuses below |
| Reset | Button Outline default `refresh` | مسح الفلاتر | Clear filters | clears search + selects + chips |
| Results | text | {n} منتج («48 منتج») | {n} products | count after filters |
| Category chip | Filter Chip Selected (`nabdi/filter-chip.jsx`) | مستهلكات | Consumables | `products.category`; × removes. (How a category is picked is not designed — propose a Category Select in the filters sheet / a 4th Select.) |
| Clear all | Button Outline sm | مسح الكل | Clear all | removes all chips |

Table (DataTable `nabdi/data-table.jsx` from Table Row; header `Header`, rows `Row`):

| Col (1440 width) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Select (44) | Checkbox (header = select all) | Checkbox | row selection (no bulk bar designed — gap) | hidden |
| Product (356, fills) | المنتج / Product | 2 lines: name Label sm + Caption muted «NS-GLV-M100 · مستهلكات» | `products.name`, `products.code` (LTR `<bdi>`), `products.category` | shown (226) |
| Stock (200) | المخزون / Stock | 2 lines: «2,400 علبة» / «3 تشغيلات» (EN "2,400 boxes" / "3 batches") | Σ live qty + `products.unit`; batch count (AR plural: تشغيلة وحدة / تشغيلتين / 3 تشغيلات; EN 1 batch / 2 batches) | shown |
| Nearest expiry (170) | أقرب انتهاء / Nearest expiry | 2 lines: Hijri date «11 رمضان 1448» / «بعد 70 يوم» (EN "11 Ramadan 1448" / "in 70 days"); no expiry → «بدون تاريخ انتهاء» / «—» ("No expiry date" / "—") | min `batches.expiry` of live batches; Hijri long + relative days from `settings.today`. (Figma shows relative days, not the Gregorian twin, under the Hijri date) | hidden |
| Status (130) | الحالة / Status | Badge Soft | derived, see below | shown |
| Value (120) | القيمة / Value | «57,840 ر.س» / "SAR 57,840" Body sm foreground | Σ qty × cost, whole riyals | hidden |
| Actions (48) | — | Icon Button Ghost sm `more` | row menu (content not designed: propose «شوف المنتج», «أضف تشغيلة», «عدّل المنتج») | shown |

Product status badges (derived; proposed precedence reorder > near-expiry > listed > partly reserved > in stock):

| Status | Badge variant | AR | EN |
|---|---|---|---|
| listed (any batch on an active listing) | Primary Soft | معروض بالسوق | Listed |
| near expiry (any batch `near-expiry`) | Warning Soft | قرب الانتهاء | Near expiry |
| reorder (stock < reorder point) | Info Soft | تحتاج إعادة طلب | Reorder |
| in stock | Success Soft | متوفر | In stock |
| partly reserved (`qtyReserved > 0`) | Secondary Soft | محجوز جزئياً | Partly reserved |

Footer: Pagination Default (`ui/pagination.jsx` / `nabdi/pager.jsx`) «السابق · 1 · 2 · … · 5 · التالي» / "Previous … Next"; text «عرض 1 إلى 10 من 48 منتج» / "Showing 1 to 10 of 48 products". 768: Pagination Compact «صفحة 1 من 5» / "Page 1 of 5". **Page size 10.**

**(d) Interactions**
- Row click → Product detail (`39:2712`; 768 `43:8190`); Figma rows only link the gloves product → in code every row → `/stock/products/[id]`.
- Tabs → `34:986` / `35:1578` / `36:2163` (768: `41:7423` / `43:6658` / `43:7526`).
- Add batch → sheet. Upload Excel, Export, row ⋯, checkbox: not wired.
- Sort: not designed; propose default order = status precedence then name; columns not sortable.

**(e) Charts:** none. **(f) States:** §3.8.

---

### 3.2 Batches tab

**(a) Frames:** AR 1440 `34:986` · AR 768 `41:7423` · EN 1440 `43:15483` · EN 768 `43:16769`.

**(b) Layout:** Page top → Filter Bar (1120×72; no chips row, only the results text) → Card / Batches (table + footer). **No KPI row.**
Filter Bar controls as Products, search placeholder «دوّر برقم التشغيلة أو اسم المنتج» / "Search batch no. or product"; Selects «كل الحالات» / "All statuses" (batch statuses) and «كل الفروع»; results «126 تشغيلة · الأقرب انتهاءً أول» / "126 batches · nearest expiry first".

**(c) Table**

| Col (1440) | Header AR / EN | Cell | Data / format | 768 |
|---|---|---|---|---|
| Select 44 | Checkbox | Checkbox | selection | hidden |
| Batch 356 | التشغيلة / Batch | «B-2605-0117» Label sm (LTR) + Caption «شاش معقم 10×10 سم · 40 علبة · فرع النخيل» / "Sterile gauze 10×10 cm · 40 boxes · Al Nakheel" | `batches.id`, product short name, `qtyOnHand` + unit, `org.branches[].shortName` | shown (256) |
| Cost & price 200 | التكلفة والبيع / Cost & price | 2 lines «التكلفة 19.00 ر.س» / «البيع 23.00 ر.س» (EN "Cost SAR 19.00" / "Price SAR 23.00") | `costHalalas`, `priceHalalas`, 2 decimals | hidden |
| Expiry 170 | الانتهاء / Expiry | Hijri + relative: «بعد 15 يوم», «انتهت أمس» ("in 15 days", "expired yesterday") | `batches.expiry` | shown |
| Status 130 | الحالة / Status | Badge Soft | `batches.status` (decision 40) | shown |
| Expected profit 120 | الربح المتوقع / Expected profit | «+720 ر.س» success / «‎−760‎ ر.س» destructive (EN "+SAR 720", "−SAR 760") | qty × (price − cost); expired = −qty × cost (loss) | hidden |
| Actions 48 | — | Ghost sm `more` | row menu (not designed) | shown |

Batch status badges (feminine forms in AR):

| `batches.status` | Variant | AR | EN |
|---|---|---|---|
| expired | Destructive Soft | منتهية | Expired |
| near-expiry | Warning Soft | قرب الانتهاء | Near expiry |
| listed | Primary Soft | معروضة بالسوق | Listed |
| in-stock | Success Soft | متوفرة | In stock |
| reserved | Secondary Soft | محجوزة | Reserved |
| written-off *(not drawn — proposed)* | Destructive Soft | متلفة | Written off |
| sold-out *(not drawn — proposed)* | Secondary Soft | خلصت | Sold out |

Sort: default FEFO (expiry ascending, nulls last), as the results text says. Page size **10** («عرض 1 إلى 10 من 126 تشغيلة», 13 pages; 768 «صفحة 1 من 13»).

**(d) Interactions:** tabs; no row link in Figma — propose row click → product detail of the batch's product (anchor to the batch row). ⋯ not designed.

---

### 3.3 Near expiry tab

**(a) Frames:** AR 1440 `35:1578` · AR 768 `43:6658` · EN 1440 `43:17761` · EN 768 `43:19062`.

**(b) Layout**
1. Page top (tab «قرب الانتهاء» active).
2. Filter Bar: Search «دوّر برقم التشغيلة أو اسم المنتج», window Select **«خلال 90 يوم» / "Within 90 days"** (in the 160 status slot; propose options 30 / 60 / 90 days, default = `nearExpiryWindowDays`), Branch Select, Reset; results «17 تشغيلة» / "17 batches".
3. **Alert Warning** (`ui/alert.jsx`, `danger`), full width:
   - Title: «14 تشغيلة تنتهي خلال 90 يوم، قيمتها 23,850 ر.س» / "14 batches expire within 90 days, worth SAR 23,850"
   - Body: «المساعد يقترح تخفّض سعر 4 منها وتعرضها بالسوق أول، وتسجّل 3 تشغيلات منتهية كإتلاف.» / "The assistant suggests discounting 4 of them and listing them first, and writing off 3 expired batches."
   - Data: count/value of `near-expiry` batches; 4 = open `drop-price` + `sell-first` recommendations on them; 3 = expired batches.
4. **Card / Near expiry** (1120×678): Card header row (1070×38): Pill Tabs at logical start (`ui/tabs.jsx`, Style **Pill**, 303×38): «الكل · 17» (active) · «قرب الانتهاء · 14» · «منتهية · 3» / "All · 17", "Near expiry · 14", "Expired · 3" (count is in the label text, not the count chip). Actions at logical end (`gap-2`): Outline sm `trash` «سجّل إتلاف المنتهية» / "Write off expired" and Default sm `discount-shape` «طبّق الخصومات المقترحة» / "Apply suggested discounts" (primary rightmost in AR / last in EN).
   - 768: card header stacks (`flex-col gap-3`): pills first, then the buttons row.
   Then the table and footer.

**(c) Table**

| Col (1440) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Select 44 | Checkbox | | selection (for bulk write-off/discount) | hidden |
| Batch 356 | التشغيلة / Batch | «B-2605-0117» + Caption product full name «شاش معقم 10×10 سم (100)» | `batches.id`, product name | shown (256) |
| Qty & branch 200 | الكمية والفرع / Qty & branch | «40 علبة» / «فرع النخيل» ("40 boxes" / "Al Nakheel") | `qtyOnHand` + unit, branch | hidden |
| Expiry 170 | الانتهاء / Expiry | Hijri + «انتهت أمس», «انتهت قبل 5 أيام», «انتهت قبل 8 أيام», «بعد 15 يوم» (EN "expired yesterday", "expired 5 days ago", "in 15 days") | `expiry` | shown |
| Suggested 130 | المقترح / Suggested | Badge, see below | open recommendation on the batch (`recommendations` by `batchId`) or batch status | shown |
| Value at cost 120 | القيمة بالتكلفة / Value at cost | «760 ر.س» foreground (no sign) | qty × cost | hidden |
| Actions 48 | — | Ghost sm `more` | | shown |

Suggestion badges:

| Source | Variant | AR | EN |
|---|---|---|---|
| expired batch (write-off) | Destructive Soft | سجّلها كإتلاف | Write off |
| `drop-price` rec | Warning Soft | خصم ‎{pct}%‎ مقترح («خصم ‎20%‎ مقترح», «خصم ‎15%‎ مقترح») | Suggest {pct}% off |
| `sell-first` rec | Primary Soft | اعرضها أول | List first |
| already on an active listing | Secondary Soft | معروضة بالسوق | Listed |

Sort: expired first (expiry asc), then near expiry asc. Pills filter by expired / near / all. Page size **8** («عرض 1 إلى 8 من 17 تشغيلة», 3 pages; 768 «صفحة 1 من 3»).

**(d) Interactions**
- «سجّل إتلاف المنتهية» → Write-off dialog (`40:4389`; 768 `43:9372`). In code: dialog for the first expired batch, or for the checked rows (propose a batch Select pre-filled).
- «طبّق الخصومات المقترحة»: no target designed. Propose a confirm Dialog listing the discounts, then it creates/updates listings (cross-module My listings) → toast. Gap.
- Pills: client filter (no Figma link). Row ⋯: not designed (propose «سجّل إتلاف», «اعرضها بالسوق», «شوف التوصية» → Smart assistant).

---

### 3.4 Movements tab

**(a) Frames:** AR 1440 `36:2163` · AR 768 `43:7526` · EN 1440 `43:20038` · EN 768 `43:21232`.

**(b) Layout:** Page top → Filter Bar with all 4 slots: Search **428** «دوّر بالمنتج، التشغيلة أو رقم المرجع» / "Search product, batch or reference" · Branch Select 180 «كل الفروع» · **Date Field 200 (Hijri) showing «آخر 30 يوم» / "Last 30 days"** · Type Select 160 «كل الحركات» / "All movements" · Reset. Results «312 حركة» / "312 movements". → Card / Movements (1120×624). No KPIs.

**(c) Table (no Select column)**

| Col (1440) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product & batch 400 | المنتج والتشغيلة / Product & batch | name Label sm + Caption «B-2612-0077 · فرع العليا» | `movements.productId`, `batchId`, `branchId` | shown (306) |
| Reference 200 | المرجع / Reference | «PO-1448-118» / party «مستودع الخليج الطبي» | `movements.ref.id` (LTR) + party: PO → provider name; SO → buyer name; WO → «إتلاف · انتهت صلاحيتها» ("Write-off · expired"); TR → «تحويل من فرع النخيل» ("Transfer from Al Nakheel"); ADJ → «جرد شهري» ("Monthly count") — from `stockDocs` | hidden |
| Date 170 | التاريخ / Date | «1 رجب 1448» / «10:40 ص» ("1 Rajab 1448" / "10:40 AM") | `movements.at`, Hijri + 12-h time «ص/م» | hidden |
| Type 130 | النوع / Type | Badge Soft | `movements.type` | shown |
| Quantity 120 | الكمية / Quantity | signed qty: «+600» success, «‎−40‎» destructive, reserve «250» foreground (unsigned) | `movements.qty` | shown |
| Actions 48 | — | Ghost sm `more` | (propose «افتح المرجع») | shown |

Movement type badges:

| type | Variant | AR | EN |
|---|---|---|---|
| receive | Success Soft | استلام | Received |
| write-off | Destructive Soft | إتلاف | Write-off |
| reserve | Secondary Soft | حجز | Reserved |
| sale | Primary Soft | بيع | Sale |
| transfer | Info Soft | تحويل | Transfer |
| adjust | Outline | تعديل | Adjustment |
| return *(not drawn — proposed)* | Warning Soft | مرتجع | Return |

Sort `at` desc. Page size **8** («عرض 1 إلى 8 من 312 حركة», 39 pages). Data note: seed has 188 movements (DATA_MODEL known gaps) → footer shows the real count.
**(d) Interactions:** tabs only. Propose: reference click → the PO / SO / GRN page (cross-module).

---

### 3.5 Product detail (Nitrile gloves M)

**(a) Frames:** AR 1440 `39:2712` · AR 768 `43:8190` · EN 1440 `43:22141` · EN 768 `43:23251`.

**(b) Layout (1440)**
1. Breadcrumb «الرئيسية › المخزون › المنتجات › قفازات نيتريل مقاس M (100 قطعة)».
2. Page Header: title = product name «قفازات نيتريل مقاس M (100 قطعة)» / "Nitrile gloves size M (100 pcs)"; subtitle «SKU NG-M-100 · مستهلكات · المورد الأساسي: مستودع الخليج الطبي» / "SKU NG-M-100 · Consumables · Main supplier: Gulf Medical Depot". Actions: Outline default `edit-2` «عدّل المنتج» / "Edit product" (not designed) + Default `add` «أضف تشغيلة» → sheet (pre-select this product). 768: round `add` only; Edit product disappears. **No tabs row.**
3. **Stats**: 4 Stat Cards `grid-cols-4 gap-6`, 262×166 (768: 2×2 gap 16, 320).
4. **Chart + assistant** row (`flex gap-6`, height 568, equal height): logical start = Chart Card Area 656 wide; logical end = Card / Assistant 440 wide (fills height). 768: stacked, Chart 656×384 first, then Assistant card 656×568.
5. **Card / Product batches** (1120×404): header (Title + subtitle, Outline sm `add` «أضف تشغيلة» at end) + table (4 rows, no pagination).

**(c) Elements**

Stats (logical order):

| Label AR / EN | Trend | Icon | Value | Badge | Caption AR / EN | Data |
|---|---|---|---|---|---|---|
| المتاح الحين / Available now | Up | `calendar-tick` | 1,840 | Success «+600» | علبة في 4 تشغيلات / boxes in 4 batches | Σ free qty (qtyOnHand − qtyReserved) of live batches; badge = qty received in the last 30 days (movements receive) |
| قيمته بالتكلفة / Value at cost | Neutral | `timer-1` | 42,780 | Secondary «4 تشغيلات» / "4 batches" | ر.س · متوسط 23.25 للعلبة / SAR · avg 23.25 per box | Σ qty × cost; avg = value ÷ qty |
| مبيعات آخر 30 يوم / Sales, last 30 days | Up | `calendar-tick` | 1,260 | Success «‎+12.4%‎» | علبة · 42 باليوم / boxes · 42 a day | `avgDaily30 × 30`; delta vs previous 30 days (`trendPct`) |
| الربح المتوقع / Expected profit | Neutral | `timer-1` | 10,970 | Secondary «‎25.6%‎» | ر.س لو انباعت كلها / SAR if all sold | Σ qty × (price − cost); % = profit ÷ cost value |

(Note: values here carry no «ر.س»; the currency is in the caption — unlike the tab KPIs. Icons `calendar-tick` / `timer-1` repeat oddly — see 3.C.)

Chart Card (`nabdi/chart-card.jsx`, Type Area, 656×568 at 1440 / 656×384 at 768): see (e).

Card / Assistant (card frame `p-6 gap-4`, 440 wide):
- Header: Title «وش يقول المساعد» / "What the assistant says"; subtitle «أرقام محسوبة من مبيعاتك ومهلة المورد» / "Numbers from your sales and supplier lead time"; at end Badge **Secondary Solid** «يتحدث كل يوم» / "Updated daily".
- List (5 items, separated by Separator; item = `flex gap-3 py-3`: icon tile `size-10 rounded-lg bg-primary-soft` with 20 px icon `text-primary` at start · text column (Label + Body sm muted) · value Label at end):

| Icon | Title AR / EN | Sub AR / EN | Value AR / EN | Data |
|---|---|---|---|---|
| `chart` | متوسط البيع اليومي / Average daily sales | آخر 90 يوم / Last 90 days | 42 علبة / 42 boxes | `avgDaily90` (⚠ seed: 42 is avgDaily30, 39 is 90 d) |
| `timer-1` | يكفيك المخزون / Stock lasts | على نفس معدل البيع / At the current rate | 44 يوم / 44 days | available ÷ daily avg |
| `refresh` | نقطة إعادة الطلب / Reorder point | مهلة المورد 14 يوم + احتياطي 7 أيام / 14-day lead time + 7 days buffer | 900 علبة / 900 boxes | `reorderPoint` or (leadTimeDays + safetyStockDays) × daily, rounded |
| `shopping-cart` | الكمية المقترحة / Suggested quantity | تكفي 45 يوم بعد الاستلام / Covers 45 days after receiving | **1,500 علبة** in `text-primary` | open `reorder` rec qty or engine |
| `calendar` (tile `bg-warning-soft`, value `text-warning-soft-foreground`) | بِع أول / Sell first | B-2610-0156 · تنتهي بعد 52 يوم / B-2610-0156 · expires in 52 days | 640 علبة / 640 boxes | first FEFO batch |

- Actions row (`gap-2`, buttons hug): Outline default `discount-shape` «اعرض التشغيلة بخصم» / "List batch at a discount" → cross-page My listings › New listing sheet with this batch (not wired); Default `document-text` «اطلب تسعير 1,500 علبة» / EN **"Request quotes"** (qty dropped in EN) → cross-page `/rfq/new?productId=&qty=1500` (RFQ New shows an Info alert when it comes from an assistant reorder).

Product batches table:

| Col (1440) | Header AR / EN | Cell | 768 |
|---|---|---|---|
| Batch 400 | التشغيلة / Batch | «B-2610-0156» + Caption «فرع النخيل · 640 علبة» / "Al Nakheel · 640 boxes" | shown (256) |
| Cost & price 200 | التكلفة والبيع / Cost & price | AR «22.50 ر.س» / «بيع 29.00 ر.س» (no «التكلفة» prefix, unlike Batches tab); EN "Cost SAR 22.50" / "Price SAR 29.00" | hidden |
| Expiry 170 | الانتهاء / Expiry | Hijri + «بعد 52 يوم» | shown |
| Status 130 | الحالة / Status | Warning Soft «بِع أول» / "Sell first" (first FEFO batch); Info Soft «متاحة» / "Available"; Success Soft «جديدة» / "New" (received in the last 30 days, proposed rule) | shown |
| Expected profit 120 | الربح المتوقع / Expected profit | «4,160 ر.س» foreground | hidden |
| Actions 48 | — | Ghost sm `more` | shown |

Sorted FEFO, all live batches of the product (no pagination). Data: use the Batches-tab batches (decision 5); the Figma product-page batch set (B-2611-0233, B-2612-0091, 640/420/600/180, 22.50–24.00 / 29.00–29.50) is **not** seeded — values will differ.

**(d) Interactions:** Add batch (header + card) → sheet (`40:3200` / `43:8741`). Crumb «المخزون»/«المنتجات» → `/stock`. Edit product, ⋯, both assistant buttons: not wired.

**(e) Chart — Product sales**
- Type: Area (Chart Card Area; plot 220 high, fills width). Header Title «مبيعات المنتج» / "Product sales"; subtitle «بالعلبة · آخر 6 أشهر · 1448 هـ» / "In boxes · last 6 months · 1448 AH"; trend Badge Success Soft «‎+12.4%‎».
- Series: 1 — boxes sold per Hijri month, stroke 2 px `--chart-1`, fill `--chart-1` at 15 %, last-point dot `chart-1` with `card` ring.
- X axis (RTL reversed, oldest at the right in AR): «محرم · صفر · ربيع 1 · ربيع 2 · جمادى 1 · جمادى 2» / "Muh · Saf · Rab I · Rab II · Jum I · Jum II". Y axis (right side in AR): 0 · 500 · 1,000 · 1,500 (Latin digits), grid lines `border`.
- Legend: none. Footer «مبيعات جمادى الآخرة 1,260 علبة» / "Jumada II sales 1,260 boxes".
- Tooltip (not drawn; Chart Tooltip `ui/chart.jsx`): «{month} 1448 · {n} علبة» / "{month} 1448 · {n} boxes".
- Data: per-product monthly sold qty — derive from `salesOrders.lines` (delivered) per Hijri month; months before the seed have no per-product source (periodStats is per branch) → data gap, see 3.C.

---

### 3.6 Add batch sheet

**(a) Frames:** AR 1440 `40:3200` (sheet `40:3433`) · AR 768 `43:8741` (`43:8775`) · EN 1440 `43:26352` (`43:26385`) · EN 768 `43:29280` (`43:29314`). Background = Products tab (768: Products 768). 768 sheet identical (side sheet stays at md).

**(b) Layout:** Scrim full frame (`foreground` 40 % — see WAVE0 §4.4, use `bg-overlay`). Sheet (`ui/sheet.jsx`, side End: left in AR, right in EN), 400 wide, full height, `p-6 gap-6`, inner-edge border, `shadow-lg`.
- Header: Title «أضف تشغيلة» / "Add batch"; description «سجّل تشغيلة استلمتها يدوي. التشغيلات اللي توصل من أوامر الشراء تنضاف لحالها.» / "Record a batch you received by hand. Batches from purchase orders are added automatically."; close Icon Button Ghost sm `nabdi-x`.
- Body (`gap-4`, scrolls), all Field (`ui/field.jsx`) Required = Yes:

| Field | Control (DS → code) | AR label / value / helper | EN | Data |
|---|---|---|---|---|
| Product | Select | المنتج / «قفازات نيتريل مقاس M (100 قطعة)» | Product / "Nitrile gloves size M (100 pcs)" | `products` (pre-selected from product page) |
| Batch number | Input | رقم التشغيلة / «B-2612-0091» / helper «مكتوب على الكرتون أو فاتورة المورد» | Batch number / "Printed on the carton or supplier invoice" | `batches.id` (LTR input) |
| Branch | Select | الفرع / «فرع النخيل» | Branch / "Al Nakheel" | `org.branches` (default `settings.currentBranchId`) |
| Quantity | Input | الكمية / «180» / helper «بالعلبة» | Quantity / "In boxes" | `qtyOnHand`; helper = product unit |
| Unit cost + Selling price | 2 Fields side by side `grid-cols-2 gap-3`, each Input Group Currency (`nabdi/currency-input.jsx`) | logical order: تكلفة العلبة «24.00» ر.س · سعر البيع «29.50» ر.س | Unit cost "24.00" SAR · Selling price "29.50" SAR | `costHalalas`, `priceHalalas` |
| Expiry date | Date Field Hijri (`nabdi/date-field.jsx` + Date Picker) | تاريخ الانتهاء / «11/11/1448 هـ» / helper «تقدر تختار بالميلادي من التقويم» | Expiry date / "11/11/1448 AH" / "You can pick a Gregorian date in the calendar" | `expiry` (store Gregorian ISO) |

- Summary box (`supply/summary-box.jsx`, `bg-muted`): «هامش الربح» ‎22.9%‎ / "Margin"; «الربح المتوقع للتشغيلة» «990 ر.س» `text-success` / "Expected batch profit" "SAR 990"; «المساعد يقترح» «بيع بـ 29.50 ر.س» / "Assistant suggests" "Sell at SAR 29.50". Live: margin = (price − cost) ÷ cost (Figma 22.9 % is markup on cost); profit = qty × (price − cost); suggestion = product's current list price / market median rule.
- Footer: 2 buttons `flex-1`: Outline «إلغاء» / "Cancel", Default «احفظ التشغيلة» / "Save batch" (primary rightmost AR, last EN).

**(d) Interactions:** close / Cancel / Save → back to Products (`31:60`). Save: POST batch (status derived, `receivedAt` = today) + a `receive` movement with a manual ref (propose `stockDocs` type `manual`). No toast drawn → propose Success toast «انضافت التشغيلة B-2612-0091» / "Batch B-2612-0091 added" (`nabdi/notify.js`). Validation copy not designed (propose «اكتب رقم التشغيلة» / "Enter the batch number"; duplicate id «هالرقم مسجّل لتشغيلة ثانية» / "This number is already used by another batch"; expiry in the past «تاريخ الانتهاء لازم يكون بعد اليوم» / "Expiry must be after today").

---

### 3.7 Write-off dialog

**(a) Frames:** AR 1440 `40:4389` (dialog `40:4612`, 512×582 centred) · AR 768 `43:9372` (`43:9403`) · EN 1440 `43:27926` (`43:27957`, 512×548) · EN 768 `43:30540` (`43:30571`). Background = Near expiry tab.

**(b) Layout:** Dialog (`ui/dialog.jsx`, default 512, `p-6 gap-5`):
- Header: Title «سجّل إتلاف تشغيلة» / "Record batch write-off"; description «الكمية تنخصم من المخزون وتنحسب خسارة بسعر التكلفة. ما تقدر تتراجع بعد الحفظ.» / "The quantity leaves stock and is booked as a loss at cost. This can’t be undone after saving."; close `nabdi-x`.
- Body `gap-4`:

| Field | Control | AR | EN | Data |
|---|---|---|---|---|
| Batch* | Select | التشغيلة / «شاش معقم 10×10 سم (100) · B-2605-0117» | Batch / "Sterile gauze 10×10 cm (100) · B-2605-0117" | live batches (expired first) |
| Quantity* | Input | الكمية / «40» / helper «كل المتبقي في التشغيلة · فرع النخيل» | Quantity / "All that is left in the batch · Al Nakheel" | default = qtyOnHand; max = qtyOnHand |
| Reason* | Select | السبب / «انتهت صلاحيتها» | Reason / "Expired" | propose options: انتهت صلاحيتها / Expired · تالفة / Damaged · سحبها المورد / Recalled · نقص في الجرد / Count shortage |

- Summary box `bg-destructive-soft`: «تكلفة العلبة» «19.00 ر.س» / "Unit cost" "SAR 19.00"; «الخسارة بالتكلفة» «‎−760‎ ر.س» `text-destructive` / "Loss at cost" "−SAR 760".
- Footer (buttons hug, end-aligned): Outline «إلغاء» / "Cancel" + **Destructive** «سجّل الإتلاف» / "Record write-off".

**(d) Interactions:** close / Cancel / Record → Near expiry (`35:1578`). Record: batch status → `written-off` (or qty reduced), movement `write-off` with new `WO-1448-NNN` (stockDocs). Toast not drawn → propose «انسجّل إتلاف 40 علبة من B-2605-0117» / "40 boxes of B-2605-0117 written off".

---

### 3.8 States (1440 only; at 768 reuse the same blocks stacked)

| State | Frames AR / EN | Layout | Copy AR / EN | Action |
|---|---|---|---|---|
| Loading | `40:5794` / `43:24138` | Page top (Upload + Add stay, Export stays) → 4 Skeleton Card 262×150 `gap-6` → Skeleton 1120×48 (filter bar) → Skeleton 1120×640 (table card). `ui/skeleton.jsx` | — | — |
| Empty (no stock at all) | `40:6359` / `43:24871` | Page top **without** the Export button → card `p-16 px-6` (64/24) 1120×416 with Empty (`ui/empty.jsx`) centred, icon `box` | «ما عندك مخزون للحين» / "No stock yet"; «أضف أول تشغيلة يدوي أو ارفع ملف Excel فيه منتجاتك وتشغيلاتها، والمساعد يبدأ يحسب لك وش تطلب ووش تبيع أول.» / "Add your first batch by hand or upload an Excel file with your products and batches, and the assistant starts working out what to order and what to sell first." | Button Default «أضف تشغيلة» / "Add batch" → Add batch sheet |
| Error | `40:6812` / `43:25600` | Page top → Error row (`flex gap-4`): Alert Destructive (`info-circle`, fills) + Outline default `refresh` «جرّب مرة ثانية» / "Try again" at logical end → 4 Skeleton stats → Skeleton 1120×560 | «ما قدرنا نجيب المخزون» / "We couldn’t load your stock"; «آخر تحديث 9:12 ص. تأكد من الاتصال وجرّب مرة ثانية، بياناتك محفوظة.» / "Last updated 9:12 AM. Check your connection and try again, your data is safe." | Try again → refetch (Figma → Products `31:60`) |

Not designed: filtered-empty (no results for a search) — propose Empty with `search-normal-1`, «ما لقينا شي يطابق بحثك» / "Nothing matches your search" + Outline «مسح الفلاتر» / "Clear filters"; Near expiry with 0 rows — «ما عندك تشغيلات قريبة من الانتهاء» / "No batches near expiry"; product detail loading/error → reuse the tab patterns.

---

### 3.D DS gaps (Stock)

| # | Item | Kind | What builders do |
|---|---|---|---|
| 1 | Two-line table cells (value + muted Caption / relative date) | Compose | DataTable cell pattern (WAVE0 §6.2); already the Supply convention |
| 2 | Fixed Table Row columns (Select 44 / Product 356–400 / 200 / 170 / 130 / 120 / Actions 48) and per-breakpoint hidden columns | Compose | DataTable column API with `hideBelow: 'lg'`; hidden at 768 per table above |
| 3 | Card frames (Card / Products, Card / Near expiry, Card / Assistant, Card / Product batches) are plain frames, not DS Card instances | Compose | `ui/card.jsx` with `gap-4` |
| 4 | Assistant "insight list" (icon tile 40 + label/desc + value, separators; warning-tinted row) | Compose (no DS set) | build from Separator + tokens; candidate for a DS "Metric list" pattern — ask design chat |
| 5 | Pill Tabs used as an in-card filter with counts typed into labels («الكل · 17») | Compose | Tabs Style Pill; better: Tab Trigger `Show count` chip — confirm with design chat |
| 6 | Movements Filter Bar puts a period preset «آخر 30 يوم» in the Date Field slot | Rule break | use a Select (presets) or a real range Date Field; flag to design chat |
| 7 | Near-expiry window «خلال 90 يوم» sits in the Status Select slot | OK (Select) | — |
| 8 | Mobile filters Icon Button (`filter`) target (filters sheet) not designed | Not designed | Sheet End with the same Selects (Wave 0 Sheet) |
| 9 | Sheet (detached, 400) and Dialog (detached, 512); Scrim `foreground/40` vs token `--overlay` | Detached | `ui/sheet.jsx`, `ui/dialog.jsx`, scrim = `bg-overlay` (WAVE0 §4.4) |
| 10 | Summary box (muted / destructive-soft) | Supply-local | `supply/summary-box.jsx` |
| 11 | 768 Page Header drops «ارفع ملف Excel» (tabs) and «عدّل المنتج» (product) with no replacement | Gap | Supply `action-row.jsx` at page end for Edit product, or put both in a ⋯ menu — ask design chat |
| 12 | Row ⋯ menus, bulk-selection bar for the checkbox columns, Upload Excel flow, Export, Edit product, «طبّق الخصومات المقترحة» confirm, filters sheet, toasts after save/write-off | Not designed | use DS Dropdown Menu / Dialog / Toast; copy proposals above |
| 13 | Chart Card plot is a fixed sample shape (data ignored); no tooltip drawn | Known (WAVE0 §6.5) | chart from data via `nabdi/chart-card.jsx`; tooltip via `ui/chart.jsx` |
| 14 | Skeleton has no Dir variant | Known | mirror in code |
| 15 | Badge Secondary **Solid** «يتحدث كل يوم» — only Solid secondary in Stock | OK | Badge variant secondary, style solid |

### 3.C Copy-rule and consistency problems (Stock) — report only

**Copy rules**
- No formal «تم …», no ghost text buttons (only Ghost icon buttons for ⋯ / close, allowed), no gold. Button order primary rightmost (AR) / last (EN) is correct everywhere.
- Subtitle «الأقرب انتهاءً يُباع أول» uses the formal passive «يُباع» (with damma); Saudi tone would be «الأقرب انتهاءً ينباع أول» (compare «تنباع» used in the product batches subtitle).
- Batches «تشغيلة» kept (user decision).
- EN "Request quotes" drops the quantity of AR «اطلب تسعير 1,500 علبة».
- Product page cost cell AR «22.50 ر.س / بيع 29.00 ر.س» vs Batches tab «التكلفة 19.00 ر.س / البيع 23.00 ر.س» — inconsistent labels (EN consistent "Cost SAR / Price SAR").
- Product KPIs show bare numbers (42,780 / 10,970) with «ر.س» in the caption, while tab KPIs put «ر.س» in the value.
- Product KPI icons: `calendar-tick` for Available and Sales, `timer-1` for Value and Profit — look like placeholders (suggest `box`, `money`, `chart`, `wallet-money`).
- "Margin" in the Add batch summary is markup on cost (5.50 ÷ 24.00 = 22.9 %); the Dashboard's «هامش الربح ‎18.1%‎» reads as profit ÷ sales — define one formula.
- LRM-wrapped numbers («‎−760‎», «‎+4.2%‎», «‎0.9%‎», «‎70%‎») appear in AR and leaked into EN («‎+4.2%‎», «‎−40‎»): in code use `<bdi>` / the money and percent formatters, never literal marks in messages.
- Products results text «48 منتج» shown while the «مستهلكات» chip is active (48 = all products) — count must follow the filters.

**Figma vs DATA_MODEL (data wins)**
- Movements parties: «صيدلية الدواء الأول / Al Dawaa Al Awal Pharmacy» was renamed (Al Yasmeen Al Oula, §3.17); SO-1448-074 is Al Shifa (decision 10), not «عيادة ابتسامة الرياض للأسنان»; the reservation row (250 swabs on B-2611-0290 for SO-078) is replaced by 75 urine bags on B-2610-0688 (decisions 25/32).
- Swabs B-2611-0290: Figma 8.00 / 10.50 «محجوزة»; data 12.00 / 17.50, `in-stock` (decisions 3, 33).
- Product page: SKU «NG-M-100» (canonical `NS-GLV-M100`, alias), 1,840 boxes in 4 batches and the 4-batch table vs the Batches tab 2,400 in 3 batches (decision 5) — all derived from data.
- Assistant card «متوسط البيع اليومي · آخر 90 يوم · 42»: 42 is the 30-day average; 90-day is 39.
- «تشغيلة في فرعين / batches in 2 branches» vs seed stock in 3 branches (decision 12).
- Per-product monthly sales for the chart have no seed source before the seeded documents (periodStats is per branch) — the chart will show only the months with sales orders unless a per-product history is added.

### 3.M Messages (`stock.*`)

Placeholders: `{count}`, `{amount}` (pre-formatted with `formatMoney`), `{date}` (formatted Hijri), `{time}`, `{pct}` (formatted, bidi-isolated), `{days}`, `{qty}`, `{unit}`, `{batch}`, `{branch}`, `{code}`, `{category}`, `{provider}`, `{from}`, `{to}`, `{total}`, `{page}`, `{pages}`. AR plural rules use ICU `zero/one/two/few/many/other`.

```json
{
  "stock": {
    "title": "المخزون",
    "subtitle": "كل منتجاتك وتشغيلاتها في كل الفروع. الأقرب انتهاءً يُباع أول.",
    "actions": {
      "uploadExcel": "ارفع ملف Excel",
      "addBatch": "أضف تشغيلة",
      "exportList": "صدّر القائمة",
      "editProduct": "عدّل المنتج",
      "clearFilters": "مسح الفلاتر",
      "clearAll": "مسح الكل",
      "filters": "الفلاتر",
      "more": "خيارات أكثر",
      "tryAgain": "جرّب مرة ثانية"
    },
    "tabs": { "products": "المنتجات", "batches": "التشغيلات", "nearExpiry": "قرب الانتهاء", "movements": "الحركات" },
    "kpi": {
      "stockValue": "قيمة المخزون",
      "atCost": "بسعر التكلفة",
      "products": "المنتجات",
      "batchesInBranches": "تشغيلة في {count, plural, one {فرع واحد} two {فرعين} few {# فروع} other {# فرع}}",
      "nearExpiry": "قرب الانتهاء",
      "batchesWithinDays": "تشغيلة خلال {days} يوم",
      "reorder": "تحتاج إعادة طلب",
      "runOutWithinWeek": "تخلص خلال أسبوع"
    },
    "filters": {
      "searchProducts": "دوّر باسم المنتج، الرمز أو رقم التشغيلة",
      "searchBatches": "دوّر برقم التشغيلة أو اسم المنتج",
      "searchMovements": "دوّر بالمنتج، التشغيلة أو رقم المرجع",
      "allStatuses": "كل الحالات",
      "allBranches": "كل الفروع",
      "allMovements": "كل الحركات",
      "last30Days": "آخر 30 يوم",
      "withinDays": "خلال {days} يوم",
      "resultsProducts": "{count} منتج",
      "resultsBatchesFefo": "{count} تشغيلة · الأقرب انتهاءً أول",
      "resultsBatches": "{count} تشغيلة",
      "resultsMovements": "{count} حركة"
    },
    "columns": {
      "product": "المنتج",
      "stock": "المخزون",
      "nearestExpiry": "أقرب انتهاء",
      "status": "الحالة",
      "value": "القيمة",
      "batch": "التشغيلة",
      "costAndPrice": "التكلفة والبيع",
      "expiry": "الانتهاء",
      "expectedProfit": "الربح المتوقع",
      "qtyAndBranch": "الكمية والفرع",
      "suggested": "المقترح",
      "valueAtCost": "القيمة بالتكلفة",
      "productAndBatch": "المنتج والتشغيلة",
      "reference": "المرجع",
      "date": "التاريخ",
      "type": "النوع",
      "quantity": "الكمية"
    },
    "cells": {
      "batchCount": "{count, plural, one {تشغيلة وحدة} two {تشغيلتين} few {# تشغيلات} many {# تشغيلة} other {# تشغيلة}}",
      "inDays": "بعد {days} يوم",
      "expiredYesterday": "انتهت أمس",
      "expiredDaysAgo": "انتهت قبل {days, plural, few {# أيام} other {# يوم}}",
      "noExpiry": "بدون تاريخ انتهاء",
      "cost": "التكلفة {amount}",
      "price": "البيع {amount}",
      "priceShort": "بيع {amount}",
      "codeCategory": "{code} · {category}"
    },
    "productStatus": {
      "listed": "معروض بالسوق",
      "nearExpiry": "قرب الانتهاء",
      "reorder": "تحتاج إعادة طلب",
      "inStock": "متوفر",
      "partlyReserved": "محجوز جزئياً"
    },
    "batchStatus": {
      "expired": "منتهية",
      "nearExpiry": "قرب الانتهاء",
      "listed": "معروضة بالسوق",
      "inStock": "متوفرة",
      "reserved": "محجوزة",
      "writtenOff": "متلفة",
      "soldOut": "خلصت",
      "sellFirst": "بِع أول",
      "available": "متاحة",
      "new": "جديدة"
    },
    "pagination": {
      "showingProducts": "عرض {from} إلى {to} من {total} منتج",
      "showingBatches": "عرض {from} إلى {to} من {total} تشغيلة",
      "showingMovements": "عرض {from} إلى {to} من {total} حركة",
      "page": "صفحة {page} من {pages}",
      "previous": "السابق",
      "next": "التالي"
    },
    "nearExpiry": {
      "alertTitle": "{count} تشغيلة تنتهي خلال {days} يوم، قيمتها {amount}",
      "alertBody": "المساعد يقترح تخفّض سعر {discount} منها وتعرضها بالسوق أول، وتسجّل {expired} تشغيلات منتهية كإتلاف.",
      "pillAll": "الكل · {count}",
      "pillNear": "قرب الانتهاء · {count}",
      "pillExpired": "منتهية · {count}",
      "writeOffExpired": "سجّل إتلاف المنتهية",
      "applyDiscounts": "طبّق الخصومات المقترحة",
      "suggest": {
        "writeOff": "سجّلها كإتلاف",
        "discount": "خصم {pct} مقترح",
        "listFirst": "اعرضها أول",
        "listed": "معروضة بالسوق"
      }
    },
    "movements": {
      "types": { "receive": "استلام", "writeOff": "إتلاف", "reserve": "حجز", "sale": "بيع", "transfer": "تحويل", "adjust": "تعديل", "return": "مرتجع" },
      "refs": { "writeOffExpired": "إتلاف · انتهت صلاحيتها", "transferFrom": "تحويل من {branch}", "monthlyCount": "جرد شهري" }
    },
    "product": {
      "subtitle": "SKU {code} · {category} · المورد الأساسي: {provider}",
      "kpi": {
        "available": "المتاح الحين",
        "availableCaption": "علبة في {count} تشغيلات",
        "valueAtCost": "قيمته بالتكلفة",
        "valueCaption": "ر.س · متوسط {amount} للعلبة",
        "batchesBadge": "{count} تشغيلات",
        "sales30": "مبيعات آخر 30 يوم",
        "sales30Caption": "علبة · {qty} باليوم",
        "expectedProfit": "الربح المتوقع",
        "profitCaption": "ر.س لو انباعت كلها"
      },
      "chart": {
        "title": "مبيعات المنتج",
        "subtitle": "بالعلبة · آخر 6 أشهر · {year} هـ",
        "footer": "مبيعات {month} {qty} علبة",
        "tooltip": "{month} {year} · {qty} علبة",
        "months": { "1": "محرم", "2": "صفر", "3": "ربيع 1", "4": "ربيع 2", "5": "جمادى 1", "6": "جمادى 2", "7": "رجب", "8": "شعبان", "9": "رمضان", "10": "شوال", "11": "ذو القعدة", "12": "ذو الحجة" }
      },
      "assistant": {
        "title": "وش يقول المساعد",
        "subtitle": "أرقام محسوبة من مبيعاتك ومهلة المورد",
        "updatedDaily": "يتحدث كل يوم",
        "avgDaily": "متوسط البيع اليومي",
        "last90Days": "آخر 90 يوم",
        "lasts": "يكفيك المخزون",
        "atCurrentRate": "على نفس معدل البيع",
        "reorderPoint": "نقطة إعادة الطلب",
        "reorderPointSub": "مهلة المورد {lead} يوم + احتياطي {safety} أيام",
        "suggestedQty": "الكمية المقترحة",
        "suggestedQtySub": "تكفي {days} يوم بعد الاستلام",
        "sellFirst": "بِع أول",
        "sellFirstSub": "{batch} · تنتهي بعد {days} يوم",
        "qtyUnit": "{qty} علبة",
        "days": "{days} يوم",
        "listAtDiscount": "اعرض التشغيلة بخصم",
        "requestQuotes": "اطلب تسعير {qty} علبة"
      },
      "batches": { "title": "التشغيلات", "subtitle": "مرتبة بالأقرب انتهاءً، وهي اللي تنباع أول", "branchQty": "{branch} · {qty} علبة" }
    },
    "addBatch": {
      "title": "أضف تشغيلة",
      "description": "سجّل تشغيلة استلمتها يدوي. التشغيلات اللي توصل من أوامر الشراء تنضاف لحالها.",
      "product": "المنتج",
      "batchNo": "رقم التشغيلة",
      "batchNoHelp": "مكتوب على الكرتون أو فاتورة المورد",
      "branch": "الفرع",
      "quantity": "الكمية",
      "quantityHelp": "بالعلبة",
      "unitCost": "تكلفة العلبة",
      "sellingPrice": "سعر البيع",
      "expiry": "تاريخ الانتهاء",
      "expiryHelp": "تقدر تختار بالميلادي من التقويم",
      "margin": "هامش الربح",
      "expectedProfit": "الربح المتوقع للتشغيلة",
      "assistantSuggests": "المساعد يقترح",
      "sellAt": "بيع بـ {amount}",
      "cancel": "إلغاء",
      "save": "احفظ التشغيلة",
      "toast": "انضافت التشغيلة {batch}",
      "errors": {
        "batchNoRequired": "اكتب رقم التشغيلة",
        "batchNoTaken": "هالرقم مسجّل لتشغيلة ثانية",
        "expiryPast": "تاريخ الانتهاء لازم يكون بعد اليوم"
      }
    },
    "writeOff": {
      "title": "سجّل إتلاف تشغيلة",
      "description": "الكمية تنخصم من المخزون وتنحسب خسارة بسعر التكلفة. ما تقدر تتراجع بعد الحفظ.",
      "batch": "التشغيلة",
      "quantity": "الكمية",
      "quantityHelp": "كل المتبقي في التشغيلة · {branch}",
      "reason": "السبب",
      "reasons": { "expired": "انتهت صلاحيتها", "damaged": "تالفة", "recalled": "سحبها المورد", "countShortage": "نقص في الجرد" },
      "unitCost": "تكلفة العلبة",
      "lossAtCost": "الخسارة بالتكلفة",
      "cancel": "إلغاء",
      "confirm": "سجّل الإتلاف",
      "toast": "انسجّل إتلاف {qty} علبة من {batch}"
    },
    "empty": {
      "title": "ما عندك مخزون للحين",
      "description": "أضف أول تشغيلة يدوي أو ارفع ملف Excel فيه منتجاتك وتشغيلاتها، والمساعد يبدأ يحسب لك وش تطلب ووش تبيع أول.",
      "noResults": "ما لقينا شي يطابق بحثك",
      "noNearExpiry": "ما عندك تشغيلات قريبة من الانتهاء"
    },
    "error": {
      "title": "ما قدرنا نجيب المخزون",
      "description": "آخر تحديث {time}. تأكد من الاتصال وجرّب مرة ثانية، بياناتك محفوظة."
    }
  }
}
```

```json
{
  "stock": {
    "title": "Stock",
    "subtitle": "All your products and batches across branches. Nearest expiry sells first.",
    "actions": {
      "uploadExcel": "Upload Excel",
      "addBatch": "Add batch",
      "exportList": "Export list",
      "editProduct": "Edit product",
      "clearFilters": "Clear filters",
      "clearAll": "Clear all",
      "filters": "Filters",
      "more": "More options",
      "tryAgain": "Try again"
    },
    "tabs": { "products": "Products", "batches": "Batches", "nearExpiry": "Near expiry", "movements": "Movements" },
    "kpi": {
      "stockValue": "Stock value",
      "atCost": "at batch cost",
      "products": "Products",
      "batchesInBranches": "batches in {count, plural, one {# branch} other {# branches}}",
      "nearExpiry": "Near expiry",
      "batchesWithinDays": "batches within {days} days",
      "reorder": "Reorder",
      "runOutWithinWeek": "run out within a week"
    },
    "filters": {
      "searchProducts": "Search product, SKU or batch no.",
      "searchBatches": "Search batch no. or product",
      "searchMovements": "Search product, batch or reference",
      "allStatuses": "All statuses",
      "allBranches": "All branches",
      "allMovements": "All movements",
      "last30Days": "Last 30 days",
      "withinDays": "Within {days} days",
      "resultsProducts": "{count, plural, one {# product} other {# products}}",
      "resultsBatchesFefo": "{count, plural, one {# batch} other {# batches}} · nearest expiry first",
      "resultsBatches": "{count, plural, one {# batch} other {# batches}}",
      "resultsMovements": "{count, plural, one {# movement} other {# movements}}"
    },
    "columns": {
      "product": "Product",
      "stock": "Stock",
      "nearestExpiry": "Nearest expiry",
      "status": "Status",
      "value": "Value",
      "batch": "Batch",
      "costAndPrice": "Cost & price",
      "expiry": "Expiry",
      "expectedProfit": "Expected profit",
      "qtyAndBranch": "Qty & branch",
      "suggested": "Suggested",
      "valueAtCost": "Value at cost",
      "productAndBatch": "Product & batch",
      "reference": "Reference",
      "date": "Date",
      "type": "Type",
      "quantity": "Quantity"
    },
    "cells": {
      "batchCount": "{count, plural, one {# batch} other {# batches}}",
      "inDays": "in {days} days",
      "expiredYesterday": "expired yesterday",
      "expiredDaysAgo": "expired {days} days ago",
      "noExpiry": "No expiry date",
      "cost": "Cost {amount}",
      "price": "Price {amount}",
      "priceShort": "Price {amount}",
      "codeCategory": "{code} · {category}"
    },
    "productStatus": {
      "listed": "Listed",
      "nearExpiry": "Near expiry",
      "reorder": "Reorder",
      "inStock": "In stock",
      "partlyReserved": "Partly reserved"
    },
    "batchStatus": {
      "expired": "Expired",
      "nearExpiry": "Near expiry",
      "listed": "Listed",
      "inStock": "In stock",
      "reserved": "Reserved",
      "writtenOff": "Written off",
      "soldOut": "Sold out",
      "sellFirst": "Sell first",
      "available": "Available",
      "new": "New"
    },
    "pagination": {
      "showingProducts": "Showing {from} to {to} of {total} products",
      "showingBatches": "Showing {from} to {to} of {total} batches",
      "showingMovements": "Showing {from} to {to} of {total} movements",
      "page": "Page {page} of {pages}",
      "previous": "Previous",
      "next": "Next"
    },
    "nearExpiry": {
      "alertTitle": "{count} batches expire within {days} days, worth {amount}",
      "alertBody": "The assistant suggests discounting {discount} of them and listing them first, and writing off {expired} expired batches.",
      "pillAll": "All · {count}",
      "pillNear": "Near expiry · {count}",
      "pillExpired": "Expired · {count}",
      "writeOffExpired": "Write off expired",
      "applyDiscounts": "Apply suggested discounts",
      "suggest": {
        "writeOff": "Write off",
        "discount": "Suggest {pct} off",
        "listFirst": "List first",
        "listed": "Listed"
      }
    },
    "movements": {
      "types": { "receive": "Received", "writeOff": "Write-off", "reserve": "Reserved", "sale": "Sale", "transfer": "Transfer", "adjust": "Adjustment", "return": "Return" },
      "refs": { "writeOffExpired": "Write-off · expired", "transferFrom": "Transfer from {branch}", "monthlyCount": "Monthly count" }
    },
    "product": {
      "subtitle": "SKU {code} · {category} · Main supplier: {provider}",
      "kpi": {
        "available": "Available now",
        "availableCaption": "boxes in {count} batches",
        "valueAtCost": "Value at cost",
        "valueCaption": "SAR · avg {amount} per box",
        "batchesBadge": "{count} batches",
        "sales30": "Sales, last 30 days",
        "sales30Caption": "boxes · {qty} a day",
        "expectedProfit": "Expected profit",
        "profitCaption": "SAR if all sold"
      },
      "chart": {
        "title": "Product sales",
        "subtitle": "In boxes · last 6 months · {year} AH",
        "footer": "{month} sales {qty} boxes",
        "tooltip": "{month} {year} · {qty} boxes",
        "months": { "1": "Muh", "2": "Saf", "3": "Rab I", "4": "Rab II", "5": "Jum I", "6": "Jum II", "7": "Raj", "8": "Sha", "9": "Ram", "10": "Shaw", "11": "Dhu Q", "12": "Dhu H" }
      },
      "assistant": {
        "title": "What the assistant says",
        "subtitle": "Numbers from your sales and supplier lead time",
        "updatedDaily": "Updated daily",
        "avgDaily": "Average daily sales",
        "last90Days": "Last 90 days",
        "lasts": "Stock lasts",
        "atCurrentRate": "At the current rate",
        "reorderPoint": "Reorder point",
        "reorderPointSub": "{lead}-day lead time + {safety} days buffer",
        "suggestedQty": "Suggested quantity",
        "suggestedQtySub": "Covers {days} days after receiving",
        "sellFirst": "Sell first",
        "sellFirstSub": "{batch} · expires in {days} days",
        "qtyUnit": "{qty} boxes",
        "days": "{days} days",
        "listAtDiscount": "List batch at a discount",
        "requestQuotes": "Request quotes"
      },
      "batches": { "title": "Batches", "subtitle": "Sorted by nearest expiry, which sells first", "branchQty": "{branch} · {qty} boxes" }
    },
    "addBatch": {
      "title": "Add batch",
      "description": "Record a batch you received by hand. Batches from purchase orders are added automatically.",
      "product": "Product",
      "batchNo": "Batch number",
      "batchNoHelp": "Printed on the carton or supplier invoice",
      "branch": "Branch",
      "quantity": "Quantity",
      "quantityHelp": "In boxes",
      "unitCost": "Unit cost",
      "sellingPrice": "Selling price",
      "expiry": "Expiry date",
      "expiryHelp": "You can pick a Gregorian date in the calendar",
      "margin": "Margin",
      "expectedProfit": "Expected batch profit",
      "assistantSuggests": "Assistant suggests",
      "sellAt": "Sell at {amount}",
      "cancel": "Cancel",
      "save": "Save batch",
      "toast": "Batch {batch} added",
      "errors": {
        "batchNoRequired": "Enter the batch number",
        "batchNoTaken": "This number is already used by another batch",
        "expiryPast": "Expiry must be after today"
      }
    },
    "writeOff": {
      "title": "Record batch write-off",
      "description": "The quantity leaves stock and is booked as a loss at cost. This can’t be undone after saving.",
      "batch": "Batch",
      "quantity": "Quantity",
      "quantityHelp": "All that is left in the batch · {branch}",
      "reason": "Reason",
      "reasons": { "expired": "Expired", "damaged": "Damaged", "recalled": "Recalled by supplier", "countShortage": "Count shortage" },
      "unitCost": "Unit cost",
      "lossAtCost": "Loss at cost",
      "cancel": "Cancel",
      "confirm": "Record write-off",
      "toast": "{qty} boxes of {batch} written off"
    },
    "empty": {
      "title": "No stock yet",
      "description": "Add your first batch by hand or upload an Excel file with your products and batches, and the assistant starts working out what to order and what to sell first.",
      "noResults": "Nothing matches your search",
      "noNearExpiry": "No batches near expiry"
    },
    "error": {
      "title": "We couldn’t load your stock",
      "description": "Last updated {time}. Check your connection and try again, your data is safe."
    }
  }
}
```

Keys marked "proposed" in the tables (writtenOff, soldOut, return, reasons other than expired, toasts, errors, noResults, noNearExpiry, filters, more, months 7–12) are not in Figma; the rest is word for word from the AR/EN frames.

---

## 4. Smart assistant

- **Figma page:** 3:5. **Route:** `/[locale]/assistant` (stub today: `src/app/[locale]/(app)/assistant/page.jsx` → ModulePlaceholder).
- **Tabs → routes (proposal):** sub-routes keep each tab deep-linkable and the Product-analysis rows / History rows bookmarkable:
  - `/assistant` = Recommendations (default)
  - `/assistant/analysis` = Product analysis
  - `/assistant/history` = History
  - Overlays use search params on the current route: `?math=<recId>` (Math sheet), `?edit=<recId>`, `?dismiss=<recId>`. Type pill = `?type=all|list|reorder|near-expiry`; filters `?q=&branch=&confidence=`; analysis `?status=&branch=&q=&page=`; history `?outcome=&period=30d&branch=&q=&page=`.
- **Shell:** Supply Sidebar (active item `Smart assistant`, count = open recommendations created today, DATA_MODEL §4 → 6) / Supply Rail at 768. Dashboard Header breadcrumb: AR «الرئيسية › المساعد الذكي» (+ « › تحليل المنتجات» / « › السجل» on those tabs); EN "Home › Smart assistant" (+ " › Product analysis" / " › History"). Header search placeholder (1440 only) «دوّر على منتج، تشغيلة أو طلب» / "Search products, batches or orders".
- **Data:** `recommendations` (DATA_MODEL §2; status `open` = cards, status ≠ open = History), `products`, `batches`, `marketStats`, `settings.thresholds`, `users`, `org.branches`. Engine: `src/lib/domain/assistant.js` (`recommend`, `confidenceFrom`, `pickListPrice`, `nearExpiryDiscount`). `why[]` is stored as `{key, params}` (keys: coverAboveTarget, surplusFormula, marketDemand, roundedToCarton, fefoFirst, priceBand, trend, coverBelowLead, reorderFormula, lastBuyPrice, expiresIn, paceBeforeExpiry, newerBatch, discount, underCost, ifSoldVsNot, aboveCost, slowSales, expired).
- **Notation:** Figma auto-layout children are listed visual left→right; below everything is given in **reading order** (AR: right→left; EN: left→right). `p20` = 20 px → Tailwind `p-5`. Spacing tokens: 2=`0.5`, 4=`1`, 6=`1.5`, 8=`2`, 12=`3`, 16=`4`, 20=`5`, 24=`6`, 32=`8`, 64=`16`.
- **Money:** `formatMoney(halalas, locale)` → AR «17.50 ر.س», «+2,090 ر.س», «‎−3,420‎ ر.س» (LRM-wrapped minus); EN "SAR 17.50", "+SAR 2,090", "−SAR 3,420". Whole-riyal amounts in cards/KPIs drop decimals (`{decimals:false}`): 2,880 / 1,950 / 2,090 / 3,420 / 108 / 520 / 150; unit prices keep 2 decimals (17.50, 72.00, 18.40). Percent: `formatPercent` LRM-wrapped in AR («‎20%‎», «‎+8%‎»).
- **IDs** (batch `B-2611-0290`, `RFQ-1448-052`, product code `NS-ALC-200`) stay LTR → `<bdi>`.

### 4.0 Frame ids

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Recommendations | 47:59 | 49:5128 | 51:8693 | 51:10749 |
| Product analysis | 49:3188 | 49:6219 | 51:12237 | 51:13525 |
| History | 49:4310 | 49:6921 | 51:14433 | 51:15609 |
| Math sheet (over Recommendations) | 48:893 (sheet 48:1359) | 50:5813 (sheet 50:6076) | 51:18712 (sheet 51:18977) | 51:24924 (sheet 51:25187) |
| Edit dialog | 48:1639 (dialog 48:2131) | 50:6148 (50:6411) | 51:20311 (51:20576) | 51:26294 (51:26557) |
| Dismiss dialog | 48:2721 (dialog 48:3075) | 50:6430 (50:6693) | 51:21904 (51:22169) | 51:27645 (51:27908) |
| Accepted (toast) | 48:4227 (toast 48:5105) | 50:6704 (toast 50:7431) | 51:23460 (toast 51:23695) | 51:28972 (toast 51:29204) |
| Loading | 50:8930 | — | 51:16500 | — |
| Empty | 50:9497 | — | 51:17225 | — |
| Error | 50:9953 | — | 51:17948 | — |

Sections: Recommendations 47:57, Product analysis 49:3186, History 49:4308, Sheets & dialogs 48:891, States 50:8015.

---

### 4.1 Shared page top (all three tabs + states)

**Layout (1440):** Content `flex-col gap-6 p-8` (24 / 32), width 1120.
1. **Page Header** (Desktop) — `src/components/nabdi/page-header.jsx`, 1120×80.
   - Titles column (fills, gap 4): title AR/Heading 2, subtitle AR/Body muted (wraps to 2 lines at 805 px).
   - Actions (gap 8, reading order AR right→left): **primary «حدّث التوصيات»** (Button Default default, icon start `refresh`) rightmost, then «إعدادات المساعد» (Button Outline default, icon start `setting-2`). EN: "Assistant settings" (Outline) then "Refresh" (Default) — primary last/right.
2. **Tabs row** — Tabs Segmented default (`src/components/ui/tabs.jsx`), 265×37, aligned to the logical start (right in AR). Reading order: «التوصيات» · «تحليل المنتجات» · «السجل» / "Recommendations" · "Product analysis" · "History". No counts.

**768:** Content `p-6 gap-6` (24 / 24 — note the assistant 768 Content keeps gap 24, inner stacks use 16). Page Header Variant=Mobile (title AR/Heading 3, subtitle Body, 656×100): a single round Icon Button Default (`refresh`, aria-label «حدّث التوصيات» / "Refresh") — **«إعدادات المساعد» is dropped** at 768 (see 4.D). Tabs unchanged.

| Element | DS → code | Icon | AR | EN | Behaviour |
|---|---|---|---|---|---|
| Page title | Page Header → page-header.jsx | — | المساعد الذكي | Smart assistant | — |
| Subtitle | Page Header description | — | يقرأ مبيعاتك ومخزونك وحركة السوق، ويقترح وش تعرض ووش تطلب ووش تبيع أول. كل رقم معه حسبته. | Reads your sales, stock and the market, then suggests what to list, reorder and sell first. Every number shows its math. | — |
| Refresh (primary) | Button Default/default → ui/button.jsx | refresh | حدّث التوصيات | Refresh | Re-runs the engine (`POST /api/assistant/refresh` or re-derive), shows Spinner loading state on the button, then toast (not designed, see 4.C). Not wired in Figma. |
| Settings | Button Outline/default | setting-2 | إعدادات المساعد | Assistant settings | Cross-page → `/settings?section=assistant` (Settings › Assistant thresholds, frames 147:5663 / 147:6380). Not wired (cross-page). |
| Tabs | Tabs Segmented / Tab Trigger | — | التوصيات · تحليل المنتجات · السجل | Recommendations · Product analysis · History | Navigate between sub-routes. Figma links: 47:59 ↔ 49:3188 ↔ 49:4310 (768: 49:5128 ↔ 49:6219 ↔ 49:6921). |

---

### 4.2 Recommendations (tab 1)

**Frames:** AR 47:59 / 49:5128 · EN 51:8693 / 51:10749.

#### Layout, 1440 (Content gap 24, sections in order)
1. Page top (4.1).
2. **Stats** — `flex gap-6`, 4 Stat Cards 262×166 each (equal height). Reading order: Open recommendations · Expected profit if applied · Loss you can avoid · Acceptance rate.
3. **Filter Bar** (Desktop, 1120×72) — `src/components/nabdi/filter-bar.jsx`. Controls row (gap 8), reading order AR: Search (Input Group Search, 636 wide, fills) · Branch Select (180) · Confidence Select (160) · «مسح الفلاتر» (Button Outline default, `refresh`). The Filter Bar's Date slot is **hidden** here. Active row: results text «18 توصية» / "18 recommendations" (Body sm muted); no chips shown in the default state.
4. **Type row** — Tabs **Pill** used as a single-choice filter, 451×38, logical start. Reading order: «الكل · 18» (Active) · «اعرض بالسوق · 6» · «أعد الطلب · 4» · «قرب الانتهاء · 8» / "All · 18" · "List · 6" · "Reorder · 4" · "Near expiry · 8". Count is part of the label text (not the count chip).
5. **Recommendations grid** — `flex-col gap-6`, rows of 2 cards (`grid grid-cols-2 gap-6`), card 548 wide; **equal-height rows** (cards are FILL height in the row: row heights 296 / 320 / 272 / 296; the tallest card in each row sets it; the actions row should be pinned to the bottom with `mt-auto` so buttons align).
6. **List footer** — `flex justify-between`, reading order AR: count text «عرض 8 من 18 توصية» (Body sm muted) at start, «اعرض 10 توصيات ثانية» (Button Outline default, no icon) at end. EN: "Showing 8 of 18 recommendations" · "Show 10 more". This is **load-more**, not pagination: page size 8 first, then +10.

#### Layout, 768
- Stats 2×2 (`grid-cols-2 gap-4`, cards 320×166), same reading order (row 1: Open · Expected profit; row 2: Loss · Acceptance).
- Filter Bar Mobile (656×86): Search (612, fills) + Filters Icon Button Outline (`filter`, aria-label «الفلاتر» with count) at the end; chips scroller row (38 high, edge-fade mask) under it. Branch/Confidence selects move into the Filters popover/sheet (not designed: use Responsive Select inside a Sheet — `src/components/nabdi/responsive-select.jsx`).
- Type row unchanged (451 wide, fits).
- Cards: one column, `gap-4`, 656 wide, height hugs (272–296). Metric boxes 148 wide.
- List footer same (assumed; not visible above the 3,261 px frame fold in my read).

#### Recommendation card anatomy (local composition — see 4.D)
Container: `rounded-xl border bg-card shadow-sm p-5 flex-col gap-4` (Card styling: `src/components/ui/card.jsx` with `p-5 gap-4`).
1. **Head** (`flex gap-3`, 56 high, 80 when the meta wraps to 2 lines): reading order
   - **Icon tile** 40×40 `rounded-lg` `bg-{tone}-soft`, icon 20 in `text-{tone}` (tone per type below).
   - **Titles** (fills, `gap-0.5`): title AR/Title `text-card-foreground`; meta line Body sm muted.
   - **Type badge** (Badge Soft) at the logical end, top-aligned.
2. **Metrics** — `flex gap-2`, 4 equal boxes (`flex-1`, 121 px at 1440 / 148 at 768, 70 high): `rounded-lg bg-muted py-2.5 px-3 flex-col gap-0.5`; label AR/Caption muted on top, value AR/**Label** (16 medium) below, or a confidence Badge.
3. **Why row** — `flex gap-2`: `info-circle` 16 muted at start + sentence Body sm muted (wraps, 1–2 lines).
4. **Actions row** — `flex justify-between`, 32 high:
   - At the logical start: button group `gap-2`, sm buttons. AR reading order (right→left): **primary (Default sm, rightmost)** · «عدّل» (Outline sm, icon start `edit-2`) · «تجاهل» (Outline sm, no icon). EN visual order left→right: "Dismiss" · "Edit" · primary (primary last/right of the group).
   - At the logical end: «شوف الحسبة» / "See the math" — Button **Link** sm, no icon.

Per-type spec (reading order of the 4 metric boxes = AR right→left = EN left→right):

| Type (`rec.type`) | Badge (Soft) AR / EN | Icon tile tone + icon | Metrics (label → value) | Primary button AR / EN + icon |
|---|---|---|---|---|
| `list` | Primary «اعرض بالسوق» / "List" | primary-soft · `shop` | الكمية/Quantity → «380 علبة» · السعر/Price → «17.50 ر.س» · الربح المتوقع/Expected profit → «+2,090 ر.س» (`text-success`) · الثقة/Confidence → badge | «اعرضها بالسوق» / "List on market" · `add` |
| `reorder` | Info «أعد الطلب» / "Reorder" | info-soft · `refresh` | الكمية → «160 علبة» · التكلفة المتوقعة/Expected cost → «2,880 ر.س» · يكفيك الحين/Lasts now → «9 أيام» (`text-destructive` when cover < lead time; «13 يوم» in `text-warning-soft-foreground` otherwise) · الثقة → badge | «اطلب تسعير» / "Request quotes" · `document-text` |
| `sell-first` | Warning «بِع أول» / "Sell first" | warning-soft · `timer-1` | الكمية → «36 علبة» · تنتهي/Expires → «بعد 38 يوم» / "in 38 days" (`text-warning-soft-foreground`) · السعر → «72.00 ر.س» · الثقة → badge | «اعرضها أول» / "List it first" · `add` |
| `drop-price`, loss case (`effect.profitHalalas < 0`, gauze) | Destructive «خفّض السعر» / "Drop price" | destructive-soft · `discount-shape` | السعر الجديد/New price → «18.40 ر.س» · لو انباعت/If sold → «‎−108‎ ر.س» (destructive) · لو ما انباعت/If not sold → «‎−3,420‎ ر.س» (destructive) · الثقة → badge | «طبّق الخصم» / "Apply discount" · `discount-shape` |
| `drop-price`, profit case (bandage) | same | same | السعر الجديد → «17.00 ر.س» · الربح المتوقع → «+150 ر.س» (success) · تنتهي → «بعد 22 يوم» (warning-soft-fg) · الثقة → badge | same |
| `write-off` | **not designed** (3 open in seed: rec-073…075) | — | — | — (see 4.D) |

Confidence badge (Badge Soft): `high` → Success «عالية» / "High"; `medium` → Warning «متوسطة» / "Medium"; `low` → Secondary «منخفضة» / "Low".

Meta line patterns (Body sm muted, parts joined by « · »):
- list: `{product} · {branch} · {batchId}` — «مسحات كحولية (200 قطعة) · فرع النخيل · B-2611-0290» / "Alcohol swabs (200 pcs) · Al Nakheel · B-2611-0290".
- reorder: `{product} · المخزون {stock} علبة · {branch}` — «سرنجات 5 مل (100 حبة) · المخزون 38 علبة · فرع النخيل» / "Syringes 5 ml (100 pcs) · 38 boxes in stock · Al Nakheel".
- sell-first: `{product} · {qty} علبة · {branch}` — «كانيولا وريدية 22G (50) · 36 علبة · فرع العليا» / "IV cannula 22G (50) · 36 boxes · Al Olaya".
- drop-price: `{product} · {qty} علبة · {branch} · {batchId}` — «شاش معقم 10×10 سم (100) · 180 علبة · فرع النخيل · B-2609-0233».
- Branch label: AR «فرع {branch.shortName}», EN `{branch.shortName}` only.

#### The 8 designed cards (reading order; seed ids per DATA_MODEL decisions 33–43)

| # | Seed id | Title AR | Title EN | Meta AR | Metrics (AR) | Why AR | Why EN |
|---|---|---|---|---|---|---|---|
| 1 | rec-065 | اعرض 380 علبة مسحات كحولية بالسوق | List 380 boxes of alcohol swabs | مسحات كحولية (200 قطعة) · فرع النخيل · B-2611-0290 | 380 علبة · 17.50 ر.س · +2,090 ر.س · عالية | عندك 610 علبة تكفي 102 يوم وهدفك 30 يوم. السوق باع 900 علبة الشهر اللي فات، والمتاح عند غيرك 300 بس. | You have 610 boxes, 102 days of cover against a 30-day target. The market sold 900 boxes last month and only 300 are available elsewhere. |
| 2 | rec-066 | اطلب 160 علبة سرنجات 5 مل | Reorder 160 boxes of 5 ml syringes | سرنجات 5 مل (100 حبة) · المخزون 38 علبة · فرع النخيل | 160 علبة · 2,880 ر.س · 9 أيام · عالية | تبيع 4 علب باليوم، والمخزون يخلص قبل ما يوصل الطلب (مهلة المورد 14 يوم). الكمية تكفي 30 يوم واحتياطي 7 أيام. | You sell 4 boxes a day and stock runs out before an order arrives (14-day lead time). The quantity covers 30 days plus 7 days of safety stock. |
| 3 | rec-067 | بِع تشغيلة B-2607-0381 أول | Sell batch B-2607-0381 first | كانيولا وريدية 22G (50) · 36 علبة · فرع العليا | 36 علبة · بعد 38 يوم · 72.00 ر.س · عالية | فيه تشغيلة أحدث من نفس المنتج (B-2611-0412) تنتهي بعد 140 يوم. اعرض هذي أول عشان ما تنتهي عندك. | A newer batch of the same product (B-2611-0412) expires in 140 days. List this one first so it doesn’t expire on your shelf. |
| 4 | rec-068 | خفّض سعر الشاش المعقم ‎20%‎ | Drop gauze price by 20% | شاش معقم 10×10 سم (100) · 180 علبة · فرع النخيل · B-2609-0233 | 18.40 ر.س · ‎−108‎ ر.س · ‎−3,420‎ ر.س · متوسطة | تنتهي بعد 15 يوم وتبيع 6 علب باليوم، فبيبقى عندك 90 علبة. الخصم أقل من التكلفة بـ 0.60 ر.س للعلبة، بس يوفّر عليك خسارة 3,420 ر.س. | Expires in 15 days at 6 boxes a day, so 90 boxes would be left. The new price is 0.60 SAR under cost per box, but it saves a 3,420 SAR loss. |
| 5 | rec-069 | اعرض 40 جهاز ميزان حرارة رقمي | List 40 digital thermometers | ميزان حرارة رقمي · فرع النخيل · B-2611-0533 | 40 جهاز · 45.00 ر.س · +520 ر.س · متوسطة | عندك فائض 83 جهاز، بس السوق طلب 40 بس الشهر اللي فات، فوقفنا عند 40. | You have a surplus of 83, but the market only asked for 40 last month, so we capped it at 40. |
| 6 | rec-070 | اطلب 150 علبة كمامات جراحية | Reorder 150 boxes of surgical masks | كمامات جراحية 3 طبقات (50) · المخزون 64 علبة · فرع العليا | 150 علبة · 1,950 ر.س · 13 يوم · عالية | تبيع 5 علب باليوم ومهلة المورد 14 يوم. اطلب الحين عشان ما ينقطع. | You sell 5 boxes a day and lead time is 14 days. Order now so you don’t run out. |
| 7 | rec-071 | خفّض سعر لاصق الجروح ‎15%‎ | Drop adhesive bandage price by 15% | لاصق جروح (100 قطعة) · 75 علبة · فرع العليا · B-2609-0310 | 17.00 ر.س · +150 ر.س · بعد 22 يوم · متوسطة | السعر الجديد أقل من وسط السوق (18.50 ر.س) ويبقى فوق التكلفة (15.00 ر.س). | The new price is below the market median (18.50 SAR) and stays above cost (15.00 SAR). |
| 8 | rec-072 | بِع تشغيلة B-2608-0129 أول | Sell batch B-2608-0129 first | رباط شاش ملفوف 10 سم (12) · 90 علبة · فرع النخيل | 90 علبة · بعد 52 يوم · 24.00 ر.س · منخفضة | مبيعاتك من هالمنتج قليلة (علبة باليوم)، فالثقة منخفضة. لو عرضتها بالسوق تتصرّف قبل الانتهاء. | Your sales of this product are low (1 box a day), so confidence is low. Listing it lets it sell before expiry. |

EN meta lines: #2 "Syringes 5 ml (100 pcs) · 38 boxes in stock · Al Nakheel"; #3 "IV cannula 22G (50) · 36 boxes · Al Olaya"; #4 "Sterile gauze 10×10 cm (100) · 180 boxes · Al Nakheel · B-2609-0233"; #5 "Digital thermometer · Al Nakheel · B-2611-0533"; #6 "Surgical masks 3-ply (50) · 64 boxes in stock · Al Olaya"; #7 "Adhesive bandages (100 pcs) · 75 boxes · Al Olaya · B-2609-0310"; #8 "Gauze roll bandage 10 cm (12) · 90 boxes · Al Nakheel". EN metric values: "380 boxes", "SAR 17.50", "+SAR 2,090", "160 boxes", "SAR 2,880", "9 days", "36 boxes", "in 38 days", "SAR 72.00", "SAR 18.40", "−SAR 108", "−SAR 3,420", "40 units", "SAR 45.00", "+SAR 520", "150 boxes", "SAR 1,950", "13 days", "SAR 17.00", "+SAR 150", "in 22 days", "90 boxes", "in 52 days", "SAR 24.00".

Data mapping (card):

| Element | Source / format |
|---|---|
| Title | `rec.title[locale]` (stored, built by the engine) |
| Meta | `products[rec.productId].name[locale]`, `branches[rec.branchId].shortName`, `rec.batchId` (`<bdi>`), stock = `rec.inputs.stock` (reorder) or `rec.action.qty` |
| Quantity | `rec.action.qty` + unit plural (`products.unit`: box علبة/علب, unit جهاز, bag عبوة/عبوات) |
| Price / New price | `rec.action.priceHalalas` → formatMoney (2 decimals) |
| Expected profit | `rec.effect.profitHalalas` → formatMoney sign always, no decimals; success / destructive tint by sign |
| If sold / If not sold | `rec.effect.profitHalalas` / `rec.effect.lossIfUnsoldHalalas` (destructive) |
| Expected cost | `rec.action.costHalalas` (= qty × last buy price, decision 37) |
| Lasts now | `rec.inputs.coverDays` rounded → days plural; destructive if `coverDays < leadTimeDays + safetyStockDays`… (Figma: 9 d red, 13 d amber; rule proposal: red ≤ lead time, amber otherwise) |
| Expires | batch.expiry − settings.today in days → «بعد {n} يوم» |
| Confidence | `rec.confidence` → badge |
| Why | `rec.why[]` → composed sentence from message templates (4.M `assistant.why.*`); Figma shows one prose sentence per card |
| Card order | Figma order = 1 list, 2 reorder, 3 sell-first, 4 drop, 5 list, 6 reorder, 7 drop, 8 sell-first → sort by `createdAt` desc then impact; proposal: `effect` magnitude desc within today's batch |

#### Stats

| Card (reading order) | Icon | Label AR / EN | Value | Delta badge + caption AR / EN | Source |
|---|---|---|---|---|---|
| 1 | box | توصيات مفتوحة / Open recommendations | 18 | Badge Success Soft «+6» + «6 جديدة اليوم» / "6 new today" (Trend=Up) | count `status=open`; delta = open created today |
| 2 | money | الربح المتوقع لو طبّقتها / Expected profit if applied | 9,840 (no currency in value) | «‎+12%‎» Success + caption «ر.س من التوصيات المفتوحة» / "SAR from open items" | Σ positive `effect.profitHalalas` of open recs; delta vs last period (derived) |
| 3 | shield-tick | خسارة تقدر تتجنّبها / Loss you can avoid | 23,850 | Badge Secondary Soft «14 تشغيلة» / "14 batches" + caption «ر.س قيمة قرب الانتهاء» / "SAR near-expiry value" (Trend=Neutral) | near-expiry batch value at cost (same as Stock near-expiry KPI) |
| 4 | tick-circle | نسبة القبول / Acceptance rate | ‎72%‎ | «‎+8%‎» Success + «آخر 30 يوم» / "Last 30 days" | accepted+edited ÷ decided, last 30 days |

Stat Card → `src/components/nabdi/stat-card.jsx` (Trend Up/Neutral).

#### Filters, search, sort, paging
- Search (Input Group Search → `src/components/nabdi/search-input.jsx`), placeholder «دوّر بالمنتج أو التشغيلة» / "Search product or batch"; matches product name (both languages), code/aliases, batch id. Debounced, URL `?q=`.
- Branch Select (`responsive-select.jsx`, 180): «كل الفروع» / "All branches" + branches with `sell`/stock.
- Confidence Select (160): «كل درجات الثقة» / "All confidence levels" · عالية / متوسطة / منخفضة.
- Clear: «مسح الفلاتر» / "Clear filters" (Outline, `refresh`) — resets q/branch/confidence/type.
- Results line: «{count} توصية» / "{count} recommendations" (filtered count).
- Type pill: All / List (`list`) / Reorder (`reorder`) / Near expiry (`sell-first` + `drop-price` + `write-off`). Counts reflect the other filters.
- Sort: fixed (no sort control).
- Paging: first 8, «اعرض 10 توصيات ثانية» loads 10 more (button label uses min(10, remaining)); hide the button when all are shown.

#### Interactions (Figma links: 342 per language)

| Trigger | Figma target | Code |
|---|---|---|
| «شوف الحسبة» (every card) | 48:893 Math sheet (768: 50:5813) | open Sheet `?math=<id>` |
| «عدّل» (every card) | 48:1639 Edit (768: 50:6148) | open Dialog `?edit=<id>` (only the list variant is designed) |
| «تجاهل» (every card) | 48:2721 Dismiss (768: 50:6430) | open Dialog `?dismiss=<id>` |
| Primary on `list` cards | 48:4227 Accepted (768: 50:6704) | accept → publish the assistant draft listing (`listings` with `recommendationId`, decisions 33/35) → remove card, decrement counts, success toast 4.6 |
| Primary on `reorder` cards («اطلب تسعير») | 48:4227 (placeholder) | **cross-page, not wired:** `/rfq/new?fromRec=<id>` (RFQ New shows the Info alert "comes from an assistant reorder recommendation", RFQ 58:1396); mark rec accepted when the RFQ is sent |
| Primary on `sell-first` («اعرضها أول») | 48:4227 (placeholder) | create/publish listing for that batch (or open My listings New listing sheet prefilled: `/listings?new=1&batch=<id>`); toast copy not designed |
| Primary on `drop-price` («طبّق الخصم») | 48:4227 (placeholder) | set `dealPriceHalalas` on the batch / update listing price; toast not designed |
| Type pills | not wired | client filter |
| «اعرض 10 توصيات ثانية» | not wired | load more |
| Row/card click | none | none (only the buttons act) |
| Settings / Refresh header buttons | not wired | see 4.1 |

#### States
- **Loading (50:8930 / EN 51:16500):** page top real (header + tabs, Recommendations active); then «Stats loading» `flex gap-6`: 4 Skeleton Card 262×150; then 2 rows `flex gap-6` of 2 Skeleton Card 548×300. No filter bar / pills in the skeleton. Skeleton → `src/components/ui/skeleton.jsx`. Only the Recommendations tab has a designed loading state; reuse the table skeleton pattern (Stock) for Analysis/History.
- **Empty (50:9497 / 51:17225):** page top, then a card `rounded-xl border bg-card shadow-sm` `py-16 px-6` (64/24) holding Empty (`src/components/ui/empty.jsx`, 360 wide, icon `tick-circle`): title «ما فيه توصيات الحين» / "No recommendations right now"; description «مخزونك متوازن مع مبيعاتك والسوق. بنبلغك أول ما يطلع شي يستاهل.» / "Your stock is in balance with your sales and the market. We’ll tell you as soon as something is worth acting on."; action «شوف تحليل المنتجات» / "See product analysis" → Product analysis tab (Figma link 49:3188). Stats, filters and pills are hidden in the empty state.
- **Error (50:9953 / 51:17948):** page top, then «Error row» `flex gap-4` (16): Alert Destructive (fills, icon `info-circle`) title «ما قدرنا نحدّث التوصيات» / "We couldn’t refresh recommendations", description «آخر تحديث 9:12 ص، فالتوصيات ممكن تكون قديمة. جرّب مرة ثانية.» / "Last updated 9:12 AM, so recommendations may be out of date. Try again." + Button Outline default «جرّب مرة ثانية» / "Try again" (`refresh`) at the logical end (Figma → 47:59). Below: 4 stat skeletons + one row of 2 card skeletons. Time = last successful refresh (`settings`/engine run timestamp), `formatTime`.

---

### 4.3 Math sheet

**Frames:** AR 48:893 (sheet 48:1359) / 768 50:5813 · EN 51:18712 / 51:24924. Background: the Recommendations page, Scrim `foreground` at 40% over the whole frame (WAVE0 §4.4 → use `bg-overlay`).

**Panel:** Sheet side End (left in AR, right in EN), **480 wide** (DS Sheet is 400), full height, `p-6 gap-6 bg-card shadow-lg`, border on the inner edge (1 px). 768: same 480 panel (md keeps the side sheet). → `src/components/ui/sheet.jsx` with width override.

- **Header** (`flex gap-4`): titles (`gap-1.5`) — title AR/Title «ليش 380 علبة؟» / "Why 380 boxes?"; description Body sm muted «حسبة توصية عرض مسحات كحولية (200 قطعة) من فرع النخيل.» / "The math behind listing alcohol swabs (200 pcs) from Al Nakheel."; close Icon Button Ghost sm `nabdi-x` at the logical end (→ 47:59).
- **Body** (`flex-col gap-5`, 20), scrolls. Groups; each group = label AR/Label sm muted + lines. A **line** = `flex justify-between gap-3`, 28 high: label Body sm muted at start, value AR/Label (16) at end.

| Group | Box | Lines (label AR / EN → value AR / EN) | Source (`rec.inputs`) |
|---|---|---|---|
| مبيعاتك / Your sales | none | متوسط البيع اليومي · 30 يوم / Daily average · 30 days → 6 علب / 6 boxes · متوسط البيع اليومي · 90 يوم / Daily average · 90 days → 5.4 علبة / 5.4 boxes · الاتجاه / Trend → ‎+11%‎ (`text-success`, EN/Label) | avgDaily30, avgDaily90, trendPct |
| السوق / Market | none | انباع آخر 30 يوم / Sold in the last 30 days → 900 علبة · المتاح عند المزوّدين / Available across providers → 300 علبة · وسط سعر السوق / Market median price → 18.20 ر.س / SAR 18.20 | marketSold, marketAvailable, marketMedianHalalas |
| حسبة الكمية / Quantity math | `bg-muted rounded-lg py-3 px-4 gap-2` (summary box) | مخزونك / Your stock → 610 علبة · − هدف التغطية 30 يوم × 6 / − 30-day cover target × 6 → 180 علبة · − الاحتياطي 7 أيام / − 7 days safety stock → 42 علبة · = الفائض / = Surplus → **388 علبة** (`text-primary`) · المقترح (مقرّب لكرتون 20 علبة) / Suggested (rounded to 20-box cartons) → **380 علبة** (`text-primary`) | stock, targetCoverDays, avgDaily30, targetQty, safetyStockDays, safetyQty, surplus, cartonSize, qty |
| حسبة السعر / Price math | summary box | تكلفة التشغيلة / Batch cost → 12.00 ر.س · أقل سعر (التكلفة + هامش 15%) / Floor (cost + 15% margin) → 13.80 ر.س · أعلى سعر (وسط السوق) / Ceiling (market median) → 18.20 ر.س · السعر المقترح / Suggested price → **17.50 ر.س** (`text-primary`) | batchCostHalalas, minMarginPct, floorHalalas, ceilingHalalas, priceHalalas |
| النتيجة / Outcome | none | الربح المتوقع / Expected profit → +2,090 ر.س (success) · الثقة / Confidence → عالية / High (`text-success` text, not a badge) | profitHalalas, confidence |

  - Note under the groups: AR/Caption muted «الثقة عالية لأن مبيعاتك ثابتة 90 يوم، وطلب السوق أعلى من المعروض.» / "Confidence is high: your sales have been steady for 90 days and market demand is above supply."
- **Footer** (`flex gap-2`, 2 buttons `flex-1`): reading order AR: «اعرضها بالسوق» (Default, rightmost) · «عدّل» (Outline). EN: "Edit" · "List on market". Edit → 48:1639; List → 48:4227.
- Only the `list` math is designed. For other types build the same group/line pattern from `inputs`: reorder (Your sales · Cover now = stock ÷ daily · Need = (cover target + lead + safety) × daily − stock − on order → rounded · Last buy price → cost); sell-first (batch expiry, days left, daily pace, sellable before expiry, newer batch); drop-price (leftover at expiry, discount %, new price vs cost, if sold vs if not). Copy for those is in 4.M as proposals (marked `_proposed`).
- Product-analysis rows open this sheet too (Figma: every row → 48:893); in code open the math of that product's open recommendation; when there is none (Balanced rows), open the sheet with only Your sales / Market / cover math and no footer.

---

### 4.4 Edit dialog

**Frames:** AR 48:1639 (dialog 48:2131, 512×506 at 464,200) / 768 50:6148 (128,200) · EN 51:20311 (512×476) / 51:26294. Scrim as 4.3. Dialog default 512 → `src/components/ui/dialog.jsx` (`rounded-xl p-6 gap-5`).

- Header: «عدّل التوصية» / "Edit recommendation"; «غيّر الكمية أو السعر قبل ما تعرضها بالسوق.» / "Change the quantity or price before you list it."; close `nabdi-x` (→ 47:59).
- Body (`gap-4`):
  1. Field (`ui/field.jsx`) required — Label «الكمية» / "Quantity" *; Input (`ui/input.jsx`) value «300»; description «المقترح 380 · الأعلى 388 (الفائض)» / "Suggested 380 · max 388 (surplus)". Validation: 1 ≤ qty ≤ surplus (`inputs.surplus`); invalid → Field Invalid with message (not designed; proposal in 4.M).
  2. Field required — «السعر للعلبة» / "Price per box" *; Input Group Currency (`nabdi/currency-input.jsx`) value «18.00», suffix «ر.س» / "SAR"; description «بين 13.80 (التكلفة + أقل هامش) و 18.20 (وسط السوق)» / "Between 13.80 (cost + min margin) and 18.20 (market median)". Validation floor ≤ price ≤ ceiling (soft warning above ceiling? not designed).
  3. Summary box (`supply/summary-box.jsx`, `bg-muted`): «الربح المتوقع» / "Expected profit" → «+1,800 ر.س» / "+SAR 1,800" (success; = qty × (price − cost)); «يبقى عندك» / "Left in stock" → «310 علبة» / "310 boxes" (= stock − qty). Live-updates as the user types.
- Footer (`gap-2`, buttons hug, end-aligned): AR reading order «اعرضها بالسوق» (Default, rightmost) · «إلغاء» (Outline). EN "Cancel" · "List on market". Save → status `edited`, `outcome.editedQty`, listing published with the edited qty/price → Accepted toast; Cancel/close → back.
- 768: same 512 dialog centred.

### 4.5 Dismiss dialog

**Frames:** AR 48:2721 (dialog 48:3075, **400** = Dialog sm) / 768 50:6430 · EN 51:21904 / 51:27645.
- Header: «تتجاهل هالتوصية؟» / "Dismiss this recommendation?"; «ما بتطلع لك مرة ثانية لين تتغيّر الأرقام.» / "It won’t come back until the numbers change."; close `nabdi-x`.
- Body: Field required — Label «السبب» / "Reason" *; Select (`responsive-select.jsx`, `arrow-down-2`) value «عندي خطة ثانية لهالمخزون» / "I have another plan for this stock"; description «يساعد المساعد يتعلّم وش يناسبك» / "Helps the assistant learn what suits you". Options beyond this one are not designed (proposal in 4.M `assistant.dismiss.reasons`).
- Footer: AR «تجاهل» (Default, rightmost) · «إلغاء» (Outline); EN "Cancel" · "Dismiss". Confirm → status `dismissed`, `outcome.reason`, card removed, counts decrement; Figma returns to 47:59 with no toast (a short toast is proposed in 4.M, optional).

### 4.6 Accepted (toast)

**Frames:** AR 48:4227 (toast 48:5105 at x32 y768 — bottom-start of the content = logical end in RTL) / 768 50:6704 · EN 51:23460 (toast at bottom-right) / 51:28972.
- Toast Success (`ui/sonner.jsx` via `nabdi/notify.js` → `notify.success`), 360 wide: icon `tick-circle`; title «انعرضت 380 علبة مسحات كحولية بالسوق» / "380 boxes of alcohol swabs are now listed"; description «تابعها من منتجاتي المعروضة.» / "Track it in My listings."; action Button Outline sm «شوف العرض» / "View listing" → cross-page `/listings/<listingId>` (not wired in Figma).
- Page behind: the accepted card is gone; Open recommendations «17», pill counts «الكل · 17», «اعرض بالسوق · 5»; results «17 توصية»; footer «عرض 7 من 17 توصية». The «6 جديدة اليوم» / «+6» caption is unchanged.
- Toasts for reorder / sell-first / drop-price / edit / dismiss are not designed → 4.M proposals.

---

### 4.7 Product analysis (tab 2)

**Frames:** AR 49:3188 / 49:6219 · EN 51:12237 / 51:13525.

**Layout 1440** (Content gap 24): page top → **Alert Info** (full width, `info-circle`): title «كيف يحسب المساعد؟» / "How does the assistant calculate?"; description «التغطية = المخزون ÷ البيع اليومي. الفائض = المخزون − (هدف التغطية × البيع اليومي) − الاحتياطي. الهدف 30 يوم والاحتياطي 7 أيام من إعدادات المساعد.» / "Cover = stock ÷ daily sales. Surplus = stock − (cover target × daily sales) − safety stock. Target 30 days and safety 7 days come from assistant settings." (30 / 7 = `settings.thresholds.targetCoverDays` / `safetyStockDays`) → **Filter Bar** Desktop: reading order Search 636 «دوّر باسم المنتج أو الرمز» / "Search product or SKU" · Branch Select 180 «كل الفروع» · Status Select 160 «كل الحالات» / "All statuses" · «مسح الفلاتر»; results «48 منتج» / "48 products" → **Card / Analysis** (`rounded-xl border bg-card shadow-sm p-6 gap-4`, no card header) holding the table (`rounded-lg border overflow-hidden`) and the table footer.

**Table** (`nabdi/data-table.jsx`; header row 40, rows 60), 10 rows per page. Columns in reading order:

| Col | Width 1440 / 768 | Header AR / EN | Cell | Source / format |
|---|---|---|---|---|
| Product | 400 / 266 (fills) | المنتج / Product | 2 lines: name Label sm + caption «{code} · {stock} {unit}» (Caption muted, code LTR) | products.name, products.code (canonical, decision 2), Σ batch qty (derived) |
| Daily sales | 200 / hidden | البيع اليومي / Daily sales | 2 lines: «6 علب» Body sm + «90 يوم: 5.4» / "90 days: 5.4" Caption | avgDaily30, avgDaily90 |
| Cover | 170 / 170 | التغطية / Cover | 2 lines: «102 يوم» + «الهدف 30 يوم» / "Target 30 days" | stock ÷ avgDaily30 (round); thresholds.targetCoverDays |
| Status | 130 / hidden | الحالة / Status | Badge Soft: فائض/Surplus Primary · ناقص/Short Destructive · قرب الانتهاء/Near expiry Warning · متوازن/Balanced Success | derived: near-expiry batch within window > short (cover < lead+safety or open reorder rec) > surplus (surplus > 0) > balanced |
| Recommendation | 120 / 120 | التوصية / Recommendation | text Body sm tinted: «اعرض 380»/"List 380" `text-primary` · «اطلب 160»/"Reorder 160" `text-destructive` · «خفّض ‎20%‎»/"Drop 20%" `text-warning-soft-foreground` · «بِع أول»/"Sell first" warning-soft-fg · «—» muted | the product's open rec (type + qty / %) |
| ⋯ | 48 / 48 | — | Icon Button Ghost sm `more` (aria-label) | row menu (not designed): See the math · Open product (`/stock/products/<id>`) · Open recommendation |

Designed rows (AR / EN product, code · stock, daily, cover, status, rec): swabs NS-ALC-200 · 610 · 6/5.4 · 102 · Surplus · List 380 | gloves M **NG-M-100 · 1,840** (use canonical NS-GLV-M100 and derived 2,400 — decisions 2/5) · 42/39 · 44 · Surplus · List 280 | syringes NS-SYR-05 · 38 · 4/3.8 · 9 · Short · Reorder 160 | masks NS-MSK-3P50 · 64 · 5/4.6 · 13 · Short · Reorder 150 | gauze NS-GZE-1010 · 420 · 6/6.2 · 70 · Near expiry · Drop 20% | tape NS-TAP-25 · 230 · 8/7.5 · 29 · Balanced · — | thermometer NS-THM-02 · 120 جهاز / units · 1/1.3 · 120 · Surplus · List 40 | cannula NS-CAN-22G · 86 · 3/2.8 · 29 · Near expiry · Sell first | saline NS-SAL-500 · 140 عبوة / bags · «5 عبوات» / "5 bags" / 4.4 · 28 · Balanced · — | BP monitor NS-BPM-01 · 45 جهاز / units · 1/0.8 · 45 · Balanced · —. EN product names = Stock EN names ("Alcohol swabs (200 pcs)", "Nitrile gloves size M (100 pcs)", "Syringes 5 ml (100 pcs)", "Surgical masks 3-ply (50)", "Sterile gauze 10×10 cm (100)", "Medical tape 2.5 cm (12 rolls)", "Digital thermometer", "IV cannula 22G (50)", "Saline 0.9% 500 ml", "Digital upper-arm BP monitor").

- Row click → Math sheet (Figma: all rows → 48:893 / 768 50:5813).
- Sort: default by status priority (Surplus/Short/Near expiry first) — Figma order is surplus, surplus, short, short, near expiry, balanced, surplus, near expiry, balanced, balanced, i.e. not strictly sorted; proposal: by absolute impact desc. No sortable headers designed.
- **Table footer** `flex justify-between`: reading order AR: «عرض 1 إلى 10 من 48 منتج» / "Showing 1 to 10 of 48 products" (Body sm muted) at start · Pagination Default at end (`ui/pagination.jsx` / `nabdi/pager.jsx`): AR «السابق» 1 2 … 5 «التالي» / EN "Previous" 1 2 … 5 "Next". Page size 10.
- **768:** Mobile Filter Bar (Search «دوّر باسم المنتج أو الرمز» + Filters icon button); Alert full width; table keeps Product (266) · Cover · Recommendation · ⋯ (hides Daily sales and Status); Pagination Compact «صفحة 1 من 5» / "Page 1 of 5".
- Loading / empty / error: not designed for this tab → table skeleton rows; empty «ما فيه منتجات تطابق بحثك» (proposed, 4.M).

### 4.8 History (tab 3)

**Frames:** AR 49:4310 / 49:6921 · EN 51:14433 / 51:15609.

**Layout 1440:** page top → **Filter Bar** Desktop (all 5 slots): reading order Search 428 «دوّر بالتوصية أو المنتج» / "Search recommendation or product" · Branch Select 180 «كل الفروع» · Date Field (Hijri, 200) showing «آخر 30 يوم» / "Last 30 days" · Outcome Select 160 «كل النتائج» / "All outcomes" · «مسح الفلاتر»; results «64 توصية» / "64 recommendations" → **Card / History** (`p-6 gap-4`) with table + footer.

**Table** (8 rows per page in Figma; 64 total → 8 pages):

| Col | Width 1440 / 768 | Header AR / EN | Cell | Source / format |
|---|---|---|---|---|
| Recommendation | 400 / 306 | التوصية / Recommendation | 2 lines: rec title Label sm + caption «{branch} · {batchId}» or «{branch} · {product short}» | rec.title, branch, batchId |
| Who and what | 200 / hidden | مين ووش سوّى / Who and what | 2 lines: user name + action («قبلتها/قبلها», «عدّلتها لـ 40 / عدّلها لـ 250», «تجاهلتها», «انتهت المدة»); EN "Accepted", "Changed to 250", "Dismissed", "Timed out"; actor «المساعد» / "Assistant" for expired | rec.decidedBy → users.name; outcome.editedQty |
| Date | 170 / hidden | التاريخ / Date | 2 lines: Hijri date «29 جمادى الآخرة 1448» + time «11:20 ص» / "29 Jumada II 1448" + "11:20 AM" | rec.decidedAt → formatHijri + time (Figma shows **time** under the Hijri date, not the Gregorian date; see 4.C) |
| Outcome | 130 / 130 | النتيجة / Outcome | Badge Soft: مقبولة/Accepted Success · معدّلة/Edited Info · متجاهلة/Dismissed Secondary · انتهت/Expired **Outline** | rec.status |
| Impact | 120 / 120 | الأثر / Impact | money tinted (+1,100 ر.س success / ‎−760‎ ر.س destructive), RFQ id (`<bdi>`, foreground, link to `/rfq/<id>`), or «—» muted | rec.outcome.profitHalalas / outcome rfqId / lossHalalas |
| ⋯ | 48 | — | Ghost sm `more` | row menu (not designed): Open recommendation math / Open listing or RFQ |

Designed rows (AR title · caption · who · date · outcome · impact):
1. اعرض 200 علبة قفازات نيتريل M · فرع العليا · B-2612-0077 · ريم العتيبي / قبلتها · 29 جمادى الآخرة 1448 11:20 ص · مقبولة · +1,100 ر.س — EN "List 200 boxes of nitrile gloves M · Al Olaya · B-2612-0077 · Reem Al Otaibi / Accepted · 29 Jumada II 1448 11:20 AM · Accepted · +SAR 1,100"
2. اطلب 300 علبة شاش معقم · فرع النخيل · فهد الدوسري / عدّلها لـ 250 · 28 جمادى الآخرة 1448 9:05 ص · معدّلة · RFQ-1448-052 — EN "Reorder 300 boxes of sterile gauze · Al Nakheel · Fahad Al Dosari / Changed to 250 · … 9:05 AM · Edited · RFQ-1448-052"
3. خفّض سعر كحول طبي ‎70%‎ بـ ‎10%‎ · فرع العليا · B-2606-0044 · ريم العتيبي / تجاهلتها · 27 جمادى الآخرة 1448 2:40 م · متجاهلة · — — EN "Drop medical alcohol 70% by 10% · Al Olaya · B-2606-0044 · Reem Al Otaibi / Dismissed · … 2:40 PM · Dismissed · —"
4. بِع تشغيلة B-2605-0117 أول · فرع النخيل · شاش معقم · المساعد / انتهت المدة · 25 جمادى الآخرة 1448 6:00 ص · انتهت · ‎−760‎ ر.س — EN "Sell batch B-2605-0117 first · Al Nakheel · Sterile gauze · Assistant / Timed out · … 6:00 AM · Expired · −SAR 760"
5. اعرض 120 جهاز ميزان حرارة · فرع النخيل · B-2611-0533 · ريم العتيبي / قبلتها · 22 جمادى الآخرة 1448 10:15 ص · مقبولة · +780 ر.س — EN "List 120 thermometers …"
6. اطلب 500 علبة قفازات نيتريل M · فرع العليا · فهد الدوسري / قبلها · 20 جمادى الآخرة 1448 8:30 ص · مقبولة · RFQ-1448-047 — EN "Reorder 500 boxes of nitrile gloves M"
7. اعرض 60 عبوة محلول ملحي · فرع العليا · B-2610-0402 · ريم العتيبي / عدّلتها لـ 40 · 18 جمادى الآخرة 1448 1:50 م · معدّلة · +210 ر.س — EN "List 60 bags of saline … Changed to 40"
8. خفّض سعر اللاصق الطبي بـ ‎10%‎ · فرع النخيل · B-2610-0377 · ريم العتيبي / تجاهلتها · 15 جمادى الآخرة 1448 12:05 م · متجاهلة · — — EN "Drop medical tape price by 10%"

Note: seed ids for these rows were re-pointed (decision 14: RFQ-052 → 051, 047 → 046 for "My RFQs" rows; the History impact ids must point at whatever RFQ the seed's rec outcome holds).

- Filters: Outcome Select options «كل النتائج» · مقبولة · معدّلة · متجاهلة · انتهت; period: Figma uses the Date Field with «آخر 30 يوم» (see 4.D — make it a Select of periods: آخر 7 أيام / آخر 30 يوم / آخر 90 يوم / custom range via Date Picker). Branch, search as above. Sort by decidedAt desc. Page size 8 (Figma) — proposal: 10 to match other tables; footer «عرض 1 إلى 8 من 64 توصية» / "Showing 1 to 8 of 64 recommendations"; Pagination Default «السابق 1 2 … 8 التالي».
- Row click: not wired in Figma. Proposal: open the math sheet in read-only mode (no footer) for the decided rec.
- **768:** Mobile Filter Bar (Search «دوّر بالتوصية أو المنتج»); table keeps Recommendation (306) · Outcome · Impact · ⋯ (hides Who and Date); Pagination Compact «صفحة 1 من 8» / "Page 1 of 8".

---

### 4.D DS gaps (Assistant)

Compose from DS parts (no design chat needed):
1. **Recommendation card** — no DS set. Compose: Card styling (`p-5 gap-4`) + icon tile (same pattern as the Stat Card tile but 40 px `rounded-lg` and tone-coloured `bg-{info|primary|destructive|warning}-soft`) + Badge + metric boxes + Button / Button Link. Build `src/components/supply/recommendation-card.jsx` from these parts only. Equal-height rows need `h-full` + `mt-auto` on the actions row.
2. **Metric box** (`bg-muted rounded-lg py-2.5 px-3`, Caption label + Label value or Badge) — same tokens as the Summary box but stacked; extend `supply/summary-box.jsx` with a `metric` layout or add `supply/metric-box.jsx`.
3. **Math sheet line groups** — label/value lines inside and outside the muted box: reuse `supply/summary-box.jsx` (muted) and the same line component without background.
4. **Type filter** = Tabs **Pill** used as a filter, count inside the label («الكل · 18») instead of the Tab Trigger count chip. Use `ui/tabs.jsx` Pill style; keep the label format.
5. **Load more** («اعرض 10 توصيات ثانية» + «عرض 8 من 18 توصية») — no DS pattern; compose Button Outline + Body sm muted text in a justify-between row (same anatomy as the table footer).
6. **Error row** = Alert Destructive + Outline retry button side by side (same as other modules).

True gaps / decisions for the design chat:
1. **Sheet 480 wide** — DS Sheet has one width (400). The Math sheet is 480. Add a `size="lg"` (480) to the Sheet or accept 400.
2. **Write-off recommendations** exist in data (type `write-off`, 3 open: rec-073…075, counted in «قرب الانتهاء · 8») but no card, icon, badge, primary action or math is designed. Proposal: Badge Destructive «أتلفها» / "Write off", tile destructive-soft `trash`, metrics Quantity · Loss at cost · Expired · Confidence, primary «سجّل الإتلاف» → Stock Write-off dialog (Stock 40:4389).
3. **Edit dialog** is designed only for `list` (quantity + price). Reorder (quantity only → RFQ), sell-first (quantity + price) and drop-price (discount % + new price) need their own field sets.
4. **Toasts** designed only for accepting a `list` card. Missing: reorder (goes to RFQ — maybe no toast), sell-first, drop-price, edit-and-list, dismiss, refresh done.
5. **Dismiss reasons** — only one option is shown («عندي خطة ثانية لهالمخزون»); the option list is not designed.
6. **Row ⋯ menus** (Analysis, History) — content not designed.
7. **History period filter** uses the Date Field slot with a preset text «آخر 30 يوم». A Date Field holds a date, not a period: rule "DS controls only" → use Select (period) or a date-range Date Picker; needs a decision.
8. **768 Page Header** drops «إعدادات المساعد». No 768 path to assistant settings except the sidebar/rail Settings item. Either add it to the end-of-page action row (`supply/action-row.jsx`) or a ⋯ menu.
9. **Loading/Empty/Error** designed only for the Recommendations tab; Analysis/History need table skeleton + empty copy (proposed in 4.M).
10. **Skeleton has no Dir variant** (WAVE0 §6.4) — in code the skeleton must mirror.
11. **Gendered Arabic verbs** in History («قبلتها» Reem vs «قبلها» Fahad; «عدّلتها/عدّلها»; «تجاهلتها»). `users` has no gender field → add `users.gender` or use a neutral form («قبول»، «تعديل لـ 40»، «تجاهل»).
12. **Why sentences vs data:** the seed stores `why[]` as structured keys; Figma shows one hand-written sentence per card. Code must build sentences from templates (4.M `assistant.why.*`); the result will not always match the Figma wording word for word.
13. Link variant button («شوف الحسبة») — confirm it's allowed next to the "no ghost text buttons" rule (it is the DS Link variant, used 156× across Supply).

### 4.C Copy-rule problems (Assistant)

- No formal «تم …» anywhere; toast uses «انعرضت …» ✓. Arabic tone is Saudi throughout ✓ («وش»، «الحين»، «هالمخزون»، «لين»، «يستاهل»).
- No ghost text buttons; Ghost only on icon buttons (close, ⋯) ✓. No gold/Offer anywhere ✓.
- **Badge tone mismatch with the Dashboard:** «خفّض السعر» is Destructive Soft here but **Sale** Soft on the Dashboard recommendations table (7:72). Sale Soft renders as destructive-soft too, but pick one variant (Sale is for discounts → arguably right here as well).
- **EN money format inside why sentences** breaks the "SAR n" rule: "0.60 SAR under cost", "a 3,420 SAR loss", "(18.50 SAR)", "(15.00 SAR)". Cards elsewhere use "SAR 18.40". Builders should render via formatMoney → "SAR 0.60", "SAR 3,420", "SAR 18.50".
- **AR why sentence for card 4:** «الخصم أقل من التكلفة بـ 0.60 ر.س للعلبة» — it is the *new price* that is under cost, not the discount (EN says "The new price is 0.60 SAR under cost"). Suggest «السعر الجديد أقل من التكلفة بـ 0.60 ر.س للعلبة».
- **Card 5 (thermometers) AR** «بس السوق طلب 40 بس» — «بس» twice in one sentence; fine in Saudi speech but reads clumsy. EN OK.
- **Math sheet AR** «أقل سعر (التكلفة + هامش 15%)» — "15%" is not LRM-wrapped here (other % in Arabic are wrapped ‎…‎). Use formatPercent.
- **EN "Lasts now"** label is awkward (AR «يكفيك الحين») → suggest "Lasts for".
- **Stat Card 2/3:** value without currency and currency moved into the caption («9,840» + «ر.س من التوصيات المفتوحة»). Different from every other Stat Card (value «342,180 ر.س»). Flag for consistency; build as designed.
- **Accepted state:** «6 جديدة اليوم / +6» unchanged after accepting a card created today; derive it from data (it will become 5).
- **History date cell** shows the time under the Hijri date, not the Gregorian date (the project rule is Hijri with Gregorian below). Decide: keep time (activity log) or show Gregorian; I'd keep Hijri + time and put the Gregorian date in a Tooltip.
- **Analysis code «NG-M-100» and 1,840 boxes** for gloves M contradict DATA_MODEL decisions 2 and 5 (canonical NS-GLV-M100, 2,400). Render from data.
- **Seed vs Figma numbers** (render data, not Figma): card 3 qty 36 → engine 28; card 8 qty 90 → 66 (decision 43); card 5 surplus «83» in the why → 71 (decision 29); rec-066 160 is an explicit override (decision 38). Open count = 18 holds (decision 43) but includes 3 write-off and 7 filler cards (rec-076…082) beyond Figma's 8.
- **«كمامات جراحية» card:** AR meta shows «المخزون 64 علبة» while decision 19 makes masks 124 — render data.
- **Primary «اطلب تسعير»** on reorder cards links to the Accepted (listing) toast in Figma; the correct target is New RFQ (cross-page).
- **History "Changed to 250"** is EN for «عدّلها لـ 250»; fine.
- RTL button order: card actions, sheet footer and dialog footers follow primary-rightmost (AR) / primary-last (EN) ✓.

### 4.M Messages (`assistant.*`)

ICU placeholders: `{count}`, `{qty}`, `{days}`, `{amount}` (pre-formatted money string), `{price}`, `{pct}` (pre-formatted percent), `{product}`, `{branch}`, `{batch}`, `{name}`, `{time}`. Arabic plurals follow CLDR (few = 3–10, many = 11–99). Keys ending `_proposed` are not in Figma.

```json
{
  "assistant": {
    "title": "المساعد الذكي",
    "subtitle": "يقرأ مبيعاتك ومخزونك وحركة السوق، ويقترح وش تعرض ووش تطلب ووش تبيع أول. كل رقم معه حسبته.",
    "actions": { "refresh": "حدّث التوصيات", "settings": "إعدادات المساعد" },
    "tabs": { "recommendations": "التوصيات", "analysis": "تحليل المنتجات", "history": "السجل" },
    "stats": {
      "open": "توصيات مفتوحة",
      "openNewToday": "{count} جديدة اليوم",
      "expectedProfit": "الربح المتوقع لو طبّقتها",
      "expectedProfitCaption": "ر.س من التوصيات المفتوحة",
      "avoidableLoss": "خسارة تقدر تتجنّبها",
      "avoidableLossCaption": "ر.س قيمة قرب الانتهاء",
      "avoidableLossBadge": "{count} تشغيلة",
      "acceptance": "نسبة القبول",
      "acceptanceCaption": "آخر 30 يوم"
    },
    "filters": {
      "search": "دوّر بالمنتج أو التشغيلة",
      "allBranches": "كل الفروع",
      "allConfidence": "كل درجات الثقة",
      "clear": "مسح الفلاتر",
      "results": "{count} توصية",
      "filtersButton_proposed": "الفلاتر"
    },
    "types": {
      "all": "الكل · {count}",
      "list": "اعرض بالسوق · {count}",
      "reorder": "أعد الطلب · {count}",
      "nearExpiry": "قرب الانتهاء · {count}"
    },
    "badge": {
      "list": "اعرض بالسوق",
      "reorder": "أعد الطلب",
      "sellFirst": "بِع أول",
      "dropPrice": "خفّض السعر",
      "writeOff_proposed": "أتلفها"
    },
    "confidence": { "label": "الثقة", "high": "عالية", "medium": "متوسطة", "low": "منخفضة" },
    "metric": {
      "quantity": "الكمية",
      "price": "السعر",
      "newPrice": "السعر الجديد",
      "expectedProfit": "الربح المتوقع",
      "expectedCost": "التكلفة المتوقعة",
      "lastsNow": "يكفيك الحين",
      "expires": "تنتهي",
      "expiresIn": "بعد {days} يوم",
      "ifSold": "لو انباعت",
      "ifNotSold": "لو ما انباعت",
      "lossAtCost_proposed": "الخسارة بالتكلفة"
    },
    "units": {
      "box": "{count, plural, one {علبة} two {علبتين} few {# علب} other {# علبة}}",
      "unit": "{count, plural, one {جهاز} two {جهازين} few {# أجهزة} other {# جهاز}}",
      "bag": "{count, plural, one {عبوة} two {عبوتين} few {# عبوات} other {# عبوة}}",
      "days": "{count, plural, one {يوم} two {يومين} few {# أيام} other {# يوم}}"
    },
    "meta": {
      "branch": "فرع {branch}",
      "inStock": "المخزون {qty}"
    },
    "card": {
      "seeMath": "شوف الحسبة",
      "edit": "عدّل",
      "dismiss": "تجاهل",
      "primary": {
        "list": "اعرضها بالسوق",
        "reorder": "اطلب تسعير",
        "sellFirst": "اعرضها أول",
        "dropPrice": "طبّق الخصم",
        "writeOff_proposed": "سجّل الإتلاف"
      }
    },
    "why": {
      "list": "عندك {stock} تكفي {cover} وهدفك {target}. السوق باع {sold} الشهر اللي فات، والمتاح عند غيرك {available} بس.",
      "listCapped": "عندك فائض {surplus}، بس السوق طلب {demand} بس الشهر اللي فات، فوقفنا عند {qty}.",
      "reorder": "تبيع {daily} باليوم، والمخزون يخلص قبل ما يوصل الطلب (مهلة المورد {lead}). الكمية تكفي {target} واحتياطي {safety}.",
      "reorderShort": "تبيع {daily} باليوم ومهلة المورد {lead}. اطلب الحين عشان ما ينقطع.",
      "sellFirstNewer": "فيه تشغيلة أحدث من نفس المنتج ({batch}) تنتهي بعد {days}. اعرض هذي أول عشان ما تنتهي عندك.",
      "sellFirstSlow": "مبيعاتك من هالمنتج قليلة ({daily} باليوم)، فالثقة منخفضة. لو عرضتها بالسوق تتصرّف قبل الانتهاء.",
      "dropUnderCost": "تنتهي بعد {days} وتبيع {daily} باليوم، فبيبقى عندك {leftover}. السعر الجديد أقل من التكلفة بـ {under} للعلبة، بس يوفّر عليك خسارة {loss}.",
      "dropAboveCost": "السعر الجديد أقل من وسط السوق ({median}) ويبقى فوق التكلفة ({cost})."
    },
    "list": {
      "showing": "عرض {shown} من {total} توصية",
      "more": "اعرض {count} توصيات ثانية"
    },
    "math": {
      "title": "ليش {qty}؟",
      "description": "حسبة توصية عرض {product} من {branch}.",
      "yourSales": "مبيعاتك",
      "daily30": "متوسط البيع اليومي · 30 يوم",
      "daily90": "متوسط البيع اليومي · 90 يوم",
      "trend": "الاتجاه",
      "market": "السوق",
      "marketSold": "انباع آخر 30 يوم",
      "marketAvailable": "المتاح عند المزوّدين",
      "marketMedian": "وسط سعر السوق",
      "qtyMath": "حسبة الكمية",
      "yourStock": "مخزونك",
      "minusTarget": "− هدف التغطية {days} يوم × {daily}",
      "minusSafety": "− الاحتياطي {days}",
      "surplus": "= الفائض",
      "suggestedQty": "المقترح (مقرّب لكرتون {carton} علبة)",
      "priceMath": "حسبة السعر",
      "batchCost": "تكلفة التشغيلة",
      "floor": "أقل سعر (التكلفة + هامش {pct})",
      "ceiling": "أعلى سعر (وسط السوق)",
      "suggestedPrice": "السعر المقترح",
      "result": "النتيجة",
      "expectedProfit": "الربح المتوقع",
      "confidence": "الثقة",
      "confidenceNoteHigh": "الثقة عالية لأن مبيعاتك ثابتة 90 يوم، وطلب السوق أعلى من المعروض.",
      "edit": "عدّل",
      "list": "اعرضها بالسوق",
      "close": "سكّر"
    },
    "edit": {
      "title": "عدّل التوصية",
      "description": "غيّر الكمية أو السعر قبل ما تعرضها بالسوق.",
      "quantity": "الكمية",
      "quantityHelp": "المقترح {suggested} · الأعلى {max} (الفائض)",
      "price": "السعر للعلبة",
      "priceHelp": "بين {floor} (التكلفة + أقل هامش) و {ceiling} (وسط السوق)",
      "expectedProfit": "الربح المتوقع",
      "leftInStock": "يبقى عندك",
      "cancel": "إلغاء",
      "submit": "اعرضها بالسوق",
      "errorQtyMax_proposed": "الكمية أكثر من الفائض ({max})",
      "errorPriceFloor_proposed": "السعر أقل من أقل سعر ({floor})"
    },
    "dismiss": {
      "title": "تتجاهل هالتوصية؟",
      "description": "ما بتطلع لك مرة ثانية لين تتغيّر الأرقام.",
      "reason": "السبب",
      "reasonHelp": "يساعد المساعد يتعلّم وش يناسبك",
      "reasons": {
        "otherPlan": "عندي خطة ثانية لهالمخزون",
        "priceWrong_proposed": "السعر ما يناسبني",
        "qtyWrong_proposed": "الكمية مو مناسبة",
        "notSelling_proposed": "ما أبي أبيع هالمنتج",
        "other_proposed": "سبب ثاني"
      },
      "cancel": "إلغاء",
      "submit": "تجاهل"
    },
    "toast": {
      "listedTitle": "انعرضت {qty} {product} بالسوق",
      "listedBody": "تابعها من منتجاتي المعروضة.",
      "viewListing": "شوف العرض",
      "dismissed_proposed": "شلنا التوصية",
      "discountApplied_proposed": "انطبّق الخصم على تشغيلة {batch}",
      "refreshed_proposed": "حدّثنا التوصيات"
    },
    "analysis": {
      "alertTitle": "كيف يحسب المساعد؟",
      "alertBody": "التغطية = المخزون ÷ البيع اليومي. الفائض = المخزون − (هدف التغطية × البيع اليومي) − الاحتياطي. الهدف {target} يوم والاحتياطي {safety} أيام من إعدادات المساعد.",
      "search": "دوّر باسم المنتج أو الرمز",
      "allStatuses": "كل الحالات",
      "results": "{count} منتج",
      "col": { "product": "المنتج", "daily": "البيع اليومي", "cover": "التغطية", "status": "الحالة", "recommendation": "التوصية" },
      "daily90": "90 يوم: {value}",
      "target": "الهدف {days} يوم",
      "status": { "surplus": "فائض", "short": "ناقص", "nearExpiry": "قرب الانتهاء", "balanced": "متوازن" },
      "rec": { "list": "اعرض {qty}", "reorder": "اطلب {qty}", "drop": "خفّض {pct}", "sellFirst": "بِع أول", "none": "—" },
      "showing": "عرض {from} إلى {to} من {total} منتج",
      "empty_proposed": "ما فيه منتجات تطابق بحثك"
    },
    "history": {
      "search": "دوّر بالتوصية أو المنتج",
      "allOutcomes": "كل النتائج",
      "period30": "آخر 30 يوم",
      "results": "{count} توصية",
      "col": { "recommendation": "التوصية", "who": "مين ووش سوّى", "date": "التاريخ", "outcome": "النتيجة", "impact": "الأثر" },
      "actor": { "assistant": "المساعد" },
      "did": {
        "accepted": "{gender, select, female {قبلتها} other {قبلها}}",
        "edited": "{gender, select, female {عدّلتها لـ {qty}} other {عدّلها لـ {qty}}}",
        "dismissed": "{gender, select, female {تجاهلتها} other {تجاهلها}}",
        "expired": "انتهت المدة"
      },
      "outcome": { "accepted": "مقبولة", "edited": "معدّلة", "dismissed": "متجاهلة", "expired": "انتهت" },
      "showing": "عرض {from} إلى {to} من {total} توصية",
      "empty_proposed": "ما فيه قرارات بهالفترة"
    },
    "empty": {
      "title": "ما فيه توصيات الحين",
      "description": "مخزونك متوازن مع مبيعاتك والسوق. بنبلغك أول ما يطلع شي يستاهل.",
      "action": "شوف تحليل المنتجات"
    },
    "error": {
      "title": "ما قدرنا نحدّث التوصيات",
      "description": "آخر تحديث {time}، فالتوصيات ممكن تكون قديمة. جرّب مرة ثانية.",
      "retry": "جرّب مرة ثانية"
    }
  }
}
```

```json
{
  "assistant": {
    "title": "Smart assistant",
    "subtitle": "Reads your sales, stock and the market, then suggests what to list, reorder and sell first. Every number shows its math.",
    "actions": { "refresh": "Refresh", "settings": "Assistant settings" },
    "tabs": { "recommendations": "Recommendations", "analysis": "Product analysis", "history": "History" },
    "stats": {
      "open": "Open recommendations",
      "openNewToday": "{count} new today",
      "expectedProfit": "Expected profit if applied",
      "expectedProfitCaption": "SAR from open items",
      "avoidableLoss": "Loss you can avoid",
      "avoidableLossCaption": "SAR near-expiry value",
      "avoidableLossBadge": "{count, plural, one {# batch} other {# batches}}",
      "acceptance": "Acceptance rate",
      "acceptanceCaption": "Last 30 days"
    },
    "filters": {
      "search": "Search product or batch",
      "allBranches": "All branches",
      "allConfidence": "All confidence levels",
      "clear": "Clear filters",
      "results": "{count, plural, one {# recommendation} other {# recommendations}}",
      "filtersButton_proposed": "Filters"
    },
    "types": {
      "all": "All · {count}",
      "list": "List · {count}",
      "reorder": "Reorder · {count}",
      "nearExpiry": "Near expiry · {count}"
    },
    "badge": {
      "list": "List",
      "reorder": "Reorder",
      "sellFirst": "Sell first",
      "dropPrice": "Drop price",
      "writeOff_proposed": "Write off"
    },
    "confidence": { "label": "Confidence", "high": "High", "medium": "Medium", "low": "Low" },
    "metric": {
      "quantity": "Quantity",
      "price": "Price",
      "newPrice": "New price",
      "expectedProfit": "Expected profit",
      "expectedCost": "Expected cost",
      "lastsNow": "Lasts now",
      "expires": "Expires",
      "expiresIn": "in {days, plural, one {# day} other {# days}}",
      "ifSold": "If sold",
      "ifNotSold": "If not sold",
      "lossAtCost_proposed": "Loss at cost"
    },
    "units": {
      "box": "{count, plural, one {# box} other {# boxes}}",
      "unit": "{count, plural, one {# unit} other {# units}}",
      "bag": "{count, plural, one {# bag} other {# bags}}",
      "days": "{count, plural, one {# day} other {# days}}"
    },
    "meta": {
      "branch": "{branch}",
      "inStock": "{qty} in stock"
    },
    "card": {
      "seeMath": "See the math",
      "edit": "Edit",
      "dismiss": "Dismiss",
      "primary": {
        "list": "List on market",
        "reorder": "Request quotes",
        "sellFirst": "List it first",
        "dropPrice": "Apply discount",
        "writeOff_proposed": "Record write-off"
      }
    },
    "why": {
      "list": "You have {stock}, {cover} of cover against a {target} target. The market sold {sold} last month and only {available} are available elsewhere.",
      "listCapped": "You have a surplus of {surplus}, but the market only asked for {demand} last month, so we capped it at {qty}.",
      "reorder": "You sell {daily} a day and stock runs out before an order arrives ({lead} lead time). The quantity covers {target} plus {safety} of safety stock.",
      "reorderShort": "You sell {daily} a day and lead time is {lead}. Order now so you don’t run out.",
      "sellFirstNewer": "A newer batch of the same product ({batch}) expires in {days}. List this one first so it doesn’t expire on your shelf.",
      "sellFirstSlow": "Your sales of this product are low ({daily} a day), so confidence is low. Listing it lets it sell before expiry.",
      "dropUnderCost": "Expires in {days} at {daily} a day, so {leftover} would be left. The new price is {under} under cost per box, but it saves a {loss} loss.",
      "dropAboveCost": "The new price is below the market median ({median}) and stays above cost ({cost})."
    },
    "list": {
      "showing": "Showing {shown} of {total} recommendations",
      "more": "Show {count} more"
    },
    "math": {
      "title": "Why {qty}?",
      "description": "The math behind listing {product} from {branch}.",
      "yourSales": "Your sales",
      "daily30": "Daily average · 30 days",
      "daily90": "Daily average · 90 days",
      "trend": "Trend",
      "market": "Market",
      "marketSold": "Sold in the last 30 days",
      "marketAvailable": "Available across providers",
      "marketMedian": "Market median price",
      "qtyMath": "Quantity math",
      "yourStock": "Your stock",
      "minusTarget": "− {days}-day cover target × {daily}",
      "minusSafety": "− {days} days safety stock",
      "surplus": "= Surplus",
      "suggestedQty": "Suggested (rounded to {carton}-box cartons)",
      "priceMath": "Price math",
      "batchCost": "Batch cost",
      "floor": "Floor (cost + {pct} margin)",
      "ceiling": "Ceiling (market median)",
      "suggestedPrice": "Suggested price",
      "result": "Outcome",
      "expectedProfit": "Expected profit",
      "confidence": "Confidence",
      "confidenceNoteHigh": "Confidence is high: your sales have been steady for 90 days and market demand is above supply.",
      "edit": "Edit",
      "list": "List on market",
      "close": "Close"
    },
    "edit": {
      "title": "Edit recommendation",
      "description": "Change the quantity or price before you list it.",
      "quantity": "Quantity",
      "quantityHelp": "Suggested {suggested} · max {max} (surplus)",
      "price": "Price per box",
      "priceHelp": "Between {floor} (cost + min margin) and {ceiling} (market median)",
      "expectedProfit": "Expected profit",
      "leftInStock": "Left in stock",
      "cancel": "Cancel",
      "submit": "List on market",
      "errorQtyMax_proposed": "Quantity is above the surplus ({max})",
      "errorPriceFloor_proposed": "Price is below the floor ({floor})"
    },
    "dismiss": {
      "title": "Dismiss this recommendation?",
      "description": "It won’t come back until the numbers change.",
      "reason": "Reason",
      "reasonHelp": "Helps the assistant learn what suits you",
      "reasons": {
        "otherPlan": "I have another plan for this stock",
        "priceWrong_proposed": "The price doesn’t suit me",
        "qtyWrong_proposed": "The quantity isn’t right",
        "notSelling_proposed": "I don’t want to sell this product",
        "other_proposed": "Another reason"
      },
      "cancel": "Cancel",
      "submit": "Dismiss"
    },
    "toast": {
      "listedTitle": "{qty} of {product} are now listed",
      "listedBody": "Track it in My listings.",
      "viewListing": "View listing",
      "dismissed_proposed": "Recommendation dismissed",
      "discountApplied_proposed": "Discount applied to batch {batch}",
      "refreshed_proposed": "Recommendations refreshed"
    },
    "analysis": {
      "alertTitle": "How does the assistant calculate?",
      "alertBody": "Cover = stock ÷ daily sales. Surplus = stock − (cover target × daily sales) − safety stock. Target {target} days and safety {safety} days come from assistant settings.",
      "search": "Search product or SKU",
      "allStatuses": "All statuses",
      "results": "{count, plural, one {# product} other {# products}}",
      "col": { "product": "Product", "daily": "Daily sales", "cover": "Cover", "status": "Status", "recommendation": "Recommendation" },
      "daily90": "90 days: {value}",
      "target": "Target {days} days",
      "status": { "surplus": "Surplus", "short": "Short", "nearExpiry": "Near expiry", "balanced": "Balanced" },
      "rec": { "list": "List {qty}", "reorder": "Reorder {qty}", "drop": "Drop {pct}", "sellFirst": "Sell first", "none": "—" },
      "showing": "Showing {from} to {to} of {total} products",
      "empty_proposed": "No products match your search"
    },
    "history": {
      "search": "Search recommendation or product",
      "allOutcomes": "All outcomes",
      "period30": "Last 30 days",
      "results": "{count, plural, one {# recommendation} other {# recommendations}}",
      "col": { "recommendation": "Recommendation", "who": "Who and what", "date": "Date", "outcome": "Outcome", "impact": "Impact" },
      "actor": { "assistant": "Assistant" },
      "did": {
        "accepted": "Accepted",
        "edited": "Changed to {qty}",
        "dismissed": "Dismissed",
        "expired": "Timed out"
      },
      "outcome": { "accepted": "Accepted", "edited": "Edited", "dismissed": "Dismissed", "expired": "Expired" },
      "showing": "Showing {from} to {to} of {total} recommendations",
      "empty_proposed": "No decisions in this period"
    },
    "empty": {
      "title": "No recommendations right now",
      "description": "Your stock is in balance with your sales and the market. We’ll tell you as soon as something is worth acting on.",
      "action": "See product analysis"
    },
    "error": {
      "title": "We couldn’t refresh recommendations",
      "description": "Last updated {time}, so recommendations may be out of date. Try again.",
      "retry": "Try again"
    }
  }
}
```

Notes on the message JSON:
- `toast.listedTitle` with Figma data renders AR «انعرضت 380 علبة مسحات كحولية بالسوق» when `{qty}` = units.box(380) and `{product}` = the short product noun («مسحات كحولية»); EN "380 boxes of alcohol swabs are now listed" needs `{qty} of {product}` → "380 boxes of alcohol swabs" (pass lower-case short name; products need a `shortName {ar,en}` or reuse the rec title noun).
- `math.title` AR «ليش 380 علبة؟» → `{qty}` = units.box(380).
- Pagination labels («السابق» / «التالي» / «صفحة {page} من {pages}») are shared — put them in a `common.pagination` namespace, not here.

---

## 5. Cross-module summary

### 5.1 Top DS gaps (all three modules)

**True gaps: take these to the design chat before or while building.**

| # | Gap | Where | Builder fallback until it is decided |
|---|---|---|---|
| 1 | **List/Item row pattern** (icon tile + 2-line text + trailing button / Progress / value, separators). It exists only in the Figma builder lib; there is no DS set | Dashboard decisions, stock alerts, shipping, incoming RFQs; Stock product "assistant insight list" | One local `supply/list-row.jsx` composed of DS parts only |
| 2 | **Recommendation card + metric box**: no DS set | Assistant (8 cards), Dashboard links to it | Local `supply/recommendation-card.jsx`; extend `supply/summary-box.jsx` with a metric layout |
| 3 | **Write-off recommendation** type exists in data (3 open) but has no design | Assistant | Proposal in §4.D (Destructive badge, `trash`, → Stock Write-off dialog) |
| 4 | **Edit dialog / toast / math sheet** designed only for the `list` type | Assistant | Per-type field sets proposed in §4.D |
| 5 | **Sheet 480** (the Math sheet); the DS Sheet has 400 only | Assistant | Add `size="lg"` to `ui/sheet.jsx`, or use 400 |
| 6 | **Period preset inside the Date Field slot** («آخر 30 يوم») | Stock Movements, Assistant History | Use a Select of periods (DS control) |
| 7 | **768 Mobile Page Header drops secondary actions** (Upload shortage list, Upload Excel, Edit product, Assistant settings) | all three | `supply/action-row.jsx` at the page end, or a ⋯ menu |
| 8 | **Flows not designed:** row ⋯ menus, bulk-selection bar, Excel upload, Export, Edit product, apply-discounts confirm, mobile filters sheet, toasts after save / write-off / dismiss, filtered-empty states, Analysis/History states, dismiss reasons, waybill print, repeat order, shortage upload | all three | DS Dropdown Menu / Dialog / Sheet / Toast / Empty with the `_proposed` copy in the message blocks |
| 9 | **Alert with an action**, and **Stat Card as a link** (hover/focus) | Dashboard | Link the Alert title / keep KPIs static |
| 10 | **Gendered Arabic verbs** in History; `users` has no gender | Assistant | Neutral nouns («قبول»، «تعديل»، «تجاهل») until decided |
| 11 | **Branch scope / switcher** on the Dashboard and Assistant (data has 3 branches) | Dashboard, Assistant | All of the user's branches |

**Known (already in WAVE0 §6), confirmed in these frames:**
- detached Sheet/Dialog and the `foreground/40` scrim (use `bg-overlay`);
- fixed Table Row columns: use the DataTable column API with `hideBelow`;
- Chart Card sample plot shapes and no tooltip;
- Skeleton with no Dir variant;
- content cards are plain frames, not DS Card (`ui/card.jsx`);
- Pill tabs with counts typed into the label.

**Code helpers missing:**
- `formatMoney(..., { compact: true })` for «1.28 مليون ر.س» / "SAR 1.28M" (Dashboard 768);
- relative-day helpers («أمس، بكرة، بعد يومين، ينتهي بعد 6 ساعات»);
- a time-aware greeting.

### 5.2 Copy-rule problems (all three modules), report only

1. **Formal «تم …»:** Dashboard only. «تم التسليم» (PO and SO badges) and «تم الشحن · 5» (shipping card). DATA_MODEL §3.16 already wants «انشحن». Stock and Assistant are clean.
2. **Renamed real company still in Figma:** «صيدلية الدواء الأول / Al Dawaa Al Awal Pharmacy» (Dashboard SO-077, Stock Movements). Render «صيدلية الياسمين الأولى / Al Yasmeen Al Oula Pharmacy».
3. **Badge tone conflict:** «خفّض السعر» is Sale (Dashboard) vs Destructive (Assistant). Pick Sale.
4. **Formal / MSA forms:** «يُباع» (Stock subtitle → «ينباع»); «غداً» next to «بكرة» on the Dashboard (→ «بكرة»).
5. **EN money format** "0.60 SAR" / "3,420 SAR" in the Assistant why sentences: the rule is "SAR n".
6. **LRM marks leaked into EN** (Dashboard Savings "‎5.6%‎", Stock "‎+4.2%‎", "‎−40‎"); one AR "15%" is unwrapped in the Math sheet. In code, never put bidi marks in messages: use `<bdi>` + the formatters.
7. **EN loses meaning:** "SAR 4,350" for «تكلفة 4,350 ر.س»; "Request quotes" for «اطلب تسعير 1,500 علبة»; "3 things are waiting for you today" for «… قبل نهاية اليوم»; "Lasts now" (→ "Lasts for").
8. **Average vs median:** «متوسط سعر السوق» vs "market median" (Dashboard Savings).
9. **"NabdiTech"** in the Dashboard teaser badge: unknown product name.
10. **Wrong noun in the AR why sentence:** «الخصم أقل من التكلفة» → «السعر الجديد أقل من التكلفة».
11. **Inconsistent value/currency placement** on Stat Cards (Assistant cards 2/3 and Stock product KPIs put «ر.س» in the caption).
12. No ghost text buttons and no gold outside offers in any of the three modules. The Link variant «شوف الحسبة» is the DS Link button: confirm it is allowed.
13. **Figma numbers that the data overrides** (render data): the Dashboard top-3 recommendations, PO/SO/RFQ ids and providers, the 342,180 / 214,630 scale; Stock gloves M (NG-M-100, 1,840 in 4 batches), swabs B-2611-0290 cost/status, the Movements parties; Assistant card quantities (decisions 29, 38, 43), masks 64 → 124.

### 5.3 Messages

Each module section ends with two JSON blocks (`ar`, `en`): `dashboard.*` (§2.M), `stock.*` (§3.M), `assistant.*` (§4.M). All six blocks parse. Merge them into `messages/ar.json` and `messages/en.json` next to the existing `app` and `ds` keys. Keys ending `_proposed` cover undesigned states: keep them, and mark them in the PR for the design chat. Shared words (Try again, Export, All branches, row menu) are repeated per namespace on purpose, so the modules stay self-contained (modular rule). Lift them into a `common.*` namespace only if the builders agree.

### 5.4 What couldn't be read or confirmed

- Prototype links on Dashboard Overview: the tab and crumb links are in the dump. `findAll` misses some links inside instance sublayers on fresh reads (a known gotcha), so the link inventory per frame may be incomplete. DESIGN_LOG counts 29 AR links on the Dashboard; the targets listed here cover all the tab, crumb, language and retry links.
- Assistant 768 Recommendations: the dump was capped after card 4. Cards 5–8 at 768 are assumed to follow the same one-column anatomy.
- EN 768 frames were text-diffed against EN 1440 only. The only Dashboard difference is the compact "SAR 1.28M"; Assistant EN 768 wasn't diffed.
- Some EN strings appear only once per frame and were paired by position (e.g. the Stock syringes "Reorder" badge).
- The variant of the Assistant Empty-state action button wasn't read; assume Default, like every other Empty.
- Not designed, so not readable: tooltips, menus, the Date Picker opened state, and states below 768.
