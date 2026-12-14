# Nabdi Supply · Wave 4 screen map: Marketplace + checkout, My listings, Sales orders

This is a read-only survey of the approved Figma file `JQwXya61gTBSESpw5yfQRy`, done 2026-12-14. It covers three pages: Marketplace `3:10`, My listings `3:11` and Sales orders `3:12`.
- **AR 1440:** every frame was dumped node by node: auto-layout, sizes, tokens, component sets and variants, text and prototype links.
- **AR 768:** dumped for layout, hidden columns and the 768-only links.
- **EN 1440:** dumped for copy.
- **EN 768:** not dumped (EN 1440 copy + AR 768 layout cover them; §5.6).

Nothing in Figma or the repo was changed except this file.

Companion docs. Don't repeat them here; reference them:
- `docs/WAVE3_SCREEN_MAP.md` §1: the reading rules, the code-component table and the Wave 2 patterns table. They all apply unchanged here.
- `docs/WAVE0_DS_MAP.md`: the per-set DS spec, the shell (§3) and the known DS gaps (§6).
- `design-sync.json`: Figma set → code file.
- `docs/DATA_MODEL.md`: collections and the numbered decisions. This map cites them as "decision N" (the running numbers 1–47 in DATA_MODEL §6) or "§3.N" (the Figma-conflict list).
- `docs/WAVE1_SEED_MAP.md` §7 (Listings), §8 (Market), §13 (Sales): the data values seen in these frames. They are not repeated; this map points elements at fields.
- `src/lib/domain/po-status.js`: the PO **and** SO state machines (`SO_TRANSITIONS`, `nextSo`, `SO_STEPS`).
- `src/lib/server/procurement.js`: `createPurchaseOrderLocked`, `advancePoLocked`, `allocateDocNoLocked` (lead-owned, Wave 3).
- `src/lib/server/stock-actions.js`: `writeOffMax` and the batch-hold writes (lead-owned).
- `src/lib/server/assistant.js`: `acceptLocked` and the private listing helpers this wave must share (§5.1).

## 1. How to read this map

Same rules as `docs/WAVE3_SCREEN_MAP.md` §1, which itself extends WAVE2 §1:
- Reference = AR 1440. Frame ids are given AR / EN × 1440 / 768.
- **Order is logical (start → end).** Figma returns RTL row children visually left→right; every list here is already reversed into reading order. Example: the Listings stats row reads in Figma `[Views, Profit, Sales, Listed]`; logically it is Listed → Sales → Profit → Views.
- Button order: primary rightmost in AR, last (right) in EN, overlay footers included.
- Widths: content 1120 at 1440, 656 at 768. Fixed widths only for overlays (Dialog 512, Sheet 400), the Order Summary column (380), the Buy card (360) and filter controls.
- Copy is word for word «AR» / "EN". LRM marks are not part of the messages. Numbers through `formatMoney` / `formatPercent` / `formatNumber` inside `<bdi>`. Ids (PO-, SO-, B-, SHP-, INV-) LTR via `ltr()` or `<bdi dir="ltr">`.
- Data cells name `collection.field` or say "derived".
  - Money: whole riyals in KPIs; 2 decimals in tables of prices, cards, cart, checkout, overlays and the detail totals (Figma does so).
  - Dates: Hijri first. List cells use the short Hijri form Figma shows («29/06/1448», «11/1449» for month-only expiries) or the long form («3 رجب 1448»), as noted per cell.
- **"Not wired"** = a cross-page target Figma can't link (each page is its own prototype flow). The target given is a **proposal**.
- Message keys ending `_proposed` hold copy for undesigned flows; the design chat confirms them.
- **Page pattern** (`docs/CODING_CONVENTIONS.md`): tabs are sub-routes; overlays are client state mirrored in a query param; writes go through `src/app/api/actions/<module>/<action>/route.js` and run inside `withStoreLock`.

**Wave 4 additions to the component table in WAVE3 §1** (all exist in `design-sync.json` unless marked):

| Group | Components |
|---|---|
| Commerce | `nabdi/product-card.jsx` (Figma **Service Card** 36:299 is used as the product card), `nabdi/offer-card.jsx` (Offer Card 36:235), `nabdi/price-tag.jsx` (Price Tag: Type=From / Sale / Default), `nabdi/cart-item.jsx` (Cart Item 37:356, Type=Product), `nabdi/order-summary.jsx` (Order Summary 37:445) |
| Forms | `nabdi/radio-card.jsx` (payment), `nabdi/currency-input.jsx` (price in the listing sheets), `nabdi/date-field.jsx` + `nabdi/date-picker.jsx` (Deliver by, Ship date, Arrives), `nabdi/quantity-stepper.jsx` (local; the cart stepper, §2.D-3) |
| Send to buyer | `supply/channel-rows.jsx` (WhatsApp / SMS / Email / Print, never app-only; §4.7) |
| Totals | `supply/summary-box.jsx` (Buy card totals, sheet summaries, Pause / Decline dialog lines, detail totals) |

**Wave 3 patterns to reuse** (besides the Wave 2 table in WAVE3 §1):

| Need | File |
|---|---|
| Detail page with Columns of equal-height cards + `flex-1` spacer | `purchase-orders/po-detail.jsx` |
| Dialog with key-value lines + alert + destructive footer | `purchase-orders/approve-dialog.jsx`, `receiving/confirm-dialog.jsx` |
| Sheet with form + summary + footer | `receiving/return-sheet.jsx`, `rfq/submit-offer-sheet.jsx` |
| Toast with an action button | `compare/awarded-toast` pattern (`notify.success(title, { description, action })`) |
| Status badge table → display status | `lib/domain/purchase-orders.js` (`poDisplayStatus`), `lib/domain/dashboard.js` (`soDisplayStatus`) |

---

## 2. Marketplace (page `3:10`)

Sections on the page: **Browse** `83:57`, **Product** `87:1981`, **Checkout** `89:2417`, **States** `90:3979`.

**Routes** (new; the current `marketplace/page.jsx` renders `ModulePlaceholder`):

| Route | Screen | Notes |
|---|---|---|
| `/marketplace` | All products tab | `?q=&provider=&category=&delivery=&chips=&page=` |
| `/marketplace/deals` | Near-expiry deals tab | `?expiry=60&page=` |
| `/marketplace/bought-before` | Bought before tab | `?period=90&page=` |
| `/marketplace/products/[productId]` | Product (offers + buy) | `?offer=<offerId>` = the chosen offer (default: cheapest) |
| `/marketplace/cart` | Cart | |
| `/marketplace/checkout` | Checkout | redirects to `/marketplace/cart` if the cart is empty |
| `/marketplace/placed?pos=PO-…,PO-…` | Order placed | reads the POs by id; no cart state needed (reload-safe) |

Visibility: module key `marketplace` (`domain/visibility.js`). role-purchasing and role-admin have it; role-sales doesn't. Branch rules don't hide the marketplace (any branch can buy), but the Delivery branch Select lists only the user's branches.

### 2.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| All products | `84:929` | `92:4625` | `95:7247` | `95:11405` |
| Deals | `86:927` | `92:5625` | `95:9031` | `95:12640` |
| Bought before | `86:2389` | `92:6275` | `95:10283` | `95:13621` |
| Product (gloves M) | `87:1983` | `93:6111` | `95:14460` | `95:15475` |
| Cart | `89:2419` | `93:6707` | `95:16257` | `95:18698` |
| Checkout | `90:2818` | `93:7124` | `95:17162` | `95:19368` |
| Order placed | `90:3538` | `93:7515` | `95:17995` | `95:19997` |
| Loading | `90:3981` | — | `95:20504` | — |
| Empty | `90:4150` | — | `95:21321` | — |
| Error | `90:4304` | — | `95:22134` | — |

**Shell (all frames):** Sidebar with the Marketplace item active (`shop`). Counts seen: assistant 6, RFQ 3, Sales orders 2, notifications 5. All come from `shellCounts` (`domain/counts.js`); nothing new for this module. Dashboard Header crumb «الرئيسية › السوق» / "Home › Marketplace"; header search placeholder «دوّر على منتج، تشغيلة أو طلب» (shell, already built).

**Page Header Desktop (the three tabs):**

| Element | DS → code | Props | Icon | AR | EN | Data / link |
|---|---|---|---|---|---|---|
| Title | Page Header | Desktop | — | السوق | Marketplace | — |
| Subtitle | description | — | — | اشترِ من مزوّدين نبضي مباشرة: قارن الأسعار والصلاحية والتوصيل، وأضف للسلة. | Buy straight from Nabdi providers: compare price, shelf life and delivery, then add to cart. | — |
| Secondary | Button Outline default, icon start | — | `document-text` | اطلب تسعير | Request prices | Not wired → `/rfq/new` (proposal; with `?product=<id>` on the Product page) |
| Primary | Button Default default, icon start | — | `shopping-cart` | السلة · 3 | Cart · 3 | → Cart `89:2419`. `{count}` = number of cart **lines** (`cart.lines.length`, seed 3). Empty cart → label `crumbs.cart` «السلة» without the count |

**768:** Page Header Mobile: title + one round Icon Button Default `shopping-cart` (→ Cart 768 `93:6707`; aria `actions.cartAria`). Request prices is dropped at 768 (proposal: put it in the mobile filter sheet footer as a link, or leave it to the RFQ module).

**Tabs** (Tabs Segmented, 3 tabs, 327×37 at 1440, hug at 768): «كل المنتجات · عروض قرب الانتهاء · اشتريتها قبل» / "All products · Near-expiry deals · Bought before". Each is wired to its twin frame. In code: `ui/tabs.jsx` rendered as links to the three sub-routes (Stock pattern). No count badges on these tabs.

### 2.1 All products tab

**(a) Frames:** AR 1440 `84:929` · AR 768 `92:4625` · EN 1440 `95:7247` · EN 768 `95:11405`.

**(b) Layout, 1440** (Content `gap-6`):
1. Page Header + Tabs (2.0).
2. **Alert Info** (assistant tip), full width.
3. **Filter Bar Desktop** (1120×86): controls row + chip row with the result count at the logical end.
4. **Grid**: Service Cards 262×336, `grid-cols-4 gap-6`, 2 rows (page size 8).
5. **Pagination** row: summary text at start, pager at end.

**768:** tip alert full width; Filter Bar Mobile (Search fill + Icon Button Outline `filter` opening the filter sheet, WAVE2 pattern); chips row scrolls; grid `grid-cols-2 gap-4`, cards 316 wide, 4 rows; pagination summary hidden, pager centred.

**(c) Elements**

Assistant tip (Alert, Variant=Info, icon `lamp-charge` as in Wave 2 tips):

| Element | AR | EN | Data |
|---|---|---|---|
| Title | المساعد: قفازات M تكفيك 9 أيام بس | Assistant: your size M gloves last only 9 more days | Derived from the **top open `reorder` recommendation** of the current branch (`recommendations` where `type:'reorder'`, `status:'open'`, highest `priority`/`effect`). `{product}` = `products.name` short form, `{days}` = cover days (`onHand / avgDaily30`). ⚠ Seed: gloves M has 2,400 on hand and an open **list** card (rec-079); the top reorder cards are syringes (rec-066), masks (rec-070), caps (rec-077), gauze (rec-078). With data the tip names one of those. Hide the alert when there is no open reorder card |
| Body | أرخص عرض الحين 22.40 ر.س من مستودع الخليج الطبي، أقل من آخر شراء بـ 1.60 ر.س للعلبة. ننصحك تطلب 200 علبة. | The cheapest offer now is SAR 22.40 from Gulf Medical Depot, SAR 1.60 a box below your last purchase. We suggest ordering 200 boxes. | `{price}` = min `marketOffers.priceHalalas` for the product; `{provider}` = its `providers.name`; `{saving}` = last buy price (derived, decision 6.24) − cheapest; `{qty}` = `rec.qty` + unit. No last purchase → `tip.bodyNoHistory_proposed`. Negative saving → same `_proposed` body |
| Link | — | — | Not wired. Proposal: the whole alert links to `/marketplace/products/[productId]?offer=<cheapest>` |

Filter Bar Desktop (`nabdi/filter-bar.jsx`), controls in logical order:

| Control | DS | Width | AR | EN | Behaviour |
|---|---|---|---|---|---|
| Search | Search Input with ⌘K hint | 428 | دوّر على منتج أو رمز أو مزوّد | Search a product, code or provider | matches `products.name.{ar,en}`, `products.code`, `products.aliases`, `providers.name` of any offer. `?q=` |
| Provider | Select | 180 | كل المزوّدين | All providers | options = providers with ≥ 1 offer (`marketOffers.providerId`), sorted by name |
| Delivery | **Date Field slot** holding a preset | 200 | يوصل خلال 3 أيام | Delivers within 3 days | ⚠ Figma puts a non-date filter in the Date Field slot (same gap as Wave 3 period presets). Build as **Select** with options any / 1 / 2 / 3 / 5 days (`filters.delivery.*`); filter = any offer with `deliveryDays ≤ n` |
| Category | Select | 160 | كل الفئات | All categories | `products.category` values |
| Reset | Button Ghost→**Outline** sm, icon `refresh` | 120 | مسح الفلاتر | Clear filters | clears all params. (Memory rule "no ghost text buttons": Outline) |
| Chips | Filter Chip State=Selected, removable | hug | مستهلكات · أجهزة | Consumables · Devices | selected categories (multi). Figma shows both the Category Select and chips: **chips = the selected categories**; the Select adds one. Removing a chip drops it |
| Clear all | Button Outline sm | hug | مسح الكل | Clear all | only when ≥ 1 chip |
| Results | Body sm muted at logical end | — | 248 منتج | 248 products | count of products after filters (`filters.results.products`). Seed has **47** market products (WAVE1 §8): the number is derived |

Product card (Figma **Service Card** set 36:299 → `nabdi/product-card.jsx`; one card per **product**, not per offer):

| Slot (top → bottom) | AR (gloves) | EN | Data |
|---|---|---|---|
| Image area | product image placeholder tile | — | `products.image` doesn't exist → category icon tile (`box` / `health` / `mask`), as Stock |
| Title (2 lines max) | قفازات نيتريل M (100 قطعة) | Nitrile gloves M (100 pcs) | `products.name` |
| Description | من 5 مزوّدين · ★ 4.8 أعلى تقييم | 5 providers · top rating ★ 4.8 | `{count}` = distinct `providerId` among the product's offers; `{rating}` = max `providers.rating` among them (`supply/rating.jsx` style ★ `text-warning`). ⚠ BP monitor card shows «من مزوّدين» without a number: that is the AR dual (2), so `card.providers` with `two` renders «من مزوّدين» correctly |
| Line 1, icon `truck-fast` | خلال يومين | In 2 days | min `deliveryDays` among offers (`card.deliversIn`) |
| Line 2, icon `box` | 3,200 علبة | 3,200 boxes | Σ `marketOffers.available` (= `marketStats.available`) + unit |
| Price | Price Tag Type=From sm: يبدأ من 22.40 ر.س | From SAR 22.40 | min `priceHalalas` (2 decimals) |
| CTA | Button Default sm full width: أضف للسلة | Add to cart | → Cart in Figma. Code: adds the **cheapest offer** at its `minQty` (proposal; toast `toasts.added_proposed` with «شوف السلة» action), stays on the page. Card body (not the CTA) → Product page |

Cards seen (AR 1440, in order): saline, syringes, gauze, gloves M, thermometer, glucose strips, BP monitor, masks. Only the gloves card body is wired (→ `87:1983`); in code every card links to `/marketplace/products/[productId]`.

Sort: not designed. Proposal: products the branch is short on first (open reorder recs), then by `marketStats.sold30d` desc.

Pagination: «عرض 1 إلى 8 من 248 منتج» / "Showing 1 to 8 of 248 products" (`pager.products`), page size **8** at both widths (Figma).

**(d) Interactions**
- Tabs → `/marketplace/deals`, `/marketplace/bought-before` (wired to twins).
- Card body → Product (wired for gloves only); CTA → Cart (wired; code = add + toast, see above).
- Cart button → `/marketplace/cart` (wired).
- Request prices → `/rfq/new` (not wired).
- Language Switch → EN twin.

### 2.2 Near-expiry deals tab

**(a) Frames:** AR 1440 `86:927` · AR 768 `92:5625` · EN 1440 `95:9031` · EN 768 `95:12640`.

**(b) Layout, 1440:** Page top · **Alert Warning** · Filter Bar (no chip row) · Offer Card grid `grid-cols-3 gap-6` (Figma cards 296×406), 2 rows (page size 6) · Pagination. **768:** `grid-cols-2`, 3 rows.

**(c) Elements**

