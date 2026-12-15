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
]
