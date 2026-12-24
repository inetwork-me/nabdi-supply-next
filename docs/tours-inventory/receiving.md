# Receiving: flow inventory (v1.5 tours)

Module `receiving` («الاستلام والمرتجعات»). Roles from the code: `actionSession('receiving')` → every role with the
receiving module: Admin, Purchasing, Stock (`data/seed/roles.json`). All three see the same actions on every page.
Tours: `src/components/tours/flows/receiving.js` · copy `messages/{ar,en}/receiving.json › tours` · e2e
`tests/e2e/tours-receiving.spec.mjs`.

Before v1.5: 5 tours. After: 17 tours (12 new).

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read Awaiting receipt (KPIs, a shipment row, draft caption) | `/receiving` | Admin, Purchasing, Stock | `receiving.awaiting` (new) | Read only |
| Filter Awaiting receipt by status | `/receiving` › Status (below lg: «الفلاتر» sheet) | same | `receiving.filter` (new) | `?status=shipped` |
| Search Awaiting receipt (order, receipt, provider) | `/receiving` › search | same | `receiving.filter` (new) | Same Filter Bar |
| Filter by branch | all three tabs › Branch | same | `receiving.filter` (new) | Same Filter Bar as Status; a Branch pick works the same way |
| Clear filters | all three tabs › «مسح الفلاتر» | same | `receiving.filter`, `receiving.filterReceipts`, `receiving.filterReturns` (new) | Manual step on the Filter Bar (no hook on the shared Reset button; the shared component is left untouched) |
| Filter Receipts by period and match | `/receiving/receipts` › Period, Status | same | `receiving.filterReceipts` (new) | `?period=any`, `?status=discrepancy` |
| Filter Returns by status | `/receiving/returns` › Status | same | `receiving.filterReturns` (new) | `?status=awaiting-provider` |
| Export list (CSV) | all three tabs › «صدّر القائمة» | same | `receiving.export` (new) | lg+ only (page top has no secondary below lg): the step is explained there |
| Receive a shipment in full | `/receiving` row → `/receiving/:poId` | same | `receiving.receive` | Row ⋯ «استلم الشحنة» opens the same page |
| Receive a short delivery (partial receipt) | `/receiving/:poId` › Received < ordered, Condition «ناقص» | same | `receiving.short` (new) | Receipt saved «فيه فرق» |
| Receive with damage (refused units + return) | `/receiving/:poId` › Condition «فيه تالف», «افتح طلب إرجاع…» | same | `receiving.damaged` (new) | Opens a return request with the damaged units |
| Wrong item on arrival | `/receiving/:poId` › Condition «صنف غلط» | same | `receiving.damaged` (new) | Same UI path as damaged (both refused) |
| Untick «افتح طلب إرجاع» (record the difference, no return) | `/receiving/:poId` | same | `receiving.short` / `receiving.damaged` (new) | The checkbox step says what leaving it ticked does |
| Save a receipt as draft | `/receiving/:poId` › «احفظ مسودة» | same | `receiving.draft` | |
| Finish a saved draft | `/receiving` row «فيه مسودة استلام» → same page | same | `receiving.receive` | The page reopens the draft; same steps as a full receipt |
| Open the PO of a shipment | `/receiving` row ⋯ › «شوف أمر الشراء» | same | `receiving.viewPo` (new) | Goes to Purchase orders (all three roles have it) |
| Contact the provider (WhatsApp / email / call) | `/receiving` and `/receiving/returns` row ⋯ | same | `receiving.contactProvider` (new) | Opens outside the app; the tour shows the items only |
| Read a receipt (GRN sheet) | `/receiving/receipts` row | same | `receiving.receipts` | Toast «افتحه» after a receipt opens the same sheet |
| Receipt sheet › «شوف أمر الشراء» / invoice link | `/receiving/receipts?grn=` | same | `receiving.receipts` / `receiving.viewPo` | Same destination as the row ⋯ link |
| Raise a return from a receipt | receipt sheet › «طلب إرجاع», or receipt row ⋯ › «طلب إرجاع» | same | `receiving.returnFromReceipt` (new) | Return sheet opens with the receipt picked |
| See the batches of a receipt | `/receiving/receipts` row ⋯ › «شوف التشغيلات» | same | `receiving.receiptBatches` (new) | Goes to Stock › Batches `?q=GRN-…` |
| New return request (pick the receipt) | page top «طلب إرجاع جديد» (all tabs) | same | `receiving.return` | |
| Read Returns + a return sheet, go to its receipt | `/receiving/returns` row → sheet › «شوف السند» | same | `receiving.returns` (new) | Row ⋯ «شوف السند» goes to the same place |
| Cancel a return request | `/receiving/returns` row ⋯ › «ألغِ الطلب» | same | `receiving.cancelReturn` | Only «بانتظار المزوّد» returns raised in the app |
| Provider collects a held return | `POST /api/actions/receiving/collect-return` | — | none | Dev-only stand-in for the provider side; no UI in the portal |
| Empty states: «شوف أوامر الشراء» (Awaiting), «طلب إرجاع جديد» (Returns) | empty tabs | same | `receiving.return` / none | The demo data never has an empty tab; the Returns CTA is the page-top button |
| Error state «جرّب مرة ثانية» | any tab | same | none | Only on a failed read; not a user task |
| Pager | all tabs | same | none | Navigation inside a list, not a task (only when more than 10 rows) |
