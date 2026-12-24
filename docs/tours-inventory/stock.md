# Stock: flow inventory (v1.5 tours)

Roles from the code: the Stock module is visible to `role-stock`, `role-purchasing`, `role-sales` and `role-admin` (seed `modules`; actions check `actionSession('stock')`). Selling flows (list on the market) also need the Listings module: `role-sales`, `role-admin`. Quote requests need RFQ: `role-purchasing`, `role-sales`, `role-admin`.

`STOCK` below = stock, purchasing, sales, admin.

| # | Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|------|--------------|-----------------------|---------|-------|
| 1 | Read the Products tab (KPIs, table, a row) | /stock | STOCK | stock.products (new) | Read-only |
| 2 | Filter by category, remove the chip, search | /stock › Filter Bar | STOCK | stock.filterProducts (new) | Status and branch selects work the same way (same Filter Bar); covered by this tour's chip + search steps |
| 3 | Export the product list (CSV) | /stock › «تصدير» | STOCK | stock.exportList (new) | Downloads `stock-products.csv` |
| 4 | New product (sheet) | /stock › «منتج جديد» | STOCK | stock.newProduct | Existing |
| 5 | Edit a product (sheet) | /stock/products/:id › «عدّل المنتج» | STOCK | stock.editProduct | Existing |
| 6 | Add other codes (aliases) to a product | product sheet › «رموز ثانية» | STOCK | stock.productCodes (new) | Writes |
| 7 | Add a batch (page action) | /stock › «أضف تشغيلة» | STOCK | stock.addBatch | Existing |
| 8 | Add a batch from a product row ⋯ | /stock › row ⋯ «أضف تشغيلة» | STOCK | stock.addBatchForProduct (new) | Product is prefilled; writes |
| 9 | Import from Excel (good file) | /stock › «ارفع ملف» | STOCK | stock.importExcel | Existing |
| 10 | Import with errors: read them, download the errors file, import another | import dialog | STOCK | stock.importErrors (new) | Uses a bad CSV |
| 11 | Open a product page and read it (KPIs, chart, assistant numbers, batches) | /stock › row tap | STOCK | stock.productPage (new) | Row ⋯ «افتح المنتج» = the row tap, same flow |
| 12 | Request quotes for a product | /stock/products/:id › «اطلب تسعير» | purchasing, sales, admin | stock.requestQuotes (new) | Opens /rfq/new prefilled |
| 13 | List a product at a discount | /stock/products/:id › «اعرض بخصم» | sales, admin | stock.listAtDiscount (new) | Publishes a listing |
| 14 | Add a batch from the product page | /stock/products/:id › «أضف تشغيلة» | STOCK | stock.addBatchForProduct (new) | Same sheet as #8 (prefilled product); hook `stock-product-add-batch` kept for the same tour's flow |
| 15 | Read the Batches tab, filter by status | /stock/batches | STOCK | stock.batches (new) | Read-only |
| 16 | List a batch on the market | /stock/batches › row ⋯ «اعرضها بالسوق» | sales, admin | stock.listBatch (new) | Publishes; product/batch steps let the user pick when the batch is at another branch |
| 17 | Write off damaged stock from any batch | /stock/batches › row ⋯ «سجّل إتلاف» | STOCK | stock.writeOffDamaged (new) | Writes |
| 18 | Write off a near-expiry batch | /stock/near-expiry › row ⋯ | STOCK | stock.writeOff | Existing |
| 19 | Read Near expiry (alert, window, pills) | /stock/near-expiry | STOCK | stock.nearExpiry (new) | Read-only |
| 20 | Write off all expired at once | /stock/near-expiry › «أتلف المنتهية» | STOCK | stock.writeOffExpired (new) | Writes |
| 21 | Bulk write-off (select rows) | /stock/near-expiry › select › bulk bar | STOCK | stock.bulkWriteOff (new) | Row selection shows from lg up only (e2e on desktop) |
| 22 | Apply the assistant's discounts | /stock/near-expiry › «طبّق الخصومات» | STOCK | assistant.nearExpiry | Existing (assistant module) |
| 23 | Read Movements, filter by type | /stock/movements | STOCK | stock.movements | Existing |
| 24 | Movements: period filter and a batch's history | /stock/movements › period + search | STOCK | stock.batchHistory (new) | Read-only |
| 25 | Open a movement's stock document | /stock/movements › doc row | STOCK | stock.movements | Existing (doc sheet step) |
| 26 | Open the purchase order behind a receipt | /stock/movements › row ⋯ «افتح المرجع» | stock, purchasing, admin | stock.openOrder (new) | Needs Purchase orders (sales has no PO module) |
| 27 | Branch select on every tab | Filter Bar | STOCK | stock.filterProducts (new) | Same control as #2 |
| 28 | Empty state «أضف أول منتج» / «ارفع ملف» | /stock (no products) | STOCK | — | Not reachable on the demo data (the org always has stock); same sheets as #4 and #9 |
| 29 | Tab error / retry | any tab | STOCK | — | Error state only; not reachable on demo data |

Tours: 6 before → 23 after (17 new).
