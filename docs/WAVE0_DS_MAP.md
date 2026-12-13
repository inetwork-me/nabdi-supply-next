# Wave 0 map — Nabdi DS components used by Nabdi Supply (read-only survey, 2026-12-13)

Sources read: Supply file `JQwXya61gTBSESpw5yfQRy` (pages 3:3–3:18, a read-only instance walk over every page), DS file `dzx4lpdiQ1hhQP6wON2mLX` (exact node values via read-only plugin reads of each set: sizes, auto-layout, bound variable names, effect and text style names, descriptions), state.json, W1–W4 briefs, nabdi-tokens.css, DESIGN_LOG.md. Screenshots checked: Supply Sidebar 5:2757 and the Dashboard AR 1440 frame 7:72.
Notation: `p T/R/B/L` = padding top/right/bottom/left in px; `g` = gap. Colours are DS variable names (= CSS vars in nabdi-tokens.css). "Figma wins" values are marked **FIGMA**.

---

## 1. Inventory

### 1.1 Totals
- 15 pages walked, about 47,000 instance nodes (icons and nested included). There are about 488 screen frames: each has one Dashboard Header and one Page Header.
- **46 DS sets are used.** 2 are local components (Supply Sidebar, Supply Rail). 4 compositions are detached or local (Sheet, Dialog, card frames, summary boxes).
- How to read the counts:
  - "placed" = an instance put directly on a page frame;
  - "nested" = an instance inside another DS instance, for example a Badge inside a Table Row, or a Select inside a Field;
  - all counts are approximate sums of EN + AR across all pages.

### 1.2 Used sets with the variant values actually used
| Set (DS id) | ≈ count | Variant values used (all others unused) |
|---|---|---|
| Dashboard Header 28:889 | 488 placed | Dir LTR/RTL |
| Page Header 42:240 | 488 placed | Variant Desktop (≈300) / Mobile (≈190); Dir both |
| Breadcrumb 24:218 | 488 nested (in header) | Variant Default only |
| Language Switch 28:796 | 488 nested | Current EN/AR |
| Avatar 14:42 | ≈490 (header) + ≈490 (sidebar user) + 4 placed | Type Initials; Size sm (+ xl ×4 on Settings › Users) |
| Nabdi Logo 14:1372 | ≈490 (sidebar/rail tile) | On dark |
| Sidebar Item 27:225 | ≈4,600 (in Supply Sidebar) + 100 placed (Settings section nav) | State Default/Active; Dir both; Show count true on 4 items |
| Rail Item 27:235 | ≈2,900 (in Supply Rail) | State Default/Active |
| Button 6:2050 | ≈1,300 placed + ≈1,100 nested | Variant Default, Outline, Link (156, assistant "See the math"), Destructive (8), Offer (24 nested in Offer Card); Size sm, default, xl (8, Order Summary Pay); State Default, Disabled (4); Dir both |
| Icon Button 6:2723 | ≈130 placed + ≈2,400 nested | Variant Ghost, Outline, Default; Shape Square, Round (mobile page-header primary); Size sm, default; State Default |
| Badge 8:146 | ≈570 placed + ≈3,300 nested | Variant Primary, Secondary, Success, Warning, Info, Destructive, Outline, Offer, Sale; Style Soft (most) + Solid |
| Tabs 12:237 | ≈370 placed | Style Segmented (page tabs), Pill (Stock and Assistant filter pills); Size default; Show tab 3/4 |
| Tab Trigger 12:110 | ≈1,100 nested | Segmented/Pill; State Default/Active |
| Stat Card 42:387 | ≈900 placed | Trend Up, Neutral (Down unused) |
| Table Row 14:877 | ≈1,600 placed | Type Header/Row; State Default only |
| Filter Bar 42:695 | ≈225 placed | Desktop/Mobile |
| Input Group 10:84 | 33 placed + ≈650 nested | Search (header and filter bar), Currency, Phone (5); Size default |
| Select 10:125 | 76 placed + ≈480 nested | Size default; State Filled only |
| Date Field 10:174 | 12 placed + ≈250 nested | Calendar Hijri; default; Filled |
| Pagination 24:321 | ≈220 placed | Default/Compact |
| Alert 13:74 | ≈240 placed | Default, Info, Success, Warning, Destructive (Offer unused) |
| Field 9:213 | ≈550 placed | Size default; State Default (no Invalid/Disabled used) |
| Label 9:158 | ≈550 nested | Required Yes/No |
| Input 9:126 | ≈100 placed + ≈210 nested | default; Filled, Invalid (8, Receiving short qty) |
| Textarea 9:147 | ≈50 nested | default; Filled |
| Checkbox 11:30 | ≈100 placed + 102 nested | Checked/Unchecked; State Default |
| Radio Card 11:183 (+ Radio 11:43) | 44 placed | Selected Yes/No |
| Choice Row 11:148 (+ Switch 11:68) | 72 placed | Control Switch only; Checked Yes/No. ⚠ The nested Switch is Dir=LTR in all 72, AR frames included |
| Filter Chip 12:318 | 48 placed + 24 nested | Selected Yes/No |
| Separator 14:149 | ≈330 placed | Horizontal |
| Skeleton 13:256 | ≈300 placed | Type Card only |
| Empty 13:291 | ≈28 placed | Dir both |
| Toast 13:209 | ≈40 placed | Tone Success only |
| Chart Card 32:401 | 48 placed | Area (4, Dashboard), Donut (22), Bar (18); Line unused |
| Progress 13:230 | 12 placed (Dashboard) | Value 25 |
| Accordion 22:195 + Accordion Item 22:148 | 10 + 40 | Help centre FAQ |
| Help Bar 100:2256 | 4 | Help article, desktop |
| Booking Stepper 39:585 | 4 instances + detached copies | Horizontal; **relabelled** to RFQ / PO status steps |
| Service Card 36:299 | 32 | used as a **product card** (Marketplace) |
| Offer Card 36:235 | 24 | Marketplace near-expiry deals |
| Price Tag 8:187 | 76 nested | From, Sale, Price; sm, lg |
| Cart Item 37:356 | 12 | Type Product only |
| Order Summary 37:445 | 8 | — |

