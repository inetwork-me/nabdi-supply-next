# v1.3 gaps: Figma → code map

Read-only mapping for `CODE_CHAT_NABDI_SUPPLY_V1_3_GAPS.md` (step 1). Sources: the brief, `docs/DESIGN_LOG.md` (six «v1.3 gaps · Wave 1/2/3» sections), Figma `JQwXya61gTBSESpw5yfQRy` (Stock page `3:4`), DS `dzx4lpdiQ1hhQP6wON2mLX`, and the working tree on 2026-12-15.

How the copy was read: sheet, dialog, toast and menu copy comes from `get_design_context` text. State-only differences come from frame screenshots: Upload Excel steps 2–7, doc sheets TR/ADJ/IMP, the EN new-product errors, and Movements «Done». Every string below is copied from Figma as drawn, with its punctuation: Arabic `«»`, English `“”`, `…` and `·`.

**Working tree note:** the main chat is already working on the shared plumbing (all uncommitted, not reviewed here):
- `src/components/nabdi/file-upload.jsx` (ported)
- the `common.upload.*` keys
- the `calendar.jsx` month and year Selects
- `src/lib/domain/stock-import.js`, `src/lib/domain/product-form.js` and the tests
- `saveProduct()` and `importBatches()` in `stock-actions.js`
- `src/app/api/actions/stock/{product-save,import}/route.js`

Line numbers below are from that tree.

---

## 0. DS components in this repo (use these, no native inputs)

| Need | File | Export |
|---|---|---|
| Sheet / Dialog / Bottom sheet | `src/components/nabdi/responsive-dialog.jsx` | `ResponsiveDialog` (`kind="sheet"` for the End sheet), `…Content/Header/Title/Description/Body/Footer/Close` |
| ⋯ menu (dropdown ≥ md, bottom sheet < md) | same file | `ResponsiveMenu({ title, items, trigger })`. Row menus already use it via `RowMenu` in `src/components/stock/stock-table.jsx:81` |
| Field + label + description + error | `src/components/ui/field.jsx` | `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldSeparator` |
| Input | `src/components/ui/input.jsx` | `Input` |
| Select | `src/components/nabdi/responsive-select.jsx` | `ResponsiveSelect` |
| Removable alias chips | `src/components/nabdi/filter-chip.jsx` | `FilterChip({ onRemove, removeLabel })` |
| Alerts (destructive / success) | `src/components/ui/alert.jsx` | `Alert`, `AlertTitle`, `AlertDescription` |
| Badges | `src/components/ui/badge.jsx`; stock tone wrapper `src/components/stock/stock-table.jsx:26` | `Badge`, `ToneBadge({ tone })` with `MOVEMENT_TONE` (`use-stock.js:74`) |
| Muted summary / assistant box | `src/components/supply/summary-box.jsx` | `SummaryBox({ lines, children })`. Children render **after** the lines (see 5.4) |
| Buttons | `src/components/ui/button.jsx` | `variant="default" \| "outline"`, `size="sm" \| "default" \| "icon-sm"`, plus a Loading state (spinner) |
| Separator | `src/components/ui/separator.jsx` | `Separator` |
| File Upload + File Row | `src/components/nabdi/file-upload.jsx` (new, ported) | `FileUpload`, `FileRow`, `SHEET_TYPES`, `validateFile`, `useFileSize` |
| Stat cards (import summary) | `src/components/nabdi/stat-card.jsx` | `StatCard`. The Figma cards are value-over-label tiles, not the icon StatCard (see 5.3) |
| Toasts | `src/components/nabdi/notify.js` | `notify.success(title, { description })` |
| Page top actions | `src/components/nabdi/page-header.jsx` | `PageHeader({ extra, secondary, primary, actions })`. Below lg only `extra` plus the round primary show |

Icons (Iconsax names from the Figma layer and component names):
- `edit-2`: Edit product
- `additem`: New product, new
- `document-upload`: Upload Excel, «ارفع ملف ثاني», Choose file
- `document-download`: Download template, Export, download error rows
- `add`: Add batch, alias «أضف»
- `eye`: view
- `document-text`: request quotes
- `nabdi-x`: close
- `tick-circle`: success toast
- `nabdi-loader-circle`: button spinner
- `trash`, `refresh`: File Row remove and retry, as seen in the screenshots
- `more`: ⋯

---

## 5.1 Edit product: `src/components/stock/product-sheet.jsx` (new), `mode="edit"`

### Node ids

| Frame | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Edit | 202:17602 (sheet 202:17679) | 202:18426 (sheet 202:18505) | 205:21347 (sheet 205:21424) | 205:22823 (sheet 205:22902) |
| Field errors | 202:18946 (sheet 202:19023) | — | 205:23976 (sheet 205:24053) | — |
| Saving | 202:19564 (footer 202:19666) | — | 205:25333 (footer 205:25465) | — |
| Saved toast | 202:20802 (toast 202:20935) | 202:20971 (toast 202:21049) | 205:26686 (toast 205:26762) | 205:27788 (toast 205:27866) |
| Products row ⋯ menu | 202:21071 (menu 202:21277) | — | 205:28688 (menu 205:28722) | — |
| Product 768 «Page end actions» | 43:8190 | — | 43:23251 | — |

### Structure

The sheet is `ResponsiveDialog kind="sheet"`, End side, 400 wide, padding 24, gap 24. It becomes a Bottom Sheet below md.

- **Header:** title (`type-title`), description (`type-body-sm` muted), ✕ Close (icon-sm `nabdi-x`).
- **Body:** scrolls. It holds 5 groups. Each group is:
  - a heading outside, `type-label-sm` muted
  - then a «Form / Group» card: card bg, border, `rounded-xl`, p-4, gap-16, with `Separator` between fields.
