/*
 * Receiving tours (v1.2; map flows 11–12). Copy: messages/<loc>/receiving.json › tours.<key>. Roles from the code:
 * actionSession('receiving') → roles with the receiving module (Admin, Purchasing, Stock).
 * The receive form comes prefilled from the PO (quantity, batch number, expiry, condition «سليم»), so the line steps
 * are check-and-Next; the user confirms. The return tour is listed first so «جولة سريعة» on Receipts / Returns starts
 * it (the receive pattern '/receiving/:id' matches those tabs too). The return sheet opens with the reason «تالف» and
 * «رصيد عند المزوّد».
 */
const ROLES = ['role-purchasing', 'role-stock', 'role-admin']
// Filters: the Select from lg up; below lg the Mobile Filter Bar's Filters button (the Select is in its sheet).
const filterOr = (id) => `[data-tour="${id}"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]`
const SEARCH = '[data-slot="filter-bar"] input[type="search"]'
const FILTER_BAR = '[data-slot="filter-bar"]'
const ROW_MENU = '[data-tour="rcv-row"] [aria-haspopup]'
const RECEIPT_MENU = '[data-tour="rcv-receipt-row"] [aria-haspopup]'

export const RECEIVING_TOURS = [
  {
    id: 'receiving.return',
    ns: 'receiving',
    key: 'return',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 2,
    pages: ['/receiving/receipts', '/receiving/returns'],
    articles: ['art-019'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-new-return', advanceOn: 'open', selector: '[data-tour="rcv-return-send"]' },
      { key: 'receipt', target: 'rcv-return-receipt', advanceOn: 'input' },
      { key: 'line', target: 'rcv-return-line', advanceOn: 'input' },
      { key: 'qty', target: 'rcv-return-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'reason', target: 'rcv-return-reason', advanceOn: 'input' },
      { key: 'compensation', target: 'rcv-return-compensation', advanceOn: 'input' },
      { key: 'send', target: 'rcv-return-send', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'sent', target: 'rcv-return-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 'receiving.receive',
    ns: 'receiving',
    key: 'receive',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 3,
    pages: ['/receiving', '/receiving/:id'],
    articles: ['art-016', 'art-017', 'art-018', 'art-020'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'how', target: 'rcv-how', advanceOn: 'manual' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'batch', target: 'rcv-line-batch', advanceOn: 'input' },
      { key: 'expiry', target: 'rcv-line-expiry', advanceOn: 'input' },
      { key: 'condition', target: 'rcv-line-condition', advanceOn: 'input' },
      { key: 'receiver', target: 'rcv-receiver', advanceOn: 'manual' },
      { key: 'summary', target: 'rcv-summary', advanceOn: 'manual' },
      { key: 'confirm', target: 'rcv-confirm', advanceOn: 'open', selector: '[data-tour="rcv-confirm-ok"]' },
      { key: 'confirmOk', target: 'rcv-confirm-ok', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'receipt', target: 'rcv-receipt-row', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: receive part now, finish later: «احفظ مسودة» (receiving/draft) keeps the form and goes back to Awaiting
    // receipt, where the row says a draft is saved. No stock moves until the receipt is confirmed.
    id: 'receiving.draft',
    ns: 'receiving',
    key: 'draft',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'save', target: 'rcv-save-draft', advanceOn: 'route', path: '/receiving' },
      { key: 'saved', target: 'rcv-row', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: read a receipt (GRN): Receipts tab → row → the read-only receipt sheet (lines, batches, damaged / short),
    // with «طلب إرجاع» in its footer. Read only.
    id: 'receiving.receipts',
    ns: 'receiving',
    key: 'receipts',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/receipts'],
    articles: [],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-receipts', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'row', target: 'rcv-receipt-row', advanceOn: 'open', selector: '[data-tour="rcv-receipt-sheet"]' },
      { key: 'sheet', target: 'rcv-receipt-sheet', advanceOn: 'manual' },
      { key: 'line', target: 'rcv-receipt-line', advanceOn: 'manual' },
      { key: 'return', target: 'rcv-receipt-return', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: cancel a return the provider hasn't answered (row ⋯ › «ألغِ الطلب», receiving/cancel-return): the held
    // quantity goes back to free stock. Only «بانتظار المزوّد» returns raised by hand can be cancelled.
    id: 'receiving.cancelReturn',
    ns: 'receiving',
    key: 'cancelReturn',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/returns'],
    articles: [],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-returns', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'menu', target: 'rcv-return-menu', advanceOn: 'open', selector: '[data-tour="rcv-cancel-return"]' },
      { key: 'pick', target: 'rcv-cancel-return', advanceOn: 'open', selector: '[data-tour="rcv-cancel-return-confirm"]' },
      { key: 'confirm', target: 'rcv-cancel-return-confirm', advanceOn: 'gone' },
      { key: 'result', target: 'rcv-kpi-open', advanceOn: 'manual' },
    ],
  },
  // v1.5: a tour for every other flow in the module (docs/tours-inventory/receiving.md).
  {
    // Read the Awaiting receipt tab: the KPIs and what a row says (arrival, status, a saved draft). Read only.
    id: 'receiving.awaiting',
    ns: 'receiving',
    key: 'awaiting',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving'],
    steps: [
      { key: 'kpis', route: '/receiving', target: 'rcv-kpi-awaiting', advanceOn: 'manual' },
      { key: 'row', target: 'rcv-row', advanceOn: 'manual' },
      { key: 'tabs', target: 'rcv-tab-receipts', advanceOn: 'manual' },
    ],
  },
  {
    // Awaiting receipt filters: Status (URL ?status=shipped), the search box, then «مسح الفلاتر». Read only.
    id: 'receiving.filter',
    ns: 'receiving',
    key: 'filter',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving'],
    steps: [
      { key: 'status', route: '/receiving', target: filterOr('rcv-filter-status'), advanceOn: 'route', path: '/receiving?status=shipped' },
      { key: 'rows', target: 'rcv-row', advanceOn: 'manual' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'clear', target: FILTER_BAR, advanceOn: 'manual' },
    ],
  },
  {
    // Receipts filters: Period (?period=30) and Match (?status=discrepancy). Read only.
    id: 'receiving.filterReceipts',
    ns: 'receiving',
    key: 'filterReceipts',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving/receipts'],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-receipts', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'period', route: '/receiving/receipts', target: filterOr('rcv-filter-period'), advanceOn: 'route', path: '/receiving/receipts?period=any' },
      { key: 'status', target: filterOr('rcv-filter-status'), advanceOn: 'route', path: '/receiving/receipts?status=discrepancy' },
      { key: 'rows', target: 'rcv-receipt-row', advanceOn: 'manual' },
      { key: 'clear', target: FILTER_BAR, advanceOn: 'manual' },
    ],
  },
  {
    // Returns filters: Status (?status=awaiting-provider). Read only.
    id: 'receiving.filterReturns',
    ns: 'receiving',
    key: 'filterReturns',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving/returns'],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-returns', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'status', route: '/receiving/returns', target: filterOr('rcv-filter-status'), advanceOn: 'route', path: '/receiving/returns?status=awaiting-provider' },
      { key: 'rows', target: 'rcv-return-row', advanceOn: 'manual' },
      { key: 'clear', target: FILTER_BAR, advanceOn: 'manual' },
    ],
  },
  {
    // «صدّر القائمة» downloads the tab's list as CSV (from lg up; below lg the page top has no secondary action).
    id: 'receiving.export',
    ns: 'receiving',
    key: 'export',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving', '/receiving/receipts', '/receiving/returns'],
    steps: [
      { key: 'export', route: '/receiving', target: 'rcv-export', advanceOn: 'click' },
      { key: 'tabs', target: 'rcv-tab-returns', advanceOn: 'manual' },
    ],
  },
  {
    // Row ⋯ › «شوف أمر الشراء» opens the PO behind the shipment. Read only.
    id: 'receiving.viewPo',
    ns: 'receiving',
    key: 'viewPo',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving'],
    alsoModules: ['purchase-orders'],
    steps: [
      // One step for ⋯ + item: a step change while the menu is open would move focus to the card and close it.
      { key: 'menu', route: '/receiving', target: ROW_MENU, advanceOn: 'open', selector: '[data-tour="po-items"]' },
      { key: 'po', target: 'po-items', advanceOn: 'manual' },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
    ],
  },
  {
    // Row ⋯ › WhatsApp / email / call the provider: opens outside the app, so the tour only shows the choices.
    id: 'receiving.contactProvider',
    ns: 'receiving',
    key: 'contactProvider',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving', '/receiving/returns'],
    steps: [
      { key: 'menu', route: '/receiving', target: ROW_MENU, advanceOn: 'open', selector: '[data-tour="rcv-contact"]' },
      { key: 'contact', target: 'rcv-contact', advanceOn: 'manual' },
    ],
  },
  {
    // Partial receipt: fewer arrived than ordered, condition «ناقص» → «فيه نقص» alert → the receipt is «فيه فرق».
    id: 'receiving.short',
    ns: 'receiving',
    key: 'short',
    module: 'receiving',
    roles: ROLES,
    minutes: 2,
    pages: ['/receiving/:id'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'condition', target: 'rcv-line-condition', advanceOn: 'input' },
      { key: 'alert', target: 'rcv-discrepancy', advanceOn: 'manual' },
      { key: 'openReturn', target: 'rcv-open-return', advanceOn: 'manual' },
      { key: 'summary', target: 'rcv-summary', advanceOn: 'manual' },
      { key: 'confirm', target: 'rcv-confirm', advanceOn: 'open', selector: '[data-tour="rcv-confirm-ok"]' },
      { key: 'confirmOk', target: 'rcv-confirm-ok', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'receipt', target: 'rcv-receipt-row', advanceOn: 'manual' },
    ],
  },
  {
    // Damaged on arrival: condition «فيه تالف» → the damaged quantity is refused and a return request opens with it.
    id: 'receiving.damaged',
    ns: 'receiving',
    key: 'damaged',
    module: 'receiving',
    roles: ROLES,
    minutes: 3,
    pages: ['/receiving/:id'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'condition', target: 'rcv-line-condition', advanceOn: 'input' },
      { key: 'alert', target: 'rcv-discrepancy', advanceOn: 'manual' },
      { key: 'openReturn', target: 'rcv-open-return', advanceOn: 'manual' },
      { key: 'confirm', target: 'rcv-confirm', advanceOn: 'open', selector: '[data-tour="rcv-confirm-ok"]' },
      { key: 'confirmOk', target: 'rcv-confirm-ok', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'returns', target: 'rcv-tab-returns', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'ret', target: 'rcv-return-row', advanceOn: 'manual' },
    ],
  },
  {
    // From a receipt: sheet › «طلب إرجاع» opens the return sheet with that receipt picked, then sends it.
    id: 'receiving.returnFromReceipt',
    ns: 'receiving',
    key: 'returnFromReceipt',
    module: 'receiving',
    roles: ROLES,
    minutes: 2,
    pages: ['/receiving/receipts'],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-receipts', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'row', target: 'rcv-receipt-row', advanceOn: 'open', selector: '[data-tour="rcv-receipt-return"]' },
      { key: 'return', target: 'rcv-receipt-return', advanceOn: 'open', selector: '[data-tour="rcv-return-send"]' },
      { key: 'line', target: 'rcv-return-line', advanceOn: 'input' },
      { key: 'qty', target: 'rcv-return-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'reason', target: 'rcv-return-reason', advanceOn: 'input' },
      { key: 'send', target: 'rcv-return-send', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'sent', target: 'rcv-return-row', advanceOn: 'manual' },
    ],
  },
  {
    // Receipt row ⋯ › «شوف التشغيلات»: Stock › Batches, searched by the receipt number. Read only.
    id: 'receiving.receiptBatches',
    ns: 'receiving',
    key: 'receiptBatches',
    module: 'receiving',
    roles: ROLES,
    minutes: 1,
    pages: ['/receiving/receipts'],
    alsoModules: ['stock'],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-receipts', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'menu', route: '/receiving/receipts', target: RECEIPT_MENU, advanceOn: 'route', path: '/stock/batches' },
      { key: 'batches', target: SEARCH, advanceOn: 'manual' },
    ],
  },
  {
    // Returns tab: open a return (read-only sheet: status, compensation, held qty) → «شوف السند». Read only.
    id: 'receiving.returns',
    ns: 'receiving',
    key: 'returns',
    module: 'receiving',
    roles: ROLES,
    minutes: 2,
    pages: ['/receiving/returns'],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-returns', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'kpis', target: 'rcv-kpi-open', advanceOn: 'manual' },
      { key: 'row', target: 'rcv-return-row', advanceOn: 'open', selector: '[data-tour="rcv-return-sheet"]' },
      { key: 'sheet', target: 'rcv-return-sheet', advanceOn: 'manual' },
      { key: 'receipt', target: 'rcv-return-view-receipt', advanceOn: 'open', selector: '[data-tour="rcv-receipt-sheet"]' },
      { key: 'grn', target: 'rcv-receipt-sheet', advanceOn: 'manual' },
    ],
  },
]
