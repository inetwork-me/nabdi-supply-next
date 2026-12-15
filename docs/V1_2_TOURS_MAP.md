# Nabdi Supply v1.2 · guided tours map (read-only, HEAD dbb2340)

Map for `docs/CODE_CHAT_NABDI_SUPPLY_V1_2_GUIDED_TOURS.md` §5c. Every route is locale-agnostic (`/rfq/new` = `/{ar|en}/rfq/new`). `file:line` is relative to `src/`. "Overlay" = the control lives inside a Sheet / Dialog / Drawer / Select / Dropdown / Date Picker (portal), so the tour must resolve it after the overlay opens and must not ring over the overlay when the target is outside it.

Event names follow §5a: `click` · `input` · `route` · `open` (sheet/dialog/drawer opened) · `manual`.

---

## 0. Cross-cutting findings (read first)

### 0.1 Roles come from `data/seed/roles.json` + `actionSession(module)` (`lib/server/session.js:46`)
| Role | id | `modules` |
|---|---|---|
| Admin | `role-admin` | `*` (poLimit 20,000) |
| Purchasing | `role-purchasing` | dashboard, assistant, marketplace, rfq, compare, purchase-orders, receiving, stock, providers, notifications, help (poLimit 20,000) |
| Stock | `role-stock` | dashboard, assistant, receiving, stock, purchase-orders, notifications, help |
| Sales | `role-sales` | dashboard, assistant, listings, sales-orders, stock, providers, notifications, help |
| Accountant | `role-accountant` | dashboard, invoices, reports, providers, purchase-orders, sales-orders, notifications, help |

Every module action route calls `actionSession('<module>')` (403 `notAllowed` when the role lacks the module). Extra checks: Settings writes `adminSession()` (`lib/server/settings.js`, decision 60), notification preferences `role.modules !== '*'` → 403 (`app/api/actions/notifications/settings/route.js:19`), PO approve = must hold a pending approval (`app/api/actions/purchase-orders/_decide.js:38-41`) and not be the PO creator (`lib/server/procurement.js:106`, `ownOrder`), cart writes = `cart.userId` only (`lib/server/market-core.js:30`, `cartNotYours`), branch writes = `assertBranchAccess` (`lib/server/access.js:148`).

**Pages are NOT role-gated** (only the nav hides them; `app/[locale]/(app)/layout.jsx:36-40` passes `hiddenModules` to the shell). Only Settings renders a no-access state. So the tour engine must filter by role itself, and a direct start (Help article) must show its own no-access line.

### 0.2 Brief vs code: role differences (code wins)
| Flow | Brief | Code says | Why |
|---|---|---|---|
| 2/3 Stock add batch, write-off | Stock, Admin | **Admin, Purchasing, Stock, Sales** | `actionSession('stock')`; all four have `stock` |
| 3 "list" branch | Stock, Admin | list step needs **listings** (Admin, Sales) | Stock role has no `listings` |
| 4/5 Assistant | Sales, Stock, Admin | **Admin, Purchasing, Stock, Sales** | `actionSession('assistant')`; accepting a `list` card publishes a listing with no listings check (`lib/server/assistant.js:146-148`) |
| 7 Answer incoming RFQ | Sales, Admin | **Admin, Purchasing** | `actionSession('rfq')`; Sales has no `rfq`. (Help puts the article in "Selling", art-030.) Product decision needed |
| 9 PO resubmit/cancel | Purchasing, Admin | **Admin, Purchasing, Stock, Accountant** | `poActor()` = `actionSession('purchase-orders')` only |
| 10 Approve | approvers | **per user**: `thresholds.approverUserId` = u-reem (Admin, step 1), `secondApproverUserId` = u-fahad-q (Accountant, step 2 / own order) | `_decide.js:38`; approvers are not editable in the UI |
| 12 Return | Stock, Purchasing, Admin | same | `actionSession('receiving')` |
| 13 Marketplace | Purchasing, Admin | Admin, Purchasing **but** the seeded cart is owned by u-reem → Purchasing users get 403 `cartNotYours` on every cart write | `market-core.js:24,30`; seed `cart.userId = 'u-reem'` |
| 16 Accept/ship SO | Sales, Stock, Admin | **Admin, Sales, Accountant** | `actionSession('sales-orders')`; Stock has no `sales-orders` |
| 22 Providers | Purchasing, Admin | **Admin, Purchasing, Sales, Accountant** | `actionSession('providers')` |
| 25 Notif. preferences | All | read: all; **save: Admin only** | `notifications/settings/route.js:19`; sheet is read-only for others (`components/notifications/ntf-settings-sheet.jsx` `ro = !canEdit`) |

### 0.3 Seed users and how to "sign in" as them in dev
There is **no login**. `getSession()` (`lib/server/session.js:20`) uses `settings.currentUserId` (seed `u-reem`, branch `br-nakheel`). Ways to act as someone else:
1. **Edit `data/db/settings.json` → `currentUserId`** (works for every page and action). The e2e suites already write `data/db/*.json` directly (`tests/e2e/compare.spec.mjs:157`); the unit tests do `store.updateCollection('settings', s => ({...s, currentUserId}))` (`tests/unit/notifications-view.test.js:115`). The branch falls back to the user's first branch when `currentBranchId` isn't theirs (`session.js:25-29`).
2. **PO module only:** `GET /api/actions/purchase-orders/act-as?user=<id>&next=/<loc>/purchase-orders/approval` sets cookie `nabdi-dev-act-as` (`app/api/actions/purchase-orders/act-as/route.js:12-28`), read by `getActor()` (`lib/server/purchase-orders.js:31-37`). Shell still shows the session user.
3. Reset: `POST /api/dev/reset` with header `x-dev-reset: 1` (`app/api/dev/reset/route.js`), then read any collection to re-seed.

`tests/e2e/helpers.mjs` has no role helper (selectors, nav, `trackErrors`, `expectModulePage`). **Recommendation for the lead:** add an e2e helper `asUser(id)` that writes `data/db/settings.json` (+ reset after), mirroring compare.spec.

| Role | Users (id · email · branches) |
|---|---|
| Admin | `u-reem` reem@alrayhan-pharma.example · all (current user; step-1 approver) |
| Purchasing | `u-fahad-d` fahad.d@… · br-nakheel · `u-turki` turki@… · br-olaya · `u-abdullah` abdullah@… · br-malaz |
| Stock | `u-saad` saad@… · br-nakheel+br-malaz · `u-noura` noura@… · br-nakheel · `u-hessa` hessa@… · br-olaya · `u-khalid` khalid@… · br-olaya |
| Sales | `u-sara` sara@… · br-nakheel · `u-majed` majed@… · br-olaya (**invited**, not active) |
| Accountant | `u-fahad-q` fahad.q@… · all (2nd approver) · `u-nouf` nouf@… · all |

Recommended tour users: Admin u-reem, Purchasing u-fahad-d, Stock u-noura (or u-saad), Sales u-sara, Accountant u-fahad-q.