- **Group 3 «الوحدة والتعبئة»:** Pack size and Carton size sit in one row (two equal columns). In AR, Pack size is on the right (start).
- **Aliases row:** `Field` (label + Input) fills the row. The Outline «أضف» button (icon `add`) sits at the end side, bottom-aligned with the input. FilterChips (with remove) wrap below it, then the note.
- **«أرقام المساعد»:**
  - It is **not** a Form/Group card. It is a muted box (bg-muted, `rounded-lg`, px-4 py-3, gap-8), like `SummaryBox`.
  - It has three lines: label (body-sm muted) at the start and value (`type-label`, 16) at the end. The trend value is `text-success`.
  - The note line comes last.
- **Footer:** two **equal-width** buttons (`flex-1`): Outline «إلغاء» and Default «احفظ التعديلات».

### Copy (proposed keys `stock.productSheet.*`)

| Key | AR (Figma) | EN (Figma) |
|---|---|---|
| `edit.title` | عدّل المنتج | Edit product |
| `edit.description` | عدّل بيانات المنتج. التشغيلات وأسعارها ما تتأثر. | Change the product details. Batches and their prices stay as they are. |
| `groups.name` | الاسم والتصنيف | Name and category |
| `groups.codes` | الأكواد | Codes |
| `groups.packing` | الوحدة والتعبئة | Unit and packing |
| `groups.reorder` | إعادة الطلب | Reordering |
| `groups.assistant` | أرقام المساعد | Assistant numbers |
| `fields.nameAr` | اسم المنتج بالعربي (required *) | Name in Arabic (required *) |
| `fields.nameEn` | اسم المنتج بالإنجليزي (required *) | Name in English (required *) |
| `fields.nameEnHint` | يطلع لما تكون الواجهة بالإنجليزي | Shown when the app is in English |
| `fields.category` | التصنيف (required *) | Category (required *) |
| `fields.code` | كود المنتج (required *) | Product code (required *) |
| `fields.codeHint` | لازم ما يتكرر مع منتج ثاني | Must be unique across your products |
| `fields.aliases` | أكواد وباركودات ثانية (not required) | Other codes and barcodes |
| `fields.aliasesPlaceholder` | اكتب الكود أو امسح الباركود | **Edit: "Type or scan a code" · New: "Type a code or scan a barcode"** (EN differs between the two Figma frames) |
| `fields.aliasAdd` | أضف | Add |
| `fields.aliasesNote` | تساعدك تلقى المنتج بالبحث، وتنقرا من ملف Excel لما تستورد. | They help you find the product in search, and Excel imports read them too. |
| `fields.unit` | الوحدة (required *) | Unit (required *) |
| `fields.packSize` | حجم العبوة (required *) | Pack size (required *) |
| `fields.packSizeHint` | قطعة في العلبة | Pieces per box |
| `fields.cartonSize` | حجم الكرتون (required *) | Carton size (required *) |
| `fields.cartonSizeHint` | علبة في الكرتون | Boxes per carton |
| `fields.leadTime` | مهلة المزوّد (بالأيام) (required *) | Supplier lead time (days) (required *) |
| `fields.leadTimeHint` | كم يوم ياخذ الطلب عادةً لين يوصلك | How many days an order usually takes to arrive |
| `fields.reorderPoint` | نقطة إعادة الطلب (بالعلبة). Edit mode; the unit word follows the product's unit | Reorder point (boxes) |
| `fields.reorderPointHint` | إذا نزل المتاح عنها، يذكّرك المساعد تطلب | When stock drops below it, the assistant reminds you to reorder |
| `assistant.daily30` | متوسط البيع اليومي · 30 يوم | Daily average · 30 days |
| `assistant.daily90` | متوسط البيع اليومي · 90 يوم | Daily average · 90 days |
| `assistant.trend` | الاتجاه | Trend |
| `assistant.value` | `{n} {unit}`, e.g. «42 علبة» | `{n} {unit}`, e.g. "42 boxes" |
| `assistant.note` | يحسبها المساعد من مبيعاتك، وما تنعدّل يدوي. | The assistant works these out from your sales; you can’t edit them. |
| `cancel` | إلغاء | Cancel |
| `edit.save` | احفظ التعديلات | Save changes |
| `saving` | نحفظ… | Saving… |
| `errors.nameAr` | اكتب اسم المنتج بالعربي | Type the Arabic name |
| `errors.codeTaken` | هالكود مستخدم لمنتج ثاني: {name} | **Edit frame: "Another product already uses this code: {name}" · New frame: "This code is used by another product: {name}"** (EN differs) |
| `errors.min1` | لازم يكون 1 أو أكثر | Must be 1 or more |
| `edit.savedTitle` | حفظنا تعديلات المنتج | Product changes saved |
| `edit.savedDescription` | `{name}` (product name only) | `{name}` |

**Not shown in Figma:**
- an error for the English name
- errors for category, unit, lead time, reorder point and carton size
- the validation copy for a duplicate alias

The brief only lists name, code and pack. Proposal: reuse `errors.min1` for carton and lead time, add «لازم يكون 0 أو أكثر» / "Must be 0 or more" for the reorder point, and add a required message for the English name. All of these are invented and must be flagged.

The Arabic-name invalid control in the errors frame shows «اكتب اسم المنتج» / "Type the product name" as an empty-field placeholder. That placeholder is not listed in the brief.

### Button order and states

| Where | AR (right → left) | EN (left → right) |
|---|---|---|
| Sheet footer | «احفظ التعديلات» (Default, rightmost) · «إلغاء» (Outline) | Cancel (Outline) · Save changes (Default, last) |
| Saving | the primary is the Loading variant (opacity 80, spinner), label «نحفظ…» / "Saving…". Cancel stays enabled | same |
| Header | ✕ Close at the end side: left in AR, right in EN | same |

### Actions and Links (DESIGN_LOG Wave 1)

| Trigger | Does |
|---|---|
| Product page «عدّل المنتج» (`product-detail-view.jsx:109`, PageHeader `secondary`, icon `edit-2`) | Opens the sheet in edit mode for `p` |
| Product 768 page-end Outline «عدّل المنتج» (`product-detail-view.jsx:194`, ActionRow) | Same |
| Products row ⋯ «عدّل المنتج» (`products-view.jsx:75`, icon `edit-2`) | Same, for row `r` |
| Close / «إلغاء» / scrim | Closes, back to the page it came from |
| «احفظ التعديلات» | POST `/api/actions/stock/product-save` (route exists). Shows the Saving state. On OK it shows `notify.success` (savedTitle + name), closes, and calls `router.refresh()` / DATA_EVENT. On 422 `invalidFields` it puts the errors on the fields (`takenBy.name` goes into codeTaken) |

