# Sales orders: flow inventory (v1.5 tours)

Module `sales-orders` («طلبات البيع»). Roles from the code: `actionSession('sales-orders')` → every role with the
sales-orders module: Admin, Sales, Accountant (`data/seed/roles.json`; Stock has no sales-orders). All three get the same
actions on the list and detail. Links out of the module need that module too: the batch link (Stock) and «شوف عروضي»
(Listings) are not for the Accountant; the invoice link (Invoices) is not for Sales.
Tours: `src/components/tours/flows/sales-orders.js` · copy `messages/{ar,en}/salesOrders.json › tours` · e2e
`tests/e2e/tours-sales-orders.spec.mjs`.

Before v1.5: 5 tours. After: 17 tours (12 new).

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the New tab (KPIs, order row, reply-by status) | `/sales-orders` | Admin, Sales, Accountant | `sales-orders.new` (new) | Read only |
| Read In progress (preparing, ready, on the way) | `/sales-orders/in-progress` | same | `sales-orders.inProgress` (new) | Read only |
| Read Completed (delivered + invoice state, declined, cancelled) | `/sales-orders/completed` | same | `sales-orders.completed` (new) | Includes the Period filter (`?period=30`), Completed only |
| Filter by status | all tabs › «كل الحالات» (below lg: «الفلاتر» sheet) | same | `sales-orders.filter` (new) | Shown on In progress (`?status=shipped`) |
| Filter by branch | all tabs › «كل الفروع» | same | `sales-orders.filter` (new) | Same Filter Bar; named in the clear step |
| Search (order number or buyer) | all tabs › search | same | `sales-orders.filter` (new) | |
| Clear filters | all tabs › «مسح الفلاتر» / filtered-empty «مسح الفلاتر» | same | `sales-orders.filter` (new) | Manual step on the Filter Bar (no hook on the shared Reset button) |
| Export orders (CSV) | all tabs › «صدّر الطلبات» (round button below lg) | same | `sales-orders.export` (new) | Downloads `sales-orders-<tab>.csv` |
| Read an order (status, items/batches, buyer, delivery & payment, totals & profit, history) | `/sales-orders/:id` | same | `sales-orders.detail` (new) | Read only |
| Accept from the order page | `/sales-orders/:id` › «اقبل الطلب» | same | `sales-orders.accept` | Disabled with a tooltip when stock is short (data-dependent; the step is explained) |
| Accept from the list | New row ⋯ › «اقبل الطلب» | same | `sales-orders.acceptFromList` (new) | |
| Decline with a listed reason (+ «راسل المشتري» on WhatsApp) | `/sales-orders/:id` › «ارفض الطلب» | same | `sales-orders.decline` | |
| Decline with your own reason, from the list | New row ⋯ › «ارفض الطلب» → «سبب ثاني» + text | same | `sales-orders.declineOther` (new) | Row ⋯ opens the order page with the dialog |
| Message the buyer (WhatsApp) | order page Buyer card, row ⋯ «راسل المشتري» | same | `sales-orders.decline` | Opens outside the app |
| Mark ready + ship (own driver) from the order page | `/sales-orders/:id` › «جاهز للشحن» → «اشحن الطلب» | same | `sales-orders.ship` | |
| Mark ready from the list, ship from the ready row, by courier (carrier name) | In progress row ⋯ › «جاهز للشحن», ready row → Ship sheet | same | `sales-orders.shipFromList` (new) | Courier adds the required carrier field |
| Ship: buyer picks up | Ship sheet › «يستلمه المشتري» | same | `sales-orders.ship` / `sales-orders.shipFromList` | No extra field; same sheet and steps, another option in «طريقة الشحن» |
| Ship from the row ⋯ «اشحن الطلب» | In progress ready row ⋯ | same | `sales-orders.shipFromList` (new) | Same sheet as tapping the ready row |
| Print the waybill | order page «اطبع بوليصة الشحن», row ⋯ (`?print=1`) | same | `sales-orders.print` (new) | Browser print dialog |
| Mark delivered from the order page | `/sales-orders/:id` › «انسلّم للمشتري» | same | `sales-orders.deliver` | Issues the tax invoice |
| Mark delivered from the list | In progress shipped row ⋯ › «انسلّم للمشتري» | same | `sales-orders.deliverFromList` (new) | |
| Cancel an accepted order | `/sales-orders/:id` › «ألغِ الطلب», or row ⋯ (opens the same dialog on the order page) | same | `sales-orders.cancel` | |
| Order item ⋯ › the reserved batch (Stock › Batches) | `/sales-orders/:id` › Products and batches ⋯ | Admin, Sales | `sales-orders.itemLinks` (new) | Needs Stock |
| Order item ⋯ › «شوف عروضي» (the listing) | same menu | Admin, Sales | `sales-orders.itemLinks` (new) | Only on lines bought from a listing (none in the seeded orders); named in the done copy |
| Invoice link in Delivery and payment | delivered order page | Admin, Accountant | `sales-orders.detail` (new) | Named in the delivery step; goes to Invoices |
| Toast «شوف الطلب» after accept / ship | any list | same | `sales-orders.accept` / `sales-orders.ship` | Opens the order page |
| Empty New tab (designed empty state) | `/sales-orders` with no orders | same | none | No call to action; not reachable on the demo data |
| Error «جرّب مرة ثانية» | any tab | same | none | Only on a failed read |
| Pager | any tab | same | none | Navigation inside a list, not a task |