### 1.3 Local and detached compositions in Supply (code builds them from DS parts)
- **Supply Sidebar 5:2757** (RTL 5:1809, LTR 5:2756): a detached DS Sidebar holding library Sidebar Item instances, 16 modules. See §3.
- **Supply Rail 5:3821** (RTL 5:3289, LTR 5:3820): the 768 rail, built from Rail Items.
- **Sheet:** detached frame, 400 wide (the assistant Math sheet is 480).
  - Panel: `bg-card shadow-lg p-6 gap-6`, border on the inner edge.
  - Header: Title (AR/Title) + description (Body sm muted) + close button (Icon Button Ghost sm, `nabdi-x`).
  - Body: Field instances.
  - Footer: 2 equal-width buttons, Outline + Default.
- **Dialog:** detached frame, 512 (default size): `rounded-xl p-6 gap-5 bg-card border shadow-lg`. Same header and footer as the Sheet. Footer buttons hug their content; the primary can be Destructive.
- **Scrim:** a rectangle `foreground` at layer opacity 0.4. ⚠ The DS token `--overlay` is purple-950 at 0.5; see §4.
- **Cards** (not the DS Card instance): frames `rounded-xl (14) border bg-card shadow-sm p-6 gap-4`.
  - Card header row: titles (Title + Body sm muted) + Outline sm action.
  - Table container inside a card: `rounded-lg (10) border bg-card overflow-hidden`, stacking Table Row instances.
- **Summary boxes** inside sheets and dialogs: `rounded-lg (10) p-3 px-4 gap-2`.
  - Background is `bg-muted`, or `bg-destructive-soft` for losses.
  - Lines: label Body sm muted at the start, value Label at the end; value tinted `text-success` / `text-destructive` when it is a profit or a loss.
- **Two-line table cells:** value + muted Caption underneath. They carry the data the fixed Table Row columns can't hold.
- **Rating:** the text "★ 4.7", with only the ★ in `text-warning` (amber, never gold). The Rate dialog shows 5 star icons per criterion (`star-1`): amber when selected, muted when not.
- **Settings section nav (1440):** a card holding 5 Sidebar Items. At 768 a "Section" Select replaces it.
- **Send / invite channel rows:** a Checkbox + text per channel.

### 1.4 DS sets NOT used in Supply
Not placed anywhere (0 instances): Button Group, Points Chip, Kbd (the ⌘K hint is a frame inside Input Group), Input OTP, Slider, Toggle, Toggle Group, Spinner, Card (as an instance), Avatar Group, Tooltip, Table (full set), Menu Item, Dropdown Menu, Select Content, Command, Combobox, Popover, Hover Card, Dialog and Sheet (detached instead), Alert Dialog, Bottom Sheet, Collapsible, DS Sidebar, Mobile App Bar, Bottom Nav Item, Bottom Nav, Website Header, Calendar Day, Calendar, Calendar Switch, Date Picker, Chart Tooltip, Carousel Dot, Carousel, Scroll Area, Package Card, Doctor Card, Clinic Card, Appointment Card, Time Slot, Day Chip, Time-slot Picker, QR Check-in Card, Prescription Item, Result Item, Section Heading, Website Footer, Assistant FAB.

Still needed in code for behaviour, even though no frame draws them:

| Need | Sets (the spec for each is in §2.6) |
|---|---|
| Overlays | Dialog, Sheet |
| Select menus | Select Content + Menu Item |
| Table-row ⋯ menus | Dropdown Menu |
| Every Date Field opens the picker | Date Picker + Calendar + Calendar Switch |
| Icon-only buttons and rail items | Tooltip |
| ⌘K header search | Command |
| Button `loading` state | Spinner |
| Equal-height card wrapper | Card (styling) |

Everything else in this list can be skipped or kept minimal for Wave 0.

**Library-version lag:** the Supply file's published copies of two sets are older than the DS file:
- Offer Card in Supply has **no Points Chip**, and its Row is 24 high (58 in the DS);
- Filter Bar in Supply has **no view Toggle Group**.

Build to the DS file. Supply pages simply don't show these optional parts.

---

## 2. Per-set spec (from the DS file; LTR shown, RTL mirrors through `dir` unless noted)

### 2.0 Shared conventions
- **Radius:** 6 = `rounded-sm`, 8 = `rounded-md`, 10 = `rounded-lg`, 14 = `rounded-xl`, 16 = `rounded-2xl`, 9999 = `rounded-full`.
- **Effects:**
  - `Shadow/xs` = `shadow-xs`; `Shadow/sm` = `shadow-sm`; `Shadow/md` = `shadow-md`; `Shadow/lg` = `shadow-lg`; `Shadow/brand` = `shadow-brand`.
  - `Focus/Ring` = `0 0 0 3px rgb(138 99 214/.5)` → `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`.
  - `Focus/Ring destructive` = `0 0 0 3px rgb(187 57 46/.25)` → `aria-invalid:ring-destructive/25 aria-invalid:border-destructive`.
- **Disabled:** whole control at `opacity-50`. **Loading:** `opacity-80` + spinner, width +24.
- **Icons:** Iconsax Linear, stroke 1.5. 16 px in controls, 20 in sidebar items and xl sizes; colour = `currentColor`, except where an icon colour is listed below.
- **Text styles:** §5. EN uses `EN/*`; AR uses the matching `AR/*` (same size, taller line-height).

### 2.1 Actions
**Button** (6:2050). Description: *"shadcn Button… sizes sm 32 · default 36 · lg 40 · xl 48. In Arabic button groups the primary sits rightmost."*
- Props: Label / Label (AR), Show icon start (`add`), Show icon end (`arrow-right-2`).
- Sizes:

| Size | Height | Padding x | Gap | Radius | Text style |
|---|---|---|---|---|---|
| sm | 32 | 12 | 6 | md | Label sm |
| default | 36 | 16 | 8 | md | Label sm |
| lg | 40 | 24 | 8 | md | Label sm |
| xl | 48 | 24 | 8 | **lg (10)** | **Label (16)**, icons 20 |

- Variants, as fill / text, with hover:

| Variant | Fill / text | Hover |
|---|---|---|
| default | `bg-primary text-primary-foreground` | `bg-primary/90` |
| gradient | `bg-linear-135 from-gradient-from to-gradient-to shadow-brand` | white 8% overlay |
| secondary | `bg-secondary text-secondary-foreground` | `/90` |
| outline | `bg-card border border-input shadow-xs text-foreground` | `bg-accent text-accent-foreground` |
| ghost | no fill, `text-foreground` | `bg-accent text-accent-foreground` |
| destructive | `bg-destructive text-destructive-foreground` | `/90` |
| link | `text-primary`, px 0 | — |
| offer | `bg-offer text-offer-foreground` | `/90` |

