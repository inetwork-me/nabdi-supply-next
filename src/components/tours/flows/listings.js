/*
 * My listings tours (v1.2; map flows 14–15, and the "list on market" side of flow 3). Copy: messages/<loc>/listings.json
 * › tours.<key>. Roles from the code: actionSession('listings') → Admin, Sales (the Stock role has no listings).
 */
const ROLES = ['role-sales', 'role-admin']
const EXPIRY_ROW_MENU = '[data-tour="stock-expiry-row"] [aria-haspopup]'

export const LISTINGS_TOURS = [
  {
    id: 'listings.publish',
    ns: 'listings',
    key: 'publish',
    module: 'listings',
    roles: ROLES,
    minutes: 3,
    pages: ['/listings'],
    articles: ['art-023', 'art-024'],
    steps: [
      { key: 'open', route: '/listings', target: 'lst-new', advanceOn: 'click' },
      { key: 'product', target: 'lst-sheet-product', advanceOn: 'input' },
      { key: 'batch', target: 'lst-sheet-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'terms', target: 'lst-sheet-terms', advanceOn: 'manual' },
      { key: 'publish', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'result', route: '/listings', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  {
    id: 'listings.nearExpiryDeal',
    ns: 'listings',
    key: 'nearExpiryDeal',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/stock/near-expiry'],
    articles: ['art-013', 'art-029'],
    alsoModules: ['stock'],
    steps: [
      { key: 'pill', route: '/stock/near-expiry', target: 'stock-expiry-pill-near', advanceOn: 'click' },
      // One step for ⋯ + item: a step change while the menu is open would move focus to the card and close the menu.
      { key: 'menu', target: EXPIRY_ROW_MENU, advanceOn: 'open', selector: '[data-tour="lst-sheet-batch"]' },
      { key: 'batch', target: 'lst-sheet-batch', advanceOn: 'manual' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'publish', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'result', route: '/listings', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  {
    id: 'listings.manage',
    ns: 'listings',
    key: 'manage',
    module: 'listings',
    roles: ROLES,
    minutes: 3,
    pages: ['/listings/:id'],
    articles: ['art-025'],
    steps: [
      { key: 'row', route: '/listings', target: 'lst-row-first', advanceOn: 'click' },
      { key: 'edit', target: 'lst-edit', advanceOn: 'click' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'save', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'pause', target: 'lst-pause', advanceOn: 'click' },
      { key: 'confirm', target: 'lst-pause-confirm', advanceOn: 'gone' },
      { key: 'paused', route: '/listings/paused', target: 'lst-row-paused', advanceOn: 'click' },
      { key: 'resume', target: 'lst-resume', advanceOn: 'click' },
      { key: 'result', target: 'lst-detail-kpis', advanceOn: 'manual' },
    ],
  },
]
