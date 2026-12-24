# Reports: every flow and its tour (v1.5)

Roles from the code: the reports module → **Accountant, Admin**. Links into Stock need the stock module, which only Admin has (the Accountant's role has no stock), so those tours are Admin only. Pages: `/reports` (Profit & loss), `/reports/ageing`, `/reports/expiry`, `/reports/products/:id`, and the formal print view `/reports?print=1…`. Tours: `src/components/tours/flows/reports.js`, copy `messages/{ar,en}/reports.json › tours`.

Before v1.5: 4 tours. After: 14 tours (10 new). 30 flows.

| # | Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|---|
| 1 | Read the Profit & loss tab (4 figures, 2 charts, table) | Profit & loss | Accountant, Admin | `reports.pnl` (new) | Read-only. |
| 2 | View by product | P&L · «العرض» | Accountant, Admin | `reports.pnl` (new) | The default view. |
| 3 | View by batch | P&L · «العرض» | Accountant, Admin | `reports.batch` | |
| 4 | View by month | P&L · «العرض» | Accountant, Admin | `reports.month` (new) | No row tap in this view. |
| 5 | Ready periods (this month, 3 / 6 months, Hijri year) | Filter Bar · «الفترة» | Accountant, Admin | `reports.batch` | |
| 6 | Custom period (From / To dialog, «طبّق») | Filter Bar · «فترة تحددها» | Accountant, Admin | `reports.customPeriod` (new) | |
| 7 | Filter by branch | Filter Bar · «كل الفروع» | Accountant, Admin | `reports.branch` (new) | Same on every tab. |
| 8 | Clear filters | Filter Bar | Accountant, Admin | `reports.branch` (new) | Optional step (inside the sheet below 1024). |
| 9 | Search a product or batch | Filter Bar search | Accountant, Admin | `reports.search` (new) | Same on every tab. |
| 10 | No results → «مسح الفلاتر» | Table card | Accountant, Admin | `reports.search` (new) | Its `missing` copy names it. |
| 11 | Export as Excel | Export dialog | Accountant, Admin | `reports.batch` | |
| 12 | Export as the formal PDF (dates, branch) | Export dialog | Accountant, Admin | `reports.exportPdf` (new) | Opens the print view in a new tab. |
| 13 | Pick another report in the export | Export dialog · «التقرير» | Accountant, Admin | `reports.batch` | Its report step. |
| 14 | Print / save the formal report as PDF | Print view | Accountant, Admin | `reports.print` (new) | |
| 15 | «ارجع للتقارير» from the print view | Print view | Accountant, Admin | `reports.print` (new) | |
| 16 | Open a product's report by batch (row tap) | P&L | Accountant, Admin | `reports.product` | |
| 17 | Row ⋯ › «شوف حسب التشغيلة» | P&L | Accountant, Admin | `reports.product` | Same page as the row tap. |
| 18 | Row ⋯ › «شوف المنتج في المخزون» | P&L, Stock age | Admin | `reports.viewInStock` (new) | Stock module only. |
| 19 | Read a product's report by batch (figures, batches, summary) | Product report | Accountant, Admin | `reports.product` | |
| 20 | Export a product's report | Product report | Accountant, Admin | `reports.product` | |
| 21 | Product report row / ⋯ › batch or product in stock | Product report | Admin | `reports.viewBatch` (new), `reports.viewInStock` (new) | Same Stock links as the tabs. |
| 22 | Read Stock age (figures, charts, slow batches) | Stock age | Accountant, Admin | `reports.ageing` | |
| 23 | Sort Stock age (oldest / highest value) | Stock age · «الترتيب» | Accountant, Admin | `reports.ageing` | |
| 24 | Stock age row / ⋯ › «شوف التشغيلة في المخزون» | Stock age | Admin | `reports.viewBatch` (new) | Stock module only. |
| 25 | Export Stock age | Stock age · «صدّر التقرير» | Accountant, Admin | `reports.exportPdf` (new), `reports.batch` | Same dialog, the report preset to Stock age. |
| 26 | Read Expiry losses (figures, charts, table) | Expiry losses | Accountant, Admin | `reports.expiry` | |
| 27 | Sort Expiry losses (biggest loss / nearest) | Expiry losses · «الترتيب» | Accountant, Admin | `reports.expiry` | |
| 28 | Expiry row / ⋯ › «شوف حسب التشغيلة» | Expiry losses | Accountant, Admin | `reports.expiryByBatch` (new) | |
| 29 | Expiry row ⋯ › «شوف التشغيلة في المخزون» | Expiry losses | Admin | `reports.viewBatch` (new) | Same Stock link as Stock age. |
| 30 | Empty period «شوف آخر 6 أشهر» | Any tab (no figures in the period) | Accountant, Admin | none | Not reachable with the ready periods on the demo data; a custom period with no sales shows it (`reports.customPeriod` picks the dates). |

Not flows (no tour): the dev-only `?state=` previews; the error state's «جرّب مرة ثانية»; pagination (footer hidden when one page fits).