- Focus: `border-ring` + Focus/Ring. Destructive focus uses `border-destructive` + Focus/Ring destructive.
- Supply uses: default, outline, link, destructive, offer · sm / default / xl · Disabled.

**Icon Button** (6:2723)
- Square sizes: sm 32, default 36 (lg 40 / xl 48 exist), `rounded-md`. Round = `rounded-full`. No padding; icon 16.
- Variants match Button. Glass = `bg-white/22` + GLASS (frost 4), not used in Supply.
- States: Hover (same as Button), Focus (ring), Disabled 50%.
- Description: *"Always give it an aria-label / tooltip. Directional icons must mirror in Arabic."*
- Supply uses: Ghost sm (close, collapse, table ⋯), Ghost default (header bell), Outline default (compact pagination, mobile filters), Default Round default (mobile page-header primary).

### 2.2 Badges and prices
**Badge** (8:146): `h-5 (20) px-2 py-0.5 gap-1 rounded-md text-xs` (EN/Label xs 12/16; AR Label xs 12/20 → 24 high in AR). Icon 12 (`tick-circle` default, hidden). The stroke doesn't count in layout. Description: *"Solid for strong status, Soft for tables/lists. Offer only for offers/points; Sale only for discounts."*

| Variant | Solid | Soft |
|---|---|---|
| Primary | `bg-primary text-primary-foreground` | `bg-primary-soft text-primary` |
| Secondary | `bg-secondary text-secondary-foreground` | **`bg-muted border border-border text-muted-foreground`** |
| Outline | `border border-border text-foreground` | same |
| Success / Warning / Info / Destructive | `bg-{tone} text-{tone}-foreground` | `bg-{tone}-soft text-{tone}-soft-foreground` |
| Offer | `bg-offer text-offer-foreground` | `bg-offer-soft text-offer-soft-foreground` |
| Sale | `bg-sale text-sale-foreground` | **`bg-destructive-soft text-destructive-soft-foreground`** |

- Sidebar count = Primary Soft.

**Price Tag** (8:187): horizontal, gap 8, items centred.

| Type | Main text | Extra parts |
|---|---|---|
| Price | Price (16/24 semibold) `text-foreground`; lg = Price lg (24/32 bold, −1%) | — |
| Sale | `text-sale` | old price Body sm `text-muted-foreground line-through` + −% chip (`bg-sale rounded-sm px-1.5 py-0.5`, Label xs `text-sale-foreground`) |
| From | price as in Price | prefix Caption `text-muted-foreground` ("From" / «يبدأ من») |

- Description: *"tabular numbers, SAR / ر.س, number LTR inside Arabic (`<bdi>`)."*

### 2.3 Inputs (all: `bg-card border border-input shadow-xs`, text Body sm, placeholder `text-muted-foreground`)
Description shared by Field, Input, Input Group, Select, Date Field and Textarea: *"Size xl = mobile: h-12, text-base 16, icons 20, px-4, rounded-lg."* Supply uses default only.

| Set | default | lg / xl | States |
|---|---|---|---|
| Input 9:126 | h-9 (36), px-3, gap 2, `rounded-md` | lg h-11 (44) with Body 16 / xl h-12, px-4, `rounded-lg` | Placeholder · Filled (`text-foreground`) · Focus (`border-ring` + ring) · Disabled (`bg-muted opacity-50`) · Invalid (`border-destructive` + destructive ring, `aria-invalid`) |
| Select 10:125 (trigger) | as Input; value + `arrow-down-2` 16 `text-muted-foreground` at the end | xl | Placeholder · Filled · Open (= focus look) · Disabled · Invalid |
| Date Field 10:174 | as Input; value "dd/mm/yyyy" + `calendar-1` 16 muted at the end | xl | Placeholder · Filled · Open; Calendar Hijri (default) / Gregorian |
| Textarea 9:147 | min-h 96 in Figma (desc: `min-h-16`, field-sizing-content), py-2, px-3 | xl min-h 120, py-3, px-4 | as Input |
| Input Group 10:84 | as Input, gap 2 | xl | **no State property** (DS gap) |

Input Group types:
- **Phone:** "🇸🇦 +966" prefix (`text-foreground`) + 1×20 `bg-border` divider + value. Always LTR.
- **Search:** `search-normal-1` + value + Kbd "⌘K" (`h-[18px] px-1 rounded-sm bg-muted border` with Label xs muted) at the end.
- **Currency:** "SAR" / «ر.س» suffix.
- **Password:** eye toggle.
- **Coupon:** padding-end 4, gold Apply chip (`bg-offer rounded-sm px-2.5 py-1`, Label xs).

**Field** (9:213):
- Layout: vertical, gap 8. Label + Control (36) + Description (Body sm muted).
- Invalid: the error text in `text-destructive` replaces the description.
- Width 320 in the DS; FILL in Supply.
- Description: *"swap the Control for Select, Date Field, Textarea or Input Group."*
- Supply: State Default only. Labels are Required Yes/No.

**Label** (9:158):
- Label sm `text-foreground`, plus a red asterisk `text-destructive` (Label sm) with gap 4.
- In RTL the asterisk comes first in layer order.

### 2.4 Selection
- **Checkbox** (11:30):
  - Box: `size-4 rounded-sm` (6), unchecked `bg-card border-input shadow-xs`.
  - Checked and Indeterminate: `bg-primary border-primary`, check mark in `primary-foreground`.
  - States: Focus = ring; Disabled 50%; Invalid = `border-destructive` (checked + invalid also gets the destructive ring).
- **Radio** (11:43): `size-4 rounded-full bg-card border-input`. On: `border-primary` + primary dot. Focus, Disabled and Invalid as Checkbox.
- **Radio Card** (11:183):
  - Card: `rounded-xl p-4 gap-3`, items centred.
  - Off: `bg-card border border-border`. **Selected: `bg-accent border-[1.5px] border-primary`.**
  - Parts:
    - icon box `size-10 rounded-lg bg-secondary`, holding a 20 px icon in `text-secondary-foreground`;
    - title Label 16 `text-foreground`;
    - description Body sm muted;
    - Radio at the end.
  - Supply uses it text-only (payment methods, formats).
