# Nabdi Supply v1.3: code the last gaps (Edit / New product, Upload Excel, stock document sheet)

Written for: the coding chat that maintains Nabdi Supply (Next.js 16, JS). The design chat wrote this; it doesn't code.

## 1. Role and goal
Nabdi Supply is live, but a few buttons still show the toast «هالخطوة تجهز في موجة جاية» (`common.comingSoon`). Earlier v1.3 code (994dbdb) already covered three of them: contact provider, export comparison and the stock documents. The rest are now designed in Figma, Arabic + English, 1440 + 768.

Build:
1. **Edit product** and its **New product** mode (one sheet, two modes).
2. **Upload Excel**: a stock import that adds batches from an .xlsx / .csv file, parsed in the browser.
3. **Stock document sheet:** update it to the Figma drawing.
4. **Small items:**
   - Calendar month + year pickers (DS change).
   - Remove the Dashboard «قريباً… NabdiTech» badge.
   - Remove every `comingSoon` call and the copy itself.

**Done when:**
- No button anywhere in the app shows «هالخطوة تجهز في موجة جاية».
- `common.comingSoon` is gone from both message files.
- Every new action also works on the GitHub Pages build.

## 2. Sources of truth
| What | Where |
|---|---|
| Repo | `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web`, origin https://github.com/inetwork-me/nabdi-supply-next.git, branch `master` |
| Figma (read-only) | https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply, Stock page `3:4`. Load `figma:figma-design-to-code`, then `create_session` → `get_design_context` / `get_screenshot` per node below |
| Nabdi DS (read-only) | https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX: File Upload `132:503`, File Row `132:504`, Calendar `30:1290`, example «Month + year pickers» `139:2407` |
| Design log (all node ids, copy, decisions) | `docs/DESIGN_LOG.md` → sections «v1.3 gaps · Wave 1/2/3 …» (6 sections, AR + EN) |
| Design brief this answers | `D:\INetwork\Nabdi\Design Tasks\DESIGN_CHAT_NABDI_SUPPLY_V1_3_GAPS.md` |
| Conventions / data model | `docs/CODING_CONVENTIONS.md`, `docs/DATA_MODEL.md`, `docs/DS_CHANGES.md` |
| Earlier briefs | `CODE_CHAT_NABDI_SUPPLY_V1_BUILD.md`, `…_V1_1_COMPACT_TOP.md`, `…_V1_2_GUIDED_TOURS.md` |
| Coded File Upload to port | `D:\INetwork\Nabdi\Provider Portal\provider-portal-web\src\components\nabdi\file-upload.jsx` (same DS 132:503/132:504) |
| Seed | `data/seed/products.json`, `batches.json`, `movements.json`, `stockDocs.json`, `users.json` |

**Figma wins over code.** Where code and Figma differ, follow Figma and list each difference in the report.

## 3. Stack and open questions
- Next.js 16.5 (cacheComponents, `proxy.js`), React 19, JS, next-intl, Tailwind tokens from the DS, vitest + Playwright.
- **GitHub Pages build** (`npm run build:pages`, `NEXT_PUBLIC_STATIC_EXPORT=1`): the API route handlers run in the browser through `src/lib/static/actions.js` + `routes.js`, and data lives in localStorage (`store.browser.js`). For every new route, **register it in `src/lib/static/routes.js`** and test it in the Pages build.

**Ask the user before scaffolding:**
1. **Excel library.** There is no xlsx dependency today; CSV export uses `src/lib/csv.js`. Recommended: `read-excel-file` + `write-excel-file` (small, MIT, browser-friendly), used for reading imports and writing the template and error file. Alternative: SheetJS CE from `cdn.sheetjs.com` (the npm `xlsx` package is outdated). Get the user's OK on the dependency.
2. **Copy for two errors Figma doesn't show** (proposed; confirm or reword):
   - Unreadable expiry: «تاريخ الانتهاء مو واضح. اكتبه مثل 1449/03/15 أو 2027/09/10» / "Expiry date isn't clear. Write it like 1449/03/15 or 2027/09/10".
   - Missing or invalid unit cost: «تكلفة الوحدة لازم تكون رقم» / "Unit cost must be a number".

