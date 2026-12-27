# v1.6 product images · code map

Read-only map at `67b20f3`, written before coding (brief `CODE_CHAT_NABDI_SUPPLY_V1_6_PRODUCT_IMAGES.md` §8 step 1). Figma ids from brief §5.

## 1. Where a product is drawn
### DS components (changed once, in the plumbing step 08330b9)
| File | Component | v1.6 | Figma |
|---|---|---|---|
| `src/components/nabdi/product-card.jsx` | `ProductCard` | `media` node → 160 band; `ProductCardSkeleton` (452) | Service Card `36:299` Media=Image `175:303` / `175:283`; Skeleton `179:180` |
| `src/components/nabdi/offer-card.jsx` | `OfferCard` | `media` node → 150 area on `card`, bottom border | Offer Card `36:235` Media=Image `175:360` / `175:337` |
| `src/components/nabdi/cart-item.jsx` | `CartItem` | `thumb` node (64). The end column stays the **last child div** (tour `CART_BIN`) | Cart Item `37:356` Thumb=Image |
| `src/components/nabdi/data-table.jsx` | `TwoLine` | `thumb` node → 36 thumb at the start, gap 10 | Table Row `14:877` Show thumb |
| `src/components/nabdi/image-preview.jsx` (new) | `ImagePreview` | md 72 / xl 80 thumb, name + meta, Outline «غيّر» / «شيل» | Image Preview `182:633` |
| `src/components/nabdi/product-image.jsx` (new) | `ProductImage`, `useProductImageSrc` | stored (IndexedDB) → placeholder → category icon on error | — |
| `src/components/nabdi/file-upload.jsx` | `FileUpload`, `FileRow` | unchanged; pass `types={IMAGE_TYPES}` and `icon="gallery"` | `132:503` / `132:504` |
| `src/lib/domain/market-view.js:27-29` | `categoryIcon` | stays the fallback icon | — |

### In scope
| File:line (at 67b20f3) | Screen | Figma AR 1440 / 768 · EN 1440 / 768 |
|---|---|---|
| `marketplace/browse-view.jsx:88-111` ProductCard grid (`mkt-product`) | All products | `230:14685` / `230:16704` · `234:25208` / `234:27662` |
| `marketplace/browse-view.jsx:190-212` OfferCard (`mkt-deal`) | Deals | `230:15299` / `230:17203` · `234:25993` / `234:28345` |
| `marketplace/browse-view.jsx:242` TwoLine (`mkt-bought-row`) | Bought before | `244:90270` / `244:90912` · `247:125421` / `247:126063` |
| `marketplace/cart-view.jsx:154-156` CartItem (`mkt-cart-line`) | Cart | `230:15889` / `230:17673` · `234:26727` / `234:28983` |
| `marketplace/market-frame.jsx:66-91` `CardSkeletons` / `MarketLoading` (also used by `MarketError` `:112`) | Loading | `230:16311` · `234:27205` |
| `marketplace/product-view.jsx:105-142` (new «Card / Product») | Product page | `237:20443` / `237:20696` · `238:21200` / `238:21704` |
| `stock/products-view.jsx:79-93` TwoLine (`stock-product-row`) | Stock › Products | `244:67570` / `244:68482` · `247:101829` / `247:102741` |
| `stock/product-detail-view.jsx:107-119` (new «Card / Product» under the page actions) | Stock › product page | `237:80831` / `237:81057` · `238:81389` / `238:81866` |
| `stock/product-sheet.jsx:197` (new first group before `ps-g-name`) | New / Edit sheet | section `241:61038`, states 1–17 |
| `listings/listings-view.jsx:123-126` (all 3 tabs) | My listings | `244:107336` / `244:108022` · `247:126590` / `247:127276` |

### Out of scope (product name cells, no thumb)
Checkout / Order placed, product page skeleton, Stock movements / near-expiry / batches, listing detail / dialogs / sheet, PO, RFQ, Receiving, Sales orders, Invoices, Assistant analysis, Reports, Dashboard, Compare (its own `compare/offer-card.jsx`).

## 2. Data paths (add `image` from the product; never copy it into offers or listings)
| View | Server fn → projection | Add |
|---|---|---|
| All products | `server/marketplace.js` `getMarketTab` → `domain/market-view.js` `productCards` | `image` |
| Deals | `dealRows` | `image` |
| Bought before | `boughtBeforeRows` | `image` |
| Cart | `getMarketCart` → `leanProduct` (`server/marketplace.js:19`) | `image` |
| Product page | `getMarketProduct` → `leanProduct` | `image` + `packSize` |
| Stock › Products | `server/stock-views.js` `getProductsTab` (rows `:138-142`, `r.product`) | `image` |
| Stock › product page | `getProductDetail` (`:276`, `lean()` `:25-27`) | `image` + `packSize` + `cartonSize` |
| Product sheet (Edit) | `formData()` → `productsFull` (`stock-views.js:77-81`) | `image` |
| My listings | `server/listings.js` `rowOf` (`:51-89`) | `image` |

## 3. Data model and save
- Seed `data/seed/products.json` (48 products, built by `scripts/seed/build.mjs`): no `image` → placeholder.
- Save: `product-sheet.jsx` → `validateProduct` → `POST /api/actions/stock/product-save` (route whitelists fields) → `saveProduct` (new = fixed field list). All three take `image` since 08330b9. Errors stay **422 `invalidFields`** (brief said 400).
- Rule: body `image` left out = keep (edit; seeded products keep the placeholder), `null` = removed → `required`, object = new stored image. New product without one → `required`.
- Pages: the same route runs in the browser (`static/actions.js`); data in localStorage, images in IndexedDB (`nabdi-supply-images`), cleared with the data (`store.browser.js` `checkVersion` / `resetStore`). In `next dev` the blob also lives only in the uploading browser.

## 4. Tours touching v1.6
- `stock.newProduct` (`flows/stock.js:80-97`): new first step in the sheet, target `stock-product-image`; the save needs an image, so the walker must attach one (`setInputFiles`).
- `stock.editProduct`, `stock.productCodes`: save a seeded product → fine (image kept).
- `marketplace.cart` / `cartRemove`: `CART_BIN` = `[data-slot=cart-item] > div:last-child button`.
- Everything else (rows, ⋯ menus, `mkt-product`, `mkt-deal`, listings rows) keeps its targets.

## 5. Specs to watch
`marketplace.spec` (card `data-slot`s), `tours-marketplace.spec:383` (cart DOM), `stock-v13.spec:24-50` (New product needs an image), `tours-stock.spec:186-224` (`stock.newProduct`), `tests/pages/tour-walker.spec.mjs` (`fillManual` can't attach a file).
