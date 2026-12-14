Written for: the coding chat that maintains Nabdi Supply (Next.js).

Apply the **compact page top** to every Nabdi Supply page. Remove the big page title + description blocks, put the page buttons on the same row as the segmented tabs, and keep only a small one-line greeting on the Dashboard.

**Read first, fully:** `D:\INetwork\Nabdi\Nabdi Supply\CODE_CHAT_NABDI_SUPPLY_V1_1_COMPACT_TOP.md`.

**Sources:**
- Repo: `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web` (origin https://github.com/inetwork-me/nabdi-supply-next.git).
- Figma (read-only): https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply, pages 3:3–3:17, already updated. Load `figma:figma-design-to-code` first.
- Change log: `docs/DESIGN_LOG.md` → «Compact page top · all pages».

**Rules:**
- No visible page title or description anywhere; keep an sr-only `<h1>` with the page name (same as the last breadcrumb).
- Tabs at the start, page buttons at the end, on one row. Button order left→right in both languages: other row buttons (Export, Repeat a past order…) · Secondary (Outline) · Primary. So Arabic primary is rightmost and English primary is last.
- No tabs → an actions-only row at the end. No tabs and no buttons → nothing.
- Below lg: round primary Icon Button in the same row.
- Dashboard: a one-line greeting (`type-title` sentence + muted `type-body-sm` Hijri date), then the tabs row with its CTAs.
- Change the DS component once (`src/components/nabdi/page-header.jsx`) + the `/ds` showcase + `docs/DS_CHANGES.md`, then all 36 call sites. DS only, logical RTL classes, Figma wins.
- Don't relocate description text. List any fact that's now shown nowhere.

**Steps:**
1. Map with 1 read-only agent → `docs/V1_1_PAGE_TOP_MAP.md`.
2. You alone change the DS component.
3. 2 builder agents in parallel (A: Dashboard → Receiving; B: Marketplace → Help), each in its own files.
4. Connect: skeletons, placeholders.
5. Verify: lint, build, vitest, e2e `--workers=1`, AR/EN 1440 + 768 screenshots vs Figma, every moved button clicked.
6. 1 fresh read-only review agent.
7. Fix, then report.

Commit locally after each step. **Don't push until I say so.**
