/*
 * Reports tours (v1.2; map flow 21). Copy: messages/<loc>/reports.json › tours.<key>. Roles from the code: the reports
 * module → Admin, Accountant. The filters sit in one box (`rep-filters`): inline at 1024+, behind the Filters button
 * below; the steps advance on the URL the filters write (?view=batch, ?period=m3), so both work. Read-only: exporting
 * downloads a file (Excel) or opens the formal PDF in a new tab; the demo data doesn't change.
 */
export const REPORTS_TOURS = [
  {
    id: 'reports.batch',
    ns: 'reports',
    key: 'batch',
    module: 'reports',
    roles: ['role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/reports', '/reports/*'],
    articles: [],
    steps: [
      { key: 'view', route: '/reports', target: 'rep-filters', advanceOn: 'route', path: '/reports?view=batch' },
      { key: 'period', target: 'rep-filters', advanceOn: 'route', path: '/reports?view=batch&period=m3' },
      { key: 'table', target: 'rep-table', advanceOn: 'manual', waitFor: 10000 },
      { key: 'export', target: 'rep-export', advanceOn: 'open', selector: '[data-tour="rep-export-submit"]' },
      { key: 'report', target: 'rep-export-report', advanceOn: 'manual' },
      { key: 'format', target: 'rep-export-format', advanceOn: 'manual' },
      { key: 'download', target: 'rep-export-submit', advanceOn: 'gone' },
      { key: 'result', target: 'rep-table', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4. One product's report (P&L by batch): from the first row of P&L by product. Export as in reports.batch.
    id: 'reports.product',
    ns: 'reports',
    key: 'product',
    module: 'reports',
    roles: ['role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/reports/products/:id'],
    articles: [],
    steps: [
      { key: 'row', route: '/reports', target: 'rep-row-first', advanceOn: 'click', waitFor: 10000 },
      { key: 'kpis', target: 'rep-product-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'table', target: 'rep-product-batches', advanceOn: 'manual' },
      { key: 'summary', target: 'rep-product-summary', advanceOn: 'manual' },
      { key: 'export', target: 'rep-export', advanceOn: 'open', selector: '[data-tour="rep-export-submit"]' },
      { key: 'download', target: 'rep-export-submit', advanceOn: 'gone' },
    ],
  },
  {
    // v1.4. Stock age: how old the stock is, what's slow, sorted by value. Read-only.
    id: 'reports.ageing',
    ns: 'reports',
    key: 'ageing',
    module: 'reports',
    roles: ['role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/reports/ageing'],
    articles: [],
    steps: [
      { key: 'tab', route: '/reports', target: 'rep-tab-ageing', advanceOn: 'route', path: '/reports/ageing' },
      { key: 'kpis', route: '/reports/ageing', target: 'rep-ageing-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'charts', target: 'rep-ageing-charts', advanceOn: 'manual' },
      { key: 'sort', target: 'rep-filters', advanceOn: 'route', path: '/reports/ageing?sort=value' },
      { key: 'table', target: 'rep-ageing-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // v1.4. Expiry losses: what expired, what was saved by discounts, what expires next. Read-only.
    id: 'reports.expiry',
    ns: 'reports',
    key: 'expiry',
    module: 'reports',
    roles: ['role-accountant', 'role-admin'],
    minutes: 2,
    pages: ['/reports/expiry'],
    articles: [],
    steps: [
      { key: 'tab', route: '/reports', target: 'rep-tab-expiry', advanceOn: 'route', path: '/reports/expiry' },
      { key: 'kpis', route: '/reports/expiry', target: 'rep-expiry-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'charts', target: 'rep-expiry-charts', advanceOn: 'manual' },
      { key: 'sort', target: 'rep-filters', advanceOn: 'route', path: '/reports/expiry?sort=date' },
      { key: 'table', target: 'rep-expiry-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
]