### 0.4 Module off per branch
`org.branches[].modules[key] === false` = off (`domain/visibility.js:109-119`); `ALWAYS_ON` dashboard/notifications/help, `BRANCH_LOCKED_ON` settings/stock. Seed: **br-malaz** has `listings:false`, `sales-orders:false` (and `sell:false`). `getSession().hiddenModules` = role ∩ branch (`session.js:30`) → hide a tour when any of its `modules[]` is in `hiddenModules`. Actions on open records ignore branch switches; new work → `assertModuleOnForBranch` 409 `moduleOff` (`lib/server/access.js:140`). No branch switcher in the UI.

### 0.5 Targeting rules the engine must handle
- **Duplicate DOM** (desktop + mobile copies, only one visible): `PageHeader` renders the primary twice (desktop button `nabdi/page-header.jsx:82-93` + `RoundPrimary` `:94-98`); `FilterBar mode="desktop"` + `mode="mobile"` pairs (e.g. `purchase-orders/po-list-view.jsx:162-163`, `marketplace/browse-view.jsx:81-82`); detail pages repeat secondary buttons in `ActionRow` below lg (`purchase-orders/po-detail-view.jsx:120-137`); Receive lines render a lg row and a mobile block with ids `rl-<i>-<field>d|m` (`receiving/receive-view.jsx:195`, `:224`); `DataTable` renders table rows and mobile cards. → resolve `[data-tour=x]` and take the **first visible** match (non-zero client rect, not inside `[hidden]`/`display:none`). This also solves the hidden `<Activity>` routes (§5a): CODING_CONVENTIONS has **no** Activity section; the only notes are in the frame comments (`rfq/rfq-frame.jsx:24-25`, `marketplace/market-frame.jsx:26`).
- **Prop passthrough** needed (shared DS files, lead-owned):
  | Component | Spreads props? | What to add |
  |---|---|---|
  | `ui/button`, `ui/input`, `ui/textarea`, `ui/card`, `ui/tabs` (Tabs/TabsList/TabsTrigger), `ui/switch`, `ui/alert`, `ui/field` (Field), `nabdi/currency-input`, `nabdi/date-field` (onto the trigger button), `nabdi/radio-card`, `nabdi/search-input`, `nabdi/stat-card`, `nabdi/filter-chip`, `nabdi/help-bar`, `nabdi/responsive-dialog` (Content/Body/Footer) | yes | nothing |
  | `nabdi/product-card`, `nabdi/offer-card`, `nabdi/order-summary` | via `ctaProps` | pass `ctaProps={{ 'data-tour': … }}` |
  | `nabdi/page-header` action objects (`primary`/`secondary`/`extra`) | **no** (`ActionButton` :25, `RoundPrimary` :46) | add `action.tour` → `data-tour` on both copies |
  | `nabdi/responsive-select` | **no** (`:14-27`) | add a `data-tour`/`tour` prop onto `SelectTrigger` and the mobile trigger; meanwhile target the wrapping `Field` (spreads) |
  | `nabdi/responsive-dialog` `ResponsiveMenu` items | **no** (`:157-200`) | add `item.tour` on `DropdownMenuItem` / drawer row (row ⋯ menus are overlays) |
  | `nabdi/data-table` rows | **no** (`:41-160`) | add `rowTour(r)` → attribute on table row + mobile card, or target the row's `RowMenu` trigger button (spreads) |
  | `nabdi/filter-bar` | **no** (only `className`) | wrap or add prop; search sits inside |
  | `supply/channel-rows`, `supply/action-row`, `nabdi/quantity-stepper`, `supply/rating` `RatingInput` | **no** | wrap in a `div data-tour` |
- **Overlays opened by URL** (good for `advanceOn:'route'` or `'open'`): `?offer=<rfqId>` (RFQ incoming), `?approve=<poId>` (PO), `?return=new` (Receiving), `?sheet=add-batch&productId=` (Stock), `?rec=<id>&open=math|edit|dismiss` (Assistant), `?sheet=new|edit`, `?pause=`, `?end=`, `?del=` (Listings), `?decline=1`, `?ship=1|<id>`, `?cancel=1` (SO), `?send=1`, `?record=1`, `?pay=1` (Invoices), `?export=1` (Reports), `?invite=1` (Providers, Settings users), `?rate=<poId>` (Provider detail), `?settings=1` (Notifications), `?ticket=1` (Help). Local-state overlays (open = `open` event only): RFQ send dialog + provider picker, Compare award dialog, Receiving confirm dialog, Stock write-off dialog, Settings role dialog, Reports custom-period dialog, Notifications settings (`ntf-view.jsx:24-40` is URL).

---

## 1. Flows

### Flow 1 · Dashboard: read, switch tabs, open a recommendation · KEEP
Roles (code): all (dashboard ALWAYS_ON). Step 5 only for roles with `assistant` (Admin, Purchasing, Stock, Sales); Accountant ends at step 4. Data: seed open recs (rec-065 … rec-082).
| # | Route | Control (file:line) | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /dashboard | Greeting line (PageHeader greeting) `dashboard/dashboard-top.jsx:24-41` → `nabdi/page-header.jsx:135-144` | manual | no | `dashboard-greeting` (needs a prop on PageHeader greeting block, or wrap) |
| 2 | /dashboard | Overview KPI row / alerts `dashboard/overview-view.jsx:55-80, 96-140` | manual | no | `dashboard-kpis` |
| 3 | /dashboard | Tab «المشتريات» `dashboard/dashboard-tabs.jsx:28` (TabsTrigger value purchasing) | route `/dashboard/purchasing` | no | `dashboard-tab-purchasing` |
| 4 | /dashboard/purchasing | Tab «المبيعات» same line, value sales | route `/dashboard/sales` | no | `dashboard-tab-sales` |
| 5 | /dashboard | Recommendations table `overview-view.jsx:166-186` (row href `/assistant?rec=<id>&open=math`, `dashboard/links.js:11`) | route `/assistant` | no (lands with Math sheet open) | `dashboard-recs` (wrap SectionCard :158) |
| 6 | /assistant?rec=…&open=math | Math sheet `assistant/math-sheet.jsx` | manual (end) | sheet | `assistant-math-sheet` |

