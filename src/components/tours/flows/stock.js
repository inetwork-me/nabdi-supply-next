/*
 * Stock tours (v1.2; map flows 2–3). Copy: messages/<loc>/stock.json › tours.<key>. See docs/tours.md.
 * Roles from the code: actionSession('stock') → roles with the stock module (Admin, Purchasing, Stock, Sales).
 * Flow 2 is reworded: no screen creates a product, so the tour adds a batch to an existing product.
 * Flow 3 is split by what each role can do: write-off here (every stock role); "list on market" is
 * listings.nearExpiryDeal (needs listings); "discount" is assistant.nearExpiry.
 */
const ROLES = ['role-stock', 'role-purchasing', 'role-sales', 'role-admin']
const EXPIRY_ROW_MENU = '[data-tour="stock-expiry-row"] [aria-haspopup]'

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
]