- **Switch** (11:68):
  - Track default `h-5 w-9` (sm `h-4 w-7`), `rounded-full p-0.5`. Off = `bg-input`, On = `bg-primary`.
  - Thumb: `size-4 bg-card shadow-sm`.
  - Has `Dir`: in RTL the Off thumb sits right and the On thumb left (Radix handles this under `dir=rtl`).
- **Choice Row** (11:148):
  - Row with gap 12, height 42.
  - Text column (gap 2): Label sm + description Body sm muted.
  - Checkbox and Radio lead; **Switch trails**. Mirrored in AR.

### 2.5 Tabs and chips
**Tabs (Segmented)** (12:237) — current look, **FIGMA**:
- Track:
  - `rounded-lg (10) p-[3px] gap-1`;
  - fill `#fff` at **55%**;
  - GLASS effect (radius 6) → code `backdrop-blur-md` (≈6–8 px);
  - border 1 px `#fff` at **80%**;
  - drop shadow radius 10 at 8% (`shadow-[0_2px_10px_rgb(46_29_82/0.08)]`);
  - height 37.
- Trigger: `h-[29px] px-3 py-1 rounded-md gap-1.5`, Label sm.
  - Default: `text-foreground`, no fill.
  - **Active: `bg-white/92 border border-white/90 shadow-sm text-primary`.**
  - Disabled: 50%, `text-muted-foreground`.
- Props: Show tab 3 (default on), Show tab 4 (default off); max 4 tabs.
- Supply places the Tabs row aligned to the logical start (right in AR) under the Page Header.
- Description (Tab Trigger): *"Segmented … active label in primary. Underline = module tabs in systems. Pill = mobile/website category filters. Optional icon and count."* Count chip: `h-4 px-1.5 rounded-full bg-muted`, Label xs muted.

**Pill trigger** (used as filter pills on Stock and Assistant): `h-[34px] px-3.5 py-1.5 rounded-full gap-1.5`, Label sm.
- Default: `bg-card border border-border text-muted-foreground`.
- Active: `bg-primary text-primary-foreground` (32 high, no border).

Underline (not used): h-10, px-1, active `border-b-2 border-primary text-primary`.

**Filter Chip** (12:318): `h-[34px] px-3 py-1.5 rounded-full gap-1.5`, Label sm.
- Off: `bg-card border border-border text-foreground`.
- On: `bg-primary-soft border border-primary text-primary` with a `nabdi-check` 14 at the start and an optional `nabdi-x` 14 remove at the end (icons `text-primary`).

### 2.6 Feedback, data and overlays

**Alert** (13:74)
- Box: `rounded-xl px-4 py-3 gap-3`, icon 16 at the start, text column gap 4.
- Text: title Label sm in the tone's soft-foreground; description Body sm `text-muted-foreground`.
- Tones:
  - Default: `bg-card border-border/40`, title `text-foreground`.
  - Info / Success / Warning / Destructive / Offer: `bg-{tone}-soft border border-{tone}/40 text-{tone}-soft-foreground`.
- Icons: `info-circle` (Info, Destructive, Default), `danger` (Warning).
- ⚠ The DS border is at **40% opacity**; Supply instances render it at 100% (§4).

**Toast** (13:209)
- Box: `w-[360px] rounded-xl px-4 py-3.5 gap-3 bg-popover border border-border shadow-lg`.
- Icon: `size-7 rounded-full p-1.5 bg-{tone}-soft`, glyph 16 in `text-{tone}` (`tick-circle` / `info-circle`).
- Text: title Label sm foreground + description **Caption** muted.
- Action: Button Outline sm.
- Description: *"notify.success/info/warning/error; bottom-end desktop, top mobile; 5 s; errors stay."* Supply uses Success only, bottom-start in AR and bottom-end in EN (i.e. logical end).

**Empty** (13:291)
- Layout: `w-[360px] py-8 px-6 gap-3`, centred.
- Icon wrap: `size-12 rounded-full p-3 bg-primary-soft` with a 24 px icon `text-primary`.
- Text: title Title (18/28 semibold) + description Body sm muted.
- Action: Button default. Supply sometimes uses an Outline action instead.

**Progress** (13:230): `h-2 rounded-full bg-primary-soft`, indicator `bg-primary rounded-full`. Fills from the start side.

**Skeleton** (13:256), Card type:
- Card: `rounded-xl border bg-card p-4 gap-2`.
- Blocks: 240×120 `rounded-lg bg-muted`, then 200×12 and 140×12 `rounded-md bg-muted`.
- Line type: two 12 px bars, gap 8. Add `animate-pulse`.
- No Dir variant (gap).

**Avatar** (14:42), Initials: `rounded-full bg-primary-soft text-primary`.

| Size | px | Text style |
|---|---|---|
| xs | 24 | Label xs |
| sm | 32 | Label xs |
| default | 40 | Label sm |
| lg | 56 | Heading 4 |
| xl | 80 | Heading 2 |

- Arabic initials («رع») use the **EN/Label xs** style in Supply.

**Separator** (14:149): 1 px `bg-border`.

**Table Row** (14:877)
- Header: `h-10 bg-muted border-b`; text EN/Label xs (12/16 medium) `text-muted-foreground`.
- Row: `h-15 (60) bg-card border-b`.
  - Hover: `bg-muted/50`. Selected: `bg-accent`.
- Cells: `px-3 gap-2.5`, items centred.
- Example DS columns: Select (checkbox, 44), Patient (avatar + name Label sm + MRN Caption muted), Doctor Body sm, Date Body sm, Status Badge soft, Amount **Price** (16 semibold), Actions (Icon Button ghost sm `more`).
- In Supply the columns are fixed-width instance sublayers, so long EN values wrap or use 2 lines. Code should use a flexible table.
- Description: *"Numbers, dates and MRNs stay LTR. Row ⋯ opens the row menu. Below md, tables become stacked list cards."*

**Accordion Item** (22:148)
- Item: `border-b border-border`.
- Trigger: `py-4 gap-4`, question Label (16/24) `text-foreground` + `arrow-down-2` 16 muted that rotates 180° when open.
- Content: Body sm muted, `pb-4`.
- Accordion (22:195): `type="single" collapsible`, first item open.

**Dialog** (20:436)
- Box: `rounded-xl p-6 gap-5 bg-card border shadow-lg`. Widths sm 400 / default 512 / lg 720.
- Header: gap 4, text gap 1.5 (Title + Body sm muted), close Icon Button Ghost sm `nabdi-x`.
- Body: gap 4.
- Footer: gap 2. Secondary Outline + primary; LTR end-aligned; RTL primary rightmost.