Alert Warning (the variant's default icon):

| Element | AR | EN |
|---|---|---|
| Title | تشغيلات قرب انتهاء صلاحيتها بسعر أقل | Batches close to expiry, at a lower price |
| Body | كل عرض يوضح تاريخ انتهاء التشغيلة. اشترِ الكمية اللي تقدر تصرفها قبل التاريخ، والمساعد ينبهك لو تجاوزت استهلاكك. | Each deal shows the batch expiry date. Buy only what you can use before then; the assistant warns you if you go over your usage. |

Filter Bar: same as 2.1 except the Date Field slot reads «تنتهي بعد 60 يوم أو أكثر» / "Expires in 60+ days" → Select `filters.expiry.*` (any / 30 / 60 / 90 days; filter `daysToExpiry(offer.expiry) ≥ n`). Results «36 عرض» / "36 deals" (`filters.results.deals`; seed 36 deals = `marketOffers.isDeal`).

Offer Card (set 36:235 → `nabdi/offer-card.jsx`; **one card per deal offer**):

| Slot | AR (first card) | EN | Data |
|---|---|---|---|
| Badges (top start) | Badge Offer Solid «عرض» + Badge Sale Solid «−20%» | "Offer" · "−20%" | gold = offers only (DS rule). `{pct}` = round((was − price) / was × 100) |
| Title | product name | — | `products.name` |
| Provider · qty | شركة الواحة للمستلزمات · 400 علبة | Al Waha Supplies Co. · 400 boxes | `providers.name`, `marketOffers.available` |
| Price | Price Tag Type=Sale sm: was 12.00 (struck), now 9.60 | same | `wasPriceHalalas`, `priceHalalas` |
| Expiry line, icon `clock` | التشغيلة تنتهي 11/1448 · بعد 4 أشهر | Batch expires 11/1448 · in 4 months | `expiry` short Hijri month/year + `deal.left` (whole months from `settings.today`) |
| CTA | Button **Variant=Offer** (gold) sm full width: أضف للسلة | Add to cart | gold allowed (deal). Adds this offer at `minQty` + toast (proposal); Figma → Cart |

⚠ DS: Offer Card's RTL badge row clips the Sale badge in AR (DESIGN_LOG; WAVE0 §6). In code the badges are a `flex gap-2` row; no clipping.

Card body → Product page with `?offer=<offerId>` (not wired; proposal). Sort (proposal): biggest discount first, ties by soonest expiry.

Pagination «عرض 1 إلى 6 من 36 عرض» (`pager.deals`), page size 6.

### 2.3 Bought before tab

**(a) Frames:** AR 1440 `86:2389` · AR 768 `92:6275` · EN 1440 `95:10283` · EN 768 `95:13621`.

**(b) Layout:** Page top · Filter Bar (date slot «آخر 90 يوم» / "Last 90 days" → period Select `filters.period.*`) · Card with Data Table · Pagination. Results «34 منتج» / "34 products".

**(c) Table** (`nabdi/data-table.jsx`), one row per **product** bought on the marketplace or by PO in the period (derived, decision 6.24: `boughtBefore` is not stored):

| Col (logical) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | name Label sm + code Caption | `products.name`, `products.code` | shown |
| Last order | آخر طلب / Last order | «200 علبة · PO-1448-118» / «27 جمادى الآخرة 1448» | latest PO line for the product (any source) in the period: `qty`, `po.id` (`<bdi>`), `po.createdAt` long Hijri | hidden |
| Last price | آخر سعر / Last price | «آخر سعر 24.00 ر.س» / «مستودع الخليج الطبي» | that line's `priceHalalas`, the PO's provider | hidden |
| Versus now | مقارنة بالحين / Versus now | Badge Soft | cheapest current offer vs last price: lower → «أرخص الحين» Success / "Cheaper now"; equal → «نفس السعر» Secondary / "Same price"; higher → «أغلى الحين» Warning / "Pricier now"; no offer → `bought.compare.unavailable_proposed` Outline | shown |
| Best price now | أفضل سعر الحين / Best price now | AR/Price «22.40 ر.س» | min offer `priceHalalas` | shown |
| ⋯ | — | Icon Button Ghost sm `more` | not designed. Proposal menu: «شوف العروض» → product page; «اطلبه مرة ثانية» → add the cheapest offer at last qty | shown |

Row 1 → Product (wired). In code every row links to `/marketplace/products/[productId]`. Pagination «عرض 1 إلى 6 من 34 منتج», page size 6.

### 2.4 Product page (gloves M, `prd-gloves-m`)

**(a) Frames:** AR 1440 `87:1983` · AR 768 `93:6111` · EN 1440 `95:14460` · EN 768 `95:15475`.

**(b) Layout, 1440** (`gap-6`):
1. Crumb «الرئيسية › السوق › قفازات نيتريل M» (`supply/page-crumbs.jsx`, last = short product name).
2. Page Header: title + subtitle + Secondary «اطلب تسعير» only (no primary).
3. **Card / Offers** full width: titles + Data Table.
4. **Columns** `grid-cols-[1fr_360px] gap-6`, equal height: **Card / Market** (736) then **Card / Buy** (360). Logical order Market → Buy (Buy sits at the logical end).

**768:** Page Header Mobile with **no** action; order Offers → Market → Buy, all full width.

**(c) Elements**

Page Header:

| Element | AR | EN | Data |
|---|---|---|---|
| Title | قفازات نيتريل M (100 قطعة) | Nitrile gloves M (100 pcs) | `products.name` |
| Subtitle | NG-M-100 · مستهلكات · 5 مزوّدين يبيعونه الحين | NG-M-100 · Consumables · 5 providers selling it now | `products.code` (⚠ Figma shows the alias; decision 2 → canonical `code`), category label, distinct providers (`product.subtitle`) |
| Secondary | اطلب تسعير (`document-text`) | Request prices | → `/rfq/new?product=<id>` (not wired) |

Card / Offers:
- Title «عروض المزوّدين» / "Provider offers"; caption «5 عروض · مرتبة بالسعر · السعر للعلبة قبل الضريبة» (`product.offers.caption`).
- Rows = `marketOffers` for the product, sorted by `priceHalalas` asc. The **chosen** row (`?offer=`, default cheapest) shows the selected row style (`bg-primary-soft` + start border, as Wave 3 Compare "recommended" row). Clicking a row selects it (updates the Buy card; replace URL).

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Provider | المزوّد / Provider | name Label + «★ 4.8 · 126 طلب منفّذ» | `providers.name`, `rating`, `ordersFulfilled` (⚠ seed Gulf: 4.6 / 126; data wins). 768: «★ 4.8 · يوصل خلال يومين» (`providerMetaMobile`) | shown |
| Batch | التشغيلة / Batch | «B-2611-0412» / «تنتهي 11/1449» | `batchNo` (`<bdi>`), `expiry` short. ⚠ seed `off-gl-m-gulf` is **B-2611-0458** (B-2611-0412 is one of *our* batches; WAVE1 §8) | hidden |
| Delivery | التوصيل / Delivery | «يومين» / «3 رجب 1448» | `deliveryDays` (`product.offers.days`), date = today + days, long Hijri | hidden |
| Highlight | ميزة / Highlight | Badge Soft | derived, one per row, first match wins: cheapest → «أرخص سعر» Success; latest expiry → «أطول صلاحية» Primary; min deliveryDays → «أسرع توصيل» Secondary; else «متوفر» Secondary | shown |
| Price | سعر العلبة / Price per box | AR/Price 2 decimals | `priceHalalas` | shown |
| ⋯ | — | Icon Button Ghost sm | proposal: «اختر هذا العرض» (`actions.chooseOffer`), «شوف المزوّد» → `/providers/[id]` | shown |

Seed rows (gloves M): Gulf 22.40 · Al Waha 23.00 · Al Yasmeen Al Oula 23.20 · Al Shifa 23.60 · Al Nukhba 23.90.

Card / Market (two columns of key-value pairs, `grid-cols-2 gap-6`, then `flex-1` spacer, then Alert Info pinned to the bottom):

| Column | Label AR / EN | Value | Data |
|---|---|---|---|
| Your stock | مخزونك الحين / Your stock now | 380 علبة | Σ live batches `qtyOnHand − qtyReserved` for the product in the current branch (⚠ seed 2,400; data wins) |
| | تصرف باليوم / Used per day | 42 علبة | `products.avgDaily30` |
| | يكفيك / Lasts | 9 أيام | onHand / avgDaily30, floor (`coverDays`) |
| Market | متوسط سعر السوق / Market median price | 23.10 ر.س | `marketStats.medianHalalas` |
| | انباع في السوق / Sold on the market | 12,400 علبة | `marketStats.sold30d` |
| | متوفر عند المزوّدين / Available from providers | 3,200 علبة | `marketStats.available` |

Alert Info: «المساعد ينصحك تطلب 200 علبة» / «تكفيك لين 6 شعبان 1448 مع مخزون الأمان، والعرض الأرخص يوفر عليك 320 ر.س عن آخر شراء.» Data: open `reorder` rec for this product → `rec.qty`, coverage date = today + (onHand + qty)/avgDaily30 − safetyStockDays, saving = (lastPrice − cheapest) × qty. No open reorder rec → `product.market.adviceNone_proposed` (or hide). With seed data gloves M has a **list** rec, so the alert hides.

Card / Buy (360; `p-6 gap-4`):

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title | — | اشترِ من العرض المختار | Buy the chosen offer | — |
| Offer tile | `supply/list-row.jsx` icon `shop` `primary-soft` | مستودع الخليج الطبي / «★ 4.8 · B-2611-0412 · تنتهي 11/1449» | Gulf Medical Depot / "★ 4.8 · B-2611-0412 · expires 11/1449" | chosen offer |
| Quantity | Field + Input (number), required | الكمية (علبة) · 200 | Quantity (box) | default = open reorder rec qty, else `minQty`. Help «أقل طلب 50 علبة · المتوفر 1,200» → `minQty`, `available`. Validation `buy.errors.*` (`_proposed`). Figma has no stepper here: plain Input |
| Totals | `supply/summary-box.jsx` | «200 × 22.40 ر.س» 4,480.00 · «ضريبة القيمة المضافة 15%» 672.00 · «الإجمالي مع الضريبة» **5,152.00** | same | `totals()` from `lib/money.js` |
| Primary | Button Default full width, icon `shopping-cart` | أضف للسلة | Add to cart | `setCartLineLocked({offerId, qty})` (replaces qty if the offer is already in the cart), then → `/marketplace/cart` (wired → Cart) |
| Secondary | Button Outline full width | اطلب تسعير لكمية أكبر | Request prices for a larger quantity | → `/rfq/new?product=<id>&qty=<qty>` (not wired) |

**(d) Interactions:** crumb «السوق» → `/marketplace`; Add to cart → Cart (wired); Request prices ×2 → RFQ (not wired); offer row click = choose (not in Figma; proposal).

### 2.5 Cart

**(a) Frames:** AR 1440 `89:2419` · AR 768 `93:6707` · EN 1440 `95:16257` · EN 768 `95:18698`.

**(b) Layout, 1440:** Crumb «الرئيسية › السوق › السلة» · Page Header (title, subtitle, Secondary Outline «كمّل التسوق» `shop` → All products, wired) · **Columns** `grid-cols-[1fr_380px] gap-6` with `items-start`: main column (716, `gap-6`) then **Order Summary** (380, sticky `top-6` proposal). **768:** single column; Order Summary after the provider cards.

**(c) Elements**

Main column, top → bottom:
1. **Alert Info**: «طلبك بيطلع في أمرين شراء» / «كل مزوّد يجهّز ويوصّل طلبه لحاله، وتتابع كل أمر من صفحة أوامر الشراء.» (`cart.splitTitle` with `{count}` = distinct providers; `cart.splitBody`). Shown with one provider too («أمر شراء واحد»).
2. **One Card per provider** (sorted by provider total desc; `p-6 gap-4`):
   - Header: provider name (Title) + «★ 4.8 · يوصل خلال يومين · 3 رجب 1448» (`cart.providerMeta`: `rating`, max `deliveryDays` of its lines, today + that).
   - **Cart Item Type=Product** per line (`nabdi/cart-item.jsx`): thumbnail tile, name, meta «200 علبة × 22.40 ر.س · تنتهي 11/1449» (`cart.line`), **stepper** (minus / value / add; `nabdi/quantity-stepper.jsx`, step = 1, min = `minQty`, max = `available`), trash Icon Button Ghost (`trash`, aria `actions.remove`), Price Tag line total (qty × price, 2 decimals).
   - Footer row (separator above): «مجموع المزوّد قبل الضريبة» / "Provider subtotal before VAT" + amount.

Seed (cart.json): Gulf: gloves M 200 × 22.40 = 4,480.00, masks 100 × 18.50 = 1,850.00 → 6,330.00; Al Waha: gauze 50 × 34.00 = 1,700.00. These tie to Figma exactly.

Order Summary (`nabdi/order-summary.jsx`, set 37:445):

| Row | AR | EN | Value |
|---|---|---|---|
| Title | ملخص الطلب | Order summary | — |
| Subtotal | المجموع (3 منتجات) | Subtotal (3 products) | 8,030.00 (Σ lines) |
| Delivery | التوصيل | Delivery | «مجاني» / "Free" (no delivery fee field anywhere; always free in v1) |
| VAT | ضريبة القيمة المضافة 15% | VAT 15% | 1,204.50 (`vat()` per PO then summed, to match PO rounding) |
| Total | الإجمالي مع الضريبة | Total with VAT | **9,234.50** |
| CTA | Button Default **xl** full width, icon `arrow-left` (mirrors in EN: `arrow-right`) | كمّل الطلب | Continue to checkout | → `/marketplace/checkout` (wired) |
| Note | Caption muted | الدفع آجل 30 يوم أو مدى أو تحويل بنكي | Pay on 30-day terms, mada or bank transfer | from `org.paymentMethods` (static copy is fine) |

⚠ DS: Order Summary's secure-payment note layer still says Apple Pay and its text layers are named after default copy (DESIGN_LOG). Code passes its own rows; drop the Apple Pay note.

**(d) Interactions & writes**
- Stepper / trash → `POST /api/actions/marketplace/cart-line` `{offerId, qty}` (qty 0 = remove) → `setCartLineLocked`. Optimistic UI, `router.refresh()`; on error `toasts.failed_proposed`.
- Offer sold out or gone since added → line shows an inline Alert Destructive `cart.offerGone_proposed`; checkout disabled until removed. qty > available → clamp + `cart.qtyClamped_proposed`.
- Empty cart (not designed) → Empty block (icon `shopping-cart`) `cart.empty.*_proposed` + «كمّل التسوق».

### 2.6 Checkout

**(a) Frames:** AR 1440 `90:2818` · AR 768 `93:7124` · EN 1440 `95:17162` · EN 768 `95:19368`.

**(b) Layout:** Crumb «الرئيسية › السوق › السلة › إتمام الطلب» (AR frame shows «السلة» as last crumb; EN "Home › Marketplace › Cart › Checkout" is right; build with 4 crumbs, «السلة» linking to the cart) · Page Header «إتمام الطلب» / "Checkout", subtitle «حدد وين يوصل الطلب ومتى، وطريقة الدفع» / "Choose where and when the order arrives, and how you pay" · Columns `[1fr_380px]`: main (Delivery card, Payment card, approval Alert) then Order Summary. 768: stacked; Summary last.

**(c) Elements**

Card / Delivery:

| Element | DS | AR | EN | Data |
|---|---|---|---|---|
| Title / caption | — | التوصيل / الطلبين يوصلون لنفس الفرع | Delivery / All orders go to the same branch | `checkout.delivery.caption` by provider count |
| Branch | Field + Select, required | فرع التوصيل · فرع النخيل · الرياض | Delivery branch · Al Nakheel branch · Riyadh | `cart.deliveryBranchId` (seed br-nakheel); options = branches the user can see (`session.branchIds`) |
| Deliver by | Field + **Date Field** (Hijri, `nabdi/date-field.jsx`), required | يوصل قبل · 5 رجب 1448 | Deliver by · 5 Rajab 1448 | `cart.deliverBy` (seed 2026-12-14 = 5 Rajab 1448). Help «أقرب موعد عند المزوّدين 3 رجب 1448» = today + **max** over providers of their min `deliveryDays` (the earliest date by which *all* can deliver). Picker disables earlier dates |
| Row layout | `grid-cols-2 gap-4` (768: stacked) | | | |
| Note | Field + Textarea | ملاحظة للمزوّدين (اختياري) | Note for providers (optional) | `cart.note` (seed has a bilingual note; show the current locale's text, store what the user types in both `ar`/`en` slots as typed) |

Card / Payment — `nabdi/radio-card.jsx` group (`role=radiogroup`), vertical `gap-3`:

| Option | Icon | AR title / help | EN title / help | Value / rule |
|---|---|---|---|---|
| Terms (selected) | `wallet-money` | آجل 30 يوم / من حد الائتمان · المتاح لك 42,000.00 ر.س | 30-day terms / From your credit limit · SAR 42,000.00 available | `terms-30`; `org.creditAvailableHalalas` (4,200,000). Disabled + `overLimit_proposed` when total > available |
| Card | `card` | مدى أو بطاقة ائتمانية / تدفع الحين وينرسل الطلب للمزوّدين على طول | mada or credit card / Pay now and the order goes to the providers right away | `card`; mocked: no gateway in v1 (proposal: treat as paid at create; `po.paymentTerms:'card'`) |
| Bank | `money` | تحويل بنكي / الطلب يتأكد بعد ما يوصلنا التحويل | Bank transfer / The order is confirmed once the transfer reaches us | `bank`; `po.paymentTerms:'bank'` |

Only show options enabled in `org.paymentMethods` (`bankTransfer`, `card`; terms always).

**Approval Alert** — ⚠ **conflict.** Figma shows Alert Success «الطلب ينعتمد تلقائي» / «لأن الإجمالي أقل من 20,000 ر.س حسب سياسة الشراء عندكم. الطلبات الأكبر تروح لمدير المشتريات يعتمدها.» Decision 44: market POs are **never** auto-approved; decision 47: the creator can't approve their own PO, and when the creator is the step-1 approver (u-reem, the seed's current user) step 1 is skipped to `secondApproverUserId` (u-fahad-q). **Proposal:** status-driven alert. Always Alert Info `checkout.approval.neededTitle_proposed` / `neededBody_proposed` with `{approver}` = the user who will get the PO (`firstStep()` result's user name). Keep the Figma keys (`autoTitle`/`autoBody`) in messages for a future policy that allows auto-approval of market orders; `{limit}` = `thresholds.autoApprovePoUnderHalalas` formatted. Design chat to confirm.

Order Summary (checkout variant): per-provider lines «مستودع الخليج الطبي · منتجين» 6,330.00 and «شركة الواحة للمستلزمات · منتج واحد» 1,700.00 (`checkout.summary.providerLine`), then Delivery free, VAT, Total 9,234.50; CTA Button xl `tick-circle` «أكّد الطلب وأنشئ أوامر الشراء» / "Confirm and create purchase orders" → Order placed (wired); note «بيطلع أمرين شراء · ينخصم من حد الائتمان بعد الاستلام» (`checkout.summary.note`).

**(d) Flow — place the order (write)**
1. Client validates (branch, date ≥ earliest, payment enabled, terms total ≤ credit).
2. `POST /api/actions/marketplace/checkout` `{branchId, deliverBy, paymentMethod, note}` → `actionSession('marketplace')` → `checkoutLocked(...)` (§5.1).
3. Inside the lock: re-read cart + offers; reject `cartChanged` (409) if any line's offer is gone, qty < minQty or > available. Group lines by `providerId`. For each provider (sorted by total desc → lower PO number goes to the bigger order, as Figma: Gulf = 131, Waha = 132): `createPurchaseOrderLocked({ source:'market', providerId, branchId, title: null, lines: [{productId, qty, priceHalalas, batchNo, expiry}] , paymentTerms: 'net-30' | 'card' | 'bank', expectedAt: deliverBy, deliverTo: branch name, note, userId })`. It allocates the PO number, writes `history`, and puts it in `pending-approval` with the approvals round (decisions 44/47).
4. Decrement `marketOffers.available` by qty (the offers are other providers' stock; no `batches`/`movements` change for us until receiving).
5. Clear the cart (`lines: []`, keep `deliveryBranchId`/`paymentMethod`, clear `note`).
6. Notify the approver (`notifications` kind `po-approval` `_proposed`; or reuse the Wave 3 approval notification if one exists) — mocked outbound per §5.3.
7. Return `{ poIds, statuses }` → client `router.push('/marketplace/placed?pos=' + poIds.join(','))`.

⚠ Seed numbers: highest seeded PO is PO-1448-127, so the first checkout makes **PO-1448-128/129**, not Figma's 131/132 (WAVE1 §11 reserved 131/132 for the Figma narrative). Data wins; nothing to seed.

### 2.7 Order placed

**(a) Frames:** AR 1440 `90:3538` · AR 768 `93:7515` · EN 1440 `95:17995` · EN 768 `95:19997`.

**(b) Layout:** Crumb «… › طلبك انرسل» / "Order sent" · Page Header «طلبك وصل للمزوّدين» / "Your order reached the providers" + subtitle · centred **Card 560** (`mx-auto`, `p-8 gap-5`, text centred): success icon tile (`tick-circle`, `success-soft`, 56), title, body, PO rows list, total row, actions row. 768: card full width.

**(c) Elements**

| Element | AR | EN | Data |
|---|---|---|---|
| Subtitle | انعتمد تلقائي وطلع منه أمرين شراء | Approved automatically and split into 2 purchase orders | ⚠ approval conflict: use `placed.subtitlePending_proposed` when any PO is `pending-approval` (always, for market) |
| Card title | أرسلنا الطلب للمزوّدين | We sent the order to the providers | pending → `cardTitlePending_proposed` |
| Card body | كل مزوّد بيأكد التجهيز خلال ساعتين، ويوصلك إشعار مع كل خطوة. | Each provider confirms preparation within 2 hours, and you get a notification at every step. | pending → `cardBodyPending_proposed` with `{approver}` |
| PO row (`supply/list-row.jsx`, icon `receipt-2`) | PO-1448-131 / مستودع الخليج الطبي / «منتجين · يوصل 3 رجب 1448» / 7,279.50 ر.س | same, EN | `po.id` (`<bdi>`), provider, `placed.poMeta` (lines count, `expectedAt`), total with VAT. Row → `/purchase-orders/[id]` (proposal) |
| PO row 2 | PO-1448-132 / شركة الواحة للمستلزمات / «منتج واحد · يوصل 2 رجب 1448» / 1,955.00 | | |
| Total | الإجمالي مع الضريبة · آجل 30 يوم — 9,234.50 ر.س | Total with VAT · 30-day terms | Σ PO totals; `placed.method.*` from the POs' `paymentTerms` |
| Secondary | Button Outline «كمّل التسوق» | Continue shopping | → `/marketplace` (wired) |
| Primary | Button Default `receipt-2` «تابع أوامر الشراء» | Track purchase orders | Not wired → `/purchase-orders/approval` when pending (proposal), else `/purchase-orders` |

⚠ The 768 delivery dates differ per PO: Gulf «3 رجب» (2 days), Waha «2 رجب» (1 day). They come from the offers' `deliveryDays`, not from `deliverBy`; **Proposal:** `expectedAt` = today + max `deliveryDays` of that PO's lines (the provider's promise); `deliverBy` is stored as `po.deliverBy` (new optional field) and printed on the PO.

### 2.8 States (1440 designed; 768 = same blocks stacked)

| State | Frame | Blocks | Copy |
|---|---|---|---|
| Loading | `90:3981` / EN `95:20504` | real page top + tabs; Filter Bar skeleton; 8 **Skeleton Type=Card** 262×336 (`grid-cols-4`) | aria `states.loading` |
| Empty | `90:4150` / EN `95:21321` | page top; Filter Bar with a value («قفازات لاتكس XL» sits in the **category** slot — Figma oddity: it's the search text; put it in Search); `ui/empty.jsx` icon `box` | «ما لقينا منتجات تطابق بحثك» / «جرّب كلمة ثانية أو امسح الفلاتر، أو اطلب تسعير والمزوّدين يردون عليك بعروضهم.» + Button Default «اطلب تسعير» (→ `/rfq/new?q=`) |
| Error | `90:4304` / EN `95:22134` | page top; Alert Destructive «ما قدرنا نحمّل المنتجات» + Button Outline sm «حاول مرة ثانية» (→ reload; wired to All products); skeleton cards under it | `states.errorTitle`; retry label = `actions.tryAgain` «جرّب مرة ثانية» (§5.4 #1) |

Deals / Bought-before empties are not designed → `states.noDeals*_proposed`, `states.noHistory*_proposed` (same Empty block, icon `discount-shape` / `receipt-2`).

### 2.D DS gaps (Marketplace)

1. **No Product Card.** Figma uses **Service Card** (36:299) as the product card; it has no spacer, so price + CTA don't pin to the bottom when titles wrap (DESIGN_LOG). Code: `nabdi/product-card.jsx` must use `h-full flex flex-col` + `mt-auto` on the price/CTA block (equal-height rule).
2. **Offer Card RTL badge clipping** (36:235): the Sale badge clips at the card edge in AR. Code: flex row with `gap-2`, no absolute positioning.
3. **Cart Item stepper** is drawn inside Cart Item; the repo has a local `nabdi/quantity-stepper.jsx` (not a mapped set). Use the local one inside `cart-item.jsx`; Figma's inner stepper has no disabled state at min/max.
4. **Order Summary** (37:445): secure note mentions Apple Pay; text layers named after default copy; no "per provider" line variant. Code passes rows as props.
5. **Filter Bar date slot** holds non-date presets (delivery within, expires after, period). Build as Select (same as Wave 3).
6. **Provider-grouped cart card** (header + Cart Items + subtotal footer) is a pattern, not a set. Compose from Card + Cart Item + separator.
7. **Centred success card** (Order placed) is a one-off composition; compose from Card + icon tile + `list-row`.
8. **Skeleton Type=Card** has no `Dir` property; fine in code (`ui/skeleton.jsx`).
9. **Mobile filter sheet** (Icon Button `filter`) is not drawn for these tabs; reuse the Stock mobile filter sheet.
10. **Selected offer row** in the Offers table has no designed style (Figma shows no selection); proposal above.
11. **Toast with action** («شوف السلة») not drawn for Marketplace; reuse `notify.success` with `action`.

### 2.C Copy-rule and consistency problems (Marketplace), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Checkout alert, Order placed subtitle | «ينعتمد تلقائي / انعتمد تلقائي» contradicts decisions 44/47 (market POs always need approval; creator skips to step 2) | status-driven `_proposed` copy (§2.6) |
| 2 | All products tip | gloves M «تكفيك 9 أيام» vs seed 2,400 on hand + open *list* card | derive from the top open reorder card |
| 3 | Product subtitle | shows the alias NG-M-100 | canonical `products.code` (decision 2) |
| 4 | Offers table | Gulf ★ 4.8 vs seed 4.6; batch B-2611-0412 vs seed B-2611-0458 | data wins |
| 5 | Results | «248 منتج» vs 47 seeded market products | derived count |
| 6 | Checkout crumb (AR) | last crumb «السلة» instead of «إتمام الطلب» | 4 crumbs as EN |
| 7 | Checkout help | «أقرب موعد عند المزوّدين 3 رجب» is the *latest* of the providers' earliest dates | compute as max; copy fine |
| 8 | Empty state | search text in the category slot | Search |
| 9 | Error retry | «حاول مرة ثانية» vs shipped messages «جرّب مرة ثانية» | keep «جرّب مرة ثانية» (lead decision, Wave 3) |
| 10 | Order placed | PO-1448-131/132 vs next free numbers 128/129 | allocated numbers |
| 11 | BP monitor card | «من مزوّدين» reads as missing a number | correct Arabic dual; ICU `two` |
| 12 | Cart CTA icon | `arrow-left` in AR is right for RTL "forward"; EN must flip to `arrow-right` | `rtl:` flip class |

### 2.M Messages (`marketplace.*`)

Full content of `messages/ar/marketplace.json` and `messages/en/marketplace.json` (no wrapper key; the files exist as `{}`). Placeholders: `{count}`, `{products}`, `{providers}`, `{days}`, `{months}`, `{price}`, `{was}`, `{now}`, `{pct}`, `{qty}`, `{unit}`, `{provider}`, `{product}`, `{saving}`, `{rating}`, `{code}`, `{category}`, `{batch}`, `{date}`, `{left}`, `{min}`, `{available}`, `{amount}`, `{limit}`, `{approver}`, `{po}`, `{method}`, `{from}`, `{to}`, `{total}`. `{unit}` is rendered from `units.box` with the same count (or the product's own unit label). Both blocks parse as ICU and have the same 192 keys and the same arguments per key.

```json
{
  "title": "السوق",
  "subtitle": "اشترِ من مزوّدين نبضي مباشرة: قارن الأسعار والصلاحية والتوصيل، وأضف للسلة.",
  "crumbs": {
    "home": "الرئيسية",
    "marketplace": "السوق",
    "cart": "السلة",
    "checkout": "إتمام الطلب",
    "placed": "طلبك انرسل"
  },
  "actions": {
    "requestPrices": "اطلب تسعير",
    "cart": "السلة · {count}",
    "cartAria": "السلة، فيها {count, plural, =0 {ولا منتج} one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}}",
    "addToCart": "أضف للسلة",
    "continueShopping": "كمّل التسوق",
    "continueToCheckout": "كمّل الطلب",
    "placeOrder": "أكّد الطلب وأنشئ أوامر الشراء",
    "trackPos": "تابع أوامر الشراء",
    "requestPricesLarger": "اطلب تسعير لكمية أكبر",
    "clearFilters": "مسح الفلاتر",
    "clearAll": "مسح الكل",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "remove": "شيل من السلة",
    "increase": "زوّد الكمية",
    "decrease": "نقّص الكمية",
    "close": "إغلاق",
    "chooseOffer": "اختر هذا العرض",
    "viewProduct_proposed": "شوف المنتج",
    "viewOffers_proposed": "شوف العروض",
    "buyAgain_proposed": "اطلبه مرة ثانية"
  },
  "tabs": {
    "label": "أقسام السوق",
    "all": "كل المنتجات",
    "deals": "عروض قرب الانتهاء",
    "boughtBefore": "اشتريتها قبل"
  },
  "tip": {
    "title": "المساعد: {product} {days, plural, one {تكفيك يوم واحد بس} two {تكفيك يومين بس} few {تكفيك # أيام بس} other {تكفيك # يوم بس}}",
    "body": "أرخص عرض الحين {price} من {provider}، أقل من آخر شراء بـ {saving} للعلبة. ننصحك تطلب {qty}.",
    "bodyNoHistory_proposed": "أرخص عرض الحين {price} من {provider}. ننصحك تطلب {qty}.",
    "dismiss_proposed": "إخفاء"
  },
  "dealsAlert": {
    "title": "تشغيلات قرب انتهاء صلاحيتها بسعر أقل",
    "body": "كل عرض يوضح تاريخ انتهاء التشغيلة. اشترِ الكمية اللي تقدر تصرفها قبل التاريخ، والمساعد ينبهك لو تجاوزت استهلاكك."
  },
  "filters": {
    "search": "دوّر على منتج أو رمز أو مزوّد",
    "allProviders": "كل المزوّدين",
    "allCategories": "كل الفئات",
    "delivery": {
      "label": "التوصيل",
      "any_proposed": "أي موعد توصيل",
      "within": "{days, plural, one {يوصل خلال يوم} two {يوصل خلال يومين} few {يوصل خلال # أيام} other {يوصل خلال # يوم}}"
    },
    "expiry": {
      "label": "الصلاحية",
      "any_proposed": "أي تاريخ انتهاء",
      "after": "تنتهي بعد {days} يوم أو أكثر"
    },
    "period": {
      "label": "الفترة",
      "last90": "آخر 90 يوم",
      "last30_proposed": "آخر 30 يوم",
      "last365_proposed": "آخر سنة"
    },
    "results": {
      "products": "{count, plural, =0 {ولا منتج} one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}}",
      "deals": "{count, plural, =0 {ولا عرض} one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}}"
    }
  },
  "card": {
    "providers": "{count, plural, one {من مزوّد واحد} two {من مزوّدين} few {من # مزوّدين} other {من # مزوّد}}",
    "topRating": "★ {rating} أعلى تقييم",
    "deliversIn": "{days, plural, =0 {اليوم} one {خلال يوم} two {خلال يومين} few {خلال # أيام} other {خلال # يوم}}",
    "available": "{qty} {unit}",
    "from": "يبدأ من {price}",
    "fromAria": "السعر يبدأ من {price}"
  },
  "deal": {
    "badge": "عرض",
    "discount": "−{pct}%",
    "providerQty": "{provider} · {qty} {unit}",
    "expires": "التشغيلة تنتهي {date} · {left}",
    "left": "{months, plural, =0 {هالشهر} one {بعد شهر} two {بعد شهرين} few {بعد # أشهر} other {بعد # شهر}}",
    "wasNow": "كان {was}، الحين {now}"
  },
  "bought": {
    "cols": {
      "product": "المنتج",
      "lastOrder": "آخر طلب",
      "lastPrice": "آخر سعر",
      "versusNow": "مقارنة بالحين",
      "bestNow": "أفضل سعر الحين",
      "actions": "خيارات"
    },
    "lastOrder": "{qty} {unit} · {po}",
    "lastPrice": "آخر سعر {price}",
    "compare": {
      "cheaper": "أرخص الحين",
      "same": "نفس السعر",
      "pricier": "أغلى الحين",
      "unavailable_proposed": "ما فيه عرض الحين"
    }
  },
  "pager": {
    "products": "عرض {from} إلى {to} من {total, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}}",
    "deals": "عرض {from} إلى {to} من {total, plural, one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}}"
  },
  "product": {
    "subtitle": "{code} · {category} · {count, plural, one {مزوّد واحد يبيعه الحين} two {مزوّدين يبيعونه الحين} few {# مزوّدين يبيعونه الحين} other {# مزوّد يبيعونه الحين}}",
    "offers": {
      "title": "عروض المزوّدين",
      "caption": "{count, plural, one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}} · مرتبة بالسعر · السعر للعلبة قبل الضريبة",
      "cols": {
        "provider": "المزوّد",
        "batch": "التشغيلة",
        "delivery": "التوصيل",
        "highlight": "ميزة",
        "price": "سعر العلبة",
        "actions": "خيارات"
      },
      "providerMeta": "★ {rating} · {count} طلب منفّذ",
      "providerMetaMobile": "★ {rating} · يوصل {days}",
      "newProvider_proposed": "مزوّد جديد",
      "expires": "تنتهي {date}",
      "days": "{days, plural, =0 {اليوم} one {يوم} two {يومين} few {# أيام} other {# يوم}}",
      "highlight": {
        "cheapest": "أرخص سعر",
        "longestShelfLife": "أطول صلاحية",
        "fastest": "أسرع توصيل",
        "inStock": "متوفر"
      }
    },
    "market": {
      "title": "السوق ومخزونك",
      "caption": "أرقام آخر 30 يوم عشان تقرر الكمية",
      "onHand": "مخزونك الحين",
      "dailyUse": "تصرف باليوم",
      "cover": "يكفيك",
      "coverDays": "{days, plural, =0 {أقل من يوم} one {يوم واحد} two {يومين} few {# أيام} other {# يوم}}",
      "median": "متوسط سعر السوق",
      "sold30": "انباع في السوق",
      "available": "متوفر عند المزوّدين",
      "adviceTitle": "المساعد ينصحك تطلب {qty}",
      "adviceBody": "تكفيك لين {date} مع مخزون الأمان، والعرض الأرخص يوفر عليك {saving} عن آخر شراء.",
      "adviceNone_proposed": "مخزونك يكفي الحين، ما يحتاج تطلب منه."
    },
    "buy": {
      "title": "اشترِ من العرض المختار",
      "offerMeta": "★ {rating} · {batch} · تنتهي {date}",
      "qtyLabel": "الكمية ({unit})",
      "qtyHelp": "أقل طلب {min} · المتوفر {available}",
      "lineTotal": "{qty} × {price}",
      "vat": "ضريبة القيمة المضافة 15%",
      "total": "الإجمالي مع الضريبة",
      "errors": {
        "belowMin_proposed": "أقل طلب من هذا العرض {min}",
        "aboveAvailable_proposed": "المتوفر عند المزوّد {available} بس",
        "required_proposed": "اكتب الكمية"
      }
    }
  },
  "cart": {
    "title": "السلة",
    "subtitle": "{products, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}} من {providers, plural, one {مزوّد واحد} two {مزوّدين اثنين} few {# مزوّدين} other {# مزوّد}} · كل مزوّد له أمر شراء لحاله",
    "splitTitle": "طلبك بيطلع في {count, plural, one {أمر شراء واحد} two {أمرين شراء} few {# أوامر شراء} other {# أمر شراء}}",
    "splitBody": "كل مزوّد يجهّز ويوصّل طلبه لحاله، وتتابع كل أمر من صفحة أوامر الشراء.",
    "providerMeta": "★ {rating} · يوصل {days} · {date}",
    "line": "{qty} {unit} × {price} · تنتهي {date}",
    "providerTotal": "مجموع المزوّد قبل الضريبة",
    "summary": {
      "title": "ملخص الطلب",
      "subtotal": "المجموع ({count, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}})",
      "delivery": "التوصيل",
      "free": "مجاني",
      "vat": "ضريبة القيمة المضافة 15%",
      "total": "الإجمالي مع الضريبة",
      "note": "الدفع آجل 30 يوم أو مدى أو تحويل بنكي"
    },
    "empty": {
      "title_proposed": "سلتك فاضية",
      "body_proposed": "تصفّح السوق وأضف المنتجات اللي تحتاجها، وكل مزوّد يطلع له أمر شراء لحاله."
    },
    "offerGone_proposed": "هالعرض ما عاد متوفر، شيله من السلة أو اختر عرض ثاني.",
    "qtyClamped_proposed": "المتوفر عند المزوّد {available} بس، عدّلنا الكمية."
  },
  "checkout": {
    "title": "إتمام الطلب",
    "subtitle": "حدد وين يوصل الطلب ومتى، وطريقة الدفع",
    "delivery": {
      "title": "التوصيل",
      "caption": "{count, plural, one {الطلب يوصل للفرع اللي تختاره} two {الطلبين يوصلون لنفس الفرع} other {الطلبات توصل لنفس الفرع}}",
      "branch": "فرع التوصيل",
      "deliverBy": "يوصل قبل",
      "earliest": "أقرب موعد عند المزوّدين {date}",
      "note": "ملاحظة للمزوّدين (اختياري)",
      "notePlaceholder_proposed": "مثلاً: الاستلام من باب المستودع الخلفي"
    },
    "payment": {
      "title": "طريقة الدفع",
      "terms": "آجل 30 يوم",
      "termsHelp": "من حد الائتمان · المتاح لك {amount}",
      "card": "مدى أو بطاقة ائتمانية",
      "cardHelp": "تدفع الحين وينرسل الطلب للمزوّدين على طول",
      "bank": "تحويل بنكي",
      "bankHelp": "الطلب يتأكد بعد ما يوصلنا التحويل",
      "overLimit_proposed": "الإجمالي أكبر من المتاح لك على الآجل ({amount})، اختر طريقة دفع ثانية."
    },
    "approval": {
      "autoTitle": "الطلب ينعتمد تلقائي",
      "autoBody": "لأن الإجمالي أقل من {limit} حسب سياسة الشراء عندكم. الطلبات الأكبر تروح لمدير المشتريات يعتمدها.",
      "neededTitle_proposed": "الطلب يحتاج اعتماد",
      "neededBody_proposed": "طلبات السوق تروح لـ{approver} يعتمدها قبل ما توصل للمزوّدين، ويوصلك إشعار أول ما يعتمدها."
    },
    "summary": {
      "providerLine": "{provider} · {count, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}}",
      "note": "بيطلع {count, plural, one {أمر شراء واحد} two {أمرين شراء} few {# أوامر شراء} other {# أمر شراء}} · ينخصم من حد الائتمان بعد الاستلام"
    },
    "errors": {
      "branchRequired_proposed": "اختر فرع التوصيل",
      "dateRequired_proposed": "اختر تاريخ التوصيل",
      "dateTooEarly_proposed": "أقرب موعد يقدر المزوّدين يوصلون فيه {date}",
      "cartChanged_proposed": "السلة تغيرت، راجعها وأكّد مرة ثانية.",
      "failed_proposed": "ما قدرنا ننشئ أوامر الشراء، جرّب مرة ثانية."
    }
  },
  "placed": {
    "title": "طلبك وصل للمزوّدين",
    "subtitleApproved": "انعتمد تلقائي وطلع منه {count, plural, one {أمر شراء واحد} two {أمرين شراء} few {# أوامر شراء} other {# أمر شراء}}",
    "subtitlePending_proposed": "طلع منه {count, plural, one {أمر شراء واحد} two {أمرين شراء} few {# أوامر شراء} other {# أمر شراء}} بانتظار اعتماد {approver}",
    "cardTitle": "أرسلنا الطلب للمزوّدين",
    "cardBody": "كل مزوّد بيأكد التجهيز خلال ساعتين، ويوصلك إشعار مع كل خطوة.",
    "cardTitlePending_proposed": "أرسلنا الطلب للاعتماد",
    "cardBodyPending_proposed": "أول ما يعتمده {approver} ينرسل للمزوّدين، ويوصلك إشعار مع كل خطوة.",
    "poMeta": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}} · يوصل {date}",
    "total": "الإجمالي مع الضريبة · {method}",
    "method": {
      "terms-30": "آجل 30 يوم",
      "card": "مدى أو بطاقة",
      "bank": "تحويل بنكي"
    }
  },
  "states": {
    "loading": "جاري تحميل المنتجات",
    "emptyTitle": "ما لقينا منتجات تطابق بحثك",
    "emptyBody": "جرّب كلمة ثانية أو امسح الفلاتر، أو اطلب تسعير والمزوّدين يردون عليك بعروضهم.",
    "errorTitle": "ما قدرنا نحمّل المنتجات",
    "errorBody_proposed": "صار خلل في الاتصال. جرّب مرة ثانية بعد شوي.",
    "noDealsTitle_proposed": "ما فيه عروض قرب الانتهاء الحين",
    "noDealsBody_proposed": "أول ما يعرض مزوّد تشغيلة قريبة من الانتهاء تلقاها هنا.",
    "noHistoryTitle_proposed": "ما اشتريت من السوق للحين",
    "noHistoryBody_proposed": "اللي تشتريه من السوق يطلع هنا عشان تطلبه مرة ثانية بسرعة."
  },
  "toasts": {
    "added_proposed": "انضاف للسلة: {qty} {unit} {product}",
    "addedAction_proposed": "شوف السلة",
    "removed_proposed": "شلنا {product} من السلة",
    "failed_proposed": "ما قدرنا نحدّث السلة، جرّب مرة ثانية."
  },
  "units": {
    "box": "{count, plural, one {علبة} two {علبتين} few {علب} other {علبة}}"
  }
}
```

```json
{
  "title": "Marketplace",
  "subtitle": "Buy straight from Nabdi providers: compare price, shelf life and delivery, then add to cart.",
  "crumbs": {
    "home": "Home",
    "marketplace": "Marketplace",
    "cart": "Cart",
    "checkout": "Checkout",
    "placed": "Order sent"
  },
  "actions": {
    "requestPrices": "Request prices",
    "cart": "Cart · {count}",
    "cartAria": "Cart, {count, plural, =0 {no products} one {1 product} other {# products}}",
    "addToCart": "Add to cart",
    "continueShopping": "Continue shopping",
    "continueToCheckout": "Continue to checkout",
    "placeOrder": "Confirm and create purchase orders",
    "trackPos": "Track purchase orders",
    "requestPricesLarger": "Request prices for a larger quantity",
    "clearFilters": "Clear filters",
    "clearAll": "Clear all",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options",
    "remove": "Remove from cart",
    "increase": "Increase quantity",
    "decrease": "Decrease quantity",
    "close": "Close",
    "chooseOffer": "Choose this offer",
    "viewProduct_proposed": "View product",
    "viewOffers_proposed": "View offers",
    "buyAgain_proposed": "Order again"
  },
  "tabs": {
    "label": "Marketplace sections",
    "all": "All products",
    "deals": "Near-expiry deals",
    "boughtBefore": "Bought before"
  },
  "tip": {
    "title": "Assistant: your {product} {days, plural, one {last only 1 more day} other {last only # more days}}",
    "body": "The cheapest offer now is {price} from {provider}, {saving} a box below your last purchase. We suggest ordering {qty}.",
    "bodyNoHistory_proposed": "The cheapest offer now is {price} from {provider}. We suggest ordering {qty}.",
    "dismiss_proposed": "Hide"
  },
  "dealsAlert": {
    "title": "Batches close to expiry, at a lower price",
    "body": "Each deal shows the batch expiry date. Buy only what you can use before then; the assistant warns you if you go over your usage."
  },
  "filters": {
    "search": "Search a product, code or provider",
    "allProviders": "All providers",
    "allCategories": "All categories",
    "delivery": {
      "label": "Delivery",
      "any_proposed": "Any delivery time",
      "within": "{days, plural, one {Delivers within 1 day} other {Delivers within # days}}"
    },
    "expiry": {
      "label": "Shelf life",
      "any_proposed": "Any expiry date",
      "after": "Expires in {days}+ days"
    },
    "period": {
      "label": "Period",
      "last90": "Last 90 days",
      "last30_proposed": "Last 30 days",
      "last365_proposed": "Last year"
    },
    "results": {
      "products": "{count, plural, =0 {No products} one {1 product} other {# products}}",
      "deals": "{count, plural, =0 {No deals} one {1 deal} other {# deals}}"
    }
  },
  "card": {
    "providers": "{count, plural, one {1 provider} other {# providers}}",
    "topRating": "top rating ★ {rating}",
    "deliversIn": "{days, plural, =0 {Today} one {In 1 day} other {In # days}}",
    "available": "{qty} {unit}",
    "from": "From {price}",
    "fromAria": "Prices from {price}"
  },
  "deal": {
    "badge": "Offer",
    "discount": "−{pct}%",
    "providerQty": "{provider} · {qty} {unit}",
    "expires": "Batch expires {date} · {left}",
    "left": "{months, plural, =0 {this month} one {in 1 month} other {in # months}}",
    "wasNow": "Was {was}, now {now}"
  },
  "bought": {
    "cols": {
      "product": "Product",
      "lastOrder": "Last order",
      "lastPrice": "Last price",
      "versusNow": "Versus now",
      "bestNow": "Best price now",
      "actions": "Options"
    },
    "lastOrder": "{qty} {unit} · {po}",
    "lastPrice": "Last price {price}",
    "compare": {
      "cheaper": "Cheaper now",
      "same": "Same price",
      "pricier": "Pricier now",
      "unavailable_proposed": "No offer now"
    }
  },
  "pager": {
    "products": "Showing {from} to {to} of {total, plural, one {1 product} other {# products}}",
    "deals": "Showing {from} to {to} of {total, plural, one {1 deal} other {# deals}}"
  },
  "product": {
    "subtitle": "{code} · {category} · {count, plural, one {1 provider selling it now} other {# providers selling it now}}",
    "offers": {
      "title": "Provider offers",
      "caption": "{count, plural, one {1 offer} other {# offers}} · sorted by price · price per box before VAT",
      "cols": {
        "provider": "Provider",
        "batch": "Batch",
        "delivery": "Delivery",
        "highlight": "Highlight",
        "price": "Price per box",
        "actions": "Options"
      },
      "providerMeta": "★ {rating} · {count} orders fulfilled",
      "providerMetaMobile": "★ {rating} · delivers {days}",
      "newProvider_proposed": "New provider",
      "expires": "Expires {date}",
      "days": "{days, plural, =0 {today} one {1 day} other {# days}}",
      "highlight": {
        "cheapest": "Lowest price",
        "longestShelfLife": "Longest shelf life",
        "fastest": "Fastest delivery",
        "inStock": "In stock"
      }
    },
    "market": {
      "title": "Market and your stock",
      "caption": "Last 30 days, to help you decide the quantity",
      "onHand": "Your stock now",
      "dailyUse": "Used per day",
      "cover": "Lasts",
      "coverDays": "{days, plural, =0 {less than a day} one {1 day} other {# days}}",
      "median": "Market median price",
      "sold30": "Sold on the market",
      "available": "Available from providers",
      "adviceTitle": "The assistant suggests ordering {qty}",
      "adviceBody": "That lasts you until {date} with safety stock, and the cheapest offer saves you {saving} on your last purchase.",
      "adviceNone_proposed": "Your stock is enough for now; no need to order."
    },
    "buy": {
      "title": "Buy the chosen offer",
      "offerMeta": "★ {rating} · {batch} · expires {date}",
      "qtyLabel": "Quantity ({unit})",
      "qtyHelp": "Minimum {min} · {available} available",
      "lineTotal": "{qty} × {price}",
      "vat": "VAT 15%",
      "total": "Total with VAT",
      "errors": {
        "belowMin_proposed": "This offer's minimum order is {min}",
        "aboveAvailable_proposed": "The provider has only {available}",
        "required_proposed": "Enter a quantity"
      }
    }
  },
  "cart": {
    "title": "Cart",
    "subtitle": "{products, plural, one {1 product} other {# products}} from {providers, plural, one {1 provider} other {# providers}} · each provider gets its own purchase order",
    "splitTitle": "Your order becomes {count, plural, one {1 purchase order} other {# purchase orders}}",
    "splitBody": "Each provider prepares and delivers its own part, and you track each order on the Purchase orders page.",
    "providerMeta": "★ {rating} · delivers in {days} · {date}",
    "line": "{qty} {unit} × {price} · expires {date}",
    "providerTotal": "Provider subtotal before VAT",
    "summary": {
      "title": "Order summary",
      "subtotal": "Subtotal ({count, plural, one {1 product} other {# products}})",
      "delivery": "Delivery",
      "free": "Free",
      "vat": "VAT 15%",
      "total": "Total with VAT",
      "note": "Pay on 30-day terms, mada or bank transfer"
    },
    "empty": {
      "title_proposed": "Your cart is empty",
      "body_proposed": "Browse the marketplace and add what you need; each provider gets its own purchase order."
    },
    "offerGone_proposed": "This offer is no longer available. Remove it or choose another offer.",
    "qtyClamped_proposed": "The provider has only {available}, so we changed the quantity."
  },
  "checkout": {
    "title": "Checkout",
    "subtitle": "Choose where and when the order arrives, and how you pay",
    "delivery": {
      "title": "Delivery",
      "caption": "{count, plural, one {The order goes to the branch you choose} other {All orders go to the same branch}}",
      "branch": "Delivery branch",
      "deliverBy": "Deliver by",
      "earliest": "Earliest provider date {date}",
      "note": "Note for providers (optional)",
      "notePlaceholder_proposed": "For example: receiving at the back warehouse door"
    },
    "payment": {
      "title": "Payment method",
      "terms": "30-day terms",
      "termsHelp": "From your credit limit · {amount} available",
      "card": "mada or credit card",
      "cardHelp": "Pay now and the order goes to the providers right away",
      "bank": "Bank transfer",
      "bankHelp": "The order is confirmed once the transfer reaches us",
      "overLimit_proposed": "The total is more than your available credit ({amount}). Choose another payment method."
    },
    "approval": {
      "autoTitle": "This order is approved automatically",
      "autoBody": "Because the total is under {limit}, per your purchasing policy. Larger orders go to the purchasing manager for approval.",
      "neededTitle_proposed": "This order needs approval",
      "neededBody_proposed": "Marketplace orders go to {approver} for approval before they reach the providers. You get a notification as soon as it's approved."
    },
    "summary": {
      "providerLine": "{provider} · {count, plural, one {1 product} other {# products}}",
      "note": "Creates {count, plural, one {1 purchase order} other {# purchase orders}} · charged to your credit limit after receipt"
    },
    "errors": {
      "branchRequired_proposed": "Choose a delivery branch",
      "dateRequired_proposed": "Choose a delivery date",
      "dateTooEarly_proposed": "The earliest the providers can deliver is {date}",
      "cartChanged_proposed": "Your cart changed. Review it and confirm again.",
      "failed_proposed": "We couldn't create the purchase orders. Try again."
    }
  },
  "placed": {
    "title": "Your order reached the providers",
    "subtitleApproved": "Approved automatically and split into {count, plural, one {1 purchase order} other {# purchase orders}}",
    "subtitlePending_proposed": "Split into {count, plural, one {1 purchase order} other {# purchase orders}} awaiting approval by {approver}",
    "cardTitle": "We sent the order to the providers",
    "cardBody": "Each provider confirms preparation within 2 hours, and you get a notification at every step.",
    "cardTitlePending_proposed": "We sent the order for approval",
    "cardBodyPending_proposed": "Once {approver} approves it, it goes to the providers, and you get a notification at every step.",
    "poMeta": "{count, plural, one {1 product} other {# products}} · arrives {date}",
    "total": "Total with VAT · {method}",
    "method": {
      "terms-30": "30-day terms",
      "card": "mada or card",
      "bank": "Bank transfer"
    }
  },
  "states": {
    "loading": "Loading products",
    "emptyTitle": "No products match your search",
    "emptyBody": "Try another word or clear the filters, or request prices and providers reply with their offers.",
    "errorTitle": "We couldn't load the products",
    "errorBody_proposed": "Something went wrong with the connection. Try again in a moment.",
    "noDealsTitle_proposed": "No near-expiry deals right now",
    "noDealsBody_proposed": "When a provider lists a batch close to expiry, you'll find it here.",
    "noHistoryTitle_proposed": "You haven't bought from the marketplace yet",
    "noHistoryBody_proposed": "What you buy on the marketplace shows here so you can order it again quickly."
  },
  "toasts": {
    "added_proposed": "Added to cart: {qty} {unit} of {product}",
    "addedAction_proposed": "View cart",
    "removed_proposed": "Removed {product} from the cart",
    "failed_proposed": "We couldn't update the cart. Try again."
  },
  "units": {
    "box": "{count, plural, one {box} other {boxes}}"
  }
}
```

### 2.X Contracts and notes

**Cross-module contracts**
- **Checkout → Purchase orders.** `checkoutLocked` calls `createPurchaseOrderLocked({source:'market', …})` once per provider. POs land in `/purchase-orders/approval` (pending) with approvals per decisions 44/47; PO detail's subtitle source phrase «من السوق» already exists (Wave 3 §4.4). After approval they follow the normal PO flow (accept → ship → Receiving).
- **Credit.** `org.creditAvailableHalalas` is **not** reduced at checkout (Figma: «ينخصم من حد الائتمان بعد الاستلام»). Wave 5 (Invoices/payments) owns the decrement on receipt/invoice. The terms option only validates total ≤ available.
- **Market offers.** `marketOffers.available` drops at checkout; it is not restored on PO cancel in v1 (proposal: restore in `advancePoLocked('cancel')` when `source:'market'` and `offerId` lines — lead decision).
- **Assistant.** Reorder cards today open `/rfq/new?draft=` (Wave 2). Proposal (lead decision, not required for Wave 4): a "buy from market" secondary on reorder cards → `/marketplace/products/[productId]?qty=<rec.qty>`.
- **Links in:** `purchase-orders/po-states.jsx` empty «تصفّح السوق» → `/marketplace`; Dashboard none.
- **Links out:** Request prices → `/rfq/new`; Track POs → `/purchase-orders`; PO rows → `/purchase-orders/[id]`.

**Not designed (proposals above):** cart empty, offer gone, credit over limit, card payment gateway, delivery fee, the filter sheet at 768, sort control.

---

## 3. My listings (page `3:11`)

Sections on the page: **Main** `98:57`, **Detail** `99:1832`, **States** `100:5585`. A stray Input Group instance `100:3515` sits loose on the page (not part of any frame; ignore).

**Routes** (new; `listings/page.jsx` is a placeholder):

| Route | Screen | Overlays (query) |
|---|---|---|
| `/listings` | Active tab | `?sheet=new` (+ `&product=&batch=&rec=`), toast after publish |
| `/listings/paused` | Paused & drafts tab | `?sheet=new`, `?sheet=edit&listing=<id>` (drafts open the edit sheet), `?resume=<id>` |
| `/listings/ended` | Ended tab | — |
| `/listings/[id]` | Listing detail | `?sheet=edit`, `?pause=1`, `?end=1` (`_proposed`) |

Kept legacy links: `/listings?sheet=new` (Dashboard `LINKS.listProduct`) stays valid as is. Stock "list on market" links (`/listings`) should become `/listings?sheet=new&product=<productId>&batch=<batchId>` (§5.2).

Visibility: module key `listings`; role-sales and role-admin have it; role-purchasing doesn't. Branch br-malaz has `sell:false` and the module off: the Branch filter and the sheet's product help only cover selling branches (`org.branches[].sell`).

### 3.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Active | `98:59` | `103:4933` | `106:8534` | `106:12368` |
| Paused & drafts | `98:1409` | `103:5998` | `106:10228` | `106:13511` |
| Ended | `98:2216` | `103:6665` | `106:11275` | `106:14318` |
| Listing detail (gauze) | `99:1834` | `103:7327` | `106:15171` | `106:21201` |
| New listing sheet | `100:3308` | `103:7983` | `106:16256` | `106:23005` |
| Edit sheet | `105:7602` | `105:8018` | `106:19957` | `106:24100` |
| Pause dialog | `100:4994` | `103:7892` | `106:18820` | `106:22077` |
| Published toast | `100:3617` | — | `106:17611` | — |
| Loading | `100:5587` | — | `106:25136` | — |
| Empty | `100:5722` | — | `106:25847` | — |
| Error | `100:5857` | — | `106:26564` | — |

**Page Header Desktop (all three tabs):**

| Element | DS | Icon | AR | EN | Link |
|---|---|---|---|---|---|
| Title | Page Header Desktop | — | منتجاتي المعروضة | My listings | — |
| Subtitle | description | — | اللي تعرضه للمزوّدين الثانيين: الكمية والسعر والمشاهدات واللي انباع. التشغيلات تنعرض الأقرب انتهاءً أول. | What you sell to other providers: quantity, price, views and units sold. Batches go out earliest expiry first. | — |
| Primary (only action) | Button Default, icon start | `add` | اعرض منتج | List a product | → New sheet `100:3308` (wired) → `?sheet=new` |

**768:** Page Header Mobile, one round primary Icon Button `add` → New sheet 768 `103:7983` (wired).

**Tabs** (Segmented, 253×37): «نشطة · موقوفة ومسودات · انتهت» / "Active · Paused & drafts · Ended", each wired to its twin. Sub-routes.

**Stats row** (`nabdi/stat-card.jsx`, Neutral, 4 × 262×155 at 1440 `grid-cols-4 gap-6`; 768 `grid-cols-2`: [Listed, Sales], [Profit, Views]). Same on all three tabs (it describes the module, not the tab):

| # | Icon | Label AR / EN | Value | Caption AR / EN | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `shop` | قيمة المعروض الحين / Listed value now | 24,860 ر.س | 14 عرض نشط / 14 active listings | Secondary «14 عرض» / "14 listings" | Σ active `qtyListed × priceHalalas` (whole riyals); count = active listings (seed 14). ⚠ The badge repeats the caption; proposal: drop the badge or keep as Figma (copy §3.C #4) |
| 2 | `money` | مبيعات آخر 30 يوم / Sales, last 30 days | 9,420 ر.س | عن الشهر اللي قبله / vs the month before | Success «+18%» | Σ net of `salesOrders` lines with status ∈ {accepted, preparing, shipped, delivered} and `acceptedAt` in the last 30 days; delta vs the 30 days before (`formatPercent`, Success when ≥ 0 else Destructive). Same figure as Sales orders stat 3 |
| 3 | `chart` | ربح المبيعات / Profit on sales | 1,240 ر.س | بعد خسارة العروض / after deal losses | Secondary «13.2%» | Σ (line price − batch `costHalalas`) × qty for the same lines (deal lines can be negative, hence "after deal losses"); badge = profit / sales (`pnl.marginPct`) |
| 4 | `eye` | المشاهدات / Views | 1,329 | آخر 30 يوم / Last 30 days | Secondary «+240» | Σ `listings.views` of active + paused. ⚠ No per-day views are stored, so neither "last 30 days" nor "+240" can be derived. Proposal: show the all-time total, or add `listings.views30` and `views30Prev` (lead decision, §5.5 Q7). Until then show the total and hide the badge |

**Filter Bar Desktop** (1120×86; logical order):

| Control | DS | AR | EN | Behaviour |
|---|---|---|---|---|
| Search | Search Input | دوّر بالمنتج أو التشغيلة | Search product or batch | name, code, aliases, any `batchIds` |
| Branch | Select | كل الفروع | All branches | selling branches only |
| Period | Date Field slot → Select | آخر 30 يوم | Last 30 days | filters by `lastEventAt` (Active: always all; proposal: hide on Active, keep on Ended) |
| Status | Select | كل الحالات | All statuses | the display statuses valid for the tab (table below) |
| Reset | Button Outline sm `refresh` | مسح الفلاتر | Clear filters | |
| Results | muted, logical end | 14 عرض | 14 listings | `filters.results` |

**768:** Search + filter Icon Button (sheet), as Stock.

**Listing display status** (one badge per row; first match wins; Badge Soft unless noted):

| Status (storage) | Display | Badge | AR / EN | Caption 2nd line in Sold col / Views col |
|---|---|---|---|---|
| active, `startedAt` today | New | Primary | جديد / New | Sold «0 من 380 انباعت» + «عرضتها اليوم» / "Listed today" |
| active, `isDeal` | Near-expiry deal | **Offer Soft (gold)** | عرض قرب الانتهاء / Near-expiry deal | price cell shows was/now |
| active, `qtyListed ≤ 20%` of (`qtyListed + soldQty`) | Almost sold out | Warning | يخلص قريب / Almost sold out | |
| active | Active | Success | نشط / Active | |
| draft, `createdBy:'assistant'` | Draft | Secondary | مسودة / Draft | «120 علبة جاهزة» + «مسودة من المساعد» / "Draft from the assistant" |
| draft, `createdBy:'user'` | Draft | Secondary | مسودة / Draft | «ما انعرضت» + «للحين» (one key `cells.notListedYet`) |
| paused, `pauseReason:'user'` | Paused | Outline | موقوف / Paused | «وقفتها أنت» / "Paused by you" + «وقفت 27 جمادى الآخرة 1448» |
| paused, `below-safety-stock` | Auto-paused | Warning | موقوف تلقائي / Auto-paused | «نزل تحت مخزون الأمان» / "Fell below safety stock" |
| ended, `sold-out` | Sold out | Success | انباعت كلها / Sold out | «خلصت الكمية» / "All sold" + «انتهت {date}» |
| ended, `expired` | Expired | Destructive | انتهت صلاحيتها / Expired | «شلناها قبل الانتهاء» / "Removed before expiry" |
| ended, `removed` | Removed | Outline | انشالت / Removed | «شلتها أنت» / "Removed by you" + «انشالت {date}» |

Put this in a pure `lib/domain/listings.js` `listingDisplayStatus(listing, {today})` (module-owned).

### 3.1 Active tab

**(a) Frames:** AR 1440 `98:59` · AR 768 `103:4933` · EN 1440 `106:8534` · EN 768 `106:12368`.

**(b) Layout, 1440:** Page Header · Tabs · Stats row · Filter Bar · Card with Data Table · Pagination.

**(c) Table** (`nabdi/data-table.jsx`; rows = listings with status `active`, sorted by `lastEventAt` desc so a fresh publish is on top, matching the toast «تلقاها أول القائمة»):

| Col (logical) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product and batch | المنتج والتشغيلة / Product and batch | name Label sm + Caption «AS-100 · B-2611-0457» | `products.name`, `products.code` (⚠ Figma shows aliases AS-100 / GZ-10-100; canonical `code`, decision 2), first batch in FEFO order + `+{n}` when more (`cells.moreBatches`) | shown |
| Sold | انباع / Sold | «0 من 380 انباعت» / 2nd line per status | `soldQty` of (`soldQty + qtyListed`) (`cells.soldOf`); 2nd line «عرضتها اليوم» or «معروض من {date}» | shown |
| Views | المشاهدات / Views | «12 مشاهدة» / «ما فيه بيع للحين» or «آخر بيع 29 جمادى الآخرة 1448» | `views` (`cells.views`); last sale = latest SO for the listing (§3.X: SO lines → listing) | hidden |
| Listing status | حالة العرض / Listing status | Badge (table above) | derived | shown |
| Price per box | سعر العلبة / Price per box | AR/Price 2 decimals; deals: struck was + now | `priceHalalas`, `wasPriceHalalas` | hidden |
| ⋯ | — | Icon Button Ghost sm `more` | menu (not designed; proposal): «عدّل العرض», «أوقف العرض», «شيل العرض», «شوف التشغيلة» → `/stock/batches?q=` | shown |

Row click → `/listings/[id]` (Figma wires only the gauze row → `99:1834`).

Pagination: page size 6; «عرض 1 إلى 6 من 14 عرض» (`pager`).

### 3.2 Paused & drafts tab

**(a) Frames:** AR 1440 `98:1409` · AR 768 `103:5998` · EN 1440 `106:10228` · EN 768 `106:13511`.

Same layout and columns. Rows = `paused` + `draft` (seed 2 + 8 = 10; Figma footer «عرض 1 إلى 4 من 4 عروض», no pager because ≤ 6). Sort: drafts from the assistant first (they map to open cards), then paused by `pausedAt` desc. Row click → detail; ⋯ menu proposal: drafts «اعرضها بالسوق» (publish) / «عدّل» / «احذف المسودة»; paused «رجّع العرض» / «عدّل» / «شيل العرض».

**Assistant drafts (decisions 6.33, 6.35):** lst-001…007 are drafts linked to open recommendations (`recommendationId`). Publishing a draft from here must go through the **same** `publishListing` path the assistant card uses, and must also close the recommendation (`status:'accepted'`, as `acceptLocked` does). Otherwise the card stays open and accepting it later creates a duplicate. See §5.1 `publishDraftLocked`.

### 3.3 Ended tab

**(a) Frames:** AR 1440 `98:2216` · AR 768 `103:6665` · EN 1440 `106:11275` · EN 768 `106:14318`.

Same layout; rows = `ended` (seed 22), sorted by `endedAt` desc; footer «عرض 1 إلى 6 من 22 عرض» + Pagination. Sold col: «120 من 120 انباعت» + «انتهت 28/05/1448»-style date. ⋯ proposal: «اعرضه مرة ثانية» (`relist_proposed`) → `?sheet=new&product=&batch=` prefilled; only when free stock > 0.

### 3.4 Listing detail (gauze deal)

**(a) Frames:** AR 1440 `99:1834` · AR 768 `103:7327` · EN 1440 `106:15171` · EN 768 `106:21201`.

⚠ **Data vs Figma.** The frame shows a published gauze deal (180 listed from 2 batches, 90 sold, 412 views, 3 sales). In the seed the gauze deal is **lst-002, a draft** (decision 6.35): 180 @ 18.40, one batch B-2609-0233, 0 sold. Data wins: `/listings/lst-002` renders the draft variant (no sales, result card shows `result.noSales_proposed`, KPI values 0). The Figma numbers are the "after sales" picture used to design the layout. Use an active seeded deal (any `isDeal` active listing) to test the full layout.

**(b) Layout, 1440** (`gap-6`):
1. Crumb «الرئيسية › منتجاتي المعروضة › شاش معقم مقاس 10 سم» (short product name).
2. Page Header: title + subtitle; Secondary «أوقف العرض» + Primary «عدّل العرض».
3. **Stats row** 4 × Stat Card (`grid-cols-4`).
4. **Card / Batches** full width.
5. **Columns** `grid-cols-2 gap-6`, **equal height**: Result card then Market card (logical), each `h-full flex flex-col` with a `flex-1` spacer before the Alert.
6. **Card / Sales** full width.

**768:** Page Header Mobile with one round primary `edit-2` (→ Edit sheet 768); stats `grid-cols-2`; then Batches, Result, Market, Sales stacked; at the end an `supply/action-row.jsx` with Button Outline full width «أوقف العرض» (`info-circle`) → Pause dialog 768 `103:7892`.

**(c) Elements**

Page Header:

| Element | DS | Icon | AR | EN | Data / link |
|---|---|---|---|---|---|
| Title | — | — | شاش معقم مقاس 10 سم (100 قطعة) | Sterile gauze 10 cm (100 pcs) | `products.name` (⚠ seed «شاش معقم 10×10 سم (100)» / "Sterile gauze 10×10 cm (100)"; data wins) |
| Subtitle | — | — | عرض قرب الانتهاء بخصم 20% · معروض من 20 جمادى الآخرة 1448 · GZ-10-100 | Near-expiry deal at 20% off · listed since 20 Jumada II 1448 · GZ-10-100 | deal: `detail.subtitleDeal` (`{pct}` from was/now, `startedAt` long Hijri, `products.code`); non-deal `subtitle_proposed`; draft `subtitleDraft_proposed` |
| Secondary | Button Outline | `info-circle` | أوقف العرض | Pause listing | → Pause dialog `100:4994` (wired) → `?pause=1`. Status-driven (proposal): active → Pause; paused → «رجّع العرض» `resumeListing_proposed`; draft → «احذف المسودة»; ended → hidden |
| Primary | Button Default | `edit-2` | عدّل العرض | Edit listing | → Edit sheet `105:7602` (wired) → `?sheet=edit`. Draft → primary becomes «اعرضها بالسوق» `publishDraft_proposed` and Edit moves to secondary; ended → «اعرضه مرة ثانية» |

Stats row (logical; Stat Card Neutral):

| # | Icon | Label | Value | Caption | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `box` | المعروض / Listed | 180 علبة | من تشغيلتين / from 2 batches | Secondary «2» | `qtyListed + soldQty` (what was put on offer), `batchIds.length` (`fromBatches`) |
| 2 | `shopping-cart` | انباع / Sold | 90 علبة | من المعروض / of the listed quantity | Secondary «50%» | `soldQty`, share |
| 3 | `eye` | المشاهدات / Views | 412 | طلبوا منها 6 مزوّدين / 6 providers ordered | Secondary «6» | `views`; distinct `buyerProviderId` among the listing's SOs (`requestedBy`). ⚠ Figma «طلبوا منها 6» vs 3 sales in the Sales card; count distinct buyers of all SOs (incl. declined) |
| 4 | `chart` | النتيجة للحين / Result so far | −54.00 ر.س | بدل 3,420 لو انتهت / instead of 3,420 if it expired | Secondary «90 علبة» | Σ sold (price − cost) × qty; caption = (`qtyListed + soldQty`) × cost (loss if nothing sold); badge = units sold. Value colour: Destructive text when < 0 (Figma red), Success when > 0 |

Card / Batches («التشغيلات في العرض» / "Batches in this listing"; caption «الأقرب انتهاءً تنباع أول، وبعدها الأقدم» / "Earliest expiry sells first, then the oldest"). Rows = `batchIds` in FEFO order (`sortFefo`):

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Batch | التشغيلة / Batch | «B-2609-0233» + Caption «تكلفة العلبة 19.00 ر.س» | `batches.id` (`<bdi>`), `costHalalas` | shown |
| Quantity | الكمية / Quantity | «30 من 120 باقية» / «انباع منها 90» | per batch: left on listing = this listing's FEFO share (`listedByBatch` for this listing only), listed at start = left + sold from that batch (SO lines with this `batchId`) | shown |
| Expiry | الانتهاء / Expiry | «تنتهي 15 شعبان 1448» / «بعد 45 يوم» | `expiry` long Hijri, `daysToExpiry` (`batches.inDays`) | hidden |
| Sell order | ترتيب البيع / Sell order | Badge «تنباع أول» Warning / «بعدها» Secondary | first FEFO batch with left > 0 → sells first; others → next; left 0 → «خلصت» `_proposed` Outline | shown |
| Remaining value at cost | قيمة الباقي بالتكلفة / Remaining value at cost | AR/Price | left × `costHalalas` | hidden |

Card / Result («الربح والخسارة» / "Profit and loss"; caption «على 90 علبة انباعت» / "On 90 boxes sold"), key-value lines (`supply/summary-box.jsx` rows without a box, or the Wave 3 key-value row):

| Line AR | Line EN | Value | Data |
|---|---|---|---|
| المبيعات (90 × 18.40) | Sales (90 × 18.40) | 1,656.00 ر.س | sold × price (multi-price history: Σ SO lines) |
| تكلفة التشغيلة (90 × 19.00) | Batch cost (90 × 19.00) | 1,710.00 ر.س | Σ sold × batch cost |
| النتيجة | Result | **−54.00 ر.س** (Destructive) | difference |

Then `flex-1`, then Alert **Info**: loss → «خسارة صغيرة أحسن من خسارة التشغيلة كلها» / «لو ما بعتها، 180 علبة تنتهي وتخسر 3,420.00 ر.س. بالخصم خسارتك للحين 54.00 ر.س بس.» (`result.lossTitle/lossBody`); profit → `profitTitle_proposed`/`profitBody_proposed`; no sales → `noSales_proposed` (no alert title).

Card / Market («سعرك والسوق» / "Your price and the market"; caption «نفس المنتج عند 6 مزوّدين ثانيين» → distinct providers in `marketOffers` for the product):

| Line AR | Line EN | Value | Data |
|---|---|---|---|
| سعرك | Your price | 18.40 ر.س | `priceHalalas` |
| متوسط السوق | Market median | 23.00 ر.س | `marketStats.medianHalalas` |
| أرخص عرض ثاني | Cheapest other offer | 22.40 ر.س | min `marketOffers.priceHalalas` for the product |
| أقل سعر مسموح (التكلفة + أقل هامش) | Lowest allowed price (cost + minimum margin) | 15.20 ر.س | `listings.minPriceHalalas` (seed lst-002 = 1520). ⚠ For a deal the floor is not "cost + margin" (15.20 = 19.00 × 0.8); see §3.6 pricing rules and §5.5 Q4 |

Then `flex-1`, then Alert Info: your price < cheapest other → «المساعد: سعرك أرخص عرض بالسوق» / «لو بقي 30 علبة من التشغيلة الأولى بعد أسبوع، بيقترح عليك خصم أكبر.» (`{qty}` = left on the first FEFO batch); else `aboveTitle_proposed` with `{price}` = cheapest other − 0.50 clamped to the floor.

Card / Sales («آخر المبيعات» / "Latest sales"; caption «3 طلبات من هذا العرض · كلها من التشغيلة الأولى»; the second clause only when every line came from the first FEFO batch):

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Buyer | المشتري / Buyer | name + Caption SO id | `providers.name`, `salesOrders.id` (`<bdi>`) | shown |
| Quantity | الكمية / Quantity | «40 علبة» / «B-2609-0233» | line `qty`, `batchId` | shown |
| Sale date | تاريخ البيع / Sale date | long Hijri | `acceptedAt` (proposal; `createdAt` for new) | hidden |
| Order status | حالة الطلب / Order status | Badge (SO display status table §4.0), e.g. «انسلّم» Success | `soDisplayStatus` | shown |
| Amount before VAT | المبلغ قبل الضريبة / Amount before VAT | AR/Price | qty × price | hidden |

Rows = SO lines for this listing (§3.X), newest first, max 5 (no pager); row → `/sales-orders/[id]`.

**(d) Interactions:** crumb «منتجاتي المعروضة» → `/listings`; Pause → dialog (wired); Edit → sheet (wired); 768 bottom Pause (wired); sale rows → SO detail (proposal).

### 3.5 New listing sheet

**(a) Frames:** AR 1440 `100:3308` · AR 768 `103:7983` · EN 1440 `106:16256` · EN 768 `106:23005`. Background = Active tab.

**(b) Layout:** `ui/sheet.jsx` side **End**, 400 wide (768: same 400 side sheet; Figma keeps it), `p-6 gap-5`, header (title + description + close Icon Button Ghost sm `nabdi-x` → Active, wired), body form `gap-4`, summary box, Alert Info, sticky footer (buttons end-aligned, primary last/rightmost).

**(c) Elements** (all fields DS: Field + control; required marked `*`):

| # | Field | Control | AR label / value | EN | Help AR / EN | Data / rule |
|---|---|---|---|---|---|---|
| 1 | Product * | Select (`nabdi/responsive-select.jsx`, searchable) | المنتج · مسحات كحولية (200 قطعة) | Product | «عندك 610 علبة بفرع النخيل» / "You have 610 boxes at Al Nakheel branch" | products with free stock > 0 in the current **selling** branch. Help = Σ free (on hand − reserved) in the branch, **not** minus listed (it's "what you have") |
| 2 | Batch * | Select | التشغيلة · «تنتهي 03/1449 · B-2611-0457» | Batch | «الأقرب انتهاءً، تنباع أول» / "Earliest expiry, sells first" | options = the product's live batches in the branch (not expired, not written off, free > 0), FEFO order, each «تنتهي {date} · {batch}»; default = first FEFO. Proposal: add a first option «كل التشغيلات (الأقرب انتهاءً أول)» `batchAll_proposed` so one listing spans several batches (lst-001 spans two). ⚠ Figma's batch B-2611-0457 «تنتهي 03/1449» vs seed expiry 2027-08-17 = 10 Safar 1449 (02/1449); data wins |
| 3a | Quantity listed * | Input number | الكمية المعروضة · 380 | Quantity listed | «المتوفر 610 علبة» / "610 boxes available" | max = **free to list** = `listingFreeQty(batchIds)` = Σ (on hand − reserved − held by *other* active/paused listings) (decision 6.36, same as `writeOffMax`). Soft warn when the rest falls below safety stock (`belowSafety_proposed`). Default = open `list` rec qty for this product if any, else free − (target + safety) |
| 3b | Price per box * | Input Group Currency (`nabdi/currency-input.jsx`) | سعر العلبة · 17.50 | Price per box | «المقترح من 13.80 إلى 18.20» / "Suggested SAR 13.80 to SAR 18.20" | band = [floor, ceiling] (§3.6). Default = `pickListPrice` |
| 4a | Minimum order | Input number with unit suffix | أقل طلب · 20 علبة | Minimum order | — | `minOrderQty`; default `products.cartonSize` (as `publishListing`); must be ≤ qty |
| 4b | Delivery | Select | التوصيل · خلال يومين | Delivery | — | `deliveryDays` options 1 / 2 / 3 / 5 (`deliveryOption`); default 2 |

Rows 3 and 4 are `grid-cols-2 gap-4` (also at 768: the sheet is 400 wide).

Summary box (`supply/summary-box.jsx`, muted):

| Line AR | EN | Value |
|---|---|---|
| قيمة العرض (380 × 17.50) | Listing value (380 × 17.50) | 6,650.00 ر.س |
| تكلفة التشغيلة (380 × 12.00) | Batch cost (380 × 12.00) | 4,560.00 ر.س |
| الربح المتوقع لو انباعت كلها | Expected profit if all sells | **+2,090.00 ر.س** (Success; Destructive when < 0) |

Cost = Σ FEFO picks × each batch's `costHalalas` (multi-batch: show the weighted unit cost in `{price}`).

Alert Info «هذا اقتراح المساعد» / «تصرف 3 علب باليوم وعندك 610، والسوق طلب 900 علبة آخر 30 يوم. الباقي بعد العرض يكفيك 76 يوم.» Shown only when the values came from an open `list` recommendation (`?rec=` or found by product); params from `rec.inputs` (`avgDaily`, `stock`, `demand`, cover after). Without a rec: no alert.

Footer: Button Outline «احفظ مسودة» / "Save draft" (→ Paused & drafts, wired) · Button Default «اعرض بالسوق» / "List on the market" (→ Published toast, wired).

**(d) Flow — create / publish (writes)**
1. Client validation (§3.6), field errors under each field (`sheet.errors.*_proposed`).
2. `POST /api/actions/listings/create` `{productId, batchIds, qty, priceHalalas, minOrderQty, deliveryDays, publish: boolean, recommendationId?}` → `actionSession('listings')` → `createListingLocked` (§5.1).
3. Server re-validates inside the lock (free qty, floor, deal cap, branch can sell); errors → 409/422 with the key.
4. Writes `listings` row (`lst-NNN` via the shared `nextListingId`): `status: publish ? 'active' : 'draft'`, `isDeal` = any picked batch within `nearExpiryWindowDays` **and** price < batch `priceHalalas`, `wasPriceHalalas` = batch price when deal, `minPriceHalalas` = floor, `channel:'nabdi'`, `createdBy:'user'`, timestamps, `soldQty 0`, `views 0`.
5. If an open `list` / `sell-first` / `drop-price` rec exists for the same batch(es) and the user came from it (`recommendationId`), close it (`status:'accepted'`, `acceptedAt`), same as the assistant path. If an assistant **draft** already exists for that rec, update and publish that draft instead of creating a new row (no duplicates; decision 6.33).
6. No stock movement: a listing only **holds** units (derived through `listedByBatch`), it doesn't reserve them (`qtyReserved` unchanged). `writeOffMax` already accounts for it.
7. Client: close sheet, `router.push('/listings')`, toast (3.8). Save draft → `router.push('/listings/paused')` + `toasts.draftSaved_proposed`.

### 3.6 Pricing and quantity rules (both sheets)

Module-owned pure helpers in `lib/domain/listings.js`, used by the sheet (live) and by the server (authoritative):

| Rule | Normal listing | Near-expiry deal (a picked batch has `daysToExpiry ≤ nearExpiryWindowDays`) |
|---|---|---|
| Floor | round(max pick cost × (1 + `minMarginPct`/100)); `products.minMarginPct` overrides `thresholds.minMarginPct` (swabs 15 → 12.00 × 1.15 = **13.80**, matches Figma) | round(batch `priceHalalas` × (1 − `maxNearExpiryDiscountPct`/100)) (gauze 23.00 × 0.75 = 17.25). ⚠ Figma/seed show 15.20 (= cost × 0.80); lead decision §5.5 Q4 |
| Ceiling | market median (`marketStats.medianHalalas`) | batch `priceHalalas` (the was-price) |
| Below floor | error `priceBelowFloor` (blocking) | error `dealTooDeep` (blocking) |
| Above ceiling | **warning** only (`priceAboveCeiling_proposed`, Alert Warning in the sheet), not blocking: the seed's active gloves M listing (lst-015, 27.50) is already above the 23.10 median | price ≥ was-price → not a deal (`isDeal:false`) |
| Below cost | not possible (floor > cost) | allowed; the sheet shows Alert Info «السعر تحت التكلفة بـ 0.60 ر.س للعلبة» / «وهذا مقصود: أحسن من خسارة 3,420.00 ر.س لو انتهت التشغيلة.» (`belowCostTitle/Body`) |
| Qty | 1 ≤ qty ≤ `listingFreeQty`; integer | same |
| Batches | FEFO order; expired or written-off batches can't be listed (`batchExpired_proposed`) | same |
| Branch | `org.branches[branchId].sell === true` | same |

`listingFreeQty(batchIds, {exceptListingId})` = Σ over batches of `availableQty(batch)` (on hand − reserved) minus `listedByBatch(batches, listings without exceptListingId)`. The assistant's private `freeOf` in `server/assistant.js` does exactly this; lift it (§5.1).

### 3.7 Edit sheet

**(a) Frames:** AR 1440 `105:7602` · AR 768 `105:8018` · EN 1440 `106:19957` · EN 768 `106:24100`. Background = Listing detail.

Same sheet anatomy as 3.5 with:

| Element | AR | EN | Data / rule |
|---|---|---|---|
| Title / description | عدّل العرض / التعديل يطبق على الطلبات الجاية بس، والطلبات اللي جت تكمل بسعرها. | Edit listing / Changes apply to new orders only; orders already placed keep their price. | — |
| Product (read-only Select, disabled) | help «باقي منه 90 علبة بالعرض» | "90 boxes left in the listing" | `qtyListed`. Product can't change |
| Batch | «تنتهي 15 شعبان 1448 · B-2609-0233», help «وبعدها التشغيلة الثانية» | "Then the second batch" | first FEFO batch with left > 0; help when more batches follow. Editable only for drafts (proposal) |
| Quantity listed | 90, help «الباقي بالعرض» | "Left in the listing" | new `qtyListed`; max = `listingFreeQty(batchIds, {exceptListingId: id})` |
| Price | 18.40, help «المقترح من 15.20 إلى 23.00» | "Suggested SAR 15.20 to SAR 23.00" | band per §3.6 |
| Minimum order | 10 علب | 10 boxes | |
| Delivery | not in the edit frame | — | keep current (proposal: show it as in New) |
| Summary | «قيمة الباقي (90 × 18.40)» 1,656.00 · «تكلفته (90 × 19.00)» 1,710.00 · «النتيجة لو انباع كله» −54.00 | "Remaining value · Its cost · Result if all sells" | `summary.valueLeft/costLeft/netLeft` |
| Alert Info | «السعر تحت التكلفة بـ 0.60 ر.س للعلبة» / «وهذا مقصود: أحسن من خسارة 3,420.00 ر.س لو انتهت التشغيلة.» | see messages | only when price < cost |
| Footer | «إلغاء» Outline (→ detail, wired) · «احفظ التعديل» Default (→ detail, wired) | Cancel · Save changes | |

Write: `POST /api/actions/listings/update` `{id, qty, priceHalalas, minOrderQty, deliveryDays}` → `updateListingLocked`. Sets `isDeal`/`wasPriceHalalas` again from the new price, `lastEventAt`. Open SOs keep their line prices (they're stored on the SO). If qty is set to 0 → treat as end (`sold-out` if `soldQty > 0`, else `removed`). Toast `toasts.saved_proposed`.

### 3.8 Published toast

**(a) Frames:** AR `100:3617` · EN `106:17611` (Toast over the Active tab, the new swabs row on top with «جديد»).

Toast Success (`notify.success`), bottom-end: title «انعرضت 380 علبة مسحات كحولية بالسوق» / "380 boxes of Alcohol swabs listed on the market" (`toasts.published`), description «تلقاها أول القائمة في العروض النشطة» / "You'll find it at the top of Active listings", action Button Outline sm «شوف العرض» / "View listing" → Active in Figma; code → `/listings/[newId]`. ⚠ Toast layer is named "Toast / Received" in every module (Figma naming only).

### 3.9 Pause dialog

**(a) Frames:** AR 1440 `100:4994` · AR 768 `103:7892` · EN 1440 `106:18820` · EN 768 `106:22077`. Background = detail.

**(b) Layout:** `nabdi/responsive-dialog.jsx` 512, `p-6 gap-5`; header title + description + close; body key-value lines + Alert Warning; footer.

| Element | AR | EN | Data |
|---|---|---|---|
| Title | توقف هذا العرض؟ | Pause this listing? | — |
| Description | المشترين ما يقدرون يطلبون منه، والطلبات اللي جت قبل تكمل عادي. ترجعه بأي وقت. | Buyers can't order from it, and orders already placed go ahead as normal. You can resume it any time. | — |
| Line | العرض · شاش معقم مقاس 10 سم | Listing · … | product name |
| Line | الباقي · 90 علبة من تشغيلتين | Left · 90 boxes from 2 batches | `qtyListed`, batches with left > 0 (`pause.leftValue`) |
| Line | أقرب انتهاء · 15 شعبان 1448 · بعد 45 يوم | Nearest expiry · … · in 45 days | first FEFO batch |
| Line | طلبات مفتوحة · ما فيه | Open orders · None | SOs on this listing with status ∈ {new, accepted, preparing} (`openCount_proposed`) |
| Alert Warning | التشغيلة الأولى تنتهي بعد 45 يوم / لو وقفته أكثر من أسبوع، المساعد بيذكرك عشان ما تخسر الـ30 علبة الباقية منها. | The first batch expires in 45 days / If it stays paused more than a week, … | show when the first batch is within `nearExpiryWindowDays` |
| Footer | «إلغاء» Outline · «أوقف العرض» Default | Cancel · Pause listing | → Paused tab (wired) |

Write: `POST /api/actions/listings/status` `{id, status:'paused', reason:'user'}` → `setListingStatusLocked`. Paused still **holds** units (decision 6.36: `HOLDING_LISTING_STATUSES` = active, paused), so free stock doesn't change. `pausedAt`, `lastEventAt`. Client → `/listings/paused` + `toasts.paused_proposed`. The "assistant reminds you after a week" promise → Wave 2 assistant engine rule (not in Wave 4; §5.5 Q8).

**Resume / end (not designed; proposals):** resume = `setListingStatusLocked(id,'active')` after re-checking free qty (a `below-safety-stock` pause resumes only if the stock is back above safety). End = confirm dialog `end_proposed.*` (same anatomy, Destructive primary) → `status:'ended'`, `endReason:'removed'`, `endedAt`; units are released automatically (ended doesn't hold).

**Auto-pause / auto-end (system rules; lead decision where to run them):**
- `below-safety-stock`: after any stock write that drops a product's free stock below `safetyStockDays × avgDaily30`, pause its active listings (`pauseReason:'below-safety-stock'`). Proposal: run in the shared SO / stock writes via a `reconcileListingsLocked(productId, branchId)` helper (§5.1).
- `sold-out`: when a listing's `qtyListed` reaches 0 through sales.
- `expired`: when every batch of the listing is expired (`isExpired`) — checked lazily on read (`listingDisplayStatus`) and written by `reconcileListingsLocked`.
- Holding can never exceed free stock: if a write-off / return shrinks a batch, `reconcileListingsLocked` trims `qtyListed` (decision 6.36 invariant).

### 3.10 States (1440 designed; 768 = same blocks stacked)

| State | Frame | Blocks | Copy |
|---|---|---|---|
| Loading | `100:5587` / EN `106:25136` | real page top + tabs; 4 Skeleton stat cards 262×155; Filter Bar skeleton 1120×48; table skeleton 1120×520 | aria `states.loading` |
| Empty | `100:5722` / EN `106:25847` | page top + tabs; `ui/empty.jsx` icon `shop` | «ما عندك عروض بالسوق للحين» / «اعرض الفايض من مخزونك أو التشغيلات القريبة من الانتهاء، والمساعد يقترح عليك الكمية والسعر.» + Button Default `add` «اعرض منتج» (→ New sheet, wired) |
| Error | `100:5857` / EN `106:26564` | page top; Alert Destructive «ما قدرنا نحمّل عروضك» + Outline sm retry; skeletons | `states.errorTitle`, `actions.tryAgain` |

Empty applies when the user has **no listings at all**. Empty per tab / filtered → `states.noPaused*`, `noEnded*`, `noResults*` (`_proposed`), with the stats row still shown.

### 3.D DS gaps (My listings)

1. **Input Group has no State property** (DESIGN_LOG): the price field can't show error/disabled in Figma. Code: `nabdi/currency-input.jsx` takes `aria-invalid` like Input.
2. **Stray nodes:** Input Group instance `100:3515` loose on the page.
3. **Read-only Select** (Edit sheet product) isn't a designed state; use `disabled`.
4. **Stat badge repeating the caption** (Listed value «14 عرض» next to «14 عرض نشط»). Design call.
5. **Row ⋯ menus** not designed for any tab; proposals in 3.1–3.3.
6. **Resume / end / delete-draft** flows not designed (dialogs proposed with the Pause anatomy).
7. **Filter Bar date slot** holds a period preset (Select in code).
8. **Toast with action** («شوف العرض») — fine with `notify`; Figma layer naming "Toast / Received".
9. **Gold Offer Soft badge** for «عرض قرب الانتهاء» — allowed (gold = offers only).

### 3.C Copy-rule and consistency problems (My listings), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Table codes, detail subtitle | aliases AS-100 / GZ-10-100 instead of canonical codes | `products.code` |
| 2 | Detail | a sold-through gauze deal; seed lst-002 is a draft (decision 6.35) | data wins; draft variant |
| 3 | Market card floor label | «التكلفة + أقل هامش» but 15.20 is cost − 20% | deal floor label `_proposed` «أقل سعر مسموح (أكبر خصم {pct}%)» after Q4 |
| 4 | Stat 1 | badge «14 عرض» repeats «14 عرض نشط» | drop the badge (design chat) |
| 5 | Stat 4 | "last 30 days" / +240 views not derivable | Q7 |
| 6 | Detail stat 3 | «طلبوا منها 6 مزوّدين» vs 3 rows in Latest sales | count distinct buyers incl. declined; or 3 |
| 7 | New sheet | batch expiry «03/1449» vs seed 02/1449 | data wins |
| 8 | Product names | Figma «شاش معقم مقاس 10 سم (100 قطعة)» vs seed «شاش معقم 10×10 سم (100)» | data wins |
| 9 | Error retry | «حاول مرة ثانية» | «جرّب مرة ثانية» (§5.4 #1) |

### 3.M Messages (`listings.*`)

Full content of `messages/ar/listings.json` and `messages/en/listings.json` (no wrapper key). Placeholders: `{count}`, `{total}`, `{from}`, `{to}`, `{qty}`, `{unit}`, `{listed}`, `{left}`, `{sold}`, `{product}`, `{code}`, `{batch}`, `{batches}`, `{branch}`, `{date}`, `{days}`, `{price}`, `{min}`, `{max}`, `{pct}`, `{amount}`, `{loss}`, `{diff}`, `{daily}`, `{onHand}`, `{demand}`. Both blocks parse as ICU and have the same 217 keys and the same arguments per key.

```json
{
  "title": "منتجاتي المعروضة",
  "subtitle": "اللي تعرضه للمزوّدين الثانيين: الكمية والسعر والمشاهدات واللي انباع. التشغيلات تنعرض الأقرب انتهاءً أول.",
  "crumbs": {
    "home": "الرئيسية",
    "listings": "منتجاتي المعروضة"
  },
  "actions": {
    "listProduct": "اعرض منتج",
    "editListing": "عدّل العرض",
    "pauseListing": "أوقف العرض",
    "resumeListing_proposed": "رجّع العرض",
    "endListing_proposed": "شيل العرض",
    "publishDraft_proposed": "اعرضها بالسوق",
    "deleteDraft_proposed": "احذف المسودة",
    "relist_proposed": "اعرضه مرة ثانية",
    "saveDraft": "احفظ مسودة",
    "publish": "اعرض بالسوق",
    "saveChanges": "احفظ التعديل",
    "viewListing": "شوف العرض",
    "cancel": "إلغاء",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر",
    "viewBatch_proposed": "شوف التشغيلة",
    "viewOrder_proposed": "شوف الطلب"
  },
  "tabs": {
    "label": "أقسام العروض",
    "active": "نشطة",
    "pausedDrafts": "موقوفة ومسودات",
    "ended": "انتهت"
  },
  "kpi": {
    "listedValue": "قيمة المعروض الحين",
    "activeCount": "{count, plural, =0 {ما فيه عرض نشط} one {عرض نشط واحد} two {عرضين نشطين} few {# عروض نشطة} other {# عرض نشط}}",
    "listingsBadge": "{count, plural, one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}}",
    "sales30": "مبيعات آخر 30 يوم",
    "vsPrev": "عن الشهر اللي قبله",
    "profit": "ربح المبيعات",
    "afterDealLoss": "بعد خسارة العروض",
    "views": "المشاهدات",
    "last30": "آخر 30 يوم"
  },
  "filters": {
    "search": "دوّر بالمنتج أو التشغيلة",
    "allBranches": "كل الفروع",
    "period": {
      "label": "الفترة",
      "last30": "آخر 30 يوم",
      "last90_proposed": "آخر 90 يوم",
      "all_proposed": "كل الفترات"
    },
    "allStatuses": "كل الحالات",
    "results": "{count, plural, =0 {ولا عرض} one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}}"
  },
  "cols": {
    "product": "المنتج والتشغيلة",
    "sold": "انباع",
    "views": "المشاهدات",
    "status": "حالة العرض",
    "price": "سعر العلبة",
    "actions": "خيارات"
  },
  "cells": {
    "productMeta": "{code} · {batch}",
    "moreBatches": "{batch} +{count}",
    "soldOf": "{sold} من {listed} انباعت",
    "listedToday": "عرضتها اليوم",
    "listedOn": "معروض من {date}",
    "views": "{count, plural, =0 {ما فيه مشاهدات} one {مشاهدة وحدة} two {مشاهدتين} few {# مشاهدات} other {# مشاهدة}}",
    "noSalesYet": "ما فيه بيع للحين",
    "lastSale": "آخر بيع {date}",
    "readyQty": "{qty} {unit} جاهزة",
    "assistantDraft": "مسودة من المساعد",
    "notListedYet": "ما انعرضت للحين",
    "pausedByYou": "وقفتها أنت",
    "belowSafety": "نزل تحت مخزون الأمان",
    "pausedOn": "وقفت {date}",
    "soldOut": "خلصت الكمية",
    "removedBeforeExpiry": "شلناها قبل الانتهاء",
    "removedByYou": "شلتها أنت",
    "endedOn": "انتهت {date}",
    "removedOn": "انشالت {date}",
    "perBox": "{price}",
    "wasPrice": "كان {price}"
  },
  "status": {
    "new": "جديد",
    "deal": "عرض قرب الانتهاء",
    "almostSoldOut": "يخلص قريب",
    "active": "نشط",
    "draft": "مسودة",
    "paused": "موقوف",
    "autoPaused": "موقوف تلقائي",
    "soldOut": "انباعت كلها",
    "expired": "انتهت صلاحيتها",
    "removed": "انشالت"
  },
  "pager": "عرض {from} إلى {to} من {total, plural, one {عرض واحد} two {عرضين} few {# عروض} other {# عرض}}",
  "detail": {
    "subtitleDeal": "عرض قرب الانتهاء بخصم {pct}% · معروض من {date} · {code}",
    "subtitle_proposed": "معروض من {date} · {code}",
    "subtitleDraft_proposed": "مسودة · {code}",
    "kpi": {
      "listed": "المعروض",
      "fromBatches": "{count, plural, one {من تشغيلة وحدة} two {من تشغيلتين} few {من # تشغيلات} other {من # تشغيلة}}",
      "sold": "انباع",
      "ofListed": "من المعروض",
      "views": "المشاهدات",
      "requestedBy": "{count, plural, =0 {ما طلب منها أحد للحين} one {طلب منها مزوّد واحد} two {طلبوا منها مزوّدين} few {طلبوا منها # مزوّدين} other {طلبوا منها # مزوّد}}",
      "result": "النتيجة للحين",
      "insteadOf": "بدل {amount} لو انتهت",
      "qtyBadge": "{qty} {unit}"
    },
    "batches": {
      "title": "التشغيلات في العرض",
      "caption": "الأقرب انتهاءً تنباع أول، وبعدها الأقدم",
      "cols": {
        "batch": "التشغيلة",
        "qty": "الكمية",
        "expiry": "الانتهاء",
        "order": "ترتيب البيع",
        "value": "قيمة الباقي بالتكلفة"
      },
      "cost": "تكلفة العلبة {price}",
      "left": "{left} من {listed} باقية",
      "soldFrom": "انباع منها {qty}",
      "expires": "تنتهي {date}",
      "inDays": "{days, plural, =0 {اليوم} one {بعد يوم} two {بعد يومين} few {بعد # أيام} other {بعد # يوم}}",
      "sellsFirst": "تنباع أول",
      "next": "بعدها",
      "soldOut_proposed": "خلصت"
    },
    "result": {
      "title": "الربح والخسارة",
      "caption": "على {qty} {unit} انباعت",
      "sales": "المبيعات ({qty} × {price})",
      "cost": "تكلفة التشغيلة ({qty} × {price})",
      "net": "النتيجة",
      "lossTitle": "خسارة صغيرة أحسن من خسارة التشغيلة كلها",
      "lossBody": "لو ما بعتها، {qty} {unit} تنتهي وتخسر {amount}. بالخصم خسارتك للحين {loss} بس.",
      "profitTitle_proposed": "العرض يربح",
      "profitBody_proposed": "ربحك للحين {amount} على {qty} {unit}، بهامش {pct}%.",
      "noSales_proposed": "ما انباع شي للحين، النتيجة تطلع أول ما يوصلك طلب."
    },
    "market": {
      "title": "سعرك والسوق",
      "caption": "{count, plural, =0 {ما يبيعه أحد ثاني بالسوق} one {نفس المنتج عند مزوّد واحد ثاني} two {نفس المنتج عند مزوّدين ثانيين} few {نفس المنتج عند # مزوّدين ثانيين} other {نفس المنتج عند # مزوّد ثاني}}",
      "yourPrice": "سعرك",
      "median": "متوسط السوق",
      "cheapestOther": "أرخص عرض ثاني",
      "floor": "أقل سعر مسموح (التكلفة + أقل هامش)",
      "cheapestTitle": "المساعد: سعرك أرخص عرض بالسوق",
      "cheapestBody": "لو بقي {qty} {unit} من التشغيلة الأولى بعد أسبوع، بيقترح عليك خصم أكبر.",
      "aboveTitle_proposed": "المساعد: سعرك أعلى من أرخص عرض",
      "aboveBody_proposed": "لو نزلته لـ{price} تصير أرخص عرض بالسوق وتبيع أسرع."
    },
    "sales": {
      "title": "آخر المبيعات",
      "caption": "{count, plural, =0 {ما فيه طلبات من هذا العرض} one {طلب واحد من هذا العرض} two {طلبين من هذا العرض} few {# طلبات من هذا العرض} other {# طلب من هذا العرض}}",
      "captionOneBatch": "كلها من التشغيلة الأولى",
      "cols": {
        "buyer": "المشتري",
        "qty": "الكمية",
        "date": "تاريخ البيع",
        "status": "حالة الطلب",
        "amount": "المبلغ قبل الضريبة"
      },
      "empty_proposed": "أول ما يطلب مزوّد من هذا العرض، يطلع طلبه هنا."
    }
  },
  "sheet": {
    "newTitle": "اعرض منتج بالسوق",
    "newDescription": "المزوّدين يشوفون العرض ويطلبون منه، والتشغيلات تطلع الأقرب انتهاءً أول.",
    "editTitle": "عدّل العرض",
    "editDescription": "التعديل يطبق على الطلبات الجاية بس، والطلبات اللي جت تكمل بسعرها.",
    "product": "المنتج",
    "productPlaceholder_proposed": "اختر منتج",
    "productHelp": "عندك {qty} {unit} ب{branch}",
    "productHelpEdit": "باقي منه {qty} {unit} بالعرض",
    "batch": "التشغيلة",
    "batchOption": "تنتهي {date} · {batch}",
    "batchHelp": "الأقرب انتهاءً، تنباع أول",
    "batchHelpEdit": "وبعدها التشغيلة الثانية",
    "batchAll_proposed": "كل التشغيلات (الأقرب انتهاءً أول)",
    "qty": "الكمية المعروضة",
    "qtyHelp": "المتوفر {qty} {unit}",
    "qtyHelpEdit": "الباقي بالعرض",
    "price": "سعر العلبة",
    "priceHelp": "المقترح من {min} إلى {max}",
    "minOrder": "أقل طلب",
    "minOrderValue": "{qty} {unit}",
    "delivery": "التوصيل",
    "deliveryOption": "{days, plural, =0 {نفس اليوم} one {خلال يوم} two {خلال يومين} few {خلال # أيام} other {خلال # يوم}}",
    "summary": {
      "value": "قيمة العرض ({qty} × {price})",
      "valueLeft": "قيمة الباقي ({qty} × {price})",
      "cost": "تكلفة التشغيلة ({qty} × {price})",
      "costLeft": "تكلفته ({qty} × {price})",
      "profit": "الربح المتوقع لو انباعت كلها",
      "netLeft": "النتيجة لو انباع كله"
    },
    "suggestionTitle": "هذا اقتراح المساعد",
    "suggestionBody": "تصرف {daily} باليوم وعندك {onHand}، والسوق طلب {demand} آخر 30 يوم. الباقي بعد العرض يكفيك {days} يوم.",
    "belowCostTitle": "السعر تحت التكلفة بـ {diff} للعلبة",
    "belowCostBody": "وهذا مقصود: أحسن من خسارة {amount} لو انتهت التشغيلة.",
    "errors": {
      "productRequired_proposed": "اختر المنتج",
      "batchRequired_proposed": "اختر التشغيلة",
      "qtyRequired_proposed": "اكتب الكمية",
      "qtyAboveFree_proposed": "المتوفر للعرض {qty} {unit} بس (بعد المحجوز والمعروض)",
      "belowSafety_proposed": "لو عرضت هالكمية ينزل مخزونك تحت مخزون الأمان ({qty} {unit})",
      "priceRequired_proposed": "اكتب السعر",
      "priceBelowFloor_proposed": "أقل سعر مسموح {price} (التكلفة + أقل هامش {pct}%)",
      "dealTooDeep_proposed": "أكبر خصم مسموح على عروض قرب الانتهاء {pct}%",
      "priceAboveCeiling_proposed": "السعر أعلى من متوسط السوق بكثير، المزوّدين ما بيطلبون منه",
      "minOrderAboveQty_proposed": "أقل طلب لازم يكون أقل من الكمية المعروضة",
      "batchExpired_proposed": "هالتشغيلة انتهت صلاحيتها وما تنعرض"
    }
  },
  "pause": {
    "title": "توقف هذا العرض؟",
    "description": "المشترين ما يقدرون يطلبون منه، والطلبات اللي جت قبل تكمل عادي. ترجعه بأي وقت.",
    "listing": "العرض",
    "left": "الباقي",
    "leftValue": "{qty} {unit} {batches, plural, one {من تشغيلة وحدة} two {من تشغيلتين} few {من # تشغيلات} other {من # تشغيلة}}",
    "nearestExpiry": "أقرب انتهاء",
    "nearestValue": "{date} · {left}",
    "openOrders": "طلبات مفتوحة",
    "none": "ما فيه",
    "openCount_proposed": "{count, plural, one {طلب واحد} two {طلبين} few {# طلبات} other {# طلب}}",
    "warnTitle": "التشغيلة الأولى تنتهي {left}",
    "warnBody": "لو وقفته أكثر من أسبوع، المساعد بيذكرك عشان ما تخسر الـ{qty} {unit} الباقية منها.",
    "confirm": "أوقف العرض"
  },
  "end_proposed": {
    "title": "تشيل هذا العرض من السوق؟",
    "description": "العرض ينتقل لـ«انتهت» والكمية ترجع لمخزونك. الطلبات اللي جت قبل تكمل عادي.",
    "confirm": "شيل العرض"
  },
  "toasts": {
    "published": "انعرضت {qty} {unit} {product} بالسوق",
    "publishedBody": "تلقاها أول القائمة في العروض النشطة",
    "draftSaved_proposed": "انحفظت المسودة",
    "draftSavedBody_proposed": "تلقاها في «موقوفة ومسودات»",
    "saved_proposed": "انحفظ التعديل",
    "paused_proposed": "وقفنا عرض {product}",
    "pausedBody_proposed": "ترجعه بأي وقت من «موقوفة ومسودات»",
    "resumed_proposed": "رجع عرض {product} للسوق",
    "ended_proposed": "شلنا عرض {product} من السوق",
    "failed_proposed": "ما قدرنا نحفظ، جرّب مرة ثانية."
  },
  "states": {
    "loading": "جاري تحميل عروضك",
    "emptyTitle": "ما عندك عروض بالسوق للحين",
    "emptyBody": "اعرض الفايض من مخزونك أو التشغيلات القريبة من الانتهاء، والمساعد يقترح عليك الكمية والسعر.",
    "errorTitle": "ما قدرنا نحمّل عروضك",
    "errorBody_proposed": "صار خلل في الاتصال. جرّب مرة ثانية بعد شوي.",
    "noPausedTitle_proposed": "ما فيه عروض موقوفة أو مسودات",
    "noEndedTitle_proposed": "ما فيه عروض منتهية للحين",
    "noResultsTitle_proposed": "ما لقينا عروض تطابق بحثك"
  },
  "units": {
    "box": "{count, plural, one {علبة} two {علبتين} few {علب} other {علبة}}"
  }
}
```

```json
{
  "title": "My listings",
  "subtitle": "What you sell to other providers: quantity, price, views and units sold. Batches go out earliest expiry first.",
  "crumbs": {
    "home": "Home",
    "listings": "My listings"
  },
  "actions": {
    "listProduct": "List a product",
    "editListing": "Edit listing",
    "pauseListing": "Pause listing",
    "resumeListing_proposed": "Resume listing",
    "endListing_proposed": "Remove listing",
    "publishDraft_proposed": "List on the market",
    "deleteDraft_proposed": "Delete draft",
    "relist_proposed": "List again",
    "saveDraft": "Save draft",
    "publish": "List on the market",
    "saveChanges": "Save changes",
    "viewListing": "View listing",
    "cancel": "Cancel",
    "close": "Close",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options",
    "viewBatch_proposed": "View batch",
    "viewOrder_proposed": "View order"
  },
  "tabs": {
    "label": "Listing sections",
    "active": "Active",
    "pausedDrafts": "Paused & drafts",
    "ended": "Ended"
  },
  "kpi": {
    "listedValue": "Listed value now",
    "activeCount": "{count, plural, =0 {No active listings} one {1 active listing} other {# active listings}}",
    "listingsBadge": "{count, plural, one {1 listing} other {# listings}}",
    "sales30": "Sales, last 30 days",
    "vsPrev": "vs the month before",
    "profit": "Profit on sales",
    "afterDealLoss": "after deal losses",
    "views": "Views",
    "last30": "Last 30 days"
  },
  "filters": {
    "search": "Search product or batch",
    "allBranches": "All branches",
    "period": {
      "label": "Period",
      "last30": "Last 30 days",
      "last90_proposed": "Last 90 days",
      "all_proposed": "All time"
    },
    "allStatuses": "All statuses",
    "results": "{count, plural, =0 {No listings} one {1 listing} other {# listings}}"
  },
  "cols": {
    "product": "Product and batch",
    "sold": "Sold",
    "views": "Views",
    "status": "Listing status",
    "price": "Price per box",
    "actions": "Options"
  },
  "cells": {
    "productMeta": "{code} · {batch}",
    "moreBatches": "{batch} +{count}",
    "soldOf": "{sold} of {listed} sold",
    "listedToday": "Listed today",
    "listedOn": "Listed since {date}",
    "views": "{count, plural, =0 {No views} one {1 view} other {# views}}",
    "noSalesYet": "No sales yet",
    "lastSale": "Sold {date}",
    "readyQty": "{qty} {unit} ready",
    "assistantDraft": "Draft from the assistant",
    "notListedYet": "Not listed yet",
    "pausedByYou": "Paused by you",
    "belowSafety": "Fell below safety stock",
    "pausedOn": "Paused {date}",
    "soldOut": "All sold",
    "removedBeforeExpiry": "Removed before expiry",
    "removedByYou": "Removed by you",
    "endedOn": "Ended {date}",
    "removedOn": "Removed {date}",
    "perBox": "{price}",
    "wasPrice": "Was {price}"
  },
  "status": {
    "new": "New",
    "deal": "Near-expiry deal",
    "almostSoldOut": "Almost sold out",
    "active": "Active",
    "draft": "Draft",
    "paused": "Paused",
    "autoPaused": "Auto-paused",
    "soldOut": "Sold out",
    "expired": "Expired",
    "removed": "Removed"
  },
  "pager": "Showing {from} to {to} of {total, plural, one {1 listing} other {# listings}}",
  "detail": {
    "subtitleDeal": "Near-expiry deal at {pct}% off · listed since {date} · {code}",
    "subtitle_proposed": "Listed since {date} · {code}",
    "subtitleDraft_proposed": "Draft · {code}",
    "kpi": {
      "listed": "Listed",
      "fromBatches": "{count, plural, one {from 1 batch} other {from # batches}}",
      "sold": "Sold",
      "ofListed": "of the listed quantity",
      "views": "Views",
      "requestedBy": "{count, plural, =0 {No orders yet} one {1 provider ordered} other {# providers ordered}}",
      "result": "Result so far",
      "insteadOf": "instead of {amount} if it expired",
      "qtyBadge": "{qty} {unit}"
    },
    "batches": {
      "title": "Batches in this listing",
      "caption": "Earliest expiry sells first, then the oldest",
      "cols": {
        "batch": "Batch",
        "qty": "Quantity",
        "expiry": "Expiry",
        "order": "Sell order",
        "value": "Remaining value at cost"
      },
      "cost": "Cost per box {price}",
      "left": "{left} of {listed} left",
      "soldFrom": "{qty} sold",
      "expires": "Expires {date}",
      "inDays": "{days, plural, =0 {today} one {in 1 day} other {in # days}}",
      "sellsFirst": "Sells first",
      "next": "Next",
      "soldOut_proposed": "Sold out"
    },
    "result": {
      "title": "Profit and loss",
      "caption": "On {qty} {unit} sold",
      "sales": "Sales ({qty} × {price})",
      "cost": "Batch cost ({qty} × {price})",
      "net": "Result",
      "lossTitle": "A small loss beats losing the whole batch",
      "lossBody": "If you didn't sell, {qty} {unit} would expire and you'd lose {amount}. With the discount you've lost only {loss} so far.",
      "profitTitle_proposed": "This listing is making a profit",
      "profitBody_proposed": "Your profit so far is {amount} on {qty} {unit}, a {pct}% margin.",
      "noSales_proposed": "Nothing sold yet. The result shows once you get an order."
    },
    "market": {
      "title": "Your price and the market",
      "caption": "{count, plural, =0 {No one else sells this on the market} one {The same product from 1 other provider} other {The same product from # other providers}}",
      "yourPrice": "Your price",
      "median": "Market median",
      "cheapestOther": "Cheapest other offer",
      "floor": "Lowest allowed price (cost + minimum margin)",
      "cheapestTitle": "Assistant: yours is the cheapest offer on the market",
      "cheapestBody": "If {qty} {unit} of the first batch are still left in a week, it will suggest a bigger discount.",
      "aboveTitle_proposed": "Assistant: your price is above the cheapest offer",
      "aboveBody_proposed": "Lower it to {price} to be the cheapest offer and sell faster."
    },
    "sales": {
      "title": "Latest sales",
      "caption": "{count, plural, =0 {No orders from this listing} one {1 order from this listing} other {# orders from this listing}}",
      "captionOneBatch": "all from the first batch",
      "cols": {
        "buyer": "Buyer",
        "qty": "Quantity",
        "date": "Sale date",
        "status": "Order status",
        "amount": "Amount before VAT"
      },
      "empty_proposed": "When a provider orders from this listing, the order shows here."
    }
  },
  "sheet": {
    "newTitle": "List a product on the market",
    "newDescription": "Providers see the listing and order from it; batches go out earliest expiry first.",
    "editTitle": "Edit listing",
    "editDescription": "Changes apply to new orders only; orders already placed keep their price.",
    "product": "Product",
    "productPlaceholder_proposed": "Choose a product",
    "productHelp": "You have {qty} {unit} at {branch}",
    "productHelpEdit": "{qty} {unit} left in the listing",
    "batch": "Batch",
    "batchOption": "Expires {date} · {batch}",
    "batchHelp": "Earliest expiry, sells first",
    "batchHelpEdit": "Then the second batch",
    "batchAll_proposed": "All batches (earliest expiry first)",
    "qty": "Quantity listed",
    "qtyHelp": "{qty} {unit} available",
    "qtyHelpEdit": "Left in the listing",
    "price": "Price per box",
    "priceHelp": "Suggested {min} to {max}",
    "minOrder": "Minimum order",
    "minOrderValue": "{qty} {unit}",
    "delivery": "Delivery",
    "deliveryOption": "{days, plural, =0 {Same day} one {Within 1 day} other {Within # days}}",
    "summary": {
      "value": "Listing value ({qty} × {price})",
      "valueLeft": "Remaining value ({qty} × {price})",
      "cost": "Batch cost ({qty} × {price})",
      "costLeft": "Its cost ({qty} × {price})",
      "profit": "Expected profit if all sells",
      "netLeft": "Result if all sells"
    },
    "suggestionTitle": "The assistant suggested this",
    "suggestionBody": "You use {daily} a day and have {onHand}, and the market ordered {demand} in the last 30 days. What's left after listing lasts you {days} days.",
    "belowCostTitle": "The price is {diff} a box below cost",
    "belowCostBody": "That's on purpose: better than losing {amount} if the batch expires.",
    "errors": {
      "productRequired_proposed": "Choose a product",
      "batchRequired_proposed": "Choose a batch",
      "qtyRequired_proposed": "Enter a quantity",
      "qtyAboveFree_proposed": "Only {qty} {unit} are free to list (after reserved and listed units)",
      "belowSafety_proposed": "Listing this much takes your stock below safety stock ({qty} {unit})",
      "priceRequired_proposed": "Enter a price",
      "priceBelowFloor_proposed": "The lowest allowed price is {price} (cost + minimum margin {pct}%)",
      "dealTooDeep_proposed": "The biggest discount allowed on near-expiry deals is {pct}%",
      "priceAboveCeiling_proposed": "The price is far above the market median; providers won't order at it",
      "minOrderAboveQty_proposed": "The minimum order must be less than the listed quantity",
      "batchExpired_proposed": "This batch has expired and can't be listed"
    }
  },
  "pause": {
    "title": "Pause this listing?",
    "description": "Buyers can't order from it, and orders already placed go ahead as normal. You can resume it any time.",
    "listing": "Listing",
    "left": "Left",
    "leftValue": "{qty} {unit} {batches, plural, one {from 1 batch} other {from # batches}}",
    "nearestExpiry": "Nearest expiry",
    "nearestValue": "{date} · {left}",
    "openOrders": "Open orders",
    "none": "None",
    "openCount_proposed": "{count, plural, one {1 order} other {# orders}}",
    "warnTitle": "The first batch expires {left}",
    "warnBody": "If it stays paused more than a week, the assistant reminds you so you don't lose the {qty} {unit} left of it.",
    "confirm": "Pause listing"
  },
  "end_proposed": {
    "title": "Remove this listing from the market?",
    "description": "The listing moves to Ended and the units go back to your stock. Orders already placed go ahead as normal.",
    "confirm": "Remove listing"
  },
  "toasts": {
    "published": "{qty} {unit} of {product} listed on the market",
    "publishedBody": "You'll find it at the top of Active listings",
    "draftSaved_proposed": "Draft saved",
    "draftSavedBody_proposed": "You'll find it under Paused & drafts",
    "saved_proposed": "Changes saved",
    "paused_proposed": "Paused the {product} listing",
    "pausedBody_proposed": "Resume it any time from Paused & drafts",
    "resumed_proposed": "The {product} listing is back on the market",
    "ended_proposed": "Removed the {product} listing from the market",
    "failed_proposed": "We couldn't save. Try again."
  },
  "states": {
    "loading": "Loading your listings",
    "emptyTitle": "You have no listings on the market yet",
    "emptyBody": "List your surplus stock or batches close to expiry, and the assistant suggests the quantity and price.",
    "errorTitle": "We couldn't load your listings",
    "errorBody_proposed": "Something went wrong with the connection. Try again in a moment.",
    "noPausedTitle_proposed": "No paused listings or drafts",
    "noEndedTitle_proposed": "No ended listings yet",
    "noResultsTitle_proposed": "No listings match your search"
  },
  "units": {
    "box": "{count, plural, one {box} other {boxes}}"
  }
}
```

### 3.X Contracts and notes

- **Assistant → listings (decisions 6.33, 6.35).** Accepting a `list` / `sell-first` / `drop-price` card publishes the linked draft (`publishListing`) and today returns `href:'/listings'`. Proposal: return `href:'/listings/<listingId>'` so "View listing" lands on the detail (the toast on the assistant card already has the id). Both the assistant and this module must call the **same** shared helpers (§5.1); the assistant engine reads `listings` to compute free stock, so any listing write changes the next card refresh.
- **Settings `assistantDraftsListings`** (true): when false, accepting a card should create the listing directly as `active` without passing through a draft. The current `publishListing` already handles "no draft → create active".
- **SO lines → listing.** `salesOrders.lines[]` has `productId` + `batchId`, no `listingId`. Proposal (lead decision §5.5 Q6): add optional `lines[].listingId`, set by whatever creates an SO (in v1 only seed; the buyer side is not in this app). Until then the listing's sales = SO lines whose `batchId ∈ listing.batchIds` and `createdAt ≥ listing.startedAt`.
- **Sales orders → listing.** Accepting an SO moves units from the listing's hold to a reservation: `qtyListed −= qty`, `soldQty += qty` (stored, decision 6.20), `batches.qtyReserved += qty`. Declining a **new** SO changes nothing (nothing was taken). Cancelling an **accepted** SO gives the units back: reservation released and `qtyListed += qty`, `soldQty −= qty` if the listing is still active/paused (else they just return to free stock). See §4.6.
- **Stock.** `writeOffMax` = on hand − reserved − listed (exists). Stock's batch/near-expiry "list on market" actions → `/listings?sheet=new&product=&batch=` (§5.2). A write-off that eats into a listing's hold is blocked by `writeOffMax` today; keep that.
- **P&L.** Listing result uses `pnl.js` (`batchPnl`, `marginPct`); Reports (Wave 5) reads the same.

---

## 4. Sales orders (page `3:12`)

Sections on the page: **Main** `108:57`, **Detail** `110:1753`, **States** `112:4049`. A stray frame `113:6859` sits loose on the page (ignore).

**Routes** (new; `sales-orders/page.jsx` is a placeholder):

| Route | Screen | Overlays (query) |
|---|---|---|
| `/sales-orders` | New tab | — |
| `/sales-orders/in-progress` | In progress tab | `?ship=<soId>` (Ship sheet opens over the list, as Figma: the SO-070 row → Ship sheet) |
| `/sales-orders/completed` | Completed tab | — |
| `/sales-orders/[id]` | SO detail | `?decline=1`, `?ship=1`, `?cancel=1` (`_proposed`) |

Legacy redirects (in `sales-orders/page.jsx`, as Wave 3 did for PO links): `/sales-orders?so=<id>` → `/sales-orders/<id>`; `/sales-orders?tab=in-progress` → `/sales-orders/in-progress`. Or update `LINKS.so` / `LINKS.soInProgress` in `src/components/dashboard/links.js` (§5.2). `rfq/incoming-view.jsx` already links `/sales-orders/${soId}` (fits).

Visibility: module key `sales-orders`; role-sales and role-admin. br-malaz has it off. Sidebar badge = `shellCounts['sales-orders']` = SOs with status `new` (seed 2) in the user's branches: it updates on `router.refresh()` after accept/decline (the Accepted toast frame shows the badge at 1).

### 4.0 Frames, page top and display status

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| New | `109:1773` | `113:6932` | `115:7351` | `115:11007` |
| In progress | `109:2749` | `113:7545` | `115:8827` | `115:11940` |
| Completed | `109:3559` | `113:8214` | `115:9915` | `115:12788` |
| SO detail (SO-1448-074) | `110:1755` | `113:8876` | `115:13640` | `115:18904` |
| Decline dialog | `111:2893` | `113:9337` | `115:14500` | `115:19543` |
| Ship sheet (SO-1448-070) | `111:3103` | `113:9439` | `115:16549` | `115:20239` |
| Accepted toast | `111:3068` | — | `115:15431` | — |
| Shipped toast | `111:3410` | — | `115:17794` | — |
| Loading | `112:4051` | — | `115:21242` | — |
| Empty | `112:4195` | — | `115:21953` | — |
| Error | `112:4343` | — | `115:22670` | — |

**Page Header Desktop:**

| Element | DS | Icon | AR | EN | Link |
|---|---|---|---|---|---|
| Title | — | — | طلبات البيع | Sales orders | — |
| Subtitle | — | — | الطلبات اللي جتك من مزوّدين ثانيين على عروضك: اقبلها، جهّزها من التشغيلات الأقرب انتهاءً، واشحنها. | Orders other providers placed on your listings: accept them, prepare them from the earliest-expiring batches, and ship them. | — |
| Secondary (only action) | Button Outline | `document-download` | صدّر الطلبات | Export orders | Not wired. Proposal: CSV (UTF-8 BOM) of the current tab + filters via a route handler `GET /api/export/sales-orders?tab=&…` (no export pattern exists yet in the repo; the same handler shape can serve Stock / PO exports later) |

**768:** Page Header Mobile with a round **primary** Icon Button `document-download` (Export). ⚠ The only page action becomes a primary at 768; follow Figma.

**Tabs** (Segmented 221×37): «جديدة · قيد التنفيذ · مكتملة» / "New · In progress · Completed", wired to twins.

| Tab | Rows (storage `status`) | Seed |
|---|---|---|
| New | `new` | 2 (SO-074, SO-072) |
| In progress | `accepted`, `preparing`, `shipped` | 5 (SO-063, SO-070, SO-069, SO-068, SO-067) |
| Completed | `delivered`, `declined`, `cancelled` | 41 (39 delivered + 2 declined) |

**Stats row** (Stat Card Neutral, `grid-cols-4`; 768 `grid-cols-2`: [New, In progress], [Sales, Avg]); same on all three tabs:

| # | Icon | Label AR / EN | Value | Caption AR / EN | Badge | Data |
|---|---|---|---|---|---|---|
| 1 | `receipt-2` | طلبات جديدة / New orders | 2 | وحدة باقي لها ساعتين / 1 has 2 hours left | Warning «2» | count `new`; caption = count with `replyBy − now ≤ 2 h` (`kpi.urgent`; `urgentHours_proposed` for other values). `now` = `settings.today` + `settings.now` |
| 2 | `truck-fast` | قيد التنفيذ / In progress | 5 | وحدة جاهزة للشحن / 1 ready to ship | Secondary «5» | count in-progress; caption = ready (`preparing` + `readyAt`, decision 6.10) |
| 3 | `money` | مبيعات آخر 30 يوم / Sales, last 30 days | 9,420 ر.س | عن الشهر اللي قبله / vs the month before | Success «+18%» | same derivation as Listings stat 2 (one shared function, §5.1) |
| 4 | `clock` | متوسط وقت القبول / Average time to accept | 1.8 ساعة | الهدف أقل من 4 ساعات / Target under 4 hours | Secondary «4» | mean (`acceptedAt − createdAt`) over SOs accepted in the last 30 days, 1 decimal; target = proposed `thresholds.soReplyHours` (4; also drives `replyBy`) |

⚠ Badges 1, 2 and 4 repeat a number already on the card (§4.C #3).

**SO display status** — extend `soDisplayStatus` (`lib/domain/dashboard.js`, today: `late`, `ready`, else status) with the reply window; move it to `lib/domain/sales-orders.js` and re-export from dashboard (lead-owned because Dashboard uses it, §5.1):

| Storage | Condition | Display key | Badge | AR / EN |
|---|---|---|---|---|
| new | `replyBy − now ≤ 2 h` and > 0 | replyLeft | Destructive | باقي ساعتين للرد / 2 hours left to reply (`status.replyLeft` with `{hours}`, rounded up) |
| new | `replyBy ≤ now` | replyLate | Outline | `replyLate_proposed` «فات وقت الرد» (see §5.5 Q5: no auto-cancel write in v1) |
| new | otherwise | awaiting | Warning | بانتظار قبولك / Awaiting your reply |
| accepted / preparing / shipped | `dueAt < today` | late | Destructive | `late_proposed` «متأخر» (Dashboard already uses `late`) |
| accepted | — | preparing | Secondary | قيد التجهيز / Preparing (proposal: accepted shows as Preparing; Figma has no separate "accepted" badge) |
| preparing | `readyAt` set | ready | Primary | جاهز للشحن / Ready to ship |
| preparing | — | preparing | Secondary | قيد التجهيز / Preparing |
| shipped | — | shipped | Info | في الطريق / On the way |
| delivered | — | delivered | Success | انسلّم / Delivered |
| declined | — | declined | Outline | مرفوض / Declined |
| cancelled | — | cancelled | Outline | `cancelled_proposed` «ملغى» |

**Filter Bar Desktop:** Search «دوّر برقم الطلب أو المشتري» / "Search order number or buyer" (SO id, buyer name) · Branch Select «كل الفروع» · period slot «آخر 30 يوم» → Select (on Completed only; proposal) · Status Select «كل الحالات» (display statuses of the tab) · Clear · results «طلبين» / «5 طلبات» / «41 طلب» (`filters.results`).

**Table** (all tabs; `nabdi/data-table.jsx`):

| Col (logical) | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Buyer and order | المشتري والطلب / Buyer and order | buyer Label sm + Caption SO id | `providers.name` (`buyerProviderId`), `id` (`<bdi>`) | shown |
| Products | المنتجات / Products | «منتجين · 90 علبة» / «مسحات كحولية وشاش معقم» | lines count + Σ qty (`cells.products`); names (`cells.names` / `namesMore`) | hidden |
| Date | التاريخ / Date | 2 lines per tab (below) | — | hidden |
| Order status | حالة الطلب / Order status | Badge (table above) | derived | shown |
| Total with VAT | الإجمالي مع الضريبة / Total with VAT | AR/Price 2 decimals | `withVat(Σ qty × price)` (respect `pricesIncludeVat` on SO-055, decision 6.2) | shown |
| ⋯ | — | Icon Button Ghost sm | menu (not designed; proposal per status): new → Accept / Decline; ready → Ship / Print waybill; shipped → Mark delivered; any → View order, Message buyer | shown |

Date cell per tab:

| Tab | Line 1 | Line 2 | Data |
|---|---|---|---|
| New | وصل اليوم 9:40 ص / Today 9:40 AM | يبيه قبل 4 رجب 1448 / Due 4 Rajab 1448 | `createdAt` (`receivedToday` / `receivedOn`), `dueAt` long Hijri. ⚠ SO-074 `dueAt` 2026-12-13 = **4 Rajab 1448** ✓ |
| In progress, accepted/preparing | قبلته أمس 11:20 ص / Accepted yesterday 11:20 AM | يوصل 2 رجب 1448 / Arrives 2 Rajab 1448 | `acceptedAt`, `dueAt` |
| In progress, shipped | شحنته قبل يومين / Shipped 2 days ago | يوصل اليوم 1 رجب 1448 / Arrives today | `shippedAt` (`shippedAgo` + `ago.days`), `shipping.expectedAt` (new, §4.7) else `dueAt` |
| Completed, delivered | انسلّم 29/06/1448 / Delivered 29/06/1448 | الدفع آجل 30 يوم \| انصرفت الفاتورة / 30-day terms \| Invoice paid | `deliveredAt` short Hijri; `paymentTerms`; invoice state from `invoices` where `orderRef.id = so.id` (Wave 5): paid → `invoicePaid`; sent → `invoiceSent_proposed`; none → `invoicePending_proposed` |
| Completed, declined | رفضته 18/06/1448 / Declined 18/06/1448 | الكمية ما كانت تكفي / Not enough stock | `declinedAt`, `declineReason` label (`declineDialog.reasons.*`) |

Row click → `/sales-orders/[id]` (Figma: SO-074 → detail `110:1755`). In progress: the **ready** row (SO-070) → Ship sheet `111:3103` (wired) → `?ship=SO-1448-070`; other in-progress rows → detail.

Pagination: page size **4** (Figma: New shows 2 rows; In progress «عرض 1 إلى 4 من 5 طلبات» + pager 2 pages; Completed «عرض 1 إلى 4 من 41 طلب», 11 pages). (`pager`.)

### 4.1 New tab

**(a) Frames:** AR 1440 `109:1773` · AR 768 `113:6932` · EN 1440 `115:7351` · EN 768 `115:11007`.

Layout: Page Header · Tabs · Stats · Filter Bar · table card · (no pager at 2 rows). Sort: `replyBy` asc (most urgent first). Seed rows: SO-1448-072 (Al Nukhba, 2 h left → Destructive) then SO-1448-074 (Al Shifa, Awaiting). ⚠ Figma names buyers before the renames (decision 6.31 / §3.17); data wins.

### 4.2 In progress tab

**(a) Frames:** AR 1440 `109:2749` · AR 768 `113:7545` · EN 1440 `115:8827` · EN 768 `115:11940`.

Sort: ready first, then preparing/accepted by `dueAt`, then shipped by `shippedAt`. Seed: SO-070 ready (Al Yasmeen Al Oula, gauze roll 24, B-2608-0129), SO-069 preparing, SO-063 accepted (RFQ-041), SO-068 / SO-067 shipped (SHP-88190 / SHP-88195).

### 4.3 Completed tab

**(a) Frames:** AR 1440 `109:3559` · AR 768 `113:8214` · EN 1440 `115:9915` · EN 768 `115:12788`.

Sort: `deliveredAt ?? declinedAt ?? cancelledAt` desc. Period filter applies here; default **all** (Figma's «41 طلب» = every completed order; proposal).

### 4.4 SO detail (SO-1448-074, status new)

**(a) Frames:** AR 1440 `110:1755` · AR 768 `113:8876` · EN 1440 `115:13640` · EN 768 `115:18904`.

**(b) Layout, 1440** (`gap-6`):
1. Crumb «الرئيسية › طلبات البيع › SO-1448-074».
2. Page Header: title, subtitle, Secondary «ارفض الطلب» + Primary «اقبل الطلب».
3. **Alert Warning** (reply window), new only.
4. **Card / Items** full width.
5. **Columns** `grid-cols-3 gap-6`, **equal height** (357): Buyer · Delivery & payment · Totals (logical), each `h-full flex flex-col`; Buyer pins its button with `mt-auto`; Totals pins the profit line.

**768:** Page Header Mobile with round primary `tick-circle` (Accept → In progress 768, wired); Alert; Items card (columns: Product with «60 علبة · AS-100» under the name, Reserved batch, Amount); Buyer, Delivery, Totals stacked; end `supply/action-row.jsx`: Outline «ارفض الطلب» (→ Decline 768 `113:9337`, wired) + Default «اقبل الطلب» (→ In progress 768, wired).

**(c) Elements**

Page Header:

| Element | DS | Icon | AR | EN | Data / link |
|---|---|---|---|---|---|
| Title | — | — | طلب بيع SO-1448-074 | Sales order SO-1448-074 | `detail.title`, id in `<bdi>` |
| Subtitle | — | — | مجمع الشفاء الطبي · وصل اليوم 9:40 ص · يبيه قبل 4 رجب 1448 | Al Shifa Medical Complex · received today 9:40 AM · due 4 Rajab 1448 | buyer, `createdAt`, `dueAt` |
| Secondary | Button Outline | `close-circle` | ارفض الطلب | Decline order | → Decline dialog (wired) `?decline=1` |
| Primary | Button Default | `tick-circle` | اقبل الطلب | Accept order | → Accepted toast (wired) |

Status-driven actions (proposal; Figma designs only `new`):

| Status | Secondary | Primary |
|---|---|---|
| new | Decline | Accept |
| accepted / preparing (not ready) | Cancel order `_proposed` (Outline, `close-circle`) | «جاهز للشحن» `markReady_proposed` (`box-tick`) |
| preparing + ready | Print waybill `_proposed` (`printer`; `window.print()` on a waybill print stylesheet) | «اشحن الطلب» (`truck-fast`) → `?ship=1` |
| shipped | Print waybill | «انسلّم للمشتري» `markDelivered_proposed` |
| delivered / declined / cancelled | — | — |

Alert Warning (icon `danger`), new only: «رد قبل الساعة 1:40 م اليوم» / "Reply before 1:40 PM today" (`detail.replyTitle`, `{time}` = `replyBy` local time); body «لو ما رديت خلال 4 ساعات من وصول الطلب، ينلغى تلقائي ويقدر المشتري يطلب من غيرك.» (`{hours}` = `thresholds.soReplyHours` proposal, 4). If `replyBy` is not today → proposal: use the date form (reuse `cells.receivedOn` pattern) — rare.

Card / Items:
- Title «المنتجات والتشغيلات» / "Products and batches"; caption: new → `captionPlan_proposed` (nothing is reserved yet; see §4.6); accepted+ → «انحجزت تلقائي من التشغيلات الأقرب انتهاءً» (`captionReserved`). ⚠ Figma shows the reserved caption on a **new** order (§4.C #1).

| Col | Header AR / EN | Cell | Data | 768 |
|---|---|---|---|---|
| Product | المنتج / Product | name + Caption code | `products.name`, `code` | shown (+ qty · code line) |
| Quantity | الكمية / Quantity | «60 علبة» / «من 380 معروضة» or «آخر 30 من التشغيلة الأولى» | line `qty`; 2nd line: listing `qtyListed + qty` when the line maps to a listing (`ofListed`), or `lastOfBatch` when the pick empties the first FEFO batch | merged |
| Reserved batch | التشغيلة المحجوزة / Reserved batch | «B-2611-0457» / «تنتهي 03/1449» | new: the FEFO **plan** (`allocate` dry run); accepted+: `lines[].picks` (§4.6). Multi-pick → one sub-line per batch | shown |
| Sell order | ترتيب البيع / Sell order | Badge «متوفر» Success / «تنباع أول» Warning | «تنباع أول» when the pick is the product's first FEFO batch **and** it is near expiry; «متوفر» otherwise; shortfall → `short_proposed` Destructive (Accept disabled with tooltip) | hidden |
| Amount before VAT | المبلغ قبل الضريبة / Amount before VAT | AR/Price | qty × `priceHalalas` | shown |
| ⋯ | — | Icon Button Ghost sm | proposal: «شوف التشغيلة» → `/stock/batches?q=`, «شوف العرض» → `/listings/[id]` | hidden |

Seed SO-074: swabs 60 × 17.50 = 1,050.00; gauze 30 × 18.40 = 552.00. ⚠ The seed line batch for swabs is B-2611-0457, but FEFO picks **B-2611-0290** first (expires 2027-04-29 vs 2027-08-17). At accept, FEFO wins and the line's pick is overwritten (§4.6); the plan shown on a new order is the FEFO plan.

Card / Buyer:

| Element | AR | EN | Data |
|---|---|---|---|
| Title | المشتري | Buyer | — |
| Tile (`list-row`, icon `hospital`) | مجمع الشفاء الطبي / «★ 4.5 · 57 طلب منفّذ» | Al Shifa Medical Complex / "★ 4.5 · 57 orders fulfilled" | `providers.name`, `rating`, `ordersFulfilled`; rating null → `newBuyer_proposed`. Link → `/providers/[id]` (proposal) |
| Line | المدينة · الرياض · حي الملز | City · Riyadh · Al Malaz | `providers.city`, `providers.area` (`cityValue`) |
| Line | طلب منك قبل · 5 مرات | Ordered from you before · 5 times | count of this buyer's earlier SOs (excl. this one) |
| Line | آخر طلب · انسلّم 29/06/1448 | Last order · Delivered 29/06/1448 | latest earlier SO: display status + date |
| Button (pinned bottom) | Outline full width `message` «راسل المشتري» | Message buyer | Not wired. Proposal: WhatsApp deep link `https://wa.me/966…` from `providers.contact.whatsapp` (same as Wave 3 "Message provider"); no messages module exists |

Card / Delivery and payment (key-value lines):

| Label AR / EN | Value AR / EN | Data |
|---|---|---|
| يوصل لـ / Deliver to | فرع الملز · الرياض / Al Malaz branch · Riyadh | `so.deliverTo` (+ buyer city). ⚠ This is the **buyer's** branch (seed `deliverTo` «فرع الملز»), not ours; null → buyer city + area |
| قبل / By | 4 رجب 1448 | `dueAt` long Hijri |
| من فرعك / From your branch | فرع النخيل / Al Nakheel branch | `org.branches[so.branchId].name` |
| الشحن / Shipping | مندوبك / Your driver | `shipping.method` (`own-driver` → `ownDriver`; `courier_proposed`, `pickup_proposed`); shipped → + tracking line `tracking_proposed` |
| الدفع / Payment | آجل 30 يوم / 30-day terms | `paymentTerms` |

Card / Totals («المبلغ والربح» / "Amount and profit"; `supply/summary-box.jsx` muted for the first three, then separator, then cost/profit):

| Line AR / EN | Value | Data |
|---|---|---|
| المجموع / Subtotal | 1,602.00 ر.س | Σ lines |
| ضريبة القيمة المضافة 15% / VAT 15% | 240.30 ر.س | `vat()` |
| الإجمالي مع الضريبة / Total with VAT | **1,842.30 ر.س** | `withVat()` |
| تكلفة التشغيلات / Cost of batches | 1,290.00 ر.س | Σ pick qty × batch `costHalalas` (plan for new; actual picks after accept) = 60 × 12.00 + 30 × 19.00 |
| ربحك المتوقع / Expected profit | **+312.00 ر.س** (Success; Destructive when < 0) | subtotal − cost; delivered → `profitDone_proposed` |

Proposed extra card (not in Figma; for non-new statuses): **Order history** timeline `detail.timeline_proposed.*` with `list-row` events (received, accepted, preparing, ready, shipped + tracking, delivered, declined + reason, cancelled), as PO detail (Wave 3 §4.4). Place it after the Columns row.

**(d) Interactions:** crumb → `/sales-orders`; Decline → dialog (wired); Accept → write + toast (wired); Message buyer (not wired, proposal); rows ⋯ (proposal).

### 4.5 Decline dialog

**(a) Frames:** AR 1440 `111:2893` · AR 768 `113:9337` · EN 1440 `115:14500` · EN 768 `115:19543`. Background = SO detail.

| Element | DS | AR | EN | Data |
|---|---|---|---|---|
| Title | — | ترفض هذا الطلب؟ | Decline this order? | — |
| Description | — | المشتري يوصله إشعار بالسبب، والكمية المحجوزة ترجع للعرض. | The buyer gets a notification with the reason, and the reserved quantity goes back to the listing. | ⚠ a new order reserves nothing → use `descriptionNew_proposed` «… والكمية تبقى معروضة لغيره.» |
| Line | key-value | المشتري · مجمع الشفاء الطبي | Buyer · … | |
| Line | | رقم الطلب · SO-1448-074 | Order number · … | `<bdi>` |
| Line | | المبلغ مع الضريبة · 1,842.30 ر.س | Amount with VAT · … | |
| Reason * | Field + Select | سبب الرفض · الكمية المطلوبة ما تكفي | Reason · Not enough stock for this quantity | help «يشوفه المشتري» / "The buyer sees this". Options `declineDialog.reasons.*` (only `notEnough` is in Figma; the rest `_proposed`); `other` reveals a Textarea `otherLabel_proposed` |
| Footer | Outline «إلغاء» · **Destructive** «ارفض الطلب» | Cancel · Decline order | Decline → New tab (wired) |

Write: `POST /api/actions/sales-orders/decline` `{id, reasonKey, reasonText?}` → `advanceSoLocked(id,'decline',{patch:{declinedAt, declineReason:{key, text}}})`. No stock change for `new`. Mocked message to the buyer through their contact channels (§4.7 helper, channels = buyer's WhatsApp + email). Client → `/sales-orders` + `toasts.declined_proposed`. Sidebar count drops by 1 on refresh.

### 4.6 Accept flow (writes) and the reservation rule

**Rule (proposal, lead decision §5.5 Q1): reserve on accept, FEFO then FIFO.** This matches the seed (decision 6.33: new SOs reserve nothing; accepted/preparing SOs have `qtyReserved` + a `reserve` movement at `acceptedAt`, e.g. mv-0178 SO-070 24 on B-2608-0129) and Wave 0's rule (the PDF "reserve on accept").

Step by step (`POST /api/actions/sales-orders/accept` `{id}` → `actionSession('sales-orders')` → `withStoreLock` → `acceptSoLocked`):
1. Load SO; `nextSo(so,'accept')` (409 if not new). Reply window passed → still allowed in v1 (no auto-cancel; Q5).
2. For each line: candidate batches = same product, `so.branchId`, live (not expired, not written off). Available per batch = on hand − reserved − held by listings **other than** the line's listing (the line's own listing hold is what the buyer bought from; a direct order has no listing and can't take held units).
3. `allocate(batches, qty, {today, branchId})` (`fefo.js`: earliest expiry first, then oldest `receivedAt`). Shortfall > 0 → `ActionError('notEnough', 409)` → toast `notEnough_proposed`, nothing written (all-or-nothing).
4. Write `lines[i].picks = [{batchId, qty}]` and set `lines[i].batchId` = first pick (keeps old readers working).
5. `reserveForSoLocked` (§5.1): per pick `batches.qtyReserved += qty` + a `reserve` movement `{type:'reserve', qty:+qty, ref:{type:'salesOrder', id}, partyId: buyer, byUserId}`.
6. Listing (if the line maps to one): `qtyListed −= qty` (never below 0), `soldQty += qty`, `lastEventAt`; `qtyListed` reaching 0 → `status:'ended'`, `endReason:'sold-out'`, `endedAt`.
7. SO: `status:'accepted'`, `acceptedAt`, `history[]` entry (proposal; SOs have no history today).
8. `reconcileListingsLocked(productId, branchId)` for the touched products (auto-pause below safety stock).
9. Notify the buyer (mocked channels, §4.7) with `toasts.accepted`-like text.
10. Client: `notify.success(t('toasts.accepted',{buyer}), {description: t('toasts.acceptedBody',{date: dueAt}), action:{label: t('actions.viewOrder'), onClick: → /sales-orders/[id]}})`; Figma's toast sits over the In progress tab (so the page navigates to `/sales-orders/in-progress`), with counts updated: new 1, in progress 6, sidebar badge 1.

**Prepare / ready (proposal, not designed):** «جاهز للشحن» on an accepted or preparing SO → `advanceSoLocked(id,'prepare')` when accepted, then patch `readyAt` (decision 6.10). No stock change.

**Cancel (proposal):** accepted/preparing → `advanceSoLocked(id,'cancel')` + `releaseSoReservationLocked` (qtyReserved −= qty; a `reserve` movement with negative qty, same ref; listing hold restored if the listing is still active/paused, else units return to free stock).

**Deliver (proposal):** shipped → `advanceSoLocked(id,'deliver',{patch:{deliveredAt}})`. In v1 the seller marks it (buyer confirmation is outside this app). No stock change (stock left at ship). **Invoice is Wave 5**: leave `invoiceId: null`; the Wave 5 Invoices module creates the sales invoice from delivered SOs (`invoices.orderRef`) and sets `so.invoiceId`. The completed-row caption reads the invoice state (§4.0).

### 4.7 Ship sheet (SO-1448-070)

**(a) Frames:** AR 1440 `111:3103` · AR 768 `113:9439` · EN 1440 `115:16549` · EN 768 `115:20239`. Background = In progress tab.

**(b) Layout:** Sheet End 400, header (title + description + close), summary box, form, Alert Info, footer.

**(c) Elements**

| Element | DS | AR | EN | Data / rule |
|---|---|---|---|---|
| Title | — | اشحن الطلب SO-1448-070 | Ship order SO-1448-070 | `shipSheet.title` |
| Description | — | صيدلية الدواء الأول · يوصل 2 رجب 1448 | (renamed buyer) · arrives 2 Rajab 1448 | buyer (⚠ Figma pre-rename name; seed Al Yasmeen Al Oula, decision 6.31), `dueAt` |
| Summary box | `summary-box` | المنتج · رباط شاش ملفوف 10 سم (12 حبة) — 24 علبة / التشغيلة · B-2608-0129 / تنتهي · 20 شعبان 1448 | Product · Batch · Expires | lines + picks; several lines → `productsMore_proposed` and one batch row per pick |
| Shipment number * | Field + Input | رقم الشحنة · SHP-88214 | Shipment number | free text, LTR input; default = next `SHP-` + 5 digits after the max `shipping.trackingNo` across SOs (seed max SHP-88195 → SHP-88196). Not a `DOC_PREFIXES` entry (§5.5 Q3) |
| Shipping method * | Field + Select | طريقة الشحن · مندوبك · فهد العنزي | Shipping method · Your driver · Fahad Al Anazi | `shipping.method` + `driver`. No drivers collection (seed `shipping.driver` is an EN-only string); proposal §5.5 Q9 |
| Ship date * | Field + Date Field (Hijri) | تاريخ الشحن · 1 رجب 1448 | Ship date | default today; `shipping.shippedOn` |
| Arrives * | Field + Date Field (Hijri) | يوصل · 2 رجب 1448 | Arrives | default `dueAt`; ≥ ship date (`arrivesBeforeShip_proposed`); stored `shipping.expectedAt` (new field) |
| Row | ship date + arrives `grid-cols-2 gap-4` | | | |
| Cartons | Field + Input number | عدد الكراتين · 2 | Cartons | `shipping.cartons` |
| Note | Field + Textarea | ملاحظة للمشتري (اختياري) | Note for the buyer (optional) | `shipping.note` |
| Alert Info | — | المشتري يوصله رقم الشحنة / برسالة SMS وواتساب وبالإيميل، ويأكد الاستلام من عنده. | The buyer gets the shipment number / By SMS, WhatsApp and email, and they confirm receipt on their side. | **Never app-only.** Proposal: below the alert, `supply/channel-rows.jsx` (WhatsApp / SMS / Email / Print) with the buyer's contact details prefilled, all three message channels on by default (`channelsLegend_proposed`). Print = waybill print |
| Footer | Outline «إلغاء» · Default «أكّد الشحن» | Cancel · Confirm shipment | → Shipped toast (wired) |

**(d) Flow — ship (writes)** `POST /api/actions/sales-orders/ship` `{id, trackingNo, method, driver, shippedOn, expectedAt, cartons, note, channels}` → `shipSoLocked`:
1. Status must be `preparing` (or `accepted`: run `prepare` first in the same lock).
2. Per pick: `qtyOnHand −= qty`, `qtyReserved −= qty`; a `sale` movement `{type:'sale', qty:-qty, ref:{type:'salesOrder', id}, partyId, byUserId}` (seed pattern mv-0010); a batch reaching 0 on hand → `status:'sold-out'` (decision 6.18).
3. SO: `status:'shipped'`, `shippedAt`, `shipping{…}`, `sentVia{whatsapp:{at}, sms:{at}, email:{at}}` (same shape as `invoices.sentVia`).
4. Outbound messages through the shared mocked sender (§5.1 `sendToPartyLocked`): logs + writes `sentVia`, no network.
5. Client → `/sales-orders/in-progress` + toast «انشحن طلب صيدلية الدواء الأول» / «وصلهم رقم الشحنة، ويوصلهم 2 رجب 1448» + action «شوف الطلب» (Figma → In progress; code → detail).

### 4.8 Toasts

| Toast | Frame | Title AR / EN | Description | Action |
|---|---|---|---|---|
| Accepted | `111:3068` / EN `115:15431` | قبلت طلب مجمع الشفاء الطبي / You accepted the order from Al Shifa Medical Complex | التشغيلات انحجزت، جهّزه قبل 4 رجب 1448 / The batches are reserved; prepare it before 4 Rajab 1448 | «شوف الطلب» / "View order" → detail (wired) |
| Shipped | `111:3410` / EN `115:17794` | انشحن طلب صيدلية الدواء الأول | وصلهم رقم الشحنة، ويوصلهم 2 رجب 1448 | «شوف الطلب» → In progress (wired); code → detail |

The Accepted toast frame also shows the list after the write: New tab with 1 row («باقي لها ساعتين للرد»), stats New 1 / In progress 6, sidebar badge 1, «عرض 1 إلى 4 من 6 طلبات» — all derived after `router.refresh()`.

### 4.9 States (1440 designed; 768 = same blocks stacked)

| State | Frame | Blocks | Copy |
|---|---|---|---|
| Loading | `112:4051` / EN `115:21242` | page top + tabs; 4 skeleton stats; filter skeleton; table skeleton | aria `states.loading` |
| Empty | `112:4195` / EN `115:21953` | page top + tabs + stats (zeros); `ui/empty.jsx` icon `shopping-cart` | «ما وصلك طلب جديد» / «أول ما يطلب مزوّد من عروضك، يوصلك الطلب هنا وتقدر تقبله أو ترفضه.» + Button Default «شوف عروضي» / "View my listings" (not wired → `/listings`) |
| Error | `112:4343` / EN `115:22670` | Alert Destructive «ما قدرنا نحمّل الطلبات» + Outline retry; skeletons | `states.errorTitle`, `actions.tryAgain` |

The designed Empty is the **New** tab's. Other tabs / filters → `states.noProgress*`, `noCompleted*`, `noResults*` (`_proposed`).

### 4.D DS gaps (Sales orders)

1. **768 Export as primary** round Icon Button (the only action is secondary at 1440).
2. **No designed actions** beyond new: prepare/ready, cancel, deliver, print waybill, order history (proposals §4.4).
3. **Stat badges repeating the value** (New 2, In progress 5, Avg 4).
4. **Ship sheet has no channel picker**: the alert promises SMS + WhatsApp + email; channel-rows proposed (never app-only rule).
5. **Shipping method Select** mixes method and driver in one option («مندوبك · فهد العنزي»); no driver source.
6. **Decline reason** list has one designed option.
7. **Toast layer naming** "Toast / Received" (Figma only).
8. **Stray frame** `113:6859` on the page.
9. **Filter Bar date slot** period preset (Select).

### 4.C Copy-rule and consistency problems (Sales orders), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Detail items caption, Decline description | «انحجزت تلقائي» / «الكمية المحجوزة ترجع للعرض» on a **new** order; decision 6.33: new SOs reserve nothing | reserve on accept; `_proposed` captions for new |
| 2 | Buyer names | pre-rename names («صيدلية الدواء الأول», «مستوصف الرعاية»…) | data wins (decision 6.31) |
| 3 | Stats | badges repeat values | design chat |
| 4 | Completed | «انصرفت الفاتورة» (AR = issued) vs EN "Invoice paid" | map by invoice status; confirm wording |
| 5 | Detail swabs batch | B-2611-0457 shown; FEFO picks B-2611-0290 first | FEFO wins at accept |
| 6 | Accept time stat | target «4 ساعات» has no setting | `thresholds.soReplyHours` (Q5) |
| 7 | Error retry | «حاول مرة ثانية» | «جرّب مرة ثانية» |
| 8 | Empty CTA | «شوف عروضي» not wired | → `/listings` |

### 4.M Messages (`salesOrders.*`)

Full content of `messages/ar/salesOrders.json` and `messages/en/salesOrders.json` (no wrapper key). Placeholders: `{count}`, `{hours}`, `{value}`, `{total}`, `{from}`, `{to}`, `{qty}`, `{unit}`, `{first}`, `{second}`, `{time}`, `{date}`, `{ago}`, `{n}`, `{id}`, `{buyer}`, `{when}`, `{rating}`, `{city}`, `{area}`, `{code}`, `{tracking}`, `{reason}`, `{driver}`. Both blocks parse as ICU and have the same 198 keys and the same arguments per key.

```json
{
  "title": "طلبات البيع",
  "subtitle": "الطلبات اللي جتك من مزوّدين ثانيين على عروضك: اقبلها، جهّزها من التشغيلات الأقرب انتهاءً، واشحنها.",
  "crumbs": {
    "home": "الرئيسية",
    "salesOrders": "طلبات البيع"
  },
  "actions": {
    "exportOrders": "صدّر الطلبات",
    "accept": "اقبل الطلب",
    "decline": "ارفض الطلب",
    "markPreparing_proposed": "ابدأ التجهيز",
    "markReady_proposed": "جاهز للشحن",
    "ship": "اشحن الطلب",
    "confirmShip": "أكّد الشحن",
    "markDelivered_proposed": "انسلّم للمشتري",
    "cancelOrder_proposed": "ألغِ الطلب",
    "printWaybill_proposed": "اطبع بوليصة الشحن",
    "messageBuyer": "راسل المشتري",
    "viewOrder": "شوف الطلب",
    "viewListings": "شوف عروضي",
    "cancel": "إلغاء",
    "close": "إغلاق",
    "clearFilters": "مسح الفلاتر",
    "tryAgain": "جرّب مرة ثانية",
    "filters": "الفلاتر",
    "more": "خيارات أكثر"
  },
  "tabs": {
    "label": "أقسام طلبات البيع",
    "new": "جديدة",
    "inProgress": "قيد التنفيذ",
    "completed": "مكتملة"
  },
  "kpi": {
    "new": "طلبات جديدة",
    "urgent": "{count, plural, =0 {ما فيه طلب مستعجل} one {وحدة باقي لها ساعتين} two {ثنتين باقي لها ساعتين} few {# باقي لها ساعتين} other {# باقي لها ساعتين}}",
    "urgentHours_proposed": "{count, plural, one {وحدة} two {ثنتين} few {#} other {#}} باقي لها {hours, plural, one {ساعة} two {ساعتين} few {# ساعات} other {# ساعة}}",
    "inProgress": "قيد التنفيذ",
    "ready": "{count, plural, =0 {ما فيه شي جاهز للشحن} one {وحدة جاهزة للشحن} two {ثنتين جاهزة للشحن} few {# جاهزة للشحن} other {# جاهزة للشحن}}",
    "sales30": "مبيعات آخر 30 يوم",
    "vsPrev": "عن الشهر اللي قبله",
    "acceptTime": "متوسط وقت القبول",
    "hours": "{value} ساعة",
    "target": "الهدف أقل من {hours} ساعات"
  },
  "filters": {
    "search": "دوّر برقم الطلب أو المشتري",
    "allBranches": "كل الفروع",
    "period": {
      "label": "الفترة",
      "last30": "آخر 30 يوم",
      "last90_proposed": "آخر 90 يوم",
      "all_proposed": "كل الفترات"
    },
    "allStatuses": "كل الحالات",
    "results": "{count, plural, =0 {ولا طلب} one {طلب واحد} two {طلبين} few {# طلبات} other {# طلب}}"
  },
  "cols": {
    "buyer": "المشتري والطلب",
    "products": "المنتجات",
    "date": "التاريخ",
    "status": "حالة الطلب",
    "total": "الإجمالي مع الضريبة",
    "actions": "خيارات"
  },
  "cells": {
    "products": "{count, plural, one {منتج واحد} two {منتجين} few {# منتجات} other {# منتج}} · {qty} {unit}",
    "names": "{first} و{second}",
    "namesMore": "{first} و{count, plural, one {منتج ثاني} two {منتجين ثانيين} few {# منتجات ثانية} other {# منتج ثاني}}",
    "receivedToday": "وصل اليوم {time}",
    "receivedOn": "وصل {date} {time}",
    "dueBy": "يبيه قبل {date}",
    "acceptedYesterday": "قبلته أمس {time}",
    "acceptedOn": "قبلته {date} {time}",
    "arrives": "يوصل {date}",
    "shippedAgo": "شحنته {ago}",
    "arrivesToday": "يوصل اليوم {date}",
    "deliveredOn": "انسلّم {date}",
    "declinedOn": "رفضته {date}",
    "paidTerms": "الدفع آجل 30 يوم",
    "invoicePaid": "انصرفت الفاتورة",
    "invoiceSent_proposed": "الفاتورة انرسلت",
    "invoicePending_proposed": "الفاتورة ما طلعت للحين",
    "ago": {
      "hours_proposed": "{n, plural, one {قبل ساعة} two {قبل ساعتين} few {قبل # ساعات} other {قبل # ساعة}}",
      "days": "{n, plural, one {أمس} two {قبل يومين} few {قبل # أيام} other {قبل # يوم}}"
    }
  },
  "status": {
    "awaiting": "بانتظار قبولك",
    "replyLeft": "{hours, plural, one {باقي ساعة للرد} two {باقي ساعتين للرد} few {باقي # ساعات للرد} other {باقي # ساعة للرد}}",
    "replyLate_proposed": "فات وقت الرد",
    "accepted_proposed": "مقبول",
    "preparing": "قيد التجهيز",
    "ready": "جاهز للشحن",
    "shipped": "في الطريق",
    "late_proposed": "متأخر",
    "delivered": "انسلّم",
    "declined": "مرفوض",
    "cancelled_proposed": "ملغى",
    "autoCancelled_proposed": "انلغى تلقائي"
  },
  "pager": "عرض {from} إلى {to} من {total, plural, one {طلب واحد} two {طلبين} few {# طلبات} other {# طلب}}",
  "detail": {
    "title": "طلب بيع {id}",
    "subtitle": "{buyer} · وصل {when} · يبيه قبل {date}",
    "today": "اليوم {time}",
    "replyTitle": "رد قبل الساعة {time} اليوم",
    "replyBody": "لو ما رديت خلال {hours} ساعات من وصول الطلب، ينلغى تلقائي ويقدر المشتري يطلب من غيرك.",
    "items": {
      "title": "المنتجات والتشغيلات",
      "captionReserved": "انحجزت تلقائي من التشغيلات الأقرب انتهاءً",
      "captionPlan_proposed": "تنحجز من التشغيلات الأقرب انتهاءً أول ما تقبل الطلب",
      "cols": {
        "product": "المنتج",
        "qty": "الكمية",
        "batch": "التشغيلة المحجوزة",
        "order": "ترتيب البيع",
        "amount": "المبلغ قبل الضريبة"
      },
      "qty": "{qty} {unit}",
      "ofListed": "من {qty} معروضة",
      "lastOfBatch": "آخر {qty} من التشغيلة الأولى",
      "qtyCode": "{qty} {unit} · {code}",
      "expires": "تنتهي {date}",
      "available": "متوفر",
      "sellsFirst": "تنباع أول",
      "short_proposed": "الكمية ما تكفي"
    },
    "buyer": {
      "title": "المشتري",
      "meta": "★ {rating} · {count} طلب منفّذ",
      "newBuyer_proposed": "مشتري جديد",
      "city": "المدينة",
      "cityValue": "{city} · حي {area}",
      "orderedBefore": "طلب منك قبل",
      "times": "{count, plural, =0 {أول مرة} one {مرة وحدة} two {مرتين} few {# مرات} other {# مرة}}",
      "lastOrder": "آخر طلب",
      "lastDelivered": "انسلّم {date}"
    },
    "delivery": {
      "title": "التوصيل والدفع",
      "to": "يوصل لـ",
      "by": "قبل",
      "from": "من فرعك",
      "shipping": "الشحن",
      "ownDriver": "مندوبك",
      "courier_proposed": "شركة شحن",
      "pickup_proposed": "يستلمه المشتري",
      "tracking_proposed": "رقم الشحنة",
      "payment": "الدفع",
      "terms": "آجل 30 يوم"
    },
    "totals": {
      "title": "المبلغ والربح",
      "subtotal": "المجموع",
      "vat": "ضريبة القيمة المضافة 15%",
      "total": "الإجمالي مع الضريبة",
      "cost": "تكلفة التشغيلات",
      "profit": "ربحك المتوقع",
      "profitDone_proposed": "ربحك"
    },
    "timeline_proposed": {
      "title": "مسار الطلب",
      "received": "وصل الطلب",
      "accepted": "قبلته",
      "preparing": "بدأ التجهيز",
      "ready": "جاهز للشحن",
      "shipped": "انشحن برقم {tracking}",
      "delivered": "انسلّم للمشتري",
      "declined": "رفضته: {reason}",
      "cancelled": "انلغى"
    }
  },
  "declineDialog": {
    "title": "ترفض هذا الطلب؟",
    "description": "المشتري يوصله إشعار بالسبب، والكمية المحجوزة ترجع للعرض.",
    "descriptionNew_proposed": "المشتري يوصله إشعار بالسبب، والكمية تبقى معروضة لغيره.",
    "buyer": "المشتري",
    "order": "رقم الطلب",
    "total": "المبلغ مع الضريبة",
    "reason": "سبب الرفض",
    "reasonHelp": "يشوفه المشتري",
    "reasons": {
      "notEnough": "الكمية المطلوبة ما تكفي",
      "cantDeliverByDate_proposed": "ما نقدر نوصله قبل الموعد",
      "outOfArea_proposed": "خارج منطقة التوصيل",
      "priceChanged_proposed": "السعر تغيّر",
      "other_proposed": "سبب ثاني"
    },
    "otherLabel_proposed": "اكتب السبب",
    "confirm": "ارفض الطلب"
  },
  "shipSheet": {
    "title": "اشحن الطلب {id}",
    "description": "{buyer} · يوصل {date}",
    "product": "المنتج",
    "productsMore_proposed": "{first} +{count}",
    "batch": "التشغيلة",
    "expires": "تنتهي",
    "shipmentNo": "رقم الشحنة",
    "method": "طريقة الشحن",
    "methodOwnDriver": "مندوبك · {driver}",
    "methodCourier_proposed": "شركة شحن",
    "methodPickup_proposed": "يستلمه المشتري",
    "shipDate": "تاريخ الشحن",
    "arrives": "يوصل",
    "cartons": "عدد الكراتين",
    "note": "ملاحظة للمشتري (اختياري)",
    "sendTitle": "المشتري يوصله رقم الشحنة",
    "sendBody": "برسالة SMS وواتساب وبالإيميل، ويأكد الاستلام من عنده.",
    "channelsLegend_proposed": "وين نرسل رقم الشحنة",
    "errors": {
      "shipmentRequired_proposed": "اكتب رقم الشحنة",
      "methodRequired_proposed": "اختر طريقة الشحن",
      "arrivesBeforeShip_proposed": "تاريخ الوصول لازم يكون بعد تاريخ الشحن",
      "channelRequired_proposed": "اختر طريقة وحدة على الأقل"
    }
  },
  "toasts": {
    "accepted": "قبلت طلب {buyer}",
    "acceptedBody": "التشغيلات انحجزت، جهّزه قبل {date}",
    "shipped": "انشحن طلب {buyer}",
    "shippedBody": "وصلهم رقم الشحنة، ويوصلهم {date}",
    "declined_proposed": "رفضت طلب {buyer}",
    "declinedBody_proposed": "وصله إشعار بالسبب",
    "preparing_proposed": "بدأ تجهيز طلب {buyer}",
    "ready_proposed": "طلب {buyer} جاهز للشحن",
    "delivered_proposed": "انسلّم طلب {buyer}",
    "deliveredBody_proposed": "الفاتورة تطلع من صفحة الفواتير",
    "notEnough_proposed": "الكمية ما تكفي في التشغيلات، ما قدرنا نحجز الطلب",
    "failed_proposed": "ما قدرنا نحفظ، جرّب مرة ثانية."
  },
  "states": {
    "loading": "جاري تحميل الطلبات",
    "emptyTitle": "ما وصلك طلب جديد",
    "emptyBody": "أول ما يطلب مزوّد من عروضك، يوصلك الطلب هنا وتقدر تقبله أو ترفضه.",
    "errorTitle": "ما قدرنا نحمّل الطلبات",
    "errorBody_proposed": "صار خلل في الاتصال. جرّب مرة ثانية بعد شوي.",
    "noProgressTitle_proposed": "ما فيه طلبات قيد التنفيذ",
    "noCompletedTitle_proposed": "ما فيه طلبات مكتملة للحين",
    "noResultsTitle_proposed": "ما لقينا طلبات تطابق بحثك"
  },
  "units": {
    "box": "{count, plural, one {علبة} two {علبتين} few {علب} other {علبة}}"
  }
}
```

```json
{
  "title": "Sales orders",
  "subtitle": "Orders other providers placed on your listings: accept them, prepare them from the earliest-expiring batches, and ship them.",
  "crumbs": {
    "home": "Home",
    "salesOrders": "Sales orders"
  },
  "actions": {
    "exportOrders": "Export orders",
    "accept": "Accept order",
    "decline": "Decline order",
    "markPreparing_proposed": "Start preparing",
    "markReady_proposed": "Ready to ship",
    "ship": "Ship order",
    "confirmShip": "Confirm shipment",
    "markDelivered_proposed": "Delivered to buyer",
    "cancelOrder_proposed": "Cancel order",
    "printWaybill_proposed": "Print waybill",
    "messageBuyer": "Message buyer",
    "viewOrder": "View order",
    "viewListings": "View my listings",
    "cancel": "Cancel",
    "close": "Close",
    "clearFilters": "Clear filters",
    "tryAgain": "Try again",
    "filters": "Filters",
    "more": "More options"
  },
  "tabs": {
    "label": "Sales order sections",
    "new": "New",
    "inProgress": "In progress",
    "completed": "Completed"
  },
  "kpi": {
    "new": "New orders",
    "urgent": "{count, plural, =0 {Nothing urgent} one {1 has 2 hours left} other {# have 2 hours left}}",
    "urgentHours_proposed": "{count, plural, one {1 has} other {# have}} {hours, plural, one {1 hour} other {# hours}} left",
    "inProgress": "In progress",
    "ready": "{count, plural, =0 {Nothing ready to ship} one {1 ready to ship} other {# ready to ship}}",
    "sales30": "Sales, last 30 days",
    "vsPrev": "vs the month before",
    "acceptTime": "Average time to accept",
    "hours": "{value} hours",
    "target": "Target under {hours} hours"
  },
  "filters": {
    "search": "Search order number or buyer",
    "allBranches": "All branches",
    "period": {
      "label": "Period",
      "last30": "Last 30 days",
      "last90_proposed": "Last 90 days",
      "all_proposed": "All time"
    },
    "allStatuses": "All statuses",
    "results": "{count, plural, =0 {No orders} one {1 order} other {# orders}}"
  },
  "cols": {
    "buyer": "Buyer and order",
    "products": "Products",
    "date": "Date",
    "status": "Order status",
    "total": "Total with VAT",
    "actions": "Options"
  },
  "cells": {
    "products": "{count, plural, one {1 product} other {# products}} · {qty} {unit}",
    "names": "{first} and {second}",
    "namesMore": "{first} and {count, plural, one {1 more} other {# more}}",
    "receivedToday": "Today {time}",
    "receivedOn": "{date} {time}",
    "dueBy": "Due {date}",
    "acceptedYesterday": "Accepted yesterday {time}",
    "acceptedOn": "Accepted {date} {time}",
    "arrives": "Arrives {date}",
    "shippedAgo": "Shipped {ago}",
    "arrivesToday": "Arrives today, {date}",
    "deliveredOn": "Delivered {date}",
    "declinedOn": "Declined {date}",
    "paidTerms": "30-day terms",
    "invoicePaid": "Invoice paid",
    "invoiceSent_proposed": "Invoice sent",
    "invoicePending_proposed": "Invoice not issued yet",
    "ago": {
      "hours_proposed": "{n, plural, one {1 hour ago} other {# hours ago}}",
      "days": "{n, plural, one {yesterday} other {# days ago}}"
    }
  },
  "status": {
    "awaiting": "Awaiting your reply",
    "replyLeft": "{hours, plural, one {1 hour left to reply} other {# hours left to reply}}",
    "replyLate_proposed": "Reply time passed",
    "accepted_proposed": "Accepted",
    "preparing": "Preparing",
    "ready": "Ready to ship",
    "shipped": "On the way",
    "late_proposed": "Late",
    "delivered": "Delivered",
    "declined": "Declined",
    "cancelled_proposed": "Cancelled",
    "autoCancelled_proposed": "Cancelled automatically"
  },
  "pager": "Showing {from} to {to} of {total, plural, one {1 order} other {# orders}}",
  "detail": {
    "title": "Sales order {id}",
    "subtitle": "{buyer} · received {when} · due {date}",
    "today": "today {time}",
    "replyTitle": "Reply before {time} today",
    "replyBody": "If you don't reply within {hours} hours of receiving the order, it's cancelled automatically and the buyer can order from someone else.",
    "items": {
      "title": "Products and batches",
      "captionReserved": "Reserved automatically from the earliest-expiring batches",
      "captionPlan_proposed": "Reserved from the earliest-expiring batches as soon as you accept",
      "cols": {
        "product": "Product",
        "qty": "Quantity",
        "batch": "Reserved batch",
        "order": "Sell order",
        "amount": "Amount before VAT"
      },
      "qty": "{qty} {unit}",
      "ofListed": "of {qty} listed",
      "lastOfBatch": "last {qty} of the first batch",
      "qtyCode": "{qty} {unit} · {code}",
      "expires": "Expires {date}",
      "available": "Available",
      "sellsFirst": "Sells first",
      "short_proposed": "Not enough stock"
    },
    "buyer": {
      "title": "Buyer",
      "meta": "★ {rating} · {count} orders fulfilled",
      "newBuyer_proposed": "New buyer",
      "city": "City",
      "cityValue": "{city} · {area}",
      "orderedBefore": "Ordered from you before",
      "times": "{count, plural, =0 {First time} one {Once} other {# times}}",
      "lastOrder": "Last order",
      "lastDelivered": "Delivered {date}"
    },
    "delivery": {
      "title": "Delivery and payment",
      "to": "Deliver to",
      "by": "By",
      "from": "From your branch",
      "shipping": "Shipping",
      "ownDriver": "Your driver",
      "courier_proposed": "Courier",
      "pickup_proposed": "Buyer picks up",
      "tracking_proposed": "Shipment number",
      "payment": "Payment",
      "terms": "30-day terms"
    },
    "totals": {
      "title": "Amount and profit",
      "subtotal": "Subtotal",
      "vat": "VAT 15%",
      "total": "Total with VAT",
      "cost": "Cost of batches",
      "profit": "Expected profit",
      "profitDone_proposed": "Your profit"
    },
    "timeline_proposed": {
      "title": "Order history",
      "received": "Order received",
      "accepted": "Accepted",
      "preparing": "Preparation started",
      "ready": "Ready to ship",
      "shipped": "Shipped as {tracking}",
      "delivered": "Delivered to the buyer",
      "declined": "Declined: {reason}",
      "cancelled": "Cancelled"
    }
  },
  "declineDialog": {
    "title": "Decline this order?",
    "description": "The buyer gets a notification with the reason, and the reserved quantity goes back to the listing.",
    "descriptionNew_proposed": "The buyer gets a notification with the reason, and the quantity stays listed for others.",
    "buyer": "Buyer",
    "order": "Order number",
    "total": "Amount with VAT",
    "reason": "Reason",
    "reasonHelp": "The buyer sees this",
    "reasons": {
      "notEnough": "Not enough stock for this quantity",
      "cantDeliverByDate_proposed": "We can't deliver by the due date",
      "outOfArea_proposed": "Outside our delivery area",
      "priceChanged_proposed": "The price changed",
      "other_proposed": "Another reason"
    },
    "otherLabel_proposed": "Write the reason",
    "confirm": "Decline order"
  },
  "shipSheet": {
    "title": "Ship order {id}",
    "description": "{buyer} · arrives {date}",
    "product": "Product",
    "productsMore_proposed": "{first} +{count}",
    "batch": "Batch",
    "expires": "Expires",
    "shipmentNo": "Shipment number",
    "method": "Shipping method",
    "methodOwnDriver": "Your driver · {driver}",
    "methodCourier_proposed": "Courier",
    "methodPickup_proposed": "Buyer picks up",
    "shipDate": "Ship date",
    "arrives": "Arrives",
    "cartons": "Cartons",
    "note": "Note for the buyer (optional)",
    "sendTitle": "The buyer gets the shipment number",
    "sendBody": "By SMS, WhatsApp and email, and they confirm receipt on their side.",
    "channelsLegend_proposed": "Where to send the shipment number",
    "errors": {
      "shipmentRequired_proposed": "Enter the shipment number",
      "methodRequired_proposed": "Choose a shipping method",
      "arrivesBeforeShip_proposed": "The arrival date must be after the ship date",
      "channelRequired_proposed": "Choose at least one channel"
    }
  },
  "toasts": {
    "accepted": "You accepted the order from {buyer}",
    "acceptedBody": "The batches are reserved; prepare it before {date}",
    "shipped": "The order for {buyer} has shipped",
    "shippedBody": "They got the shipment number; it reaches them {date}",
    "declined_proposed": "You declined the order from {buyer}",
    "declinedBody_proposed": "They got a notification with the reason",
    "preparing_proposed": "Started preparing the order for {buyer}",
    "ready_proposed": "The order for {buyer} is ready to ship",
    "delivered_proposed": "The order for {buyer} was delivered",
    "deliveredBody_proposed": "Issue the invoice from the Invoices page",
    "notEnough_proposed": "Not enough stock in the batches, so we couldn't reserve the order",
    "failed_proposed": "We couldn't save. Try again."
  },
  "states": {
    "loading": "Loading orders",
    "emptyTitle": "No new orders",
    "emptyBody": "When a provider orders from your listings, the order shows up here and you can accept or decline it.",
    "errorTitle": "We couldn't load the orders",
    "errorBody_proposed": "Something went wrong with the connection. Try again in a moment.",
    "noProgressTitle_proposed": "No orders in progress",
    "noCompletedTitle_proposed": "No completed orders yet",
    "noResultsTitle_proposed": "No orders match your search"
  },
  "units": {
    "box": "{count, plural, one {box} other {boxes}}"
  }
}
```

### 4.X Contracts and notes

- **Listings ↔ SO.** Accept moves units from the listing hold to `qtyReserved` and bumps `soldQty` (decision 6.20); cancel gives them back; decline of a new order changes nothing (§4.6, §3.X).
- **Stock.** Reserve movements at accept, sale movements at ship (seed pattern). `movements-view.jsx` `REF_ROUTE.salesOrder` is `/sales-orders`; change to `` `/sales-orders/${id}` `` (needs the ref id; lead-owned Stock file, §5.2).
- **RFQ incoming → SO.** An awarded incoming RFQ links `/sales-orders/${soId}` (exists). Creating an SO from an RFQ award (SO-063 from RFQ-041) is out of scope for Wave 4 (no buyer side in the app); SOs come from the seed.
- **Dashboard.** `sales-view.jsx` uses `LINKS.salesOrders`, `LINKS.so(id)` (Print waybill for one ready order) and `LINKS.soInProgress`; `soDisplayStatus` and `shippingStatus` stay the Dashboard's source; extend, don't fork (§5.1).
- **Counts.** `shellCounts['sales-orders']` = new SOs; unchanged.
- **Invoices (Wave 5).** Leave for Wave 5: creating `invoices` (kind `sales`) from delivered SOs, `so.invoiceId`, ZATCA fields, `sentVia` on invoices, payment status and the «انصرفت الفاتورة» caption source, and the credit-limit decrement on the buying side (§2.X). Wave 4 only reads invoices if present.
- **Notifications.** `notifications.kind:'so-new'` exists (seed). New SOs only come from the seed in v1; accept/decline/ship add no notification for **us** (the buyer is external). Outbound buyer messages go through the mocked sender.

---

## 5. Cross-module summary

### 5.1 Shared plumbing the lead writes before builders start

Everything here is **lead-owned**. Builders call these functions and don't fork them.
- Every `…Locked` function must be called inside `withStoreLock` (all-or-nothing rollback), and only from an action route.
- Movement ids use the private `nextMovementId` in `stock-actions.js`; export it or move it to a shared `server/movements.js`.
- Timestamps come from `businessNow()` (`procurement.js`).

**A. New file `src/lib/server/listings-core.js`.** The shared listing writes. Lift the private helpers out of `server/assistant.js` and make the assistant import them back.

| Function | Signature | Collections | Notes |
|---|---|---|---|
| `nextListingId` | `() → Promise<'lst-NNN'>` | listings (read) | lifted as is |
| `listingFreeQty` | `({batchIds, exceptListingId?, batches?, listings?}) → Promise<number>` | batches, listings (read) | lifted `freeOf`. Σ `availableQty` − `listedByBatch` of the other holding listings. Live batches only |
| `listingPriceBand` | `({productId, batchIds}) → Promise<{floor, ceiling, isDealBand, wasPriceHalalas}>` | products, batches, marketStats, settings (read) | §3.6. Pure core belongs in `domain/listings.js` |
| `publishListing` | `(rec \| null, {qty, priceHalalas, batchIds, deal, wasPriceHalalas, minPriceHalalas, minOrderQty?, deliveryDays?, createdBy, userId, at}) → Promise<listingId>` | listings | lifted. Publishes the rec's draft if one exists, else creates an active row. Add `minOrderQty`, `deliveryDays` and `createdBy` params (today they're hard-coded) |
| `createListingLocked` | `({productId, branchId, batchIds, qty, priceHalalas, minOrderQty, deliveryDays, publish, recommendationId?, userId}) → {listing}` | listings, recommendations | validates (free qty, band, sell branch, live batches); publish → `publishListing`, else a draft. A linked rec is set to `accepted` on publish |
| `updateListingLocked` | `(id, {qty?, priceHalalas?, minOrderQty?, deliveryDays?, batchIds?}, {userId}) → {listing}` | listings | re-derives `isDeal` / `wasPriceHalalas`; qty 0 → end |
| `setListingStatusLocked` | `(id, 'active'\|'paused'\|'ended', {reason, userId}) → {listing}` | listings, recommendations | pause `pauseReason`; end `endReason`; resume re-checks free qty; publishing a draft = `active` through `publishListing` and closes its rec |
| `reconcileListingsLocked` | `({productId, branchId}) → {changed: id[]}` | listings, batches, products, settings | trims `qtyListed` to free stock (decision 6.36 invariant), auto-pauses below safety stock, ends sold-out or expired. Called after every stock write that can shrink free stock: SO accept, ship, write-off, return hold |

**B. Sales orders, in `src/lib/server/stock-actions.js`** (stock writes) **and a new `src/lib/server/sales-orders-core.js`** (status writes).

| Function | Signature | Collections | Notes |
|---|---|---|---|
| `planSoPicks` | `(so, {batches, listings, today}) → {lines:[{picks, shortfall}]}` | read only | FEFO→FIFO `allocate`, excluding units held by *other* listings. Also used for the "plan" shown on new orders |
| `reserveForSoLocked` | `({soId, picks:[{productId, batchId, qty}], partyId, userId, at})` | batches, movements | `qtyReserved += qty`; `reserve` movement +qty |
| `releaseSoReservationLocked` | `({soId, picks, partyId, userId, at})` | batches, movements | `qtyReserved −= qty`; `reserve` movement −qty |
| `shipSoStockLocked` | `({soId, picks, partyId, userId, at})` | batches, movements | `qtyOnHand −= qty`, `qtyReserved −= qty`; `sale` movement −qty; on hand 0 → `sold-out` |
| `advanceSoLocked` | `(soId, event, {userId, patch?}) → {so}` | salesOrders | `nextSo` guard (409 `badTransition`), sets `<status>At`, merges `patch`, appends `history[]` (new optional field) |
| `acceptSoLocked` | `(soId, {userId}) → {so}` | salesOrders, batches, movements, listings | §4.6 (plan → reserve → listing hold → `soldQty` → reconcile → notify). Shortfall → 409 `notEnough` |
| `cancelSoLocked` | `(soId, {userId, reason}) → {so}` | same | release + give the listing hold back |
| `shipSoLocked` | `(soId, {trackingNo, method, driver, shippedOn, expectedAt, cartons, note, channels, userId}) → {so}` | salesOrders, batches, movements, listings | §4.7; `prepare` first if accepted |
| `nextShipmentNo` | `() → Promise<'SHP-NNNNN'>` | salesOrders (read) | max numeric `trackingNo` + 1 |

**C. Marketplace, in a new `src/lib/server/market-core.js`.** The cart is a single object today (`data/seed/cart.json`). Proposal: keep a single cart, but add `userId` and reject other users. Lead decision: one cart per user.

| Function | Signature | Collections | Notes |
|---|---|---|---|
| `getCart` | `() → Promise<cart>` | cart (read) | |
| `setCartLineLocked` | `({offerId, qty}) → {cart}` | cart, marketOffers (read) | qty 0 removes the line. Clamps qty to [`minQty`, `available`]; returns `clamped` |
| `setCartDetailsLocked` | `({deliveryBranchId?, deliverBy?, paymentMethod?, note?}) → {cart}` | cart | the checkout fields persist between visits |
| `clearCartLocked` | `() → {cart}` | cart | |
| `checkoutLocked` | `({branchId, deliverBy, paymentMethod, note, userId}) → {poIds, statuses}` | cart, marketOffers, purchaseOrders, providers, settings, users, notifications | §2.6. One `createPurchaseOrderLocked({source:'market', …})` per provider. Market POs always go to approval (decisions 44 / 47). Decrements `available` |

`createPurchaseOrderLocked` already exists (`procurement.js`). It already passes any `paymentTerms` through; add an optional `deliverBy` param. It must not auto-approve market POs: `shouldAutoApprove` already returns false for `source 'market'`.

**D. Outbound, never app-only: a new `src/lib/server/outbound.js`.**

| Function | Signature | Collections | Notes |
|---|---|---|---|
| `sendToPartyLocked` | `({partyId, channels:['whatsapp'\|'sms'\|'email'\|'print'], template, params, ref:{type, id}, at}) → {sentVia}` | providers (read); the caller writes `sentVia` on its document | mocked: `console.info('[outbound]', …)`, no network. Returns `{whatsapp:{at}, sms:{at}, email:{at}, printed:bool}` in the `invoices.sentVia` shape. Wave 5 invoices reuse it; Compare's inline `console.info` (`server/compare.js:316`) should move to it |

**E. Read models (pure, shared because the Dashboard or other modules read them).**

| Function | File | Used by |
|---|---|---|
| `soDisplayStatus(so, {today, now})` | move to `domain/sales-orders.js` and re-export from `domain/dashboard.js` (adds `replyLeft` / `replyLate`) | Dashboard, Sales orders, Listings sales card |
| `salesSummary(sos, batches, {today, days:30, branchIds})` → `{net, prevNet, deltaPct, profit, marginPct}` | `domain/sales-orders.js` | Listings stats 2–3, Sales orders stat 3, Dashboard sales KPIs (keep one source) |
| `listingDisplayStatus(listing, {today})` | `domain/listings.js` | Listings, Stock (listed badges), Assistant history |
| `soLinesForListing(listing, sos)` | `domain/listings.js` | Listing detail; replaced by `lines[].listingId` if Q6 is accepted |
| `lastBuyPrice(productId, pos, {branchId, before})` | `domain/purchase-orders.js` (exists in some form for the assistant: decision 6.37); export one | Marketplace tip, Bought before, Product page |

**F. Settings and seed additions (lead; seed-touching, so not builders):**
- `settings.thresholds.soReplyHours: 4` (Q5).
- Optional `listings.views30` / `views30Prev` (Q7).
- `org.drivers[]` (Q9).
- `so.lines[].picks` / `listingId` / `history` and `so.shipping.expectedAt` / `shippedOn`: optional fields, documented in DATA_MODEL; no seed change needed except `picks` for the 3 already-accepted seed SOs. Derive those from their `batchId` on read when `picks` is missing.

**Module-owned (builders), for contrast:**
- the pages under `src/app/[locale]/(app)/{marketplace,listings,sales-orders}/**`;
- the components under `src/components/{marketplace,listings,sales-orders}/**`;
- the thin action routes `src/app/api/actions/{marketplace,listings,sales-orders}/*/route.js` (each calls one shared function above);
- the pure view helpers `domain/market-view.js` (card aggregation, highlights, bought-before rows) and the per-module messages.

### 5.2 Dashboard and other legacy links → Wave 4 routes

| Source | Today | Wave 4 target | Change |
|---|---|---|---|
| `dashboard/links.js` `listProduct` (`dashboard-top.jsx` sales role, `states.jsx` step 3) | `/listings?sheet=new` | same | none: the Listings page opens the New sheet from `?sheet=new` |
| `links.js` `listings` (overview KPI "listed") | `/listings` | same | none |
| `links.js` `salesOrders` (`sales-view.jsx`) | `/sales-orders` | same (New tab) | none |
| `links.js` `so(id)` (`sales-view.jsx` "Print waybill" for one ready order) | `/sales-orders?so=<id>` | `/sales-orders/<id>` (proposal: `?print=1` opens the waybill print) | update `LINKS.so`, or redirect in the page |
| `links.js` `soInProgress` | `/sales-orders?tab=in-progress` | `/sales-orders/in-progress` | update `LINKS`, or redirect |
| `stock/batches-view.jsx:73`, `near-expiry-view.jsx:81, 158`, `product-detail-view.jsx:54, 169` "list on market" | `/listings` | `/listings?sheet=new&product=<productId>&batch=<batchId>` (the bulk near-expiry button: first selected batch) | lead edits the Stock files |
| `assistant/use-rec-actions.js:40` "View listing", `history-view.jsx:108` | `/listings` | `/listings/<listingId>` (from the accept result / `rec.listingId`) | assistant `acceptLocked` returns `href: '/listings/' + listingId` |
| `server/assistant.js` `acceptLocked` list / drop-price / sell-first | `{listingId, href:'/listings'}` | `{listingId, href:'/listings/'+listingId}` | lead |
| `stock/movements-view.jsx` `REF_ROUTE.salesOrder` | `/sales-orders` | `/sales-orders/<refId>` | lead (Stock file) |
| `rfq/incoming-view.jsx` awarded → SO | `/sales-orders/${soId}` | same | none |
| `purchase-orders/po-states.jsx` empty «تصفّح السوق» | `/marketplace` | same | none |
| Notifications `so-new` (seed) | n/a (Wave 5 page) | `/sales-orders/<id>` | for the Notifications wave |
| Assistant `list` card "list" action | publishes the draft | unchanged; the assistant drafts listings when `thresholds.assistantDraftsListings` is on (decision 6.35). Edit-before-publish → `/listings?sheet=edit&listing=<draftId>` (proposal) | optional |

### 5.3 Top DS gaps (all three modules)

Components Figma uses that `design-sync.json` doesn't map, or maps badly:

| # | Gap | Where | Code answer |
|---|---|---|---|
| 1 | **No Product Card.** Service Card 36:299 is used as one, with no bottom spacer | Marketplace grid | `nabdi/product-card.jsx` with `flex-col` + `mt-auto` (equal height) |
| 2 | **Offer Card RTL badge clipping** (36:235) | Deals | flex badge row |
| 3 | **Quantity stepper** is not a mapped set (the local `nabdi/quantity-stepper.jsx`). Cart Item draws its own stepper with no min/max disabled state | Cart | the local component inside `cart-item.jsx` |
| 4 | **Order Summary**: Apple Pay note, layers named after default copy, no per-provider row | Cart, Checkout | rows by props |
| 5 | **Input Group has no State** (no error / disabled) | Listing sheets (price) | `aria-invalid` on `currency-input.jsx` |
| 6 | **Filter Bar date slot** holds non-date presets (delivery within, expires after, period) | all list tabs | Select |
| 7 | **Toast with action button** isn't a designed variant; the layer is named "Toast / Received" everywhere | 3 toasts | `notify.success({action})` |
| 8 | **Provider-grouped cart card** and **centred success card**: patterns, not sets | Cart, Order placed | compose |
| 9 | **Two-column key-value insight card** (Market and your stock) and the **key-value lines** in dialogs and cards | Product, Listing detail, Pause / Decline | `supply/summary-box.jsx` + a key-value row (Wave 3 uses the same) |
| 10 | **Skeleton Type=Card** has no `Dir` | Marketplace loading | `ui/skeleton.jsx` |
| 11 | **Row ⋯ menus, Export, resume / end / cancel / deliver / prepare** are not designed | all | proposals per section |
| 12 | **Channel picker in the Ship sheet** is missing (never app-only) | Ship sheet | `supply/channel-rows.jsx` |
| 13 | **Stray nodes**: Input Group `100:3515` (Listings page) and frame `113:6859` (Sales page) | — | ignore; tell the design chat |
| 14 | **768 Export as a round primary** | Sales orders | follow Figma |

### 5.4 Copy-rule problems and lead decisions (report only)

| # | Problem | Modules | Proposal |
|---|---|---|---|
| 1 | Retry label: Figma «حاول مرة ثانية», the shipped messages say «جرّب مرة ثانية» (Wave 3 lead decision) | all three | «جرّب مرة ثانية» (`actions.tryAgain`) |
| 2 | Pre-rename company names in Figma (decision 6.31 / §3.17) | Market, Sales | data wins |
| 3 | Aliases shown as product codes (AS-100, GZ-10-100, NG-M-100) | all | canonical `products.code` (decision 2) |
| 4 | Auto-approval copy vs decisions 44 / 47 | Checkout, Order placed | `_proposed` approval copy |
| 5 | "Reserved" copy on new SOs vs decision 6.33 | Sales detail, Decline | `_proposed` captions |
| 6 | Stat badges repeating the value or caption | Listings 1, Sales 1 / 2 / 4 | drop them (design chat) |
| 7 | «انصرفت الفاتورة» (issued) vs "Invoice paid" | Sales completed | per invoice status |
| 8 | Deal floor label «التكلفة + أقل هامش» on a cost − 20% value | Listing detail | after Q4 |
| 9 | Figma numbers that don't tie to the seed: 248 products, gloves 380 on hand, Gulf ★ 4.8, PO-131 / 132, gauze listing sold-through, «طلبوا منها 6» | Market, Listings | derived values win |
| 10 | EN Checkout crumb fine; AR ends at «السلة» | Checkout | 4 crumbs |

### 5.5 Open questions, each with a proposed decision

| # | Question | Proposed decision |
|---|---|---|
| Q1 | When does an SO reserve stock? Figma: on arrival («انحجزت تلقائي» on a new order). Seed and decision 6.33: on accept | **Reserve on accept**, FEFO then FIFO. New orders show the FEFO **plan**. Decline of a new order frees nothing; cancel of an accepted order releases |
| Q2 | Market POs: Figma auto-approves under 20,000 | **Always approval** (decisions 44 / 47). Reem as creator → straight to Fahad Al Qahtani (step 2, `ownOrder`). Status-driven alert and Order placed copy (`_proposed`) |
| Q3 | SHP numbers: not a `DOC_PREFIXES` entry | **Free text** with a generated default `SHP-` + 5 digits (`nextShipmentNo`). Not added to `DOC_PREFIXES` (it's the carrier's number when a courier is used) |
| Q4 | Deal floor: Figma / seed 15.20 = cost × 0.80; assistant rules cap the discount on the **list price** at `maxNearExpiryDiscountPct` 25% (→ 17.25) | Floor for deals = list price × (1 − 25%), and validate the discount cap only. `minPriceHalalas` keeps storing the floor (recompute on publish; seed lst-002's 15.20 becomes 17.25 when published). Alternative: honour the stored `minPriceHalalas`. Lead picks |
| Q5 | SO reply window: 4 h, then auto-cancel (Figma) | Add `thresholds.soReplyHours: 4`. Derive `replyBy` = `createdAt` + hours when missing. **No auto-cancel write in v1**: the app clock is frozen at `settings.now`; past-due new orders show «فات وقت الرد» and can still be accepted or declined. If wanted later, allow `new → cancelled` with `cancelReason:'noReply'` |
| Q6 | Link SO lines to listings | Add optional `lines[].listingId` and `lines[].picks`. Fall back to batch + date matching for the seed |
| Q7 | Listing views: no "last 30 days" or delta data | Show the all-time Σ views with the caption «كل الفترة» `_proposed`, and hide the delta badge. Or add `views30` / `views30Prev` to the seed |
| Q8 | "The assistant reminds you after a week of pause" (Pause dialog) | An assistant engine rule for Wave 5+: a paused listing with near-expiry batches > 7 days → `sell-first` card. Not in Wave 4 |
| Q9 | Drivers for "Your driver · Fahad Al Anazi" | Add `org.drivers: [{id, name:{ar,en}, phone}]` (2–3 fictional drivers). Ship-sheet options: each driver ("Your driver · {name}"), Courier (+ company text), Buyer pickup. SO stores `shipping.driverId` |
| Q10 | Cart scope (single object) | One cart per user: `cart` becomes `{byUser: {u-reem: {...}}}`, or `carts` keyed by userId. Minimal v1: keep the single cart and tag `userId` |
| Q11 | Card / bank payment | Mocked. Card = paid at create (`po.paymentTerms:'card'`, `paidAt`); bank = PO waits in approval plus a «بانتظار التحويل» note. No gateway |
| Q12 | `marketOffers.available` on PO cancel | Restore it in `advancePoLocked('cancel')` when `source:'market'`. Small; do it |
| Q13 | "Add to cart" on grid cards (Figma → Cart) | Add the cheapest offer (deals: that offer) at `minQty`, stay on the page, and show a toast with «شوف السلة». The Product page CTA navigates to the cart |
| Q14 | Credit limit | Validate terms ≤ `org.creditAvailableHalalas` at checkout; decrement in Wave 5 at invoice / receipt |
| Q15 | Listing statuses at 768 / sort orders / page sizes | As stated per tab (Market 8 / 6 / 6, Listings 6, Sales 4) |

### 5.6 Messages

- Three namespaces, all with full AR and EN blocks above: `marketplace` (§2.M), `listings` (§3.M) and `salesOrders` (§4.M).
- The files `messages/{ar,en}/{marketplace,listings,salesOrders}.json` exist as `{}`. Builders paste the blocks as they are.
- Validation:
  - each block parses with `@formatjs/icu-messageformat-parser`;
  - the AR and EN key sets are identical (marketplace 192, listings 217, salesOrders 198);
  - the ICU arguments match per key.
- Arabic plurals use `one / two / few / other` (plus `=0` where Figma has a zero form), as in Wave 3. Arabic copy is conversational Saudi.
- Words shared across namespaces are repeated per namespace, not pulled from `common`: «إلغاء», «جرّب مرة ثانية», «مسح الفلاتر», unit plurals.
- `{unit}` comes from `units.box` with the same count. Products with other units (`products.unit`: piece, bottle …) need a shared unit map. The lead should add `common.units.*` once, and builders should replace `units.box` with it when it lands.

### 5.7 What couldn't be read or confirmed

- **EN 768 frames were not dumped:** Marketplace `95:11405 … 95:19997`, Listings `106:12368 … 106:24100` and Sales `115:11007 … 115:20239`. EN 1440 copy plus the AR 768 layout cover them.
- **Prototype links** were read from the reactions on visible nodes. Cross-page targets carry no links, so every "not wired" target above is a proposal.
- **Icons:**
  - The filter Icon Button icon at 768 is assumed to be `filter`, as in Stock.
  - The tip alert icon is assumed to be `lamp-charge`, as in the Wave 2 tips.
  - The hospital tile icon on the SO Buyer card was read as `hospital`.
- **Offer Card sizes:** they were read at 296 wide in a 3-column grid, so build with `grid-cols-3`, not fixed widths.
- **Figma's own data** (248 products, 5 gloves offers with different batches, a sold-through gauze listing, PO-131 / 132) is a design narrative. The seed (WAVE1_SEED_MAP §7, §8, §13) is the source of truth; the deltas are listed in the .C tables.
- **Checked in code:** `createPurchaseOrderLocked` passes `paymentTerms` through unchanged (so `card` / `bank` work), but it has no `deliverBy` parameter. Add one, or store `deliverBy` in `note`.