## 4. Tokens
No new tokens. Use the ones already used in each frame:
- `success` / `destructive` for signed quantities
- `warning` for "products not found"
- `muted` for the summary box
- Badge tones from `MOVEMENT_TONE`

Figma wins; report any difference.

## 5. What's designed
Node ids are on Stock `3:4` unless noted. For each frame the list is: AR 1440 / AR 768, then EN 1440 / EN 768.

### 5.1 Edit product: Sheet (End, 400), new file `src/components/stock/product-sheet.jsx`
| Frame | AR | EN |
|---|---|---|
| Edit | 202:17602 (sheet 202:17679) / 202:18426 | 205:21347 / 205:22823 |
| Field errors | 202:18946 | 205:23976 |
| Saving | 202:19564 | 205:25333 |
| Saved toast | 202:20802 / 202:20971 | 205:26686 / 205:27788 |
| Products row ⋯ menu | 202:21071 | 205:28688 |
| Product 768 «Page end actions» (Outline «عدّل المنتج») | 43:8190 | 43:23251 |

**Groups** (heading outside each group, then a `Form / Group` card with Separators):

1. **الاسم والتصنيف**
   - Name AR: Field → Input, required.
   - Name EN: Field → Input, required, description «يطلع لما تكون الواجهة بالإنجليزي».
   - Category: Field → ResponsiveSelect, from the existing categories.
2. **الأكواد**
   - Product code: Field → Input, LTR, required, unique across every product's `code` **and** `aliases`.
   - «أكواد وباركودات ثانية»: Input + Outline «أضف», removable FilterChips, and the note «تساعدك تلقى المنتج بالبحث، وتقرا من ملف Excel لما تستورد.»
3. **الوحدة والتعبئة**
   - Unit: Select.
   - Pack size: integer ≥ 1, description «قطعة في العلبة».
   - Carton size: integer ≥ 1, description «علبة في الكرتون» (the unit word follows the chosen unit).
4. **إعادة الطلب**
   - Lead time in days: integer ≥ 1.
   - Reorder point: integer ≥ 0. Label «نقطة إعادة الطلب (بالعلبة)» in edit mode, or with the product's unit.
5. **أرقام المساعد** (read-only)
   - avgDaily30, avgDaily90 and trendPct.
   - Note: «يحسبها المساعد من مبيعاتك، وما تنعدّل يدوي.»

**Footer:** Outline «إلغاء» + primary «احفظ التعديلات». Saving shows the primary in its Loading state, «نحفظ…».

**Errors (Field invalid state + message):**
- Name: «اكتب اسم المنتج بالعربي».
- Code: «هالكود مستخدم لمنتج ثاني: <product name>».
- Pack size: «لازم يكون 1 أو أكثر».

**Saved toast:** `notify.success` «حفظنا تعديلات المنتج» + the product name.

**Entry points** (these replace the `comingSoon` calls):
- `product-detail-view.jsx:109` page secondary «عدّل المنتج».
- `product-detail-view.jsx:194` 768 page-end Outline.
- `products-view.jsx:75` row menu «عدّل المنتج».

### 5.2 New product: same sheet, `mode="new"`
| Frame | AR | EN |
|---|---|---|
| New (empty) | 217:48768 / 217:49643 | 219:61221 / 219:62869 |
| Field errors | 218:50084 | 219:64204 |
| Added toast (on Products) | 218:50955 / 218:51276 | 219:65834 / 219:67241 |

