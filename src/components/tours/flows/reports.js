/*
 * Reports tours (v1.2; map flow 21). Copy: messages/<loc>/reports.json › tours.<key>. Roles from the code: the reports
 * module → Admin, Accountant. The filters sit in one box (`rep-filters`): inline at 1024+, behind the Filters button
 * below; the steps advance on the URL the filters write (?view=batch, ?period=m3), so both work. Read-only: exporting
 * downloads a file (Excel) or opens the formal PDF in a new tab; the demo data doesn't change.
 */
const REP_ROLES = ['role-accountant', 'role-admin']
const FILTER_RESET = '[data-slot=filter-bar] > div:first-child > div:first-child > button:last-child'
const SEARCH = '[data-slot=filter-bar] input[type=search]'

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
  // ─── v1.5: a tour for every reports flow (docs/tours-inventory/reports.md) ───────────────────────────────────────────
  {
    id: 'reports.pnl',
    ns: 'reports',
    key: 'pnl',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: ['/reports'],
    steps: [
      { key: 'kpis', route: '/reports', target: 'rep-pnl-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'charts', target: 'rep-pnl-charts', advanceOn: 'manual' },
      { key: 'table', target: 'rep-table', advanceOn: 'manual' },
    ],
  },
  {
    id: 'reports.month',
    ns: 'reports',
    key: 'month',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: ['/reports'],
    steps: [
      { key: 'view', route: '/reports', target: 'rep-filters', advanceOn: 'route', path: '/reports?view=month' },
      { key: 'table', target: 'rep-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Period › «فترة تحددها» opens a From / To dialog; «طبّق» writes ?period=custom&from=…&to=….
    id: 'reports.customPeriod',
    ns: 'reports',
    key: 'customPeriod',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 2,
    pages: ['/reports', '/reports/*'],
    steps: [
      { key: 'period', route: '/reports', target: 'rep-filters', advanceOn: 'open', selector: '[data-tour="rep-custom-apply"]' },
      { key: 'from', target: 'rep-custom-from', advanceOn: 'manual' },
      { key: 'to', target: 'rep-custom-to', advanceOn: 'manual' },
      { key: 'apply', target: 'rep-custom-apply', advanceOn: 'gone' },
      { key: 'result', target: 'rep-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'reports.branch',
    ns: 'reports',
    key: 'branch',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: ['/reports', '/reports/*'],
    steps: [
      { key: 'branch', route: '/reports', target: 'rep-filters', advanceOn: 'route', path: '/reports?branch=br-olaya' },
      { key: 'figures', target: 'rep-pnl-kpis', advanceOn: 'manual', waitFor: 10000 },
      { key: 'reset', target: FILTER_RESET, advanceOn: 'click', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 'reports.search',
    ns: 'reports',
    key: 'search',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: ['/reports', '/reports/*'],
    steps: [
      { key: 'search', route: '/reports', target: SEARCH, advanceOn: 'input', match: '\\S' },
      { key: 'table', target: 'rep-table', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // The formal PDF (default format) opens the print view in a new tab; dates and branch can differ from the filters.
    id: 'reports.exportPdf',
    ns: 'reports',
    key: 'exportPdf',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 2,
    pages: ['/reports', '/reports/*'],
    steps: [
      { key: 'export', route: '/reports', target: 'rep-export', advanceOn: 'open', selector: '[data-tour="rep-export-submit"]' },
      { key: 'format', target: 'rep-export-pdf', advanceOn: 'click' },
      { key: 'dates', target: 'rep-export-dates', advanceOn: 'manual' },
      { key: 'branch', target: 'rep-export-branch', advanceOn: 'input' },
      { key: 'download', target: 'rep-export-submit', advanceOn: 'gone' },
    ],
  },
  {
    // The formal A4 view an export opens (?print=1): «اطبع أو احفظه PDF» and «ارجع للتقارير».
    id: 'reports.print',
    ns: 'reports',
    key: 'print',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: [],
    steps: [
      { key: 'doc', route: '/reports?print=1&report=pnlProduct', target: 'rep-print-doc', advanceOn: 'manual', waitFor: 10000 },
      { key: 'print', target: 'rep-print', advanceOn: 'click' },
      { key: 'back', target: 'rep-print-back', advanceOn: 'click' },
    ],
  },
  {
    // Row ⋯ › «شوف المنتج في المخزون» opens Stock: only for users with the stock module (Admin; the Accountant has none).
    id: 'reports.viewInStock',
    ns: 'reports',
    key: 'viewInStock',
    module: 'reports',
    alsoModules: ['stock'],
    roles: ['role-admin'],
    minutes: 1,
    pages: [],
    steps: [
      { key: 'menu', route: '/reports', target: '[data-tour="rep-row-first"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="rep-view-stock"]', waitFor: 10000 },
      { key: 'stock', target: 'rep-view-stock', advanceOn: 'click' },
    ],
  },
  {
    // Stock age row ⋯ › «شوف التشغيلة في المخزون» (a row tap does the same): Stock › Batches, so stock module only.
    id: 'reports.viewBatch',
    ns: 'reports',
    key: 'viewBatch',
    module: 'reports',
    alsoModules: ['stock'],
    roles: ['role-admin'],
    minutes: 1,
    pages: [],
    steps: [
      { key: 'tab', route: '/reports', target: 'rep-tab-ageing', advanceOn: 'route', path: '/reports/ageing' },
      { key: 'menu', route: '/reports/ageing', target: '[data-tour="rep-ageing-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="rep-view-batch"]', waitFor: 10000 },
      { key: 'batch', target: 'rep-view-batch', advanceOn: 'click' },
    ],
  },
  {
    // Expiry losses row ⋯ › «شوف حسب التشغيلة» → the product's report by batch.
    id: 'reports.expiryByBatch',
    ns: 'reports',
    key: 'expiryByBatch',
    module: 'reports',
    roles: REP_ROLES,
    minutes: 1,
    pages: [],
    steps: [
      { key: 'tab', route: '/reports', target: 'rep-tab-expiry', advanceOn: 'route', path: '/reports/expiry' },
      { key: 'menu', route: '/reports/expiry', target: '[data-tour="rep-expiry-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="rep-expiry-by-batch"]', waitFor: 10000 },
      { key: 'byBatch', target: 'rep-expiry-by-batch', advanceOn: 'click' },
      { key: 'kpis', target: 'rep-product-kpis', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
]
