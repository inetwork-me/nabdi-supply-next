# Nabdi Supply v1.6: product images

Written for: the coding chat that maintains Nabdi Supply (Next.js 16, JS). The design chat wrote this; it doesn't code.

## 1. Role and goal
Today every product shows a category icon tile. v1.6 gives products a real picture, a square image of the box:
- **Marketplace:** product cards, near-expiry deal cards, cart items, the product page, and the «اشتريتها قبل» table.
- **Stock:** the product page, the Products table, and the image upload in **New product** / **Edit product**.
- **My listings:** the table thumbnails.

The category icon stays as the **fallback** for a product with no image. Card data does not change: only the picture is new.

**Done when:**
- Every place above shows the product image (seeded products show the shared placeholder).
- New product requires an image. Edit product can change or remove it.
- An uploaded image survives a reload on the GitHub Pages build (browser storage).
- The New product tour has an image step.
- AR + EN at 390 / 768 / 1440 match Figma.

## 2. Sources of truth
| What | Where |
|---|---|
| Repo | `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web`, origin https://github.com/inetwork-me/nabdi-supply-next.git, branch `master`. Design work is committed locally up to `40d94d6` (docs only) |
| Figma Supply (read-only) | https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply: Marketplace `3:10`, Stock `3:4`, My listings `3:11`. Load `figma:figma-design-to-code`, then `create_session` → `get_design_context` / `get_screenshot` per node id below |
| Nabdi DS (read-only) | https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX (component ids in §5.1) |
| Design log: node ids, AR/EN copy, links, decisions | `docs/DESIGN_LOG.md` → the six sections «v1.6 product images · Wave 1/2/3 · Arabic / English» |
| Design brief this answers | `D:\INetwork\Nabdi\Design Tasks\DESIGN_CHAT_NABDI_SUPPLY_V1_6_PRODUCT_IMAGES.md` |
| Placeholder image | `D:\INetwork\Nabdi\Design Tasks\assets\supply-product-placeholder.png` (Panadol box, square 1615 × 1615, 780 KB) |
| Conventions / data model | `docs/CODING_CONVENTIONS.md`, `docs/DATA_MODEL.md`, `docs/DS_CHANGES.md` |
| Earlier briefs | `CODE_CHAT_NABDI_SUPPLY_V1_BUILD.md`, `…_V1_1_COMPACT_TOP.md`, `…_V1_2_GUIDED_TOURS.md`, `…_V1_3_GAPS.md` |

**Figma wins over code.** Where they differ, follow Figma and list each difference in the report.

## 3. Stack and open questions
- Next.js 16.5, React 19, JS, next-intl, Tailwind tokens from the DS, vitest + Playwright.
- **GitHub Pages build** (`npm run build:pages`, `NEXT_PUBLIC_STATIC_EXPORT=1`, `NEXT_PUBLIC_BASE_PATH`):
  - Routes run in the browser through `src/lib/static/actions.js` + `routes.js`.
  - Data lives in localStorage (`src/lib/static/store.browser.js`).
  - Any new or changed route must be registered there and tested in the Pages build.

**Ask the user before scaffolding:**
1. **Where the uploaded image is stored in the browser.**
   - Recommended: **IndexedDB** (a small `idb-keyval`-style helper, no dependency needed). The product keeps only an `imageId`. This avoids the ~5 MB localStorage limit.
   - Alternative: a data URL inside the product record in localStorage. It's simpler, but a few images fill the quota.
2. **The placeholder file.** Recommended: ship it as `public/images/products/placeholder.webp`, 800 px, about 50 KB, converted once from the PNG. The 780 KB PNG is too heavy for a grid of 8+ cards.

## 4. Tokens
No new tokens. The image surface is the existing ones:
- `bg-card` + `border` + `rounded-lg` (thumbs `rounded-md`)
- image `object-contain`: the whole box is visible, never cropped

Gold stays on the Offer Card's border, badges and CTA, never behind the image. Figma wins; report any difference.

## 5. What's designed