Row ⋯ menu order, as drawn and as already coded (AR = EN):
1. «شوف المنتج» (`eye`)
2. «أضف تشغيلة» (`add`)
3. «اطلب تسعير» (`document-text`)
4. «عدّل المنتج» (`edit-2`)

Figma «اطلب تسعير» / "Request quotes" matches `stock.menu.requestQuotes`.

---

## 5.2 New product: same sheet, `mode="new"`

### Node ids

| Frame | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| New (empty) | 217:48768 (sheet 217:49437) | 217:49643 (sheet 217:49709) | 219:61221 (sheet 219:61257) | 219:62869 (sheet 219:62905) |
| Field errors | 218:50084 (sheet 218:50119) | — | 219:64204 (sheet 219:64240) | — |
| Added toast (on Products) | 218:50955 (toast 218:50989) | 218:51276 (toast 218:51311) | 219:65834 (toast 219:65869) | 219:67241 (toast 219:67276) |
| ⋯ menu 768 «منتج جديد» first | 209:35367 (menu 209:35432) | | 212:55870 (menu 212:55905) | |

### Copy (`stock.productSheet.*`)

| Key | AR | EN |
|---|---|---|
| `new.title` | منتج جديد | New product |
| `new.description` | ضيف بيانات المنتج مرة وحدة، وبعدها ضيف تشغيلاته من «أضف تشغيلة» أو من ملف Excel. | Add the product details once, then add its batches from “Add batch” or from an Excel file. |
| `placeholders.nameAr` (stays Arabic in both UIs) | مثل: قفازات نيتريل مقاس L (100 قطعة) | مثل: قفازات نيتريل مقاس L (100 قطعة) |
| `placeholders.nameEn` | e.g. Nitrile gloves size L (100 pcs). Figma AR shows the English example too | e.g. Nitrile gloves size L (100 pcs) |
| `placeholders.category` | اختر التصنيف | Choose a category |
| `placeholders.code` | مثل: NS-GLV-L100 | e.g. NS-GLV-L100 |
| `placeholders.unit` | اختر الوحدة | Choose a unit |
| `placeholders.packSize` | مثل: 100 | e.g. 100 |
| `placeholders.cartonSize` | مثل: 10 | e.g. 10 |
| `placeholders.leadTime` | مثل: 14 | e.g. 14 |
| `placeholders.reorderPoint` | مثل: 500 | e.g. 500 |
| `fields.reorderPointNew` | نقطة إعادة الطلب (بالوحدة) | Reorder point (in units) |
| `new.assistantNote` | المساعد يبدأ يحسب متوسط البيع والاتجاه بعد أول مبيعات لهالمنتج، وما يحتاج منك شي. | The assistant starts working out the daily average and trend after this product's first sales. Nothing to do on your side. |
| `new.submit` | أضف المنتج | Add product |
| `new.addedTitle` | أضفنا المنتج | Product added |
| `new.addedDescription` | {name} · ضيف أول تشغيلة له من «أضف تشغيلة». | {name} · add its first batch from “Add batch”. |
| `stock.actions.newProduct` | منتج جديد | New product |

New-mode differences from Edit:
- no alias chips
- the assistant box has the note only (no lines)
- all hints are the same as Edit (including «قطعة في العلبة» / "Pieces per box", although no unit is picked yet)

The EN errors screenshot shows:
- "Type the product name" as the empty Arabic-name placeholder, plus the error "Type the Arabic name"
- the code error "This code is used by another product: Nitrile gloves size M (100 pcs)"
- the pack-size error "Must be 1 or more"

### Entry points (shared Stock page actions, `stock-frame.jsx` `StockPageTop`)

| Width | Figma | Code today |
|---|---|---|
| lg+ | Page actions, left → right in **both** languages: Outline sm «صدّر القائمة» (`document-download`) · Outline «منتج جديد» (`additem`) · Outline «ارفع ملف Excel» (`document-upload`) · Default «أضف تشغيلة» (`add`). EN Products 1440 node 192:25546: Export list · New product (219:68568) · Upload Excel · Add batch | `extra=[export]`, `secondary=uploadExcel` (comingSoon), `primary=addBatch`. Needs `actions=[newProduct, uploadExcel, addBatch]` or a second extra |
| Empty state | «منتج جديد» · «ارفع ملف Excel» · «أضف تشغيلة» (no export) | `showExport=false` path |
| < lg | Outline sm «صدّر القائمة» · Outline ⋯ icon «More actions» · round primary + | Only export + round primary. ⋯ is missing |

**Figma defect (AR):** on AR Products 1440 (31:60, Page actions 192:25531), «منتج جديد» (218:52409) sits at x=120, under «ارفع ملف Excel» (192:25521, also x=120). The frame is 403 wide, so the rendered screenshot shows only Export · Upload · Add batch. The same happens in the cloned AR frames, e.g. 217:48773. The EN frames are laid out correctly. Follow the brief and EN (4 buttons).

Toast placement: after Add, the toast shows on **Products** (DESIGN_LOG: → Products after 3 s). The brief says «The page stays on Products», so if New is opened from another tab, stay there and refresh.

---

## 5.3 Upload Excel: `src/components/stock/import-dialog.jsx` (new)

`ResponsiveDialog` (dialog ≥ md, 720 wide at 1440 and 704 at 768; Bottom Sheet below md). Header: title + description, ✕ at the end. Footer buttons are content-width (not flex-1) and sit at the **end** side.

### Node ids (dialog node in brackets)

