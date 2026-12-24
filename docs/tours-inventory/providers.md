# Providers: every flow and its tour (v1.5)

Roles from the code: the pages and every write are `actionSession('providers')`, so the roles with the providers module: Admin, Purchasing, Sales, Accountant (`ROLES` in the flow file). Flows that open another module's page also need that module (`alsoModules`), so their roles are the intersection.

| Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|---|---|---|---|
| Read «أشتري منهم» (4 numbers + table) | `/providers` | Admin, Purchasing, Sales, Accountant | `providers.suppliers` (new) | |
| Search by name | Filter Bar, all three tabs | same | `providers.search` (new) | Shown on «أشتري منهم»; same field on the other tabs. |
| No results → «مسح الفلاتر» | Empty state in the table card | same | `providers.clearFilters` (new) | |
| Filter by status and period | `/providers` Filter Bar (Filters sheet below lg) | same | `providers.filter` (new) | City Select works the same way (not a tour of its own). Header «مسح الفلاتر» = same reset. |
| Filter buyers by status (late payers) | `/providers/buyers` | same | `providers.buyersFilter` (new) | |
| Directory: all providers vs covering my products | `/providers/directory` | same | `providers.directoryFilter` (new) | |
| Export the list (CSV) | page top «صدّر القائمة», any tab | same | `providers.export` (new) | The button is shown from lg up; below lg the step is explained. |
| Page through a list | table footer pager | same | none | Pagination of the read flows above (4 per page). |
| Invite a provider | page top «ادعُ مزوّد», any tab | same | `providers.invite` | |
| Add to preferred | `/providers` row ⋯ | same | `providers.preferred` | |
| Remove from preferred | `/providers` preferred row ⋯ | same | `providers.removePreferred` (new) | |
| Row ⋯ › «شوف المزوّد» / row tap → supplier page | `/providers` | same | `providers.detail` (new) | Supplier page: numbers, dealings history, rating in detail, about. |
| Request prices from a provider | supplier / directory page «اطلب أسعار منهم», row ⋯ «اطلب أسعار منهم» | Admin, Purchasing, Sales (rfq) | `providers.requestPrices` (new) | Opens `/rfq/new?provider=…`. Also the last step of `providers.directory`. |
| Message them (WhatsApp / email / call) | provider page «راسلهم» | Admin, Purchasing, Sales, Accountant | `providers.contact` (new) | The items open apps outside Nabdi Supply: explained, not followed. |
| Rate a delivered order | supplier page «قيّمه الحين» / row ⋯ | same | `providers.rate` | |
| Open a PO from the dealings history | supplier page history row / ⋯ «أمر الشراء …» | Admin, Purchasing, Accountant (purchase-orders) | `providers.history` (new) | |
| Open an invoice from the dealings history | supplier page history ⋯ «فاتورة …» | Admin, Accountant (invoices) | `providers.invoice` (new) | |
| Read «يشترون مني» and a buyer page (orders, payment) | `/providers/buyers` → buyer page | Admin, Purchasing, Sales, Accountant | `providers.buyers` | |
| Open a sales order from a buyer page | buyer page history row / ⋯ | Admin, Sales, Accountant (sales-orders) | `providers.buyerOrder` (new) | The buyer history ⋯ «فاتورة …» is the same path as `providers.invoice`. |
| Read the directory and a directory provider page | `/providers/directory` → provider page | Admin, Purchasing, Sales, Accountant | `providers.directory` | |
| Empty «أشتري منهم» → «تصفّح دليل نبضي» | `/providers` with no suppliers | same | none | The demo data always has suppliers, so this empty state can't be shown. |
| Error state «جرّب مرة ثانية» / unknown provider «ارجع للقائمة» | load error / bad id | same | none | Error states, not tasks. |

Before: 5 tours. After: 19.