### Flow 2 · Stock: add a batch (product must exist) · KEEP, REWORDED
"Add a product with its first batch" is not supported: **no create-product UI or action** (only `api/actions/stock/add-batch`; Edit product = coming soon `stock/product-detail-view.jsx:109`). Tour = add a new batch to an existing product.
Roles (code): Admin, Purchasing, Stock, Sales. Data: any product (e.g. `prd-gloves-m`); batch no. must be new (`batchExists`).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /stock | «أضف تشغيلة» primary `stock/stock-frame.jsx:115` (PageHeader object) | open | → sheet | `stock-add-batch` (needs PageHeader passthrough) |
| 2 | sheet | Product `ab-product` `stock/add-batch-sheet.jsx:112` | input (value set) | sheet + Select | `stock-batch-product` (Field :110) |
| 3 | sheet | Batch number `ab-batch` `:121` | input | sheet | `stock-batch-no` |
| 4 | sheet | Branch `ab-branch` `:130` | manual | sheet + Select | `stock-batch-branch` (Field) |
| 5 | sheet | Quantity `ab-qty` `:138` | input | sheet | `stock-batch-qty` |
| 6 | sheet | Unit cost `ab-cost` `:148` | input | sheet | `stock-batch-cost` |
| 7 | sheet | Selling price `ab-price` `:152` | input | sheet | `stock-batch-price` |
| 8 | sheet | Expiry DateField `ab-expiry` `:158` | input | sheet + Date Picker (steps aside while picker open) | `stock-batch-expiry` |
| 9 | sheet | Save `:170` | click (sheet closes, toast) | sheet | `stock-batch-save` |
Alt entry: product page primary `stock/product-detail-view.jsx:110` (pre-fills product), deep link `/stock?sheet=add-batch&productId=<id>` (`stock-frame.jsx:28-38`).

### Flow 3 · Stock: handle a near-expiry batch · KEEP, SPLIT BY ROLE
No in-place "discount" control: «طبّق الخصومات» goes to the assistant drop-price cards (`stock/near-expiry-view.jsx:142`). "List" opens the Listings sheet (needs `listings`). Write-off is in Stock.
Roles: write-off path Admin, Purchasing, Stock, Sales; list path Admin, Sales; discount path → see flow 4/5 (`rec-068` gauze drop-price). Data: **B-2609-0233** gauze, Al Nakheel, 180, expires 2026-12-25 (DATA_MODEL §3.4); expired **B-2605-0117** for "write off expired".
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /stock | Tab «قرب الانتهاء» `stock/stock-frame.jsx:103-108` | route `/stock/near-expiry` | no | `stock-tab-near-expiry` |
| 2 | /stock/near-expiry | Pills (≤30 / expired …) `near-expiry-view.jsx:128-135` | manual | no | `stock-expiry-pills` |
| 3 | same | Row ⋯ of B-2609-0233 `near-expiry-view.jsx:176` (menu items :80-83) | open | → dropdown | `stock-expiry-row-menu` (DataTable/RowMenu passthrough) |
| 4a (list) | dropdown | «اعرضه في السوق» `:81` → `/listings?sheet=new&product=prd-gauze&batch=B-2609-0233` | route | dropdown | `stock-expiry-list` (ResponsiveMenu item passthrough) → continue with flow 14 steps 2-8 |
| 4b (write-off) | dropdown | «أتلف» `:83` | open | dropdown → dialog | `stock-expiry-writeoff` |
| 5 | dialog | Batch `wo-batch` `stock/write-off-dialog.jsx:81` | manual | dialog + Select | `stock-writeoff-batch` |
| 6 | dialog | Qty `wo-qty` `:88` | input | dialog | `stock-writeoff-qty` |
| 7 | dialog | Reason `wo-reason` `:110` | manual | dialog + Select | `stock-writeoff-reason` |
| 8 | dialog | Confirm (destructive) `:129` | click | dialog | `stock-writeoff-confirm` |
| alt | /stock/near-expiry | «طبّق الخصومات» `:142` → `/assistant?type=near-expiry` | route | no | `stock-apply-discounts` |

### Flow 4 · Assistant: accept a "list on market" card · KEEP
Accepting a `list` card **publishes** the linked draft listing at once (decision 33, `lib/server/assistant.js:146-148`), not "creates a draft". Roles (code): Admin, Purchasing, Stock, Sales. Data: **rec-065** "List 380 boxes of alcohol swabs" (br-nakheel, draft lst-001), also rec-069, rec-079.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /assistant | Type pills `assistant/recommendations-view.jsx:101-107` (value `list`) | click (URL `?type=list`) | no | `assistant-type-pills` |
| 2 | /assistant | Card article `assistant/recommendation-card.jsx:111` (spreads? no — `<article>` literal, add attr) | manual | no | `assistant-card-rec-065` (or `assistant-card` on first) |
| 3 | same | «شوف الحسبة» link `:156` | open (math sheet) | → sheet | `assistant-see-math` |
| 4 | sheet | Primary in math sheet `assistant/math-sheet.jsx:242` or close | click | sheet | `assistant-math-accept` |
| 4' | /assistant | Card primary «اعرض في السوق» `recommendation-card.jsx:151` | click (toast with "view listing") | no | `assistant-card-accept` |
| 5 | toast | action → `/listings/lst-001` | route | toast | manual end |

### Flow 5 · Assistant: edit or dismiss, read the math · KEEP (merge with 4 possible)
Roles: Admin, Purchasing, Stock, Sales. Data: rec-066 (reorder), rec-068 (drop-price).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /assistant | «شوف الحسبة» `recommendation-card.jsx:156` | open | → sheet | `assistant-see-math` |
| 2 | sheet | inputs / "why" in `math-sheet.jsx` ; Edit button `:239` | open (edit dialog) | sheet → dialog | `assistant-math-edit` |
| 3 | dialog | Edit fields `assistant/edit-dialog.jsx` (qty/price/discount) | input | dialog | `assistant-edit-fields` |
| 4 | dialog | Submit `edit-dialog.jsx:128` | click | dialog | `assistant-edit-submit` |
| 5 | /assistant | Card «تجاهل» `recommendation-card.jsx:144` | open | → dialog | `assistant-card-dismiss` |
| 6 | dialog | Reason radio + submit `assistant/dismiss-dialog.jsx:40` | click | dialog | `assistant-dismiss-submit` |
Deep links `?rec=<id>&open=math|edit|dismiss` (`recommendations-view.jsx:23-49`).