| Step / state | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| 1 Pick | 208:25149 [208:25184] | 208:25402 [208:25437] | 212:34974 [212:35009] | 212:36614 [212:36649] |
| Uploading | 209:26328 [209:26364] | 209:26918 [209:26953] | 212:37801 [212:37836] | 212:41924 [212:41959] |
| File error (1440 wrong type · 768 too big) | 209:26600 [209:26636] | 209:26766 [209:26801] | 212:39260 [212:39295] | 212:40743 [212:40778] |
| Columns mismatch | 209:27059 [209:27095] | 209:27214 [209:27249] | 212:43085 [212:43120] | 212:44543 [212:44578] |
| Check · some errors | 209:30762 [209:30798] | 209:30979 [209:31014] | 212:45708 [212:45743] | 212:47230 [212:47265] |
| Check · all fine | 209:31176 [209:31212] | 209:31319 [209:31354] | 212:48443 [212:48478] | 212:49891 [212:49926] |
| Check · nothing importable | 209:31460 [209:31496] | 209:31658 [209:31693] | 212:51048 [212:51083] | 212:52551 [212:52586] |
| Done (Movements + toast) | 209:35254 (toast 209:35280) | 209:35312 (toast 209:35337) | 212:53764 (toast 212:53790) | 212:54959 (toast 212:54984) |
| ⋯ menu (Products 768) | 209:35367 (menu 209:35432; ⋯ button 209:35359 on 41:6627) | | 212:55870 (menu 212:55905; on 43:14387) | |

### Layout per state (from the screenshots)

**Pick:**
- description
- Template card: muted `rounded-lg`, px-4 py-3, holding:
  - an icon tile (primary-soft, `document-download`) at the start
  - the title (`type-label`) and the file line (body-sm muted)
  - Outline sm «نزّل النموذج» (`document-download`) at the end
- File Upload Dropzone (DS 132:503):
  - type tile (`document-upload`)
  - title (label)
  - hint (caption muted)
  - Outline sm «اختر ملف»
- Columns note:
  - title (label-sm)
  - the columns line
  - the rule line
- Footer: «إلغاء» + **disabled** «تحقق من الملف»

**Uploading:**
- The dropzone is **gone**. A File Row (Uploading) replaces it: file icon tile, name, progress bar, status «نقرا الملف… 60% · 48 ك.ب», and an Outline icon ✕ (cancel).
- The template card and columns note stay.
- The primary shows Loading «نتحقق من الملف…».

**File error:**
- The dropzone shows in its **Error** state: destructive dashed border, warning tile, title, the reason in destructive replacing the hint, «اختر ملف».
- Below it, a File Row in Error: destructive border, warning tile, name, a red status line, and two Outline icon buttons, retry (`refresh`) and remove (`trash`).
- The primary is disabled.

**Columns mismatch:**
- The description changes to step text only: «الخطوة 1 من 3: اختر الملف.»
- Order:
  1. File Row Done («31 صف · 48 ك.ب», remove only)
  2. Destructive Alert (title + body)
  3. Template card
  4. Columns note
- Footer: «إلغاء» + Default «ارفع ملف ثاني» (with the `document-upload` icon).

**Check (all three states):**
- description «الخطوة 2 من 3…»
- File Row Done (remove)
- **4 equal-height stat tiles** (card, border, `rounded-xl`; big number `type-title`, label body-sm muted):
  - the «صفوف جاهزة» number is success
  - the «صفوف فيها أخطاء» number is destructive
  - «تشغيلات جديدة» is foreground
  - the «منتجات مو موجودة» number is warning
  - The **number turns foreground when it is 0** (all fine: errors 0 and not-found 0 are foreground; nothing importable: ready 0 and new 0 are foreground).
  - The EN label "Products not found" wraps, so all 4 tiles take its height (102).

**Some errors:**
- Error card «الصفوف اللي فيها أخطاء»:
  - muted header with Outline sm «نزّل الصفوف اللي فيها أخطاء»
  - then rows with separators. Each row: destructive-soft Badge «صف N» · reason (body-sm) · value (muted, LTR, end-aligned).
  - 1440 shows 7 rows. 768 shows 5 plus a muted «More rows» line.
- Then a muted note paragraph.
- Footer: Outline «ارفع ملف ثاني» (icon) + Default «استورد الصفوف السليمة (24)».

**All fine:**
- Success Alert (`tick-circle`, title + body)
- Footer: **Outline «ارفع ملف ثاني» + Default «استورد 31 صف»**

**Nothing importable:**
- Destructive Alert
- **then** the error card. It shows 4 rows on 1440 and 768, then «و27 صف ثاني في ملف الأخطاء».
- Footer: «إلغاء» + Default «ارفع ملف ثاني» (icon)

### Copy (proposed keys `stock.import.*`)

