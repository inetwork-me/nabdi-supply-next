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
]
