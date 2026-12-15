/*
 * Help tours (v1.2; map flow 26). Copy: messages/<loc>/help.json › tours.<key>. Roles from the code: help is ALWAYS_ON
 * and a ticket is actionSession('help') → all five roles. Sends a real support ticket on the demo data.
 */
const ALL = ['role-admin', 'role-purchasing', 'role-stock', 'role-sales', 'role-accountant']

export const HELP_TOURS = [
  {
    id: 'help.support',
    ns: 'help',
    key: 'support',
    module: 'help',
    roles: ALL,
    minutes: 2,
    pages: ['/help'],
    articles: [],
    steps: [
      { key: 'search', route: '/help', target: 'help-search', advanceOn: 'open', selector: '[data-tour="help-results"]' },
      { key: 'results', target: 'help-results', advanceOn: 'manual', waitFor: 10000 },
      { key: 'ticket', target: 'help-open-ticket', advanceOn: 'open', selector: '[data-tour="help-ticket-send"]' },
      { key: 'topic', target: 'help-ticket-topic', advanceOn: 'input' },
      { key: 'problem', target: 'help-ticket-problem', advanceOn: 'input', match: '\\S[\\s\\S]{8,}\\S' },
      { key: 'channels', target: 'help-ticket-channels', advanceOn: 'manual' },
      { key: 'send', target: 'help-ticket-send', advanceOn: 'gone' },
      { key: 'result', route: '/help', target: 'help-tickets', advanceOn: 'manual' },
    ],
  },
]
