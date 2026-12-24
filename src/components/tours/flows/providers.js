/*
 * Providers tours (v1.2; map flow 22, split in two tours). Copy: messages/<loc>/providers.json › tours.<key>.
 * Roles from the code: actionSession('providers') → roles with the providers module (Admin, Purchasing, Sales,
 * Accountant). Rating needs a delivered, unrated PO on the supplier's dealings history (PO-1448-116 Al Waha /
 * PO-1448-118 Gulf in the demo data). The list order differs by language (Gulf first in Arabic, its unrated PO on
 * page 2 of the history), so the tour opens Al Waha's page, where PO-1448-116 is on the first page.
 * v1.4 adds: add to preferred, find a provider in Nabdi directory, a buyer's orders and payments.
 */
const ROLES = ['role-purchasing', 'role-sales', 'role-accountant', 'role-admin']
// v1.5 targets. The list table (the visible one of desktop / mobile), the search field of the visible Filter Bar.
const LIST_TABLE = '#main [data-slot="card"] [data-slot="data-table"]'
const SEARCH = '[data-slot=filter-bar] input[type=search]'
const SUPPLIER_ROW = '[data-tour="prov-row-regular"], [data-tour="prov-row-preferred"]'
const HISTORY_TABLE = '[data-tour="prov-history"] [data-slot="data-table"]'
const HISTORY_MENU = '[data-tour="prov-history"] [aria-haspopup]'
// A filter Select from lg up; below lg the Filter Bar's Filters button (the Select is in its sheet), as in stock.movements.
const filterOr = (id) => `[data-tour="${id}"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]`