| Key | AR | EN |
|---|---|---|
| `title` | ارفع ملف Excel | Upload Excel |
| `step1` | ضيف تشغيلات كثير مرة وحدة من ملف. الخطوة 1 من 3: اختر الملف. | Add many batches at once from a file. Step 1 of 3: choose the file. |
| `step1Short` (Columns mismatch) | الخطوة 1 من 3: اختر الملف. | Step 1 of 3: choose the file. |
| `step2` | الخطوة 2 من 3: راجع الصفوف قبل ما تستورد. | Step 2 of 3: review the rows before you import. |
| `template.title` | نموذج الاستيراد | Import template |
| `template.file` | nabdi-stock-template.xlsx · فيه الأعمدة المطلوبة وصف مثال | nabdi-stock-template.xlsx · has the required columns and a sample row |
| `template.download` | نزّل النموذج | Download template |
| `drop.title` | اسحب الملف هنا أو اختره من جهازك | Drag the file here or choose it from your device |
| `drop.hint` | ‏Excel ‏(.xlsx) أو CSV · لين 5 ميقا | Excel (.xlsx) or CSV · up to 5 MB |
| `drop.pick` | اختر ملف | Choose file |
| `columns.title` | أعمدة النموذج بالترتيب | Template columns, in order |
| `columns.list` | كود المنتج · رقم التشغيلة · الفرع · الكمية · تكلفة الوحدة · سعر البيع · تاريخ الانتهاء | Product code · Batch number · Branch · Quantity · Unit cost · Selling price · Expiry date |
| `columns.rule` | تاريخ الانتهاء بالهجري أو الميلادي، مثل 1449/03/15 أو 2027/09/10. الكمية بوحدة المنتج، والمنتج لازم يكون موجود عندك. | Expiry date in Hijri or Gregorian, like 1449/03/15 or 2027/09/10. Quantity is in the product's unit, and the product must already be in your list. |
| `check` | تحقق من الملف | Check file |
| `checking` | نتحقق من الملف… | Checking the file… |
| `cancel` | إلغاء | Cancel |
| `row.reading` | نقرا الملف… {pct}% · {size} | Reading the file… {pct}% · {size} |
| `row.done` | {rows} صف · {size} | {rows} rows · {size} |
| `row.typeError` | نوع غير مدعوم | Unsupported type |
| `row.sizeError` | {size} · أكبر من الحد | {size} · over the limit |
| `errors.type` | هالنوع ما ينفع. ارفع ملف Excel أو CSV | This file type won't work. Upload an Excel or CSV file |
| `errors.size` | الملف أكبر من 5 ميقا. قسّمه لملفين أو احذف الأعمدة الزايدة | The file is larger than 5 MB. Split it into two files or delete the extra columns |
| `mismatch.title` | أعمدة الملف ما تطابق النموذج | The file's columns don't match the template |
| `mismatch.body` | ناقص عمودين: سعر البيع وتاريخ الانتهاء. نزّل النموذج وانسخ بياناتك فيه، وارفعه من جديد. | Two columns are missing: Selling price and Expiry date. Download the template, copy your data into it and upload it again. |
| `uploadAnother` | ارفع ملف ثاني | Upload another file |
| `stats.ready` | صفوف جاهزة | Rows ready |
| `stats.errors` | صفوف فيها أخطاء | Rows with errors |
| `stats.newBatches` | تشغيلات جديدة | New batches |
| `stats.notFound` | منتجات مو موجودة | Products not found |
| `errorList.title` | الصفوف اللي فيها أخطاء | Rows with errors |
| `errorList.download` | نزّل الصفوف اللي فيها أخطاء | Download rows with errors |
| `errorList.row` | صف {n} | Row {n} |
| `errorList.more` (ICU plural) | «وصفين ثانيين في ملف الأخطاء» (2) · «و27 صف ثاني في ملف الأخطاء» (27) | "And 2 more rows in the error file" · "And 27 more rows in the error file" |
| `someErrors.note` | الصفوف اللي فيها أخطاء ما تنستورد. صلّحها في الملف وارفعه مرة ثانية، أو استورد السليمة الحين. صفين من الجاهزة يزيدون كمية تشغيلات موجودة. | Rows with errors won't be imported. Fix them in the file and upload it again, or import the good rows now. Two of the ready rows add quantity to batches you already have. |
| `importGood` | استورد الصفوف السليمة ({n}) | Import good rows ({n}) |
| `allFine.title` | كل الصفوف سليمة | All rows are fine |
| `allFine.body` | 29 تشغيلة جديدة، وصفين يزيدون كمية تشغيلات موجودة عندك. التشغيلات تنضاف للفروع اللي في الملف. | 29 new batches, and 2 rows add quantity to batches you already have. Batches are added to the branches in the file. |
| `importAll` | استورد {n} صف | Import {n} rows |
| `none.title` | ما فيه صف يصلح للاستيراد | No rows can be imported |
| `none.body` | أغلب الأخطاء: المنتج غير موجود (18 صف) وتاريخ الانتهاء فات (9 صفوف). صلّح الملف وارفعه مرة ثانية. | Most errors: product not found (18 rows) and expiry date passed (9 rows). Fix the file and upload it again. |
| `reasons.productNotFound` | المنتج غير موجود، أضفه أول | Product not found, add it first |
| `reasons.branchNotFound` | الفرع مو موجود عندك | Branch not found in your account |
| `reasons.qty` | الكمية لازم تكون رقم أكبر من صفر | Quantity must be a number above zero |
| `reasons.priceBelowCost` | سعر البيع أقل من تكلفة الوحدة | Selling price is below the unit cost |
| `reasons.expired` | تاريخ الانتهاء فات | Expiry date has passed |
| `reasons.duplicateBatch` | رقم التشغيلة مكرر في الملف | Batch number repeated in the file |
| `reasons.expiryUnclear` **(not in Figma, brief §3 proposal)** | تاريخ الانتهاء مو واضح. اكتبه مثل 1449/03/15 أو 2027/09/10 | Expiry date isn't clear. Write it like 1449/03/15 or 2027/09/10 |
| `reasons.unitCost` **(not in Figma, brief §3 proposal)** | تكلفة الوحدة لازم تكون رقم | Unit cost must be a number |
| `doneTitle` | أضفنا {n} تشغيلة | Added {n} batches |
| `doneDescription` | من {file} · تلقاها في الحركات باسم «إضافة يدوية». | From {file} · find them in Movements as “Added by hand”. |
| `menu.more` (⋯ aria-label) | (Figma layer «More actions»; reuse `stock.actions.more` «خيارات أكثر» / "More options") | |
| `menu.newProduct` | منتج جديد (`additem`) | New product |
| `menu.uploadExcel` | ارفع ملف Excel (`document-upload`) | Upload Excel |
| `menu.downloadTemplate` | نزّل نموذج الاستيراد (`document-download`) | Download import template |

The `none.body` and `allFine.body` text is built from counts. Make them ICU messages with plurals: AR «صفين / صف / صفوف»; EN singular and plural.

Do **not** use the existing `common.upload.*` copy (from the Provider Portal port) for this dialog. It differs from these Figma strings:

| `common.upload` key | Current value | Figma (this dialog) |
|---|---|---|
| `dropTitle` (EN) | "Drag a file here…" | "Drag the file here…" |
| `hint` | | `drop.hint` |
| `errType` | | `errors.type` |
| `errSize` | | `errors.size` |
| `uploading` | «نرفع الملف… {pct}%» | «نقرا الملف… {pct}% · {size}» |

So `FileUpload` and `FileRow` need caller-supplied text, which the ported file says it supports (`statusText` / `detail`).

### Button order