**Sheet** (21:482)
- Panel: `w-[400px] h-full p-6 gap-6 bg-card shadow-lg`, border on the inner edge only (`border-s` for End/LTR).
- Side End = right in LTR, left in RTL.
- Footer: 2 buttons at `flex-1`.

**Date Picker** (31:1388), the Popover layout:
- Box: `w-[356px] rounded-xl p-3 gap-2 bg-popover border shadow-md`.
- Calendar Switch: `bg-muted rounded-md p-[3px] gap-1`; active segment `bg-card rounded-sm shadow-xs`; "هجري / ميلادي".
- Calendar: Hijri, 44 px day cells, week starts Sunday.
- Readout: Caption muted.
- Footer: Outline sm "Today" / «اليوم».

**Select Content** (17:446) and **Menu Item** (17:232)
- Content: `rounded-md p-1 bg-popover border shadow-md`, same width as the trigger.
- Item: `h-8 px-2 py-1.5 rounded-sm gap-2`, Body sm `text-popover-foreground`.
  - Highlighted: `bg-accent text-accent-foreground`.
  - Selected: `nabdi-check` at the end.
  - Destructive item: `text-destructive`, highlighted `bg-destructive-soft`.

**Tooltip** (14:158): bubble `rounded-md px-3 py-1.5 bg-foreground`, Caption `text-background`, with an arrow.

**Card** (14:146): `rounded-xl border bg-card shadow-sm p-6 gap-6` (p-4 on mobile). Header: titles + CardAction (Outline sm). Footer: primary rightmost. The Supply cards in use have gap 16.

### 2.7 Shell and navigation
- **Breadcrumb** (24:218):
  - Layout: gap 1.5. Links Body sm `text-muted-foreground` (hover foreground); current page Label sm `text-foreground`, `aria-current`.
  - Separator `arrow-right-2` 14 muted, flipped in RTL (Supply AR uses `arrow-left-2`).
  - Hidden below md.
- **Pagination** (24:321):
  - Default: gap 1. Prev/Next = Button Outline sm with `arrow-left-2` / `arrow-right-2`.
  - Page cells: `size-9 rounded-md`, Label sm. Active: `bg-primary-soft border border-primary text-primary`. Ellipsis = `more` muted.
  - Compact: gap 3, two Icon Button Outline default + "Page 2 of 10" (Body sm muted).
  - Arrows point outward in both languages.
  - With 2 pages the ellipsis and the last page are hidden.
- **Language Switch** (28:796):
  - Box: `h-[38–42] px-3 py-2 gap-1.5 rounded-md bg-card border border-input shadow-xs`.
  - Icon: `global` 16 muted.
  - Text: the *other* language in its own script ("English" EN/Label sm, or «العربية» AR/Label sm) with a `lang` attribute.
- **Sidebar Item** (27:225):
  - Box: `h-10 px-3 gap-3 rounded-md`. Icon 20 `text-muted-foreground`; label Body sm `text-sidebar-foreground`.
  - Hover: `bg-sidebar-accent/60`.
  - **Active: `bg-sidebar-accent`, label Label sm (medium) `text-sidebar-accent-foreground`**; the description says the icon is `text-sidebar-primary`.
  - Count: Badge Primary Soft at the logical end.
- **Rail Item** (27:235): `size-10 rounded-md`, icon 20 muted. Hover `bg-sidebar-accent/60`; active `bg-sidebar-accent`. Tooltip on the logical end side; `aria-label`.
- **Dashboard Header** (28:889):
  - Bar: `h-16 px-6 gap-3 bg-card border-b`, sticky.
  - DS order (LTR): Toggle sidebar (Ghost default `sidebar-left`) · 1×20 divider · Breadcrumb · spacer · Search (Input Group Search, w-280) · Language Switch · Notifications (Ghost default `notification` + 8 px `bg-destructive` dot with a 2 px `card` ring) · Account Avatar sm.
  - Supply usage: §3.3.
- **Page Header** (42:240):
  - Desktop: vertical, gap 2. DS row: Titles (Heading 2 30/36 + description Body 16 muted) and Actions (gap 2: Outline default + Default with an `add` icon); primary rightmost.
  - Mobile: Heading 3 (24/32), description Body, a single round Icon Button Default 36 (`add`, primary-foreground icon).
  - Supply has the breadcrumb in the Dashboard Header, not in the Page Header: the Page Header instance shows only the Row (titles + actions).

### 2.8 Page patterns and widgets
**Stat Card** (42:387)
- Card: `rounded-xl border bg-card shadow-sm p-5 gap-2`, height 166.
- Top row: label Body sm muted + icon tile `size-9 rounded-md bg-primary-soft` with an 18 px icon `text-primary` at the end.
- Value: **Heading 2** foreground, Latin digits.
- Delta row (gap 2): Badge Soft (Up = Success; Neutral = Secondary-soft, i.e. muted + border) + Caption muted "vs last week".
- Description: *"Badge tone follows MEANING not direction… 4 per row desktop, 2 tablet."*
- Supply: 3 or 4 per row at 1440, 2×2 at 768, gap 24 / 16.

**Chart Card** (32:401)
- Card: `rounded-xl border bg-card shadow-sm p-6 gap-4`.
- Header: titles (Title + Body sm muted) + trend Badge Success Soft at the end.
- Chart: plot height 220. Grid lines 1 px `border`; axis labels Caption muted.
- Series by type:
  - **Area**: stroke 2 px `chart-1`, fill `chart-1` at **15%**, last-point dot 8 px `chart-1` with a 2 px `card` ring.
  - **Bar**: 40 wide `chart-1`.
  - **Donut**: ring 200, slices `chart-1…4`, centre total Heading 3 + Caption label; legend column gap 3, items `size-2` dot + label + value.
- Spacer, then Footer: one line Body sm muted.
- Description: *"One chart per card… RTL: XAxis reversed, Y axis on the right… equal height; plot fills card width."*
- Supply: 384 high (spacer hidden), rows at equal height. Area is on the Dashboard only; Bar + Donut pairs on Reports.

**Filter Bar** (42:695)
- Desktop, vertical gap 3:
  - Controls row (gap 2): Search (fills) · Select · Date Field · Select · Reset (Outline default, `refresh`) · [view Toggle Group in the DS; absent in Supply].
  - Active row (gap 2): results Body sm muted · Filter Chips (selected, with remove) · Clear all (Outline sm).
