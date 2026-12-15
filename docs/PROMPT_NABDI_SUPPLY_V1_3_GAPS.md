Written for: the coding chat that maintains Nabdi Supply (Next.js).

Code the last v1.3 gaps:
- **Edit product** + its **New product** mode
- **Upload Excel** (stock import, parsed in the browser)
- the **stock document sheet** updates
- Calendar month + year pickers
- remove the Dashboard «قريباً… NabdiTech» badge
- remove every `comingSoon`

Done = no button shows «هالخطوة تجهز في موجة جاية», and `common.comingSoon` is deleted.

**Read first, fully:** `D:\INetwork\Nabdi\Nabdi Supply\CODE_CHAT_NABDI_SUPPLY_V1_3_GAPS.md`.

**Sources:**
- Repo: `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web` (origin https://github.com/inetwork-me/nabdi-supply-next.git, `master`).
- Figma (read-only): https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply, Stock page `3:4`. Node ids are in the brief §5. Load `figma:figma-design-to-code` first.
- Nabdi DS (read-only): https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX: File Upload `132:503`, File Row `132:504`, Calendar `30:1290`.
- `docs/DESIGN_LOG.md` → the six «v1.3 gaps · Wave 1/2/3» sections (copy, links, decisions).
- File Upload code to port: `D:\INetwork\Nabdi\Provider Portal\provider-portal-web\src\components\nabdi\file-upload.jsx`.

**Ask me before scaffolding:**
1. The Excel library. Recommended: `read-excel-file` + `write-excel-file`.
2. The two proposed error messages in the brief §3.

**Rules:**
- Figma wins; report every difference. DS components only, no native inputs. Logical RTL classes.
- Arabic primary rightmost, English primary last. Outline, not ghost. Gold only for offers. Equal-height cards.
- Codes, batch numbers, money, dates and file names stay LTR in Arabic. Hijri is the default.
- Saudi Arabic copy from Figma (no «تم»; «تشغيلة»).
- Every new route works on the GitHub Pages build: register it in `src/lib/static/routes.js`, and test with `npm run build:pages`.
- The Excel file is parsed in the browser, and the server re-validates.
- The import adds batches to **existing products only**.
- Expiry dates can be Hijri or Gregorian.
- Files: .xlsx / .csv, up to 5 MB.

**Steps:**
1. **Map:** 1 read-only agent writes `docs/V1_3_GAPS_MAP.md`.
2. **Plumbing (you alone):** the dependency, the File Upload port, the Calendar month/year change, `lib/domain/stock-import.js` with tests, the routes and static registration.
3. **Build:** 3 agents in parallel, each in its own files.
   - A: the product sheet (edit + new) and its entry points.
   - B: the import dialog, the ⋯ menu below lg, the template and error-file downloads.
   - C: the doc sheet changes, the Movements «إضافة يدوية» badge, the Dashboard badge, and `comingSoon` removal (last).
4. **Connect:** every Figma link, toasts and refresh.
5. **Verify:**
   - lint, build, vitest, e2e `--workers=1`
   - `build:pages` checks
   - AR/EN screenshots at 390 / 768 / 1440 against Figma
   - `grep -rn comingSoon src messages` returns nothing
6. **Review:** 1 fresh read-only agent, given the brief + Figma only.
7. **Fix, then report.**

Commit locally after each step. **Don't push until I say so.**