- **Title and description:** title «منتج جديد». Description «ضيف بيانات المنتج مرة وحدة، وبعدها ضيف تشغيلاته من «أضف تشغيلة» أو من ملف Excel.»
- **Placeholders:** every field is empty with an example placeholder:
  - «مثل: …» in Arabic / "e.g. …" in English.
  - The Arabic-name placeholder stays Arabic in both languages: «مثل: قفازات نيتريل مقاس L (100 قطعة)».
  - The Selects show «اختر التصنيف» / «اختر الوحدة».
- **Reorder label:** «نقطة إعادة الطلب (بالوحدة)» / "Reorder point (in units)".
- **Aliases:** none to start.
- **«أرقام المساعد»:** the note only: «المساعد يبدأ يحسب متوسط البيع والاتجاه بعد أول مبيعات لهالمنتج، وما يحتاج منك شي.»
- **Footer:** «إلغاء» + «أضف المنتج».
- **Errors:** same rules as edit. The duplicate-code message is «هالكود مستخدم لمنتج ثاني: قفازات نيتريل مقاس M (100 قطعة)».
- **Toast:** «أضفنا المنتج» / "Product added", with the description «<name> · ضيف أول تشغيلة له من «أضف تشغيلة».» The page stays on Products.
- **Data:** a new product has no batches and `avgDaily30/90 = null`, `trendPct = null`. Check that the product page, Products row, stock value and assistant handle that without errors.
- **Entry points** (shared Stock page actions in `stock-frame.jsx`, every Stock tab):
  - **lg and up:** Outline «منتج جديد» / "New product", icon `additem`. Order left→right in both languages: «صدّر القائمة» · «منتج جديد» · «ارفع ملف Excel» · «أضف تشغيلة» (primary). The Empty state has no export: «منتج جديد» · «ارفع ملف Excel» · «أضف تشغيلة».
  - **Below lg:** see the ⋯ menu in 5.3.

### 5.3 Upload Excel: Dialog (Figma clones the Write-off dialog 40:4612; same size; a bottom sheet below md as usual), new file `src/components/stock/import-dialog.jsx`
| Step / state | AR 1440 / 768 | EN 1440 / 768 |
|---|---|---|
| 1 Pick a file | 208:25149 / 208:25402 | 212:34974 / 212:36614 |
| Uploading / reading | 209:26328 / 209:26918 | 212:37801 / 212:41924 |
| File error: wrong type (1440), too big (768) | 209:26600 / 209:26766 | 212:39260 / 212:40743 |
| Columns don't match | 209:27059 / 209:27214 | 212:43085 / 212:44543 |
| Check: some errors | 209:30762 / 209:30979 | 212:45708 / 212:47230 |
| Check: all fine | 209:31176 / 209:31319 | 212:48443 / 212:49891 |
| Check: nothing importable | 209:31460 / 209:31658 | 212:51048 / 212:52551 |
| Done: toast on Movements + new rows | 209:35254 / 209:35312 | 212:53764 / 212:54959 |
| 768 ⋯ menu (Products) | 209:35367 | 212:55870 |

**Controls:**
- **File Upload** (DS 132:503), Style=Dropzone: «اسحب الملف هنا أو اختره من جهازك» · «Excel ‏(.xlsx) أو CSV · لين 5 ميقا» · button «اختر ملف». Its Error state replaces the hint line with the reason.
- **File Row** (DS 132:504) states:
  - Uploading: «نقرا الملف… 60% · 48 ك.ب», with a cancel ✕.
  - Error: «نوع غير مدعوم» or «‏7.8 ميقا · أكبر من الحد», with remove and retry.
  - Done: «31 صف · 48 ك.ب», with remove.
- Port `file-upload.jsx` from the Provider Portal, then widen `FILE_TYPES` to .xlsx / .csv for this use. Log it in `docs/DS_CHANGES.md` and add it to the `/ds` showcase.

