/*
 * Purchase-order tours (v1.2; map flows 9–10). Copy: messages/<loc>/purchaseOrders.json › tours.<key>.
 * There is no manual PO create («أمر شراء جديد» goes to /rfq/new): POs come from an award (compare.award) or a
 * marketplace checkout (marketplace.buy). So flow 9 is "resubmit a sent-back draft" (PO-1448-127 in the demo data).
 * Roles from the code:
 *   resubmit: poActor() = actionSession('purchase-orders') → Admin, Purchasing, Stock, Accountant.
 *   approve:  only the user named as approver (thresholds.approverUserId / secondApproverUserId) and never the creator
 *             (decision 47, _decide.js + procurement.js ownOrder). Listed for Admin and Accountant (user decision
 *             2026-12-15); the copy says only the named approver can approve.
 */
const ALL = ['role-purchasing', 'role-stock', 'role-accountant', 'role-admin']
const APPROVERS = ['role-accountant', 'role-admin']
// v1.5: filter steps target the visible Filter Bar and advance on the URL; «مسح الفلاتر» carries `filter-reset`.
const FILTER_BAR = '[data-slot=filter-bar]'
const SEARCH = '[data-slot=filter-bar] input[type=search]'
const TAB = {
  approval: { key: 'tab', route: '/purchase-orders', target: 'po-tab-approval', advanceOn: 'route', path: '/purchase-orders/approval' },
  completed: { key: 'tab', route: '/purchase-orders', target: 'po-tab-completed', advanceOn: 'route', path: '/purchase-orders/completed' },
}
const tour = (key, o) => ({ id: `purchase-orders.${key}`, ns: 'purchaseOrders', key, module: 'purchase-orders', articles: [], minutes: 1, ...o })
/** Search, filter and export tours of one list tab (`tab` = null for In progress). */
function listTours(prefix, base, tab, status, period) {
  const lead = tab ? [{ ...TAB[tab] }] : []
  const at = (s) => ({ ...s, route: base })
  const name = (k) => (prefix ? `${prefix}${k[0].toUpperCase()}${k.slice(1)}` : k)
  return [
    tour(name('search'), {
      roles: ALL, pages: [base],
      steps: [...lead, at({ key: 'search', target: SEARCH, advanceOn: 'input', match: '\\S{2,}' }), { key: 'results', target: 'po-table', advanceOn: 'manual' }, { key: 'clear', target: 'filter-reset', advanceOn: 'click' }],
    }),
    tour(name('filter'), {
      roles: ALL, pages: [base],
      steps: [
        ...lead,
        at({ key: 'status', target: FILTER_BAR, advanceOn: 'route', path: `${base}?status=${status}` }),
        { key: 'period', target: FILTER_BAR, advanceOn: 'route', path: `${base}?period=${period}` },
        { key: 'branch', target: FILTER_BAR, advanceOn: 'route', path: `${base}?branch=br-nakheel` },
        { key: 'clear', target: 'filter-reset', advanceOn: 'click' },
      ],
    }),
    // «صدّر القائمة» is in the page actions from 1024 (below, the step is explained).
    tour(name('export'), {
      roles: ALL, pages: [base],
      steps: [...lead, at({ key: 'list', target: 'po-table', advanceOn: 'manual' }), { key: 'export', target: 'po-export', advanceOn: 'click' }],
    }),
  ]
}