### 5.1 DS components (Nabdi DS, published)
| Component | Figma | New | Code |
|---|---|---|---|
| Service Card (Marketplace product card) | `36:299` | `Media=Icon\|Image`. Image variants `175:303` RTL / `175:283` LTR: a 160 px media band at the top (card surface + 1 px border, `rounded-lg`, image contained), card 452 tall, price row pinned to the bottom | `src/components/nabdi/product-card.jsx` |
| Offer Card (near-expiry deal) | `36:235` | `Media=Icon\|Image`. Image variants `175:360` RTL / `175:337` LTR: a 150 px image area on `card` (was `offer-soft` + 56 px icon), bottom border only, «عرض» + discount badges stay on top. Card 406 | `src/components/nabdi/offer-card.jsx` |
| Cart Item | `37:356` | `Thumb=Icon\|Image` (Type=Product). Thumb 64 `rounded-lg`, card surface + border, image 60 contained | `src/components/nabdi/cart-item.jsx` |
| Skeleton | `13:256` | `Type=Product card` `179:180`: a 160 px block, 3 lines, then a price/button row. Same height as the image card (452) | the loading grid in `src/components/marketplace/market-states.jsx` (or wherever the browse skeleton lives) |
| Image Preview (new) | `182:633` (Inputs page) | Size `md` 400 / `xl` 342 × Dir:<br>• a square thumb (72 / 80, image contained)<br>• file name (Label sm) + meta (Caption muted)<br>• stacked Outline sm «غيّر» (gallery icon) / «شيل» (trash), equal width, «غيّر» on top | new `src/components/nabdi/image-preview.jsx` |
| Table Row | `14:877` | BOOLEAN `Show thumb` (default off): a 36 px square `Thumb` (`rounded-md`, card + border, image contained) at the **start** of the main column, gap 10 | `src/components/nabdi/data-table.jsx` (a `ProductCell` / `thumb` prop) |
| File Upload / File Row | `132:503` / `132:504` | No change. Use Dropzone at lg+ and Button below lg. File Row for uploading / failed. Swap the upload icon to **gallery** for images | `src/components/nabdi/file-upload.jsx` (exists since v1.3) |

**Fallback rule** (all of the above): if the product has no image, render today's category icon tile at the same size, so heights don't change.

### 5.2 Marketplace (page `3:10`)
Section «Market · v1.6 Images» `230:14683`; for each frame the list is AR 1440 / AR 768 · EN 1440 / EN 768:

| Screen | AR | EN | Code |
|---|---|---|---|
| All products | `230:14685` / `230:16704` | `234:25208` / `234:27662` | `browse-view.jsx`: product cards → image variant. Rows stay equal height |
| Near-expiry deals | `230:15299` / `230:17203` | `234:25993` / `234:28345` | Offer Card → image variant |
| Cart | `230:15889` / `230:17673` | `234:26727` / `234:28983` | `cart-view.jsx`: Cart Item → Thumb=Image |
| Loading | `230:16311` | `234:27205` | 8 × Skeleton `Type=Product card` |
| Checkout / Order placed | n/a | n/a | No change (supplier rows only) |

Section «Market · v1.6 Product» `237:20441`, the **product page** (`product-view.jsx`):
- AR `237:20443` / `237:20696` · EN `238:21200` / `238:21704`.
- New card «Card / Product»:
  - The square image at the start: **320** at lg+, **240** at md.
  - Next to it: the name (card title), then category · pack («مستهلكات · علبة فيها 100 قطعة» / "Consumables · Box of 100 pcs").
  - A divider, then 3 fact lines in the Market-card line style, all derived from the offers already on the page:
    - العروض «5 عروض» / Offers "5 offers": the offer count.
    - أرخص سعر «22.40 ر.س» / Cheapest price "SAR 22.40": the min price.
    - أسرع توصيل «خلال يوم» / Fastest delivery "In 1 day": the min delivery.
- **lg+:** the card sits at the top of the start column, above «السوق ومخزونك». The Market card now hugs its content, and the Buy card stretches to the column height with its buttons pinned to the bottom (equal height).
- **md and below:** the card sits between the offers and the Market card. Image and text stay side by side at 768. Below md, stack the image on top (240, centred) above the text.

Section «Market · v1.6 Bought before» `244:90268`, **«اشتريتها قبل»** table:
- AR `244:90270` / `244:90912` · EN `247:125421` / `247:126063`.
- Turn on the row thumb. At md and below the name and meta truncate to one line with an ellipsis.

### 5.3 Stock (page `3:4`)
Section «Stock · v1.6 Product» `237:80825`, the **Stock product page** (`product-detail-view.jsx`):
- AR `237:80831` / `237:81057` · EN `238:81389` / `238:81866`.
- New card «Card / Product» directly under the page actions:
  - The image: **120** (96 at md).
  - The name.
  - The meta: «مستهلكات · علبة فيها 100 قطعة · 10 علب في الكرتون» / "Consumables · Box of 100 pcs · 10 boxes per carton".
  - «الكود NS-GLV-M100» / "Code NS-GLV-M100" (the code stays LTR).
  - Outline sm «غيّر الصورة» / "Change image" (gallery icon) at the end. It opens the Edit sheet with the image group in view (scroll / focus the image group).

