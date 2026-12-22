/*
 * Providers tours (v1.2; map flow 22, split in two tours). Copy: messages/<loc>/providers.json › tours.<key>.
 * Roles from the code: actionSession('providers') → roles with the providers module (Admin, Purchasing, Sales,
 * Accountant). Rating needs a delivered, unrated PO on the supplier's dealings history (PO-1448-116 Al Waha /
 * PO-1448-118 Gulf in the demo data). The list order differs by language (Gulf first in Arabic, its unrated PO on
 * page 2 of the history), so the tour opens Al Waha's page, where PO-1448-116 is on the first page.
 * v1.4 adds: add to preferred, find a provider in Nabdi directory, a buyer's orders and payments.
 */
const ROLES = ['role-purchasing', 'role-sales', 'role-accountant', 'role-admin']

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
]
