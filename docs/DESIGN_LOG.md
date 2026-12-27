# Nabdi Supply — design log (Figma)

Figma file: https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply (Nabdi DS library enabled)
Sources: brief `D:\INetwork\Nabdi\Design Tasks\DESIGN_CHAT_NABDI_SUPPLY.md`, owner blueprint `Nabdi_Supply_Blueprint_AR_Pro.pdf`.

## Approved map (2026-12-10)
Sidebar groups: Overview (Dashboard, Smart assistant) · Buying (Marketplace, RFQ, Compare prices, Purchase orders, Receiving & returns) · Selling (My listings, Sales orders) · Stock (Stock) · Finance (Invoices & payments, Reports) · Network (Providers «المزوّدون») · System (Notifications, Settings, Help).
Frames: 1440 + 768 only. Arabic = default language, English designed after Arabic approval.

## File organisation (mirrors Medical System 3, FBvLAE1PNXmeQDDfrxKZws)
- One page per module; one dark section per screen/tab ("Module · Screen"), title at 120,120.
- Inside a section: Arabic row first (y 320: 1440 at x 120, 768 at x 1720), English row below; grey label above each frame ("Desktop · 1440 — Arabic · RTL").
- Frame names: `Module · AR|EN · Screen · 1440|768`.
- Pages: Cover, Flow map, 16 module pages, Components · local, _Scripts.

## _Scripts
- `keymap` (3:20): library keys (text styles, effects, 95 sets incl. desktop shells, icons, variables).
- `supply-lib` (4:2): builder lib. Boot: `const L=eval((await figma.getNodeByIdAsync('4:2')).characters);await L.init();L.L='AR'|'EN';`
  Helpers: shell (sidebar/rail + Dashboard Header + Content), hdr, pageTop, table (Table Row composition), item/list, tile, card/cardHead, grid/eqRow, sec/lbl.

## Local components (Components · local)
- Supply Sidebar 5:2757 (Dir=RTL 5:1809 / LTR 5:2756) — detached DS Sidebar + library Sidebar Item instances (16 modules). Item layer name = English module name (set State=Active per page).
- Supply Rail 5:3821 (RTL 5:3289 / LTR 5:3820) — 768 rail with Rail Item instances.

## Progress
- Dashboard AR (2026-12-10): sections Overview 7:69, Purchasing 12:849, Sales 13:1332, States 16:3209 (Loading/Empty/Error). 1440 + 768 for the three tabs; states 1440. 29 prototype links. Awaiting user OK → then English.

## DS gaps / notes for the DS chat
- DS Sidebar has 8 fixed items → Supply uses a local sidebar built from Sidebar Item instances.
- DS Table holds 3 fixed rows/clinic columns → pages compose tables from Table Row instances (header + N rows, Product column grows).
- Published Tabs lack "Show tab 3/4" props (library publish behind the DS file) → tabs fixed at 3 here.
- Skeleton has no Dir variant (blocks stay left in RTL).
- Chart Card plot shapes are fixed samples (labels/values overridden only).

## Dashboard fixes (2026-12-10, user feedback)
- Tabs → Segmented style, right-aligned "Tabs row" in all 9 frames (pageTop patched).
- Area chart fill → translucent: layer opacity 0.15, paint 100% (consumer files drop paint opacity on bound paints). Same change in DS Chart Card 32:401.
- Fit audit (layout bounds) on all 9 frames: skeleton cards grown to 193 (Loading/Error), empty-state description now wraps inside the 360 card. Remaining: chart plot is fixed-size in the published Chart Card.
- DS Chart Card 32:401 made responsive (Chart frame FILL + constraints). **Needs a Nabdi DS library publish**, then accept updates here so plots fill their cards (1440: 616/480, 768: 656).

## DS changes to mirror in code (DS_CHANGES)
- Chart Card: plot fills card width; area fill at 15% opacity of chart-1.
- DS published → chart instances swapped to the responsive Chart Card. White space under charts removed: card Spacer hidden, cards hug (384, equal height) at 1440 and 768.
- Sidebar header (user ref, 2026-12-10): Nabdi tile (primary, logo On dark) at start → provider tile 32 + name/branch (1 line each, truncate) → Collapse sidebar icon button (sidebar-left) at end. Bottom "بدعم من" row removed. Rail: Nabdi tile, provider tile, Expand button stacked on top. Header's own "Toggle sidebar" hidden (lib hdr patched).

