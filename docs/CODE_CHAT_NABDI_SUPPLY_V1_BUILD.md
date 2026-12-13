# Nabdi Supply · coding brief V1 (design system in code first, then the system in waves)

Written for: the coding chat that builds Nabdi Supply from the approved Figma design.

## 1. Role and goal
You are the **coding** agent for **Nabdi Supply**: a B2B marketplace where Nabdi providers (pharmacies, clinics, hospitals, medical-supply stores) buy from and sell to each other. It includes a rule-based **smart assistant** that recommends what to list, what to reorder, which batch to sell first, and when to drop a near-expiry price.

The full system is designed and approved in Figma: 11 modules on 15 pages, in Arabic (RTL, default) and English, at 1440 and 768.

Your job:
1. Build the **Nabdi Design System in code first** (Wave 0).
2. Build the whole system **only from that design system**, in waves.
3. Run it on localhost.

The design is made in another chat. You never edit Figma.

## 2. Sources of truth
| What | Where | Notes |
|---|---|---|
| **Nabdi Supply design** | https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply | **Read-only.** Use the Figma connector: `create_session` → `get_metadata` / `get_design_context` / `get_screenshot`. Load the `figma:figma-design-to-code` skill before the first `get_design_context`. |
| **Nabdi Design System (Figma)** | https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX/Nabdi-Design-System | **Read-only.** Every component set has `Dir=LTR/RTL`, states and a description of its behaviour. Page and set ids are in `D:\INetwork\Nabdi\Design System\state.json`. |
| **DS coding briefs** | `D:\INetwork\Nabdi\Design System\CODE_CHAT_NABDI_DS_W1.md` … `W4.md` | Per component: Figma node, variants, code file, classes. **Follow them**, with the stack changes in section 3. |
| DS requirements | `D:\INetwork\Nabdi\Design System\REQUIREMENTS.md` | Colours, rules, inventory. Read first. |
| Tokens | `D:\INetwork\Nabdi\Design System\nabdi-tokens.css` | Tailwind v4 `@theme` + shadcn `:root` / `.dark` vars. Use it as `src/styles/globals.css`. |
| Fonts | `D:\INetwork\Hillal ahmr\fonts\` | Inter-Variable.ttf (EN) and IBMPlexSansArabic Regular / Medium / SemiBold / Bold (AR). Self-host with `@font-face`. |
| Logo | `D:\INetwork\Hillal ahmr\brand\` | nabdi-logo-mark-on-light.svg / on-dark.svg. |
| **Design log** | `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web\docs\DESIGN_LOG.md` | **Every module's sections and frame ids**, the data used, the gaps that were filled, DS gaps, and the "DS changes to mirror in code" list. Read it fully. |
| Product brief | `D:\INetwork\Nabdi\Design Tasks\DESIGN_CHAT_NABDI_SUPPLY.md` | Section 4 = the assistant's logic. Section 6 = the code phase. |
| Owner blueprint | `C:\Users\MIRO\Downloads\Nabdi_Supply_Blueprint_AR_Pro.pdf` | Business background: PO states, supplier score, returns. **Figma wins** if they differ. |

**Figma wins** over every document. If a token, size or copy in a doc differs from Figma, follow Figma and list the difference in your report.

## 3. Stack (Next.js, the user's decision 2026-12-13)
- **Next.js 16, App Router**, with `src/` and React Server Components where they fit.
- **Language:** JavaScript (`.jsx` / `.js`), as the product brief set it. **Confirm with the user before scaffolding** whether they want TypeScript instead (see section 10).
- **Styling and components:**
  - Tailwind CSS v4 + shadcn/ui (new-york, `rtl: true`; `"tsx": false` if JavaScript);
  - Radix `DirectionProvider`;
  - `iconsax-reactjs` (variant Linear; no Lucide);
  - Recharts through the shadcn chart wrapper.
- **i18n:** next-intl with locales `ar` (default) and `en`, routes `/ar/...` and `/en/...` (`src/app/[locale]/...`). Set `lang` and `dir` on `<html>`. The Language Switch keeps the same page.
- **Fonts:** `next/font/local` with the files in section 2.
- **API and data:**
  - Next.js Route Handlers under `src/app/api/<module>/route.js`;
  - a JSON file store in `data/` with seed data;
  - data logic in `src/lib/server/`, never inside components.
- **Port:** the app runs on **localhost:3300** (`next dev -p 3300`). One `npm run dev` starts everything; no separate API server is needed. If you want a separate API process, ask first.
- **Tests:** Vitest for money, VAT, FEFO, P&L and the assistant engine. Playwright for headless screenshots and click-through checks.
- **Repo:** local `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web`, GitHub remote `origin` = https://github.com/inetwork-me/nabdi-supply-next.git (empty until the user says to push).
  - The local repo already exists, with `docs/DESIGN_LOG.md` and design commits. Scaffold into it; don't clone or create another repo.
  - Never push, pull --rebase over, or force anything to `origin` until the user says so.
  - Keep the repo-local git identity.
- **The W1–W4 DS briefs** were written for Next.js, so follow them directly, with these differences:
  - `.jsx` instead of `.tsx` if the user keeps JavaScript;
  - no shadcn registry: the components live in this repo, under `src/components/ui/` (shadcn base) and `src/components/nabdi/` (Nabdi components and widgets);
  - the showcase route is `/[locale]/ds`.

## 4. Tokens
- Brand:
  - primary `#5B3A8E`;
  - background `#F6F2FC`;
  - foreground `#2E1D52`;
  - ring / gradient-from `#8A63D6`;
  - gradient-to `#4A2E80`.
