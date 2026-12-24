# Notifications: every flow and its tour (v1.5)

Roles from the code: notifications is always on; reading and marking read are `actionSession('notifications')` for every role. Saving the settings needs `role.modules === '*'` (Admin); for the others the sheet is read-only with «إغلاق».

| Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|---|---|---|---|
| Read the list (groups by day, «جديد» badges) + mark all read + switch tab | `/notifications` | all five | `notifications.read` | |
| Mark one type as read | `/notifications/orders` (any type tab) «علّم الكل كمقروء» | all five | `notifications.markAll` (new) | The button marks the current tab only. Disabled with nothing unread: explained (missing copy). |
| Walk the type tabs (All, Orders, Payments, Stock & expiry) | tabs row | all five | `notifications.filter` | |
| Open a notification (marks it read, opens its page) | a row | all five | `notifications.open` | |
| Read «توصلك الإشعارات على» (channels, quiet hours) | side card | all five | `notifications.channels` (new) | |
| Look at the settings and close without saving | «إعدادات الإشعارات» / «عدّل إعدادات الإشعارات» | all five | `notifications.viewSettings` (new) | Read-only («إغلاق») for the four non-Admin roles; «إلغاء» for Admin. |
| Change the channels and email summary + save | settings sheet | Admin | `notifications.prefs` | |
| Choose the notification types + save | settings sheet «وش ينبهك عنه» | Admin | `notifications.types` (new) | |
| Quiet hours on / off + save | settings sheet «ساعات الهدوء» | Admin | `notifications.quiet` (new) | |
| Header bell → Notifications | app shell | all five | `help.shellBell` (new, shell) | In `flows/help.js` (`shell: true`). |
| No notifications at all → «عدّل إعدادات الإشعارات» | empty state | all five | none | The demo data always has notifications for every role, so the empty state can't be shown. Same sheet as `notifications.viewSettings`. |
| An empty tab | a type tab with nothing in it | all five | none | Read-only empty state, not a task. |

Before: 4 tours. After: 9 (+ the shell bell tour in Help).