- Mobile: Search + Filters Icon Button Outline default (`filter`, `aria-label` with the count); a chips scroller with an edge-fade mask.
- Supply widths at 1440: Search 428, Select 180, Date 200, Select 160, Reset 120. ⚠ Supply repurposes the Date slot for non-date filters ("يوصل خلال 3 أيام").

**Help Bar** (100:2256)
- Box: `w-[358px] h-16 rounded-2xl p-3 ps-4 gap-3`.
- Fill **`#fff` at 85%** + GLASS (8) + `border-white/80` + shadow radius 24 at 14%.
- Contents: Nouf orb 40 (radial gradient, 2 px `card` stroke, inner shadow) + Title Label + Subtitle Caption muted + `arrow-right-2` 20 muted (flips).

**Booking Stepper** (39:585), Horizontal:
- Steps: vertical, gap 1.5 — marker `size-8 rounded-full` + label Body sm.
- Connectors: 2 px `bg-primary` (done) or `bg-border` (upcoming).
- Marker states:
  - done: `bg-primary` + `nabdi-check` primary-foreground;
  - current: `bg-primary-soft border-2 border-primary`, number Label sm primary, label Label sm foreground;
  - upcoming: `bg-card border` + number muted, label muted.
- Compact: "Step 3 of 5" + current label + Progress.
- Supply relabels it to 5 RFQ states (مسودة / مرسل / وصلت عروض / ترسية / مغلق) and 5 PO stages (اعتماد · قبول المزوّد · تجهيز · شحن · استلام) → in code make it a generic `<Stepper steps current>`.

**Service Card** (36:299), used by Supply as the product card:
- Card: `w-[296] (262 in Supply grid) rounded-xl border bg-card shadow-sm p-5 gap-3`.
- Parts:
  - icon tile `size-11 rounded-lg bg-primary-soft` with a 22 px icon in primary;
  - Title (18/28);
  - description Body sm muted, 2-line clamp;
  - meta row (gap 4), each item a 16 px muted icon + Body sm muted;
  - spacer;
  - bottom row: Price Tag From + Button Default sm.
- Hover: `shadow-md border-primary/40`; focus ring offset 2.

**Offer Card** (36:235)
- Card: `w-[296] rounded-xl border border-offer bg-card shadow-sm`, no padding.
- Image area: 150 high `bg-offer-soft` with a 56 px `magic-star` icon in offer-soft-foreground. Badges: Offer Solid at the start, Sale Solid at the end.
- Body: `p-4 gap-2` — Title, provider Body sm muted, Price Tag Sale sm (+ Points Chip in the DS), meta (`clock` + date Body sm muted).
- Spacer, then Footer `px-4 pb-4`: Button Offer default, full width.

**Cart Item** (37:356), Product type:
- Card: `rounded-xl border bg-card p-4 gap-4`.
- Thumb: `size-16 rounded-lg bg-primary-soft` with a 29 px icon in primary.
- Info: Label title + Body sm muted meta + quantity stepper (− n +, 104×32; keeps that order in both directions).
- End column: Price Tag + Ghost sm `trash`.

**Order Summary** (37:445)
- Card: `w-[380] rounded-xl border bg-card shadow-sm p-6 gap-4`.
- Title: Title.
- Lines (gap 2.5): label Body sm muted / value Label sm foreground. Discount values use `text-destructive` with "−".
- Separator, then Total row: Title + Price Tag lg.
- Coupon: Input Group Coupon.
- Pay: Button Default xl, full width, with a `lock` icon.
- Secure note: Caption muted (mentions Apple Pay → Supply rewrites it per screen).

---

## 3. Supply Sidebar, Rail, header and the 768 behaviour

### 3.1 Supply Sidebar (1440), 5:2757
**Container:** `w-64 (256) p-3 gap-4 bg-sidebar`, a 1 px `sidebar-border` on the inner edge, full height. Vertical layout:

**Header** (`flex items-center gap-2 p-2`), in logical order:
1. **Nabdi tile:** `w-11 h-8 (44×32) rounded-md bg-primary`, holding the Nabdi Logo On dark at 34×14.
2. **Provider tile:** `size-8 rounded-md bg-primary-soft`, holding `hospital` 20 (the hospital/provider logo goes here).
3. **Name block:** vertical, gap 0.5, fills the row.
   - Provider name: EN/Label sm `text-foreground`, one line, truncate.
   - Branch: Caption `text-muted-foreground`, one line, truncate.
   - Copy: AR «صيدلية الريحان» / «فرع النخيل»; EN "Al Rayhan" / "Al Nakheel".
4. **Collapse button:** Icon Button Ghost sm (32), `sidebar-left`, mirrored in RTL. `aria-label`: "Collapse sidebar".

There is no "Powered by Nabdi" row (removed; Nabdi is the first tile).

**Groups:** vertical, gap 0.5 (2 px).
- Group label: `h-7 px-3 py-1.5`, Caption `text-muted-foreground`.
- Items: Sidebar Item, full width, h-10.

| Group (EN / AR) | Item EN | Item AR | Icon (Iconsax) | Count in mocks |
|---|---|---|---|---|
| Overview / الرئيسية | Dashboard | لوحة التحكم | element-3 | — |
| | Smart assistant | المساعد الذكي | magic-star | 6 |
| Buying / الشراء | Marketplace | السوق | shop | — |
| | RFQ | طلبات التسعير | clipboard-text | 3 |
| | Compare prices | مقارنة الأسعار | arrow-swap-horizontal | — |
| | Purchase orders | أوامر الشراء | task | — |
| | Receiving & returns | الاستلام والمرتجعات | truck | — |
| Selling / البيع | My listings | منتجاتي المعروضة | tag | — |
| | Sales orders | طلبات البيع | bag-2 | 2 |
| Stock / المخزون | Stock | المخزون | box | — |
| Finance / المالية | Invoices & payments | الفواتير والمدفوعات | receipt-2 | — |
| | Reports | التقارير | chart | — |
| Network / الشبكة | Providers | المزوّدون | building-3 | — |
| System / النظام | Notifications | الإشعارات | notification | 5 (hidden after "mark all read") |
| | Settings | الإعدادات | setting-2 | — |
| | Help | المساعدة | message-question | — |

