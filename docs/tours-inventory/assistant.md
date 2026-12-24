# Smart assistant: flow inventory (v1.5 tours)

Roles from the code: the Assistant module is visible to `role-stock`, `role-purchasing`, `role-sales` and `role-admin`. Its settings page is in Settings (Admin only). Opening a quote request needs RFQ (purchasing, sales, admin).

`ROLES` below = stock, purchasing, sales, admin.

| # | Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|------|--------------|-----------------------|---------|-------|
| 1 | Read Recommendations (stats, type pills, a card, Show more, Refresh) | /assistant | ROLES | assistant.overview (new) | Read-only; Show more is optional |
| 2 | Filter by confidence, remove the chip, search | /assistant › Filter Bar | ROLES | assistant.filter (new) | Branch select works the same way |
| 3 | Clear filters (no results) | /assistant › «مسح الفلاتر» | ROLES | assistant.filter (new) | Last step points at the cards or «مسح الفلاتر» |
| 4 | List on market: math, accept | /assistant › list card | ROLES | assistant.listOnMarket | Existing |
| 5 | List on market: Edit, then list | list card › «عدّل» | ROLES | assistant.editList (new) | Writes |
| 6 | Reorder: math, accept (draft RFQ) | reorder card | ROLES | assistant.reorder | Existing |
| 7 | Reorder: Edit quantity, then request | reorder card › «عدّل» | ROLES | assistant.editReorder (new) | Writes |
| 8 | Near expiry: drop price via math + Edit | drop-price card | ROLES | assistant.nearExpiry | Existing |
| 9 | Drop price: apply from the card | drop-price card › «طبّق الخصم» | ROLES | assistant.applyDiscount (new) | Writes |
| 10 | Sell first (older batch) | sell-first card › math › accept | ROLES | assistant.sellFirst (new) | Writes |
| 11 | Write off an expired batch | write-off card › «سجّل الإتلاف» | ROLES | assistant.writeOff (new) | Writes |
| 12 | Dismiss with a reason | any card › «تجاهل» | ROLES | assistant.dismiss | Existing |
| 13 | Refresh recommendations | header «حدّث التوصيات» | ROLES | assistant.overview (new) | Last step |
| 14 | Assistant settings | header «إعدادات المساعد» | admin | assistant.settings (new) | Ends on /settings/assistant. Below lg the button isn't shown (Page actions drop the secondary); the step shows its `missing` copy |
| 15 | Read Product analysis, open a row's math | /assistant/analysis | ROLES | assistant.analysis | Existing |
| 16 | Analysis: status filter, chip, search | /assistant/analysis | ROLES | assistant.analysisFilter (new) | Read-only |
| 17 | Analysis › row ⋯ «افتح المنتج» | /assistant/analysis | ROLES | assistant.analysisProduct (new) | Ends on the Stock product page |
| 18 | Analysis › row ⋯ «شوف الحسبة» | /assistant/analysis | ROLES | assistant.analysis | Same as the row tap |
| 19 | Read History, open a decision's math | /assistant/history | ROLES | assistant.history | Existing |
| 20 | History: outcome + period filters, chip | /assistant/history | ROLES | assistant.historyFilter (new) | Read-only. Uses «آخر 90 يوم»: «كل الفترات» can't be picked (app bug: `useUrlState` drops any `all` value, so the page falls back to 30 days) |
| 21 | History › row ⋯ «افتح طلب التسعير» | /assistant/history | purchasing, sales, admin | assistant.historyRfq (new) | Needs RFQ |
| 22 | History › row ⋯ «افتح العرض» | /assistant/history | sales, admin | — | No seeded decision has `outcome.listingId` (the item only shows after a list card is accepted in the same session); same pattern as #21 |
| 23 | Empty states (no recommendations / no decisions) | all tabs | ROLES | — | Not reachable on the demo data |

Tours: 6 before → 18 after (12 new).
