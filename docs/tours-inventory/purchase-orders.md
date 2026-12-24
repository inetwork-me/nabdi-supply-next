# Purchase orders: flow inventory (v1.5 tours)

Every flow a user can start and finish in the Purchase orders module (`/purchase-orders`, `/purchase-orders/approval`,
`/purchase-orders/completed`, `/purchase-orders/:id`), with the tour that covers it. Tours:
`src/components/tours/flows/purchase-orders.js`, copy `messages/{ar,en}/purchaseOrders.json › tours`, e2e
`tests/e2e/tours-purchase-orders.spec.mjs`.

Roles from the code: the module gate and `actionSession('purchase-orders')` allow Admin, Purchasing, Stock and
Accountant (`data/seed/roles.json`). Approve and send back also need the user to be the named approver of that step
(`thresholds.approverUserId` = Reem, step 1; `thresholds.secondApproverUserId` = Fahad Al-Qahtani, Accountant, step 2),
and never the order's creator (`_decide.js`). So the approver tours list Admin + Accountant; a user who is not the named
approver gets the `missing` copy on the row step. A tour that walks into another module lists it in `alsoModules`.

Legend: **existing** = tour from v1.2–v1.4, **new** = added in v1.5, **covered** = the flow is a step of the tour named.

## In progress (`/purchase-orders`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the tab: counters, the table, the row ⋯ menu | `/purchase-orders` | all four | `purchase-orders.list` (new) | |
| Search by order number or provider | Filter Bar search | all four | `purchase-orders.search` (new) | Ends with «مسح الفلاتر». |
| Filter by status / period / branch, clear | Filter Bar (or the «الفلاتر» sheet below 1024) | all four | `purchase-orders.filter` (new) | One tour sets all three, then clears. |
| Export the list (CSV) | Page actions «صدّر القائمة» | all four | `purchase-orders.export` (new) | Outline button shows from 1024; below, the step is explained. |
| «أمر شراء جديد» | Page actions | Admin, Purchasing | `purchase-orders.new` (new) | Opens New RFQ (there is no manual PO form; the award creates the PO). RFQ module. |
| Open an order (row tap or ⋯ «افتح الأمر») and follow it | row | all four | `purchase-orders.track` (existing) | |
| ⋯ «استلم الشحنة» | row menu (shipped / arriving) | Admin, Purchasing, Stock | `purchase-orders.receive` (new) | Receiving module. The detail's «استلم الشحنة» is the `receive` step of `track`. |
| Next / previous page | pager | all | — | Navigation. |
| Empty state «تصفّح السوق» | no orders | — | — | Never shown with the demo data; a link to the Marketplace. |
| Error state «جرّب مرة ثانية» | read failure | all | — | Not a user task. |

## Awaiting approval (`/purchase-orders/approval`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the tab: my approvals, value, limit, oldest | counters + table | all four | `purchase-orders.approvalList` (new) | |
| Search | Filter Bar search | all four | `purchase-orders.approvalSearch` (new) | |
| Filter by status / period / branch, clear | Filter Bar | all four | `purchase-orders.approvalFilter` (new) | |
| Export the list (CSV) | «صدّر القائمة» | all four | `purchase-orders.approvalExport` (new) | |
| Approve within my limit (row tap or ⋯ «اعتمد الأمر» + dialog) | row → approve dialog | Admin, Accountant (named approver) | `purchase-orders.approve` (existing) | Writes `purchase-orders/approve`. The ⋯ item opens the same dialog. |
| Approve over my limit (goes to the second approver) | «فوق حد الاعتماد» row → dialog | Admin, Accountant (named approver) | `purchase-orders.approveOverLimit` (new) | Writes `purchase-orders/approve`; status becomes «بانتظار المدير المالي». |
| Second approval (step 2) | the row waiting for me | Admin, Accountant (named approver) | `purchase-orders.secondApproval` (new) | Tested as Fahad Al-Qahtani after Reem approves PO-1448-124. |
| Approve from the order's page | ⋯ «افتح الأمر» → «اعتمد الأمر» + dialog | Admin, Accountant (named approver) | `purchase-orders.approveFromOrder` (new) | |
| Send back for changes from the list | ⋯ «رجّعه للتعديل» | Admin, Accountant (named approver) | `purchase-orders.sendBack` (existing) | Writes `purchase-orders/reject`. |
| Send back from the order's page | «رجّعه للتعديل» on the detail | Admin, Accountant (named approver) | `purchase-orders.sendBackFromOrder` (new) | |
| Resubmit a draft from its page | draft row → «أرسله للاعتماد مرة ثانية» | all four | `purchase-orders.resubmit` (existing) | Writes `purchase-orders/submit`. |
| Resubmit a draft from the list | ⋯ «أرسله للاعتماد مرة ثانية» | all four | `purchase-orders.resubmitFromList` (new) | |
| Cancel a draft from the list | ⋯ «ألغِ الأمر» + confirm | all four | `purchase-orders.cancel` (existing) | Writes `purchase-orders/cancel`; the RFQ reopens. |
| Cancel a draft from its page | «ألغِ الأمر» on the detail + confirm | all four | `purchase-orders.cancelFromOrder` (new) | |
| Approve dialog «إلغاء» / cancel dialog «إلغاء» | dialogs | all | covered | Close the dialog, nothing written. |
| Toast «افتحه» after approving | toast | all | — | Same order page. |