## Dashboard EN (2026-12-10)
- 9 EN frames (Overview/Purchasing/Sales × 1440+768, Loading/Empty/Error 1440), EN row under the AR row in each section; sections restacked (Overview 0, Purchasing 5520, Sales 10078, States 14576).
- Built by converting AR clones with `conv-en` (_Scripts 26:3) + dictionary `en-dict` (26:2): Dir→LTR on every instance, text snapshot by layer path restored after the variant swap (translated), AR/* → EN/* text styles, own auto-layout rows mirrored, directional arrows flipped. Boot: `const D=JSON.parse((await figma.getNodeByIdAsync('26:2')).characters);const conv=eval((await figma.getNodeByIdAsync('26:3')).characters);await conv(sectionId,[arFrameIds],D);` — reuse for every module's EN row; add new copy to en-dict first.
- Post-fixes: fixed-width table cells wrap (Table Row columns can't be resized in instances), legend labels, "SAR 4,350" (Impact column), initials RO in LTR sidebar/rail.
- Prototype: 29 EN links remapped to EN frames; Language Switch links each AR frame ↔ its EN twin (18); flows Dashboard · EN · 1440 / 768 added.
- Gotcha: on a fresh clone `findAll` doesn't descend into instance sublayers and sublayer wrappers aren't `===`-stable → use a manual children walk and compare ids.

## Stock AR (2026-12-10)
- Page Stock 3:4, sections restacked 400 apart: Products 31:57, Batches 33:985, Near expiry 33:1374, Movements 33:1763, Product detail 39:2710, Sheets & dialogs 40:3198, States 40:5792.
- Frames: Products 1440 31:60 / 768 41:6627 · Batches 1440 34:986 / 768 41:7423 · Near expiry 35:1578 · Movements 36:2163 · Product (gloves M) 39:2712 · Add batch sheet 40:3200 · Write-off dialog 40:4389 · Loading 40:5794 · Empty 40:6359 · Error 40:6812.
- Helpers on _Scripts: `stock-top` 33:2166 (shell + header + pageTop + 4 tabs + Filter Bar; `o.sec2` = custom secondary button, `noTabs`, `noExport`), `stock-kit` 34:2 (two-line cells, tableCard, Hijri→EN, save to en-dict).
- Choices: «منتهية» merged into the «قرب الانتهاء» tab as a pill filter (Tabs max 4). Two-line cells (value + muted caption) carry the extra data the fixed Table Row columns can't. Movements: type badge (استلام/بيع/إتلاف/حجز/تحويل/تعديل), signed qty green/red, ref + party. Product page: 4 KPIs, product sales chart (boxes), assistant card (daily avg 42, lasts 44 days, reorder point 900, suggested 1,500, sell-first batch), batches table FEFO.
- Add batch = Sheet (End) detached, body filled with DS Field instances: Product/Branch Select, batch no, qty, unit cost + price (Currency Input Group, side by side), expiry (Hijri Date Field), margin/profit summary. Write-off = Dialog default detached: batch + reason Select, qty, loss at cost (‎−760‎), Destructive primary.
- "N%" inside Arabic wrapped in LRM marks (saline 0.9%, alcohol 70%, discount badges).
- 768: rail, mobile Page Header (round + icon button), mobile Filter Bar, KPIs 2×2, table hides Select/expiry/profit (Products) and cost/profit (Batches), compact pagination.
- Prototype: 85 links (tabs, sidebar Stock, crumbs, rows → product, Add batch → sheet, write-off → dialog, all close/cancel/save, Empty/Error actions). Flows Stock · AR · 1440 / 768. Figma can't link across pages, so Dashboard ↔ Stock sidebar links are not possible (each page is its own flow).
- Audits: no frame overlaps; text-overflow audit 0 on all 12 frames.
- Lib patch: pageTop handles the mobile Page Header (single round Icon Button primary, no secondary).
- Open: 768 versions of Near expiry/Movements/Product and a 768 bottom-sheet for Add batch (768 tabs 3/4 link to 1440 frames for now).

## Stock 768 + English (2026-12-10)
- New AR 768: Near expiry 43:6658 (card head stacked: filter pills, then buttons), Movements 43:7526 (product, type, qty), Product 43:8190 (KPIs 2×2, chart, assistant, batches stacked), Add batch 43:8741 and Write-off 43:9372 (768 is md, so the side Sheet and the Dialog stay; bottom sheets only below 768).
- Fix: near-expiry action pair now has the primary «طبّق الخصومات المقترحة» rightmost (1440, 768, write-off copy).
- English: 17 EN frames via conv-en (page id patched at eval: `.replace("p.id==='3:3'","p.id==='3:4'")`). Post-fixes: EN action pairs keep primary at the end (right); product KPI order; money = "SAR n" everywhere (en-dict entries fixed); Field controls re-swapped after the Dir swap (Field Dir change resets a swapped Control to Input: Select/Date Field/Currency must be swapped again in EN); overlays moved to the top of the z-order and the EN sheet to the right edge (End).
- Prototype: 49 links for 768 AR; EN 131 links remapped to EN twins; language switch 34 (each AR ↔ EN). Flows: Stock · AR/EN · 1440/768.
- Audits on 34 frames: no Arabic left in EN, no cross-language links, no text overflow, no frame overlaps. Sections restacked 400 apart.
- Known: the 768 mobile Page Header holds one round + button, so "Edit product" is only on 1440.

## Smart assistant AR (2026-12-10)
- Page Smart assistant 3:5. Sections: Recommendations 47:57, Product analysis 49:3186, History 49:4308, Sheets & dialogs 48:891, States 50:8015.
- Frames 1440 / 768: Recommendations 47:59 / 49:5128 · Product analysis 49:3188 / 49:6219 · History 49:4310 / 49:6921 · Math sheet 48:893 / 50:5813 · Edit 48:1639 / 50:6148 · Dismiss 48:2721 / 50:6430 · Accepted (toast) 48:4227 / 50:6704 · Loading 50:8930 · Empty 50:9497 · Error 50:9953.
- New _Scripts: `mod-top` 46:2 (generic module shell: o.page, o.nav, o.title, o.desc, o.tabs, o.pri, o.sec2, o.exp, o.filter), `asst-kit` 46:3 (recommendation card builder: tile + title/meta + type badge, 4 metric boxes, why row, actions Accept/Edit/Dismiss + "See the math" link).
- Content: 3 tabs (Recommendations · Product analysis · History). Type filter pills: All 18 · List 6 · Reorder 4 · Near expiry 8 (sell-first + price drops merged: Tabs max 4). 8 recommendation cards (2 list, 2 reorder, 2 sell first, 2 price drop), each with quantity, price, profit/loss (price drop shows the loss if sold vs if not), confidence badge (High/Medium/Low) and a one-line why.
- Math sheet (480 wide): own sales 30/90 days + trend, market sold/available/median, quantity math (stock − cover target × daily − safety = surplus → rounded to cartons), price math (cost + min margin … market median), result + confidence note. Footer Edit / List on market.
- Edit dialog: quantity (suggested 380, max 388) + price (range shown) + profit summary. Dismiss dialog: reason select ("helps the assistant learn"). Accepted: card removed, counts 17, success toast "380 boxes … are now listed" with View listing.
- Product analysis: info alert with the formulas, table: daily sales (30 / 90 days), cover vs target, status (Surplus / Short / Balanced / Near expiry), recommendation. History: who did what, date, outcome (Accepted / Edited / Dismissed / Expired), impact (profit, RFQ number, loss).
- 768: KPIs 2×2, cards in one column, tables hide Select + one column, compact pagination; sheet/dialogs stay (md).
- Prototype: 342 links (tabs, nav, crumbs, every card's Accept/Edit/Dismiss/See the math, analysis rows → math sheet, overlay close/cancel/save, empty/error). Flows Assistant · AR · 1440 / 768. Cross-page targets (My listings, RFQ, Settings) can't be linked in Figma.
- Audits: 17 frames, no text overflow, no overlaps.

## Smart assistant EN (2026-12-10)
- 17 EN frames via conv-en (page 3:5), EN row under each AR row; EN 768 overlays moved under the EN 1440 row.
- Post-fixes: card Actions + sheet/dialog footers primary last (right); Edit price → Currency LTR, Dismiss reason → Select LTR (Dir swap resets swapped controls); overlays on top, sheet at right edge, toast bottom-right; active sidebar item count showed the placeholder "Confirmed" → set to 6 (Active state swap resets the count text); KPI caption shortened to "SAR from open items"; RFQ ids in History wrap inside the column.
- Prototype: 342 EN links remapped, 34 language-switch links, flows Assistant · AR/EN · 1440/768.
- Audits on 34 frames: no Arabic in EN, no cross-language links, no overflow, no overlaps.

## RFQ AR (2026-12-10)
- Page RFQ 3:6. Sections (restacked 240 apart): My RFQs 53:57, Detail 54:912, New 58:1394, Incoming 60:2252, States 64:23539.
- Frames 1440 / 768: My RFQs 53:59 / 62:4556 · Incoming 60:2254 / 62:5220 · Detail (RFQ-1448-058) 56:1388 / 63:4700 · New RFQ 58:1396 / 64:4864 · Send dialog 58:2630 / 64:24774 · Submit offer sheet 61:2831 / 64:5627 · Loading 64:23541 · Empty 64:23696 · Error 64:23844.
- Tabs: «طلباتي» (RFQs I sent) and «الطلبات الواردة» (RFQs from other providers that match my stock). My RFQs: open 9, offers in 23, average saving 8.4%, awaiting award 4; statuses draft / sent / offers in / awarded (PO number) / closed. Incoming: matching 12, awaiting my offer 3, offers sent 18, win rate 34%; statuses «بانتظار عرضك» (Warning) / «قدّمت عرض» (Success, shows my offer and rank) / «انتهى» (Secondary, "awarded to you" + PO when won).
- Detail: Booking Stepper relabelled to the 5 RFQ states (مسودة / مرسل / وصلت عروض / ترسية / مغلق); full-width items table (product, quantity + last price, min shelf life, offers count, best unit price in green); offers card (5 providers, rating, coverage, delivery, total; best total in primary) and details card side by side at equal height (spacer pins the note alert to the bottom). Header: Compare offers (primary), Close RFQ (outline). 768 stacks everything; table keeps product, quantity, offers.
- New RFQ (full page, not a sheet: line items need width): Info alert when it comes from an assistant reorder recommendation; line items = Product Select (fill), quantity Input, target price Currency Input Group, min shelf life Select, remove icon button; Add product + estimated total; Radio Cards whole market / chosen providers; delivery card: branch Select, payment terms Select, deliver-by + offers-close Hijri Date Fields, note Textarea. Actions «أرسل الطلب» (primary, rightmost) + «احفظ مسودة» (Outline).
- Send dialog: summary (4 products · 690 units, whole market · 214 providers, branch + deliver-by, offers close, estimated total) + Warning alert "products are locked after sending". Footer Back to edit / Send.
- Submit offer sheet (End = left in RTL, kept at 768): per product quantity + unit price (Currency) + batch Select (B-2611-0412 · expires 11/1449, FEFO-friendly batches), delivery-within Select, offer-valid-until Hijri Date Field, summary subtotal 8,705.00 + VAT 15% 1,305.75 = 10,010.75. Footer Cancel / Send offer.
- Field controls inside Field instances are changed with `swapComponent` + copied text (insert into an instance fails).
- `K.tableCard` returns the card without appending it; Table Row instances can't have their columns resized after the fact, so narrow cards need the table at full width.
- Prototype: 43 links (New RFQ, tabs both ways, row → detail, awaiting rows → submit sheet, crumbs, send → dialog → My RFQs, draft, all close/cancel, Empty/Error actions). Flows RFQ · AR · 1440 / 768. Cross-page targets (Compare offers, assistant tips) can't be linked in Figma.
- Audits: 17 frames, no section overlaps, text-overflow 0 (Empty description widened).
- Seen once: 11 DS text styles (Title, Label, Body, Price, Heading 2/3) failed `importStyleByKeyAsync` for a few minutes and then imported again; nothing was left unstyled.

## RFQ EN (2026-12-10)
- Correction: the RFQ module has 15 AR frames (not 17): My RFQs, Incoming, Detail, New RFQ, Send dialog, Submit offer at 1440 + 768, plus Loading/Empty/Error at 1440.
- AR layout fix first: in New and Incoming the 1440 overlay and the 768 frame both sat at x 1720 → 768 frames moved to their own row.
- 15 EN frames via conv-en (page id patched to 3:6), EN rows under AR rows; EN 768 frames moved under the EN 1440 row. en-dict additions: offer-provider names and their rating lines, "Won: …" captions.
- Post-fixes: 36 Field controls re-swapped after the Dir swap (Select / Hijri Date Field / Currency with SAR / Textarea); overlays to the top of the z-order, sheet at the right edge; dialog/sheet footers and the New RFQ actions primary last (right); sidebar count "Confirmed" → 3; pagination + VAT line translated; "Awarded to …" shortened to "Won: …"; EN Empty block widened to 680.
- Converter gotcha: sibling instances with the same name (the four "Control" items in a line-item row) get their texts restored into the wrong sibling after mirroring. EN line-item rows rebuilt by component type (product Select, qty Input, price Input Group, shelf-life Select, Remove) with values and widths. Give siblings unique names in future builds.
- Prototype: 43 EN links remapped to EN twins (0 cross-language), language switch on all 30 frames, flows RFQ · AR/EN · 1440/768.
- Audits on 30 frames: no Arabic in EN, no text overflow, no frame or section overlaps.

## Compare prices AR (2026-12-10)
- Page Compare prices 3:7. Sections (240 apart): Main 67:57, Detail 68:1285, Award 68:2071, States 68:5864. 1440 frames in the top row, 768 frames in their own row under them.
- Frames: Awaiting 67:59 / 768 68:3477 · Awarded 67:1363 / 768 68:4433 · RFQ-1448-058 comparison 68:1287 / 768 68:5099 · Award dialog 68:2073 / 768 68:5660 · Awarded (toast) 68:2499 · Loading 68:5866 · Empty 68:6010 · Error 68:6152.
- Tabs «بانتظار الترسية» / «تمت الترسية». Awaiting KPIs: 4 awaiting (2 past the deadline), expected saving 3,342 SAR, average saving 8.4%, time to award 1.5 days; rows = RFQs with offers in (058, 057 ready; 050, 048 past the deadline) with best total and expected saving. Awarded: provider + rating, Hijri + Gregorian award date, PO badge, amount saved.
- Comparison: Info alert with the assistant pick and its reasoning (lowest full-offer total with VAT, 792 SAR under the last purchase, 2-day delivery, longest shelf life). Three full offers as equal-height cards (fixed to the tallest, spacer pins totals + button): provider, amber rating, orders fulfilled, tag; unit price before VAT for the 6 products (cheapest per product in green); nearest expiry (Hijri month + months left), delivery days + date, payment terms, coverage; totals box before VAT / VAT 15% / total with VAT; award button (primary on the pick, Outline on the others). Partial offers (5/6 and 4/6) in a table: missing items, cheapest item, delivery, nearest expiry, total with VAT.
- Price data is consistent: qty × unit price = each offer's total (14,860 / 15,120 / 15,480); last-purchase total 15,652 → saving 792 (5.1%).
- Award dialog: RFQ, branch + delivery date, payment, new PO-1448-126, total with VAT, checkbox "tell the other providers"; footer Cancel / «رسّي وأنشئ أمر الشراء» (primary rightmost). Awarded state: Gulf tag → Success «رسا عليه», its button → «افتح أمر الشراء», other awards disabled, Success alert, toast at bottom-left.
- 768: KPIs 2×2, table keeps RFQ / offers / status, offer cards stacked (height hugs), partial table 3 columns.
- Gotcha: cards with FILL height inside a HUG row collapse and clip; measure HUG heights, then fix all cards to the tallest.
- Prototype: 23 links (tabs, row 058 → comparison, crumbs, Award the best / Award on the pick → dialog → awarded, cancel/close, states). Flows Compare · AR · 1440 / 768. Cross-page targets (Open purchase order, Open RFQs from Empty) can't be linked in Figma.
- Audits: 12 frames, no frame or section overlaps, text overflow 0.

## Compare prices EN (2026-12-10)
- 12 EN frames via conv-en (page id patched to 3:7), EN rows under the AR rows in each section; EN 768 frames under the EN 1440 row.
- Frames: Awaiting 69:4883 / 768 69:7524 · Awarded 69:6443 / 768 69:8539 · RFQ-1448-058 comparison 69:9400 / 768 69:10391 · Award dialog 69:11166 / 768 69:13219 · Awarded (toast) 69:12201 · Loading 69:14043 · Empty 69:14752 · Error 69:15463.
- en-dict additions: offer-line strings, "1.5 days", Gulf Medical Depot, pagination count, VAT line.
- Post-fixes: overlays + toast on top of the z-order; dialog footer primary last (Cancel / Award and create PO); toast at bottom-right; sidebar "Confirmed" count set.
- Overflow fixes: provider titles in the offer cards now wrap (Titles grows, Provider text FILL + HEIGHT) because the tag squeezed "Al Waha Supplies Co." / "Al Nukhba Medical Est."; partial-offer totals shown as whole riyals ("SAR 14,237") because Table Row columns can't be widened.
- Prototype: 23 EN links remapped to EN twins (0 cross-language), language switch on all 24 frames, flows Compare · AR/EN · 1440/768.
- Audits on 24 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.

## Purchase orders AR (2026-12-10)
- Page Purchase orders 3:8. Sections: Main 72:57, Detail 73:1809, Approve 73:2600, States 73:9061.
- Frames 1440 / 768: In progress 72:59 / 73:6097 · Awaiting approval 72:1384 / 73:6783 · Completed 72:2162 / 73:7419 · PO-1448-125 detail 73:1811 / 73:8082 · Approve dialog 73:2602 / 73:8616 · Approved toast 73:2883 · Loading 73:9063 · Empty 73:9201 · Error 73:9337.
- Tabs «جارية» / «بانتظار الاعتماد» / «مكتملة». Statuses: بانتظار قبول المزوّد, قبلها المزوّد, قيد التجهيز, في الطريق (in progress); مسودة, بانتظار الاعتماد, فوق حد الاعتماد (approval); مستلم, مستلم بنواقص, مقفل, ملغي (completed). Rows show source (RFQ / marketplace / assistant reorder). PO-1448-126 is the order created by the Compare award.
- Detail PO-1448-125 (Al Waha, shipped): Booking Stepper detached and relabelled to 5 PO stages (اعتماد · قبول المزوّد · تجهيز · شحن · استلام) with شحن current; Draft and Closed live in the status badge. Items table with batch + expiry per line; three equal-height cards: order history, provider (contact, message), delivery & payment with VAT totals (7,350.00 + 1,102.50 = 8,452.50). Header: Receive shipment (primary) + Print order (Outline).
- Approve dialog for PO-1448-124 (26,450 SAR, over the 20,000 limit): Warning alert explains the second approval by the finance manager; footer Cancel / Approve order. Toast frame shows the row as «بانتظار المدير المالي».
- Bidi: a PO number followed by "؟" or starting an RTL line got scrambled ("124-PO-1448"). Dialog title rewritten without the number (number moved to a body line); page titles that start with a PO number get a leading RLM (U+200F); toast copy avoids ids.
- Prototype: 34 links (tabs, row → detail, crumbs, row 124 → approve dialog → toast, cancel/close, states). Flows PO · AR · 1440 / 768. Receive shipment → Receiving page is cross-page (not linkable in Figma).

## Receiving & returns AR (2026-12-10)
- Page Receiving & returns 3:9. Sections: Main 74:57, Receive 75:3107, Confirm 76:3490, Return 76:4233, States 76:7537.
- Frames 1440 / 768: Awaiting receipt 74:59 / 74:2966 · Receipts 74:1357 / 74:3811 · Returns 74:2161 / 74:4473 · Receive PO-1448-125 75:3109 / 76:5788 · Confirm dialog 76:3492 / 76:6553 · Received toast 76:3842 · Return sheet 76:4235 / 76:6671 · Loading 76:7539 · Empty 76:7676 · Error 76:7811.
- Tabs «بانتظار الاستلام» / «سندات الاستلام» (GRN) / «المرتجعات». Return statuses: بانتظار المزوّد, وافق المزوّد, رجع كرصيد, رفضه المزوّد.
- Receive form: per line ordered qty, received qty (Input, Invalid when short), batch number (Input), Hijri expiry (Date Field), condition (Select). 1440 = full-width line table; 768 = one bordered block per product with 2×2 fields. Warning alert for the mask mismatch (280 of 300 usable) + checkbox to open a return; receipt details (received by, Hijri date, notes) + summary (650 good, 20 damaged, 3 batches to Al Nakheel, received value 7,272.00 + 1,090.80 = 8,362.80; invoice on good quantity). Actions Confirm receipt / Save draft right-aligned.
- Confirm dialog creates GRN-1448-092 and RET-1448-015; toast frame shows the new GRN row on top of Receipts (count 39).
- Return sheet (End side): receipt, product + batch, quantity + reason, compensation (credit / refund), details, value with VAT (267.00 + 40.05 = 307.05), Info alert on what happens next. Footer Cancel / Send return request.
- Prototype: 48 links (tabs, New return on every list, row → receive form, confirm → dialog → toast, save draft, sheet send/cancel/close, states). Flows Receiving · AR · 1440 / 768.
- Audits: 30 frames on both pages, no frame or section overlaps, text overflow 0. Scrims/sheets re-fitted to frame height after cloning (a cloned 768 frame grew after its overlay was sized).

## Purchase orders + Receiving & returns EN (2026-12-10)
- Purchase orders: 14 EN frames via conv-en (page 3:8), EN rows under AR rows. Main 78:6092 / 78:7743 / 78:8749 (1440), 78:9845 / 78:10946 / 78:11711 (768) · Detail 78:12563 / 78:13524 · Approve dialog 78:14289 / 78:16393 · Approved toast 78:15356 · Loading 78:17216 · Empty 78:17931 · Error 78:18652.
- Receiving & returns: 16 EN frames via conv-en (page 3:9). Main 78:25956 / 78:27005 / 78:28100 (1440), 78:29149 / 78:29955 / 78:30807 (768) · Receive 78:31613 / 78:32546 · Confirm dialog 78:33371 / 78:35462 · Received toast 78:34336 · Return sheet 78:36337 / 78:37545 · Loading 78:38510 · Empty 78:39225 · Error 78:39937.
- Post-fixes: overlays/toasts on top of the z-order; dialog/sheet footers and the receive-form actions primary last (right); sheet at the right edge, toasts bottom-right; 34 Field controls re-swapped after the Dir swap (Select / Hijri Date Field / Textarea); masks received qty kept Invalid; product code column left-aligned; "Shipped" item badges set (the dict lacked «مشحون» at conversion time).
- Dict collision: the receive form added «الحالة» → "Condition", which turned every Status column header into "Condition". Headers restored to "Status" (17 texts), dict reset to «الحالة» → "Status"; the receive form keeps "Condition". Lesson: one Arabic word = one English meaning in en-dict; use a different Arabic label when the meaning differs.
- EN fit: table amounts in whole riyals drop ".00" ("SAR 17,089"); PO-1448-119 set to 11,960.00 in both languages; shorter captions ("By Saad Al Dosari", "Exp. 08/1449", "BP & diabetes · 3 products", "Provider cancelled: no stock", "Gauze 10×10 · 40 boxes").
- Textarea controls kept the Input height (36) after the Field swap, in AR and EN: set to HUG on this page so the note text no longer spills. Same check is worth doing on RFQ New/Settings forms later.
- Prototype: 34 + 48 EN links remapped to EN twins (0 cross-language), language switch on all 60 frames, flows PO / Receiving · AR/EN · 1440/768.
- Audits on 60 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.

## Marketplace + checkout AR (2026-12-10)
- Page Marketplace 3:10. Sections: Browse 83:57, Product 87:1981, Checkout 89:2417, States 90:3979.
- Frames 1440 / 768: All products 84:929 / 92:4625 · Near-expiry deals 86:927 / 92:5625 · Bought before 86:2389 / 92:6275 · Product (nitrile gloves M) 87:1983 / 93:6111 · Cart 89:2419 / 93:6707 · Checkout 90:2818 / 93:7124 · Order placed 90:3538 / 93:7515 · Loading 90:3981 · Empty 90:4150 · Error 90:4304.
- Tabs «كل المنتجات» / «عروض قرب الانتهاء» / «اشتريتها قبل». Header: Cart · 3 (primary) + Request prices (Outline); at 768 the cart becomes the round header button.
- All products: Service Card grid (4 × 2 at 1440, 2 per row at 768), start price + stock + delivery, assistant tip. Deals: Offer Cards (gold = offers only) with batch expiry («التشغيلة تنتهي 10/1448 · بعد 3 أشهر»). Bought before: last order / last price vs best price now (أرخص الحين / نفس السعر / أغلى الحين).
- Product: offers table full width (5 providers: batch + expiry, delivery Hijri date, highlight badge, price); below it two equal-height cards: market & your stock (avg price, sold, available; your stock, daily use, days left + assistant tip) and the buy box (chosen offer, quantity Field, totals 4,480.00 + 672.00 VAT = 5,152.00, Add to cart / Request prices for a larger quantity). 768: 3-column offers table (provider + delivery, highlight, price), cards stacked.
- Cart: Cart Item Type=Product grouped by provider (Gulf Medical Depot: gloves 200 + masks 100 = 6,330.00; Al Waha: gauze 50 = 1,700.00), provider subtotal per card, Info alert «طلبك بيطلع في أمرين شراء». Order Summary: subtotal 8,030.00, delivery free, VAT 15% 1,204.50, total 9,234.50; coupon hidden; CTA «كمّل الطلب».
- Checkout: delivery branch (Select) + Hijri deliver-by (Date Field) + note (Textarea); payment Radio Cards, text only, no logos: 30-day terms (credit limit, 42,000.00 available, selected) · mada or credit card · bank transfer. Success alert: auto-approved because the total is under 20,000 SAR. Summary lists the two providers; CTA «أكّد الطلب وأنشئ أوامر الشراء».
- Order placed: 2 new POs (PO-1448-131 Gulf Medical 7,279.50; PO-1448-132 Al Waha 1,955.00; total 9,234.50 on 30-day terms). PO ids sit on their own caption line under the amount (bidi-safe). «تابع أوامر الشراء» primary, «كمّل التسوق» Outline. Crumb «طلبك انرسل» (no formal «تم»).
- States: Loading (skeleton grid), Empty (search «قفازات لاتكس XL», action Request prices), Error (Destructive alert + Try again, skeleton grid).
- Prototype: 55 links (tabs, cart buttons, every Add to cart → cart, gloves card / Bought-before row → product, crumbs, cart → checkout → order placed, keep shopping, states). Flows Market · AR · 1440 / 768. Cross-page targets (Request prices → RFQ, Track purchase orders → PO page) can't be linked in Figma.
- DS gaps to raise in the Nabdi DS chat: Offer Card RTL badge is pinned with a MIN (left) constraint, so it clips when the card stretches (cards kept at native 296); Service Card has no spacer to pin price + CTA to the bottom (titles kept to one line so cards stay equal); no Product Card in the DS (Service Card used); Order Summary secure note mentions Apple Pay (rewritten per screen).
- Audits on 17 frames: text overflow 0, no frame or section overlaps.

## Marketplace + checkout EN (2026-12-10)
- 17 EN frames via conv-en (page 3:10), each EN row under its AR rows (AR 1440 → AR 768 → EN 1440 → EN 768 per section).
- Frames 1440 / 768: All products 95:7247 / 95:11405 · Deals 95:9031 / 95:12640 · Bought before 95:10283 / 95:13621 · Product 95:14460 / 95:15475 · Cart 95:16257 / 95:18698 · Checkout 95:17162 / 95:19368 · Order placed 95:17995 / 95:19997 · Loading 95:20504 · Empty 95:21321 · Error 95:22134.
- Post-fixes: Field controls re-swapped (8: branch Select, Hijri Date Field, note Textarea at HUG, quantity Input); Order placed actions primary last (right); product cells / titles left-aligned (14); dict gained «عرض» → "Offer".
- Order Summary: after conversion its lines showed the component's default labels (Subtotal / Offer discount / Coupon NABDI10) with our translated label in the value slot. The conversion matches texts by layer name and the summary's label layers are named after the default copy. Set the 4 EN summaries directly (cart: subtotal, delivery free, VAT; checkout: two providers, delivery, VAT). Watch for this whenever a DS composite names text layers after its default copy.
- EN fit: Bought before provider names shortened in EN ("Al Shifa Medical", "Al Dawaa Pharmacy").
- Prototype: 79 links remapped to EN twins (0 cross-language), language switch on all 34 frames, flows Market · AR/EN · 1440/768.
- Audits on 34 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.

## My listings AR (2026-12-10)
- Page My listings 3:11. Sections: Main 98:57, Detail 99:1832, States 100:5585.
- Frames 1440 / 768: Active 98:59 / 103:4933 · Paused & drafts 98:1409 / 103:5998 · Ended 98:2216 / 103:6665 · Gauze listing 99:1834 / 103:7327 · New listing sheet 100:3308 / 103:7983 · Edit listing sheet 105:7602 / 105:8018 · Pause dialog 100:4994 / 103:7892 · Published toast 100:3617 · Loading 100:5587 · Empty 100:5722 · Error 100:5857.
- Tabs «نشطة» / «موقوفة ومسودات» / «انتهت». Stats: listed value now 24,860, sales last 30 days 9,420 (+18%), profit on sales 1,240 (13.2%), views 1,329.
- Columns: product + code · batch, sold («90 من 180 انباعت» / left), views + last sale (Hijri), listing status, price per box. Statuses: جديد, عرض قرب الانتهاء (gold Offer badge, it is a deal), يخلص قريب, نشط; مسودة, موقوف, موقوف تلقائي (fell below safety stock); انباعت كلها, انتهت صلاحيتها, انشالت.
- Data follows the Smart assistant frames: alcohol swabs 380 × 17.50 (the assistant's accepted listing, +2,090 expected), gauze near-expiry at 18.40 (cost 19.00 → −0.60 per box, vs −3,420 if it expires), bandages 17.00, gauze roll B-2608-0129 24.00, thermometer 45.00, cannula B-2607-0381 72.00.
- Gauze listing detail: 4 stats (listed 180, sold 90, views 412, result so far −54.00); batches in FEFO order (B-2609-0233 sells first, then B-2609-0251); equal-height P&L card (1,656.00 − 1,710.00 = −54.00 + why alert) and price vs market card (median 23.00, next cheapest 22.40, lowest allowed 15.20 + assistant alert); recent sales (3 orders, 40 + 30 + 20 = 90). Header Edit listing (primary) + Pause listing (Outline); at 768 the header drops Pause, so an Outline Pause button sits at the end of the page.
- New listing sheet (End side): product, batch (earliest expiry, sells first), listed qty + price (Input Group Currency, suggested range in words), minimum order, delivery, summary (6,650.00 − 4,560.00 = +2,090.00), assistant Info alert; footer Save draft / List on the market → toast «انعرضت 380 علبة مسحات كحولية بالسوق» with «شوف العرض». Edit sheet: same form for the gauze listing, Warning-free Info alert explaining the below-cost price; Cancel / Save changes.
- Pause dialog: listing, left, earliest expiry, open orders + Warning alert (assistant reminds after a week); Cancel / Pause listing → Paused tab.
- Bidi: batch values put the Arabic first («تنتهي 03/1449 · B-2611-0457»).
- Prototype: 60 links (tabs, New listing from every list + empty state, gauze row → detail, edit/pause, sheet publish/draft/close, dialog confirm/cancel/close, toast action, states). Flows Listings · AR · 1440 / 768.
- Audits on 18 frames: text overflow 0, no frame or section overlaps, no formal «تم», scrims/sheets fitted to frame height.
- DS note: Input Group has no State property (Type / Size / Dir only).

## My listings EN (2026-12-10)
- 18 EN frames via conv-en (page 3:11), rows per section: AR 1440 → AR 768 → EN 1440 → EN 768.
- Frames 1440 / 768: Active 106:8534 / 106:12368 · Paused & drafts 106:10228 / 106:13511 · Ended 106:11275 / 106:14318 · Gauze listing 106:15171 / 106:21201 · New listing 106:16256 / 106:23005 · Edit listing 106:19957 / 106:24100 · Pause dialog 106:18820 / 106:22077 · Published toast 106:17611 · Loading 106:25136 · Empty 106:25847 · Error 106:26564.
- Post-fixes: 24 Field controls re-swapped (Select / Input / Input Group Currency); sheets moved to the right edge and fitted to frame height; footer primary last (6); scrim / overlay / toast on top; product cells left-aligned (24); 3 sale dates missing from the dict set by hand (29 / 25 / 22 Jumada II 1448).
- EN fit: views cell second line "Sold 29 Jum. II 1448" (was "Last sale 29 Jumada II 1448"), stat caption "vs 3,420 at expiry", sales column "Before VAT". Currency value set to foreground (it rendered in the placeholder grey) on all 8 price fields.
- Prototype: 64 links remapped to EN twins (0 cross-language), language switch on all 36 frames, flows Listings · AR/EN · 1440/768.
- Audits on 36 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.

## Sales orders AR (2026-12-10)
- Page Sales orders 3:12. Sections: Main 108:57, Detail 110:1753, States 112:4049.
- Frames 1440 / 768: New 109:1773 / 113:6932 · In progress 109:2749 / 113:7545 · Completed 109:3559 / 113:8214 · SO-1448-074 detail 110:1755 / 113:8876 · Decline dialog 111:2893 / 113:9337 · Ship sheet 111:3103 / 113:9439 · Accepted toast 111:3068 · Shipped toast 111:3410 · Loading 112:4051 · Empty 112:4195 · Error 112:4343.
- Tabs «جديدة» / «قيد التنفيذ» / «مكتملة». Stats: new 2 (1 has 2 hours left), in progress 5 (1 ready to ship), sales last 30 days 9,420 (+18%), average time to accept 1.8 hours (target under 4). Sidebar badge = 2 new orders.
- Columns at 1440: buyer + order id, products (count · boxes / names), date (received or accepted / needed by, Hijri), order status, total with VAT. At 768: buyer + id, status, total.
- Statuses: بانتظار قبولك (Warning), باقي ساعتين للرد (Destructive), جاهز للشحن (Primary), قيد التجهيز (Secondary), في الطريق (Info), انسلّم (Success), مرفوض (Outline).
- Detail SO-1448-074 (Al Shifa Medical Complex): Warning alert «رد قبل الساعة 1:40 م اليوم»; items table with the reserved batch per line (alcohol swabs 60 boxes B-2611-0457 «متوفر»; sterile gauze 30 boxes B-2609-0233 «تنباع أول», the near-expiry listing); three equal-height cards: buyer (Outline «راسل المشتري»), delivery & payment (Al Malaz branch, by 4 Rajab 1448, from Al Nakheel, own driver, 30-day terms), amount & profit (1,602.00 + 240.30 VAT = 1,842.30; batch cost 1,290.00; expected profit +312.00). Header Accept (primary) + Decline (Outline); at 768 the header drops Decline, so an Accept / Decline row sits at the end of the page and the table drops the actions, sell-order and quantity columns (quantity moves into the product line).
- Decline dialog: buyer, order, amount + required reason Select («الكمية المطلوبة ما تكفي», the buyer sees it); Cancel / Destructive «ارفض الطلب» → New tab.
- Accept → Accepted toast on In progress (counts move to 1 new / 6 in progress, badge 1): «قبلت طلب مجمع الشفاء الطبي» / batches reserved, prepare before 4 Rajab 1448; «شوف الطلب».
- Ship sheet for SO-1448-070 (ready to ship, gauze roll 24 boxes, B-2608-0129, expires 20 Shaban 1448): shipment number, shipping method (own driver · Fahad Al Anazi), Hijri ship / arrival dates, cartons, note to buyer, Info alert (buyer gets the shipment number by SMS, WhatsApp and email). Cancel / «أكّد الشحن» → Shipped toast «انشحن طلب صيدلية الدواء الأول».
- States: Loading (skeletons), Empty («ما وصلك طلب جديد» + «شوف عروضي»), Error (Destructive alert + Outline «حاول مرة ثانية»).
- Prototype: 49 links (tabs, rows 074 → detail and 070 → ship sheet, accept / decline, dialog and sheet footers + close, toast actions, crumbs, states). Flows Sales · AR · 1440 / 768. Cross-page (not possible in Figma): «راسل المشتري» → Messages, empty «شوف عروضي» → My listings.
- Pagination with 2 pages hides the ellipsis and last-page item.
- Audits on 17 frames: text overflow 0, no frame or section overlaps, no placeholder text, no formal «تم».

## Sales orders EN (2026-12-10)
- 17 EN frames via conv-en (page 3:12), rows per section: AR 1440 → AR 768 → EN 1440 → EN 768.
- Frames 1440 / 768: New 115:7351 / 115:11007 · In progress 115:8827 / 115:11940 · Completed 115:9915 / 115:12788 · SO-1448-074 detail 115:13640 / 115:18904 · Decline dialog 115:14500 / 115:19543 · Ship sheet 115:16549 / 115:20239 · Accepted toast 115:15431 · Shipped toast 115:17794 · Loading 115:21242 · Empty 115:21953 · Error 115:22670.
- Post-fixes: 14 Field controls re-swapped (Input / Select / Hijri Date Field / Textarea); ship sheet on the right edge, fitted to frame height; footer primary last; detail 768 action row Decline → Accept (primary last, right); scrim / overlay / toast on top; product cells left-aligned (16).
- EN fit (date and product columns): "Today 9:40 AM / Due 4 Rajab 1448", "Yesterday 4:30 PM / Due 4 Rajab 1448", "Yesterday 11:20 AM / Arrives 2 Rajab 1448", "Shipped 2 days ago / Arrives today", "Swabs and sterile gauze"; items column "Before VAT".
- Sidebar badge: the EN conversion put the Badge's default "Confirmed" on Sales orders; set back to 2 (1 on the Accepted toast frame).
- Prototype: 49 links remapped to EN twins (0 cross-language), language switch on all 34 frames, flows Sales · AR/EN · 1440/768.
- Audits on 34 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.

## Invoices & payments AR (2026-12-10)
- Page Invoices & payments 3:13. Sections: Main 117:57, Detail 118:1827, States (Loading / Empty / Error).
- Frames 1440 / 768: Sales invoices 117:59 / 120:6628 · Purchase invoices 117:1357 / 120:7634 · Payments 117:2162 / 120:8298 · INV-1448-0318 detail 118:1829 / 120:8958 · Send sheet 119:2940 / 120:9415 · Record dialog (detail) 119:3357 / 120:9560 · Record dialog (list) 119:3630 / 120:9755 · Pay sheet 119:4019 / 120:9697 · Sent toast 119:3236 · Recorded toast 119:3812 · Paid toast 119:4296 · Loading 120:5369 · Empty 120:5519 · Error 120:5671.
- Tabs «فواتير المبيعات» / «فواتير المشتريات» / «المدفوعات». Header: Record payment (primary) + Export statement (Outline). Stats: owed to you by buyers 1,364.40 (2 unpaid), overdue 518.00 (1 invoice, 10 days), you owe providers 14,421.00 (nearest due in 3 days), collected last 30 days 2,178.00 (3 payments).
- Sales invoices follow the Sales orders data: INV-1448-0318 for SO-1448-071 (Al Shifa, 846.40, due 29/07/1448), INV-1448-0297 for SO-1448-055 (Al Riaya, 518.00, 10 days overdue), INV-1448-0312 / 0305 paid (match the completed orders' «انصرفت الفاتورة»).
- Purchase invoices: WH-INV-20931 for PO-1448-125 (Al Waha, the Receiving shipment: 250 gloves × 22.00 + 280 masks × 14.50 + 120 caps × 9.00 = 10,640.00 + 1,596.00 VAT = 12,236.00, due 1/08/1448), NV-77804 (Nova, 2,185.00, due in 3 days), RM-3318 and WH-INV-20544 paid.
- Payments: in (+, success colour) and out (−, bidi-safe) with method and the invoice each one settled.
- Invoice detail (tax invoice): Info alert (reported to ZATCA, QR on the PDF); three equal-height cards seller / buyer / invoice details (VAT numbers, CR, issue / supply / due dates, 30-day terms); invoice lines (sterile gauze 40 × 18.40, batch B-2609-0233, VAT 15%) + totals 736.00 + 110.40 = 846.40; equal-height payment status (balance 846.40 + Outline «ذكّرهم بالدفع») and where-sent cards (WhatsApp sent, email opened, SMS not sent). Header Send invoice (primary) + Record payment (Outline); at 768 a Send / Record row sits at the end and the lines table drops the quantity and VAT columns (quantity moves into the product line).
- Send sheet: channel rows (DS Checkbox + text) WhatsApp ✓, SMS, Email ✓, printed copy; optional message; Info alert (PDF + link, no Nabdi account needed). → Sent toast.
- Record payment dialog (from the detail and from the list header): balance summary, amount (Input Group Currency), method Select, Hijri payment date, reference. → Recorded toast on Sales invoices with INV-1448-0318 now «انسدّت 1/07/1448» and stats updated (owed 518.00, collected 3,024.40 from 4 payments).
- Pay sheet (Purchase invoices row WH-INV-20931): invoice summary, Radio Cards bank transfer (selected) / company mada card (text only, no logos), from-account Select, amount + Hijri date, Info alert (provider notified). Footer «سدّد 12,236.00 ر.س». → Paid toast; row becomes «قيد التحويل», you owe providers 2,185.00.
- States: Loading, Empty («ما عندك فواتير مبيعات للحين» + «شوف طلبات البيع»), Error.
- Prototype: 71 links. Flows Invoices · AR · 1440 / 768. Not wired: Export statement (file download), Payments rows (no payment detail screen), empty-state «شوف طلبات البيع» (cross-page).
- Audits on 22 frames: text overflow 0, no frame or section overlaps, no formal «تم», equal-height card rows.

## Invoices & payments EN (2026-12-10)
- 22 EN frames via conv-en (page 3:13), rows per section: AR 1440 → AR 768 → EN 1440 → EN 768. Flows Invoices · AR/EN · 1440/768.
- Post-fixes: 24 Field controls re-swapped (Input Group Currency with foreground value / Select / Hijri Date Field / Input / Textarea); sheets on the right edge, fitted to frame height; footer primary last; detail 768 action row Record → Send (primary last, right); toasts bottom-right; product and title cells left-aligned (50).
- EN fit: Table Row cells are instance sublayers (width locked at 120), so the amount cells on Purchase invoices and Payments tables use padding 0 / 4 to fit "SAR 12,236.00" and "−SAR 3,450.00"; buyer and seller names in the detail cards without the branch (it is in the address line); printed-copy description wraps.
- «قيد التحويل» badge (missing from the dict) set to "Transfer in progress".
- Prototype: 71 links remapped to EN twins (0 cross-language), language switch on all 44 frames.
- Audits on 44 frames: no Arabic in EN, text overflow 0, no frame or section overlaps.
- Cross-module fix: conv-en mirrored the pagination Next arrow but left Previous pointing right in English. Previous now uses arrow-left-2 in every EN frame: Stock 12, Smart assistant 4, RFQ 6, Compare prices 2, Purchase orders 4, Receiving 3, Marketplace 6, My listings 7, Sales orders 8, Invoices 12 (64 buttons). The «Confirmed» sidebar badge issue only affected Sales orders (fixed earlier).

## Reports AR (2026-12-10)
- Page Reports 3:14. Sections: Main 130:57, Detail 131:2488, States.
- Frames 1440 / 768: Profit & loss 130:59 / 132:4865 · Stock ageing 130:1484 / 132:5935 · Expiry losses 130:2413 / 132:6664 · Gauze by batch 131:2490 / 132:7387 · Export dialog 131:3260 / 132:7935 · Exported toast 131:3499 · Loading 132:3595 · Empty 132:3751 · Error 132:3902.
- Tabs «الربح والخسارة» / «عمر المخزون» / «خسائر الانتهاء». Header Export report (primary). Filter: product/batch search, grouping (by product / oldest first / last 6 months), branch, period (last 6 months).
- Each tab: 4 stats, a DS Chart Card Bar (top 5, axis in SAR thousand) + Chart Card Donut side by side (equal height), and a table.
  - P&L: sales 52,380, cost 44,910, gross profit 7,470 (14.3%), expiry losses 1,860. Bar profit by product (gloves 1,707 · swabs 1,435 · masks 1,272 · gauze 992 · bandages 815); donut by category 43 / 26 / 24 / 7%. Table: product, sales and cost, sold (boxes · batches), margin badge (≥12% Success, 10–12% Secondary, <10% Warning), profit.
  - Stock ageing: stock value 1,284,000 (matches the Dashboard donut), average age 64 days, older than 6 months 98,000 (7.6%), 14 slow-moving. Bar top 5 slow movers; donut by age 40 / 34 / 18 / 8%. Table: product, batch + received date, age + last sale, movement badge (راكد / بطيء), value at cost.
  - Expiry losses: losses 1,860 (980 + 460 + 420), saved with near-expiry deals 3,366 (gauze: −54 instead of −3,420, matches My listings), expiring within 90 days 21,640, losses 3.6% of sales. Bar top 5 expiring; donut Rajab 18 / Shaban 37 / Ramadan 45% (3 slices, 4th hidden). Table: product, batch + expiry, quantity + unit cost, what happened (انتهت / انباعت بخصم), loss.
- Detail «ربح وخسارة شاش معقم مقاس 10 سم» (row GZ-10-100 from P&L and from Expiry losses): 4 stats (390 boxes, 8,402.00, 7,410.00, +992.00 / 11.8%), Info alert on B-2609-0233 (sold at 18.40, saved 3,366), per-batch table B-2602-0071 +310 · B-2604-0112 +480 · B-2606-0188 +256 · B-2609-0233 −54 (gold Offer badge, it is a deal) · B-2609-0251 in stock 0.00, then equal-height Period summary + How profit is calculated cards.
- Export dialog: report Select, format Radio Cards (formal A4 PDF selected / Excel), Hijri from–to dates, branch; Cancel / «صدّر» → toast «جهز التقرير» (6-page PDF, copy by email).
- States: Loading (stats + chart skeletons), Empty («ما فيه أرقام لهالفترة» + «شوف آخر 6 أشهر»), Error.
- Chart notes: Chart Card bar positions are locked instance transforms, so data was picked to match the component's 5 default bar heights (ratios checked); axis labels in thousands to stay inside the chart; donut slices set with arcData. Chart Cards cloned into vertical stacks lose FILL height → fixed 440 / 384 at 768.
- Prototype: 44 links. Flows Reports · AR · 1440 / 768.
- Audits on 14 frames: text overflow 0, no frame or section overlaps, no formal «تم», scrims fitted, no collapsed charts.

## Reports EN (2026-12-10)
- Page 3:14: 14 English frames (1440 + 768) next to the Arabic ones, 28 frames in total. All 44 links point to the English twins, the language switch is wired on every frame, and there are 4 flows (AR/EN × 1440/768).
- conv-en fixes:
  - Donut legends: switching to the English variant swapped values and labels and lost the percentages. Restored from the Arabic frames, and the slice arcs copied over.
  - The 1440 chart rows collapsed to 50 px: fixed at 460.
  - The Previous arrow is swapped to arrow-left-2.
  - The Formal PDF radio card comes first.
  - Export fields are Select and Hijri Date.
- Copy:
  - Short bar labels (BP, Gloves, Tape, Temp, Bags, Spatula).
  - "Gauze batch sold on a deal", "Discounted", "At 18.40, was 23.00".
  - Amount cells use padding 0/4.
- Also fixed in Arabic:
  - The Expiry losses filter had a second «آخر 6 أشهر»; it is now the sort «الأكبر خسارة» / "Biggest loss first".
  - On the gauze detail, the Period summary card cut off its Profit row; the spacer is fixed so the cards hug their content at equal height.
- Audit: no overlaps, no overflow, no Arabic in the English frames, no «تم».

## Providers AR (2026-12-13)
- Page Providers 3:15. Sections: Main 140:57, Detail 141:3706, Invite 143:5671, States 143:7444. 17 frames.
- Frames 1440 / 768: I buy from 140:59 / 140:2975 · They buy from me 140:1364 / 140:3820 · Nabdi directory 140:2171 / 140:4486 · Al Waha 141:3708 / 142:4621 · Rate dialog 141:4533 / 142:5293 · Rated toast 141:4751 · Invite sheet 143:5673 / 143:5889 · Invite sent toast 143:5854 · Loading 143:7446 · Empty 143:7583 · Error 143:7720.
- Tabs «أشتري منهم» / «يشترون مني» / «دليل نبضي». Header: Invite a provider (primary) + Export list (Outline). Rating shown as "★ 4.7" text with the star in `warning` (amber), the same as Compare prices; never gold.
  - I buy from: 12 providers (2 preferred), purchases 68,940 (61% from two), 91% on time (58 shipments), your average rating ★ 4.4. Rows: Al Waha 21,920 (★ 4.7, 93%, Preferred) · Gulf Medical Depot 21,480 (★ 4.6, 94%, Preferred) · Nova 7,210 (★ 4.3, Active) · Al Riaya Trading 6,450 (★ 3.9, 71%, Under watch).
  - They buy from me: 18 buyers, sales 52,380 (matches Reports), 11 repeat buyers, 22 days average time to pay vs 30-day terms. Al Riaya Dispensary is a late payer (the 518.00 overdue invoice from Invoices).
  - Nabdi directory: 214 providers, 63 cover your products, 188 verified, 41 near you. Made-up names: Al Mada Medical Supplies, Hayat Pharma Distribution, Al Salam Specialist Hospital (sells surplus), Al Aman Medical Devices (verification in review).
- Al Waha profile: Verified + Preferred badges, last dealing today; stats 14 POs · 21,920 · 93% on time (13 of 14) · ★ 4.7 from 41 businesses. Order history table: PO-1448-125 (12,236.00, invoice WH-INV-20931 unpaid, «قيّمه الحين») · 109 (5,060) · 097 (1,644) · 088 (2,980, one day late, ★ 3). The four sum to 21,920. Equal-height cards: About (CR, VAT, warehouses, delivery, terms, contact) and Rating breakdown (on time 4.8, batch quality and shelf life 4.7, prices 4.4, response 4.9).
- Rate dialog: 4 criteria with 5 library star icons each (amber selected, muted unselected), optional note Textarea, «اعرض تقييمي باسم منشأتي» checkbox; Cancel / «أرسل التقييم» → toast «وصل تقييمك», row badge → ★ 4.8 Success.
- Invite sheet (reuses the Invoices send sheet): business name, contact mobile, email (Input fields), channels WhatsApp ✓ / SMS / Email ✓ (never app-only), optional message, Info alert (no account needed, 14-day link) → toast «انرسلت الدعوة».
- States: Loading, Empty («ما اشتريت من أي مزوّد للحين» + browse directory), Error.
- Prototype: 50 links, flows Providers · AR · 1440 / 768. Not wireable here (cross-page): «اطلب أسعار منهم» → RFQ New, «راسلهم» → no messaging module yet.
- Audit (17 frames): text overflow 0, frame/section overlaps 0, no formal «تم», scrims and sheets fitted.

## Providers EN (2026-12-13)
- Page 3:15: 17 English frames (1440 + 768) next to the Arabic ones, 34 in total. 50 links remapped to the English twins (none cross language), language switch on all 34 frames, 4 flows (AR/EN × 1440/768).
- Post-fixes:
  - The invite fields are Input and the notes are Textarea.
  - The sheet sits on the right edge; footer primary last; toasts bottom-right.
  - The Previous arrow is swapped (14 buttons); the Tags row and the checkbox row are left-aligned.
- Conversion repairs:
  - 64 two-line cells lost their small grey second line (Caption, muted-foreground); restored.
  - Ratings turned fully amber after the text swap; now only the ★ is amber.
- EN copy: column headers "Purchases" / "6-month sales", "Invoice overdue / 10 days · SAR 518.00", "Sell your products", "CR and licence checked", "From 41 buyers", "Surplus stock", "Monitors and cannulas", badge "In review" (dictionary updated). Amount cells padding 0/4.
- Audit: no overlaps, no overflow, no Arabic in the English frames.

## Settings · Arabic (page 3:16)
- Frames (1440 / 768):
  - Company 147:60 / 147:1261
  - Branches 147:2030 / 147:2657
  - Users & roles 147:3136 / 147:3846
  - Payment & VAT 147:4397 / 147:5100
  - Assistant thresholds 147:5663 / 147:6380
- Overlays:
  - Invite user sheet: 148:4560 at 1440, 148:4887 at 768.
  - Invite sent toast 148:4752.
  - Settings saved toast 148:4831.
- States: Loading 148:5069 · Error 148:5166.
- Layout: at 1440, a settings nav card (5 Sidebar Items) sits next to the panel. At 768 a "Section" Select replaces the nav.
- Gaps filled:
  - Company: Al Rayhan Medical Pharmacy, CR / VAT numbers, short national address, purchasing email, switches for logo printing and Hijri-first documents.
  - Branches: 3 branches. Al Malaz is "buy only", with selling on Nabdi off. A per-branch modules card notes that turning a module off breaks nothing (modular rule).
  - Users: 12 users. The list shows job titles instead of emails, so the column fits. 1 invite is pending. Roles card lists 5 roles.
  - Payment & VAT: 15% VAT, e-invoice QR, payment methods as text only (bank transfer, mada / credit card, 30-day terms up to SAR 20,000), collection IBAN, invoice prefix INV-1448- (LRM-wrapped).
  - Assistant thresholds: the shortfall formula in an Info alert.
    - Stock: cover 30 d, lead time 3 d, safety stock 7 d.
    - Expiry and prices: 90-day expiry window, 8% minimum margin, 25% maximum discount.
    - Approvals: auto-approve POs under SAR 20,000; the assistant drafts listings; near-expiry alerts go by notification, email and WhatsApp.
  - Invite sheet: invite sent by WhatsApp + email (never app-only).
- Prototype: 70 links.
  - Nav between sections at 1440; breadcrumb goes back to Company.
  - The 768 Section select cycles through the sections.
  - Invite flow: sheet → toast (1440) or back to Users (768).
  - Save on Assistant thresholds → Saved toast.
  - Error state: Try again → Company.
  - Flows: "Settings · AR · 1440" and "Settings · AR · 768".
- Not wired: "Add branch" (no branch sheet designed). Cancel and the other Save buttons don't navigate, because a link to the same frame isn't allowed.
- Audit: no overlaps, no overflow, no clipped frames, no «تم».

## Settings · English (page 3:16)
- 16 English frames, ids 151:6349 … 151:19777: 5 sections × 1440/768, invite sheet ×2, invite and saved toasts, loading, error. The page now has 32 frames.
- Prototype: 70 links per language, plus the language switch on all 32 frames. Flows: "Settings · EN · 1440" and "Settings · EN · 768".
- Conversion repairs:
  - Field types swapped back:
    - Select: business type, city, branch, role, the 768 "Section" field.
    - Phone input group: contact mobile.
    - Currency input group: auto-approve limit.
  - In LTR, the primary button is last and right-aligned. The sheet is on the right and the toast at the bottom right.
  - 30 two-line cells got back their grey caption second line.
- EN copy fixes (the table columns are fixed inside the row instances and can't be widened):
  - Last sign-in on two lines: Today / 9:12 AM, Yesterday / 4:15 PM, Not yet / signed in.
  - Role lines shortened: "Receiving and batches", "Invoices and reports".
  - "Procurement manager" in the users table became "Purchasing lead".
  - The branch table shows "Al Nakheel" / "Riyadh" instead of "Al Nakheel branch" / "Riyadh · Al Nakheel".
  - Subtitle reads "SAR 1,284,000".
  - Padding of the first column set to 8/0. Dictionary updated.
- Both languages: the contact mobile now shows a real number (55 418 7721) instead of the grey placeholder.
- Audit: no overlaps, no overflow, no Arabic in the English frames, no clipped frames.

## Notifications & Help · Arabic (page 3:17)
- Sections:
  - Notifications · Main 154:57
  - Help · Main 156:2908
  - Overlays 157:4677
  - States 159:6699
- 23 frames:
  - **Notifications (4 tabs × 1440/768):** All 155:2900/155:3652, Orders 155:4202/155:4773, Stock & expiry 155:5256/155:5823, Payments 155:6302/155:6869.
  - **Help centre:** 156:2910 / 156:3733.
  - **Article:** 156:4303 / 156:4824.
  - **Overlays:**
    - Notification settings sheet 158:5067 / 158:6582
    - Settings saved toast 158:5419
    - All read + toast 158:5575
    - Ticket sheet 158:6083 / 158:6910
    - Ticket sent toast 158:6441
  - **States:** Loading 159:6701, Empty 159:6933, Error 159:7444, Help no results 159:7686.
- Gaps filled:
  - **Notifications:** 9 notifications grouped Today / Yesterday / This week, 5 of them new (matches the sidebar count of 5). They cover:
    - PO shipped, new sales order, quote on an RFQ;
    - batch near expiry (FEFO), assistant reorder, low stock at Al Olaya;
    - payment received, invoice 10 days overdue, provider invoice due.
  - **Channels card:** in-app always on, WhatsApp 0554187721 for urgent only, SMS off, email daily summary at 8 AM, quiet hours 10 PM–7 AM. Equal height with the list.
  - **Notification settings sheet:**
    - switches for 4 types;
    - channels as cards (in-app, WhatsApp, SMS, Email);
    - email summary Select;
    - quiet hours switch.
  - **Help centre:**
    - search with popular chips;
    - 6 topic cards, equal height;
    - top questions in the library Accordion;
    - Nabdi team contact: WhatsApp 0533 210 400, phone 920 001 234, support@nabdisupply.sa, Sunday–Thursday 8 AM–10 PM;
    - My tickets: TCK-0142 in progress, TCK-0137 resolved.
  - **Article:** how the assistant works out the suggested quantity. It has 4 steps, the formula and a worked example (900 − 740 = 160), a feedback row, related articles and the Help Bar.
  - **Ticket sheet:** topic, order number, description, attachment, and reply channels (WhatsApp + email, never app-only).
  - **Wording:** the page uses «الإشعارات» to match the sidebar label. The pharmacy WhatsApp number now matches the Settings contact mobile.
- Prototype: 103 links, 4 flows.
  - Tabs.
  - Notification settings (header and card) → sheet → saved toast.
  - Mark all as read → read state with no badges and the sidebar count hidden.
  - Sidebar switches between Notifications and Help.
  - Open ticket (header and contact card) → sheet → ticket sent toast.
  - Topic «المخزون والمساعد الذكي» → article; Help Bar → ticket sheet; search → no results.
  - Error → Try again.
- Not wired:
  - Notification rows: their targets are on other pages, and Figma can't link across pages.
  - The other 5 topics (one sample article only).
  - Mark all as read at 768.
- Audit: no overlaps, no overflow, no clipped frames, no «تم».

## Notifications & Help · English (page 3:17)
- 23 English frames, ids 161:7935 … 161:26178, mirroring every Arabic frame. The page now has 46 frames.
- Prototype:
  - 103 links per language.
  - The language switch on all 46 frames.
  - 8 flows: Notifications and Help × AR/EN × 1440/768.
- Conversion repairs:
  - Topic and Email summary swapped back to Select, and "What's the problem?" to Textarea.
  - In LTR: sheets on the right, primary buttons last, toasts at the bottom right.
  - Left-aligned: notification times and New badges (right column); topic icons, popular chips, the attach button and the feedback row.
  - The sidebar Notifications count showed the badge's default "Confirmed" after the Dir swap; set back to 5 on 10 frames.
  - Topic cards made equal height again per row in both languages, with the count pinned to the bottom.
- Audit: no overlaps, no overflow, no Arabic in the English frames, no clipped frames.

## Compact page top · all pages (2026-12-14, user request)
- User: remove the page headlines everywhere and put the page CTAs on the same row as the segmented tabs; only the Dashboard home keeps a header, made smaller.
- Done on all 15 module pages (3:3–3:17), AR + EN, 1440 + 768, every screen, dialog, sheet, toast and state frame. 488 «Page header» instances removed; none left.
- Rule applied:
  - The page name lives only in the header breadcrumb (last crumb); the breadcrumbs already carried it (detail pages show the record, e.g. `PO-1448-125`).
  - Page CTAs move into a «Page actions» group at the end of the «Tabs row» (tabs at the start). Order left→right in both languages: other row buttons (Export, Repeat a past order, List a product…) · Secondary (Outline) · Primary. So the primary sits next to the tabs in Arabic (rightmost of the group) and last in English.
  - No tabs → an actions-only «Page actions» row at the end side (left in AR, right in EN), 104 such rows (detail pages, Settings sections, Compare, dialogs over them).
  - No tabs and no actions → nothing; the content starts right under the header.
  - 768: the round primary icon button moves with the others (same row as the tabs).
  - Dashboard (18 frames): the «لوحة التحكم» title + description block becomes a one-line «Greeting» row: greeting in AR/Title (EN/Title), date in Body sm muted, on the start side («صباح الخير يا ريم، عندك 3 قرارات تنتظرك اليوم» · «1 رجب 1448 هـ»). The CTAs (طلب تسعير جديد, رفع قائمة نواقص, Repeat a past order) sit on the tabs row like every other page.
  - The page description lines (e.g. detail meta «أنشأته ريم العتيبي من السوق…») are dropped with the title.
- Prototype links on the moved buttons kept (186 before = 186 after; buttons cloned with their reactions).
- Script: `compact-top` text node 192:2 on _Scripts (`await eval(t.characters)(page,opts)`).

## v1.3 gaps · Wave 1 Edit product · Arabic (2026-12-15)
- Brief `D:\INetwork\Nabdi\Design Tasks\DESIGN_CHAT_NABDI_SUPPLY_V1_3_GAPS.md`. Wave 0 answers (user agreed to all suggestions): Edit product sheet gets a «منتج جديد» mode (Products top + Empty state, drawn in Wave 3); Excel import adds batches to existing products only (unknown code = error row «المنتج غير موجود، أضفه أول»); template expiry column accepts Hijri or Gregorian; Dashboard › Purchasing badge «قريباً: إعادة طلب تلقائي عبر NabdiTech» is removed (code).
- Section «Stock · Edit product» 202:17599 on Stock 3:4 (below States, no overlaps):
  - Edit 1440 202:17602 (sheet 202:17679) · Edit 768 202:18426 (sheet 202:18505)
  - Field errors 1440 202:18946 (name required, code used by «شاش معقم 10×10 سم (100)» NS-GZE-1010, pack size 0 → «لازم يكون 1 أو أكثر»)
  - Saving 1440 202:19564 (primary Loading «نحفظ…»)
  - Saved toast 1440 202:20802 / 768 202:20971 («حفظنا تعديلات المنتج» + product name)
  - Products row ⋯ menu 1440 202:21071 (شوف المنتج · أضف تشغيلة · اطلب تسعير · عدّل المنتج)
- Sheet (End, 400, like Add batch): groups (heading outside, Form / Group card + Separators): الاسم والتصنيف (Name AR, Name EN, Category Select) · الأكواد (Product code LTR unique; other codes = Input + Outline «أضف» + removable Filter Chips NG-M-100, 6281100457310 + note) · الوحدة والتعبئة (Unit Select, Pack size 100 «قطعة في العلبة», Carton 10 «علبة في الكرتون») · إعادة الطلب (lead time 14, reorder point 900) · read-only «أرقام المساعد» (42 / 39 boxes, +12.4%, «يحسبها المساعد من مبيعاتك، وما تنعدّل يدوي.»). Footer «إلغاء» Outline + «احفظ التعديلات».
- Patched approved frame 43:8190 (Product 768): «Page end actions» row with Outline «عدّل المنتج» (secondary goes to the page end below lg).
- Links: product 1440 «عدّل المنتج» → Edit 1440; product 768 → Edit 768; Close/Cancel → product page; Save → Saving → (0.8 s) toast → (3 s) product page; 768 Save → toast 768; Products Row 1 ⋯ → row menu (view / add batch / edit wired; «اطلب تسعير» goes to RFQ on another page = code only).
- Kit: `edit-product-kit` text node 202:2 on _Scripts (`await eval(t.characters)(L,frame,{errors:{name,code,pack},saving})`).
- DS change (user, same day): Calendar header month + year Selects in the DS file (see DS state.json). Needs a DS library publish + accept in Supply.

## v1.3 gaps · Wave 1 Edit product · English (2026-12-15)
- AR approved. EN row under the AR rows in section 202:17599 (same layout, +dy): Edit 1440 205:21347 · Edit 768 205:22823 · Errors 205:23976 · Saving 205:25333 · Saved toast 1440 205:26686 / 768 205:27788 · Products row menu 205:28688. 37 strings added to en-dict (26:2).
- Patched approved EN Product 768 43:23251 with «Page end actions» (Outline «Edit product», end side).
- Links: 65 cloned reactions remapped AR → EN by frame name; EN Product 1440 43:22141 «Edit product» → 205:21347, EN Product 768 → 205:22823, EN Products 43:12991 Row 1 ⋯ → 205:28688.
- conv-en gotchas (new): it reverses the frame's own children, so absolute overlays (Scrim, Sheet, Toast, menu) drop under the page → re-append them on top and move them to the end side (sheet x = W−400, toast x = W−24−360, menu under the ⋯); it mirrors «Page actions»/«Footer» so the primary lands first → move Primary last; it translates the «Name in Arabic» field value → put the Arabic name back (right-aligned); Field Dir swap turned the Category/Unit Select controls into Inputs (known) → re-swap to Select LTR Filled; dictionary maps «الاتجاه» to "Direction" → "Trend" here. conv-en hard-codes page 3:3 → call it with `.replace("p.id==='3:3'","p.id==='3:4'")`.

## v1.3 gaps · Wave 2 Upload Excel · Arabic (2026-12-15)
- Section «Stock · Upload Excel» 208:25145 on Stock 3:4 (below Edit product, no overlaps). Rows 1640 apart from y 320; 1440 at x 120, 768 at x 1720. Every frame = clone of Products (31:60 / 41:6627) + a Dialog (cloned from Write-off dialog 40:4612, title «ارفع ملف Excel») over the Scrim (cloned from 40:4419, resized to the full frame).
- New DS components used (DS file, published): File Upload (key b45e2ebd…) and File Row (key 84defd9a…).
- Frames (1440 / 768):
  - 1 Pick 208:25149 / 208:25402: template card «نزّل النموذج», dropzone «اسحب الملف هنا أو اختره من جهازك» · «Excel ‏(.xlsx) أو CSV · لين 5 ميقا» · «اختر ملف», columns note «كود المنتج · رقم التشغيلة · الفرع · الكمية · تكلفة الوحدة · سعر البيع · تاريخ الانتهاء» + rules (expiry Hijri or Gregorian «1449/03/15 أو 2027/09/10»; batches for existing products only). Footer «إلغاء» + disabled «تحقق من الملف».
  - 2 Uploading 209:26328 / 209:26918: File Row Uploading «stock-rajab-1448.xlsx» «نقرا الملف… 60% · 48 ك.ب»; primary Loading «نتحقق من الملف…».
  - 3 File error 209:26600 (wrong type: «هالنوع ما ينفع. ارفع ملف Excel أو CSV», .pdf) / 209:26766 (too big: «الملف أكبر من 5 ميقا. قسّمه لملفين أو احذف الأعمدة الزايدة», 7.8 ميقا).
  - 4 Columns mismatch 209:27059 / 209:27214: Alert Destructive «أعمدة الملف ما تطابق النموذج» (missing سعر البيع + تاريخ الانتهاء); primary «ارفع ملف ثاني».
  - 5 Check · some errors 209:30762 / 209:30979: stats 24 ready · 7 errors · 22 new batches · 2 products not found; error list (row no. · reason · value), «نزّل الصفوف اللي فيها أخطاء»; footer «ارفع ملف ثاني» + «استورد الصفوف السليمة (24)».
  - 6 Check · all fine 209:31176 / 209:31319: 31/0/29/0, Alert Success «كل الصفوف سليمة», primary «استورد 31 صف».
  - 7 Check · nothing importable 209:31460 / 209:31658: 0/31/0/18, Alert «ما فيه صف يصلح للاستيراد», primary «ارفع ملف ثاني».
  - 8 Done = Movements (clone of 36:2163 / 43:7526) 209:35254 / 209:35312: two new rows on top, type Badge Info «إضافة يدوية», ref IMP-1448-003 «من ملف Excel», count 312 → 314; toast «أضفنا 24 تشغيلة» «من stock-rajab-1448.xlsx · تلقاها في الحركات باسم «إضافة يدوية».» at the bottom start side.
  - 768 entry: patched approved Products 768 41:6627 with an Outline ⋯ Icon Button «More actions» 209:35359 between Export and the round +; menu frame 209:35367 (Menu: «ارفع ملف Excel» · «نزّل نموذج الاستيراد»).
- Links: Products 1440 «ارفع ملف Excel» 192:25521 and Empty state 192:25742 → Pick 1440; 768 ⋯ → menu → «ارفع ملف Excel» → Pick 768; Pick «اختر ملف»/dropzone → Uploading → (1.5 s) Check · some errors; File error «اختر ملف»/Retry → Uploading; «ارفع ملف ثاني» and File Row Remove → Pick; Close/«إلغاء» → Products; import buttons → Done → (3 s) Movements.
- Kit: `upload-excel-kit` text node 208:2 on _Scripts (`const K=eval(t.characters)(L)`: dialog, template, columns, drop, row, stats, alert, errors, toast).
- Gotchas: hyphen dates «2027-09-10» render reversed inside Arabic text and Figma ignores LRI/PDI and LRE/PDF → write slash dates; the dropzone Error variant writes its message in the 'Error' layer, not 'Hint'; the cloned Scrim kept the 1440 height in 768 frames → resize it to each frame (constraints MIN/MIN).
- Audit: 17 frames, no overflow, no black fills, no frame or section overlaps.

## v1.3 gaps · Wave 2 Upload Excel · English (2026-12-15)
- AR approved. EN rows under the AR rows in section 208:25145 (same layout, +dy): Pick 212:34974 / 212:36614 · Uploading 212:37801 / 212:41924 · File error 212:39260 / 212:40743 · Columns mismatch 212:43085 / 212:44543 · Some errors 212:45708 / 212:47230 · All fine 212:48443 / 212:49891 · Nothing importable 212:51048 / 212:52551 · Done 212:53764 / 212:54959 · Products 768 ⋯ menu 212:55870. 76 strings added to en-dict (26:2 → 2859 entries); money «X ر.س» → "SAR X".
- Patched approved EN Products 768 43:14387: Outline ⋯ «More actions» between Export list and the round + → menu 212:55870 → «Upload Excel» → Pick 768. Also fixed its product Meta lines (were right-aligned in LTR; same fix on the 768 EN Upload frames).
- Links: 83 reactions remapped by id map + 222 by frame name (AR → EN); EN Products 1440 «Upload Excel» 192:25536 and EN Empty state 192:25775 → Pick 1440.
- Post-fixes after conv-en: Scrim + Dialog/Toast/menu re-appended on top (dialog centred, toast bottom-right, menu under the ⋯, end-aligned); Page actions = Export · (⋯ / Upload Excel) · Primary; Footer Primary last; 768 scrims resized to the frame; pagination Previous/Next icons copied from the approved EN pages.
- Equal heights: dialog «Summary» stat cards fixed to the tallest card in every frame (EN "Products not found" wraps to 2 lines → all 4 cards 102).
- Audit: 34 frames, no Arabic left in EN (except «العربية» switch), no black fills, no clipping, no overlaps.

## v1.3 gaps · Wave 3 Stock document sheet + New product · Arabic (2026-12-15)
- EN Upload Excel approved.
- **Stock document sheet** — section «Stock · Document sheet» 215:44850 (below Upload Excel). Drawn from `src/components/stock/stock-doc-sheet.jsx` + `messages/*/stock.json › movements.doc_proposed`, data from seed `stockDocs.json` / Figma Movements rows. Each frame = Movements (36:2163 / 43:7526) + Scrim + Sheet (End, 400, shell cloned from Edit product sheet), body scrolls, footer «سكّر» (Outline) only.
  - Write-off 215:44852 / 215:44996 «سند إتلاف WO-1448-012» · 1 رجب 1448 · 9:15 ص · النوع إتلاف · الفرع فرع النخيل · سجّله سعد الدوسري · السبب انتهت صلاحيتها · line شاش معقم B-2605-0117 −40 علبة.
  - Adjustment 215:45134 / 215:45272 «سند تعديل جرد ADJ-1448-021» · syringes −2 · السبب جرد شهري.
  - Transfer 215:45410 / 215:45551 «سند تحويل TR-1448-006» · من فرع النخيل · إلى فرع العليا · حصة الزهراني · saline +60 عبوة.
  - Added by hand 215:45692 / 215:45917 «إضافة يدوية IMP-1448-003» · 2 رجب 1448 · 11:05 ص · badge Info «إضافة يدوية» · الفرع «فرع العليا · فرع النخيل» · سجّله ريم العتيبي · no reason row · 7 lines (batch + branch per line), list scrolls.
  - Summary card = Assistant-numbers box (label start, value end, Label sm values); type row first with the movement Badge. Lines: name + «تشغيلة …» · qty (number and unit in separate layers, success/destructive) · Outline sm «شوف المنتج».
  - Decisions for code: the `manual` type shows its own badge «إضافة يدوية» (Info) instead of «استلام» (matches Wave 2 Movements rows); an import document can span branches (branch row lists them, each line shows its branch); type row first in the summary.
  - Links: Movements 1440 rows WO/TR/ADJ and 768 Row 2/5/6 → sheets; Done (Wave 2) «إضافة يدوية» rows → IMP sheet; Close/«سكّر»/Scrim → Movements; IMP line 1 «شوف المنتج» → Product 39:2712 / 43:8190 (others code-only).
- **New product («منتج جديد» mode of the Edit sheet)** — section «Stock · New product» 217:48766:
  - New 1440 217:48768 / 768 217:49643: title «منتج جديد», description «ضيف بيانات المنتج مرة وحدة، وبعدها ضيف تشغيلاته من «أضف تشغيلة» أو من ملف Excel.»; same groups and DS Fields as Edit, all empty with «مثل: …» placeholders (Select «اختر التصنيف» / «اختر الوحدة»); reorder label «نقطة إعادة الطلب (بالوحدة)»; no alias chips; «أرقام المساعد» = note only «المساعد يبدأ يحسب متوسط البيع والاتجاه بعد أول مبيعات لهالمنتج، وما يحتاج منك شي.»; footer «إلغاء» + «أضف المنتج».
  - Field errors 1440 218:50084: name required, code NS-GLV-M100 taken «هالكود مستخدم لمنتج ثاني: قفازات نيتريل مقاس M (100 قطعة)», pack size 0.
  - Added toast 218:50955 / 218:51276 «أضفنا المنتج» «قفازات نيتريل مقاس L (100 قطعة) · ضيف أول تشغيلة له من «أضف تشغيلة».» → (3 s) Products.
  - Entry points: Outline «منتج جديد» (icon additem) added to the shared Stock «Page actions» on all 25 AR 1440 frames (order Export · منتج جديد · ارفع ملف Excel · أضف تشغيلة; Empty state: منتج جديد · ارفع ملف Excel · أضف تشغيلة) → New 1440; 768 ⋯ menu 209:35367 gets «منتج جديد» first → New 768.
- Audit: no overflow, black fills or overlaps; New product rows spaced for the 1783 frames.

## v1.3 gaps · Wave 3 Stock document sheet + New product · English (2026-12-15)
- AR approved. EN rows under the AR rows in each section: Document sheet (215:44850) Write-off 219:52040 / 219:53458 · Adjustment 219:54444 / 219:55681 · Transfer 219:56634 / 219:57874 · Added by hand 219:58830 / 219:60165; New product (217:48766) New 219:61221 / 219:62869 · Field errors 219:64204 · Added toast 219:65834 / 219:67241. 43 strings added to en-dict (2902 entries); units in quantities = "boxes" / "bags".
- Patched: «New product» Outline on all 25 EN 1440 Stock page-action rows (Export list · New product · Upload Excel · Add batch) → 219:61221; EN 768 ⋯ menu 212:55870 «New product» first → 219:62869; EN Movements 43:20038 rows WO/TR/ADJ + 43:21232 Row 2/5/6 + EN Done (Wave 2) «Added by hand» rows → EN doc sheets.
- Post-fixes after conv-en: overlays re-appended on top, sheets on the right (x = W − 400), toasts bottom-right, Footer Primary last, doc footer «Close» end-aligned, Category/Unit swapped back to Select LTR (Placeholder «Choose a category» / «Choose a unit»; Filled Consumables / Box in Field errors), Arabic-name placeholder kept Arabic and right-aligned, pagination icons and 768 Meta alignment as in Wave 2. 171 reactions remapped AR → EN by frame name.
- Change in both languages (readability): a document line = product (name + «تشغيلة …» / "Batch …", and for imports the branch on its own line) at the start, and an «End» column with the quantity above the Outline sm «شوف المنتج» / "View product" button. Brief tells the code to match.
- Audit: no Arabic left in EN (except the language switch and the Arabic-name placeholder), no black fills, no clipping, no frame or section overlaps.

## v1.6 product images · Wave 1 Marketplace cards · Arabic (2026-12-27)
- DS (dzx4lpdiQ1hhQP6wON2mLX, published): Service Card 36:299 + Offer Card 36:235 `Media=Icon|Image`, Cart Item 37:356 `Thumb=Icon|Image` (Type=Product). Image look = card surface + 1 px border, square image FIT (whole box, never cropped), Service Card media band 160 px (card 452 tall), Offer Card image area 150 px (card 406, badges on top, gold stays on border/badges/CTA), Cart thumb 64 (image 60). Icon variants = fallback for a product with no image. Placeholder asset 175:124 (hash 458a7e87…, from `Design Tasks/assets/supply-product-placeholder.png`, 800 px).
- DS fix in this wave: the Image variants' Title text re-bound to `Title` / `Title (AR)` (binding was lost when the variants were made). New Skeleton variant `Type=Product card` 179:180 (key a92ca61a…): 160 px image block + 3 lines + price/button row, 452 tall = same as an image card.
- Supply Marketplace page 3:10 — new section «Market · v1.6 Images» 230:14683 (y 24688, below States). Copies of the approved AR frames, only the picture swapped:
  - All products 1440 230:14685 / 768 230:16704 — 8 Service Card → Media=Image, RTL; cards 452, rows equal height; frames grew to 1389 / 2349.
  - Deals 1440 230:15299 / 768 230:17203 — 6 Offer Card → Media=Image.
  - Cart 1440 230:15889 / 768 230:17673 — 3 Cart Item → Thumb=Image.
  - Loading 1440 230:16311 — skeleton cards 452 tall (swap to Skeleton Type=Product card after the library publish).
  - Checkout / Order placed: no product pictures (supplier rows only) → unchanged.
- Card data unchanged (names, suppliers, ratings, qty, delivery, prices, CTAs). Links: same reaction counts as the originals; tab/cart/loading links repointed to the v1.6 copies, cards still → Product 87:1983 / 93:6111 (repointed in Wave 2).
- Audit: no overflow, no black fills (only the Nabdi logo clip mask, as in the originals), no frame or section overlaps.

## v1.6 product images · Wave 1 Marketplace cards · English (2026-12-27)
- AR approved; library republished (Title binding fix + Skeleton `Type=Product card`). AR cards re-swapped to the published versions (titles now come from `Title (AR)`); AR Loading 230:16311 skeletons → `Type=Product card` (452, 160 image block).
- EN = copies of the approved EN frames (not conv-en: conv-en scrambled the Cart summary rows and drifted from approved strings), only the picture swapped to the LTR Image variants, rows under the AR rows in section 230:14683:
  - All products 1440 234:25208 / 768 234:27662 · Deals 1440 234:25993 / 768 234:28345 · Cart 1440 234:26727 / 768 234:28983 · Loading 1440 234:27205.
- Text identical to the approved EN frames (diff = 0, no Arabic left except the «العربية» switch). Links: 37 reactions repointed to the v1.6 EN copies; cards still → approved EN Product 95:14460 / 95:15475 (Wave 2 repoints).
- Audit: 14 frames, no overflow, no black fills, no frame or section overlaps.

## v1.6 product images · Wave 2 Product pages · Arabic (2026-12-27)
- EN Wave 1 approved.
- Both product pages have no title block (compact page top, name in the breadcrumb), so the image sits in a new product block. Data from the gloves product (Edit sheet 202:17679): «قفازات نيتريل مقاس M (100 قطعة)» · مستهلكات · علبة فيها 100 قطعة · 10 علب في الكرتون · NS-GLV-M100.
- **Marketplace product** — section «Market · v1.6 Product» 237:20441 (page 3:10, y 33456): 1440 237:20443 / 768 237:20696 (copies of 87:1983 / 93:6111).
  - New «Card / Product» = 320 px square image (card surface + border, FIT, whole box) at the start + name (card title) + «مستهلكات · علبة فيها 100 قطعة» + divider + 3 facts from the offers table in the Market-card line style: العروض «5 عروض» · أرخص سعر «22.40 ر.س» · أسرع توصيل «خلال يوم».
  - 1440: card on top of the start column, above «السوق ومخزونك» (the offers table can't share a row with the image: its fixed columns use 668 px). Market card now hugs its content; the Buy card stretches to the column height (719 = 719) with its buttons pinned to the bottom.
  - 768: image 240, beside the name (not above: the card has room, and it saves height), between the offers and the market card (same reading order as 1440).
  - Links: v1.6 All products gloves card → 237:20443 / 237:20696; product page breadcrumb/back → v1.6 All products.
- **Stock product** — section «Stock · v1.6 Product» 237:80825 (page 3:4, y 96858): 1440 237:80831 / 768 237:81057 (copies of 39:2712 / 43:8190).
  - New «Card / Product» strip under the page actions: image 120 (768: 96) at the start + name + «مستهلكات · علبة فيها 100 قطعة · 10 علب في الكرتون» + «الكود NS-GLV-M100» + Outline sm «غيّر الصورة» (icon gallery) at the end → Edit product 202:17602 / 202:18426 (Wave 3 repoints it to the image group).
- Audit: no overflow, no black fills, no frame or section overlaps.

## v1.6 product images · Wave 2 Product pages · English (2026-12-27)
- AR approved. EN = copies of the approved EN product pages + the same product block in LTR order (image at the start = left), rows under the AR rows:
  - Marketplace product (section 237:20441): 1440 238:21200 / 768 238:21704 (from 95:14460 / 95:15475). Name "Nitrile gloves size M (100 pcs)" (EN name from the Edit sheet) · "Consumables · Box of 100 pcs" · Offers "5 offers" · Cheapest price "SAR 22.40" · Fastest delivery "In 1 day". 1440 columns equal (713 = 713).
  - Stock product (section 237:80825): 1440 238:81389 / 768 238:81866 (from 43:22141 / 43:23251). "Consumables · Box of 100 pcs · 10 boxes per carton" · "Code NS-GLV-M100" · Outline sm "Change image" (icon gallery, last = end) → EN Edit product 205:21347 / 205:22823.
- Links: EN v1.6 All products gloves card → 238:21200 / 238:21704; EN product breadcrumb/back → EN v1.6 All products.
- Audit: no Arabic left (except «العربية»), no overflow, no black fills, no frame or section overlaps.

## v1.6 product images · Wave 3 Image upload + table thumbs · Arabic (2026-12-27)
- EN Wave 2 approved.
- DS (published): **Image Preview** 182:633 (Inputs page, under File Row) — Size md 400 / xl 342 × Dir; square thumb (image FIT, card + border) + file name + meta + stacked Outline sm «غيّر» (gallery) / «شيل» (trash). **Table Row** 14:877 gets BOOLEAN `Show thumb` (default off) + 36 px `Thumb` at the start of the main column (Col / Patient). Upload states reuse File Upload 132:503 (Dropzone 1440 / Button 768; Default · Drag over · Error) and File Row 132:504 (Uploading · Error); dropzone/button icon → gallery.
- New first group «صورة المنتج *» (red asterisk = required) in the New / Edit product sheet; the sheet body now hugs its content (frames 1830–2108 tall, scrims match). Copy: «اسحب صورة المنتج هنا أو اخترها من جهازك» · hint «‏JPG أو PNG أو WebP · حتى 5 ميجا · المربعة أوضح» · «اختر صورة» (768 Button «أرفق صورة»).
- Section «Stock · v1.6 Image upload» 241:61038 (page 3:4, y 102058) — New product: 1 empty 241:61040 · 2 drag over «افلت الصورة هنا» 241:61869 · 3 uploading «gloves-l.jpg · نرفع الصورة… 60%» 241:62693 · 4 upload failed «ما انرفعت الصورة، جرّب مرة ثانية» 241:63523 · 5 picked (Image Preview «gloves-l.jpg · JPG · 480 KB») 245:68637 · 6 wrong type «نوع الصورة ما ينفع، ارفع JPG أو PNG أو WebP» 241:64354 · 7 too big «الصورة أكبر من 5 ميجا، صغّرها وجرّب مرة ثانية» 241:65182 · 8 field errors + «ضيف صورة للمنتج» 241:66010 · 768: 10 empty 241:66838 · 11 required 241:67529 · 12 picked 245:69479. Edit product: 13 current image 768 245:70176 · 14 current image 1440 245:70831 (Image Preview «gloves-m.jpg · الصورة الحالية») · 15 image removed 1440 245:71563 · 16 uploading 1440 245:72290 · 17 image removed 768 245:73018.
- Links: «اختر صورة» / dropzone → uploading → (1.5 s) picked; Cancel → empty; failed Retry → uploading, Remove → empty; errors «اختر صورة» → uploading; picked «غيّر» → uploading, «شيل» → empty; Primary «أضف المنتج»: empty → field errors (image required), picked → «أضفنا المنتج» toast 218:50955 / 218:51276. 768 pick → picked (no 768 uploading frame), «شيل» → empty. Edit: «غيّر» → Edit uploading → (1.5 s) current; «شيل» → image removed → «اختر صورة» → Edit uploading; Edit Primary keeps the approved saved-toast link. Stock product «غيّر الصورة» → Edit current image 245:70831 / 245:70176. 205 links in the v1.6 Stock copies remapped (Products / Product / New / Edit → v1.6 copies).
- Table thumbs (rows swapped to the published Table Row, Show thumb on, names unchanged): Stock › Products 244:67570 / 244:68482 (section «Stock · v1.6 Table thumbs» 244:67568, y 111877); «اشتريتها قبل» 244:90270 / 244:90912 (section «Market · v1.6 Bought before» 244:90268, page 3:10, y 38000; Marketplace v1.6 tabs relinked); My listings Active 98:59 → 244:107336 / 103:4933 → 244:108022 (section «Listings · v1.6 Thumbs» 244:107334, page 3:11). 768: product name and meta truncate with an ellipsis (one line) so the thumb fits.
- Audit: no black fills, no frame or section overlaps from v1.6. Pre-existing, unchanged: «اشتريتها قبل» 768 sidebar user chip 11 px past the frame (same in 92:6275); Edit 768 frames clip the 2162-tall product page behind the sheet (same in 202:18426); stray «Input Group» section at 0,0 on My listings.

## v1.6 product images · Wave 3 Image upload + table thumbs · English (2026-12-27)
- AR approved. EN = copies of the approved EN frames (New 219:61221 / 219:62869, Field errors 219:64204, Edit 205:21347 / 205:22823) + the same image group in LTR (heading "Product image *", red asterisk after the label; File Upload / File Row / Image Preview LTR md), rows under the AR rows in section 241:61038 (EN from y 9579):
  - New 1440: empty 247:72733 · drag over 247:73562 · uploading 247:74386 · upload failed 247:75216 · picked 247:76047 · wrong type 247:76889 · too big 247:77717 · field errors 247:78545. New 768: empty 247:79373 · required 247:80064 · picked 247:80760. Edit: current image 768 247:81457 / 1440 247:82112 · image removed 1440 247:82844 · uploading 1440 247:83571 · image removed 768 247:84299.
  - Copy: "Drag the product image here or choose one from your device" · "JPG, PNG or WebP · up to 5 MB · square looks best" · "Choose image" (768 "Attach image") · "Drop the image here" · "Uploading… 60%" · "Upload failed. Try again" · "This image type isn’t supported. Upload a JPG, PNG or WebP" · "The image is over 5 MB. Make it smaller and try again" · "Add a product image" · Image Preview "Change" / "Remove", meta "JPG · 480 KB" / "Current image".
- Table thumbs EN: Stock › Products 247:101829 / 247:102741 · Bought before 247:125421 / 247:126063 · My listings Active 247:126590 / 247:127276 (768 names truncate).
- Links: same flow as AR with EN ids (toasts 219:65834 / 219:67241); 221 links in the EN v1.6 Stock copies remapped (Products / Product / New / Edit → v1.6 EN copies; EN Stock product "Change image" → Edit current image 247:82112 / 247:81457); EN Marketplace v1.6 tabs → Bought before v1.6.
- Audit: no Arabic left except «العربية» and the Arabic-name field (value / placeholder stay Arabic, as approved); no black fills; no frame or section overlaps (Stock thumbs section moved to y 120932). Same pre-existing clipping as AR on Edit 768 and Bought before 768.
