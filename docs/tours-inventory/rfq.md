# RFQ: flow inventory (v1.5 tours)

Every flow a user can start and finish in the RFQ module (`/rfq`, `/rfq/new`, `/rfq/:id`, `/rfq/incoming`), with the
tour that covers it. Tours: `src/components/tours/flows/rfq.js`, copy `messages/{ar,en}/rfq.json › tours`, e2e
`tests/e2e/tours-rfq.spec.mjs` (+ `tours-rfq-offer.spec.mjs`).

Roles from the code: every RFQ page and action goes through `actionSession('rfq')` / the module gate, so the module's
roles are Admin, Purchasing and Sales (`data/seed/roles.json`). A tour that walks into another module lists it in
`alsoModules` and only keeps the roles that have it (Compare and Purchase orders: no Sales; Sales orders: no Purchasing).

Legend: **existing** = tour from v1.2–v1.4, **new** = added in v1.5, **covered** = the flow is a step of the tour named.

## My RFQs (`/rfq`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the page: the four counters and the table | `/rfq` | Admin, Purchasing, Sales | `rfq.list` (new) | Also explains the row ⋯ menu. |
| Search by RFQ number or product | Filter Bar search | Admin, Purchasing, Sales | `rfq.search` (new) | Ends with «مسح الفلاتر». |
| Filter by status | Filter Bar › Status | Admin, Purchasing, Sales | `rfq.filter` (new) | Desktop row, or the «الفلاتر» sheet below 1024. |
| Filter by period | Filter Bar › Period | Admin, Purchasing, Sales | `rfq.filter` (new) | |
| Filter by branch | Filter Bar › Branch | Admin, Purchasing, Sales | `rfq.filter` (new) | |
| Clear filters | Filter Bar «مسح الفلاتر» | Admin, Purchasing, Sales | `rfq.filter`, `rfq.search` (new) | Last step of both. The empty-result «مسح الفلاتر» button does the same. |
| Export the list (CSV) | Page actions «صدّر القائمة» | Admin, Purchasing, Sales | `rfq.export` (new) | `rfqs.csv`. |
| Open the assistant's reorder tips | Page actions «من توصيات المساعد» | Admin, Purchasing, Sales | `rfq.fromAssistant` (new) | Outline button shows from 1024; below, the step is explained and Next opens the page. |
| Start a new RFQ | «طلب تسعير جديد» (also the round + below 1024) | Admin, Purchasing, Sales | `rfq.send` (existing) | |
| Open a sent RFQ (row tap or ⋯ «شوف الطلب») | table row | Admin, Purchasing, Sales | `rfq.track` (existing) | The ⋯ item goes to the same page as the row. |
| Open a draft (row tap or ⋯ «عدّل المسودة») | table row (status Draft) | Admin, Purchasing, Sales | `rfq.draft` (existing) | Same page as the row. |
| ⋯ «قارن العروض» | row menu (Offers in) | Admin, Purchasing | `rfq.menuCompare` (new) | Compare module. |
| ⋯ «افتح أمر الشراء» / the PO link in the deadline column | row menu (Awarded) | Admin, Purchasing | `rfq.openPo` (new) | The tour filters to «ترسية» first. |
| ⋯ «أغلق الطلب» | row menu (Sent / Offers in) | Admin, Purchasing, Sales | `rfq.menuClose` (new) | Opens the RFQ with the close confirm up. |
| Next / previous page | table footer pager | all | — | Pure navigation of the same list (not a separate task). |
| Empty state «طلب تسعير جديد» | no RFQs at all | Admin, Purchasing, Sales | `rfq.send` (covered) | Never shown with the demo data; same task as the page action. |
| Error state «جرّب مرة ثانية» | read failure | all | — | Not a user task (retry of a failed read). |