- **Gold `offer` (#D8AC5F) is for offers and deals only.** `sale` (#E0483A) is for discount badges; `destructive` (red-600) is for errors and destructive actions. Ratings use amber `warning`.
- **Charts never use gold.** chart-1…5 = purple-700, purple-300, blue-500, green-500, neutral-400. Area fills are 15% opacity of chart-1 (DS change, see the design log).
- Radius `--radius: 0.625rem`. Cards are white, `rounded-xl`, with border and `shadow-sm`. Inputs sit on a card fill with `shadow-xs`.
- Arabic: `html[lang=ar]` switches `--font-sans` to IBM Plex Sans Arabic with zero tracking and taller leading.
- Check with `get_variable_defs`. **Figma wins.** Report differences.

## 5. What is designed
### 5a. Design system components (build in Wave 0)
Build every component the Supply pages use, named and varianted **1:1 with the Figma sets**, from the W1–W4 briefs. The Map step lists the exact set the pages use. At least:
- **Actions:** Button (default, gradient, secondary, outline, ghost, destructive, link, offer; sm / default / lg / xl; loading), Icon Button, Button Group.
- **Badges:** Badge (Primary, Secondary, Outline, Success, Warning, Info, Destructive, Offer, Sale × solid/soft), Price Tag.
- **Forms:**
  - Field (Label + control + description / error), Label;
  - Input, Input Group (Currency SAR, Phone +966), Select (+ Select Content), Textarea;
  - **Date Field → the shared Hijri Date Picker** (Calendar + Calendar Switch; Umm al-Qura default, Gregorian second);
  - Checkbox, Radio, Radio Card, Choice Row (Checkbox / Radio / Switch, label + description), Switch, Slider.
- **Navigation within a page:** Tabs + Tab Trigger (Segmented, max 4), Filter Chip, Toggle, Toggle Group.
- **Feedback:**
  - Alert (Info, Success, Warning, Destructive);
  - Toast through one `notify.*` helper (title, description, OK action);
  - Empty, Progress, Spinner, Skeleton.
- **Data display:**
  - Card, Avatar (Initials), Avatar Group, Separator, Tooltip;
  - Table + Table Row (stacked list cards below `md`), Pagination, Stat Card;
  - Chart Card (area, bar, line, donut).
- **Overlays:**
  - Dialog (sm 400 / default 512 / lg 720), Alert Dialog, Sheet (400, full height, side = logical end);
  - Bottom Sheet (below 768 every overlay and menu becomes a Bottom Sheet);
  - Popover, Dropdown Menu + Menu Item, Command / Combobox, Hover Card.
- **Disclosure:** Accordion + Accordion Item, Collapsible.
- **Shells:**
  - Sidebar Item, Rail Item, Dashboard Header (search ⌘K, Language Switch, notifications bell, avatar);
  - Page Header (breadcrumb, title, description, secondary + primary action, tabs row);
  - Breadcrumb, Filter Bar (search, status, branch, date, chips, results count).
- **Widgets:** Offer Card, Cart Item, Order Summary (VAT 15%), Help Bar, Assistant FAB (only if a frame uses it).

**Supply-local components** (Figma page "Components · local" 3:18; Section 5c covers using them in the app shell):
- **Supply Sidebar** 5:2757, Dir=RTL 5:1809 / LTR 5:2756:
  - Sidebar width 256: Nabdi tile → provider tile + name / branch → collapse button.
  - Grouped items: Overview · Buying · Selling · Stock · Finance · Network · System.
  - Count badges; user card at the bottom.
- **Supply Rail** 5:3821 (RTL 5:3289 / LTR 5:3820): the 768 rail, 64 wide.

**Wave 0 output:** a `/[locale]/ds` page showing every component and every state shown in Figma, in AR and EN, plus `design-sync.json` mapping each Figma set → code file.

### 5b. Modules (Figma pages, Wave 2 onwards)
Frame names follow `Module · AR|EN · Screen · 1440|768`; the AR frame is the reference, and the EN twin sits under it. The section and frame ids per module are in **DESIGN_LOG.md**. Confirm them with `get_metadata` on the page.

| Page | Module (route) | Screens designed |
|---|---|---|
| 3:3 | Dashboard `/dashboard` | Tabs Overview · Purchasing · Sales; Loading / Empty / Error |
| 3:4 | Stock `/stock` | Tabs Products · Batches · Near expiry · Movements; Product detail; Add batch sheet; Write-off dialog; states |
| 3:5 | Smart assistant `/assistant` | Recommendations · Product analysis · History; Math ("why") sheet; Edit; Dismiss; Accepted toast; states |
| 3:6 | RFQ `/rfq` | My RFQs · Incoming; RFQ detail; New RFQ page; Send dialog; Submit offer sheet; states |
| 3:7 | Compare prices `/compare` | Awaiting · Awarded; comparison; Award dialog; Awarded toast; states |
| 3:8 | Purchase orders `/purchase-orders` | In progress · Awaiting approval · Completed; PO detail; Approve dialog; toast; states |
| 3:9 | Receiving & returns `/receiving` | Awaiting receipt · Receipts · Returns; Receive page; Confirm dialog; Return sheet; toasts; states |
| 3:10 | Marketplace `/marketplace` | All products · Near-expiry deals · Bought before; Product; Cart; Checkout; Order placed; states |
| 3:11 | My listings `/listings` | Active · Paused & drafts · Ended; Listing detail; New / Edit listing sheet; Pause dialog; toast; states |
| 3:12 | Sales orders `/sales-orders` | New · In progress · Completed; SO detail; Decline dialog; Ship sheet; toasts; states |
| 3:13 | Invoices & payments `/invoices` | Sales invoices · Purchase invoices · Payments; Invoice detail; Send sheet; Record payment dialog; Pay sheet; toasts; states |
| 3:14 | Reports `/reports` | Profit & loss · Stock ageing · Expiry losses; By-batch detail; Export dialog; toast; states |
| 3:15 | Providers `/providers` | I buy from · They buy from me · Nabdi directory; Provider detail; Rate dialog; Invite sheet; toasts; states |
| 3:16 | Settings `/settings/[section]` | Company · Branches · Users & roles · Payment & VAT · Assistant thresholds (side nav at 1440, Section Select at 768); Invite user sheet; toasts; Loading / Error |
| 3:17 | Notifications `/notifications`, Help `/help` | Notifications: tabs All · Orders · Stock & expiry · Payments, Channels card, Notification settings sheet, all-read state. Help: Help centre, article page, Open a ticket sheet, ticket toast, No results. States |

Prototype flows in Figma show the intended navigation; follow them. Figma couldn't link across pages, so some clicks were left unwired there. In code, make them work where the target exists, for example:
- a notification row → its PO, SO, batch or invoice;
- the breadcrumb "Home" → Dashboard;
- an assistant recommendation → a pre-filled new listing.

### 5c. Shell
- **1440:** the Supply Sidebar on the logical start side, the Dashboard Header, then the content.
- **768:** the Supply Rail. The page header drops its secondary action and shows the primary as a round icon button (as in Figma).
- **Below 768** (not designed):
  - keep it usable with DS rules only: rail, stacked table cards, Bottom Sheet overlays;
  - no new layouts;
  - report anything that doesn't fit.

## 6. Behaviour and business rules
- **Data:**
  - Seed the JSON store with the data shown in Figma: same providers, products, batches (e.g. `B-2611-0412`), POs (`PO-1448-0212`), SOs, invoices (`INV-1448-0312`), RFQs, tickets and users (Reem Al Otaibi etc.).
  - Made-up names only, never real brands.
  - Dates: Hijri first, Gregorian second.
- **Money:** stored as integer **halalas**, with one formatting helper (`SAR 1,234.50` / `1,234.50 ر.س`). VAT is 15%.
- **P&L per batch** = (sale price − batch cost) × qty − fees. Roll it up per product, per period and overall.
- **Allocation:** FEFO (first expiry, first out), then FIFO, when selling, listing or receiving returns.
- **Assistant engine:** a pure function with unit tests, following the formula in Settings › Assistant thresholds and the Help article:
  - surplus = stock − (cover days × avg daily sales) − safety stock;
  - list the surplus up to market demand, earliest-expiring batches first;
  - price between batch cost + minimum margin and the market median, with any loss shown;
  - auto-approve POs under the threshold.

  Each recommendation carries: action, quantity, price, P&L effect, confidence, a "why" list, and Accept / Edit / Dismiss.
- **Statuses:** PO states Draft → Approved → Accepted → Preparing → Shipped → Delivered → Closed, as shown in the frames.
- **Modular:** Settings › Branches turns modules on or off per branch. A hidden module or tab disappears from the sidebar and tabs, and **no flow breaks** (open orders carry on). Roles limit modules (Settings › Users & roles).
- **Never app-only:** invoices, invites, tickets and notifications go out by SMS / WhatsApp / Email / print, as each sheet shows. In the local build these are mocked: log them and show the toast.
- **States:** every list has Loading (Skeleton), Empty and Error (+ Try again) as designed. Toasts use the Figma copy.
- **Responsive:** match the 1440 and 768 frames.

## 7. Non-negotiable rules
1. **Use only the design system.** Pages are built only from `src/components/ui` and `src/components/nabdi`, with Tailwind token classes.
   - No one-off styling, no hard-coded colours or pixel values where a token exists.
   - No component that isn't in the DS.
   - **If a page needs something the DS lacks, stop and list it** for the design chat; don't invent it.
2. RTL via logical classes only (`ms-/me-/ps-/pe-/start-/end-`). Never hard-code left/right.
3. Latin digits everywhere. Prices, phone numbers, batch, PO and invoice numbers and times stay LTR inside Arabic (`<bdi>` / `dir="ltr"`). Arabic ranges are written in words.
4. Copy comes **from Figma**, Arabic and English, word for word. The Arabic is Saudi conversational: «تشغيلة» for batch, «الإشعارات», no formal «تم». Don't re-translate.
5. **Arabic button groups:** primary rightmost, then secondary, then ⋯. English: primary last. Outline buttons, never ghost text buttons.
6. **No native inputs.** Every select, date and time uses the DS component; every date is the shared Hijri Date Picker.
7. Gold only for offers. Equal-height cards in a row, with CTAs and prices pinned to the bottom.
8. A focus ring is always visible. Targets are at least 44 px below `md`. Every icon-only button has an `aria-label` (+ Tooltip on desktop).
9. No brand or payment logos as icons (mada, Visa…): text only, as in Figma.

## 8. Waves
Work in waves.
- **After each wave:** report and **wait for the user's OK** before starting the next.
- **Inside a wave:** commit locally after each step. **Never push until the user says so.**

| Wave | Scope | Done when |
|---|---|---|
| **0 · Design system** | Scaffold (Next.js 16 App Router, Tailwind v4, shadcn, next-intl + dir, next/font, tokens, icons, Route Handler + JSON store skeleton, `npm run dev` on 3300). Then every component in 5a, plus Supply Sidebar / Rail, `/[locale]/ds` and `design-sync.json` (sets). | `/ar/ds` and `/en/ds` match the DS Figma sets at 768 and 1440. The user approves the DS before any page. |
| **1 · Foundation** | App shell in `src/app/[locale]/layout.jsx` (sidebar / rail, header, language switch); routes for all 15 pages with Empty placeholders; Route Handlers + JSON store + seed data; money / VAT / Hijri date helpers; FEFO; P&L; assistant engine with unit tests; module/role visibility. | Tests pass; every sidebar item routes; AR/EN switch keeps the page. |
| **2 · Overview & stock** | Dashboard, Stock, Smart assistant | Frames matched in AR/EN at 1440 / 768 |
| **3 · Buying** | RFQ, Compare prices, Purchase orders, Receiving & returns | The RFQ → offers → compare → award → PO → receive flow works end to end |
| **4 · Selling** | Marketplace + cart / checkout, My listings, Sales orders | The recommendation → listing → sale → P&L flow works |
| **5 · Finance & network** | Invoices & payments, Reports, Providers | Batch P&L ties to the reports |
| **6 · System** | Settings, Notifications, Help; final end-to-end pass; `design-sync.json` complete (every frame → route) | All flows from Figma work; final report |

**Steps inside every wave:**
1. **Map** (1 read-only agent): pull `get_metadata`, `get_design_context` and `get_screenshot` for the wave's AR frames (and the EN twins). It reports components used, layout, copy (AR + EN) and data. It edits nothing.
2. **Shared plumbing:** main chat only. Covers globals.css, providers, `messages/ar.json` / `en.json`, the `[locale]` layout, middleware, the data store schema, `src/lib` helpers and `design-sync.json`. Agents ask you for changes here.
3. **Build in parallel** (2–3 agents). Each owns its own module folder (`src/app/[locale]/<module>/`, `src/app/api/<module>/`, `src/components/modules/<module>/`) or its own DS component files, and edits nothing else.
4. **Connect:** routes, links, cross-module flows.
5. **Verify:**
   - lint, build and unit tests;
   - Playwright screenshots of every built route in AR and EN at 1440 and 768, compared side by side with the Figma frame screenshots;
   - click every link and button.
6. **Review** (1 fresh read-only agent): give it this brief and the Figma file, **not your conclusions**. It checks bugs, rule breaks (section 7), missing states and differences from Figma.
7. **Fix**, commit locally, **report** to the user with screenshots, differences from Figma and questions for the design chat. Then wait for OK.

**Keeping design and code in step:**
- `design-sync.json` maps every Figma set → code file and every Figma frame → route.
- When the design chat changes a DS component, make the same change in code and log it in `DS_CHANGES.md` (date, Figma set, change, code file). Re-screenshot the affected routes.
- Start `DS_CHANGES.md` from the "DS changes to mirror in code" list in DESIGN_LOG.md.

## 9. Not in this build
- Real AI: the assistant is rule-based. The Claude API comes later.
- Real payments, real SMS / WhatsApp / email sending (mocked), and the real Nabdi app connection.
- Login and sign-up screens (not designed). Use the seeded user Reem Al Otaibi (Admin, Al Rayhan Medical Pharmacy).
- The Nabdi mobile app (Figma only, never coded) and 390-specific layouts.
- Any screen, component, tab or copy that isn't in Figma.
- Pushing to a remote.

## 10. Open questions (ask the user before scaffolding)
- **JavaScript or TypeScript?** The product brief says JavaScript; the DS briefs are TypeScript. Ask once, then follow the answer everywhere.
- Everything else is set: Next.js 16 App Router, port 3300, this repo, Route Handlers + JSON store. Ask only if you need to change any of it.