## Completed (`/purchase-orders/completed`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the tab: counters, outcomes | counters + table | all four | `purchase-orders.completed` (new) | |
| Search | Filter Bar search | all four | `purchase-orders.completedSearch` (new) | |
| Filter by status / period / branch, clear | Filter Bar | all four | `purchase-orders.completedFilter` (new) | |
| Export the list (CSV) | «صدّر القائمة» | all four | `purchase-orders.completedExport` (new) | |
| ⋯ «كرر طلب سابق» | row menu (not cancelled) | Admin, Purchasing | `purchase-orders.repeat` (new) | New RFQ prefilled (`?from=`). RFQ module. |
| Open a completed order | row tap / ⋯ «افتح الأمر» | all four | `purchase-orders.track` (covered) | Same detail page. |

## Order detail (`/purchase-orders/:id`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the order: status, products and batches, history, delivery & payment | detail | all four | `purchase-orders.track` (existing) | |
| «اطبع الأمر» | header / bottom action row | all four | `purchase-orders.print` (new) | Browser print (PDF). |
| «راسل المزوّد» (WhatsApp) | provider card | all four | `purchase-orders.message` (new) | Opens wa.me in a new tab; only when the provider has a number. |
| Products ⋯ «شوف المنتج» | products table | Admin, Purchasing, Stock | `purchase-orders.viewProduct` (new) | Stock module. |
| «الفاتورة» link | «التوصيل والدفع» card (received orders) | Admin, Accountant | `purchase-orders.openInvoice` (new) | Invoices module. |
| «استلم الشحنة» | header primary | Admin, Purchasing, Stock | `purchase-orders.track` (covered, `receive` step) | |
| Approve / send back / resubmit / cancel | header | as above | see Awaiting approval | |
| Not found «ارجع لأوامر الشراء» | unknown id | all | — | Not a user task. |
| Breadcrumbs | crumbs | all | — | Navigation. |

## Dev only

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| act-as (`/api/dev/as`, `getActor` override) | API only | — | — | Dev-only switch used by tests and the demo; no UI, so no tour. |

## Counts

- Flows in this inventory: 42 rows (navigation, empty, error and dev rows included and marked `—`).
- Tours before: 5 (`track`, `approve`, `resubmit`, `sendBack`, `cancel`). After: 30.
- New: `purchase-orders.list`, `.search`, `.filter`, `.export`, `.new`, `.receive`, `.print`, `.message`,
  `.viewProduct`, `.approvalList`, `.approvalSearch`, `.approvalFilter`, `.approvalExport`, `.approveOverLimit`,
  `.secondApproval`, `.approveFromOrder`, `.sendBackFromOrder`, `.cancelFromOrder`, `.resubmitFromList`, `.completed`,
  `.completedSearch`, `.completedFilter`, `.completedExport`, `.repeat`, `.openInvoice`.