- Count = Badge Primary Soft at the logical end (left in AR). Counts per page: Sales orders 1 on the Accepted toast frame; Notifications hidden on the "all read" frame.
- The active item follows the page (State=Active). Item layer name = the English module name.

**Spacer:** grows to fill the height.

**Footer user card:** `rounded-md border border-sidebar-border p-2 gap-2.5`, items centred, 54 high.
- Avatar Initials sm (32, `bg-primary-soft text-primary`): "RO" / «رع».
- Name column: name Label sm foreground ("Reem Al Otaibi" / «ريم العتيبي») + role Caption muted ("Procurement manager" / «مديرة المشتريات»).
- `more` 16 at the end (account menu trigger).

### 3.2 Supply Rail (768), 5:3821
- Container: `w-16 (64) p-3 gap-4 bg-sidebar`, inner-edge `sidebar-border`, items centred.
- Header: vertical, gap 2, `py-2`, stacked:
  1. Nabdi tile `w-10 h-8 rounded-md bg-primary` (logo 32×13);
  2. provider tile `size-8 rounded-md bg-primary-soft` (`hospital` 20);
  3. **Expand** Icon Button Ghost sm (`sidebar-left`, mirrored).
- Groups: same 7 groups, **no labels**, Rail Items 40×40, gap 0.5 inside a group and 16 between groups. No count badges in the rail.
- Footer: Avatar sm only, `py-2`.
- Every rail item needs a Tooltip (logical end side) and an `aria-label` with the module name.