Section «Stock · v1.6 Table thumbs» `244:67568`, the **Products table** (`products-view.jsx` / `stock-table.jsx`):
- AR `244:67570` / `244:68482` · EN `247:101829` / `247:102741`.
- Row thumb on. At md and below the name and meta truncate with an ellipsis.

Section «Stock · v1.6 Image upload» `241:61038`, the **image group in the product sheet** (`product-sheet.jsx`, both modes). It is a new **first** group «صورة المنتج *» / "Product image *" (red asterisk), before «الاسم والتصنيف». Same group pattern as the others: the heading outside, then the `Form / Group` card. The sheet body grows with its content.

| # | State | AR | EN | Component + copy (AR / EN) |
|---|---|---|---|---|
| 1 | New · empty (lg+) | `241:61040` | `247:72733` | Dropzone Default: «اسحب صورة المنتج هنا أو اخترها من جهازك» / "Drag the product image here or choose one from your device"<br>Hint: «JPG أو PNG أو WebP · حتى 5 ميجا · المربعة أوضح» / "JPG, PNG or WebP · up to 5 MB · square looks best"<br>Button: «اختر صورة» / "Choose image" |
| 2 | Drag over | `241:61869` | `247:73562` | Dropzone Drag over: «افلت الصورة هنا» / "Drop the image here" |
| 3 | Uploading | `241:62693` | `247:74386` | File Row Uploading: «gloves-l.jpg» + «نرفع الصورة… 60%» / "Uploading… 60%"; Cancel → empty |
| 4 | Upload failed | `241:63523` | `247:75216` | File Row Error: «ما انرفعت الصورة، جرّب مرة ثانية» / "Upload failed. Try again"; Retry / Remove |
| 5 | Picked | `245:68637` | `247:76047` | Image Preview: the file name + «JPG · 480 KB»; «غيّر» re-opens the picker, «شيل» → empty |
| 6 | Wrong type | `241:64354` | `247:76889` | Dropzone Error: «نوع الصورة ما ينفع، ارفع JPG أو PNG أو WebP» / "This image type isn’t supported. Upload a JPG, PNG or WebP" |
| 7 | Too big | `241:65182` | `247:77717` | Dropzone Error: «الصورة أكبر من 5 ميجا، صغّرها وجرّب مرة ثانية» / "The image is over 5 MB. Make it smaller and try again" |
| 8 | Required (on save) | `241:66010` | `247:78545` | Dropzone Error: «ضيف صورة للمنتج» / "Add a product image", together with the existing field errors |
| 10–12 | 768: empty / required / picked | `241:66838` / `241:67529` / `245:69479` | `247:79373` / `247:80064` / `247:80760` | **Button style** below lg: «أرفق صورة» / "Attach image" + hint; error under it |
| 13–14 | Edit · current image | 768 `245:70176` · 1440 `245:70831` | `247:81457` · `247:82112` | Image Preview: the stored file name, meta «الصورة الحالية» / "Current image" |
| 15, 17 | Edit · image removed | 1440 `245:71563` · 768 `245:73018` | `247:82844` · `247:84299` | Empty upload again. Saving without an image shows the required error (an image is required for every product once it is saved through the sheet) |
| 16 | Edit · uploading | `245:72290` | `247:83571` | File Row Uploading → back to the current image |

Toasts stay as approved: «أضفنا المنتج» (New, `218:50955` / `218:51276`) and «حفظنا تعديلات المنتج» (Edit).

### 5.4 My listings (page `3:11`)
Section «Listings · v1.6 Thumbs» `244:107334`:
- Active: AR `244:107336` / `244:108022` · EN `247:126590` / `247:127276` (`listings-view.jsx`).
- Turn on the row thumb. Apply the same to the Paused & drafts and Ended tabs (same table).

## 6. Behaviour
- **Data model** (`docs/DATA_MODEL.md` + seed):
  - The product gets an optional `image`, either `{ id, name, type, size, width, height }` (stored) or `null`.
  - Seeded products have no own image and render the **placeholder**.
  - Listings, offers, cart lines and market offers read the image through the product (`productId`). Don't copy it.
- **Image source helper:** one function, e.g. `productImageSrc(product)`.
  - It returns the stored image (object URL / data URL), or the placeholder `withBasePath('/images/products/placeholder.webp')`, or `null` → category icon fallback.
  - It must work with `NEXT_PUBLIC_BASE_PATH` on Pages.