### Flow 6 · RFQ: create and send a request for prices · KEEP (PILOT)
Roles (code): **Admin, Purchasing** (`actionSession('rfq')` in `app/api/actions/rfq/send/route.js:11`). Data: none required (catalogue products; suppliers list). Branch defaults to session branch. Result: new `RFQ-1448-064` (next free), status `sent`. Seed draft RFQ-1448-055 exists for an "edit draft" variant (`/rfq/new?draft=RFQ-1448-055`).
| # | Route | Control (file:line) | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /rfq | «طلب تسعير جديد» / New RFQ primary `rfq/rfq-frame.jsx:59` (PageHeader `primary` href `/rfq/new`; 2 copies: desktop `nabdi/page-header.jsx:82-93`, round <lg `:94-98`) | route `/rfq/new` | no | `rfq-new-button` (PageHeader passthrough) |
| 2 | /rfq/new | Product select `rfq-p-0` `rfq/new-rfq-view.jsx:284` (in Field :282) | input (value set) | Select (desktop) / Drawer (<768) — step aside while open | `rfq-line-product` (Field :282) |
| 3 | /rfq/new | Quantity `rfq-q-0` `:292` | input | no | `rfq-line-qty` |
| 4 | /rfq/new | Target price `rfq-t-0` `:302` (optional) | manual | no | `rfq-line-target` |
| 5 | /rfq/new | «أضف منتج» Add product `:319` | click | no | `rfq-add-line` |
| 6 | /rfq/new | Recipients RadioGroup `:331` (RadioCards market :332 / chosen :333) | manual (or click on `selected`) | no | `rfq-recipients` |
| 6b (if chosen) | /rfq/new | «اختر المزوّدين» `:337` → picker sheet `:433`, checkbox rows `:469`, Done `:483` | open → click | sheet | `rfq-choose-providers`, `rfq-picker-done` |
| 7 | /rfq/new | Delivery card: Deliver to `rfq-branch` `:366`, Deliver by DateField `rfq-by` `:370`, Offers close `rfq-close` `:375` | manual | Date Picker / Select (step aside) | `rfq-delivery` (Card :359) |
| 8 | /rfq/new | «أرسل الطلب» Send RFQ `:352` (validates, then opens dialog) | open | → dialog | `rfq-send` |
| 9 | dialog | Summary + «أرسل الطلب» confirm `:414` (Back to edit `:413`) | route `/rfq` (`router.replace('/rfq')` :233) | dialog | `rfq-send-confirm` |
| 10 | /rfq | New row at top of My RFQs `rfq/my-rfqs-view.jsx:163` | manual (sum-up: "RFQ-… sent, offers close …") | no | `rfq-list` (wrap TableCard) |
Copy labels (AR | EN): طلب تسعير جديد | New RFQ · المنتج | Product · الكمية | Quantity · السعر المستهدف | Target price · أضف منتج | Add product · مين يقدّم عروض | Who can send offers · السوق كله / مزوّدين محددين · يوصل لـ / يوصل قبل / آخر موعد للعروض · أرسل الطلب | Send RFQ · ترسل طلب التسعير؟ | Send this RFQ?

### Flow 7 · RFQ: answer an incoming request with an offer · KEEP (roles flagged)
Roles (code): **Admin, Purchasing** (not Sales; see §0.2). Data: incoming awaiting **RFQ-1448-059** (Al Khuzama, 2 lines, closes 2026-12-11), RFQ-1448-060, RFQ-1448-061.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /rfq | Tab «الطلبات الواردة» `rfq/rfq-frame.jsx:50` | route `/rfq/incoming` | no | `rfq-tab-incoming` |
| 2 | /rfq/incoming | Row click (onRowClick → `?offer=<id>`) `rfq/incoming-view.jsx:120-121` or ⋯ «قدّم عرضك» `:84` | route `?offer=` / open | → sheet | `rfq-incoming-row` (DataTable passthrough) |
| 3 | sheet | per line: Qty `of-<i>-q` `rfq/offer-sheet.jsx:138`, Price `of-<i>-p` `:144`, Batch `of-<i>-b` `:151` | input | sheet (+ Select) | `rfq-offer-line` (fieldset :124) |
| 4 | sheet | Delivery within `of-days` `:165`, Valid until `of-valid` `:170` | manual | sheet + Select/Date Picker | `rfq-offer-terms` |
| 5 | sheet | «أرسل العرض» `:192` | click (sheet closes; `?offer` dropped) | sheet | `rfq-offer-send` |

### Flow 8 · Compare: compare offers and award (incl. split) · KEEP
Roles (code): Admin, Purchasing. Data: **RFQ-1448-058** (6 lines, 5 offers: 3 full + 2 partial with 5 and 4 lines → split award; award adopts seeded PO-1448-126, decision 6.13); RFQ-1448-031 (1 line, 4 offers) for a simple award. Award by Admin → PO status `approved`/pending per auto-approve; creator can't approve (decision 47).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /compare | Awaiting list row → `/compare/RFQ-1448-058` (`compare/lists-view.jsx:113`, row href) | route | no | `compare-row` |
| 2 | /compare/[rfqId] | Offer cards grid `compare/comparison-view.jsx:166-174` (pick alert above) | manual | no | `compare-cards` |
| 3 | same | Card «رسّها عليه» `compare/offer-card.jsx:99` or header «رسّ على الأفضل» `comparison-view.jsx:149` | open | → dialog | `compare-award` / `compare-award-best` |
| 4 | dialog | Notify others checkbox `:249`; confirm `:256` | click (toast, refresh) | dialog | `compare-award-confirm` |
| 5 (split) | same | Partial offers table ⋯ «رسّها عليه» `:118` (`:181-184`) | open | dropdown → dialog | `compare-partial-menu` |
| 6 | dialog | partial note + confirm `:251-256` | click | dialog | `compare-award-confirm` |

### Flow 9 · Purchase orders: resubmit / cancel a sent-back draft · MERGED (create removed)
No manual PO create: «أمر شراء جديد» goes to `/rfq/new` (`purchase-orders/po-frame.jsx:13,36`). POs are created by flow 8 (award) and flow 13 (checkout). Keep "resubmit after send-back" + "cancel draft".
Roles (code): Admin, Purchasing, Stock, Accountant. Data: **PO-1448-127** draft (Al Waha, gloves M, created by u-reem, 4,968.00 incl. VAT).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /purchase-orders | Tab «بانتظار الاعتماد» `po-frame.jsx:38-46` (drafts listed there) | route `/purchase-orders/approval` | no | `po-tab-approval` |
| 2 | list | Row PO-1448-127 (`po-list-view.jsx:167-170`) | route `/purchase-orders/PO-1448-127` | no | `po-row` |
| 3 | detail | History card (why it was sent back) `po-detail-view.jsx:117` | manual | no | `po-history` |
| 4 | detail | «أرسله مرة ثانية» primary `:56` (button `:89`) | click (toast, status pending/approved) | no | `po-resubmit` |
| alt | detail | «ألغِ الطلب» `:75` → dialog `approve-dialog.jsx:112`, confirm `:122` | open → click | dialog | `po-cancel`, `po-cancel-confirm` |

### Flow 10 · Purchase orders: approve or send back (not your own) · KEEP
Roles: users with a pending approval — **u-reem** (Admin, step 1) and **u-fahad-q** (Accountant, step 2). Show the tour only to roles Admin/Accountant AND to users who are `thresholds.approverUserId`/`secondApproverUserId`. Data: **PO-1448-122** (by u-turki, 3,312.00) and **PO-1448-124** (by u-fahad-d, 26,450.00 > 20,000 limit → after u-reem approves, step 2 goes to u-fahad-q). Seed has no step-2 pending until then. Act-as cookie works here (§0.3).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /purchase-orders | Tab approval `po-frame.jsx:38-46` | route | no | `po-tab-approval` |
| 2 | list | Approvable row → `?approve=<id>` (`po-list-view.jsx:168`) | route (`?approve=`) | → dialog | `po-row` |
| 3 | dialog | Approve dialog summary + over-limit alert `approve-dialog.jsx:155-176` | manual | dialog | `po-approve-dialog` |
| 4 | dialog | «اعتمد» submit `:185` | click | dialog | `po-approve-confirm` |
| alt | detail | «رجّعه» send back `po-detail-view.jsx:69` (immediate, no dialog) or list ⋯ `po-list-view.jsx:78` | click | no / dropdown | `po-send-back` |

