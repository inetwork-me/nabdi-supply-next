Written for: the coding chat that maintains Nabdi Supply (Next.js, repo `nabdi-supply-web`). It applies one design change, the compact page top, on every page.

# Nabdi Supply v1.1: compact page top

## 1. Role and goal
Nabdi Supply v1 is built and pushed (master `6864cca`). The design now drops the big page title + description block on **every** page. In its place:
- The page name lives only in the header breadcrumb (it's already the last crumb).
- The page buttons (CTAs) sit **on the same row as the segmented tabs**: tabs at the start, buttons at the end.
- Only the Dashboard home keeps a header, now one small greeting line.

Change the DS component once, then every page that uses it. Nothing else changes: no data, API, copy or flow changes beyond what's listed here.

## 2. Sources of truth
| What | Where |
|---|---|
| Supply design (read-only) | https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply, pages 3:3–3:17. Use the Figma connector: `create_session` → `get_metadata` / `get_design_context` / `get_screenshot`. Load `figma:figma-design-to-code` first. Never edit Figma. |
| Change log | `docs/DESIGN_LOG.md` → section «Compact page top · all pages (2026-12-14)» |
| Current component | `src/components/nabdi/page-header.jsx` (`PageHeader`, `ActionGroup`, `RoundPrimary`), used in 36 files (`grep -rl PageHeader src`) |
| Conventions | `docs/CODING_CONVENTIONS.md`, `docs/DS_CHANGES.md` |

**Figma wins.** If a page in Figma differs from this brief, follow Figma and list the difference in your report.

Reference frames (open these first):
| Case | AR 1440 | AR 768 | EN |
|---|---|---|---|
| Dashboard greeting + tabs row with CTAs | 7:72 | 14:1818 | 27:14393 (1440) |
| List page: tabs + Export + Secondary + Primary | Stock Products 31:60 | — | Stock Products 768 43:14387 |
| Detail page, no tabs: actions-only row | Stock product 39:2712 | — | Listing 768 106:21201 |
| Compare (no tabs) | 68:1287 | 68:5099 | 69:9400 |
| Settings section with nav card (no tabs) | — | — | Branches 151:8501 |

All other frames follow the same rule. In Figma, every former «Page header» is now either a «Page actions» group inside the «Tabs row», an actions-only «Page actions» row, or nothing.

## 3. Stack
Unchanged: Next.js 16, JavaScript, Tailwind v4, shadcn rtl, next-intl, port 3300.

## 4. Tokens and text styles
No new tokens. Dashboard greeting: `type-title` text-foreground; date: `type-body-sm` text-muted-foreground. Buttons: the existing Button variants (Outline secondary, Default primary, round Icon Button at <lg).

## 5. What's designed: the rule
1. **No visible page title or description** on any page, tab, detail, state (Loading / Empty / Error) or overlay background.
   - Keep one `<h1 className="sr-only">` with the page name (the same text as the last breadcrumb), for screen readers and the existing e2e heading queries.
2. **Page has tabs:** one row with the tabs at the logical start and a «Page actions» group at the logical end. Use `flex flex-wrap items-center justify-between gap-3`.
   - The group holds, in this visual order left→right in **both** languages: the row buttons that were already on the tabs row (Export list, Repeat a past order, List a product…), then Secondary (Outline), then Primary (Default).
   - Result: in Arabic the primary is the rightmost button of the group, next to the tabs. In English the primary is last. This is the existing `ActionGroup` rule (primary rightmost); the extra row buttons go before the secondary.
3. **No tabs, has actions** (detail pages, Compare, Settings sections, Help article…): an actions-only row, justified to the logical end (`justify-end`), same order as above.
4. **No tabs and no actions:** nothing; the content starts right under the header.
5. **Below lg (the 768 frames):** same row. The primary is the round Icon Button (`RoundPrimary`, aria-label + tooltip) and sits in the group with the other row buttons. The secondary keeps today's tablet rule (it isn't in the 768 top row). Check each 768 frame.
6. **Dashboard home (all 3 tabs + Loading / Empty / Error):**
   - A one-line «Greeting» row at the start: the greeting sentence in `type-title`, then the Hijri date in `type-body-sm` muted, with a 12 px gap and baseline-aligned. Example: «صباح الخير يا ريم، عندك 3 قرارات تنتظرك اليوم» · «1 رجب 1448 هـ».
   - Split today's single `greeting.*` message into a sentence and a date. Remove the «لوحة التحكم» visible title (keep the sr-only h1).
   - Under the greeting, the tabs row: tabs at the start; at the end, the tab's own action (Repeat a past order / List a product) + Upload shortage list (Outline) + New RFQ (primary).
   - Short variant (states) = greeting without the decisions clause, as today.