| State | AR (right → left; group at the left/end) | EN (left → right; group at the right/end) |
|---|---|---|
| Pick / Uploading / File error | [Default «تحقق من الملف» (disabled; Loading «نتحقق من الملف…»)] · [Outline «إلغاء»] | Cancel · Check file |
| Columns mismatch | «ارفع ملف ثاني» (Default, icon) · «إلغاء» | Cancel · Upload another file |
| Some errors | «استورد الصفوف السليمة (24)» (Default) · «ارفع ملف ثاني» (Outline, icon) | Upload another file · Import good rows (24) |
| All fine | «استورد 31 صف» · «ارفع ملف ثاني» (Outline) | Upload another file · Import 31 rows |
| Nothing importable | «ارفع ملف ثاني» (Default) · «إلغاء» | Cancel · Upload another file |
| Stock 768 page actions | EN: Export list · ⋯ · round + | AR left → right: «صدّر القائمة» · ⋯ · round + |

### Actions and Links (DESIGN_LOG Wave 2)

| Control | Action |
|---|---|
| Products 1440 «ارفع ملف Excel» (192:25521 / EN 192:25536), Empty state (192:25742 / 192:25775), 768 ⋯ → «ارفع ملف Excel» | Open the dialog at Pick |
| ⋯ → «منتج جديد» | Product sheet `mode="new"` |
| ⋯ → «نزّل نموذج الاستيراد» / «نزّل النموذج» | Browser-built `nabdi-stock-template.xlsx`: header row in the UI language plus one sample row |
| Dropzone / «اختر ملف» | Pick, which starts reading at once (Uploading) and then goes to Check automatically. Figma prototype: Uploading → 1.5 s → Some errors |
| File error retry / «اختر ملف» | Pick again (Uploading) |
| «ارفع ملف ثاني», File Row remove (trash) | Back to Pick (step 1, empty) |
| File Row ✕ while reading | Cancel reading, back to Pick |
| ✕ / «إلغاء» / scrim | Close the dialog (stay on the current tab) |
| «نزّل الصفوف اللي فيها أخطاء» | Browser-built `<file>-errors.xlsx` with an added reason column |
| «استورد …» | POST `/api/actions/stock/import` `{ fileName, rows }`. On OK: close, `router.push('/stock/movements')`, then `notify.success(doneTitle, doneDescription)`. Prototype: → Done → 3 s → Movements |

### Done (Movements)

Two new rows show on top:
- Badge **Info** «إضافة يدوية» / "Added by hand"
- Reference cell: `IMP-1448-003` over the second line «من ملف Excel» / "From Excel file"
- Date «2 رجب 1448 · 11:05 ص»
- Quantity +180 / +300 (success)
- The count changes from «312» to «314 حركة» / "314 movements"

New key `stock.movements.refs.import`: «من ملف Excel» / "From Excel file". The existing `refs.manual` is «إضافة يدوية».

The toast in Figma sits at the bottom start side. The DS Toast says bottom-end on desktop and top on mobile, so keep the app's Sonner placement.

---

## 5.4 Stock document sheet: `src/components/stock/stock-doc-sheet.jsx` (update)

### Node ids (sheet node in brackets)

| Doc | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Write-off WO-1448-012 | 215:44852 [215:44879] | 215:44996 [215:45022] | 219:52040 [219:52068] | 219:53458 [219:53484] |
| Adjustment ADJ-1448-021 | 215:45134 [215:45161] | 215:45272 [215:45298] | 219:54444 [219:54472] | 219:55681 [219:55707] |
| Transfer TR-1448-006 | 215:45410 [215:45437] | 215:45551 [215:45577] | 219:56634 [219:56662] | 219:57874 [219:57900] |
| Added by hand IMP-1448-003 | 215:45692 [215:45719] | 215:45917 [215:45943] | 219:58830 [219:58858] | 219:60165 [219:60191] |

### Figma content per doc

| Doc | Title | Description | Summary rows (in order) | Lines |
|---|---|---|---|---|
| WO | سند إتلاف WO-1448-012 / Write-off WO-1448-012 | 1 رجب 1448 · 9:15 ص / 1 Rajab 1448 · 9:15 AM | النوع [Badge destructive-soft «إتلاف»] · الفرع فرع النخيل · سجّله سعد الدوسري · السبب انتهت صلاحيتها / Expired | شاش معقم 10×10 سم (100) · تشغيلة B-2605-0117 · −40 علبة / −40 boxes (destructive) |
| ADJ | سند تعديل جرد ADJ-1448-021 / Stock adjustment ADJ-1448-021 | 28 جمادى الآخرة 1448 · 8:45 ص | النوع [Badge outline «تعديل» / Adjustment] · الفرع · سجّله · السبب جرد شهري / Monthly count | سرنجات 5 مل (100 حبة) · B-2612-0115 · −2 علبة / −2 boxes |
| TR | سند تحويل TR-1448-006 / Transfer TR-1448-006 | 28 جمادى الآخرة 1448 · 11:30 ص | النوع [Info «تحويل»] · من فرع فرع النخيل · إلى فرع فرع العليا · سجّله حصة الزهراني · السبب تحويل من فرع النخيل / Transfer from Al Nakheel | محلول ملحي 0.9% 500 مل · B-2610-0402 · +60 عبوة / +60 bags (success) |
| IMP | إضافة يدوية IMP-1448-003 / Added by hand IMP-1448-003 | 2 رجب 1448 · 11:05 ص | النوع [Info «إضافة يدوية» / Added by hand] · الفرع «فرع العليا · فرع النخيل» / "Al Olaya · Al Nakheel" · سجّله ريم العتيبي. **No reason row** | 7 lines, each: name · «تشغيلة B-2612-014x» · **branch on a 3rd line** · +N علبة. List scrolls |

All existing `movements.doc_proposed.*` keys match the Figma strings:
- the titles
- `description` «{date} · {time}»
- `branch`, `fromBranch`, `toBranch`, `by`, `reason`
- `lines` «المنتجات» / "Products"
- `batch` «تشغيلة {batch}»
- `viewProduct` «شوف المنتج»
- `close` «سكّر» / "Close"

