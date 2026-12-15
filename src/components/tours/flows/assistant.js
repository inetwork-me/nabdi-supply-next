/*
 * Smart assistant tours (v1.2; map flows 4–5, and the "discount" side of flow 3). Copy: messages/<loc>/assistant.json
 * › tours.<key>. Roles from the code: actionSession('assistant') → Admin, Purchasing, Stock, Sales. Accepting a
 * "list on market" card publishes the listing at once (decision 33), it is not a draft.
 */
const ROLES = ['role-stock', 'role-purchasing', 'role-sales', 'role-admin']

export const ASSISTANT_TOURS = [
  {
    id: 'assistant.listOnMarket',
    ns: 'assistant',
    key: 'listOnMarket',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    articles: ['art-033'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-list', advanceOn: 'click' },
      { key: 'card', target: 'assist-card', advanceOn: 'manual' },
      { key: 'math', target: 'assist-see-math', advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
      { key: 'accept', target: 'assist-math-accept', advanceOn: 'gone' },
      { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
    ],
  },
  {
    id: 'assistant.nearExpiry',
    ns: 'assistant',
    key: 'nearExpiry',
    module: 'assistant',
    roles: ROLES,
    minutes: 3,
    pages: ['/assistant'],
    articles: ['art-034', 'art-041'],
    alsoModules: ['stock'],
    steps: [
      { key: 'discounts', route: '/stock/near-expiry', target: 'stock-apply-discounts', advanceOn: 'route', path: '/assistant?type=near-expiry' },
      // The discount card, not just the first one: the queue may lead with a sell-first or write-off card.
      { key: 'card', target: '[data-tour="assist-card"][data-type="drop-price"]', advanceOn: 'manual' },
      { key: 'math', target: '[data-type="drop-price"] [data-tour="assist-see-math"]', advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
      { key: 'edit', target: 'assist-math-edit', advanceOn: 'click' },
      { key: 'fields', target: 'assist-edit-fields', advanceOn: 'manual' },
      { key: 'submit', target: 'assist-edit-submit', advanceOn: 'gone' },
      { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
    ],
  },
  {
    id: 'assistant.dismiss',
    ns: 'assistant',
    key: 'dismiss',
    module: 'assistant',
    roles: ROLES,
    minutes: 1,
    pages: ['/assistant', '/assistant/history'],
    steps: [
      { key: 'card', route: '/assistant', target: 'assist-card', advanceOn: 'manual' },
      { key: 'dismiss', target: 'assist-card-dismiss', advanceOn: 'click' },
      { key: 'reason', target: 'assist-dismiss-reason', advanceOn: 'manual' },
      { key: 'submit', target: 'assist-dismiss-submit', advanceOn: 'gone' },
      { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
    ],
  },
]
