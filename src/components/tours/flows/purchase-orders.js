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
]
