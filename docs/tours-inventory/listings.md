# My listings: flow inventory (v1.5 tours)

Module `listings` («عروضي»). Roles from the code: `actionSession('listings')` → every role with the listings module:
Admin, Sales (`data/seed/roles.json`). Both get the same actions. Links to Stock › Batches need Stock (both have it).
Tours: `src/components/tours/flows/listings.js` · copy `messages/{ar,en}/listings.json › tours` · e2e
`tests/e2e/tours-listings.spec.mjs`.

Before v1.5: 6 tours. After: 16 tours (10 new).

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read Active (stats, a listing row) | `/listings` | Admin, Sales | `listings.active` (new) | Read only |
| Read Paused & drafts (draft, paused by you / below safety stock) | `/listings/paused` | same | `listings.pausedDrafts` (new) | Read only |
| Read Ended (sold out, expired, removed; relistable) | `/listings/ended` | same | `listings.ended` (new) | Read only |
| Filter by status | all tabs › «كل الحالات» (below lg: «الفلاتر» sheet) | same | `listings.filter` (new) | Shown on Active (`?status=active`) |
| Filter by branch / period | all tabs › «كل الفروع», «الفترة» | same | `listings.filter` (new) | Same Filter Bar; named in the clear step |
| Search (product or batch) | all tabs › search | same | `listings.filter` (new) | |
| Clear filters | all tabs › «مسح الفلاتر» / filtered-empty | same | `listings.filter` (new) | Manual step on the Filter Bar (no hook on the shared Reset button) |
| Read a listing (KPIs, batches in selling order, P&L, price vs market, latest sales) | `/listings/:id` | same | `listings.detail` (new) | A sales row opens the sales order (named in the step) |
| List a product on the market | page top «اعرض منتج» | same | `listings.publish` | |
| Save a new listing as a draft | «اعرض منتج» sheet › «احفظ مسودة» | same | `listings.saveDraft` (new) | |
| List a near-expiry batch as a deal | Stock › Near expiry row ⋯ | same | `listings.nearExpiryDeal` | Also the assistant's recommendation link (`?rec=`) opens the same sheet |
| Edit a listing, pause, resume (order page) | `/listings/:id` › «عدّل العرض», «أوقف العرض», «رجّع العرض» | same | `listings.manage` | One tour, three actions in a row |
| Edit from the list | row ⋯ › «عدّل العرض» | same | `listings.manage` | Same edit sheet |
| Pause from the list | Active row ⋯ › «أوقف العرض» | same | `listings.pauseFromList` (new) | |
| Resume from the list | Paused & drafts row ⋯ › «رجّع العرض» | same | `listings.resume` (new) | The tour pauses one first: neither seeded paused listing can come back as it is (lst-009 below safety stock → 409 `belowSafety`; lst-008's price is under today's floor → 409 `priceBelowFloor`) |
| Publish a draft | draft page «اعرضها بالسوق», or draft row ⋯ | same | `listings.draft` | Edit draft is named in that tour |
| Delete a draft | draft row ⋯ › «احذف المسودة», or draft page | same | `listings.deleteDraft` (new) | Shown from the list |
| Remove a listing (end) | `/listings/:id` header ⋯ / action row, or row ⋯ «شيل العرض» | same | `listings.end` | |
| List an ended product again | `/listings/ended` › «اعرضه مرة ثانية» | same | `listings.relist` | Row ⋯ «اعرضه مرة ثانية» opens the same sheet |
| See a listing's batch | row ⋯ › «شوف التشغيلة» | same | `listings.viewBatch` (new) | Goes to Stock › Batches `?q=B-…` |
| Row ⋯ «شوف العرض» | any row | same | `listings.detail` (new) | Same page as the row tap |
| Empty state «اعرض منتج» | no listings at all | same | `listings.publish` | Not reachable on the demo data; same sheet |
| Error «جرّب مرة ثانية» | any tab | same | none | Only on a failed read |
| Pager | any tab | same | none | Navigation inside a list, not a task |
