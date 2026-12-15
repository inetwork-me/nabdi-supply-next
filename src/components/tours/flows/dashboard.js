/*
 * Dashboard tours (v1.2; map flow 1). Copy: messages/<loc>/dashboard.json › tours.<key>. See docs/tours.md.
 * Roles from the code: dashboard is ALWAYS_ON and the three tabs, cards and recommendations are the same for every role
 * (lib/server/dashboard.js filters by branch only), so the tour is open to all five roles. The Dashboard first-sign-in
 * Alert starts it (entry-points.jsx INTRO_TOUR). Read-only: nothing changes.
 * The 'rec' step has no `route` on purpose: a step whose route differs from its advance path would be pushed back to
 * its route by the runner when the user leaves (the runner only remembers routes it pushed itself).
 */
const ALL = ['role-admin', 'role-purchasing', 'role-stock', 'role-sales', 'role-accountant']

export const DASHBOARD_TOURS = [
  {
    id: 'dashboard.read',
    ns: 'dashboard',
    key: 'read',
    module: 'dashboard',
    roles: ALL,
    minutes: 2,
    pages: ['/dashboard', '/dashboard/*'],
    articles: [],
    steps: [
      { key: 'kpis', route: '/dashboard', target: 'dash-kpis', advanceOn: 'manual' },
      { key: 'purchasing', target: 'dash-tab-purchasing', advanceOn: 'route', path: '/dashboard/purchasing' },
      { key: 'decisions', route: '/dashboard/purchasing', target: 'dash-decisions', advanceOn: 'manual', waitFor: 10000 },
      { key: 'sales', target: 'dash-tab-sales', advanceOn: 'route', path: '/dashboard/sales' },
      { key: 'incoming', route: '/dashboard/sales', target: 'dash-incoming', advanceOn: 'manual', waitFor: 10000 },
      { key: 'overview', target: 'dash-tab-overview', advanceOn: 'route', path: '/dashboard' },
      // Only for roles with the assistant (an Accountant's tour ends at the overview).
      { key: 'rec', target: 'dash-rec-first', advanceOn: 'route', path: '/assistant', waitFor: 10000, needs: 'assistant' },
      { key: 'math', target: 'assist-math-body', advanceOn: 'manual', waitFor: 10000, needs: 'assistant' },
    ],
  },
]
