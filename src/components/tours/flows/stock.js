/*
 * Stock tours (v1.2; map flows 2–3). Copy: messages/<loc>/stock.json › tours.<key>. See docs/tours.md.
 * Roles from the code: actionSession('stock') → roles with the stock module (Admin, Purchasing, Stock, Sales).
 * Flow 2 is reworded: no screen created a product in v1.2, so the tour adds a batch to an existing product (v1.4 adds
 * stock.newProduct now that the Product sheet exists).
 * Flow 3 is split by what each role can do: write-off here (every stock role); "list on market" is
 * listings.nearExpiryDeal (needs listings); "discount" is assistant.nearExpiry.
 */
const ROLES = ['role-stock', 'role-purchasing', 'role-sales', 'role-admin']
const EXPIRY_ROW_MENU = '[data-tour="stock-expiry-row"] [aria-haspopup]'
// v1.4: New product and Upload Excel are page buttons from lg up and items of the ⋯ «More options» menu below it. The
// first visible match is used, so one step covers both: it waits for the sheet/dialog to open (one step for ⋯ + item,
// like the write-off menu above).
const NEW_PRODUCT = '[data-tour="stock-new-product"], [data-tour="stock-more"]'
const UPLOAD_EXCEL = '[data-tour="stock-upload-excel"], [data-tour="stock-more"]'
// The Movement type filter: the Select from lg up; below lg the Filter Bar's Filters button (the Select is in its sheet).
const MOVEMENT_TYPE = '[data-tour="stock-movements-type"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]'

// v1.5: one tour for every Stock flow. Shared targets:
// the row ⋯ of the first product / first batch that can still be listed and written off;
const PRODUCT_ROW_MENU = '[data-tour="stock-product-row"] [aria-haspopup]'
const BATCH_ROW_MENU = '[data-tour="stock-batch-row"] [aria-haspopup]'
// the Filter Bar's search field (mobile bar below lg, desktop bar from lg: the first visible one is used);
const SEARCH = '[data-slot="filter-bar"] input'
// a filter chip's remove button;
const CHIP = '[data-slot="filter-bar"] [data-slot="filter-chip"] button'
/** A filter Select from lg up; below lg the Filter Bar's Filters button (the Select is in its sheet). */
const filterSelect = (id) => `[data-tour="${id}"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]`
const SELLERS = ['role-sales', 'role-admin'] // listings (actionSession('listings'))
const BUYERS = ['role-purchasing', 'role-sales', 'role-admin'] // rfq (actionSession('rfq'))