export const PROVIDERS_TOURS = [
  {
    id: 'providers.invite',
    ns: 'providers',
    key: 'invite',
    module: 'providers',
    roles: ['role-purchasing', 'role-sales', 'role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/providers', '/providers/buyers', '/providers/directory'],
    steps: [
      { key: 'open', route: '/providers', target: 'prov-invite', advanceOn: 'open', selector: '[data-tour="prov-invite-send"]' },
      { key: 'name', target: 'prov-invite-name', advanceOn: 'input' },
      { key: 'mobile', target: 'prov-invite-mobile', advanceOn: 'input', match: '^\\+?[\\d ]{9,}$' },
      { key: 'email', target: 'prov-invite-email', advanceOn: 'input', match: '^\\S+@\\S+\\.\\S+$' },
      { key: 'channels', target: 'prov-invite-channels', advanceOn: 'manual' },
      { key: 'send', target: 'prov-invite-send', advanceOn: 'gone' },
      { key: 'sent', target: 'prov-tab-directory', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.rate',
    ns: 'providers',
    key: 'rate',
    module: 'providers',
    roles: ['role-purchasing', 'role-sales', 'role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/providers/:id'],
    articles: ['art-015'],
    steps: [
      { key: 'history', route: '/providers/prv-al-waha', target: 'prov-history', advanceOn: 'manual' },
      { key: 'rateNow', target: 'prov-rate-now', advanceOn: 'open', selector: '[data-tour="prov-rate-send"]' },
      { key: 'stars', target: 'prov-rate-stars', advanceOn: 'manual' },
      { key: 'note', target: 'prov-rate-note', advanceOn: 'manual' },
      { key: 'send', target: 'prov-rate-send', advanceOn: 'gone' },
      { key: 'rated', target: 'prov-history', advanceOn: 'manual' },
    ],
  },
  // v1.4: one tour per flow (account menu «جولة سريعة»).
  {
    id: 'providers.preferred',
    ns: 'providers',
    key: 'preferred',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers'],
    steps: [
      { key: 'kpi', route: '/providers', target: 'prov-kpi-suppliers', advanceOn: 'manual' },
      // One step for ⋯ + item (a step change while the menu is open would close it); done once the success toast shows.
      { key: 'menu', target: '[data-tour="prov-row-regular"] [aria-haspopup]', advanceOn: 'open', selector: '[data-slot=toast][data-tone=success]' },
      { key: 'result', target: 'prov-kpi-suppliers', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.directory',
    ns: 'providers',
    key: 'directory',
    module: 'providers',
    roles: ROLES,
    minutes: 2,
    pages: ['/providers/directory'],
    steps: [
      { key: 'tab', route: '/providers', target: 'prov-tab-directory', advanceOn: 'route', path: '/providers/directory' },
      { key: 'cover', target: 'prov-kpi-cover', advanceOn: 'manual' },
      { key: 'open', target: 'prov-row-directory', advanceOn: 'click' },
      { key: 'stats', target: 'prov-stats', advanceOn: 'manual' },
      // «اطلب أسعار منهم» opens a new RFQ: only for roles with the RFQ module.
      { key: 'request', target: 'prov-request-prices', advanceOn: 'manual', needs: 'rfq' },
    ],
  },
  {
    id: 'providers.buyers',
    ns: 'providers',
    key: 'buyers',
    module: 'providers',
    roles: ROLES,
    minutes: 2,
    pages: ['/providers/buyers'],
    steps: [
      { key: 'tab', route: '/providers', target: 'prov-tab-buyers', advanceOn: 'route', path: '/providers/buyers' },
      { key: 'open', target: 'prov-row-buyer', advanceOn: 'click' },
      { key: 'stats', target: 'prov-stats', advanceOn: 'manual' },
      { key: 'orders', target: 'prov-history', advanceOn: 'manual' },
      { key: 'payment', target: 'prov-payment', advanceOn: 'manual' },
    ],
  },
  // v1.5: every other Providers flow gets its own tour (docs/tours-inventory/providers.md).
  {
    id: 'providers.suppliers',
    ns: 'providers',
    key: 'suppliers',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers'],
    steps: [
      { key: 'kpis', route: '/providers', target: 'prov-kpis', advanceOn: 'manual' },
      { key: 'table', target: LIST_TABLE, advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.search',
    ns: 'providers',
    key: 'search',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers', '/providers/buyers', '/providers/directory'],
    steps: [
      { key: 'search', route: '/providers', target: SEARCH, advanceOn: 'input', match: '\\S' },
      { key: 'results', target: LIST_TABLE, advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.clearFilters',
    ns: 'providers',
    key: 'clearFilters',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers', '/providers/buyers', '/providers/directory'],
    steps: [
      { key: 'search', route: '/providers', target: SEARCH, advanceOn: 'open', selector: '[data-tour="prov-clear-filters"]' },
      { key: 'clear', target: 'prov-clear-filters', advanceOn: 'click' },
      { key: 'result', target: LIST_TABLE, advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.filter',
    ns: 'providers',
    key: 'filter',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers'],
    steps: [
      { key: 'status', route: '/providers', target: filterOr('prov-filter-status'), advanceOn: 'route', path: '/providers?status=preferred' },
      { key: 'period', target: filterOr('prov-filter-period'), advanceOn: 'route', path: '/providers?status=preferred&period=all' },
      { key: 'result', target: LIST_TABLE, advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.buyersFilter',
    ns: 'providers',
    key: 'buyersFilter',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers/buyers'],
    steps: [
      { key: 'tab', route: '/providers', target: 'prov-tab-buyers', advanceOn: 'route', path: '/providers/buyers' },
      { key: 'status', route: '/providers/buyers', target: filterOr('prov-filter-status'), advanceOn: 'route', path: '/providers/buyers?status=late' },
      { key: 'result', target: LIST_TABLE, advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.directoryFilter',
    ns: 'providers',
    key: 'directoryFilter',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers/directory'],
    steps: [
      { key: 'tab', route: '/providers', target: 'prov-tab-directory', advanceOn: 'route', path: '/providers/directory' },
      { key: 'covers', route: '/providers/directory', target: filterOr('prov-filter-covers'), advanceOn: 'route', path: '/providers/directory?covers=0' },
      { key: 'result', target: LIST_TABLE, advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.export',
    ns: 'providers',
    key: 'export',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers', '/providers/buyers', '/providers/directory'],
    steps: [
      // «صدّر القائمة» is in the page top from lg up; below lg the step is explained.
      { key: 'export', route: '/providers', target: 'prov-export', advanceOn: 'click' },
      { key: 'result', target: LIST_TABLE, advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.detail',
    ns: 'providers',
    key: 'detail',
    module: 'providers',
    roles: ROLES,
    minutes: 2,
    pages: ['/providers/:id', '/providers'],
    steps: [
      { key: 'open', route: '/providers', target: SUPPLIER_ROW, advanceOn: 'click' },
      { key: 'stats', target: 'prov-stats', advanceOn: 'manual', waitFor: 10000 },
      { key: 'history', target: 'prov-history', advanceOn: 'manual' },
      { key: 'rating', target: 'prov-rating', advanceOn: 'manual' },
      { key: 'about', target: 'prov-about', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.contact',
    ns: 'providers',
    key: 'contact',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers/:id'],
    steps: [
      { key: 'about', route: '/providers/prv-al-waha', target: 'prov-about', advanceOn: 'manual' },
      // The menu's items open WhatsApp, the mail app or a call outside Nabdi Supply: the step explains them.
      { key: 'message', target: 'prov-message', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.requestPrices',
    ns: 'providers',
    key: 'requestPrices',
    module: 'providers',
    alsoModules: ['rfq'],
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 1,
    pages: ['/providers/:id', '/providers/directory'],
    steps: [
      { key: 'open', route: '/providers/prv-al-waha', target: 'prov-request-prices', advanceOn: 'route', path: '/rfq/new' },
      { key: 'form', target: '#main', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'providers.removePreferred',
    ns: 'providers',
    key: 'removePreferred',
    module: 'providers',
    roles: ROLES,
    minutes: 1,
    pages: ['/providers'],
    steps: [
      { key: 'kpi', route: '/providers', target: 'prov-kpi-suppliers', advanceOn: 'manual' },
      // One step for ⋯ + item, as in «preferred»; done once the success toast shows.
      { key: 'menu', target: '[data-tour="prov-row-preferred"] [aria-haspopup]', advanceOn: 'open', selector: '[data-slot=toast][data-tone=success]' },
      { key: 'result', target: 'prov-kpi-suppliers', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.history',
    ns: 'providers',
    key: 'history',
    module: 'providers',
    alsoModules: ['purchase-orders'],
    roles: ['role-purchasing', 'role-accountant', 'role-admin'],
    minutes: 1,
    pages: ['/providers/:id'],
    steps: [
      { key: 'history', route: '/providers/prv-al-waha', target: 'prov-history', advanceOn: 'manual' },
      { key: 'row', target: HISTORY_TABLE, advanceOn: 'open', selector: '[data-tour="po-status"]' },
      { key: 'po', target: 'po-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.invoice',
    ns: 'providers',
    key: 'invoice',
    module: 'providers',
    alsoModules: ['invoices'],
    roles: ['role-accountant', 'role-admin'],
    minutes: 1,
    pages: ['/providers/:id'],
    steps: [
      { key: 'history', route: '/providers/prv-al-waha', target: 'prov-history', advanceOn: 'manual' },
      // One step for ⋯ + «فاتورة …» (a step change while the menu is open would close it).
      { key: 'menu', target: HISTORY_MENU, advanceOn: 'open', selector: '[data-tour="inv-payment"]' },
      { key: 'invoice', target: 'inv-payment', advanceOn: 'manual' },
    ],
  },
  {
    id: 'providers.buyerOrder',
    ns: 'providers',
    key: 'buyerOrder',
    module: 'providers',
    alsoModules: ['sales-orders'],
    roles: ['role-sales', 'role-accountant', 'role-admin'],
    minutes: 1,
    pages: ['/providers/buyers', '/providers/:id'],
    steps: [
      { key: 'open', route: '/providers/buyers', target: 'prov-row-buyer', advanceOn: 'click' },
      { key: 'row', target: HISTORY_TABLE, advanceOn: 'open', selector: '[data-tour="so-status"]', waitFor: 10000 },
      { key: 'so', target: 'so-status', advanceOn: 'manual' },
    ],
  },
]