Only new keys are needed:
- `stock.movements.types.manual`: «إضافة يدوية» / "Added by hand". Or reuse `refs.manual`, but a type key keeps the filters clean.
- `MOVEMENT_TONE.manual = 'info'`

### Differences: Figma vs current code

| # | Figma | `stock-doc-sheet.jsx` today |
|---|---|---|
| 1 | The «النوع» row is the **first** summary line (label start, Badge end) | The type is passed as `SummaryBox` children, which render **after** the lines, so it is last |
| 2 | Summary values are Label **sm** (14, `type-label-sm`); labels body-sm muted | `SummaryBox` values are `type-label` (16). Needs a size prop or local rows |
| 3 | Manual doc: Badge **Info** «إضافة يدوية» | `moveType = 'receive'` → `success` «استلام» |
| 4 | Import doc: branch row = all `branchIds` joined with « · » | A single `f.branch(doc.branchId)` |
| 5 | Import lines show the line's branch on a 3rd line (muted) | No branch per line |
| 6 | Lines sit in a **bordered card** (`rounded-xl`, border, px-4) with separators between lines; heading «المنتجات» is `type-label` (16) above the card | A flat list with separators, no card; heading `type-label` ✓ |
| 7 | Line = start column (name label-sm, batch body-sm muted, [branch]) + **End column** (end-aligned, gap 6): qty on top (number then unit word, success/destructive, label-sm), Outline **sm** «شوف المنتج» below | Qty and button inline in one row: name · qty · button |
| 8 | Qty reads «−40 علبة» / "−40 boxes", «+60 عبوة» / "+60 bags" | `signed(qty) + f.unit(...)`. OK, keep `<bdi dir="ltr">` on the number |
| 9 | Manual doc has no reason row; the other three always show one | Same (`doc.type !== 'manual'`) ✓ |
| 10 | Footer: one Outline «سكّر» (size default) at the **end** side (left in AR, right in EN) | `ResponsiveDialogFooter` with one Outline ✓. Check that it is end-aligned and not full width |
| 11 | Body scrolls (IMP 7 lines) | `ResponsiveDialogBody` ✓ |
| 12 | Badge tones: WO destructive-soft, ADJ outline, TR info, IMP info | `MOVEMENT_TONE` ✓ except manual |
| 13 | Movements list: an IMP `receive` row shows the Info «إضافة يدوية» badge and ref line «من ملف Excel» | `movements-view.jsx:111` always uses `m.type`. Line 79 uses `party.kind === 'manual'` → «إضافة يدوية» as the ref text, while Figma's import ref line is «من ملف Excel» |
| 14 | 768: same 400 sheet, end side | ✓ |

Links (DESIGN_LOG Wave 3):
- Movements 1440 rows WO/TR/ADJ and 768 Row 2/5/6 open the sheet; so do the Done «إضافة يدوية» rows (IMP sheet).
- Close / «سكّر» / scrim go back to Movements.
- «شوف المنتج» opens `/stock/products/<id>`. It is wired in code for every line; Figma wires only IMP line 1.

Seed note: `data/seed/stockDocs.json` has no `manual` doc (5 WO, 1 TR, 1 ADJ). The IMP sheet only appears after an import.

---

## 5.5 Calendar: `src/components/nabdi/calendar.jsx` (DS change, in progress in the working tree)

DS nodes:
- Calendar 30:1290: 8 symbols (Hijri/Gregorian × Single/Range × LTR/RTL): 30:152, 30:296, 30:438, 30:580, 30:722, 30:864, 30:1006, 30:1148
- example «Month + year pickers» 139:2407

What the example shows:
- The header is: arrow-prev · [Month Select (fills) + Year Select] · arrow-next.
- The other calendar's range line stays under the row: «Nov – Dec 2026» / «2026 … ديسمبر».
- The lists open as a dropdown, with a check on the current item. They are Bottom Sheets below md.
- Month names:
  - Hijri AR: محرم … ذو الحجة
  - Hijri EN: "Jumada II"
- Year labels: «1448هـ» (no space) in AR, "1448 AH" in EN.

DS note text (139:2407): "Years list: 1440–1460 AH in Hijri, 2018–2040 in Gregorian, the selected year scrolled into view. Below md the lists open as Bottom Sheets."

Copy for `common.calendar.*` (or the local `T` table already in calendar.jsx):
- `month`: الشهر / Month (Select aria-label)
- `year`: السنة / Year

Neither label is visible in Figma; both are aria only.

The working-tree code uses `YEAR_RANGE` 1440–1460 / 2018–2040, narrowed to minDate/maxDate. That matches the **DS**, not the brief (see differences).

---

## 5.6 Dashboard › Purchasing badge

- Remove `src/components/dashboard/purchasing-view.jsx:142-147`: the `<div className="mt-auto pt-2"><Badge variant="outline" tone="solid"><Icon name="magic-star" />…autoReorderSoon</Badge></div>`.
- Remove the key `purchasing.alerts.autoReorderSoon`:
  - `messages/ar/dashboard.json:175` «قريباً: إعادة طلب تلقائي عبر NabdiTech»
  - `messages/en/dashboard.json:175` "Soon: auto-reorder via NabdiTech"
- No Figma frame (user decision). Check that the SectionCard still has equal height without the `mt-auto` spacer (equal-height rule).

---

## 5.7 `comingSoon`: current hits (`grep -rn comingSoon src messages`)

```
src/components/stock/product-detail-view.jsx:109:  secondary={{ label: t('actions.editProduct'), icon: 'edit-2', onClick: actions.comingSoon }}
src/components/stock/product-detail-view.jsx:194:  <Button variant="outline" onClick={actions.comingSoon}>
src/components/stock/products-view.jsx:75:         { key: 'e', label: t('menu.editProduct'), icon: 'edit-2', onSelect: actions.comingSoon },
src/components/stock/stock-frame.jsx:22:           const Ctx = React.createContext({ addBatch: () => {}, writeOff: () => {}, comingSoon: () => {} })
src/components/stock/stock-frame.jsx:23:           /** { addBatch(productId?), writeOff(batchId?, onlyIds?), comingSoon() }; … */
src/components/stock/stock-frame.jsx:54:           comingSoon: () => notify.info(tc('comingSoon')),
src/components/stock/stock-frame.jsx:114:          secondary={{ label: t('actions.uploadExcel'), icon: 'document-upload', onClick: () => notify.info(tc('comingSoon')) }}
messages/ar/common.json:107:  "comingSoon": "هالخطوة تجهز في موجة جاية.",
messages/en/common.json:107:  "comingSoon": "This step arrives in a later wave.",
```