export const STOCK_TOURS = [
  {
    id: 'stock.addBatch',
    ns: 'stock',
    key: 'addBatch',
    module: 'stock',
    roles: ROLES,
    minutes: 3,
    pages: ['/stock', '/stock/batches', '/stock/products/:id'],
    articles: ['art-031', 'art-032'],
    steps: [
      { key: 'open', route: '/stock', target: 'stock-add-batch', advanceOn: 'click' },
      { key: 'product', target: 'stock-batch-product', advanceOn: 'input' },
      { key: 'batchNo', target: 'stock-batch-no', advanceOn: 'input', match: '\\S{3,}' },
      { key: 'branch', target: 'stock-batch-branch', advanceOn: 'manual' },
      { key: 'qty', target: 'stock-batch-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'cost', target: 'stock-batch-cost', advanceOn: 'input', match: '[1-9]' },
      { key: 'price', target: 'stock-batch-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'expiry', target: 'stock-batch-expiry', advanceOn: 'input', match: '\\d' },
      { key: 'save', target: 'stock-batch-save', advanceOn: 'gone' },
      { key: 'movements', route: '/stock', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    id: 'stock.writeOff',
    ns: 'stock',
    key: 'writeOff',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/near-expiry', '/stock/movements'],
    articles: ['art-036'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-near-expiry', advanceOn: 'route', path: '/stock/near-expiry' },
      { key: 'pill', route: '/stock/near-expiry', target: 'stock-expiry-pill-near', advanceOn: 'click' },
      // One step for ⋯ + item: a step change while the menu is open would move focus to the card and close the menu.
      { key: 'menu', target: EXPIRY_ROW_MENU, advanceOn: 'open', selector: '[data-tour="stock-writeoff-batch"]' },
      { key: 'batch', target: 'stock-writeoff-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'stock-writeoff-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'reason', target: 'stock-writeoff-reason', advanceOn: 'manual' },
      { key: 'confirm', target: 'stock-writeoff-confirm', advanceOn: 'gone' },
      { key: 'movements', route: '/stock/near-expiry', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. Products › «منتج جديد»: the Product sheet in its New mode (POST /api/actions/stock/product-save).
    id: 'stock.newProduct',
    ns: 'stock',
    key: 'newProduct',
    module: 'stock',
    roles: ROLES,
    minutes: 3,
    pages: ['/stock'],
    steps: [
      { key: 'open', route: '/stock', target: NEW_PRODUCT, advanceOn: 'open', selector: '[data-tour="stock-product-name-ar"]' },
      // v1.6: the image group comes first in the sheet. A read-only step (Next): the tour never waits on a file picker
      // (Pages, a phone without a photo). Without an image the save step shows «ضيف صورة للمنتج» and the user attaches it then.
      { key: 'image', target: 'stock-product-image', advanceOn: 'manual' },
      { key: 'nameAr', target: 'stock-product-name-ar', advanceOn: 'input', match: '\\S{2,}' },
      { key: 'nameEn', target: 'stock-product-name-en', advanceOn: 'input', match: '\\S{2,}' },
      { key: 'category', target: 'stock-product-category', advanceOn: 'input' },
      { key: 'code', target: 'stock-product-code', advanceOn: 'input', match: '\\S{3,}' },
      { key: 'packing', target: 'stock-product-packing', advanceOn: 'manual' },
      { key: 'reorder', target: 'stock-product-reorder', advanceOn: 'manual' },
      { key: 'save', target: 'stock-product-save', advanceOn: 'gone' },
    ],
  },
  {
    // v1.4. A product's page › «عدّل المنتج» (header from lg up, the bottom action row below): the Product sheet in Edit mode.
    // The reorder point the user saves is the one the product page's assistant card shows.
    id: 'stock.editProduct',
    ns: 'stock',
    key: 'editProduct',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/products/:id'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'edit', target: 'stock-edit-product', advanceOn: 'click', waitFor: 10000 },
      // v1.6: the image group is the sheet's first group (read-only step: the current image is kept unless changed).
      { key: 'image', target: 'stock-product-image', advanceOn: 'manual' },
      { key: 'name', target: 'stock-product-name-en', advanceOn: 'input', match: '\\S{2,}' },
      { key: 'reorder', target: 'stock-product-reorder-point', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'save', target: 'stock-product-save', advanceOn: 'gone' },
      { key: 'result', target: 'stock-product-assistant', advanceOn: 'manual' },
    ],
  },
  {
    // v1.6. A product's page › «غيّر الصورة» on the product card: the Edit sheet opens at the image group. Picking a
    // file is a manual step (the tour never waits on a file picker); saving without a change keeps the current image.
    id: 'stock.changeImage',
    ns: 'stock',
    key: 'changeImage',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/products/:id'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'card', target: 'stock-product-card', advanceOn: 'manual', waitFor: 10000 },
      { key: 'change', target: 'stock-product-change-image', advanceOn: 'open', selector: '[data-tour="stock-product-image"]' },
      { key: 'image', target: 'stock-product-image', advanceOn: 'manual' },
      { key: 'save', target: 'stock-product-save', advanceOn: 'gone' },
      { key: 'result', target: 'stock-product-card', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. Upload Excel: template → the user's own file (a manual step: the tour can't pick a file) → the check → import.
    // Without a file (or with no good rows) the check and import steps are explained (their `missing` copy, with Next,
    // beside the open dialog: tour engine v1.4) and the tour ends on Movements.
    id: 'stock.importExcel',
    ns: 'stock',
    key: 'importExcel',
    module: 'stock',
    roles: ROLES,
    minutes: 3,
    pages: ['/stock'],
    steps: [
      { key: 'open', route: '/stock', target: UPLOAD_EXCEL, advanceOn: 'open', selector: '[data-tour="stock-import-template"]' },
      { key: 'template', target: 'stock-import-template', advanceOn: 'manual' },
      // The drop zone, then (once a file is read) the check summary that replaces it, so Next stays on the card.
      { key: 'file', target: '[data-tour="stock-import-drop"], [data-tour="stock-import-summary"]', advanceOn: 'manual' },
      { key: 'check', target: 'stock-import-summary', advanceOn: 'manual', waitFor: 2500 },
      { key: 'import', target: 'stock-import-submit', advanceOn: 'gone', waitFor: 2500 },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. Movements: filter by type, then open a stock document (write-off, adjustment, transfer) from a row's ⋯. Read-only.
    id: 'stock.movements',
    ns: 'stock',
    key: 'movements',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/movements'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'type', route: '/stock/movements', target: MOVEMENT_TYPE, advanceOn: 'route', path: '/stock/movements?type=write-off' },
      { key: 'table', target: 'stock-movements-table', advanceOn: 'manual' },
      // One step for ⋯ + «افتح المرجع», as in write-off.
      { key: 'menu', target: '[data-tour="stock-doc-row"] [aria-haspopup]', advanceOn: 'open', selector: '[data-tour="stock-doc-body"]' },
      { key: 'doc', target: 'stock-doc-body', advanceOn: 'manual' },
      { key: 'close', target: 'stock-doc-close', advanceOn: 'gone' },
    ],
  },
  // ─── v1.5 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // Products tab, read as a page: KPIs, the table. Read-only.
    id: 'stock.products',
    ns: 'stock',
    key: 'products',
    module: 'stock',
    roles: ROLES,
    minutes: 1,
    pages: ['/stock'],
    steps: [
      { key: 'kpis', route: '/stock', target: 'stock-kpis', advanceOn: 'manual' },
      { key: 'table', target: 'stock-products-table', advanceOn: 'manual' },
      { key: 'row', target: 'stock-product-row', advanceOn: 'manual' },
    ],
  },
  {
    // Products: filter by category (chip), remove the chip, search. Read-only.
    id: 'stock.filterProducts',
    ns: 'stock',
    key: 'filterProducts',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock'],
    steps: [
      { key: 'category', route: '/stock', target: filterSelect('stock-filter-category'), advanceOn: 'route', path: '/stock?category=Protection' },
      { key: 'filtered', route: '/stock?category=Protection', target: 'stock-products-table', advanceOn: 'manual' },
      { key: 'chip', target: CHIP, advanceOn: 'gone' },
      { key: 'search', target: SEARCH, advanceOn: 'input', match: '\\S{2,}' },
      { key: 'found', target: 'stock-products-table', advanceOn: 'manual' },
    ],
  },
  {
    // «صدّر القائمة» on any Stock tab: a CSV of the rows the filters show. Read-only (a download).
    id: 'stock.exportList',
    ns: 'stock',
    key: 'exportList',
    module: 'stock',
    roles: ROLES,
    minutes: 1,
    pages: ['/stock', '/stock/batches', '/stock/near-expiry', '/stock/movements'],
    steps: [
      { key: 'export', route: '/stock', target: 'stock-export', advanceOn: 'click' },
      { key: 'rows', target: 'stock-products-table', advanceOn: 'manual' },
    ],
  },
  {
    // A product row's ⋯ «أضف تشغيلة»: the Add batch sheet with the product already picked.
    id: 'stock.addBatchForProduct',
    ns: 'stock',
    key: 'addBatchForProduct',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock', '/stock/products/:id'],
    steps: [
      // One step for ⋯ + item (a step change while the menu is open would close it).
      { key: 'menu', route: '/stock', target: PRODUCT_ROW_MENU, advanceOn: 'open', selector: '[data-tour="stock-batch-no"]' },
      { key: 'product', target: 'stock-batch-product', advanceOn: 'manual' },
      { key: 'batchNo', target: 'stock-batch-no', advanceOn: 'input', match: '\\S{3,}' },
      { key: 'qty', target: 'stock-batch-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'cost', target: 'stock-batch-cost', advanceOn: 'input', match: '[1-9]' },
      { key: 'price', target: 'stock-batch-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'expiry', target: 'stock-batch-expiry', advanceOn: 'input', match: '\\d' },
      { key: 'save', target: 'stock-batch-save', advanceOn: 'gone' },
      { key: 'movements', route: '/stock', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // The product page, read as a page: KPIs, sales chart, the assistant card, batches. Read-only.
    id: 'stock.productPage',
    ns: 'stock',
    key: 'productPage',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/products/:id'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'card', target: 'stock-product-card', advanceOn: 'manual', waitFor: 10000 },
      { key: 'kpis', target: 'stock-product-kpis', advanceOn: 'manual' },
      { key: 'chart', target: '[data-slot="chart-card"]', advanceOn: 'manual' },
      { key: 'assistant', target: 'stock-product-assistant', advanceOn: 'manual' },
      { key: 'batches', target: 'stock-product-batches', advanceOn: 'manual' },
    ],
  },
  {
    // Product page › «عدّل المنتج» › «أكواد وباركودات ثانية»: add another code, save.
    id: 'stock.productCodes',
    ns: 'stock',
    key: 'productCodes',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/products/:id'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'edit', target: 'stock-edit-product', advanceOn: 'click', waitFor: 10000 },
      { key: 'alias', target: 'stock-product-alias', advanceOn: 'input', match: '\\S{3,}' },
      { key: 'add', target: 'stock-product-alias-add', advanceOn: 'click' },
      { key: 'list', target: 'stock-product-aliases', advanceOn: 'manual' },
      { key: 'save', target: 'stock-product-save', advanceOn: 'gone' },
    ],
  },
  {
    // Product page › assistant card › «اطلب تسعير …»: a new quote request (RFQ) with the product and suggested quantity.
    id: 'stock.requestQuotes',
    ns: 'stock',
    key: 'requestQuotes',
    module: 'stock',
    alsoModules: ['rfq'],
    roles: BUYERS,
    minutes: 1,
    pages: ['/stock/products/:id', '/stock'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'assistant', target: 'stock-product-assistant', advanceOn: 'manual', waitFor: 10000 },
      { key: 'request', target: 'stock-request-quotes', advanceOn: 'open', selector: '[data-tour="rfq-delivery"]' },
      { key: 'form', target: 'rfq-delivery', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Product page › assistant card › «اعرض التشغيلة بخصم»: the New listing sheet for this product. Publishes a listing.
    id: 'stock.listAtDiscount',
    ns: 'stock',
    key: 'listAtDiscount',
    module: 'stock',
    alsoModules: ['listings'],
    roles: SELLERS,
    minutes: 2,
    pages: ['/stock/products/:id'],
    steps: [
      { key: 'row', route: '/stock', target: 'stock-product-row', advanceOn: 'click' },
      { key: 'discount', target: 'stock-list-discount', advanceOn: 'open', selector: '[data-tour="lst-sheet-product"]', waitFor: 10000 },
      // Prefilled when the product has stock to list at the user's branch; otherwise the user picks one.
      { key: 'product', target: 'lst-sheet-product', advanceOn: 'input', waitFor: 10000 },
      { key: 'batch', target: 'lst-sheet-batch', advanceOn: 'input' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'publish', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'result', route: '/listings', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  {
    // Batches tab, read as a page (FEFO order, cost and price, expected profit) + the status filter. Read-only.
    id: 'stock.batches',
    ns: 'stock',
    key: 'batches',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/batches'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-batches', advanceOn: 'route', path: '/stock/batches' },
      { key: 'table', route: '/stock/batches', target: 'stock-batches-table', advanceOn: 'manual' },
      { key: 'status', target: filterSelect('stock-filter-batch-status'), advanceOn: 'route', path: '/stock/batches?status=expired' },
      { key: 'result', route: '/stock/batches?status=expired', target: 'stock-batches-table', advanceOn: 'manual' },
    ],
  },
  {
    // Batches › row ⋯ «اعرضها بالسوق»: the New listing sheet for that batch. Publishes a listing.
    id: 'stock.listBatch',
    ns: 'stock',
    key: 'listBatch',
    module: 'stock',
    alsoModules: ['listings'],
    roles: SELLERS,
    minutes: 2,
    pages: ['/stock/batches'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-batches', advanceOn: 'route', path: '/stock/batches' },
      { key: 'menu', route: '/stock/batches', target: BATCH_ROW_MENU, advanceOn: 'open', selector: '[data-tour="lst-sheet-product"]' },
      { key: 'product', target: 'lst-sheet-product', advanceOn: 'input', waitFor: 10000 },
      { key: 'batch', target: 'lst-sheet-batch', advanceOn: 'input' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'publish', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'result', route: '/listings', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  {
    // Batches › row ⋯ «سجّل إتلاف»: write off damaged stock from any live batch (not only near expiry).
    id: 'stock.writeOffDamaged',
    ns: 'stock',
    key: 'writeOffDamaged',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/batches', '/stock/products/:id'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-batches', advanceOn: 'route', path: '/stock/batches' },
      { key: 'menu', route: '/stock/batches', target: BATCH_ROW_MENU, advanceOn: 'open', selector: '[data-tour="stock-writeoff-batch"]' },
      { key: 'batch', target: 'stock-writeoff-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'stock-writeoff-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'reason', target: 'stock-writeoff-reason', advanceOn: 'manual' },
      { key: 'confirm', target: 'stock-writeoff-confirm', advanceOn: 'gone' },
      { key: 'movements', route: '/stock/batches', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // Near expiry tab, read as a page: the alert, the window filter, the pills, the suggested column. Read-only.
    id: 'stock.nearExpiry',
    ns: 'stock',
    key: 'nearExpiry',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/near-expiry'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-near-expiry', advanceOn: 'route', path: '/stock/near-expiry' },
      { key: 'alert', route: '/stock/near-expiry', target: 'stock-expiry-alert', advanceOn: 'manual' },
      { key: 'window', target: filterSelect('stock-expiry-window'), advanceOn: 'route', path: '/stock/near-expiry?window=30' },
      { key: 'pills', route: '/stock/near-expiry?window=30', target: 'stock-expiry-pills', advanceOn: 'manual' },
      { key: 'table', target: 'stock-expiry-table', advanceOn: 'manual' },
    ],
  },
  {
    // Near expiry › «سجّل إتلاف المنتهية»: the write-off dialog limited to expired batches.
    id: 'stock.writeOffExpired',
    ns: 'stock',
    key: 'writeOffExpired',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/near-expiry'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-near-expiry', advanceOn: 'route', path: '/stock/near-expiry' },
      { key: 'open', route: '/stock/near-expiry', target: 'stock-writeoff-expired', advanceOn: 'click' },
      { key: 'batch', target: 'stock-writeoff-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'stock-writeoff-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'confirm', target: 'stock-writeoff-confirm', advanceOn: 'gone' },
      { key: 'movements', route: '/stock/near-expiry', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // Near expiry › tick rows › the selection bar's «سجّل إتلاف» (wide screens: the tick column shows from lg up).
    id: 'stock.bulkWriteOff',
    ns: 'stock',
    key: 'bulkWriteOff',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/near-expiry'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-near-expiry', advanceOn: 'route', path: '/stock/near-expiry' },
      { key: 'tick', route: '/stock/near-expiry', target: '[data-tour="stock-expiry-row"] [role="checkbox"]', advanceOn: 'click' },
      { key: 'bar', target: 'stock-bulk-bar', advanceOn: 'manual' },
      { key: 'open', target: 'stock-bulk-writeoff', advanceOn: 'click' },
      { key: 'batch', target: 'stock-writeoff-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'stock-writeoff-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'confirm', target: 'stock-writeoff-confirm', advanceOn: 'gone' },
      { key: 'movements', route: '/stock/near-expiry', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'result', route: '/stock/movements', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // Movements: search one batch and widen the period to see its whole story. Read-only.
    id: 'stock.batchHistory',
    ns: 'stock',
    key: 'batchHistory',
    module: 'stock',
    roles: ROLES,
    minutes: 1,
    pages: ['/stock/movements'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'search', route: '/stock/movements', target: SEARCH, advanceOn: 'input', match: '\\S{3,}' },
      { key: 'period', target: filterSelect('stock-movements-period'), advanceOn: 'route', path: '/stock/movements?period=all' },
      { key: 'table', target: 'stock-movements-table', advanceOn: 'manual' },
    ],
  },
  {
    // Movements › a receipt row's ⋯ «افتح المرجع»: the purchase order it was received against. Read-only.
    id: 'stock.openOrder',
    ns: 'stock',
    key: 'openOrder',
    module: 'stock',
    alsoModules: ['purchase-orders'],
    roles: ['role-stock', 'role-purchasing', 'role-admin'],
    minutes: 1,
    pages: ['/stock/movements'],
    steps: [
      { key: 'tab', route: '/stock', target: 'stock-tab-movements', advanceOn: 'route', path: '/stock/movements' },
      { key: 'type', route: '/stock/movements', target: MOVEMENT_TYPE, advanceOn: 'route', path: '/stock/movements?type=receive' },
      { key: 'menu', target: '[data-tour="stock-ref-row"] [aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-status"]' },
      { key: 'order', target: 'po-status', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Upload Excel with a file that has errors: the error rows, the error file, upload another file.
    id: 'stock.importErrors',
    ns: 'stock',
    key: 'importErrors',
    module: 'stock',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock'],
    steps: [
      { key: 'open', route: '/stock', target: UPLOAD_EXCEL, advanceOn: 'open', selector: '[data-tour="stock-import-template"]' },
      { key: 'file', target: '[data-tour="stock-import-drop"], [data-tour="stock-import-summary"]', advanceOn: 'manual' },
      { key: 'errors', target: 'stock-import-errors', advanceOn: 'manual', waitFor: 2500 },
      { key: 'download', target: 'stock-import-download-errors', advanceOn: 'click', waitFor: 2500 },
      { key: 'another', target: 'stock-import-another', advanceOn: 'click', waitFor: 2500 },
    ],
  },
]