**Step 1: Pick a file**
- Description: «ضيف تشغيلات كثير مرة وحدة من ملف. الخطوة 1 من 3: اختر الملف.»
- Template card «نموذج الاستيراد»:
  - File line: «nabdi-stock-template.xlsx · فيه الأعمدة المطلوبة وصف مثال».
  - Outline «نزّل النموذج» downloads an .xlsx made in the browser, with a header row in the UI language and one sample row.
- The File Upload dropzone.
- Columns note:
  - Title «أعمدة النموذج بالترتيب».
  - Columns: «كود المنتج · رقم التشغيلة · الفرع · الكمية · تكلفة الوحدة · سعر البيع · تاريخ الانتهاء».
  - Rule line: «تاريخ الانتهاء بالهجري أو الميلادي، مثل 1449/03/15 أو 2027/09/10. الكمية بوحدة المنتج، والمنتج لازم يكون موجود عندك.»
- Footer: «إلغاء» + primary «تحقق من الملف», disabled until a file is picked.

**Reading:**
- Picking a file starts reading straight away. Show the File Row in Uploading, with progress, and the primary in Loading «نتحقق من الملف…».
- Then go to Check automatically.

**File errors** (no file kept):
- Wrong type: «هالنوع ما ينفع. ارفع ملف Excel أو CSV».
- Over 5 MB: «الملف أكبر من 5 ميقا. قسّمه لملفين أو احذف الأعمدة الزايدة».

**Columns don't match:**
- Destructive Alert «أعمدة الملف ما تطابق النموذج».
- Body names the missing columns, e.g. «ناقص عمودين: سعر البيع وتاريخ الانتهاء. نزّل النموذج وانسخ بياناتك فيه، وارفعه من جديد.»
- Primary «ارفع ملف ثاني».

**Step 2: Check**
- Description: «الخطوة 2 من 3: راجع الصفوف قبل ما تستورد.»
- File Row in Done state.
- Four equal-height stat cards: «صفوف جاهزة» (success), «صفوف فيها أخطاء» (destructive), «تشغيلات جديدة», «منتجات مو موجودة» (warning).
- **Some errors:**
  - Card «الصفوف اللي فيها أخطاء» with Outline «نزّل الصفوف اللي فيها أخطاء». It downloads the error rows as .xlsx, with an added reason column, named `<file>-errors.xlsx`.
  - Error rows: «صف N» badge · reason · the bad value (LTR). 1440 lists up to 7 rows; 768 lists 5, then «و N صف ثاني في ملف الأخطاء».
  - Note «الصفوف اللي فيها أخطاء ما تنستورد. صلّحها في الملف وارفعه مرة ثانية، أو استورد السليمة الحين. …»
  - Footer: Outline «ارفع ملف ثاني» + primary «استورد الصفوف السليمة (24)».
- **All fine:**
  - Success Alert «كل الصفوف سليمة» / «29 تشغيلة جديدة، وصفين يزيدون كمية تشغيلات موجودة عندك. التشغيلات تنضاف للفروع اللي في الملف.»
  - Primary «استورد 31 صف».
- **Nothing importable:**
  - Destructive Alert «ما فيه صف يصلح للاستيراد» with the two most common reasons, e.g. «أغلب الأخطاء: المنتج غير موجود (18 صف) وتاريخ الانتهاء فات (9 صفوف). صلّح الملف وارفعه مرة ثانية.»
  - Footer: «إلغاء» + primary «ارفع ملف ثاني».

**Links in the dialog:**
- «ارفع ملف ثاني» and File Row remove → back to step 1.
- ✕ / «إلغاء» → close.

**Step 3: Done**
- Close the dialog and go to Movements.
- `notify.success` «أضفنا 24 تشغيلة» with the description «من <file name> · تلقاها في الحركات باسم «إضافة يدوية».»
- The new rows show on top with the badge «إضافة يدوية» (Info tone), reference `IMP-1448-003` and the line «من ملف Excel».

