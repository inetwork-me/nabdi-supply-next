/*
 * Dashboard tours (v1.2; map flow 1). Copy: messages/<loc>/dashboard.json › tours.<key>. See docs/tours.md.
 * Roles from the code: dashboard is ALWAYS_ON and the three tabs, cards and recommendations are the same for every role
 * (lib/server/dashboard.js filters by branch only), so the tour is open to all five roles. The Dashboard first-sign-in
 * Alert starts it (entry-points.jsx INTRO_TOUR). Read-only: nothing changes.
 * The 'rec' step has no `route` on purpose: a step whose route differs from its advance path would be pushed back to
 * its route by the runner when the user leaves (the runner only remembers routes it pushed itself).
 */
const ALL = ['role-admin', 'role-purchasing', 'role-stock', 'role-sales', 'role-accountant']

// v1.5: one tour for every Dashboard flow. Most are shortcuts into another module: those tours are open to the roles
// with that module (`alsoModules`), and end on the page the shortcut opens.
const STOCK = ['role-admin', 'role-purchasing', 'role-stock', 'role-sales'] // stock (and the assistant: same roles)
const RFQ = ['role-admin', 'role-purchasing', 'role-sales'] // rfq
const PO = ['role-admin', 'role-purchasing', 'role-stock', 'role-accountant'] // purchase-orders
const SO = ['role-admin', 'role-sales', 'role-accountant'] // sales-orders
const REC_MENU = '[data-tour="dash-rec-first"] [data-row-menu]'
const TO_PURCHASING = { key: 'tab', route: '/dashboard', target: 'dash-tab-purchasing', advanceOn: 'route', path: '/dashboard/purchasing' }
const TO_SALES = { key: 'tab', route: '/dashboard', target: 'dash-tab-sales', advanceOn: 'route', path: '/dashboard/sales' }
const HISTORY = [
  { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
  { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
]

export const DASHBOARD_TOURS = [
  {
    id: 'dashboard.read',
    ns: 'dashboard',
    key: 'read',
    module: 'dashboard',
    roles: ALL,
    minutes: 2,
    pages: ['/dashboard', '/dashboard/*'],
    articles: [],
    steps: [
      { key: 'kpis', route: '/dashboard', target: 'dash-kpis', advanceOn: 'manual' },
      { key: 'purchasing', target: 'dash-tab-purchasing', advanceOn: 'route', path: '/dashboard/purchasing' },
      { key: 'decisions', route: '/dashboard/purchasing', target: 'dash-decisions', advanceOn: 'manual', waitFor: 10000 },
      { key: 'sales', target: 'dash-tab-sales', advanceOn: 'route', path: '/dashboard/sales' },
      { key: 'incoming', route: '/dashboard/sales', target: 'dash-incoming', advanceOn: 'manual', waitFor: 10000 },
      { key: 'overview', target: 'dash-tab-overview', advanceOn: 'route', path: '/dashboard' },
      // Only for roles with the assistant (an Accountant's tour ends at the overview).
      { key: 'rec', target: 'dash-rec-first', advanceOn: 'route', path: '/assistant', waitFor: 10000, needs: 'assistant' },
      { key: 'math', target: 'assist-math-body', advanceOn: 'manual', waitFor: 10000, needs: 'assistant' },
    ],
  },
  {
    // v1.4. The Purchasing tab in depth (dashboard.read only touches it). Read-only; open to every role like the tab.
    id: 'dashboard.purchasing',
    ns: 'dashboard',
    key: 'purchasing',
    module: 'dashboard',
    roles: ALL,
    minutes: 2,
    pages: ['/dashboard/purchasing'],
    steps: [
      { key: 'tab', route: '/dashboard', target: 'dash-tab-purchasing', advanceOn: 'route', path: '/dashboard/purchasing' },
      { key: 'kpis', route: '/dashboard/purchasing', target: 'dash-purchasing-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'decisions', target: 'dash-decisions', advanceOn: 'manual' },
      { key: 'alerts', target: 'dash-stock-alerts', advanceOn: 'manual' },
      { key: 'orders', target: 'dash-po-table', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. The Sales tab in depth. Read-only; open to every role like the tab.
    id: 'dashboard.sales',
    ns: 'dashboard',
    key: 'sales',
    module: 'dashboard',
    roles: ALL,
    minutes: 2,
    pages: ['/dashboard/sales'],
    steps: [
      { key: 'tab', route: '/dashboard', target: 'dash-tab-sales', advanceOn: 'route', path: '/dashboard/sales' },
      { key: 'kpis', route: '/dashboard/sales', target: 'dash-sales-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'incoming', target: 'dash-incoming', advanceOn: 'manual' },
      { key: 'shipping', target: 'dash-shipping', advanceOn: 'manual' },
      { key: 'orders', target: 'dash-so-table', advanceOn: 'manual' },
    ],
  },
  // ─── v1.5 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // Overview alerts: read them, open the near-expiry one (Stock › Near expiry). Read-only.
    id: 'dashboard.alerts',
    ns: 'dashboard',
    key: 'alerts',
    module: 'dashboard',
    alsoModules: ['stock'],
    roles: STOCK,
    minutes: 1,
    pages: ['/dashboard'],
    steps: [
      { key: 'alerts', route: '/dashboard', target: 'dash-alerts', advanceOn: 'manual', waitFor: 10000 },
      { key: 'expiring', target: 'dash-alert-expiring', advanceOn: 'open', selector: '[data-tour="stock-expiry-table"]' },
      { key: 'page', target: 'stock-expiry-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Overview KPI cards: each opens its page; open Stock value. Read-only.
    id: 'dashboard.kpis',
    ns: 'dashboard',
    key: 'kpis',
    module: 'dashboard',
    alsoModules: ['stock'],
    roles: STOCK,
    minutes: 1,
    pages: ['/dashboard'],
    steps: [
      { key: 'kpis', route: '/dashboard', target: 'dash-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'stock', target: 'dash-kpi-stock', advanceOn: 'open', selector: '[data-tour="stock-kpis"]' },
      { key: 'page', target: 'stock-kpis', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Overview charts: sales by month and stock value by status. Read-only; every role.
    id: 'dashboard.charts',
    ns: 'dashboard',
    key: 'charts',
    module: 'dashboard',
    roles: ALL,
    minutes: 1,
    pages: ['/dashboard'],
    steps: [
      { key: 'sales', route: '/dashboard', target: '[data-slot="chart-card"]', advanceOn: 'manual', waitFor: 10000 },
      { key: 'stock', target: '[data-slot="chart-card"] ~ [data-slot="chart-card"]', advanceOn: 'manual' },
    ],
  },
  {
    // Overview › a recommendation's ⋯ «اقبل»: accept it without leaving the Dashboard.
    id: 'dashboard.acceptRec',
    ns: 'dashboard',
    key: 'acceptRec',
    module: 'dashboard',
    alsoModules: ['assistant'],
    roles: STOCK,
    minutes: 1,
    pages: ['/dashboard'],
    steps: [
      // One step for ⋯ + «اقبل»: it ends when the confirmation toast shows.
      { key: 'menu', route: '/dashboard', target: REC_MENU, advanceOn: 'open', selector: '[data-sonner-toast]', waitFor: 10000 },
      { key: 'all', target: 'dash-all-recs', advanceOn: 'route', path: '/assistant' },
      ...HISTORY,
    ],
  },
  {
    // Overview › a recommendation's ⋯ «عدّل»: the Assistant's Edit dialog for it.
    id: 'dashboard.editRec',
    ns: 'dashboard',
    key: 'editRec',
    module: 'dashboard',
    alsoModules: ['assistant'],
    roles: STOCK,
    minutes: 2,
    pages: ['/dashboard'],
    steps: [
      { key: 'menu', route: '/dashboard', target: REC_MENU, advanceOn: 'open', selector: '[data-tour="assist-edit-fields"]', waitFor: 10000 },
      { key: 'fields', target: 'assist-edit-fields', advanceOn: 'manual', waitFor: 10000 },
      { key: 'submit', target: 'assist-edit-submit', advanceOn: 'gone' },
      ...HISTORY,
    ],
  },
  {
    // Overview › a recommendation's ⋯ «تجاهل»: the Assistant's Dismiss dialog for it.
    id: 'dashboard.dismissRec',
    ns: 'dashboard',
    key: 'dismissRec',
    module: 'dashboard',
    alsoModules: ['assistant'],
    roles: STOCK,
    minutes: 1,
    pages: ['/dashboard'],
    steps: [
      { key: 'menu', route: '/dashboard', target: REC_MENU, advanceOn: 'open', selector: '[data-tour="assist-dismiss-reason"]', waitFor: 10000 },
      { key: 'reason', target: 'assist-dismiss-reason', advanceOn: 'manual', waitFor: 10000 },
      { key: 'submit', target: 'assist-dismiss-submit', advanceOn: 'gone' },
      ...HISTORY,
    ],
  },
  {
    // «طلب تسعير جديد» (every tab): the New RFQ page. Read-only.
    id: 'dashboard.newRfq',
    ns: 'dashboard',
    key: 'newRfq',
    module: 'dashboard',
    alsoModules: ['rfq'],
    roles: RFQ,
    minutes: 1,
    pages: ['/dashboard', '/dashboard/*'],
    steps: [
      { key: 'open', route: '/dashboard', target: 'dash-new-rfq', advanceOn: 'route', path: '/rfq/new' },
      { key: 'form', route: '/rfq/new', target: 'rfq-delivery', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // «رفع قائمة نواقص» (wide screens): the New RFQ page, to list what you're short of. Read-only.
    id: 'dashboard.uploadShortage',
    ns: 'dashboard',
    key: 'uploadShortage',
    module: 'dashboard',
    alsoModules: ['rfq'],
    roles: RFQ,
    minutes: 1,
    pages: ['/dashboard', '/dashboard/*'],
    steps: [
      { key: 'open', route: '/dashboard', target: 'dash-upload-shortage', advanceOn: 'route', path: '/rfq/new?from=upload' },
      { key: 'form', route: '/rfq/new?from=upload', target: 'rfq-delivery', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Purchasing › «إعادة طلب سابق»: the completed purchase orders. Read-only.
    id: 'dashboard.repeatOrder',
    ns: 'dashboard',
    key: 'repeatOrder',
    module: 'dashboard',
    alsoModules: ['purchase-orders'],
    roles: PO,
    minutes: 1,
    pages: ['/dashboard/purchasing'],
    steps: [
      TO_PURCHASING,
      { key: 'open', route: '/dashboard/purchasing', target: 'dash-tab-action', advanceOn: 'route', path: '/purchase-orders/completed', waitFor: 10000 },
      { key: 'list', route: '/purchase-orders/completed', target: '[data-slot="data-table"]', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Purchasing › «تحتاج قرارك»: open the first decision (compare offers, receive, review a return). Read-only.
    id: 'dashboard.decisions',
    ns: 'dashboard',
    key: 'decisions',
    module: 'dashboard',
    alsoModules: ['compare', 'receiving'],
    roles: ['role-admin', 'role-purchasing'],
    minutes: 1,
    pages: ['/dashboard/purchasing'],
    steps: [
      TO_PURCHASING,
      { key: 'decisions', route: '/dashboard/purchasing', target: 'dash-decisions', advanceOn: 'manual', waitFor: 10000 },
      { key: 'open', target: '[data-tour="dash-decisions"] a[href]', advanceOn: 'open', selector: '[data-tour="cmp-offers"], [data-tour="rcv-lines"], [data-tour="rcv-receipt-sheet"]' },
      { key: 'page', target: '[data-tour="cmp-offers"], [data-tour="rcv-lines"], [data-tour="rcv-receipt-sheet"]', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Purchasing › «تنبيهات المخزون»: open a product that's below its reorder point. Read-only.
    id: 'dashboard.stockAlerts',
    ns: 'dashboard',
    key: 'stockAlerts',
    module: 'dashboard',
    alsoModules: ['stock'],
    roles: STOCK,
    minutes: 1,
    pages: ['/dashboard/purchasing'],
    steps: [
      TO_PURCHASING,
      { key: 'alerts', route: '/dashboard/purchasing', target: 'dash-stock-alerts', advanceOn: 'manual', waitFor: 10000 },
      { key: 'product', target: '[data-tour="dash-stock-alerts"] a[href*="/stock/products/"]', advanceOn: 'open', selector: '[data-tour="stock-product-assistant"]' },
      { key: 'page', target: 'stock-product-assistant', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Purchasing › «اطلب تسعير للكل»: the assistant's reorder request (a draft RFQ), or its reorder cards. Read-only.
    id: 'dashboard.rfqAll',
    ns: 'dashboard',
    key: 'rfqAll',
    module: 'dashboard',
    alsoModules: ['rfq', 'assistant'],
    roles: RFQ,
    minutes: 1,
    pages: ['/dashboard/purchasing'],
    steps: [
      TO_PURCHASING,
      { key: 'open', route: '/dashboard/purchasing', target: 'dash-rfq-all', advanceOn: 'open', selector: '[data-tour="rfq-delivery"], [data-tour="assist-card"]', waitFor: 10000 },
      { key: 'page', target: '[data-tour="rfq-delivery"], [data-tour="assist-card"]', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Purchasing › «آخر أوامر الشراء» › row ⋯ «افتح الطلب»: the purchase order page. Read-only.
    id: 'dashboard.poRow',
    ns: 'dashboard',
    key: 'poRow',
    module: 'dashboard',
    alsoModules: ['purchase-orders'],
    roles: PO,
    minutes: 1,
    pages: ['/dashboard/purchasing'],
    steps: [
      TO_PURCHASING,
      { key: 'orders', route: '/dashboard/purchasing', target: 'dash-po-table', advanceOn: 'manual', waitFor: 10000 },
      { key: 'menu', target: '[data-tour="dash-po-table"] [data-row-menu]', advanceOn: 'open', selector: '[data-tour="po-status"]' },
      { key: 'page', target: 'po-status', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Sales › «اعرض منتج»: the New listing sheet in My listings. Read-only until you publish.
    id: 'dashboard.listProduct',
    ns: 'dashboard',
    key: 'listProduct',
    module: 'dashboard',
    alsoModules: ['listings'],
    roles: ['role-admin', 'role-sales'],
    minutes: 1,
    pages: ['/dashboard/sales'],
    steps: [
      TO_SALES,
      { key: 'open', route: '/dashboard/sales', target: 'dash-tab-action', advanceOn: 'open', selector: '[data-tour="lst-sheet-product"]', waitFor: 10000 },
      { key: 'sheet', target: 'lst-sheet-product', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Sales › «طلبات تسعير تحتاج ردّك» › «قدّم عرض»: the offer sheet for that request. Read-only until you send.
    id: 'dashboard.sendOffer',
    ns: 'dashboard',
    key: 'sendOffer',
    module: 'dashboard',
    alsoModules: ['rfq'],
    roles: ['role-admin', 'role-sales'],
    minutes: 1,
    pages: ['/dashboard/sales'],
    steps: [
      TO_SALES,
      { key: 'incoming', route: '/dashboard/sales', target: 'dash-incoming', advanceOn: 'manual', waitFor: 10000 },
      { key: 'send', target: '[data-tour="dash-incoming"] a[href*="offer="]', advanceOn: 'open', selector: '[data-tour="rfq-offer-terms"]' },
      { key: 'sheet', target: 'rfq-offer-terms', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Sales › «حالة الشحن»: a row's button opens the order to ship, track or follow up. Read-only.
    id: 'dashboard.shipping',
    ns: 'dashboard',
    key: 'shipping',
    module: 'dashboard',
    alsoModules: ['sales-orders'],
    roles: SO,
    minutes: 1,
    pages: ['/dashboard/sales'],
    steps: [
      TO_SALES,
      { key: 'shipping', route: '/dashboard/sales', target: 'dash-shipping', advanceOn: 'manual', waitFor: 10000 },
      // One order ready opens that order; more open the in-progress list.
      { key: 'open', target: '[data-tour="dash-shipping"] a[href]', advanceOn: 'open', selector: '[data-tour="so-status"], [data-tour="so-row-prepare"], [data-tour="so-row-shipped"], [data-tour="so-row-new"]' },
      { key: 'page', target: '[data-tour="so-status"], [data-tour="so-row-prepare"], [data-tour="so-row-shipped"], [data-tour="so-row-new"]', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Sales › «آخر طلبات البيع» › row ⋯ «افتح الطلب»: the sales order page. Read-only.
    id: 'dashboard.soRow',
    ns: 'dashboard',
    key: 'soRow',
    module: 'dashboard',
    alsoModules: ['sales-orders'],
    roles: SO,
    minutes: 1,
    pages: ['/dashboard/sales'],
    steps: [
      TO_SALES,
      { key: 'orders', route: '/dashboard/sales', target: 'dash-so-table', advanceOn: 'manual', waitFor: 10000 },
      { key: 'menu', target: '[data-tour="dash-so-table"] [data-row-menu]', advanceOn: 'open', selector: '[data-tour="so-items"]' },
      { key: 'page', target: 'so-items', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
]
