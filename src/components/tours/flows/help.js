/*
 * Help tours (v1.2; map flow 26). Copy: messages/<loc>/help.json › tours.<key>. Roles from the code: help is ALWAYS_ON
 * and a ticket is actionSession('help') → all five roles. Sends a real support ticket on the demo data.
 * v1.4: «article» (search → open a result → read → «أفادتك المقالة؟», a real vote) and «topics» (browse a topic → an
 * article → related articles). Both advance on the next page's card showing up, not on the click, so a click that
 * doesn't navigate never skips a step.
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
  {
    id: 'help.article',
    ns: 'help',
    key: 'article',
    module: 'help',
    roles: ALL,
    minutes: 2,
    pages: ['/help/articles/:id', '/help'],
    articles: [],
    steps: [
      { key: 'search', route: '/help', target: 'help-search', advanceOn: 'open', selector: '[data-tour="help-results"]' },
      { key: 'open', target: 'help-results', advanceOn: 'open', selector: '[data-tour="help-article"]', waitFor: 10000 },
      { key: 'read', target: 'help-article', advanceOn: 'manual', waitFor: 10000 },
      { key: 'feedback', target: 'help-feedback', advanceOn: 'click' },
      { key: 'result', target: 'help-feedback', advanceOn: 'manual' },
    ],
  },
  {
    id: 'help.topics',
    ns: 'help',
    key: 'topics',
    module: 'help',
    roles: ALL,
    minutes: 1,
    pages: ['/help/topics/:id', '/help'],
    articles: [],
    steps: [
      { key: 'topics', route: '/help', target: 'help-topics', advanceOn: 'open', selector: '[data-tour="help-topic-articles"]' },
      { key: 'articles', target: 'help-topic-articles', advanceOn: 'open', selector: '[data-tour="help-article"]', waitFor: 10000 },
      { key: 'read', target: 'help-article', advanceOn: 'manual', waitFor: 10000 },
      { key: 'related', target: 'help-related', advanceOn: 'manual', optional: true },
    ],
  },
]