7. **Detail pages lose their description line** (e.g. PO «أنشأته ريم العتيبي من السوق…», provider «مستلزمات طبية · الرياض…»). Don't move that text somewhere else. If a fact that was only in a description isn't shown anywhere else on the page, list it in your report for the design chat.

## 6. Behaviour
- Buttons keep their current actions, hrefs, disabled states, toasts and dialogs; only their place changes.
- Keyboard order follows the reading direction: tabs, then the action group.
- When the row wraps at narrow widths, the action group wraps under the tabs and stays at the logical end.
- The skeletons in loading states (`ShellSkeleton` and the per-page skeletons) drop the title/description placeholders.

## 7. Non-negotiable rules
- Use only the DS (`src/components/ui`, `src/components/nabdi`) and token classes. No one-off styles.
- RTL via logical classes. Latin digits; ids, prices and phone numbers stay LTR inside Arabic.
- Arabic primary is the rightmost button; English primary is last. Outline, never ghost.
- 44 px targets and focus rings are unchanged; the round primary keeps its aria-label.
- Remove message keys that are no longer used (page `title` stays for the sr-only h1 and crumbs; `subtitle`/`description` keys go). Do this in both `ar` and `en`.

## 8. Steps
1. **Map** (1 read-only agent): list every `PageHeader` call site (36 files), its route, which tabs and actions it has, and its Figma frame (AR/EN, 1440/768). Write the result to `docs/V1_1_PAGE_TOP_MAP.md`.
2. **DS component** (you):
   - Rework `page-header.jsx` into the compact page top. Suggested shape: `PageHeader({ title, tabs, primary, secondary, extra, actions, greeting })`.
     - Renders the sr-only h1.
     - With tabs or buttons, renders one row (tabs at start, `ActionGroup` at end: extra…, secondary, primary).
     - At <lg, renders `RoundPrimary`.
     - The optional `greeting = { text, date }` row is for the Dashboard only.
   - Update the `/[locale]/ds` showcase (`PageHeaderSection`) and add a dated entry to `docs/DS_CHANGES.md`.
   - Commit.
3. **Pages** (2 builder agents in parallel, each owns its own files):
   - A: Dashboard, Stock, Smart assistant, RFQ, Compare prices, Purchase orders, Receiving & returns.
   - B: Marketplace, My listings, Sales orders, Invoices & payments, Reports, Providers, Settings, Notifications, Help.
   - Move tab-row buttons into the new `extra` slot, drop descriptions, fix message keys.
   - Commit per module.
4. **Connect** (you): shared skeletons, `module-placeholder.jsx`, any leftover `type-h2` page titles (`grep -rn "type-h2" src/components` should find no page title).
5. **Verify**: lint, build, vitest, full Playwright e2e (`--workers=1`), then AR/EN screenshots at 1440 and 768 of every route vs the Figma frames, and a click on every moved button.
6. **Review** (1 fresh read-only agent; give it this brief and Figma, not your conclusions): check every page against the rule in §5.
7. **Fix**, commit, **report**: screenshots, any differences from Figma, and the list of facts lost from descriptions (§5.7).

Commit locally after each step. **Don't push until the user says so.**

## 9. Not in this change
- Anything in the header (breadcrumb, search, language switch), sidebar or rail.
- The tabs themselves (labels, routes, counts).
- Page content below the top row, data, APIs and copy other than the removed titles and descriptions.
- The DS Figma file. The Page Header set (42:240) in the DS isn't changed there; the code component is what changes.