## New RFQ (`/rfq/new`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Send to the whole market | form + Send dialog | Admin, Purchasing, Sales | `rfq.send` (existing) | Writes `rfq/send`. v1.5: the confirm step also names «ارجع للتعديل». |
| Send dialog «ارجع للتعديل» | Send dialog | Admin, Purchasing, Sales | `rfq.send` (covered) | Closes the dialog, nothing sent. |
| Send to chosen providers (picker: search, tick, «اعتمد الاختيار») | «مزوّدين محددين» + picker sheet | Admin, Purchasing, Sales | `rfq.chosen` (new) | Writes `rfq/send` with `invitedProviderIds`. |
| Several products: add a line, remove a line | «أضف منتج», bin button | Admin, Purchasing, Sales | `rfq.lines` (new) | Nothing sent. |
| Target price per line | line field | Admin, Purchasing, Sales | `rfq.send` (covered) | Step `target`. |
| Minimum shelf life per line | line «أقل صلاحية» | Admin, Purchasing, Sales | `rfq.lines` (new) | |
| Delivery and terms: branch, deliver by, offers close, payment terms, note | «التوصيل والمواعيد» card | Admin, Purchasing, Sales | `rfq.terms` (new) | `rfq.send` only reads them; this tour sets each one. Nothing sent. |
| Save a draft and finish it later | «احفظ مسودة» → My RFQs → draft row | Admin, Purchasing, Sales | `rfq.draft` (existing) | Writes `rfq/save-draft`. |
| Prefilled from Stock (`?product=&qty=`) | Stock module | — | Stock module tours | Starts in another module. |
| Prefilled from Compare «اطلب تسعير للناقص» (`?from=&missing=`) | Compare › partial offer ⋯ | Admin, Purchasing | `compare.requestMissing` (new, Compare module) | |
| Prefilled from Purchase orders «كرر طلب سابق» (`?from=`) | PO › Completed ⋯ | Admin, Purchasing | `purchase-orders.repeat` (new, PO module) | |
| Prefilled from Providers (`?provider=`) | Providers module | — | Providers module tours | Starts in another module. |
| Assistant draft (Info alert) | `?draft=` of an assistant-made draft / `?from=reorder` | Admin, Purchasing, Sales | `rfq.draft` (covered) + `rfq.fromAssistant` | The demo data has no assistant draft; one is made from the assistant's tips (Assistant module), then opens like any draft. |

## RFQ detail (`/rfq/:id`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the request: status stepper, products, offers, details | detail cards | Admin, Purchasing, Sales | `rfq.track` (existing) | v1.5 adds the `details` step (the «تفاصيل الطلب» card). |
| «قارن العروض» (header, offers card) | detail | Admin, Purchasing | `rfq.track` (covered, last step) | Opens the comparison read by `compare.read`. |
| Close the RFQ (header / card button + confirm) | detail | Admin, Purchasing, Sales | `rfq.close` (existing) | Writes `rfq/close`. |
| Products ⋯ «شوف المنتج» | products table row menu | Admin, Purchasing, Sales | `rfq.viewProduct` (new) | Stock module (all three roles have it). |
| Breadcrumb back to RFQs | crumbs | all | — | Navigation. |

## Incoming RFQs (`/rfq/incoming`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the tab and an offer you already sent | counters + «قدّمت عرض» row (read-only sheet) | Admin, Purchasing, Sales | `rfq.incoming` (existing) | ⋯ «شوف عرضك» opens the same sheet. |
| Send an offer (row tap or ⋯ «قدّم عرضك»): lines, batch, price, delivery, valid until | offer sheet | Admin, Purchasing, Sales | `rfq.offer` (existing) | Writes `rfq/submit-offer`. Changing a line's batch or price is part of the line step. |
| Offer sheet «إلغاء» | offer sheet | Admin, Purchasing, Sales | `rfq.offer` (covered) | Closes the sheet, nothing sent. |
| Search | Filter Bar search | Admin, Purchasing, Sales | `rfq.incomingSearch` (new) | |
| Filter by status / period / branch, clear | Filter Bar | Admin, Purchasing, Sales | `rfq.incomingFilter` (new) | |
| Export the list (CSV) | «صدّر القائمة» | Admin, Purchasing, Sales | `rfq.incomingExport` (new) | `rfqs-incoming.csv`. |
| Open the sales order of a request awarded to you (row tap, ⋯ «افتح طلب البيع», or the SO link) | ended row | Admin, Sales | `rfq.openSo` (new) | Sales orders module. |
| Ended request without an award | ended row | all | — | Not openable (nothing to do). |
| Empty state | nothing incoming | — | — | No call to action. |

## Counts

- Flows in this inventory: 44 rows (layout, navigation and error rows included and marked `—`).
- Tours before: 6 (`send`, `offer`, `draft`, `track`, `close`, `incoming`). After: 22.
- New: `rfq.list`, `rfq.search`, `rfq.filter`, `rfq.export`, `rfq.fromAssistant`, `rfq.lines`, `rfq.chosen`, `rfq.terms`,
  `rfq.menuCompare`, `rfq.menuClose`, `rfq.openPo`, `rfq.viewProduct`, `rfq.incomingSearch`, `rfq.incomingFilter`,
  `rfq.incomingExport`, `rfq.openSo`.