export const PURCHASE_ORDERS_TOURS = [
  {
    // v1.4: follow an order (read only): status stepper, products and their batches, history, delivery & payment.
    // Listed first so «جولة سريعة» on an order's page starts it. The row hook is an order on its way (In progress).
    // «استلم الشحنة» shows only while the order can be received: optional.
    id: 'purchase-orders.track',
    ns: 'purchaseOrders',
    key: 'track',
    module: 'purchase-orders',
    roles: ['role-purchasing', 'role-stock', 'role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/purchase-orders/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/purchase-orders', target: 'po-row-track', advanceOn: 'open', selector: '[data-tour="po-status"]' },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
      { key: 'items', target: 'po-items', advanceOn: 'manual' },
      { key: 'history', target: 'po-history', advanceOn: 'manual' },
      { key: 'delivery', target: 'po-delivery', advanceOn: 'manual' },
      { key: 'receive', target: 'po-receive', advanceOn: 'manual', optional: true },
    ],
  },
  {
    id: 'purchase-orders.approve',
    ns: 'purchaseOrders',
    key: 'approve',
    module: 'purchase-orders',
    roles: ['role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/purchase-orders/approval'],
    articles: ['art-011'],
    steps: [
      { key: 'tab', route: '/purchase-orders', target: 'po-tab-approval', advanceOn: 'route', path: '/purchase-orders/approval' },
      { key: 'row', target: 'po-row-approve', advanceOn: 'open', selector: '[data-tour="po-approve-confirm"]' },
      { key: 'check', target: 'po-approve-summary', advanceOn: 'manual' },
      { key: 'approve', target: 'po-approve-confirm', advanceOn: 'gone' },
      { key: 'result', target: 'po-kpi-awaiting', advanceOn: 'manual' },
    ],
  },
  {
    id: 'purchase-orders.resubmit',
    ns: 'purchaseOrders',
    key: 'resubmit',
    module: 'purchase-orders',
    roles: ['role-purchasing', 'role-stock', 'role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/purchase-orders', '/purchase-orders/:id'],
    articles: ['art-012'],
    steps: [
      { key: 'tab', route: '/purchase-orders', target: 'po-tab-approval', advanceOn: 'route', path: '/purchase-orders/approval' },
      { key: 'row', target: 'po-row-draft', advanceOn: 'open', selector: '[data-tour="po-history"]' },
      { key: 'history', target: 'po-history', advanceOn: 'manual' },
      { key: 'resubmit', target: 'po-resubmit', advanceOn: 'click' },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: the approver sends an order back for changes (row ⋯ › «رجّعه للتعديل», purchase-orders/reject): it goes
    // back to its creator as a draft. There is no reason field in the code (no designed reason step).
    id: 'purchase-orders.sendBack',
    ns: 'purchaseOrders',
    key: 'sendBack',
    module: 'purchase-orders',
    roles: ['role-accountant', 'role-admin'],
    minutes: 1,
    pages: ['/purchase-orders/approval'],
    articles: [],
    steps: [
      { key: 'tab', route: '/purchase-orders', target: 'po-tab-approval', advanceOn: 'route', path: '/purchase-orders/approval' },
      { key: 'menu', target: '[data-tour="po-row-approve"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-send-back"]' },
      { key: 'sendBack', target: 'po-send-back', advanceOn: 'click' },
      { key: 'result', target: 'po-kpi-awaiting', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: cancel a draft order (purchase-orders/cancel, drafts only): an RFQ it came from opens for award again.
    id: 'purchase-orders.cancel',
    ns: 'purchaseOrders',
    key: 'cancel',
    module: 'purchase-orders',
    roles: ['role-purchasing', 'role-stock', 'role-accountant', 'role-admin'],
    minutes: 1,
    pages: ['/purchase-orders/approval'],
    articles: [],
    steps: [
      { key: 'tab', route: '/purchase-orders', target: 'po-tab-approval', advanceOn: 'route', path: '/purchase-orders/approval' },
      { key: 'menu', target: '[data-tour="po-row-draft"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-cancel"]' },
      { key: 'pick', target: 'po-cancel', advanceOn: 'open', selector: '[data-tour="po-cancel-confirm"]' },
      { key: 'confirm', target: 'po-cancel-confirm', advanceOn: 'gone' },
      { key: 'completed', target: 'po-tab-completed', advanceOn: 'route', path: '/purchase-orders/completed' },
    ],
  },
  // v1.5: every other flow of the module (docs/tours-inventory/purchase-orders.md).
  tour('list', {
    // In progress, read as a page: counters, the table, the row ⋯ menu.
    roles: ALL, pages: ['/purchase-orders'],
    steps: [
      { key: 'kpis', route: '/purchase-orders', target: 'po-kpis', advanceOn: 'manual' },
      { key: 'table', target: 'po-table', advanceOn: 'manual' },
      { key: 'menu', target: '[data-tour="po-row-track"] button[aria-haspopup]', advanceOn: 'manual', optional: true },
    ],
  }),
  ...listTours('', '/purchase-orders', null, 'shipped', '30'),
  tour('new', {
    // «أمر شراء جديد» starts an RFQ (there is no manual PO form): RFQ module, Admin + Purchasing.
    roles: ['role-purchasing', 'role-admin'], alsoModules: ['rfq'], pages: ['/purchase-orders'],
    steps: [
      { key: 'open', route: '/purchase-orders', target: 'po-new', advanceOn: 'route', path: '/rfq/new' },
      { key: 'form', target: 'rfq-line-product', advanceOn: 'manual', waitFor: 10000 },
    ],
  }),
  tour('receive', {
    // Row ⋯ › «استلم الشحنة» on an order on its way → the Receiving page (Admin, Purchasing, Stock).
    roles: ['role-purchasing', 'role-stock', 'role-admin'], alsoModules: ['receiving'], pages: ['/purchase-orders'],
    steps: [
      { key: 'menu', route: '/purchase-orders', target: '[data-tour="po-row-track"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-receive-menu"]' },
      { key: 'pick', target: 'po-receive-menu', advanceOn: 'click' },
      { key: 'receive', target: 'rcv-lines', advanceOn: 'manual', waitFor: 10000 },
    ],
  }),
  tour('print', {
    roles: ALL, pages: ['/purchase-orders/:id'],
    steps: [
      { key: 'open', route: '/purchase-orders', target: 'po-row-track', advanceOn: 'open', selector: '[data-tour="po-status"]' },
      { key: 'print', target: 'po-print', advanceOn: 'click' },
    ],
  }),
  tour('message', {
    // The provider card and «راسل المزوّد» (WhatsApp, a new tab). Shown only when the provider has a number.
    roles: ALL, pages: ['/purchase-orders/:id'],
    steps: [
      { key: 'open', route: '/purchase-orders', target: 'po-row-track', advanceOn: 'open', selector: '[data-tour="po-provider"]' },
      { key: 'provider', target: 'po-provider', advanceOn: 'manual' },
      { key: 'message', target: 'po-message', advanceOn: 'click' },
    ],
  }),
  tour('viewProduct', {
    // Products ⋯ › «شوف المنتج» → the product's stock page (Admin, Purchasing, Stock).
    roles: ['role-purchasing', 'role-stock', 'role-admin'], alsoModules: ['stock'], pages: ['/purchase-orders/:id'],
    steps: [
      { key: 'open', route: '/purchase-orders', target: 'po-row-track', advanceOn: 'open', selector: '[data-tour="po-items"]' },
      { key: 'menu', target: '[data-tour="po-item-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-view-product"]' },
      { key: 'pick', target: 'po-view-product', advanceOn: 'click' },
      { key: 'product', target: 'stock-product-assistant', advanceOn: 'manual', waitFor: 10000 },
    ],
  }),
  tour('approvalList', {
    // Awaiting approval, read as a page: my approvals, their value, my limit, the oldest; drafts sent back are here too.
    roles: ALL, pages: ['/purchase-orders/approval'],
    steps: [{ ...TAB.approval }, { key: 'kpis', route: '/purchase-orders/approval', target: 'po-kpis', advanceOn: 'manual' }, { key: 'table', target: 'po-table', advanceOn: 'manual' }],
  }),
  ...listTours('approval', '/purchase-orders/approval', 'approval', 'pendingApproval', '30'),
  tour('approveOverLimit', {
    // Over my approval limit: the dialog warns, my approval sends it to the second approver (thresholds.secondApproverUserId).
    roles: APPROVERS, minutes: 2, pages: ['/purchase-orders/approval'],
    steps: [
      { ...TAB.approval },
      { key: 'row', target: 'po-row-over-limit', advanceOn: 'open', selector: '[data-tour="po-approve-confirm"]' },
      { key: 'check', target: 'po-approve-summary', advanceOn: 'manual' },
      { key: 'approve', target: 'po-approve-confirm', advanceOn: 'gone' },
      { key: 'result', target: 'po-kpi-awaiting', advanceOn: 'manual' },
    ],
  }),
  tour('secondApproval', {
    // The second approver's turn: an order already approved once waits for them (no limit on step 2).
    roles: APPROVERS, minutes: 2, pages: ['/purchase-orders/approval'],
    steps: [
      { ...TAB.approval },
      { key: 'row', target: 'po-row-approve', advanceOn: 'open', selector: '[data-tour="po-approve-confirm"]' },
      { key: 'check', target: 'po-approve-summary', advanceOn: 'manual' },
      { key: 'approve', target: 'po-approve-confirm', advanceOn: 'gone' },
      { key: 'result', target: 'po-kpi-awaiting', advanceOn: 'manual' },
    ],
  }),
  tour('approveFromOrder', {
    // Row ⋯ › «افتح الأمر», then «اعتمد الأمر» on the order's page.
    roles: APPROVERS, minutes: 2, pages: ['/purchase-orders/:id'],
    steps: [
      { ...TAB.approval },
      { key: 'menu', target: '[data-tour="po-row-approve"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-open"]' },
      { key: 'open', target: 'po-open', advanceOn: 'click' },
      { key: 'approve', target: 'po-approve', advanceOn: 'open', selector: '[data-tour="po-approve-confirm"]', waitFor: 10000 },
      { key: 'confirm', target: 'po-approve-confirm', advanceOn: 'gone' },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
    ],
  }),
  tour('sendBackFromOrder', {
    roles: APPROVERS, pages: ['/purchase-orders/:id'],
    steps: [
      { ...TAB.approval },
      { key: 'menu', target: '[data-tour="po-row-approve"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-open"]' },
      { key: 'open', target: 'po-open', advanceOn: 'click' },
      { key: 'sendBack', target: 'po-send-back-order', advanceOn: 'click', waitFor: 10000 },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
    ],
  }),
  tour('cancelFromOrder', {
    // A draft's page › «ألغِ الأمر» + confirm (purchase-orders/cancel).
    roles: ALL, pages: ['/purchase-orders/:id'],
    steps: [
      { ...TAB.approval },
      { key: 'row', target: 'po-row-draft', advanceOn: 'open', selector: '[data-tour="po-cancel-order"]' },
      { key: 'cancel', target: 'po-cancel-order', advanceOn: 'open', selector: '[data-tour="po-cancel-confirm"]' },
      { key: 'confirm', target: 'po-cancel-confirm', advanceOn: 'gone' },
      { key: 'status', target: 'po-status', advanceOn: 'manual' },
    ],
  }),
  tour('resubmitFromList', {
    // A draft's row ⋯ › «أرسله للاعتماد مرة ثانية» (purchase-orders/submit), without opening it.
    roles: ALL, pages: ['/purchase-orders/approval'],
    steps: [
      { ...TAB.approval },
      { key: 'menu', target: '[data-tour="po-row-draft"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-resubmit-menu"]' },
      { key: 'pick', target: 'po-resubmit-menu', advanceOn: 'click' },
      { key: 'result', target: 'po-table', advanceOn: 'manual' },
    ],
  }),
  tour('completed', {
    roles: ALL, pages: ['/purchase-orders/completed'],
    steps: [{ ...TAB.completed }, { key: 'kpis', route: '/purchase-orders/completed', target: 'po-kpis', advanceOn: 'manual' }, { key: 'table', target: 'po-table', advanceOn: 'manual' }],
  }),
  ...listTours('completed', '/purchase-orders/completed', 'completed', 'closed', 'year'),
  tour('repeat', {
    // Completed row ⋯ › «كرر طلب سابق»: a new RFQ prefilled from the order (RFQ module, Admin + Purchasing).
    roles: ['role-purchasing', 'role-admin'], alsoModules: ['rfq'], pages: ['/purchase-orders/completed'],
    steps: [
      { ...TAB.completed },
      { key: 'menu', route: '/purchase-orders/completed', target: '[data-tour="po-row-completed"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="po-repeat"]' },
      { key: 'pick', target: 'po-repeat', advanceOn: 'click' },
      { key: 'form', target: 'rfq-line-product', advanceOn: 'manual', waitFor: 10000 },
    ],
  }),
  tour('openInvoice', {
    // A received order's «الفاتورة» link → the provider's invoice (Invoices module: Admin + Accountant).
    roles: ['role-accountant', 'role-admin'], alsoModules: ['invoices'], pages: ['/purchase-orders/:id'],
    steps: [
      { ...TAB.completed },
      { key: 'row', route: '/purchase-orders/completed', target: 'po-row-completed', advanceOn: 'open', selector: '[data-tour="po-invoice"]' },
      { key: 'invoice', target: 'po-invoice', advanceOn: 'click' },
      { key: 'inv', target: 'inv-payment', advanceOn: 'manual', waitFor: 10000 },
    ],
  }),
]
