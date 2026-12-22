/*
 * RFQ tours (v1.2; map flows 6–7). Copy: messages/<loc>/rfq.json › tours.<key>. Roles from the code: actionSession('rfq')
 * → roles with the rfq module (Admin, Purchasing, Sales: user decision 2026-12-15).
 */
export const RFQ_TOURS = [
  {
    id: 'rfq.send',
    ns: 'rfq',
    key: 'send',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 3,
    pages: ['/rfq', '/rfq/new'],
    articles: ['art-007'],
    steps: [
      { key: 'open', route: '/rfq', target: 'rfq-new-button', advanceOn: 'route', path: '/rfq/new' },
      { key: 'product', route: '/rfq/new', target: 'rfq-line-product', advanceOn: 'input' },
      { key: 'qty', target: 'rfq-line-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'target', target: 'rfq-line-target', advanceOn: 'manual', optional: true },
      { key: 'recipients', target: 'rfq-recipients', advanceOn: 'manual' },
      { key: 'delivery', target: 'rfq-delivery', advanceOn: 'manual' },
      { key: 'send', target: 'rfq-send', advanceOn: 'open', selector: '[data-tour="rfq-send-confirm"]' },
      { key: 'confirm', target: 'rfq-send-confirm', advanceOn: 'route', path: '/rfq' },
      { key: 'sent', route: '/rfq', target: 'rfq-list-newest', advanceOn: 'manual' },
    ],
  },
  {
    // Flow 7: answer an incoming request with an offer. The sheet comes prefilled from the batches (FEFO), so the
    // line and terms steps are read-and-check; the user sends it.
    id: 'rfq.offer',
    ns: 'rfq',
    key: 'offer',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 2,
    pages: ['/rfq/incoming'],
    articles: ['art-030'],
    steps: [
      { key: 'tab', route: '/rfq', target: 'rfq-tab-incoming', advanceOn: 'route', path: '/rfq/incoming' },
      { key: 'row', target: 'rfq-incoming-row', advanceOn: 'open', selector: '[data-tour="rfq-offer-send"]' },
      { key: 'line', target: 'rfq-offer-line', advanceOn: 'manual' },
      { key: 'terms', target: 'rfq-offer-terms', advanceOn: 'manual' },
      { key: 'send', target: 'rfq-offer-send', advanceOn: 'gone' },
      { key: 'sent', target: 'rfq-kpi-offers-sent', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: save a request as a draft (rfq/save-draft keeps only the filled lines) and open it again from My RFQs
    // (a draft row opens /rfq/new?draft=<id>). Drafts sort after open requests, so the row step filters My RFQs to
    // drafts (?status=draft); the row hook is the newest draft.
    id: 'rfq.draft',
    ns: 'rfq',
    key: 'draft',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 2,
    pages: ['/rfq/new'],
    articles: [],
    steps: [
      { key: 'open', route: '/rfq', target: 'rfq-new-button', advanceOn: 'route', path: '/rfq/new' },
      { key: 'product', route: '/rfq/new', target: 'rfq-line-product', advanceOn: 'input' },
      { key: 'qty', target: 'rfq-line-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'save', target: 'rfq-save-draft', advanceOn: 'route', path: '/rfq' },
      { key: 'row', route: '/rfq?status=draft', target: 'rfq-row-draft', advanceOn: 'route', path: '/rfq/new' },
      { key: 'back', target: 'rfq-line-product', advanceOn: 'manual' },
      { key: 'finish', target: 'rfq-send', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: follow a request: status stepper, requested products, offers in, then Compare. The row hook is the first
    // request with offers (else the first sent one). Read only.
    id: 'rfq.track',
    ns: 'rfq',
    key: 'track',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 2,
    pages: ['/rfq/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/rfq', target: 'rfq-row-open', advanceOn: 'open', selector: '[data-tour="rfq-detail-status"]' },
      { key: 'status', target: 'rfq-detail-status', advanceOn: 'manual' },
      { key: 'items', target: 'rfq-detail-items', advanceOn: 'manual' },
      { key: 'offers', target: 'rfq-detail-offers', advanceOn: 'manual' },
      { key: 'compare', target: 'rfq-compare', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: close an open request (rfq/close): providers can't send offers after it; offers received are kept.
    id: 'rfq.close',
    ns: 'rfq',
    key: 'close',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 1,
    pages: ['/rfq/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/rfq', target: 'rfq-row-open', advanceOn: 'open', selector: '[data-tour="rfq-close"]' },
      { key: 'close', target: 'rfq-close', advanceOn: 'open', selector: '[data-tour="rfq-close-confirm"]' },
      { key: 'confirm', target: 'rfq-close-confirm', advanceOn: 'route', path: '/rfq' },
      { key: 'closed', target: 'rfq-kpi-open', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: Incoming RFQs: what matches you, and the offer you already sent (the same sheet, read-only).
    id: 'rfq.incoming',
    ns: 'rfq',
    key: 'incoming',
    module: 'rfq',
    roles: ['role-purchasing', 'role-sales', 'role-admin'],
    minutes: 1,
    pages: ['/rfq/incoming'],
    articles: [],
    steps: [
      { key: 'tab', route: '/rfq', target: 'rfq-tab-incoming', advanceOn: 'route', path: '/rfq/incoming' },
      { key: 'kpis', target: 'rfq-kpi-matching', advanceOn: 'manual' },
      { key: 'row', target: 'rfq-incoming-sent', advanceOn: 'open', selector: '[data-tour="rfq-offer-terms"]' },
      { key: 'line', target: 'rfq-offer-line', advanceOn: 'manual' },
      { key: 'terms', target: 'rfq-offer-terms', advanceOn: 'manual' },
    ],
  },
]
