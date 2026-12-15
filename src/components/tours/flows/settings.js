/*
 * Settings tours (v1.2; map flows 23–24). Copy: messages/<loc>/settings.json › tours.<key>. Roles from the code: every
 * Settings write is adminSession() (decision 60) and the pages show a no-access state to others → Admin only.
 * thresholds › nav starts at '/settings' (redirects to Company) so the runner always pushes it and never pulls the user
 * back from /settings/assistant. Approvers aren't editable in the UI: the thresholds tour covers the auto-approve limit and the assistant numbers.
 */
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
]
