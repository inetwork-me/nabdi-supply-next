/*
 * Smart assistant tours (v1.2; map flows 4–5, and the "discount" side of flow 3). Copy: messages/<loc>/assistant.json
 * › tours.<key>. Roles from the code: actionSession('assistant') → Admin, Purchasing, Stock, Sales. Accepting a
 * "list on market" card publishes the listing at once (decision 33), it is not a draft.
 */
const ROLES = ['role-stock', 'role-purchasing', 'role-sales', 'role-admin']

// v1.5 shared targets. The Filter Bar's search field and a chip's remove button (the first visible bar is used);
const SEARCH = '[data-slot="filter-bar"] input'
const CHIP = '[data-slot="filter-bar"] [data-slot="filter-chip"] button'
/** A filter Select from lg up; below lg the mobile Filter Bar's Filters button (the Select is in its sheet). */
const filterSelect = (id) => `[data-tour="${id}"], [class~="lg:hidden"] > [data-slot="filter-bar"] button[aria-haspopup="dialog"]`
const card = (type) => `[data-tour="assist-card"][data-type="${type}"]`
const HISTORY = [
  { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
  { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
]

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
  {
    // v1.4. Accept a "reorder" card: it makes a draft quote request (RFQ) for the suggested quantity (source: assistant).
    id: 'assistant.reorder',
    ns: 'assistant',
    key: 'reorder',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-reorder', advanceOn: 'click' },
      { key: 'card', target: '[data-tour="assist-card"][data-type="reorder"]', advanceOn: 'manual' },
      { key: 'math', target: '[data-type="reorder"] [data-tour="assist-see-math"]', advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
      { key: 'accept', target: 'assist-math-accept', advanceOn: 'gone' },
      { key: 'history', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'result', route: '/assistant/history', target: 'assist-history-newest', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. Product analysis tab: how cover is worked out, the table, one product's math. Read-only.
    id: 'assistant.analysis',
    ns: 'assistant',
    key: 'analysis',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant/analysis'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-analysis', advanceOn: 'route', path: '/assistant/analysis' },
      { key: 'alert', route: '/assistant/analysis', target: 'assist-analysis-alert', advanceOn: 'manual' },
      { key: 'table', target: 'assist-analysis-table', advanceOn: 'manual' },
      { key: 'row', target: 'assist-analysis-row', advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. History tab: every decision on a recommendation, who made it and its effect; a row opens its math. Read-only.
    id: 'assistant.history',
    ns: 'assistant',
    key: 'history',
    module: 'assistant',
    roles: ROLES,
    minutes: 1,
    pages: ['/assistant/history'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'table', route: '/assistant/history', target: 'assist-history-table', advanceOn: 'manual' },
      { key: 'row', target: 'assist-history-newest', advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
    ],
  },
  // ─── v1.5 ───────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // Recommendations tab, read as a page: stats, type pills, one card, Show more, Refresh. Read-only.
    id: 'assistant.overview',
    ns: 'assistant',
    key: 'overview',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'stats', route: '/assistant', target: 'assist-stats', advanceOn: 'manual' },
      { key: 'types', target: 'assist-types', advanceOn: 'manual' },
      { key: 'card', target: 'assist-card', advanceOn: 'manual' },
      { key: 'more', target: 'assist-more', advanceOn: 'click', optional: true },
      { key: 'refresh', target: 'assist-refresh', advanceOn: 'click' },
    ],
  },
  {
    // Recommendations: the confidence filter (chip), remove it, search. Read-only.
    id: 'assistant.filter',
    ns: 'assistant',
    key: 'filter',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'confidence', route: '/assistant', target: filterSelect('assist-filter-confidence'), advanceOn: 'route', path: '/assistant?confidence=high' },
      { key: 'filtered', route: '/assistant?confidence=high', target: 'assist-card', advanceOn: 'manual' },
      { key: 'chip', target: CHIP, advanceOn: 'gone' },
      { key: 'search', target: SEARCH, advanceOn: 'input', match: '\\S{2,}' },
      { key: 'found', target: '[data-tour="assist-card"], [data-tour="assist-clear"]', advanceOn: 'manual' },
    ],
  },
  {
    // A "list on market" card › «عدّل»: change the quantity or price, then list. Publishes a listing.
    id: 'assistant.editList',
    ns: 'assistant',
    key: 'editList',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-list', advanceOn: 'click' },
      { key: 'edit', target: `${card('list')} [data-tour="assist-card-edit"]`, advanceOn: 'click' },
      { key: 'fields', target: 'assist-edit-fields', advanceOn: 'manual' },
      { key: 'submit', target: 'assist-edit-submit', advanceOn: 'gone' },
      ...HISTORY,
    ],
  },
  {
    // A "reorder" card › «عدّل»: change the quantity, then request quotes (a draft RFQ).
    id: 'assistant.editReorder',
    ns: 'assistant',
    key: 'editReorder',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-reorder', advanceOn: 'click' },
      { key: 'edit', target: `${card('reorder')} [data-tour="assist-card-edit"]`, advanceOn: 'click' },
      { key: 'fields', target: 'assist-edit-fields', advanceOn: 'manual' },
      { key: 'submit', target: 'assist-edit-submit', advanceOn: 'gone' },
      ...HISTORY,
    ],
  },
  {
    // A "drop price" card's own «طبّق الخصم» (no math sheet): the discount goes on the batch at once.
    id: 'assistant.applyDiscount',
    ns: 'assistant',
    key: 'applyDiscount',
    module: 'assistant',
    roles: ROLES,
    minutes: 1,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-near-expiry', advanceOn: 'click' },
      { key: 'card', target: card('drop-price'), advanceOn: 'manual' },
      // Another card of the same type can stay on screen: the step ends on the confirmation toast.
      { key: 'apply', target: `${card('drop-price')} [data-tour="assist-card-accept"]`, advanceOn: 'open', selector: '[data-sonner-toast]' },
      ...HISTORY,
    ],
  },
  {
    // A "sell first" card › math › «اعرضها أول»: list the older batch before the newer one.
    id: 'assistant.sellFirst',
    ns: 'assistant',
    key: 'sellFirst',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-near-expiry', advanceOn: 'click' },
      { key: 'card', target: card('sell-first'), advanceOn: 'manual' },
      { key: 'math', target: `${card('sell-first')} [data-tour="assist-see-math"]`, advanceOn: 'click' },
      { key: 'read', target: 'assist-math-body', advanceOn: 'manual' },
      { key: 'accept', target: 'assist-math-accept', advanceOn: 'gone' },
      ...HISTORY,
    ],
  },
  {
    // A "write off" card's «سجّل الإتلاف»: an expired batch leaves the stock (a stock write-off).
    id: 'assistant.writeOff',
    ns: 'assistant',
    key: 'writeOff',
    module: 'assistant',
    roles: ROLES,
    minutes: 1,
    pages: ['/assistant'],
    steps: [
      { key: 'type', route: '/assistant', target: 'assist-type-near-expiry', advanceOn: 'click' },
      { key: 'card', target: card('write-off'), advanceOn: 'manual' },
      // Another card of the same type can stay on screen: the step ends on the confirmation toast.
      { key: 'confirm', target: `${card('write-off')} [data-tour="assist-card-accept"]`, advanceOn: 'open', selector: '[data-sonner-toast]' },
      ...HISTORY,
    ],
  },
  {
    // «إعدادات المساعد»: the Settings page with the assistant's numbers (Settings is the Admin's module).
    id: 'assistant.settings',
    ns: 'assistant',
    key: 'settings',
    module: 'assistant',
    alsoModules: ['settings'],
    roles: ['role-admin'],
    minutes: 1,
    pages: ['/assistant', '/assistant/analysis', '/assistant/history'],
    steps: [
      { key: 'open', route: '/assistant', target: 'assist-settings', advanceOn: 'route', path: '/settings/assistant' },
      { key: 'page', route: '/settings/assistant', target: 'set-th-switches', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Product analysis: the status filter (chip), remove it, search. Read-only.
    id: 'assistant.analysisFilter',
    ns: 'assistant',
    key: 'analysisFilter',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant/analysis'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-analysis', advanceOn: 'route', path: '/assistant/analysis' },
      { key: 'status', route: '/assistant/analysis', target: filterSelect('assist-analysis-status'), advanceOn: 'route', path: '/assistant/analysis?status=short' },
      { key: 'filtered', route: '/assistant/analysis?status=short', target: 'assist-analysis-table', advanceOn: 'manual' },
      { key: 'chip', target: CHIP, advanceOn: 'gone' },
      { key: 'search', target: SEARCH, advanceOn: 'input', match: '\\S{2,}' },
      { key: 'found', target: 'assist-analysis-table', advanceOn: 'manual' },
    ],
  },
  {
    // Product analysis › row ⋯ «افتح المنتج»: the product's Stock page. Read-only.
    id: 'assistant.analysisProduct',
    ns: 'assistant',
    key: 'analysisProduct',
    module: 'assistant',
    alsoModules: ['stock'],
    roles: ROLES,
    minutes: 1,
    pages: ['/assistant/analysis'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-analysis', advanceOn: 'route', path: '/assistant/analysis' },
      // One step for ⋯ + item (a step change while the menu is open would close it).
      { key: 'menu', route: '/assistant/analysis', target: '[data-tour="assist-analysis-row"] [aria-haspopup]', advanceOn: 'open', selector: '[data-tour="stock-product-assistant"]' },
      { key: 'product', target: 'stock-product-assistant', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // History: the outcome and period filters, remove the outcome chip. Read-only.
    id: 'assistant.historyFilter',
    ns: 'assistant',
    key: 'historyFilter',
    module: 'assistant',
    roles: ROLES,
    minutes: 2,
    pages: ['/assistant/history'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'outcome', route: '/assistant/history', target: filterSelect('assist-history-outcome'), advanceOn: 'route', path: '/assistant/history?outcome=dismissed' },
      { key: 'period', route: '/assistant/history?outcome=dismissed', target: filterSelect('assist-history-period'), advanceOn: 'route', path: '/assistant/history?outcome=dismissed&period=90d' },
      { key: 'table', target: 'assist-history-table', advanceOn: 'manual' },
      { key: 'chip', target: CHIP, advanceOn: 'gone' },
    ],
  },
  {
    // History › a reorder decision's ⋯ «افتح طلب التسعير»: the quote request it made. Read-only.
    id: 'assistant.historyRfq',
    ns: 'assistant',
    key: 'historyRfq',
    module: 'assistant',
    alsoModules: ['rfq'],
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 1,
    pages: ['/assistant/history'],
    steps: [
      { key: 'tab', route: '/assistant', target: 'assist-tab-history', advanceOn: 'route', path: '/assistant/history' },
      { key: 'menu', route: '/assistant/history', target: '[data-tour="assist-history-rfq"] [aria-haspopup]', advanceOn: 'open', selector: '[data-tour="rfq-detail-status"]' },
      { key: 'rfq', target: 'rfq-detail-status', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
]
