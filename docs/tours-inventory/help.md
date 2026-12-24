# Help and the app shell: every flow and its tour (v1.5)

Roles from the code: help is always on, and a ticket / article vote is `actionSession('help')`, so every Help tour is for all five roles. The app-shell flows are on every page for every role; their tours live in `flows/help.js` with `shell: true` and start on the Dashboard (every role has it).

## Help

| Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|---|---|---|---|
| Search → results → open an article → «أفادتك المقالة؟» «إيه، أفادتني» | `/help?q=` → article | all five | `help.article` | |
| Search → open a support ticket (topic, order no., problem, channels) | `/help` «افتح تذكرة» | all five | `help.support` | |
| Clear the search (×) | `/help?q=` search field | all five | `help.clearSearch` (new) | |
| No results → «افتح تذكرة دعم» → send | `/help?q=` empty state | all five | `help.noResults` (new) | Sends a real ticket. |
| Popular chips → article | `/help` «الأكثر بحثًا:» | all five | `help.popular` (new) | |
| Browse a topic → article → related articles | `/help` topics → `/help/topics/:id` | all five | `help.topics` | |
| Top questions: open an answer → «اقرأ المقالة كاملة» | `/help` «أكثر الأسئلة» | all five | `help.faq` (new) | |
| «شوف كل الأسئلة» → all articles | `/help` → `/help/topics/all` | all five | `help.allQuestions` (new) | |
| Contact the Nabdi team (WhatsApp, call, email, open a ticket) | `/help` «كلّم فريق نبضي» | all five | `help.contact` (new) | WhatsApp / tel / mailto open outside the app: explained. |
| Follow my tickets | `/help` «تذاكري» | all five | `help.tickets` (new) | Rows aren't links (Q20). |
| Article «لا» → «تبي تكلمنا؟ افتح تذكرة» (topic prefilled, attach) → send | article page | all five | `help.feedbackNo` (new) | Real vote + ticket. The file picker is explained. |
| «ما لقيت جوابك؟» help bar → ticket with the topic picked | article page, topic page | all five | `help.articleTicket` (new) | Same sheet as the other ticket tours; ends with the sheet open. |
| Ticket sheet «إلغاء» / remove an attached file | ticket sheet | all five | none | Part of the ticket flows. |
| «وريني في النظام» on an article / Help › «جولات تعريفية» | article / Help | all five | none | Tour entry points (engine, coordinator). |
| Error / not-found states | `/help/*` | all five | none | Not tasks. |

Before: 3 tours. After: 12.

## App shell (on every page)

| Flow | Where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Go to a module from the sidebar (rail below lg) | sidebar / rail | all five | `help.shellNav` (new) | |
| Collapse and expand the sidebar | sidebar «صغّر القائمة» / rail «كبّر القائمة» | all five | `help.shellCollapse` (new) | Below lg the rail's expand opens the sidebar as a sheet; the collapse step is skipped. |
| Global search → jump to a page | header search (⌘K / Ctrl K) | all five | `help.shellSearch` (new) | The command search lists pages only. Below lg the field is hidden: the first step is explained (⌘K). |
| Switch language | header «English» / «العربية» | all five | `help.shellLanguage` (new) | |
| Notification bell (red dot = unread) | header | all five | `help.shellBell` (new) | |
| Help from the account menu | header avatar › «المساعدة» | all five | `help.shellHelp` (new) | |
| Account menu items (My account, Settings, Help, Quick tour, Sign out) + the sidebar user card ⋯ / rail avatar | header avatar, sidebar card | all five | `help.shellAccount` (new) | Read-only: «سجّل خروج» would end the session. «حسابي» / «الإعدادات» go to Settings (Admin only). |
| Breadcrumb → a higher page | header path | all five | `help.shellCrumbs` (new) | Hidden below md. |
| «جولة سريعة» in the account menu | header avatar | all five | none | Tour entry point (coordinator). |
| Branch switcher | header | — | none | There is no branch switcher in the app: the sidebar shows the session's branch name only. |

Shell tours: 8 (new).