### Flow 11 · Receiving: receive a delivery into batches · KEEP
Roles (code): Admin, Purchasing, Stock. Data: **PO-1448-125** shipped (Al Waha → Al Nakheel, 3 lines; Figma frame); PO-1448-123 shipped (2 lines). Result: GRN, batches, purchase invoice (WH-INV-20931 kept, decision 54).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /receiving | Awaiting table row PO-1448-125 (`receiving/awaiting-view.jsx:111` rowHref) | route `/receiving/PO-1448-125` | no | `receiving-row` |
| 2 | /receiving/[poId] | "How" alert `receive-view.jsx:344-347` | manual | no | `receiving-how` |
| 3 | same | Line 1 Received `rl-0-r(d|m)` `:135` | input | no (2 copies) | `receiving-line-received` |
| 4 | same | Batch no `rl-0-b*` `:155` | input | no | `receiving-line-batch` |
| 5 | same | Expiry `rl-0-e*` `:165` | input | Date Picker | `receiving-line-expiry` |
| 6 | same | Condition `rl-0-c*` `:176` | manual | Select | `receiving-line-condition` |
| 7 | same | Received by `rc-by` `:286`, Received on `rc-on` `:293` | manual | Select / Date Picker | `receiving-receiver` (Card :279) |
| 8 | same | Summary card `:305-333` | manual | no | `receiving-summary` |
| 9 | same | «أكّد الاستلام» `:358` | open | → dialog | `receiving-confirm` |
| 10 | dialog | confirm `receiving/confirm-dialog.jsx:49` | route/refresh (toast) | dialog | `receiving-confirm-ok` |

### Flow 12 · Receiving: raise a return with a reason · KEEP
Roles (code): Admin, Purchasing, Stock. Data: **GRN-1448-091** (PO-1448-118, Gulf, Al Nakheel, matched); or the open-return checkbox in flow 11 (`receive-view.jsx:260`).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /receiving | «طلب إرجاع جديد» primary `receiving/receiving-frame.jsx:80` (sets `?return=new`, `:34`) | open / route | → sheet | `receiving-new-return` (PageHeader passthrough) |
| 2 | sheet | Receipt `ret-grn` `return-sheet.jsx:105` | input | sheet + Select | `return-receipt` |
| 3 | sheet | Product & batch `ret-line` `:114` | input | sheet + Select | `return-line` |
| 4 | sheet | Qty `ret-qty` `:129` | input | sheet | `return-qty` |
| 5 | sheet | Reason `ret-reason` `:141` | manual | sheet + Select | `return-reason` |
| 6 | sheet | Compensation `ret-comp` `:158`, details `:165` | manual | sheet | `return-compensation` |
| 7 | sheet | Send `:189` | click | sheet | `return-send` |
Alt entry: receipt detail sheet «ارجع أصناف» `receiving/detail-sheets.jsx:106`.

### Flow 13 · Marketplace: find, add to cart, check out · KEEP (role gap)
Roles (code): Admin, Purchasing — **but only the cart owner can write** (seed `cart.userId: u-reem`, 3 lines already). Purchasing users get 403 `cartNotYours` (`market-core.js:30`). Needs a lead decision: run as Admin only, or make an empty cart claimable / per-user carts. Data: offers e.g. `off-gl-m-gulf`, `off-gz-waha`; seeded cart → br-nakheel, terms-30. Checkout creates market POs (pending approval, decision 50).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /marketplace | Search in FilterBar `marketplace/browse-view.jsx:81-82` (2 copies) | input (URL `?q=`) | no | `market-search` (wrap / FilterBar prop) |
| 2 | /marketplace | Product card CTA «أضف للسلة» `browse-view.jsx:108-109` → `nabdi/product-card.jsx:50` (`ctaProps` spread) | click | no | `market-add-to-cart` |
| 2' | /marketplace/products/[id] | Qty `buy-qty` `product-view.jsx:239`, Add to cart `:269` (→ cart route) | input → route | no | `market-buy-qty`, `market-buy-add` |
| 3 | /marketplace | Cart primary `market-frame.jsx:48` | route `/marketplace/cart` | no | `market-cart` (PageHeader passthrough) |
| 4 | /marketplace/cart | OrderSummary CTA `cart-view.jsx:114-115` (`ctaProps`) | route `/marketplace/checkout` | no | `market-checkout` |
| 5 | /marketplace/checkout | Branch `co-branch` `checkout-view.jsx:107`, Deliver by `co-date` `:120` | manual | Select / Date Picker | `market-delivery` |
| 6 | same | Payment RadioGroup `:147` | manual | no | `market-payment` |
| 7 | same | «أكّد الطلب» `:188` | route `/marketplace/placed` | no | `market-place` |
| 8 | /marketplace/placed | POs list + link to approval `placed-view.jsx:65,86` | manual (end) | no | `market-placed` |

### Flow 14 · Listings: publish a listing · KEEP
Roles (code): Admin, Sales. Branch must sell (br-malaz off). Data: free stock at br-nakheel (e.g. `prd-gloves-l` draft lst-007; or product with free qty); deal from B-2609-0233 via flow 3.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /listings | «اعرض منتج» primary `listings/listings-frame.jsx:41` (`?sheet=new`) | route/open | → sheet | `listings-new` |
| 2 | sheet | Product `ls-product` `listing-sheet.jsx:268` | input | sheet + Select | `listing-product` |
| 3 | sheet | Batch `ls-batch` `:276` | input | sheet + Select | `listing-batch` |
| 4 | sheet | Qty `ls-qty` `:285` | input | sheet | `listing-qty` |
| 5 | sheet | Price `ls-price` `:296` (band help/warnings `:323-340`) | input | sheet | `listing-price` |
| 6 | sheet | Min order `ls-min` `:307`, Delivery `ls-delivery` `:320` | manual | sheet | `listing-terms` |
| 7 | sheet | «انشر» Publish `:364` (Save draft `:360`) | click | sheet | `listing-publish` |
Alt: publish a draft from detail `listing-detail-view.jsx:91` (lst-007) or list ⋯ `listings-view.jsx:52`.