**Entry points:**
- **lg and up:** Outline «ارفع ملف Excel» in the Stock page actions (`stock-frame.jsx:114`, replaces `comingSoon`), and the Empty state.
- **Below lg:** a new Outline ⋯ Icon Button «More actions» between «صدّر القائمة» and the round primary (Figma 209:35359). It is part of the shared Stock actions, so it shows on every Stock tab. Its menu (DropdownMenu, a Bottom Sheet below md):
  1. «منتج جديد»
  2. «ارفع ملف Excel»
  3. «نزّل نموذج الاستيراد»

### 5.4 Stock document sheet: update `src/components/stock/stock-doc-sheet.jsx`
| Doc | AR 1440 / 768 | EN 1440 / 768 |
|---|---|---|
| Write-off WO-1448-012 | 215:44852 / 215:44996 | 219:52040 / 219:53458 |
| Adjustment ADJ-1448-021 | 215:45134 / 215:45272 | 219:54444 / 219:55681 |
| Transfer TR-1448-006 | 215:45410 / 215:45551 | 219:56634 / 219:57874 |
| Added by hand IMP-1448-003 (import) | 215:45692 / 215:45917 | 219:58830 / 219:60165 |

Most of the sheet is already right. Change these to match Figma:
1. **Summary order:** «النوع» (badge) comes first, then from / to branch or branch, «سجّله», «السبب». Values use `type-label-sm`, labels muted `type-body-sm`.
2. **Line layout:**
   - Start side: name (`label-sm`) and «تشغيلة B-…» (muted). For an import that spans branches, the line's branch goes on a third line.
   - End column, end-aligned: the signed quantity (number LTR, then the unit word; success or destructive) **above** an Outline sm «شوف المنتج».
   - Quantities read «−40 علبة» / "−40 boxes" and «+60 عبوة» / "+60 bags".
3. **Manual / import documents:**
   - Badge «إضافة يدوية» / "Added by hand" (Info), not «استلام».
   - In the Movements list, a `receive` movement whose ref is a `manual` stockDoc shows the same badge.
   - Display only: keep the stored movement `type: 'receive'`, so reports don't change.
   - An import doc can span branches: the branch row lists them joined with « · », and each line shows its branch.
4. **Footer:** a single Outline «سكّر» at the end side.
5. **Movements rows** for WO / TR / ADJ / IMP open the sheet (`?doc=`), as now.

### 5.5 Calendar: month + year pickers (DS change)
- **Figma:** DS Calendar `30:1290`, all 8 variants, and example `139:2407`.
- **Header:** the caption becomes a row of two DS Selects (`responsive-select`):
  - Month select fills the width; Year select is 108 px wide.
  - Row gap 4, header gap 4. The prev / next arrows stay.
  - The other calendar's month name ("Alt month") stays under the row.
- **Calendars:** works for Hijri (Umm al-Qura, default) and Gregorian.
- **Year range:** the field's min / max when it has them, otherwise the current year ±10.
- **Where:** `src/components/nabdi/calendar.jsx`, so every Date Picker in the app gets it.
- Update the `/ds` showcase and `docs/DS_CHANGES.md`.

### 5.6 Dashboard › Purchasing
Remove the badge «قريباً: إعادة طلب تلقائي عبر NabdiTech»:
- `src/components/dashboard/purchasing-view.jsx:145`
- key `purchasing.alerts.autoReorderSoon` in `messages/ar|en/dashboard.json`

The user decided this.

### 5.7 Remove `comingSoon`
- Calls: `stock-frame.jsx:22-23, 54, 114`, `product-detail-view.jsx:109, 194`, `products-view.jsx:75`.
- After that, `grep -rn comingSoon src messages` must return nothing. Delete `common.comingSoon` from both locales and remove it from the context default.

## 6. Behaviour and data rules