### 3.3 Dashboard Header as used in Supply (1440 and 768)
- Bar: `h-16 px-6 gap-3 bg-card border-b`; 1184 wide at 1440, 704 at 768.
- **Toggle sidebar: removed / hidden** (the sidebar's own Collapse button replaces it). ⚠ The 1×20 **divider is still visible** next to the breadcrumb at the logical start, with nothing before it. Ask the design chat whether to drop it; the current design shows it.
- Order in logical terms (start → end): [divider] · Breadcrumb · spacer · Search · Language Switch · Notifications (bell + unread dot) · Avatar.
- Breadcrumb: «الرئيسية › لوحة التحكم» / "Home › Dashboard" (AR separator `arrow-left-2`). Module pages add a level: Home › Module, or › item on detail pages.
- Search (1440 only, w-280): placeholder «دوّر على منتج، تشغيلة أو طلب» + ⌘K.
- **At 768 the Search is hidden**; the rest stays, including the breadcrumb.
- Language Switch shows "English" on AR pages and «العربية» on EN pages.

### 3.4 Content area and Page Header per breakpoint
| | 1440 | 768 |
|---|---|---|
| Shell | Sidebar 256 + main 1184 | Rail 64 + main 704 |
| Content | `p-8 gap-6` (32 / 24) | `p-6 gap-4`; most grid gaps 16 |
| Page Header | Desktop: Heading 2 title + Body description; actions = Outline default (secondary, icon) + Default (primary, `add` icon); primary rightmost in AR, last (right) in EN | **Mobile variant**: Heading 3 title, description Body, a single round Icon Button Default 36 (primary action, `aria-label`); the secondary action disappears (DESIGN_LOG: "the 768 mobile Page Header holds one round + button") |
| Tabs row | under the Page Header, Segmented, at the logical start | same |
| Layout | — | KPIs 2×2; cards stack; tables drop columns; Pagination Compact; mobile Filter Bar |
| Overlays | Sheet / Dialog | Sheet and Dialog stay (768 is `md`); bottom sheets only below 768, not designed |

---

## 4. Token check (Figma variables vs nabdi-tokens.css)
- **Theme collection (Light/Dark), all 57 variables:** every value matches nabdi-tokens.css (`:root` and `.dark`).
- **Primitives, all 77 colours:** they match `--color-*` exactly (checked one by one).
- **Radius:** sm 6 / md 8 / lg 10 / xl 14 / 2xl 16 / 3xl 24 / full; matches.
- **Spacing:** the Tailwind 4 px scale; matches.
- **Language collection:** `font/sans` Inter | IBM Plex Sans Arabic, `dir` ltr | rtl.
- **Effect styles:** match the `--shadow-*` values in the CSS, plus two extra styles:
  - `Focus/Ring` = 0 0 0 3px #8A63D6 at 50%;
  - `Focus/Ring destructive` = 0 0 0 3px #BB392E at 25%.

Differences, opacity values not in the CSS, and things to note (**FIGMA wins**):
1. **Segmented Tabs (glass):**
   - Track: `#fff` at 0.55 + GLASS radius 6 + 1 px `#fff` at 0.8 + drop shadow radius 10 at 0.08, `rounded-lg p-[3px] gap-1`.
   - Active trigger: `#fff` at 0.92 + 1 px `#fff` at 0.9 + `shadow-sm`, label `text-primary`.
   - These are raw colours, not tokens.
   - Suggested classes: track `bg-white/55 backdrop-blur-md border border-white/80 shadow-[0_2px_10px_rgb(46_29_82/0.08)]`; active `bg-white/92 border border-white/90 shadow-sm text-primary`.
   - Dark mode isn't designed for this glass look.
2. **Chart Card area fill:** `chart-1` at **15%** (layer opacity 0.15). Line stroke 2 px `chart-1`. Confirmed in the DS file.
3. **Alert borders:** the DS uses the tone colour at **40%** (`border-info/40` and so on; Default `border-border/40`). Supply instances show 100% because the consumer file drops paint opacity on bound paints (a known Figma issue). Code: use `/40`.
4. **Scrim:** Supply uses `foreground` at 40% layer opacity (#2E1D52 / 0.4). The token `--overlay` is #2E1D52 / 0.5. Pick one for the design chat; nearest token is `bg-overlay`.
5. **Help Bar:** the DS tint is now **`#fff` at 0.85** (+ GLASS 8, border white/80, shadow radius 24 at 0.14). state.json's older note said 55%.
6. **Hover opacities** (confirmed): Button and Icon Button `/90`, Table Row `bg-muted/50`, sidebar `bg-sidebar-accent/60`.
7. **Secondary Soft badge** = `bg-muted border-border text-muted-foreground`, not secondary. **Sale Soft** = destructive-soft.
8. **Order Summary discounts** use `text-destructive`, not `sale`.
9. Icon Button Glass: tint 22% white + GLASS frost 4. Not used by Supply.

`get_variable_defs` wasn't needed: the full variable collections were read directly through the plugin API, a superset.

---

## 5. Text styles (DS file, 30 styles)
EN = Inter, AR = IBM Plex Sans Arabic. Tracking is 0 for every AR style.

| Style | Weight | Size | EN line-height / tracking | AR line-height | Tailwind (EN) |
|---|---|---|---|---|---|
| Display | Bold | 48 | 56 / −2.5% | 72 | `text-5xl/14 font-bold tracking-[-0.025em]` |
| Heading 1 | Bold | 36 | 40 / −2.5% | 56 | `text-4xl/10 font-bold tracking-tight` |
| Heading 2 | SemiBold | 30 | 36 / −2.5% | 48 | `text-3xl/9 font-semibold tracking-tight` |
| Heading 3 | SemiBold | 24 | 32 / −1.5% | 40 | `text-2xl/8 font-semibold tracking-[-0.015em]` |
| Heading 4 | SemiBold | 20 | 28 / −1% | 32 | `text-xl/7 font-semibold tracking-[-0.01em]` |
| Title | SemiBold | 18 | 28 / 0 | 30 | `text-lg/7 font-semibold` |
| Body lg | Regular | 18 | 28 | 32 | `text-lg/7` |
| Body | Regular | 16 | 24 | 28 | `text-base/6` |
| Body sm | Regular | 14 | 20 | 24 | `text-sm/5` |
| Label | Medium | 16 | 24 | 28 | `text-base/6 font-medium` |
| Label sm | Medium | 14 | 20 | 24 | `text-sm/5 font-medium` |
| Label xs | Medium | 12 | 16 | 20 | `text-xs/4 font-medium` |
| Caption | Regular | 12 | 16 | 20 | `text-xs/4` |
| Price lg | Bold | 24 | 32 / −1% | 36 | `text-2xl/8 font-bold tracking-[-0.01em] tabular-nums` |
| Price | SemiBold | 16 | 24 | 24 | `text-base/6 font-semibold tabular-nums` |

Mapping: under `html[lang=ar]`, swap the line-heights with `ar:` variants or CSS variables, for example `--lh-body-sm: 20px` with AR `24px`. The current CSS only sets `line-height: 1.75` on the AR body, which doesn't give these exact values. Recommendation: define the 15 text styles as `@utility text-{name}` classes with an AR override.

---

## 6. Gaps (for the design chat)
From the DESIGN_LOG "DS gaps" plus this survey:
1. **Sidebar:** the DS Sidebar has 8 fixed items and a "Powered by" footer. Supply needs a config-driven sidebar: group labels, a Nabdi tile + provider tile header, a collapse button, and a user card. A local component stands in today.
2. **Table:** the DS Table has 3 fixed rows and clinic columns, and Table Row columns are fixed-width (they can't be resized in instances). This leads to two-line cells, cell padding hacks (0/4) and shortened EN copy.
   - Needed: a flexible DataTable with a column-width API;
   - a two-line cell pattern (value + Caption muted);
   - row ⋯ menu content.
3. **Tabs** max 4 (Show tab 3/4). Supply merges filters into pill rows to stay within 4.
4. **Skeleton** has no `Dir` variant (blocks stay left in RTL).
5. **Chart Card:** plot shapes are fixed samples (bar heights locked; data was chosen to fit them). Line type is unused. There is no Chart Tooltip in any Supply frame.
6. **Offer Card:**
   - the RTL badge is pinned with a MIN constraint and clips when the card stretches;
   - Supply's published copy lacks the Points Chip (library-version lag).
7. **Service Card** has no spacer pinning price + CTA, so equal-height rows depend on one-line titles. **There is no Product Card**: Service Card stands in (shop icon tile, "Add to cart").
8. **Order Summary** secure note hard-codes Apple Pay; its text layers are named after the default copy, which breaks EN conversion.
9. **Input Group** has no `State` property (no focus, invalid or disabled), and Currency values render in placeholder grey.
10. **Field:**
    - switching Dir resets a swapped Control back to Input;
    - a Textarea inside Field keeps the 36 px height (set to HUG by hand).
11. **Booking Stepper** is relabelled for RFQ and PO status flows → needs a generic status Stepper / timeline set.
12. **Dialog and Sheet** are used detached:
    - there is no 480 Sheet width (assistant Math sheet);
    - the scrim colour differs from the `--overlay` token (§4.4).
13. **Filter Bar** slots are fixed (Search · Select · Date · Select · Reset).
    - Supply puts a non-date filter in the Date Field slot (rule: DS controls only, so this should be a Select);
    - Supply's copy has no view toggle.
14. **Dashboard Header:** with the sidebar toggle removed, an orphan divider remains; the search is hidden at 768.
15. **Mobile (768) Page Header** holds only one round primary, so secondary actions (Edit, Pause, Decline, Record) move to an action row at the page end. There is no DS pattern for that row.
16. **Missing DS patterns** that Supply composes locally:
    - Rating (★ amber text + 5-star input);
    - summary / totals box (muted or destructive-soft);
    - send-channel checkbox rows (SMS · WhatsApp · Email · Printed);
    - a settings vertical section nav in a card;
    - a quantity stepper outside Cart Item.
17. **Choice Row + Switch:** the nested Switch is Dir=LTR in every Supply instance, AR frames included. Confirm the RTL thumb direction; in code, Radix under `dir=rtl` handles it.
18. **Bidi:** documents/IDs (PO-1448-…) need `<bdi>` or an RLM at the start of RTL lines; "N%" and "−760" are LRM-wrapped in Arabic. This needs to be in code helpers (`lib/money.ts`, an id formatter).
19. **Avatar:** Arabic initials use the EN/Label xs style. Confirm whether AR initials should use AR/Label xs.
20. **Not designed** (and out of scope for 1440/768): bottom sheets below 768, the Date Picker opened state in Supply frames, dropdown menu content for row ⋯ and the user card ⋯, and the ⌘K Command dialog. Code falls back to the DS sets in §2.6.

### What wasn't read
- `get_design_context` wasn't used: exact values came from read-only plugin reads of the sets, which give token names directly.
- RTL variants were read only where they differ structurally: Label, Sheet, Dialog, Menu Item, Help Bar, Date Picker, Switch. All other sets mirror the layout with the same values (AR text styles).
- These DS sets weren't opened (unused in Supply): Calendar internals (day-cell states), Dropdown Menu, Command and Combobox.
