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
]
