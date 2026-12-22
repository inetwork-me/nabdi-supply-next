/*
 * Compare tours (v1.2; map flow 8). Copy: messages/<loc>/compare.json › tours.<key>. Roles from the code:
 * actionSession('compare') → roles with the compare module (Admin, Purchasing).
 * Split award: first a partial offer (row ⋯ › «رسّي على هالعرض») orders only its products and keeps the RFQ open, then
 * «رسّي على الأفضل» orders what is left and closes the RFQ (lib/domain/compare.js awardPlan). The list row is the
 * request with the most offers (RFQ-1448-058 in the demo data: 3 full + 2 partial offers).
 */
export const COMPARE_TOURS = [
  {
    id: 'compare.award',
    ns: 'compare',
    key: 'award',
    module: 'compare',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 4,
    pages: ['/compare', '/compare/:id'],
    articles: ['art-008', 'art-009'],
    steps: [
      { key: 'open', route: '/compare', target: 'cmp-row', advanceOn: 'open', selector: '[data-tour="cmp-offers"]' },
      { key: 'offers', target: 'cmp-offers', advanceOn: 'manual' },
      { key: 'partial', target: 'cmp-partial', advanceOn: 'manual' },
      { key: 'partialMenu', target: '[data-tour="cmp-partial-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="cmp-award-partial"]' },
      { key: 'partialPick', target: 'cmp-award-partial', advanceOn: 'open', selector: '[data-tour="cmp-award-confirm"]' },
      { key: 'partialConfirm', target: 'cmp-award-confirm', advanceOn: 'gone' },
      { key: 'ordered', target: 'cmp-orders', advanceOn: 'manual' },
      { key: 'rest', target: 'cmp-award-best', advanceOn: 'open', selector: '[data-tour="cmp-award-confirm"]' },
      { key: 'confirm', target: 'cmp-award-confirm', advanceOn: 'gone' },
      { key: 'awarded', target: 'cmp-awarded', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: read a comparison before deciding: the assistant's pick, the offer cards (cheapest unit price in green,
    // tags), partial offers and the CSV export. Read only.
    id: 'compare.read',
    ns: 'compare',
    key: 'read',
    module: 'compare',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 2,
    pages: ['/compare/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/compare', target: 'cmp-row', advanceOn: 'open', selector: '[data-tour="cmp-offers"]' },
      { key: 'pick', target: 'cmp-pick', advanceOn: 'manual' },
      { key: 'offers', target: 'cmp-offers', advanceOn: 'manual' },
      { key: 'partial', target: 'cmp-partial', advanceOn: 'manual', optional: true },
      { key: 'export', target: 'cmp-export', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: award one full offer that isn't the assistant's pick (faster delivery, better terms…): its card's
    // «رسّي على هالعرض» → the award dialog → one purchase order, the RFQ closes.
    id: 'compare.awardOne',
    ns: 'compare',
    key: 'awardOne',
    module: 'compare',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 2,
    pages: ['/compare/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/compare', target: 'cmp-row', advanceOn: 'open', selector: '[data-tour="cmp-offers"]' },
      { key: 'offers', target: 'cmp-offers', advanceOn: 'manual' },
      { key: 'award', target: 'cmp-award-card', advanceOn: 'open', selector: '[data-tour="cmp-award-confirm"]' },
      { key: 'notify', target: 'cmp-award-notify', advanceOn: 'manual', optional: true },
      { key: 'confirm', target: 'cmp-award-confirm', advanceOn: 'gone' },
      { key: 'awarded', target: 'cmp-awarded', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: Awarded tab: savings, then an awarded request's result and its purchase order. Read only.
    id: 'compare.awarded',
    ns: 'compare',
    key: 'awarded',
    module: 'compare',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 1,
    pages: ['/compare/awarded'],
    articles: [],
    steps: [
      { key: 'tab', route: '/compare', target: 'cmp-tab-awarded', advanceOn: 'route', path: '/compare/awarded' },
      { key: 'saved', target: 'cmp-kpi-saved', advanceOn: 'manual' },
      { key: 'row', target: 'cmp-awarded-row', advanceOn: 'open', selector: '[data-tour="cmp-awarded"]' },
      { key: 'result', target: 'cmp-awarded', advanceOn: 'manual' },
      { key: 'po', target: 'cmp-open-po', advanceOn: 'manual' },
    ],
  },
]
