/*
 * Invoices tours (v1.2; map flows 18–19; flow 20 «issue a credit» dropped: no credit-note feature). Copy:
 * messages/<loc>/invoices.json › tours.<key>. Roles from the code: actionSession('invoices') → Admin, Accountant.
 * Rows: `inv-row-open` marks every unpaid invoice on the list (sales: balance left; purchases: balance left and no
 * transfer pending); the first one is highlighted, any of them works. v1.4 adds a payment reminder and recording a
 * payment from the page top (then Payments). The dev-only «confirm transfer» isn't a user flow: no tour.
 */
const ROLES = ['role-accountant', 'role-admin']

export const INVOICES_TOURS = [
  {
    id: 'invoices.record',
    ns: 'invoices',
    key: 'record',
    module: 'invoices',
    roles: ROLES,
    minutes: 2,
    pages: ['/invoices', '/invoices/:id'],
    articles: ['art-045', 'art-043', 'art-042'],
    steps: [
      { key: 'open', route: '/invoices', target: 'inv-row-open', advanceOn: 'click' },
      { key: 'record', target: 'inv-record', advanceOn: 'open', selector: '[data-tour="inv-record-submit"]', waitFor: 10000 },
      { key: 'amount', target: 'inv-record-amount', advanceOn: 'input', match: '\\d' },
      { key: 'method', target: 'inv-record-method', advanceOn: 'input' },
      { key: 'date', target: 'inv-record-date', advanceOn: 'manual' },
      { key: 'submit', target: 'inv-record-submit', advanceOn: 'gone' },
      { key: 'result', target: 'inv-payment', advanceOn: 'manual' },
    ],
  },
  {
    id: 'invoices.pay',
    ns: 'invoices',
    key: 'pay',
    module: 'invoices',
    roles: ROLES,
    minutes: 2,
    pages: ['/invoices/purchases'],
    articles: ['art-046'],
    steps: [
      { key: 'open', route: '/invoices/purchases', target: 'inv-row-open', advanceOn: 'click' },
      { key: 'pay', target: 'inv-pay', advanceOn: 'open', selector: '[data-tour="inv-pay-submit"]', waitFor: 10000 },
      { key: 'method', target: 'inv-pay-method', advanceOn: 'manual' },
      { key: 'amount', target: 'inv-pay-amount', advanceOn: 'input', match: '\\d' },
      { key: 'submit', target: 'inv-pay-submit', advanceOn: 'gone' },
      { key: 'result', target: 'inv-payment', advanceOn: 'manual' },
    ],
  },
  {
    id: 'invoices.send',
    ns: 'invoices',
    key: 'send',
    module: 'invoices',
    roles: ROLES,
    minutes: 2,
    pages: [],
    articles: ['art-047', 'art-044'],
    steps: [
      { key: 'open', route: '/invoices', target: 'inv-row-open', advanceOn: 'click' },
      { key: 'send', target: 'inv-send', advanceOn: 'open', selector: '[data-tour="inv-send-submit"]', waitFor: 10000 },
      { key: 'channels', target: 'inv-send-channels', advanceOn: 'manual' },
      { key: 'message', target: 'inv-send-message', advanceOn: 'manual' },
      { key: 'submit', target: 'inv-send-submit', advanceOn: 'gone' },
      { key: 'result', target: 'inv-sent', advanceOn: 'manual' },
    ],
  },
  // v1.4: one tour per flow (account menu «جولة سريعة»).
  {
    id: 'invoices.remind',
    ns: 'invoices',
    key: 'remind',
    module: 'invoices',
    roles: ROLES,
    minutes: 2,
    pages: [],
    steps: [
      { key: 'open', route: '/invoices', target: 'inv-row-open', advanceOn: 'click' },
      { key: 'balance', target: 'inv-payment', advanceOn: 'manual', waitFor: 10000 },
      { key: 'remind', target: 'inv-remind', advanceOn: 'open', selector: '[data-tour="inv-send-submit"]' },
      { key: 'message', target: 'inv-send-message', advanceOn: 'manual' },
      { key: 'channels', target: 'inv-send-channels', advanceOn: 'manual' },
      { key: 'submit', target: 'inv-send-submit', advanceOn: 'gone' },
      { key: 'result', target: 'inv-sent', advanceOn: 'manual' },
    ],
  },
  {
    id: 'invoices.quickRecord',
    ns: 'invoices',
    key: 'quickRecord',
    module: 'invoices',
    roles: ROLES,
    minutes: 2,
    pages: ['/invoices/payments'],
    steps: [
      { key: 'open', route: '/invoices', target: 'inv-record-top', advanceOn: 'open', selector: '[data-tour="inv-record-submit"]' },
      { key: 'invoice', target: 'inv-record-invoice', advanceOn: 'manual' },
      { key: 'amount', target: 'inv-record-amount', advanceOn: 'input', match: '\\d' },
      { key: 'method', target: 'inv-record-method', advanceOn: 'manual' },
      { key: 'submit', target: 'inv-record-submit', advanceOn: 'gone' },
      { key: 'payments', target: 'inv-tab-payments', advanceOn: 'route', path: '/invoices/payments' },
      { key: 'result', route: '/invoices/payments', target: 'inv-row-payment', advanceOn: 'manual' },
    ],
  },
]