### Flow 15 · Listings: pause, resume, change price/qty · KEEP
Roles: Admin, Sales. Data: active **lst-015** (gloves M, Al Nakheel); paused **lst-008** (masks) / lst-009.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /listings | Row → `/listings/lst-015` | route | no | `listings-row` |
| 2 | detail | «عدّل العرض» `listing-detail-view.jsx:84` (`?sheet=edit`) | open | → sheet | `listing-edit` |
| 3 | sheet | Qty `:285`, Price `:296`; Save changes `:364` | input → click | sheet | `listing-qty`, `listing-price`, `listing-publish` |
| 4 | detail | «أوقف مؤقتًا» `:84` (`?pause=1`) | open | → dialog | `listing-pause` |
| 5 | dialog | confirm `listing-dialogs.jsx:65` | click | dialog | `listing-pause-confirm` |
| 6 | detail (paused) | «كمّل العرض» Resume `:87` | click | no | `listing-resume` |

### Flow 16 · Sales orders: accept (FEFO reserve), prepare, ship · KEEP
Roles (code): Admin, Sales, Accountant. Data: new **SO-1448-074** (Al Shifa, Al Nakheel, swabs + gauze, 1,842.30) and SO-1448-072 (br-olaya); preparing+ready SO-1448-070 (ship directly); accepted SO-1448-063 (mark ready).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /sales-orders | Row SO-1448-074 (`so-list-view.jsx:170-173`) | route `/sales-orders/SO-1448-074` | no | `so-row` |
| 2 | detail | Reply alert `so-detail-view.jsx:110,139-150`; items with FEFO picks `:116`, table `:209-220` | manual | no | `so-reply-alert`, `so-items` |
| 3 | detail | «اقبل الطلب» primary `:81` (rendered by `btn()` `:68`, in actions `:107`; disabled + tooltip when short) | click (toast) | no | `so-accept` |
| 4 | detail | «جاهز للشحن» `:85` | click | no | `so-ready` |
| 5 | detail | «اشحن» `:88` (`?ship=1`) | open | → sheet | `so-ship` |
| 6 | sheet | Shipment no `ship-no` `ship-sheet.jsx:112`, method `:119`, dates `:132/:137`, cartons `:144` | input | sheet (+ Select/Date Picker) | `ship-details` |
| 7 | sheet | Send channels `ChannelRows` `:158` (no passthrough) | manual | sheet | `ship-channels` |
| 8 | sheet | Submit `:169` | click | sheet | `ship-send` |

### Flow 17 · Sales orders: decline (reply) · KEEP, REWORDED
No in-app reply: only «راسل المشتري» WhatsApp link (`so-detail-view.jsx:248-251`, list ⋯ `so-list-view.jsx:55`) which leaves the app. Tour = decline with a reason (+ point at the WhatsApp button as a manual step).
Roles (code): Admin, Sales, Accountant. Data: SO-1448-072 (new, br-olaya) — Sales user u-sara is Nakheel-only → use SO-1448-074 if flow 16 not run, or run as Admin.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | detail | «ارفض» `so-detail-view.jsx:80` (`?decline=1`) | open | → dialog | `so-decline` |
| 2 | dialog | Reason `so-decline-reason` `so-dialogs.jsx:59` (+ text `:72` if other) | input | dialog + Select | `so-decline-reason` |
| 3 | dialog | Confirm `:87` | route (New tab) | dialog | `so-decline-confirm` |
| opt | detail | Message buyer `:250` | manual | no | `so-message-buyer` |

### Flow 18 · Invoices: record a payment received / pay a purchase invoice · KEEP
Roles (code): Admin, Accountant. Data: sales **INV-1448-0297** overdue (Al Riaya, 518.00), INV-1448-0318 / 0315 / 0319 unpaid; purchase **NV-77804** (Nova 2,185.00, due 2026-12-13), WH-INV-20931 / 20932, GMD-INV-48611.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /invoices | Row → `/invoices/INV-1448-0297` | route | no | `invoices-row` |
| 2 | detail | «سجّل دفعة» `inv-detail-view.jsx:73` (`?record=1`) | open | → dialog | `invoice-record` |
| 3 | dialog | Amount `rec-amount` `record-dialog.jsx:110`, Method `:119`, Date `:126`, Ref `:132` | input | dialog | `record-amount`, `record-method`, `record-date` |
| 4 | dialog | Submit `:140` | click | dialog | `record-submit` |
| 5 | /invoices/purchases | Row → `/invoices/NV-77804` | route | no | `invoices-row` |
| 6 | detail | «ادفع الفاتورة» `inv-detail-view.jsx:85` (`?pay=1`) | open | → sheet | `invoice-pay` |
| 7 | sheet | Method RadioGroup `pay-sheet.jsx:87`, account `:96`, amount `:105` | manual | sheet | `pay-method`, `pay-amount` |
| 8 | sheet | Submit `:127` | click | sheet | `pay-submit` |
Alt: list page primary «سجّل دفعة» `inv-frame.jsx:60` (`?record=1`, invoice picked in dialog `rec-invoice` `record-dialog.jsx:95`).

### Flow 19 · Invoices: send an invoice · KEEP
Roles: Admin, Accountant. Data: INV-1448-0319 (issued, not sent).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | detail | «أرسل الفاتورة» `inv-detail-view.jsx:79` (`?send=1`) | open | → sheet | `invoice-send` |
| 2 | sheet | Channels `send-sheet.jsx:56` (SMS / WhatsApp / Email / Print) | manual | sheet | `send-channels` (wrap) |
| 3 | sheet | Message `send-message` `:59` | manual | sheet | `send-message` |
| 4 | sheet | Send `:70` | click | sheet | `send-submit` |

### Flow 20 · Invoices: issue a credit · DROP
No credit-note feature (no action route, no UI; only Help art-048 text). Drop.

### Flow 21 · Reports: P&L by batch, filter, export · KEEP
Roles: Admin, Accountant. Data: seeded periodStats + records (6-month default `m6`).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /reports | Period select `report-filters.jsx:112` (FilterBar ×2) | input | Select | `reports-period` |
| 2 | /reports | View select (product / batch / month) `:117` → `?view=batch` | input | Select | `reports-view` |
| 3 | /reports | Branch select `:108` | manual | Select | `reports-branch` |
| 4 | /reports | Row ⋯ «حسب التشغيلة» `pnl-view.jsx:39` → `/reports/products/<id>` | route | dropdown | `reports-by-batch` |
| 5 | /reports | Export primary `reports-frame.jsx:37` (`?export=1`) | open | → dialog | `reports-export` |
| 6 | dialog | Report `rx-report` `export-dialog.jsx:95`, format RadioGroup `:102`, dates `:113/:120`, branch `:130` | manual | dialog | `export-format` |
| 7 | dialog | Export `:140` | click | dialog | `export-submit` |

