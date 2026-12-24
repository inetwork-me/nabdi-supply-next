# Marketplace: every flow and its tour (v1.5)

Roles from the code: `actionSession('marketplace')` and the role modules → **Purchasing, Admin** (Admin has every module). Pages: `/marketplace` (All products), `/marketplace/deals`, `/marketplace/bought-before`, `/marketplace/products/:id`, `/marketplace/cart`, `/marketplace/checkout`, `/marketplace/placed`. Tours: `src/components/tours/flows/marketplace.js`, copy `messages/{ar,en}/marketplace.json › tours`.

Before v1.5: 5 tours. After: 20 tours (15 new). 41 flows.

| # | Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|---|
| 1 | Read the All products page (tabs, product card, tip, pages) | All products | Purchasing, Admin | `marketplace.browse` (new) | Read-only. The tip step says so when there's no tip. |
| 2 | Search a product, code or provider | All products · Filter Bar | Purchasing, Admin | `marketplace.buy` | Its first step. |
| 3 | Add the cheapest offer from a product card | All products · card «أضف للسلة» | Purchasing, Admin | `marketplace.buy` | |
| 4 | Filter by delivery time | All products · «أي موعد توصيل» | Purchasing, Admin | `marketplace.filter` (new) | Advances on the URL (`?delivery=2`), so the Filters sheet below 1024 works too. |
| 5 | Filter by provider | All products · «كل المزوّدين» | Purchasing, Admin | `marketplace.filter` (new) | Same Select on the three tabs. |
| 6 | Clear filters («مسح الفلاتر») | Filter Bar | Purchasing, Admin | `marketplace.filter`, `marketplace.dealsFilter` (new) | Optional step: inside the Filters sheet below 1024. |
| 7 | Add a category (chip) | All products · «كل الفئات» | Purchasing, Admin | `marketplace.categories` (new) | Same on the three tabs. |
| 8 | Remove a category chip / «مسح الكل» | Filter Bar chips | Purchasing, Admin | `marketplace.categories` (new) | The step removes the chip; the last step names «مسح الكل». |
| 9 | Nothing found → «اطلب تسعير» with the search | All products · empty state | Purchasing, Admin | `marketplace.notFound` (new) | Opens `/rfq/new?q=…` (also needs rfq). |
| 10 | Empty state «مسح الفلاتر» (filtered, no results) | Empty state | Purchasing, Admin | `marketplace.notFound` (new) | Same empty card; the tour shows its «اطلب تسعير»; clearing is flow 6. |
| 11 | Open the assistant tip → product with the suggested quantity | All products · tip Alert | Purchasing, Admin | `marketplace.tip` (new) | Data-dependent: `missing` copy when nothing is running low. Adds to the shared cart. |
| 12 | Page top «اطلب تسعير» | All tabs · page top (1024+) | Purchasing, Admin | `marketplace.requestPrices` (new) | Below 1024 the page top drops the button: the step is explained and its Next opens the page. |
| 13 | Open the cart from the page top («السلة · n») | All tabs | Purchasing, Admin | `marketplace.cart`, `marketplace.cartRemove` | |
| 14 | Move between pages of results | All tabs · pager | Purchasing, Admin | `marketplace.browse` (new) | Optional step (one page = no pager). |
| 15 | Read the Near-expiry deals tab | Deals | Purchasing, Admin | `marketplace.deals` | |
| 16 | Add a deal to the cart | Deals · card «أضف للسلة» | Purchasing, Admin | `marketplace.deals` | |
| 17 | Filter deals by shelf life | Deals · «أي تاريخ انتهاء» | Purchasing, Admin | `marketplace.dealsFilter` (new) | |
| 18 | Open a deal's product (card title) | Deals | Purchasing, Admin | `marketplace.product` | Same product page, with the deal's offer chosen. |
| 19 | Read Bought before (last price vs now) | Bought before | Purchasing, Admin | `marketplace.buyAgain` | |
| 20 | Change the Bought before period | Bought before · «آخر 90 يوم» | Purchasing, Admin | `marketplace.boughtFilter` (new) | |
| 21 | Row ⋯ › «اطلبه مرة ثانية» | Bought before | Purchasing, Admin | `marketplace.buyAgain` | |
| 22 | Row ⋯ › «شوف العروض» / row tap | Bought before | Purchasing, Admin | `marketplace.viewOffers` (new) | |
| 23 | Bought before empty state «كل المنتجات» | Bought before (no history) | Purchasing, Admin | none | Not reachable on the demo data (there's purchase history); one link to All products. |
| 24 | Compare a product's offers | Product page · Offers card | Purchasing, Admin | `marketplace.product` | |
| 25 | Choose an offer (row tap or ⋯ › «اختر هذا العرض») | Product page | Purchasing, Admin | `marketplace.product` | |
| 26 | Read the market card and the assistant advice | Product page · Market card | Purchasing, Admin | `marketplace.product` | |
| 27 | Set the quantity and add to cart | Product page · Buy card | Purchasing, Admin | `marketplace.product` | |
| 28 | «اطلب تسعير لكمية أكبر» | Product page · Buy card | Purchasing, Admin | `marketplace.rfqLarger` (new) | Opens `/rfq/new?product=…&qty=…`. |
| 29 | Page top «اطلب تسعير» on the product | Product page (1024+) | Purchasing, Admin | `marketplace.rfqLarger` (new) | Same RFQ page without the quantity; the Buy card button is the one the tour uses. |
| 30 | Offer ⋯ › «شوف المزوّد» | Product page | Purchasing, Admin | `marketplace.viewProvider` (new) | Opens the provider (also needs providers). Fixed a bug on the way (see report). |
| 31 | Change a cart line's quantity (stepper) | Cart | Purchasing, Admin | `marketplace.cart` | |
| 32 | Remove a cart line (bin) | Cart | Purchasing, Admin | `marketplace.cartRemove` (new) | |
| 33 | «كمّل التسوق» | Cart (page top 1024+, bottom row always) | Purchasing, Admin | `marketplace.cartRemove` (new) | |
| 34 | Empty cart «كمّل التسوق» | Cart (empty) | Purchasing, Admin | `marketplace.cartRemove` (new) | Its result step says so when the cart empties. |
| 35 | «كمّل الطلب» (to checkout) | Cart · Order summary | Purchasing, Admin | `marketplace.buy` | Disabled while a sold-out line is in the cart. |
| 36 | Change the delivery branch, date and note (saved, no order) | Checkout · Delivery | Purchasing, Admin | `marketplace.checkoutDetails` (new) | Writes the cart details only. |
| 37 | Check out on 30-day terms | Checkout · Payment | Purchasing, Admin | `marketplace.buy` | Terms is disabled when the total is over the credit left. |
| 38 | Check out by mada / card | Checkout · Payment | Purchasing, Admin | `marketplace.payCard` (new) | Creates real POs. |
| 39 | Check out by bank transfer | Checkout · Payment | Purchasing, Admin | `marketplace.payBank` (new) | Creates real POs. |
| 40 | Order placed: open one PO | Placed · PO row | Purchasing, Admin | `marketplace.payCard` (new) | Opens the PO (also needs purchase-orders). |
| 41 | Order placed: «تابع أوامر الشراء» / «كمّل التسوق» | Placed | Purchasing, Admin | `marketplace.payBank` (new), `marketplace.buy` | |

Not flows (no tour): the dev-only `?state=loading|empty|error` previews; the error state's «جرّب مرة ثانية» (only when a read fails).
