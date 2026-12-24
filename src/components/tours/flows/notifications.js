/*
 * Notifications tours (v1.2; map flow 25, split by role). Copy: messages/<loc>/notifications.json › tours.<key>.
 * Roles from the code: notifications is ALWAYS_ON (read, mark read: every role, actionSession('notifications'));
 * saving preferences needs role.modules === '*' (app/api/actions/notifications/settings/route.js) → Admin only, and the
 * sheet is read-only for the others. So: «read» for all five roles, «prefs» for Admin.
 * v1.4: «open» (open one notification → its page, marked read) and «filter» (walk the type tabs) for all five roles.
 */
const ALL = ['role-admin', 'role-purchasing', 'role-stock', 'role-sales', 'role-accountant']

export const NOTIFICATIONS_TOURS = [
  {
    id: 'notifications.read',
    ns: 'notifications',
    key: 'read',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications', '/notifications/*'],
    articles: [],
    steps: [
      { key: 'list', route: '/notifications', target: 'ntf-list', advanceOn: 'manual' },
      // Disabled when nothing is unread (a second run): skipped then.
      { key: 'markAll', target: 'ntf-mark-all', advanceOn: 'click', optional: true },
      { key: 'tabs', target: 'ntf-tabs', advanceOn: 'click' },
      { key: 'result', target: 'ntf-list', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'notifications.prefs',
    ns: 'notifications',
    key: 'prefs',
    module: 'notifications',
    roles: ['role-admin'],
    minutes: 1,
    pages: [],
    articles: [],
    steps: [
      { key: 'open', route: '/notifications', target: 'ntf-settings', advanceOn: 'open', selector: '[data-tour="ntf-prefs-save"]' },
      { key: 'channels', target: 'ntf-prefs-channels', advanceOn: 'manual' },
      { key: 'summary', target: 'ntf-prefs-summary', advanceOn: 'manual' },
      { key: 'save', target: 'ntf-prefs-save', advanceOn: 'gone' },
      { key: 'result', target: 'ntf-channels', advanceOn: 'manual' },
    ],
  },
  {
    id: 'notifications.open',
    ns: 'notifications',
    key: 'open',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications'],
    articles: [],
    steps: [
      { key: 'row', route: '/notifications', target: 'ntf-row', advanceOn: 'click' },
      // The row opens its own page (an order, an invoice, a batch…): the step points at the page it opened.
      { key: 'page', target: '#main', advanceOn: 'manual', waitFor: 10000 },
      { key: 'back', route: '/notifications', target: 'ntf-list', advanceOn: 'manual' },
    ],
  },
  {
    id: 'notifications.filter',
    ns: 'notifications',
    key: 'filter',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications/orders', '/notifications/payments', '/notifications/stock'],
    articles: [],
    steps: [
      { key: 'orders', route: '/notifications', target: 'ntf-tab-orders', advanceOn: 'route', path: '/notifications/orders' },
      { key: 'list', route: '/notifications/orders', target: 'ntf-list', advanceOn: 'manual' },
      { key: 'payments', target: 'ntf-tab-payments', advanceOn: 'route', path: '/notifications/payments' },
      { key: 'stock', target: 'ntf-tab-stock', advanceOn: 'route', path: '/notifications/stock' },
      { key: 'all', target: 'ntf-tab-all', advanceOn: 'route', path: '/notifications' },
      { key: 'result', route: '/notifications', target: 'ntf-list', advanceOn: 'manual' },
    ],
  },
  // v1.5: every other Notifications flow gets its own tour (docs/tours-inventory/notifications.md).
  {
    id: 'notifications.markAll',
    ns: 'notifications',
    key: 'markAll',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications/orders', '/notifications/payments', '/notifications/stock'],
    articles: [],
    steps: [
      { key: 'tab', route: '/notifications', target: 'ntf-tab-orders', advanceOn: 'route', path: '/notifications/orders' },
      // Disabled when the tab has nothing unread: explained then (missing copy).
      { key: 'mark', route: '/notifications/orders', target: 'ntf-mark-all', advanceOn: 'click' },
      { key: 'result', target: 'ntf-list', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'notifications.channels',
    ns: 'notifications',
    key: 'channels',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications', '/notifications/*'],
    articles: [],
    steps: [
      { key: 'card', route: '/notifications', target: 'ntf-channels', advanceOn: 'manual' },
      { key: 'edit', target: '[data-tour="ntf-channels"] [data-tour="ntf-settings"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 'notifications.viewSettings',
    ns: 'notifications',
    key: 'viewSettings',
    module: 'notifications',
    roles: ALL,
    minutes: 1,
    pages: ['/notifications', '/notifications/*'],
    articles: [],
    steps: [
      { key: 'open', route: '/notifications', target: 'ntf-settings', advanceOn: 'open', selector: '[data-tour="ntf-prefs-close"]' },
      { key: 'types', target: 'ntf-prefs-types', advanceOn: 'manual' },
      { key: 'channels', target: 'ntf-prefs-channels', advanceOn: 'manual' },
      // «إغلاق» (read-only) or «إلغاء» (Admin): both close without saving.
      { key: 'close', target: 'ntf-prefs-close', advanceOn: 'click' },
    ],
  },
  {
    id: 'notifications.types',
    ns: 'notifications',
    key: 'types',
    module: 'notifications',
    roles: ['role-admin'],
    minutes: 1,
    pages: [],
    articles: [],
    steps: [
      { key: 'open', route: '/notifications', target: 'ntf-settings', advanceOn: 'open', selector: '[data-tour="ntf-prefs-save"]' },
      { key: 'types', target: 'ntf-prefs-types', advanceOn: 'click' },
      { key: 'save', target: 'ntf-prefs-save', advanceOn: 'gone' },
      { key: 'result', target: 'ntf-channels', advanceOn: 'manual' },
    ],
  },
  {
    id: 'notifications.quiet',
    ns: 'notifications',
    key: 'quiet',
    module: 'notifications',
    roles: ['role-admin'],
    minutes: 1,
    pages: [],
    articles: [],
    steps: [
      { key: 'open', route: '/notifications', target: 'ntf-settings', advanceOn: 'open', selector: '[data-tour="ntf-prefs-save"]' },
      { key: 'quiet', target: 'ntf-prefs-quiet', advanceOn: 'click' },
      { key: 'save', target: 'ntf-prefs-save', advanceOn: 'gone' },
      { key: 'result', target: 'ntf-channels', advanceOn: 'manual' },
    ],
  },
]