- **Upload (client):**
  - Accept `image/jpeg, image/png, image/webp`; anything else → state 6.
  - Over 5 MB → state 7.
  - Read the file, draw it to a canvas, **downscale to max 600 px** on the long side, encode **WebP** (fallback JPEG), and store it (see §3 Q1).
  - Show state 3 while processing; on failure show state 4.
  - `alt` = the product name in the page language.
- **Save** (`POST /api/actions/stock/product-save`):
  - New product without an image → `400` with the field error `image` → state 8.
  - The server re-validates type and size.
  - On Pages the route runs in the browser. Keep the stored image in browser storage, keyed by product id.
- **Edit:**
  - Opens with the current image (state 13/14).
  - «شيل» clears it (state 15/17). Saving then needs a new image.
  - «غيّر» goes to uploading (16) and then shows the new image.
  - Cancel restores the old image.
- **Display:** `object-contain` on a `bg-card` square with a border, everywhere. Never crop, never stretch. Lazy-load images below the fold. The 160 px band height is fixed so cards stay equal height.
- **Tours** (`src/components/tours/flows/stock.js` and any v1.5 every-flow tour that walks the product sheet):
  - `stock.newProduct` gets a new **first** step on the image group. Target `data-tour="stock-product-image"`; copy in the tour voice, e.g. «ضيف صورة المنتج: مربعة وواضحة، والعلبة كاملة» / "Add the product image: square and clear, the whole box in view".
  - On the Pages build the tour must not block on a real file picker: the step explains, then Next.
  - Re-run the tour walker so every flow still passes.
- **Responsive:** Dropzone at lg+ and Button style below lg (the same rule as File Upload elsewhere). Product page image 320 / 240 / stacked below md.
- **Links:** every Figma link in the six design-log sections works in code. Two in particular: «غيّر الصورة» → the Edit sheet at the image group, and the «اشتريتها قبل» tab → its table.

## 7. Non-negotiable rules
- RTL via logical classes. The image is at the **start** of every row or card (right in Arabic, left in English).
- Arabic copy from Figma, conversational Saudi (no «تم»). File names, sizes, «JPG / PNG / WebP» and codes stay LTR inside Arabic.
- Arabic primary rightmost, English primary last. Outline, never ghost.
- Gold only for offers: the image surface is never gold.
- Equal-height cards and rows; the fallback icon keeps the same box size.
- DS components only (File Upload, File Row, Image Preview, Button, Field), no native `<input type=file>` UI. Use a hidden input behind the DS trigger, labelled.
- Focus ring on the dropzone and the buttons; 44 px targets; `aria-label` on «غيّر» / «شيل» with the product name.
- Every new or changed route works on GitHub Pages.

## 8. Steps with agents
1. **Map** (1 read-only agent). Write `docs/V1_6_IMAGES_MAP.md`: every place a product icon tile is rendered today, file → component → Figma node from §5, plus the tours that touch the product sheet.
2. **Shared plumbing (main chat only):**
   - Confirm §3 with the user.
   - Add the placeholder to `public/`.
   - Add `productImageSrc` + the image store (browser storage + server/Pages route handling), the data model + seed, and vitest for the helper, the downscale and the validation.
   - Add the DS code changes: Service/Offer Card `media` prop, Cart Item `thumb`, Skeleton product card, new `ImagePreview`, Table `thumb` cell.
3. **Build** (3 agents in parallel, each owning its files):
   - **A, Marketplace:** cards, deals, cart, loading, product page card, «اشتريتها قبل».
   - **B, Stock:** the product page card + «غيّر الصورة», the Products table thumbs, My listings thumbs.
   - **C, Product sheet:** the image group with all states (1–17) for New + Edit, save errors, toasts, and the `stock.newProduct` tour step.
4. **Connect:** links, refresh after save, the image showing everywhere right after an upload (cards, cart, tables, product pages).
5. **Verify:**
   - lint, build, vitest, e2e `--workers=1`
   - `build:pages`: upload → reload → the image is still there
   - the tour walker (all flows PASS)
   - AR/EN screenshots at 390 / 768 / 1440 against the Figma nodes in §5
6. **Review** (1 fresh read-only agent, given this brief + Figma only, not your notes).
7. **Fix, then report:** what changed, the Figma differences, open items.

Commit locally after each step. **Don't push until the user says so.**

## 9. Not in this step
- No image column in the Excel import or template (Upload Excel stays as v1.3).
- One image per product; no gallery, zoom or crop tool.
- Checkout and Order placed summaries don't change (supplier rows only).
- No server-side image hosting or CDN. Pages keeps images in the browser; a real backend comes later.
- Listings, offers and providers can't upload their own picture: they always show the product's image.