Suggested context shape: `{ addBatch, writeOff, editProduct(productId), newProduct(), importExcel(), downloadTemplate() }`. The product sheet and import dialog mount in `StockActionsProvider`, next to `AddBatchSheet` and `WriteOffDialog`. After `StockPageTop` drops the `tc('comingSoon')` call, `tc` is unused there (line 72).

---

## Differences found

### Brief vs Figma (Figma wins)

1. **Aliases note:** the brief has «…وتقرا من ملف Excel…»; Figma has «…**وتنقرا** من ملف Excel لما تستورد.»
2. **All fine footer:** the brief lists only the primary «استورد 31 صف». Figma also has Outline «ارفع ملف ثاني» (AR and EN).
3. **Nothing importable:** Figma also shows the error card (4 rows + «و27 صف ثاني في ملف الأخطاء») with the download button under the Alert. The brief mentions only the Alert and footer.
4. **Columns mismatch:** the description drops the first sentence: «الخطوة 1 من 3: اختر الملف.» / "Step 1 of 3: choose the file."
5. **Columns mismatch body order:** File Row Done → Alert → Template card → Columns note. The dropzone is hidden; the brief doesn't say.
6. **768 "more rows" line:** Figma uses the AR dual «وصفين ثانيين في ملف الأخطاء» (some errors, 2 rows) and «و27 صف ثاني في ملف الأخطاء». The brief pattern is «و N صف ثاني…», so this needs ICU plurals.
7. **Some-errors note:** the brief ends in «…». The full Figma text adds «صفين من الجاهزة يزيدون كمية تشغيلات موجودة.» / "Two of the ready rows add quantity to batches you already have."
8. **Uploading state:** the dropzone is replaced by the File Row (DS rule). In File error, **both** the error dropzone and the error File Row (retry + remove) show.
9. **Stat tile numbers:** they turn foreground when the value is 0 (no tone). The brief gives fixed tones per card.
10. **Year range:** the brief says the field's min/max, otherwise the current year ±10. The DS example 139:2407 says 1440–1460 AH / 2018–2040 (the working-tree code follows the DS).
11. **Static routes:** the brief says to register `stock/product-save` and `stock/import` in `src/lib/static/routes.js`. That file is an empty stub (`ROUTES = []`), and `scripts/build-pages.mjs` writes the real list from `src/app/api` at build time. Nothing to register by hand; just check that the Pages build picks the two new routes up.
12. **⋯ More actions below lg:** Figma draws it only on Products 768 (41:6627 / 43:14387). The Upload Excel 768 clones (Page actions 156/160 wide) and the other tabs don't have it. The brief says every Stock tab (shared actions). Follow the brief.
13. **Brief §5.3 «Done» toast:** it is drawn at the bottom-start side, while the DS Toast says bottom-end. Keep Sonner's placement.

### DESIGN_LOG vs Figma

14. **New product in AR page actions:** DESIGN_LOG Wave 3 says it was added to all 25 AR 1440 page-action rows. In the AR frames (e.g. 31:60, 217:48773) it is **covered by «ارفع ملف Excel»** (both at x=120 in a 403-wide frame) and does not show in renders. The EN frames are correct.
15. **⋯ menu content:** DESIGN_LOG Wave 2 lists the 768 menu as «ارفع ملف Excel» · «نزّل نموذج الاستيراد». Wave 3 adds «منتج جديد» first, and Figma has all 3 (✓ brief).

### Figma inconsistencies to decide

16. **EN alias placeholder:** "Type or scan a code" (Edit 205:21447) vs "Type a code or scan a barcode" (New 219:61280). The AR is the same in both: «اكتب الكود أو امسح الباركود». Suggest the New wording.
17. **EN duplicate-code error:** "Another product already uses this code: {name}" (Edit errors 205:24071) vs "This code is used by another product: {name}" (New errors 219:64240). Pick one key.
18. **Template EN header:** Figma says "Batch number". Working-tree `stock-import.js COLUMN_TITLES.en.batchNo` is "Batch no.", so the template header should be "Batch number".
19. **Missing copy:** Figma has no copy for:
    - the empty English-name error
    - category, unit, carton, lead-time and reorder-point errors
    - a duplicate or empty alias
    - the two import reasons the brief proposes (expiry unclear, unit cost)

    Invent and flag them, or ask.

### Figma vs current code

20. **Page actions** (`stock-frame.jsx:111-115`):
    - «منتج جديد» is missing.
    - «ارفع ملف Excel» calls comingSoon.
    - The ⋯ menu below lg is missing.
    - `PageHeader` hides `secondary` below lg and has no ⋯ slot, so the ⋯ must go in through `extra` (as a ready node) after Export.
21. **Doc sheet:** see the 5.4 table (type row order, value size, manual badge and tone, multi-branch row and line branch, lines card, End column layout).
22. **Movements list:** the manual/import badge is «استلام» (success) today; Figma has «إضافة يدوية» (info). The import ref second line should read «من ملف Excel».
23. **`common.upload.*` (ported):** this copy differs from the Upload Excel Figma copy. Pass text in from `stock.import.*`.
24. **Product data:** `category` and `unit` are stored as `{ar,en}` objects, not ids (seed `products.json`), so the Selects need a stable value, e.g. `category.en`. Seed gloves aliases are `["NG-M-100"]`; Figma also shows `6281100457310` (demo only).
25. **Assistant numbers** use the `SummaryBox` look (muted). Figma values are `type-label` (16), and trend is `text-success` when > 0. For a new product (null values), show the note only.
