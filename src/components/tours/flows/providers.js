/*
 * Providers tours (v1.2; map flow 22, split in two tours). Copy: messages/<loc>/providers.json › tours.<key>.
 * Roles from the code: actionSession('providers') → roles with the providers module (Admin, Purchasing, Sales,
 * Accountant). Rating needs a delivered, unrated PO on the supplier's dealings history (PO-1448-116 Al Waha /
 * PO-1448-118 Gulf in the demo data). The list order differs by language (Gulf first in Arabic, its unrated PO on
 * page 2 of the history), so the tour opens Al Waha's page, where PO-1448-116 is on the first page.
 */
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
]
