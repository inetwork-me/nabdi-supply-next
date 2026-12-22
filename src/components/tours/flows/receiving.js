/*
 * Receiving tours (v1.2; map flows 11–12). Copy: messages/<loc>/receiving.json › tours.<key>. Roles from the code:
 * actionSession('receiving') → roles with the receiving module (Admin, Purchasing, Stock).
 * The receive form comes prefilled from the PO (quantity, batch number, expiry, condition «سليم»), so the line steps
 * are check-and-Next; the user confirms. The return tour is listed first so «جولة سريعة» on Receipts / Returns starts
 * it (the receive pattern '/receiving/:id' matches those tabs too). The return sheet opens with the reason «تالف» and
 * «رصيد عند المزوّد».
 */
export const RECEIVING_TOURS = [
  {
    id: 'receiving.return',
    ns: 'receiving',
    key: 'return',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 2,
    pages: ['/receiving/receipts', '/receiving/returns'],
    articles: ['art-019'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-new-return', advanceOn: 'open', selector: '[data-tour="rcv-return-send"]' },
      { key: 'receipt', target: 'rcv-return-receipt', advanceOn: 'input' },
      { key: 'line', target: 'rcv-return-line', advanceOn: 'input' },
      { key: 'qty', target: 'rcv-return-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'reason', target: 'rcv-return-reason', advanceOn: 'input' },
      { key: 'compensation', target: 'rcv-return-compensation', advanceOn: 'input' },
      { key: 'send', target: 'rcv-return-send', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'sent', target: 'rcv-return-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 'receiving.receive',
    ns: 'receiving',
    key: 'receive',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 3,
    pages: ['/receiving', '/receiving/:id'],
    articles: ['art-016', 'art-017', 'art-018', 'art-020'],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'how', target: 'rcv-how', advanceOn: 'manual' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'batch', target: 'rcv-line-batch', advanceOn: 'input' },
      { key: 'expiry', target: 'rcv-line-expiry', advanceOn: 'input' },
      { key: 'condition', target: 'rcv-line-condition', advanceOn: 'input' },
      { key: 'receiver', target: 'rcv-receiver', advanceOn: 'manual' },
      { key: 'summary', target: 'rcv-summary', advanceOn: 'manual' },
      { key: 'confirm', target: 'rcv-confirm', advanceOn: 'open', selector: '[data-tour="rcv-confirm-ok"]' },
      { key: 'confirmOk', target: 'rcv-confirm-ok', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'receipt', target: 'rcv-receipt-row', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: receive part now, finish later: «احفظ مسودة» (receiving/draft) keeps the form and goes back to Awaiting
    // receipt, where the row says a draft is saved. No stock moves until the receipt is confirmed.
    id: 'receiving.draft',
    ns: 'receiving',
    key: 'draft',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/receiving', target: 'rcv-row', advanceOn: 'open', selector: '[data-tour="rcv-lines"]' },
      { key: 'received', target: 'rcv-line-received', advanceOn: 'input', match: '^\\d+$' },
      { key: 'save', target: 'rcv-save-draft', advanceOn: 'route', path: '/receiving' },
      { key: 'saved', target: 'rcv-row', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: read a receipt (GRN): Receipts tab → row → the read-only receipt sheet (lines, batches, damaged / short),
    // with «طلب إرجاع» in its footer. Read only.
    id: 'receiving.receipts',
    ns: 'receiving',
    key: 'receipts',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/receipts'],
    articles: [],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-receipts', advanceOn: 'route', path: '/receiving/receipts' },
      { key: 'row', target: 'rcv-receipt-row', advanceOn: 'open', selector: '[data-tour="rcv-receipt-sheet"]' },
      { key: 'sheet', target: 'rcv-receipt-sheet', advanceOn: 'manual' },
      { key: 'line', target: 'rcv-receipt-line', advanceOn: 'manual' },
      { key: 'return', target: 'rcv-receipt-return', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: cancel a return the provider hasn't answered (row ⋯ › «ألغِ الطلب», receiving/cancel-return): the held
    // quantity goes back to free stock. Only «بانتظار المزوّد» returns raised by hand can be cancelled.
    id: 'receiving.cancelReturn',
    ns: 'receiving',
    key: 'cancelReturn',
    module: 'receiving',
    roles: ['role-purchasing', 'role-stock', 'role-admin'],
    minutes: 1,
    pages: ['/receiving/returns'],
    articles: [],
    steps: [
      { key: 'tab', route: '/receiving', target: 'rcv-tab-returns', advanceOn: 'route', path: '/receiving/returns' },
      { key: 'menu', target: 'rcv-return-menu', advanceOn: 'open', selector: '[data-tour="rcv-cancel-return"]' },
      { key: 'pick', target: 'rcv-cancel-return', advanceOn: 'open', selector: '[data-tour="rcv-cancel-return-confirm"]' },
      { key: 'confirm', target: 'rcv-cancel-return-confirm', advanceOn: 'gone' },
      { key: 'result', target: 'rcv-kpi-open', advanceOn: 'manual' },
    ],
  },
]
