/*
 * Sales orders tours (v1.2; map flows 16–17). Copy: messages/<loc>/salesOrders.json › tours.<key>. Roles from the code:
 * actionSession('sales-orders') → Admin, Sales, Accountant (the Stock role has no sales-orders). Flow 16 is split in
 * two tours (accept · prepare and ship). Flow 17 is reworded: there is no in-app reply; «راسل المشتري» opens WhatsApp
 * outside the app, so the tour only points at it and declines with a reason. v1.4 adds mark delivered and cancel.
 */
const ROLES = ['role-sales', 'role-accountant', 'role-admin']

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
]