### Flow 22 · Providers: invite a provider; rate after delivery · KEEP (both exist)
Roles (code): Admin, Purchasing, Sales, Accountant (rate needs the supplier detail page). Data: rate **PO-1448-116** (Al Waha `prv-al-waha`) or **PO-1448-118** (Gulf `prv-gulf`), both delivered and unrated (decision 57).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /providers | «ادعُ مزوّد» `providers-frame.jsx:45` (+ primary `:50`) → `?invite=1` | open | → sheet | `providers-invite` |
| 2 | sheet | Name `inv-name` `invite-sheet.jsx:83`, mobile `:91`, email `:100` | input | sheet | `provider-invite-fields` |
| 3 | sheet | Channels `:107`, message `:117` | manual | sheet | `provider-invite-channels` |
| 4 | sheet | Send `:130` | click | sheet | `provider-invite-send` |
| 5 | /providers/prv-al-waha | «قيّمه الحين» badge `provider-detail-view.jsx:239-242` (or ⋯ `:254`) → `?rate=PO-1448-116` | open | → dialog | `provider-rate-now` |
| 6 | dialog | 4 RatingInputs `rate-dialog.jsx:67` (wrap row), note `:80`, public `:83` | input | dialog | `provider-rate-stars` |
| 7 | dialog | Send rating `:91` | click | dialog | `provider-rate-send` |

### Flow 23 · Settings: invite a user and give a role · KEEP
Roles: Admin only (decision 60). Data: none (new user status `invited`).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /settings/users | «ادعُ مستخدم» primary `settings/users-view.jsx:79` (`?invite=1`) | open | → sheet | `settings-invite-user` (SettingsFrame → PageHeader passthrough) |
| 2 | sheet | Name `iu-name` `invite-sheet.jsx:104`, Mobile `:107`, Email `:110` | input | sheet | `user-invite-fields` |
| 3 | sheet | Branch `iu-branch` `:113`, Role `iu-role` `:120` | input | sheet + Select | `user-invite-role` |
| 4 | sheet | Channels `:127`; Send `:151` | click | sheet | `user-invite-send` |
| opt | /settings/users | Row ⋯ «غيّر الدور» `users-view.jsx:62` → dialog `role-dialog.jsx:51`, save `:58` | open → click | dropdown → dialog | `user-change-role` |

### Flow 24 · Settings: approval threshold + assistant thresholds · KEEP
Roles: Admin only. Only the **auto-approve limit** is editable (approvers are not in the UI). Bounds decision 68.
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /settings | Section nav → «المساعد» `settings/settings-frame.jsx:19` (SectionNav) | route `/settings/assistant` | no | `settings-nav-assistant` |
| 2 | /settings/assistant | Stock / expiry / pricing cards `assistant-view.jsx:102-111` (`th-<key>`) | input | no | `settings-thresholds` |
| 3 | same | Auto-approve `th-auto` `:114-118` | input | no | `settings-auto-approve` |
| 4 | same | Switches `:120-121` | manual | no | `settings-assistant-switches` |
| 5 | same | Save `settings/parts.jsx:38` (FormActions) | click | no | `settings-save` |

### Flow 25 · Notifications: read, filter, mark read, preferences · KEEP
Roles: all read; save preferences = Admin. Data: 5 unread (DATA_MODEL §4); read state per user (`readBy`).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /notifications | Tabs (All / Orders / Stock & expiry / Payments) `ntf-frame.jsx:51-56` | route | no | `ntf-tabs` |
| 2 | same | A row (link to target, marks read) `ntf-view.jsx:115-130` | manual (clicking leaves the page) | no | `ntf-row` |
| 3 | same | «علّم الكل مقروء» `ntf-frame.jsx:44` (+ primary `:49`) | click | no | `ntf-mark-all` |
| 4 | same | «الإعدادات» `ntf-frame.jsx:40` (`?settings=1`) | open | → sheet | `ntf-settings` |
| 5 | sheet | Channels/types; save `ntf-settings-sheet.jsx:144` (read-only for non-admins: Close `:136`) | click | sheet | `ntf-settings-save` |

### Flow 26 · Help: search and contact support · KEEP
Roles: all. Data: art-001…049, tickets (next TCK-0143).
| # | Route | Control | advanceOn | Overlay | data-tour |
|---|---|---|---|---|---|
| 1 | /help | Search form `help-parts.jsx:69-71` (submit → `?q=`) | route | no | `help-search` |
| 2 | /help?q= | Results card `help-parts.jsx:233` | manual | no | `help-results` |
| 3 | /help | «افتح تذكرة» primary `help-parts.jsx:32` / Contact card button `:194` (`?ticket=1`) | open | → sheet | `help-open-ticket` |
| 4 | sheet | Topic `tck-topic` `ticket-sheet.jsx:101`, Order `:110`, Problem `:119` | input | sheet | `ticket-fields` |
| 5 | sheet | Channels `:151`; Send `:163` | click | sheet | `ticket-send` |

---

## 2. Kept / dropped / merged
| Flow | Decision | Reason |
|---|---|---|
| 2 | Keep, reworded "Add a batch" | No create-product feature |
| 3 | Keep, split by role (write-off / list / → assistant) | No in-place discount; list needs `listings` |
| 4 + 5 | Keep both (could merge into one "assistant card" tour) | Same page and cards |
| 7 | Keep, roles = Admin + Purchasing | Sales has no `rfq` module (product decision) |
| 9 | Merge: create → flows 8/13; keep resubmit/cancel draft | No PO create UI (`po-frame.jsx:13`) |
| 13 | Keep, Admin-only until the cart rule changes | `cartNotYours` for non-owners |
| 17 | Keep as "Decline" (+ manual WhatsApp step) | No in-app reply |
| 20 | **Drop** | No credit notes |
| 22 | Keep (invite + rate both exist) | `providers/invite`, `providers/rate` |
Total: **25 kept** (2 reworded, 1 merged), **1 dropped**.

---

## 3. Entry points

### 3.1 Help home («جولات تعريفية» card)
`app/[locale]/(app)/help/page.jsx` → `components/help/help-home-view.jsx:9-35`. Layout: `HelpPageTop` (:14) → `SearchCard` (:15) → `TopicGrid` (:20, hidden while searching) → grid `[FAQ | aside: ContactCard + TicketsCard]` (:21-29). Natural slot: a full-width card between `TopicGrid` and the FAQ grid (after :20), or first in the aside. The module filter must be new (Help has topics, not modules): use DS Tabs pill or ResponsiveSelect inside the card. Data for the card: `getSession()` role + hiddenModules + `users.tourProgress`.

### 3.2 Help article («وريني في النظام»)
`components/help/article-view.jsx:22-95`: `PageHeader title=… ` (:39, no actions → pass `primary`), article Card `:41` (`data-article`), Feedback `:75/:97`. Article → flow:
| Article | Flow |
|---|---|
| art-002 Adding a user, art-003 Roles | 23 |
| art-005 Modules per branch | (no tour; Settings › Branches not in §5c) |
| art-007 Sending an RFQ | 6 |
| art-008 Comparing offers, art-009 Awarding | 8 |
| art-010 Buying from the marketplace, art-014 30-day terms | 13 |
| art-011 Approval limits | 10 (+24) |
| art-012 Tracking a PO | 9 |
| art-013 / art-029 Near-expiry deals | 3 |
| art-015 Rating a provider | 22 |
| art-016 / art-017 Receiving, art-018 Damaged, art-020 Short | 11 |
| art-019 Returning items | 12 |
| art-023 Listing stock, art-024 Fair price | 14 |
| art-025 Pausing or ending a listing | 15 |
| art-026 Accepting a sales order, art-028 Shipping | 16 |
| art-027 Declining an order | 17 |
| art-030 Answering incoming RFQs | 7 (role mismatch: article under Selling) |
| art-031 / art-032 Adding a batch | 2 |
| art-033, art-034, art-041 assistant math/price | 5 |
| art-036 Writing off expired stock | 3 |
| art-040 Assistant limits | 24 |
| art-043 Overdue invoice, art-045 Recording a payment, art-046 Paying a provider | 18 |
| art-047 Sending an invoice | 19 |
| art-048 Credit notes | — (flow 20 dropped) |
Store the map in the tour registry (`articleIds[]` per tour), not in the article seed.