### Products (`/api/actions/stock/product-save`, create + update in one route)
- **Payload:** `{ id?, nameAr, nameEn, category, unit, code, aliases[], packSize, cartonSize, leadTimeDays, reorderPoint }`.
- **Validation:** the server re-checks every Field rule from 5.1. On failure it returns field errors, and the sheet shows them on the fields.
- **Codes:** trimmed and upper-cased. `code` and `aliases` must be unique across all products, ignoring case.
- **Id:** a new product gets `prd-<slug or short id>`.

### Import (`/api/actions/stock/import`)
- **Browser side:** the browser parses the file. CSV in UTF-8 with or without BOM, `,` or `;` separators. XLSX: first sheet.
- **Server side:** the browser sends `{ fileName, rows: [{ row, code, batchNo, branch, qty, unitCost, sellingPrice, expiry }] }`, and the server **validates again**.
- **Shared rules:** put them in one function in `src/lib/domain/stock-import.js`, used by the dialog's Check step and by the route.
- **Headers:**
  - Matched by name in Arabic or English, ignoring case, spaces and «ـ».
  - Extra columns are ignored.
  - A missing required column → the Columns-don't-match state.
  - Column order doesn't matter, but the template uses the Figma order.
- **Row rules** (each failing row gets one reason, the first that fails, in this order):
  1. Product code matches no product `code` or `aliases` → «المنتج غير موجود، أضفه أول». Count these under "products not found" as distinct codes.
  2. Branch matches no branch (Arabic or English name, or id) → «الفرع مو موجود عندك».
  3. Quantity is not an integer > 0 → «الكمية لازم تكون رقم أكبر من صفر».
  4. Unit cost is missing or not a number → proposed copy (§3).
  5. Selling price, if given, is below the unit cost → «سعر البيع أقل من تكلفة الوحدة». The selling price is optional.
  6. Expiry:
     - Empty means no expiry date (devices).
     - An unreadable date → proposed copy (§3).
     - A date in the past (before the app's today) → «تاريخ الانتهاء فات».
  7. The same product + batch no + branch appears twice in the file → «رقم التشغيلة مكرر في الملف» (on the second row).
- **Expiry parsing:**
  - Accept `yyyy/mm/dd`, `yyyy-mm-dd` and `dd/mm/yyyy`, plus Excel date cells or serial numbers (Gregorian).
  - Year 1300–1600 → Hijri (Umm al-Qura, converted with the `lib/dates` helpers; add a tested Hijri → ISO converter if there isn't one). Year ≥ 1900 → Gregorian.
  - Arabic-Indic digits are allowed.
- **Writing:**
  - A ready row whose batch no already exists for the same product in that branch adds quantity to that batch (the «صفين يزيدون كمية تشغيلات موجودة» case). Otherwise it creates a batch.
  - Write with the existing locked helpers in `src/lib/server/stock-actions.js`.
- **Records:**
  - One `stockDocs` record per import: `type: 'manual'`, `source: 'import'`, `fileName`, id series `IMP-<hijri year>-NNN`, `branchIds[]`, lines with their own `branchId`.
  - One `receive` movement per line, ref'd to the doc.
  - Single «أضف تشغيلة» adds keep `MAN-…`.
- **Response:** `{ imported, newBatches, toppedUp, docId }` for the toast.

### Downloads
- Template, error rows and nothing else.
- Both are made in the browser. No file is ever uploaded to a server or stored.

### GitHub Pages
- Register `stock/product-save` and `stock/import` in `src/lib/static/routes.js`.
- Run `npm run build:pages`, serve it, and test in the static build:
  - create a product
  - edit it
  - import the sample file in both languages
  - reload, and check the data stays in localStorage

### Responsive
- **390:** dialog and sheets become Bottom Sheets. File Upload uses the Button style, xl.
- **768:** Sheet / Dialog as drawn. ⋯ menu instead of the two Outline buttons.
- **1440:** as drawn.

### Tours
If a v1.2 tour step targets the Stock page actions (`docs/tours.md`), make sure its anchor still resolves. Add no new tour steps.

## 7. Non-negotiable rules
- DS components only, no native inputs. Every field is a DS Field (`field.jsx`) with Input / ResponsiveSelect / FilterChip / File Upload. Use `responsive-dialog` for the sheet and the dialog.
- RTL through logical classes only (`ms-/me-/ps-/pe-/start/end`).
- Latin digits. Codes, batch numbers, file names, sizes, money and dates stay LTR inside Arabic (`<bdi dir="ltr">`).
- Copy comes from Figma: Saudi conversational Arabic (never «تم»), «تشغيلة», «المزوّدون». English copy comes from the EN frames.
- Button order: Arabic primary rightmost, English primary last. Outline, never ghost, for text buttons. Gold only for offers.
- Equal-height stat cards (the 4 import summary cards: the English "Products not found" wraps, and the others match its height).
- Focus ring on everything, 44 px targets on touch, `aria-label` on icon buttons (✕, ⋯, remove file). Announce the File Upload states with `aria-live`.
- Hijri is the default calendar.
- Toasts go through `notify.*`.
- Modular per branch: an import only touches the branches in the file that the user's role can access.

## 8. Steps with agents
1. **Map** (1 read-only agent): read this brief, the 6 DESIGN_LOG v1.3 sections and the Figma frames, then write `docs/V1_3_GAPS_MAP.md`. It lists, per frame: the code file, the component, every copy key (AR/EN) and the action / route. Commit.
2. **Shared plumbing** (main chat only):
   - the Excel dependency (after the user's OK)
   - the `file-upload.jsx` port + `/ds` + DS_CHANGES
   - the Calendar month / year change
   - `src/lib/domain/stock-import.js` with vitest tests (headers in AR/EN, every reason, Hijri / Gregorian / serial dates, Arabic digits, top-up vs new batch)
   - the two route files + static `routes.js` registration
   - message keys skeleton

   Commit.
3. **Build in parallel** (each agent owns only its own files and its own message keys):
   - **A, Product sheet:** `product-sheet.jsx` (edit + new), the product-save route body, entry points in `product-detail-view.jsx`, `products-view.jsx` and the «منتج جديد» actions in `stock-frame.jsx`.
   - **B, Import:** `import-dialog.jsx`, the template and error-file writers, the import route body, the ⋯ menu below lg and «ارفع ملف Excel» in `stock-frame.jsx`. Coordinate with A on `stock-frame.jsx`: A adds its button first, B adds after.
   - **C, Small items:** `stock-doc-sheet.jsx` changes, the Movements badge for manual docs, the Dashboard badge removal, `comingSoon` removal (last, after A and B).

   Commit after each.
4. **Connect:** wire every Figma link (see the Links lines in DESIGN_LOG), toasts, `router.refresh()` / DATA_EVENT after writes, and skeletons.
5. **Verify:**
   - lint, build, `npm test`, e2e `--workers=1` (add e2e for create / edit product, import some-errors → import, doc sheet open)
   - `npm run build:pages` + the static checks in §6
   - AR / EN screenshots at 390 / 768 / 1440 against the Figma frames
   - `grep -rn comingSoon src messages` empty
6. **Review:** 1 fresh read-only agent gets this brief + Figma, **not** the builders' notes. It checks copy, order, states and RTL.
7. **Fix and report:** what's done, the Figma differences, and any copy you had to invent.

Commit locally after each step. **Don't push until the user says so.**

## 9. Not in this step
- No delete or archive of products. No editing of batches (cost, expiry) from the product sheet.
- The import **never creates products** (user decision). Unknown codes are error rows.
- No server-side file storage, no background jobs, no import history page (the import doc in Movements is the record).
- No changes to reports or the assistant maths. New products just have no numbers yet.
- No new tour steps. No changes to other modules' pages.
