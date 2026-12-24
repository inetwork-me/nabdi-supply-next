/*
 * My listings tours (v1.2; map flows 14–15, and the "list on market" side of flow 3). Copy: messages/<loc>/listings.json
 * › tours.<key>. Roles from the code: actionSession('listings') → Admin, Sales (the Stock role has no listings).
 * v1.4 adds one tour per remaining flow: list a draft, remove a listing, list an ended product again.
 */
const ROLES = ['role-sales', 'role-admin']
const EXPIRY_ROW_MENU = '[data-tour="stock-expiry-row"] [aria-haspopup]'
const END_TRIGGER = '[data-tour="lst-more"], [data-tour="lst-end"]'
// Filters: the Select from lg up; below lg the Mobile Filter Bar's Filters button (the Select is in its sheet).
const filterOr = (id) => `[data-tour="${id}"], [data-slot="filter-bar"][class~="lg:hidden"] button[aria-haspopup="dialog"]`
const SEARCH = '[data-slot="filter-bar"] input[type="search"]'
const FILTER_BAR = '[data-slot="filter-bar"]'
const menuOf = (row) => `[data-tour="${row}"] [aria-haspopup]`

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
  // v1.4: one tour per flow (account menu «جولة سريعة»).
  {
    id: 'listings.draft',
    ns: 'listings',
    key: 'draft',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/listings/paused'],
    steps: [
      { key: 'open', route: '/listings/paused', target: 'lst-row-draft', advanceOn: 'click' },
      { key: 'check', target: 'lst-detail-kpis', advanceOn: 'manual' },
      { key: 'edit', target: 'lst-edit-draft', advanceOn: 'manual', optional: true },
      { key: 'publish', target: 'lst-publish-draft', advanceOn: 'gone' },
      { key: 'result', target: 'lst-detail-kpis', advanceOn: 'manual' },
    ],
  },
  {
    id: 'listings.end',
    ns: 'listings',
    key: 'end',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/listings'],
    steps: [
      { key: 'open', route: '/listings', target: 'lst-row-first', advanceOn: 'click' },
      // 1024+: «شيل العرض» sits in the header ⋯ menu; below: in the action row at the end of the page.
      { key: 'end', target: END_TRIGGER, advanceOn: 'open', selector: '[data-tour="lst-end-confirm"]' },
      { key: 'confirm', target: 'lst-end-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/listings/ended', target: 'lst-tab-ended', advanceOn: 'manual' },
    ],
  },
  {
    id: 'listings.relist',
    ns: 'listings',
    key: 'relist',
    module: 'listings',
    roles: ROLES,
    minutes: 3,
    pages: ['/listings/ended'],
    steps: [
      // Only ended listings whose product still has a free, listable batch in the branch can be listed again.
      { key: 'open', route: '/listings/ended', target: 'lst-row-relist', advanceOn: 'click' },
      { key: 'relist', target: 'lst-relist', advanceOn: 'click' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'publish', target: 'lst-sheet-submit', advanceOn: 'gone' },
      { key: 'result', route: '/listings', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  // v1.5: a tour for every other flow in the module (docs/tours-inventory/listings.md).
  {
    // Read the Active tab: the stats and a listing row (sold of listed, views, status, price). Read only.
    id: 'listings.active',
    ns: 'listings',
    key: 'active',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings'],
    steps: [
      { key: 'stats', route: '/listings', target: 'lst-stats', advanceOn: 'manual' },
      { key: 'row', target: 'lst-row-first', advanceOn: 'manual' },
      { key: 'tabs', target: 'lst-tab-paused', advanceOn: 'manual' },
    ],
  },
  {
    // Read Paused & drafts: drafts (yours or the assistant's) and paused listings (by you or below safety stock).
    id: 'listings.pausedDrafts',
    ns: 'listings',
    key: 'pausedDrafts',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings/paused'],
    steps: [
      { key: 'tab', route: '/listings', target: 'lst-tab-paused', advanceOn: 'route', path: '/listings/paused' },
      { key: 'draft', target: 'lst-row-draft', advanceOn: 'manual' },
      { key: 'paused', target: 'lst-row-paused', advanceOn: 'manual' },
    ],
  },
  {
    // Read Ended: sold out, expired, removed; some can be listed again. Read only.
    id: 'listings.ended',
    ns: 'listings',
    key: 'ended',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings/ended'],
    steps: [
      { key: 'tab', route: '/listings', target: 'lst-tab-ended', advanceOn: 'route', path: '/listings/ended' },
      { key: 'row', target: '[data-tour="lst-row-first"], [data-tour="lst-row-relist"]', advanceOn: 'manual' },
      { key: 'relist', target: 'lst-row-relist', advanceOn: 'manual' },
    ],
  },
  {
    // Filters on Active: Status (?status=active), search, «مسح الفلاتر». Same bar on every tab. Read only.
    id: 'listings.filter',
    ns: 'listings',
    key: 'filter',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings', '/listings/paused', '/listings/ended'],
    steps: [
      { key: 'status', route: '/listings', target: filterOr('lst-filter-status'), advanceOn: 'route', path: '/listings?status=active' },
      { key: 'rows', target: 'lst-row-first', advanceOn: 'manual' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'clear', target: FILTER_BAR, advanceOn: 'manual' },
    ],
  },
  {
    // Read a listing: KPIs, batches (sells-first order), profit and loss, price vs the market, latest sales.
    id: 'listings.detail',
    ns: 'listings',
    key: 'detail',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/listings/:id'],
    steps: [
      { key: 'row', route: '/listings', target: 'lst-row-first', advanceOn: 'click' },
      { key: 'kpis', target: 'lst-detail-kpis', advanceOn: 'manual' },
      { key: 'batches', target: 'lst-batches', advanceOn: 'manual' },
      { key: 'result', target: 'lst-result', advanceOn: 'manual' },
      { key: 'market', target: 'lst-market', advanceOn: 'manual' },
      { key: 'sales', target: 'lst-sales', advanceOn: 'manual' },
    ],
  },
  {
    // New listing saved as a draft («احفظ مسودة»): not on the market yet; it waits in Paused & drafts.
    id: 'listings.saveDraft',
    ns: 'listings',
    key: 'saveDraft',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/listings'],
    steps: [
      { key: 'open', route: '/listings', target: 'lst-new', advanceOn: 'click' },
      { key: 'product', target: 'lst-sheet-product', advanceOn: 'input' },
      { key: 'qty', target: 'lst-sheet-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'price', target: 'lst-sheet-price', advanceOn: 'input', match: '[1-9]' },
      { key: 'draft', target: 'lst-sheet-draft', advanceOn: 'gone' },
      { key: 'result', route: '/listings/paused', target: 'lst-row-draft', advanceOn: 'manual' },
    ],
  },
  {
    // Pause from the list: row ⋯ › «أوقف العرض» → confirm; the listing moves to Paused & drafts.
    id: 'listings.pauseFromList',
    ns: 'listings',
    key: 'pauseFromList',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings'],
    steps: [
      // One step for ⋯ + item: a step change while the menu is open would move focus to the card and close it.
      { key: 'menu', route: '/listings', target: menuOf('lst-row-first'), advanceOn: 'open', selector: '[data-tour="lst-pause-confirm"]' },
      { key: 'confirm', target: 'lst-pause-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/listings/paused', target: 'lst-row-paused', advanceOn: 'manual' },
    ],
  },
  {
    // Resume from the list: Paused & drafts row ⋯ › «رجّع العرض». The seeded paused listings can't come back as they
    // are (lst-009 is below safety stock, lst-008's price is now under the floor: 409), so the tour pauses one first.
    // The ⋯ of a listing paused by the user (lst-resume-menu).
    id: 'listings.resume',
    ns: 'listings',
    key: 'resume',
    module: 'listings',
    roles: ROLES,
    minutes: 2,
    pages: ['/listings/paused'],
    steps: [
      { key: 'pause', route: '/listings', target: menuOf('lst-row-first'), advanceOn: 'open', selector: '[data-tour="lst-pause-confirm"]' },
      { key: 'confirm', target: 'lst-pause-confirm', advanceOn: 'gone' },
      // ⋯ then «رجّع العرض» as two steps (as receiving.cancelReturn): a menu trigger never counts as pressed for `gone`.
      { key: 'menu', route: '/listings/paused', target: 'lst-resume-menu', advanceOn: 'open', selector: '[data-tour="lst-resume-item"]' },
      { key: 'pick', target: 'lst-resume-item', advanceOn: 'click' },
      { key: 'tab', target: 'lst-tab-active', advanceOn: 'route', path: '/listings' },
      { key: 'result', target: 'lst-row-first', advanceOn: 'manual' },
    ],
  },
  {
    // Delete a draft: Paused & drafts row ⋯ › «احذف المسودة» → confirm. Nothing was on the market.
    id: 'listings.deleteDraft',
    ns: 'listings',
    key: 'deleteDraft',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings/paused'],
    steps: [
      { key: 'menu', route: '/listings/paused', target: menuOf('lst-row-draft'), advanceOn: 'open', selector: '[data-tour="lst-del-confirm"]' },
      { key: 'confirm', target: 'lst-del-confirm', advanceOn: 'gone' },
      { key: 'result', route: '/listings/paused', target: 'lst-stats', advanceOn: 'manual' },
    ],
  },
  {
    // Row ⋯ › «شوف التشغيلة»: Stock › Batches searched by the listing's first batch. Read only.
    id: 'listings.viewBatch',
    ns: 'listings',
    key: 'viewBatch',
    module: 'listings',
    roles: ROLES,
    minutes: 1,
    pages: ['/listings'],
    alsoModules: ['stock'],
    steps: [
      { key: 'menu', route: '/listings', target: menuOf('lst-row-first'), advanceOn: 'route', path: '/stock/batches' },
      { key: 'batches', target: SEARCH, advanceOn: 'manual' },
    ],
  },
]
