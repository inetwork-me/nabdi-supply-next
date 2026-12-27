Written for: the coding chat that maintains Nabdi Supply (Next.js).

Code **v1.6 product images**: a real product picture instead of the category icon on:
- Marketplace cards, near-expiry deals, cart, loading skeleton, product page, «اشتريتها قبل»
- the Stock product page and the Products table
- the My listings table
- New / Edit product: a new required image upload, with every state

The category icon stays as the fallback for a product with no image.

Done = every place above shows the image (seeded products use the shared placeholder), an uploaded image survives a reload on the GitHub Pages build, and the New product tour has an image step.

**Read first, fully:** `D:\INetwork\Nabdi\Nabdi Supply\CODE_CHAT_NABDI_SUPPLY_V1_6_PRODUCT_IMAGES.md`.

**Sources:**
- Repo: `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web` (origin https://github.com/inetwork-me/nabdi-supply-next.git, `master`).
- Figma (read-only): https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy/Nabdi-Supply, pages Marketplace `3:10`, Stock `3:4`, My listings `3:11`. Node ids are in the brief §5. Load `figma:figma-design-to-code` first.
- Nabdi DS (read-only): https://www.figma.com/design/dzx4lpdiQ1hhQP6wON2mLX:
  - Service Card `36:299` and Offer Card `36:235` (`Media=Image`)
  - Cart Item `37:356` (`Thumb=Image`)
  - Skeleton `Type=Product card` `179:180`
  - Image Preview `182:633` (new)
  - Table Row `14:877` (`Show thumb`)
  - File Upload `132:503` / File Row `132:504`
- `docs/DESIGN_LOG.md` → the six «v1.6 product images · Wave 1/2/3» sections (copy, links, decisions).
- Placeholder: `D:\INetwork\Nabdi\Design Tasks\assets\supply-product-placeholder.png`.

**Ask me before scaffolding:**
1. Image storage in the browser. Recommended: IndexedDB, with the product keeping an `imageId`.
2. The placeholder as `public/images/products/placeholder.webp` (800 px, about 50 KB).

**Rules:**
- Figma wins; report every difference. DS components only (no native file-input UI). Logical RTL classes.
- The image goes at the start of every row or card. It is square, `object-contain` (the whole box, never cropped) on `bg-card` + border.
- Cards stay equal height. The fallback icon keeps the same box size.
- Arabic primary rightmost, English primary last. Outline, not ghost. Gold only for offers, never behind an image.
- Saudi Arabic copy from Figma (no «تم»). File names, sizes and codes stay LTR in Arabic.
- Upload rules:
  - JPG / PNG / WebP, up to 5 MB.
  - Downscale to 600 px WebP in the browser.
  - The server re-validates.
  - `alt` = the product name.
- Every new or changed route works on the GitHub Pages build (`src/lib/static/routes.js`; test with `npm run build:pages`).

**Steps:**
1. **Map:** 1 read-only agent writes `docs/V1_6_IMAGES_MAP.md`.
2. **Plumbing (you alone):**
   - the placeholder in `public/`
   - `productImageSrc` + the image store, the data model + seed, with vitest
   - the DS code changes: card `media`, cart `thumb`, skeleton product card, `ImagePreview`, table `thumb` cell
3. **Build:** 3 agents in parallel, each in its own files.
   - A: Marketplace (cards, deals, cart, loading, product page card, «اشتريتها قبل»).
   - B: Stock product page card + «غيّر الصورة», Products table and My listings thumbs.
   - C: the product sheet image group, states 1–17 for New + Edit, plus the `stock.newProduct` tour image step.
4. **Connect:** every Figma link; the image shows everywhere right after an upload.
5. **Verify:**
   - lint, build, vitest, e2e `--workers=1`
   - `build:pages`: upload → reload → the image is still there
   - the tour walker (all flows PASS)
   - AR/EN screenshots at 390 / 768 / 1440 against Figma
6. **Review:** 1 fresh read-only agent, given the brief + Figma only.
7. **Fix, then report.**

Commit locally after each step. **Don't push until I say so.**
