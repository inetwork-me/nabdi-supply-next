/*
 * Settings tours (v1.2; map flows 23–24). Copy: messages/<loc>/settings.json › tours.<key>. Roles from the code: every
 * Settings write is adminSession() (decision 60) and the pages show a no-access state to others → Admin only.
 * thresholds › nav starts at '/settings' (redirects to Company) so the runner always pushes it and never pulls the user
 * back from /settings/assistant. Approvers aren't editable in the UI: the thresholds tour covers the auto-approve limit and the assistant numbers.
 * v1.4: one tour per Settings flow (company + logo, add a branch, modules per branch, change a role, resend an invite,
 * payment & VAT). The logo is a file picker the tour can't follow, so its step only explains it. Row ⋯ menus are one
 * step (⋯ + item), like stock.writeOff: a step change while the menu is open would close it.
 */
const BRANCHES_TABLE = '[data-slot="settings-panel"] [data-slot="data-table"]'
const USER_ROW_MENU = '[data-tour="set-user-row"] [aria-haspopup]'
const INVITED_ROW_MENU = '[data-tour="set-invited-row"] [aria-haspopup]'

export const SETTINGS_TOURS = [
  {
    id: 'settings.invite',
    ns: 'settings',
    key: 'invite',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 3,
    pages: ['/settings/users'],
    articles: ['art-002', 'art-003'],
    steps: [
      { key: 'open', route: '/settings/users', target: 'set-invite-user', advanceOn: 'open', selector: '[data-tour="set-invite-send"]' },
      { key: 'name', target: 'set-invite-name', advanceOn: 'input', match: '\\S.*\\S' },
      { key: 'mobile', target: 'set-invite-mobile', advanceOn: 'input', match: '^\\s*0?5[\\d ]{8,}$' },
      { key: 'email', target: 'set-invite-email', advanceOn: 'input', match: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
      { key: 'branch', target: 'set-invite-branch', advanceOn: 'input' },
      { key: 'role', target: 'set-invite-role', advanceOn: 'input' },
      { key: 'channels', target: 'set-invite-channels', advanceOn: 'manual' },
      { key: 'send', target: 'set-invite-send', advanceOn: 'gone' },
      { key: 'result', target: '[data-slot="settings-panel"] [data-slot="data-table"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.thresholds',
    ns: 'settings',
    key: 'thresholds',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 2,
    pages: ['/settings/assistant', '/settings', '/settings/*'],
    articles: ['art-040'],
    steps: [
      { key: 'nav', route: '/settings', target: '[data-slot="section-nav"]', advanceOn: 'route', path: '/settings/assistant' },
      { key: 'stock', route: '/settings/assistant', target: 'set-th-stock', advanceOn: 'manual', waitFor: 10000 },
      { key: 'expiry', target: 'set-th-expiry', advanceOn: 'manual' },
      { key: 'auto', target: 'set-auto-approve', advanceOn: 'input', match: '\\d' },
      { key: 'switches', target: 'set-th-switches', advanceOn: 'manual' },
      { key: 'save', target: 'set-save', advanceOn: 'click' },
      { key: 'result', target: 'set-auto-approve', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.company',
    ns: 'settings',
    key: 'company',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 2,
    pages: ['/settings/company', '/settings'],
    articles: ['art-001', 'art-006'],
    steps: [
      { key: 'logo', route: '/settings/company', target: 'set-logo', advanceOn: 'manual' },
      { key: 'name', target: 'set-co-name', advanceOn: 'input', match: '\\S.*\\S' },
      { key: 'ids', target: 'set-co-cr', advanceOn: 'manual' },
      { key: 'contact', target: 'set-co-email', advanceOn: 'manual' },
      { key: 'docs', target: 'set-co-docs', advanceOn: 'manual' },
      { key: 'save', target: 'set-save', advanceOn: 'click' },
      { key: 'result', target: 'set-co-name', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.branch',
    ns: 'settings',
    key: 'branch',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 3,
    pages: ['/settings/branches'],
    articles: ['art-004'],
    steps: [
      { key: 'open', route: '/settings/branches', target: 'set-add-branch', advanceOn: 'open', selector: '[data-tour="set-branch-save"]' },
      { key: 'nameAr', target: 'set-branch-name-ar', advanceOn: 'input', match: '\\S.*\\S' },
      { key: 'nameEn', target: 'set-branch-name-en', advanceOn: 'input', match: '[A-Za-z].*\\S' },
      { key: 'city', target: 'set-branch-city', advanceOn: 'manual' },
      { key: 'manager', target: 'set-branch-manager', advanceOn: 'manual' },
      { key: 'modules', target: 'set-branch-buy', advanceOn: 'manual' },
      { key: 'save', target: 'set-branch-save', advanceOn: 'gone' },
      { key: 'result', target: 'set-branch-modules', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 'settings.modules',
    ns: 'settings',
    key: 'modules',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 1,
    pages: ['/settings/branches'],
    articles: ['art-005'],
    steps: [
      { key: 'pick', route: '/settings/branches', target: BRANCHES_TABLE, advanceOn: 'click' },
      { key: 'card', target: 'set-branch-modules', advanceOn: 'manual' },
      { key: 'toggle', target: 'set-branch-switches', advanceOn: 'click' },
      { key: 'result', target: 'set-branch-modules', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.role',
    ns: 'settings',
    key: 'role',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 1,
    pages: ['/settings/users'],
    articles: [],
    steps: [
      { key: 'menu', route: '/settings/users', target: USER_ROW_MENU, advanceOn: 'open', selector: '[data-tour="set-role-save"]' },
      { key: 'role', target: 'set-role-select', advanceOn: 'input' },
      { key: 'save', target: 'set-role-save', advanceOn: 'gone' },
      { key: 'result', target: '[data-slot="settings-panel"] [data-slot="data-table"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.resend',
    ns: 'settings',
    key: 'resend',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 1,
    pages: ['/settings/users'],
    articles: [],
    steps: [
      { key: 'row', route: '/settings/users', target: 'set-invited-row', advanceOn: 'manual' },
      // No sheet: «أرسل الدعوة مرة ثانية» sends at once, so the step ends when the toast shows.
      { key: 'menu', target: INVITED_ROW_MENU, advanceOn: 'open', selector: '[data-slot="toast"]' },
      { key: 'result', target: 'set-invited-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 'settings.payment',
    ns: 'settings',
    key: 'payment',
    module: 'settings',
    roles: ['role-admin'],
    minutes: 2,
    pages: ['/settings/payment'],
    articles: ['art-049'],
    steps: [
      { key: 'vat', route: '/settings/payment', target: 'set-pay-vat', advanceOn: 'manual' },
      { key: 'methods', target: 'set-pay-methods', advanceOn: 'manual' },
      { key: 'iban', target: 'set-pay-iban', advanceOn: 'manual' },
      { key: 'save', target: 'set-save', advanceOn: 'click' },
      { key: 'result', target: 'set-pay-methods', advanceOn: 'manual' },
    ],
  },
]