### 3.3 Quick page tour («جولة سريعة»)
There is **no page-level ⋯ menu** anywhere (PageHeader `extra` is used only for Export / tab actions: `compare-frame.jsx:94`, `dashboard-top.jsx:39`, `rfq-frame.jsx:57`, `stock-frame.jsx:113`). The only Help action in the chrome is the **account menu** item «المساعدة» in `nabdi/dashboard-header.jsx:137-142` (ResponsiveMenu; items `account`, `settings`, `help`, `out`). Proposal: add `{ key: 'tour', label: 'جولة سريعة', icon: …, onSelect: startPageTour }` there (lead-owned file) — page → tour by `findNavItem(pathname)` (`supply/nav-config.js`) + route match. Alternative: an `extra` Outline button per module (changes look; not preferred).

### 3.4 Dashboard first sign-in Alert
`components/dashboard/dashboard-screen.jsx:28-39`: `DashboardTop` (server, streamed) then `BodyData`. Insert a client `<TourStartAlert>` between the two `Suspense` blocks (after :33), fed by `getSession().user.tourProgress` (hide when any tour started). Use DS `Alert` (`ui/alert.jsx:36`, has `action` prop) + dismiss.

### 3.5 Progress record + action pattern
- User record (`data/seed/users.json`): `{ id, name{ar,en}, initials{ar,en}, title{ar,en}, roleId, branchIds ('all' | [ids]), status, mobile, email, lastSignInAt }` (+ invite fields for invited). Add `tourProgress: { [tourId]: { startedAt, finishedAt?, step? } }` (absent = none).
- Copy **`app/api/actions/help/feedback/route.js`** (any role, per-user upsert): `action()` + `connection()` + `readJson` + `actionSession('help')` (help is ALWAYS_ON so every role passes) + `withStoreLock(() => …Locked({ userId: user.id }))` + `ok(...)`. Write with `updateCollection('users', rows => rows.map(...))` (`lib/server/store.js`). Client: `postAction('/api/actions/tours/progress', {...})` (`lib/client/api.js:8`). Suggested route `app/api/actions/tours/progress/route.js`; module key for the session: `help` (or add `tours` to ALWAYS_ON — shared file).
- Reading: `getSession()` returns `user` (full record) → pass `user.tourProgress` to the Help card / Dashboard alert.

### 3.6 i18n namespaces (`messages/{ar,en}/<ns>.json`)
assistant, common, compare, dashboard, help, invoices, listings, marketplace, notifications, providers, purchaseOrders, receiving, reports, rfq, salesOrders, settings, stock. Tour copy → `<ns>.tours.*` per module; engine chrome (Next/Back/End, «ما لقينا هذا العنصر», no-access, step x of y) → `common.tours.*` (lead-owned) or `help.tours.*`.

---

## 4. Builder groups
| Group | Modules / flows | Files they touch (data-tour + `tours.*` keys) | Shared-file asks for the lead |
|---|---|---|---|
| **A Buying** | RFQ 6, 7 · Compare 8 · PO 9, 10 · Receiving 11, 12 · Marketplace 13 · Providers 22 | `components/{rfq,compare,purchase-orders,receiving,marketplace,providers}/**`; `messages/*/{rfq,compare,purchaseOrders,receiving,marketplace,providers}.json` | PageHeader action `tour`; ResponsiveSelect `tour`; ResponsiveMenu item `tour`; DataTable `rowTour`; FilterBar/ChannelRows wrap; cart ownership decision (13); flow-7 role decision |
| **B Selling & stock** | Stock 2, 3 · Assistant 4, 5 · Listings 14, 15 · Sales orders 16, 17 | `components/{stock,assistant,listings,sales-orders}/**`; `messages/*/{stock,assistant,listings,salesOrders}.json` | same passthroughs; `<article>` in recommendation-card is module-owned (add attr directly) |
| **C Finance & rest** | Invoices 18, 19 · Reports 21 · Dashboard 1 · Settings 23, 24 · Notifications 25 · Help 26 | `components/{invoices,reports,dashboard,settings,notifications,help}/**`; `messages/*/{invoices,reports,dashboard,settings,notifications,help}.json` | PageHeader greeting hook; ChannelRows wrap |
Suggested tour users for e2e: A → u-fahad-d (Purchasing, Nakheel) + u-reem (13, 10) + u-fahad-q (10 step 2); B → u-noura (Stock), u-sara (Sales); C → u-fahad-q / u-nouf (Accountant), u-reem (Settings).

## 5. Demo data the tours consume (writes are real; reset with `POST /api/dev/reset` + `x-dev-reset: 1`)
| Need | Seed id(s) | In seed? |
|---|---|---|
| RFQ with offers to compare (full + partial = split) | RFQ-1448-058 (5 offers), RFQ-1448-031, RFQ-1448-048/050/057/062/063 | yes |
| Incoming RFQ awaiting my offer | RFQ-1448-059 / 060 / 061 | yes |
| Draft PO (sent back) | PO-1448-127 | yes |
| PO awaiting approval, not created by approver | PO-1448-122 (u-turki), PO-1448-124 (u-fahad-d, over limit → step 2 u-fahad-q) | yes |
| Shipped PO to receive | PO-1448-125, PO-1448-123 | yes |
| Receipt to return from | GRN-1448-091 (PO-118) | yes |
| Near-expiry / expired batch | B-2609-0233 (25 Dec), B-2605-0117 (expired) | yes |
| Open list / edit / dismiss cards | rec-065 (list), rec-066 (reorder), rec-068 (drop-price), rec-073 (write-off) | yes |
| Active / paused / draft listing | lst-015 / lst-008 / lst-007 | yes |
| Incoming sales order | SO-1448-074 (Nakheel), SO-1448-072 (Olaya); ready SO-1448-070 | yes |
| Unpaid sales / purchase invoices | INV-1448-0297, 0318, 0319 / NV-77804, WH-INV-20931 | yes |
| Unrated delivered PO | PO-1448-116, PO-1448-118 | yes |
| Unread notifications | 5 | yes |
| Cart a Purchasing user can use | — | **no** (owned by u-reem) |
