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
      { key: 'name', target: 'stock-product-name-en', advanceOn: 'input', match: '\\S{2,}' },
      { key: 'reorder', target: 'stock-product-reorder-point', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'save', target: 'stock-product-save', advanceOn: 'gone' },
      { key: 'result', target: 'stock-product-assistant', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. Upload Excel: template → the user's own file (a manual step: the tour can't pick a file) → the check → import.
    // Without a file (or with no good rows) the check and import steps are skipped (`optional`: an explained step would
    // stay a pill while the dialog is open) and the tour ends on Movements.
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
      { key: 'check', target: 'stock-import-summary', advanceOn: 'manual', optional: true, waitFor: 2500 },
      { key: 'import', target: 'stock-import-submit', advanceOn: 'gone', optional: true, waitFor: 2500 },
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
]
