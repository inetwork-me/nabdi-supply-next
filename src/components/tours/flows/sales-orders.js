/*
 * Sales orders tours (v1.2; map flows 16–17). Copy: messages/<loc>/salesOrders.json › tours.<key>. Roles from the code:
 * actionSession('sales-orders') → Admin, Sales, Accountant (the Stock role has no sales-orders). Flow 16 is split in
 * two tours (accept · prepare and ship). Flow 17 is reworded: there is no in-app reply; «راسل المشتري» opens WhatsApp
 * outside the app, so the tour only points at it and declines with a reason. v1.4 adds mark delivered and cancel.
 */
const ROLES = ['role-sales', 'role-accountant', 'role-admin']
// Filters: the Select from lg up; below lg the Mobile Filter Bar's Filters button (the Select is in its sheet).
const filterOr = (id) => `[data-tour="${id}"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]`
const SEARCH = '[data-slot="filter-bar"] input[type="search"]'
const FILTER_BAR = '[data-slot="filter-bar"]'
const menuOf = (row) => `[data-tour="${row}"] [aria-haspopup]`
// List quick actions save and show a success toast (sonner); the row then moves tab.
const TOAST_OK = '[data-slot="toast"][data-tone="success"]'

export const SALES_ORDERS_TOURS = [
  {
    id: 'sales-orders.accept',
    ns: 'salesOrders',
    key: 'accept',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: ['/sales-orders', '/sales-orders/:id'],
    articles: ['art-026', 'art-035'],
    steps: [
      { key: 'open', route: '/sales-orders', target: 'so-row-new', advanceOn: 'click' },
      { key: 'items', target: 'so-items', advanceOn: 'manual' },
      // Moves on when the app lands on In progress (only after the accept saved).
      { key: 'accept', target: 'so-accept', advanceOn: 'route', path: '/sales-orders/in-progress' },
      { key: 'result', route: '/sales-orders/in-progress', target: 'so-tab-in-progress', advanceOn: 'manual' },
    ],
  },
  {
    id: 'sales-orders.ship',
    ns: 'salesOrders',
    key: 'ship',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 3,
    pages: ['/sales-orders/in-progress'],
    articles: ['art-028'],
    steps: [
      { key: 'open', route: '/sales-orders/in-progress', target: 'so-row-prepare', advanceOn: 'click' },
      { key: 'ready', target: 'so-ready', advanceOn: 'click' },
      { key: 'ship', target: 'so-ship', advanceOn: 'click' },
      { key: 'number', target: 'so-ship-no', advanceOn: 'input', match: '\\S' },
      { key: 'method', target: 'so-ship-method', advanceOn: 'manual' },
      { key: 'dates', target: 'so-ship-dates', advanceOn: 'manual' },
      { key: 'channels', target: 'so-ship-channels', advanceOn: 'manual' },
      { key: 'confirm', target: 'so-ship-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/sales-orders/in-progress', target: 'so-tab-in-progress', advanceOn: 'manual' },
    ],
  },
  {
    id: 'sales-orders.decline',
    ns: 'salesOrders',
    key: 'decline',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: ['/sales-orders/completed'],
    articles: ['art-027'],
    steps: [
      { key: 'open', route: '/sales-orders', target: 'so-row-new', advanceOn: 'click' },
      { key: 'message', target: 'so-message-buyer', advanceOn: 'manual', optional: true },
      { key: 'decline', target: 'so-decline', advanceOn: 'click' },
      { key: 'reason', target: 'so-decline-reason', advanceOn: 'manual' },
      { key: 'confirm', target: 'so-decline-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/sales-orders', target: 'so-tab-completed', advanceOn: 'manual' },
    ],
  },
  // v1.4: one tour per flow (account menu «جولة سريعة»).
  {
    id: 'sales-orders.deliver',
    ns: 'salesOrders',
    key: 'deliver',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: ['/sales-orders/:id'],
    steps: [
      { key: 'open', route: '/sales-orders/in-progress', target: 'so-row-shipped', advanceOn: 'click' },
      { key: 'tracking', target: 'so-delivery', advanceOn: 'manual' },
      { key: 'print', target: 'so-print', advanceOn: 'manual', optional: true },
      { key: 'deliver', target: 'so-deliver', advanceOn: 'gone' },
      { key: 'invoice', target: 'so-delivery', advanceOn: 'manual' },
      { key: 'result', target: 'so-timeline', advanceOn: 'manual' },
    ],
  },
  {
    id: 'sales-orders.cancel',
    ns: 'salesOrders',
    key: 'cancel',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: [],
    steps: [
      { key: 'open', route: '/sales-orders/in-progress', target: 'so-row-prepare', advanceOn: 'click' },
      { key: 'cancel', target: 'so-cancel', advanceOn: 'open', selector: '[data-tour="so-cancel-confirm"]' },
      { key: 'confirm', target: 'so-cancel-confirm', advanceOn: 'gone' },
      { key: 'status', target: 'so-status', advanceOn: 'manual' },
      { key: 'result', route: '/sales-orders/completed', target: 'so-tab-completed', advanceOn: 'manual' },
    ],
  },
  // v1.5: a tour for every other flow in the module (docs/tours-inventory/sales-orders.md).
  {
    // Read the New tab: KPIs, an order row (reply-by time), the status. Read only.
    id: 'sales-orders.new',
    ns: 'salesOrders',
    key: 'new',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders'],
    steps: [
      { key: 'kpis', route: '/sales-orders', target: 'so-kpis', advanceOn: 'manual' },
      { key: 'row', target: 'so-row-new', advanceOn: 'manual' },
      { key: 'tabs', target: 'so-tab-in-progress', advanceOn: 'manual' },
    ],
  },
  {
    // Read In progress: orders to prepare, ready to ship, on the way. Read only.
    id: 'sales-orders.inProgress',
    ns: 'salesOrders',
    key: 'inProgress',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders/in-progress'],
    steps: [
      { key: 'tab', route: '/sales-orders', target: 'so-tab-in-progress', advanceOn: 'route', path: '/sales-orders/in-progress' },
      { key: 'prepare', target: 'so-row-prepare', advanceOn: 'manual' },
      { key: 'shipped', target: 'so-row-shipped', advanceOn: 'manual' },
    ],
  },
  {
    // Read Completed with the Period filter (?period=30): delivered (invoice state), declined, cancelled. Read only.
    id: 'sales-orders.completed',
    ns: 'salesOrders',
    key: 'completed',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders/completed'],
    steps: [
      { key: 'tab', route: '/sales-orders', target: 'so-tab-completed', advanceOn: 'route', path: '/sales-orders/completed' },
      { key: 'period', route: '/sales-orders/completed', target: filterOr('so-filter-period'), advanceOn: 'route', path: '/sales-orders/completed?period=30' },
      { key: 'row', target: 'so-row-first', advanceOn: 'manual' },
    ],
  },
  {
    // Filters on In progress: Status (?status=shipped), search, «مسح الفلاتر». Read only.
    id: 'sales-orders.filter',
    ns: 'salesOrders',
    key: 'filter',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders', '/sales-orders/in-progress', '/sales-orders/completed'],
    steps: [
      { key: 'tab', route: '/sales-orders', target: 'so-tab-in-progress', advanceOn: 'route', path: '/sales-orders/in-progress' },
      { key: 'status', route: '/sales-orders/in-progress', target: filterOr('so-filter-status'), advanceOn: 'route', path: '/sales-orders/in-progress?status=shipped' },
      { key: 'rows', target: 'so-row-shipped', advanceOn: 'manual' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'clear', target: FILTER_BAR, advanceOn: 'manual' },
    ],
  },
  {
    // «صدّر الطلبات»: the tab's orders as CSV (Outline at lg+, round primary below).
    id: 'sales-orders.export',
    ns: 'salesOrders',
    key: 'export',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders', '/sales-orders/in-progress', '/sales-orders/completed'],
    steps: [
      { key: 'export', route: '/sales-orders', target: 'so-export', advanceOn: 'click' },
      { key: 'tabs', target: 'so-tab-completed', advanceOn: 'manual' },
    ],
  },
  {
    // Read an order: status, items and batches, buyer, delivery and payment (invoice), totals and profit, history.
    id: 'sales-orders.detail',
    ns: 'salesOrders',
    key: 'detail',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: ['/sales-orders/:id'],
    steps: [
      { key: 'open', route: '/sales-orders/completed', target: 'so-row-first', advanceOn: 'click' },
      { key: 'status', target: 'so-status', advanceOn: 'manual' },
      { key: 'items', target: 'so-items', advanceOn: 'manual' },
      { key: 'buyer', target: 'so-buyer', advanceOn: 'manual' },
      { key: 'delivery', target: 'so-delivery', advanceOn: 'manual' },
      { key: 'totals', target: 'so-totals', advanceOn: 'manual' },
      { key: 'timeline', target: 'so-timeline', advanceOn: 'manual' },
    ],
  },
  {
    // Accept from the list: row ⋯ › «اقبل الطلب» (no detail page); the order moves to In progress.
    id: 'sales-orders.acceptFromList',
    ns: 'salesOrders',
    key: 'acceptFromList',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders'],
    steps: [
      // One step for ⋯ + item: a step change while the menu is open would move focus to the card and close it.
      { key: 'menu', route: '/sales-orders', target: menuOf('so-row-new'), advanceOn: 'open', selector: TOAST_OK },
      { key: 'tab', target: 'so-tab-in-progress', advanceOn: 'route', path: '/sales-orders/in-progress' },
      { key: 'result', target: 'so-row-prepare', advanceOn: 'manual' },
    ],
  },
  {
    // Decline from the list with your own reason: row ⋯ › «ارفض الطلب» → reason «سبب ثاني» + text.
    id: 'sales-orders.declineOther',
    ns: 'salesOrders',
    key: 'declineOther',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 2,
    pages: ['/sales-orders'],
    steps: [
      { key: 'menu', route: '/sales-orders', target: menuOf('so-row-new'), advanceOn: 'open', selector: '[data-tour="so-decline-reason"]' },
      { key: 'reason', target: 'so-decline-reason', advanceOn: 'input' },
      { key: 'text', target: '#so-decline-text', advanceOn: 'input', match: '\\S' },
      { key: 'confirm', target: 'so-decline-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/sales-orders', target: 'so-tab-completed', advanceOn: 'manual' },
    ],
  },
  {
    // From the list: ⋯ › «جاهز للشحن», then the ready row opens the Ship sheet; ship by courier (carrier name).
    id: 'sales-orders.shipFromList',
    ns: 'salesOrders',
    key: 'shipFromList',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 3,
    pages: ['/sales-orders/in-progress'],
    steps: [
      { key: 'ready', route: '/sales-orders/in-progress', target: menuOf('so-row-prepare'), advanceOn: 'open', selector: '[data-tour="so-row-ready"]' },
      { key: 'open', target: 'so-row-ready', advanceOn: 'open', selector: '[data-tour="so-ship-no"]' },
      { key: 'number', target: 'so-ship-no', advanceOn: 'input', match: '\\S' },
      { key: 'method', target: 'so-ship-method', advanceOn: 'input' },
      { key: 'carrier', target: 'so-ship-carrier', advanceOn: 'input', match: '\\S' },
      { key: 'confirm', target: 'so-ship-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/sales-orders/in-progress', target: 'so-row-shipped', advanceOn: 'manual' },
    ],
  },
  {
    // From the list: shipped row ⋯ › «انسلّم للمشتري»; the order moves to Completed and its invoice is issued.
    id: 'sales-orders.deliverFromList',
    ns: 'salesOrders',
    key: 'deliverFromList',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders/in-progress'],
    steps: [
      { key: 'menu', route: '/sales-orders/in-progress', target: menuOf('so-row-shipped'), advanceOn: 'open', selector: TOAST_OK },
      { key: 'tab', target: 'so-tab-completed', advanceOn: 'route', path: '/sales-orders/completed' },
      { key: 'result', target: 'so-row-first', advanceOn: 'manual' },
    ],
  },
  {
    // Print the waybill of a ready or shipped order (browser print dialog).
    id: 'sales-orders.print',
    ns: 'salesOrders',
    key: 'print',
    module: 'sales-orders',
    roles: ROLES,
    minutes: 1,
    pages: ['/sales-orders/:id'],
    steps: [
      { key: 'open', route: '/sales-orders/in-progress', target: 'so-row-shipped', advanceOn: 'click' },
      { key: 'delivery', target: 'so-delivery', advanceOn: 'manual' },
      { key: 'print', target: 'so-print', advanceOn: 'click' },
    ],
  },
  {
    // Order items ⋯: the reserved batch («التشغيلة B-…», Stock › Batches); «شوف عروضي» too when the line came from a
    // listing (seeded orders have none). Read only.
    id: 'sales-orders.itemLinks',
    ns: 'salesOrders',
    key: 'itemLinks',
    module: 'sales-orders',
    roles: ['role-sales', 'role-admin'],
    minutes: 1,
    pages: ['/sales-orders/:id'],
    alsoModules: ['stock'],
    steps: [
      { key: 'open', route: '/sales-orders', target: 'so-row-new', advanceOn: 'click' },
      { key: 'menu', target: '[data-tour="so-items"] [aria-haspopup]', advanceOn: 'route', path: '/stock/batches' },
      { key: 'batch', target: SEARCH, advanceOn: 'manual' },
    ],
  },
]
