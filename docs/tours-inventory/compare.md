# Compare: flow inventory (v1.5 tours)

Every flow a user can start and finish in the Compare module (`/compare`, `/compare/:rfqId`, `/compare/awarded`), with
the tour that covers it. Tours: `src/components/tours/flows/compare.js`, copy `messages/{ar,en}/compare.json › tours`,
e2e `tests/e2e/tours-compare.spec.mjs`.

Roles from the code: the module gate and `actionSession('compare')` allow Admin and Purchasing (`data/seed/roles.json`).
A tour that walks into another module lists it in `alsoModules` (RFQ, Purchase orders: both roles have them).

Legend: **existing** = tour from v1.2–v1.4, **new** = added in v1.5, **covered** = the flow is a step of the tour named.

## Ready to compare (`/compare`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the page: counters, the table, the row ⋯ menu | `/compare` | Admin, Purchasing | `compare.list` (new) | |
| Search by RFQ number or product | Filter Bar search | Admin, Purchasing | `compare.search` (new) | Ends with «مسح الفلاتر». |
| Filter by status / period / branch, clear | Filter Bar (or the «الفلاتر» sheet below 1024) | Admin, Purchasing | `compare.filter` (new) | One tour sets all three, then clears. |
| Export the list (CSV) | Page actions «صدّر القائمة» | Admin, Purchasing | `compare.export` (new) | |
| Open a comparison (row tap or ⋯ «قارن العروض») | table row | Admin, Purchasing | `compare.read` (existing) | The ⋯ item goes to the same page as the row. |
| ⋯ «شوف الطلب» | row menu | Admin, Purchasing | `compare.viewRfq` (new) | RFQ module. |
| Next / previous page | table footer pager | all | — | Navigation of the same list. |
| Empty state «افتح طلبات التسعير» | nothing to compare | Admin, Purchasing | — | Never shown with the demo data; a link to `/rfq` (RFQ tours). |
| Error state «جرّب مرة ثانية» | read failure | all | — | Not a user task. |

## Comparison (`/compare/:rfqId`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the comparison: the pick, full offers, partial offers | comparison | Admin, Purchasing | `compare.read` (existing) | |
| Award the best offer from the header «رسّي على الأفضل» | header primary + award dialog | Admin, Purchasing | `compare.awardBest` (new) | Writes `compare/award`. |
| Award one chosen offer card | offer card «رسّي على هالعرض» + dialog | Admin, Purchasing | `compare.awardOne` (existing) | Writes `compare/award`. |
| Award a partial offer, then the rest | partial row ⋯ «رسّي على هالعرض» + best | Admin, Purchasing | `compare.award` (existing) | Two POs. |
| Award dialog: notify the others / «إلغاء» | award dialog | Admin, Purchasing | `compare.awardOne`, `compare.awardBest` (covered) | `notify` step; «إلغاء» closes, nothing written. |
| Partial ⋯ «اطلب تسعير للناقص» | partial row menu | Admin, Purchasing | `compare.requestMissing` (new) | Opens New RFQ prefilled, then sends it (RFQ module). |
| Partial ⋯ «افتح أمر الشراء» / the PO link in the orders alert | after an award | Admin, Purchasing | `compare.award` (covered, `ordered` step) | |
| Export the comparison (CSV) | header «صدّر المقارنة» | Admin, Purchasing | `compare.exportComparison` (new) | |
| No offers: «شوف الطلب» | empty comparison | Admin, Purchasing | — | Never shown with the demo data; same page as `compare.viewRfq`. |
| Toast «افتحه» after an award | toast | Admin, Purchasing | — | Same PO page as the `awarded` step. |
| Breadcrumbs (Compare, the RFQ) | crumbs | all | — | Navigation. |

## Awarded (`/compare/awarded`)

| Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|
| Read the tab: savings counter, a row, its result | `/compare/awarded` | Admin, Purchasing | `compare.awarded` (existing) | |
| Search | Filter Bar search | Admin, Purchasing | `compare.awardedSearch` (new) | |
| Filter by PO status / period / branch, clear | Filter Bar | Admin, Purchasing | `compare.awardedFilter` (new) | |
| Export the list (CSV) | «صدّر القائمة» | Admin, Purchasing | `compare.awardedExport` (new) | |
| ⋯ «شوف المقارنة» (row tap) | row | Admin, Purchasing | `compare.awarded` (covered) | |
| ⋯ «افتح أمر الشراء» / the PO link | row menu | Admin, Purchasing | `compare.openPo` (new) | Purchase orders module. |
| Next / previous page | pager | all | — | Navigation. |

## Counts

- Flows in this inventory: 27 rows (navigation, empty and error rows included and marked `—`).
- Tours before: 4 (`award`, `read`, `awardOne`, `awarded`). After: 16.
- New: `compare.list`, `compare.search`, `compare.filter`, `compare.export`, `compare.viewRfq`, `compare.awardBest`,
  `compare.requestMissing`, `compare.exportComparison`, `compare.awardedSearch`, `compare.awardedFilter`,
  `compare.awardedExport`, `compare.openPo`.
