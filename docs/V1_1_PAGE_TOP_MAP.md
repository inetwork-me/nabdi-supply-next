# v1.1 Compact page top: call-site map

Read-only map for `CODE_CHAT_NABDI_SUPPLY_V1_1_COMPACT_TOP.md` §8 step 1 (2026-12-14). Base: `8d909e3`. While this map was written, `src/components/nabdi/page-header.jsx` and the ds-showcase were already being edited (lead's step 2), so this map describes the **call sites** as they are at `8d909e3`.

Notation:
- **S** = `secondary` (Outline), **P** = `primary` (Default; becomes `RoundPrimary` below lg), **X** = `extra` (buttons that already sit on the tabs row today).
- **A** = `actions` override: a custom desktop button array. Today it **replaces** S+P at lg+, and `primary` is used only for the round button below lg.
- "<lg today": what the 768 layout shows now. Under the rule (§5.5), the round P moves into the tabs/actions row, and S keeps today's tablet rule.
- Figma ids: AR 1440 / AR 768 / EN 1440 / EN 768, from `design-sync.json` `frames`.

Builders: keep the current `title` text in the sr-only h1. Many e2e tests query the h1 by that exact text (see §5). Don't replace it with the crumb text.

---

## 1. List / module pages (pages with tabs)

| # | File (component) | Routes | Module | Props today | Tabs row today (buttons + handler) | <lg today | New shape | Figma AR1440 / AR768 / EN1440 / EN768 |
|---|---|---|---|---|---|---|---|---|
| 1 | `src/components/dashboard/dashboard-top.jsx` (`DashboardTop`, server) | `/dashboard`, `/dashboard/purchasing`, `/dashboard/sales` + states (`dashboard-screen.jsx` Suspense fallback `top=null`, Loading/Empty/Error via `short`) | Dashboard | title `dashboard.title`; description = `greeting.{morning,evening}[None]` ({name},{count},{date}); P New RFQ → `LINKS.newRfq` (`/rfq/new`); S Upload shortage list → `LINKS.uploadShortage` (`/rfq/new?from=upload`) | `<DashboardTabs>` + Outline sm Link `TAB_ACTION[tab]`: purchasing → Repeat a past order (`/purchase-orders/completed`), sales → List a product (`/listings?sheet=new`); overview → none | round P only; S hidden (no tablet row) | `greeting={text,date}` + `tabs` + X=[tab action] + S + P | Overview 7:72 / 14:1818 / 27:14393 / 27:15551 · Purchasing 12:852 / 14:2773 / 27:18500 / 27:19611 · Sales 13:1335 / 14:3527 / 27:22577 / 27:23709 · Loading 16:3214 / – / 27:24637 · Empty 16:3800 / – / 27:25367 · Error 16:4317 / – / 27:26138 |
| 2 | `src/components/stock/stock-frame.jsx` (`StockPageTop`) | `/stock`, `/stock/batches`, `/stock/near-expiry`, `/stock/movements` + `stock-states.jsx` (Loading/Error) | Stock | title `stock.title`; desc `stock.subtitle`; S Upload Excel → `notify.info(common.comingSoon)`; P Add batch → `actions.addBatch()` (sheet) | Tabs + Outline sm Export list (`onExport`, CSV `downloadCsv` in products/batches/near-expiry/movements views; `showExport={false}` in empty states; disabled without `onExport`) | round P; S hidden | `tabs` + X=[Export list] + S + P | Products 31:60 / 41:6627 / 43:12991 / 43:14387 · Batches 34:986 / 41:7423 / 43:15483 / 43:16769 · Near expiry 35:1578 / 43:6658 / 43:17761 / 43:19062 · Movements 36:2163 / 43:7526 / 43:20038 / 43:21232 · Loading 40:5794 / – / 43:24138 · Empty 40:6359 / – / 43:24871 · Error 40:6812 / – / 43:25600 |
| 3 | `src/components/assistant/assistant-header.jsx` (`AssistantHeader`, mounted once in `app/[locale]/(app)/assistant/layout.jsx`) | `/assistant`, `/assistant/analysis`, `/assistant/history` (+ states) | Smart assistant | title `assistant.title`; desc `assistant.subtitle`; P Refresh → `router.refresh()` + toast (disabled while pending); S Assistant settings → `/settings/assistant` | Tabs passed via `tabs` prop (row under header, start); no row buttons | round P; S hidden | `tabs` + S + P | Recs 47:59 / 49:5128 / 51:8693 / 51:10749 · Analysis 49:3188 / 49:6219 / 51:12237 / 51:13525 · History 49:4310 / 49:6921 / 51:14433 / 51:15609 · Loading 50:8930 / – / 51:16500 · Empty 50:9497 / – / 51:17225 · Error 50:9953 / – / 51:17948 |
| 4 | `src/components/rfq/rfq-frame.jsx` (`RfqPageTop`) | `/rfq`, `/rfq/incoming` + `rfq/states.jsx` (Loading/Empty `showExport={false}`/Error) | RFQ | title `rfq.title`; desc `rfq.subtitle`; S From assistant tips → `/assistant?type=reorder` (no icon); P New RFQ → `/rfq/new` | Tabs + Outline sm Export list (`onExport` CSV in `my-rfqs-view.jsx` / `incoming-view.jsx`) | round P; S hidden | `tabs` + X=[Export list] + S + P | Mine 53:59 / 62:4556 / 65:7004 / 65:8796 · Incoming 60:2254 / 62:5220 / 65:17530 / 65:20325 · Loading 64:23541 / – / 65:22291 · Empty 64:23696 / – / 65:23007 · Error 64:23844 / – / 65:23725 |
| 5 | `src/components/compare/compare-frame.jsx` (`ComparePageTop`) | `/compare`, `/compare/awarded` + `CompareLoading/Empty/Error` (same file) | Compare prices | title `compare.title`; desc `compare.subtitle`; no S/P | Tabs + Outline sm Export list (`onExport` CSV in `lists-view.jsx` ×2; hidden in Empty) | – | `tabs` + X=[Export list] | Awaiting 67:59 / 68:3477 / 69:4883 / 69:7524 · Awarded 67:1363 / 68:4433 / 69:6443 / 69:8539 · Loading 68:5866 / – / 69:14043 · Empty 68:6010 / – / 69:14752 · Error 68:6152 / – / 69:15463 |
| 6 | `src/components/purchase-orders/po-frame.jsx` (`PoPageTop`) | `/purchase-orders`, `/approval`, `/completed` + `po-states.jsx` | Purchase orders | title `purchaseOrders.title`; desc `purchaseOrders.subtitle`; S Export list → `onExport` (CSV, `po-list-view.jsx:124`; disabled in empty); P New purchase order → `NEW_PO_HREF` `/rfq/new` | Tabs via `tabs` prop; no row buttons | round P; S hidden | `tabs` + S + P | In progress 72:59 / 73:6097 / 78:6092 / 78:9845 · Approval 72:1384 / 73:6783 / 78:7743 / 78:10946 · Completed 72:2162 / 73:7419 / 78:8749 / 78:11711 · Loading 73:9063 / – / 78:17216 · Empty 73:9201 / – / 78:17931 · Error 73:9337 / – / 78:18652 |
| 7 | `src/components/receiving/receiving-frame.jsx` (`ReceivingPageTop`) | `/receiving`, `/receiving/receipts`, `/receiving/returns` + `receiving/states.jsx` | Receiving & returns | title `receiving.title`; desc `receiving.subtitle`; S Export list → `onExport ?? comingSoon` (disabled w/o onExport); P New return request → `actions.newReturn()` (`?return=new`) | Tabs (own row, `justify-start`), no row buttons | round P; S hidden | `tabs` + S + P | Awaiting 74:59 / 74:2966 / 78:25956 / 78:29149 · Receipts 74:1357 / 74:3811 / 78:27005 / 78:29955 · Returns 74:2161 / 74:4473 / 78:28100 / 78:30807 · Loading 76:7539 / – / 78:38510 · Empty 76:7676 / – / 78:39225 · Error 76:7811 / – / 78:39937 |
| 8 | `src/components/marketplace/market-frame.jsx` (`MarketPageTop`; also `MarketLoading/Empty/Error` same file) | `/marketplace`, `/deals`, `/bought-before` | Marketplace | title `marketplace.title`; desc `marketplace.subtitle`; S Request prices → `RFQ_HREF` `/rfq/new`; P Cart · n → `CART_HREF` `/marketplace/cart` (label `actions.cart` / `crumbs.cart`) | Tabs via `tabs` prop; no row buttons | round P (cart icon); S hidden | `tabs` + S + P | All 84:929 / 92:4625 / 95:7247 / 95:11405 · Deals 86:927 / 92:5625 / 95:9031 / 95:12640 · Bought before 86:2389 / 92:6275 / 95:10283 / 95:13621 · Loading 90:3981 / – / 95:20504 · Empty 90:4150 / – / 95:21321 · Error 90:4304 / – / 95:22134 |
| 9 | `src/components/listings/listings-frame.jsx` (`ListingsPageTop`) | `/listings`, `/listings/paused`, `/listings/ended` + `listings/states.jsx` | My listings | title `listings.title`; desc `listings.subtitle`; P List a product → `onNew` (sheet in place) or `NEW_HREF` `/listings?sheet=new` | Tabs via `tabs` prop | round P | `tabs` + P | Active 98:59 / 103:4933 / 106:8534 / 106:12368 · Paused 98:1409 / 103:5998 / 106:10228 / 106:13511 · Ended 98:2216 / 103:6665 / 106:11275 / 106:14318 · Loading 100:5587 / – / 106:25136 · Empty 100:5722 / – / 106:25847 · Error 100:5857 / – / 106:26564 |
| 10 | `src/components/sales-orders/so-frame.jsx` (`SoPageTop`) | `/sales-orders`, `/in-progress`, `/completed` + `so-states.jsx` | Sales orders | title `salesOrders.title`; desc `salesOrders.subtitle`; A=[Outline Export orders `onExport`]; P = same Export (round at <lg) | Tabs via `tabs` prop | round P = Export | `tabs` + S=Export orders (Outline at lg+, per Figma; P only for the 768 round). Builder: check 109:1773 vs 113:6932 | New 109:1773 / 113:6932 / 115:7351 / 115:11007 · In progress 109:2749 / 113:7545 / 115:8827 / 115:11940 · Completed 109:3559 / 113:8214 / 115:9915 / 115:12788 · Loading 112:4051 / – / 115:21242 · Empty 112:4195 / – / 115:21953 · Error 112:4343 / – / 115:22670 |
| 11 | `src/components/invoices/inv-frame.jsx` (`InvPageTop`) | `/invoices`, `/invoices/purchases`, `/invoices/payments` + `inv-states.jsx` | Invoices & payments | title `invoices.title`; desc `invoices.subtitle`; A=[Outline Export statement = `<a href={exportHref} download onClick={onExport}>` (toast) or disabled, Default Record payment `onRecord` (`?record=1`)]; P Record payment (round) | Tabs via `tabs` prop | round P; Export dropped (as Figma) | `tabs` + S=Export statement + P=Record payment. Note: S is a download `<a>`, so either keep `actions` or let `ActionButton` take `download` | Sales 117:59 / 120:6628 / 123:9404 / 123:13207 · Purchases 117:1357 / 120:7634 / 123:11016 / 123:14268 · Payments 117:2162 / 120:8298 / 123:12112 / 123:15120 · Loading 120:5369 / – / 123:28324 · Empty 120:5519 / – / 123:29039 · Error 120:5671 / – / 123:29760 |
| 12 | `src/components/reports/reports-frame.jsx` (`ReportsPageTop`) | `/reports`, `/reports/ageing`, `/reports/expiry` + `reports/states.jsx` | Reports | title `reports.title`; desc `reports.subtitle`; P Export report → `onExport` (= `exp.show`, export dialog) | Tabs via `tabs` prop | round P | `tabs` + P | P&L 130:59 / 132:4865 / 134:25266 / 134:29097 · Ageing 130:1484 / 132:5935 / 134:26719 / 134:30099 · Expiry 130:2413 / 132:6664 / 134:27935 / 134:31073 · Loading 132:3595 / – / 134:37483 · Empty 132:3751 / – / 134:38199 · Error 132:3902 / – / 134:38916 |
| 13 | `src/components/providers/providers-frame.jsx` (`ProvidersPageTop`) | `/providers`, `/providers/buyers`, `/providers/directory` + `providers-states.jsx` | Providers | title `providers.title`; desc `providers.subtitle`; A=[Outline Export list `onExport` (CSV), Default Invite provider `onInvite` (`?invite=1`)]; P Invite (round) | Tabs via `tabs` prop | round P; Export dropped | `tabs` + S=Export list + P=Invite | I buy from 140:59 / 140:2975 / 144:7846 / 144:11642 · Buyers 140:1364 / 140:3820 / 144:9457 / 144:12703 · Directory 140:2171 / 140:4486 / 144:10553 / 144:13555 · Loading 143:7446 / – / 144:22873 · Empty 143:7583 / – / 144:23588 · Error 143:7720 / – / 144:24309 |
| 14 | `src/components/notifications/ntf-frame.jsx` (`NtfPageTop`) | `/notifications`, `/orders`, `/stock`, `/payments` + `ntf-states.jsx` | Notifications | title `notifications.title`; desc `notifications.subtitle`; A=[Outline Notification settings `onSettings` (sheet `?settings=1`), Default Mark all as read `onMarkAll` (loading=`marking`)]; P Mark all (round) | Tabs via `tabs` prop | round P; Settings reached from the Channels card | `tabs` + S=Settings + P=Mark all (P needs `loading` → keep `actions` or add `loading` to the action object) | All 155:2900 / 155:3652 / 161:7935 / 161:9241 · Orders 155:4202 / 155:4773 / 161:10105 / 161:10938 · Stock 155:5256 / 155:5823 / 161:11567 / 161:12396 · Payments 155:6302 / 155:6869 / 161:13021 / 161:13850 · Loading 159:6701 / – / 161:24017 · Empty 159:6933 / – / 161:24724 · Error 159:7444 / – / 161:25453 |

## 2. No-tab pages (detail, flow, settings, help)

| # | File | Route | Module | Props today (title / desc / buttons) | <lg today (tablet secondary) | New shape | Figma AR1440 / AR768 / EN1440 / EN768 |
|---|---|---|---|---|---|---|---|
| 15 | `stock/product-detail-view.jsx` | `/stock/products/[id]` | Stock | title product name; desc `stock.product.subtitle` / `subtitleNoProvider`; S Edit product (`comingSoon`); P Add batch (`addBatch(p.id)`) | `<ActionRow>` at page end (lg:hidden): Edit product | actions-only: S + P | 39:2712 / 43:8190 / 43:22141 / 43:23251 |
| 16 | `rfq/rfq-detail-view.jsx` | `/rfq/[id]` | RFQ | title `rfq.detail.title` ({id} · {title}); desc `rfq.detail.subtitle`; A=[Close RFQ Outline if `canClose` (dialog), Compare offers Default (push `/compare/[id]`, disabled w/o offers)]; P Compare (round) only if offers | Close RFQ inside Details card (`closeBtn('w-full lg:hidden')`); Compare inside Offers card (all sizes) | actions-only: S=Close RFQ (if canClose) + P=Compare offers (disabled state kept at lg+) | 56:1388 / 63:4700 / 65:11890 / 65:13002 |
| 17 | `rfq/new-rfq-view.jsx` | `/rfq/new` | RFQ | title `rfq.new.title`; desc `rfq.new.subtitle`; no buttons (submit row at page end) | – | nothing | 58:1396 / 64:4864 / 65:13890 / 65:15917 |
| 18 | `compare/comparison-view.jsx` | `/compare/[rfqId]` | Compare | title `compare.detail.title`; desc `compare.detail.subtitle`; S Export comparison (`exportSoon` toast); P Award the best (`setAward(pick.id)` → `?award=`) only if not awarded and has pick; otherwise A=[Export only] | Export not shown <lg anywhere else; round P Award | actions-only: S=Export comparison + P=Award (when applicable) | 68:1287 / 68:5099 / 69:9400 / 69:10391 |
| 19 | `purchase-orders/po-detail-view.jsx` | `/purchase-orders/[id]` | Purchase orders | title `<bdi>{po.id}</bdi> · {provider}`; desc `detail.subtitle` / `subtitleNoArrival_proposed` with RFQ link (`linkRfq`); A=[Print order (Outline, `window.print`), Send back (Outline, canApprove), Cancel order (Outline, draft → dialog), primary Resubmit / Approve (`?approve=`) / Receive shipment (`/receiving/[id]`)]; P same (round) | `<ActionRow>` (lg:hidden): Print, Cancel (draft), Send back (canApprove) | actions-only: X/S=[Print, Send back \| Cancel] + P | 73:1811 / 73:8082 / 78:12563 / 78:13524 |
| 20 | `receiving/receive-view.jsx` | `/receiving/[poId]` | Receiving | title `receiving.receive.title` ({po}); desc `receive.subtitle` / `receive.subtitleExpected_proposed`; no buttons (Save draft / Confirm in the page-end ActionGroup) | – | nothing | 75:3109 / 76:5788 / 78:31613 / 78:32546 |
| 21 | `marketplace/product-view.jsx` | `/marketplace/products/[productId]` | Marketplace | title product name; desc `marketplace.product.subtitle`; S Request prices → `/rfq/new?product=` | none (S hidden <lg) | actions-only: S | 87:1983 / 93:6111 / 95:14460 / 95:15475 |
| 22 | `marketplace/cart-view.jsx` (2 calls: empty + filled) | `/marketplace/cart` | Marketplace | title `cart.title`; desc `cart.subtitle` (filled only); S Continue shopping → `/marketplace` | `<ActionRow>` (lg:hidden): Continue shopping | actions-only: S | 89:2419 / 93:6707 / 95:16257 / 95:18698 |
| 23 | `marketplace/checkout-view.jsx` | `/marketplace/checkout` | Marketplace | title `checkout.title`; desc `checkout.subtitle`; none | – | nothing | 90:2818 / 93:7124 / 95:17162 / 95:19368 |
| 24 | `marketplace/placed-view.jsx` | `/marketplace/placed?pos=` | Marketplace | title `placed.title`; desc `placed.subtitlePending_proposed` / `placed.subtitleApproved`; none | – | nothing | 90:3538 / 93:7515 / 95:17995 / 95:19997 |
| 25 | `listings/listing-detail-view.jsx` | `/listings/[id]` | My listings | title product name; desc `detail.subtitleDraft_proposed` / `subtitleDeal` / `subtitle_proposed`; A per status: active/paused [⋯ menu (End), Pause\|Resume Outline, Edit Default]; draft [⋯ (Delete), Edit Outline, Publish Default]; ended [Relist link Default]; P same (round) | `<ActionRow>` (lg:hidden): Delete/Edit (draft), End, Resume, Pause | actions-only: X=[⋯ menu] + S + P | 99:1834 / 103:7327 / 106:15171 / 106:21201 |
| 26 | `sales-orders/so-detail-view.jsx` | `/sales-orders/[id]` | Sales orders | title `detail.title` ({id}); desc `detail.subtitle`; A=[secondary… (Decline / Cancel / Print waybill), primaryBtn (Accept / Mark ready / Ship / Mark delivered; with tooltip/disabled)]; P round only if not disabled | `<ActionRow>` (lg:hidden): secondary + primaryBtn | actions-only: S…+ P (tooltip-wrapped disabled Accept → keep `actions`) | 110:1755 / 113:8876 / 115:13640 / 115:18904 |
| 27 | `invoices/inv-detail-view.jsx` | `/invoices/[id]` | Invoices | title `detail.title` / `detail.titlePurchase_proposed`; desc `<WithOrderLink>` of `detail.subtitle` / `subtitlePurchase_proposed`; A=[Record payment Outline (sales & balance>0), Send invoice Default] or [Pay invoice]; P Send / Pay (round) | `<ActionRow>` (lg:hidden): same buttons (incl. the primary) | actions-only: S + P | 118:1829 / 120:8958 / 123:15972 / 123:24246 |
| 28 | `reports/by-batch-view.jsx` | `/reports/products/[productId]` | Reports | title `byBatch.title` ({product}); desc `byBatch.subtitle` ({period},{code}); P Export (`exp.show`) | round P | actions-only: P | 131:2490 / 132:7387 / 134:31995 / 134:35594 |
| 29 | `providers/provider-detail-view.jsx` | `/providers/[id]` | Providers | title name; desc `detail.subtitle` or `type · city`; A=[MessageMenu (if contact), Request prices Link Default (not for buyers)]; P Request prices (round) | `<ActionRow>` (lg:hidden): MessageMenu | actions-only: X=[Message menu] + P | 141:3708 / 142:4621 / 144:14407 / 144:17748 |
| 30 | `settings/settings-frame.jsx` (`SettingsFrame`, used by company/branches/users/payment/assistant views + `settings-states.jsx`) | `/settings/{company,branches,users,payment,assistant}` (`/settings` redirects to company) | Settings | title `settings.title`; desc `settings.subtitle`; P only on Branches (Add branch, `?sheet=branch`) and Users (Invite user, `?invite=1`) | round P | Branches/Users: actions-only P; others: nothing | Company 147:60 / 147:1261 / 151:6349 / 151:7659 · Branches 147:2030 / 147:2657 / 151:8501 / 151:9439 · Users 147:3136 / 147:3846 / 151:10111 / 151:11137 · Payment 147:4397 / 147:5100 / 151:11895 / 151:12798 · Assistant 147:5663 / 147:6380 / 151:13463 / 151:14360 · Loading 148:5069 / – / 151:19057 · Error 148:5166 / – / 151:19777 |
| 31 | `help/help-parts.jsx` (`HelpPageTop`; used by `help-home-view.jsx` and `help-states.jsx` `HelpError withTop`) | `/help`, `/help?q=` | Help | title `help.title`; desc `help.subtitle`; P Open ticket (`overlay.open` → `?ticket=1`) | round P | actions-only: P | Help centre 156:2910 / 156:3733 / 161:14475 / 161:15433 · No results 159:7686 / – / 161:26178 |
| 32 | `help/article-view.jsx` | `/help/articles/[articleId]` | Help | title article title; desc `help.article.meta` ({date},{min}); no buttons | – | nothing (brief §5.3 names «Help article» under actions-only; code has no article actions: check 156:4303) | 156:4303 / 156:4824 / 161:16155 / 161:16920 |
| 33 | `help/topic-view.jsx` | `/help/topics/[topicId]` (+ all-articles variant) | Help | title topic title / `search.allTitle_proposed`; desc topic `description` (data) or `help.subtitle`; no buttons | – | nothing | not designed (`_proposed`), no frame |
| 34 | `supply/module-placeholder.jsx` | none: **unused** (no importer in `src`) | – | `title` only | – | sr-only h1 only, or delete (lead, step 4) | – |

Not call sites: `ds-showcase/b-data.jsx` (`PageHeaderSection`) and `ds-showcase/b-data-feedback.jsx` are the lead's.

## 3. Description facts that are not shown anywhere else on the page (deliverable §5.7)

Checked against each page body (cards, tables, alerts, crumbs).

| Page | Description fact | Also shown elsewhere? | Lost |
|---|---|---|---|
| Stock product `/stock/products/[id]` | SKU code; category; main supplier | No. The body has KPIs, chart, assistant and batches; nowhere shows the code, category or supplier | **SKU, category, main supplier** |
| RFQ detail `/rfq/[id]` | sender name («أرسلته {name}»); sent date; offers close | Close date is in the Details card. Sender and sent date are not shown anywhere | **Sender, sent date**. Also from the title: the **RFQ title** (crumb shows only the id) |
| Compare `/compare/[rfqId]` | RFQ title; product count; offer count; close date | The offer count can be read from the offer cards; product count appears only inside the Award dialog | **RFQ title, product count, close date** |
| PO detail `/purchase-orders/[id]` | creator + source (market/RFQ/assistant/manual) + created date; arrival branch + date (today / tomorrow / date / arrived) | Created by/source/date: History card «created» event (only when the first history entry is a draft; RFQ id there is plain text). Branch + expected date: Delivery card. Delivered date: Status card | **Clickable link to the source RFQ** (`linkRfq`); "arrives today/tomorrow" wording (the date is still shown) |
| Receive `/receiving/[poId]` | provider name; shipment/tracking no.; arrived date + time (or expected date) | No. The body has the how-to alert, lines, receiver and summary | **Provider, shipment no., arrival (or expected) date/time** |
| Marketplace product `/marketplace/products/[id]` | product code; category; number of providers selling it | The offers caption shows the offer count. Code and category are not shown | **Product code, category** (crumb also uses `shortName`, so the pack-size suffix "(100 pcs)" is not shown either) |
| Cart `/marketplace/cart` | product count; provider count; one PO per provider | Split alert «طلبك بيطلع في N أمر شراء» + summary subtotal count | none |
| Placed `/marketplace/placed` | PO count; approver; or "approved automatically" | Rows list the POs; the approver is in the card body (pending) | **«انعتمد تلقائي» / "Approved automatically"** (non-pending case) |
| Listing detail `/listings/[id]` | Draft label; near-expiry deal % off; listed-since date; product code | No. There's no status badge, and the Market card shows only the band floor | **Draft status, deal %, listed-since date, code** |
| SO detail `/sales-orders/[id]` | buyer; received when; due date | Buyer: Buyer card. Due: Delivery card «by». Received: Timeline card, but it's hidden when status = new | **Received time on New orders** |
| Invoice detail `/invoices/[id]` | party; order link; due date | Party cards, the Lines card subtitle (same `WithOrderLink`), Details card due date | none |
| P&L by batch `/reports/products/[id]` | period; product code | Period is in the Summary card description (`range`) | **Product code** |
| Provider detail `/providers/[id]` | category (type); city; "On Nabdi since {year}" | City appears only when there's a warehouses row or a city-average rating line | **Category, joined year**; city when those rows are absent |
| Help article `/help/articles/[id]` | updated date; read minutes | No | **Updated date, read time**. Also from the title: the **article title**, because when the article has a topic the last crumb is the topic (link), and the article card starts at the lead |
| Help topic `/help/topics/[id]` | topic description (data, `topic.description`) | Shown on the Help home topic cards, not on the topic page | **Topic description** on this page |
| Dashboard | greeting + Hijri date | Kept: becomes the greeting row | none |
| Module list subtitles (static copy) | Stock «الأقرب انتهاءً يُباع أول», Listings «التشغيلات تنعرض الأقرب انتهاءً أول», Sales orders «جهّزها من التشغيلات الأقرب انتهاءً» | Policy copy, not data | FEFO rule wording only (no data lost) |

## 4. Message keys that become unused (remove from `ar` and `en`)

Searched with grep in `src/` and `tests/`. Each key below is used only by its page header. No unit tests and no `src/lib` / `src/app` code use them.

| Namespace file | Keys to remove | Notes |
|---|---|---|
| `stock.json` | `subtitle`, `product.subtitle`, `product.subtitleNoProvider` | – |
| `assistant.json` | `subtitle` | – |
| `rfq.json` | `subtitle`, `new.subtitle`, `detail.subtitle` | keep `detail.title` (h1) |
| `compare.json` | `subtitle`, `detail.subtitle` | – |
| `purchaseOrders.json` | `subtitle`, `detail.subtitle`, `detail.subtitleNoArrival_proposed`, `detail.createdFrom.{market,rfq,assistant,manual}`, `detail.arrivesToday`, `detail.arrivesTomorrow_proposed`, `detail.arrivesOn_proposed`, `detail.arrivedOn_proposed` | `linkRfq()` and the `name/created/branchName/arrival` locals become dead. `cells.arrivesToday` is in **salesOrders** and stays |
| `receiving.json` | `subtitle`, `receive.subtitle`, `receive.subtitleExpected_proposed` | – |
| `marketplace.json` | `subtitle`, `product.subtitle`, `cart.subtitle`, `checkout.subtitle`, `placed.subtitlePending_proposed`, `placed.subtitleApproved` | – |
| `listings.json` | `subtitle`, `detail.subtitleDraft_proposed`, `detail.subtitleDeal`, `detail.subtitle_proposed` | the `pct`/`code`/`dealPct` locals become dead |
| `salesOrders.json` | `subtitle`, `detail.subtitle` | the `when` local becomes dead |
| `invoices.json` | `subtitle`, `detail.subtitle`, `detail.subtitlePurchase_proposed` | `WithOrderLink` + `MARK` stay (Lines card) |
| `reports.json` | `subtitle`, `byBatch.subtitle` | the `period` local in by-batch becomes dead (`periodLabel` is still used by pnl/filters) |
| `providers.json` | `subtitle`, `detail.subtitle` | the `subtitle`/`description` locals become dead |
| `settings.json` | `subtitle` | – |
| `notifications.json` | `subtitle` | – |
| `help.json` | `subtitle`, `article.meta` | `HelpPageTop` loses its `description` prop |
| `dashboard.json` | `greeting.{morning,evening,morningNone,eveningNone}` change, not removed | Split into sentence + date (e.g. `greeting.date` = `{date} هـ` / `{date} AH`); drop the ` · {date} هـ` tail from the four sentences |

Keep every `title` key (sr-only h1, crumbs, TabsList aria-labels such as `rfq.title` and `compare.title`).

## 5. Skeletons, placeholders, other titles, tests

### Title/description skeleton placeholders (drop them)
| File | Function | Lines |
|---|---|---|
| `supply/shell-skeleton.jsx` | `ShellSkeleton` | `h-9 w-56` (l.17) (lead) |
| `compare/compare-frame.jsx` | `ComparisonLoading` | l.196–197 (A) |
| `stock/stock-states.jsx` | `ProductLoading` | l.44–45 (A) |
| `rfq/states.jsx` | `RfqDetailLoading`, `RfqNewLoading` | l.95–96, l.110–111 (A) |
| `purchase-orders/po-states.jsx` | `PoDetailLoading` | l.88–89 (A) |
| `receiving/states.jsx` | `ReceiveLoading` | l.45–46 (A) |
| `marketplace/market-states.jsx` | `HeaderSkeleton` (used by Product/Cart/Placed Loading) | l.24–31 (B) |
| `listings/states.jsx` | `ListingDetailLoading` | l.89–90 (B) |
| `sales-orders/so-states.jsx` | `SoDetailLoading` | l.88–89 (B) |
| `invoices/inv-states.jsx` | `InvDetailLoading` | l.97–98 (B) |
| `reports/states.jsx` | `ByBatchLoading` | l.98–99 (B) |
| `providers/providers-states.jsx` | `ProviderDetailLoading` | l.89–90 (keep l.91 `h-6 w-72` = tags row) (B) |
| `help/help-states.jsx` | `HelpLoading` home l.22–23, article/topic l.40–41 | (B). The home variant could render `<HelpPageTop/>`'s actions row instead |

The list-state components (Loading/Empty/Error in every module) render the real `*PageTop`, so they follow the component automatically. Not titles: `assistant/states.jsx` l.35 (`h-9` = filter bar) and `notifications/ntf-states.jsx` l.22 (in-card heading).

### Other `type-h2` / visible page titles outside `PageHeader`
- `invoices/invoice-print.jsx:35` and `sales-orders/waybill.jsx:16`: print-only documents. Keep them.
- `nabdi/stat-card.jsx:30`, `ui/avatar.jsx:24`: values, not titles. `compare/lists-view.jsx:230` styles the stat value.
- `app/[locale]/ds/page.jsx:19`, `ds/shell/page.jsx:35`: DS showcase (lead).
- `marketplace/placed-view.jsx:60` `type-h3` card title: content, keep.
- No other page titles were found.

### Tests that may break
| Test | What | Action |
|---|---|---|
| `e2e/providers.spec.mjs:60` | `getByText('Medical supplies · Riyadh · On Nabdi since 1445')` | **breaks** → remove the assertion (B) |
| `e2e/marketplace.spec.mjs:65` | product subtitle `NS-GLV-M100 · مستهلكات · 5 مزوّدين يبيعونه الحين` | **breaks** (B) |
| `e2e/marketplace.spec.mjs:109` | placed subtitle `Split into 2 purchase orders awaiting approval by Fahad Al Qahtani` | **breaks** (B) |
| `e2e/help.spec.mjs:123` | article meta `آخر تحديث 3 جمادى الآخرة 1448 · تقرأها في 4 دقايق` | **breaks** (B) |
| h1 queries `getByRole('heading',{level:1,name})` + `toBeVisible()` | assistant:43, compare:32/54/98, dashboard:23 (`.first()`), help:30/58/95/100/107/122, invoices:40/75/90, listings:47/52/77, marketplace `h1()` helper, notifications:41, providers:38/59/92, purchase-orders:39/44/75, receiving:51/56/98, reports:25/72, rfq:33/55, sales-orders:41/47/57/72, settings:51, stock:39/44/66, `helpers.mjs:43` `expectModulePage` (used by navigation.spec for every module) | Pass if the sr-only h1 keeps the **current title text**. An sr-only element has a 1×1 box, which Playwright counts as visible. They break if the h1 is changed to the crumb text: PO «PO-… · provider», invoice «Tax invoice …», receive «Receive shipment …», SO «Sales order …», by-batch «ربح وخسارة …», Compare «مقارنة عروض …», and Settings (crumb = section, h1 = «الإعدادات»; `navigation.spec:124` also checks it) |
| `helpers.mjs:40` comment "visible h1 = label" | wording only | lead |
| `e2e/settings.spec.mjs:72` `على نبضي من 1446 · 3 فروع` | settings body card, not the header | unaffected |
| Unit tests | none render React and none use subtitle keys | unaffected |

## 6. Builder split

There are no cross-imports between A's and B's module folders (checked).

### Builder A: Dashboard, Stock, Smart assistant, RFQ, Compare prices, Purchase orders, Receiving & returns
- Components: `src/components/dashboard/dashboard-top.jsx` (+ `dashboard-screen.jsx`, `states.jsx` if the greeting fallback needs it) · `src/components/stock/stock-frame.jsx`, `stock/product-detail-view.jsx`, `stock/stock-states.jsx` · `src/components/assistant/assistant-header.jsx` · `src/components/rfq/rfq-frame.jsx`, `rfq/rfq-detail-view.jsx`, `rfq/new-rfq-view.jsx`, `rfq/states.jsx` · `src/components/compare/compare-frame.jsx`, `compare/comparison-view.jsx` · `src/components/purchase-orders/po-frame.jsx`, `purchase-orders/po-detail-view.jsx`, `purchase-orders/po-states.jsx` · `src/components/receiving/receiving-frame.jsx`, `receiving/receive-view.jsx`, `receiving/states.jsx`
- Messages: `messages/{ar,en}/dashboard.json`, `stock.json`, `assistant.json`, `rfq.json`, `compare.json`, `purchaseOrders.json`, `receiving.json`
- Tests: `tests/e2e/{dashboard,stock,assistant,rfq,compare,purchase-orders,receiving}.spec.mjs`

### Builder B: Marketplace, My listings, Sales orders, Invoices & payments, Reports, Providers, Settings, Notifications, Help
- Components: `src/components/marketplace/market-frame.jsx`, `product-view.jsx`, `cart-view.jsx`, `checkout-view.jsx`, `placed-view.jsx`, `market-states.jsx` · `src/components/listings/listings-frame.jsx`, `listing-detail-view.jsx`, `states.jsx` · `src/components/sales-orders/so-frame.jsx`, `so-detail-view.jsx`, `so-states.jsx` · `src/components/invoices/inv-frame.jsx`, `inv-detail-view.jsx`, `inv-states.jsx` · `src/components/reports/reports-frame.jsx`, `by-batch-view.jsx`, `states.jsx` · `src/components/providers/providers-frame.jsx`, `provider-detail-view.jsx`, `providers-states.jsx` · `src/components/settings/settings-frame.jsx` · `src/components/notifications/ntf-frame.jsx` · `src/components/help/help-parts.jsx`, `article-view.jsx`, `topic-view.jsx`, `help-states.jsx`
- Messages: `messages/{ar,en}/marketplace.json`, `listings.json`, `salesOrders.json`, `invoices.json`, `reports.json`, `providers.json`, `settings.json`, `notifications.json`, `help.json`
- Tests: `tests/e2e/{marketplace,listings,sales-orders,invoices,reports,providers,settings,notifications,help}.spec.mjs`

### Shared / lead-only (neither builder edits these)
- `src/components/nabdi/page-header.jsx` (API: `title, tabs, primary, secondary, extra, actions, greeting`). Both builders depend on it, so it must land first. Three needs come from the call sites: (a) an `actions`-style escape hatch for custom buttons: download `<a>` (Invoices Export), `loading` (Notifications Mark all), tooltip-wrapped disabled primary (SO Accept), `RowMenu`/`MessageMenu` triggers (Listing, Provider); (b) desktop P disabled state (RFQ detail Compare); (c) `greeting` server-safe (DashboardTop is an async **server** component, and page-header is `'use client'`, which is fine as long as only serialisable props/elements are passed).
- `src/components/ds-showcase/*`, `docs/DS_CHANGES.md`, `src/components/supply/shell-skeleton.jsx`, `src/components/supply/module-placeholder.jsx` (unused), `src/components/supply/action-row.jsx` (tablet rows, unchanged).
- `tests/e2e/helpers.mjs` (`expectModulePage`), `tests/e2e/navigation.spec.mjs`, `tests/e2e/language-switch.spec.mjs`.
- `messages/{ar,en}/common.json`: no change needed.
