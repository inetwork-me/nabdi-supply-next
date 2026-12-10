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
