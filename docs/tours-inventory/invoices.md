# Invoices: every flow and its tour (v1.5)

Roles from the code: `actionSession('invoices')` and the role modules → **Accountant, Admin**. Pages: `/invoices` (Sales invoices), `/invoices/purchases`, `/invoices/payments`, `/invoices/:id`. Overlays live in the URL (`?record`, `?send`, `?pay`, `?print`). Tours: `src/components/tours/flows/invoices.js`, copy `messages/{ar,en}/invoices.json › tours`.

Before v1.5: 5 tours. After: 18 tours (13 new). 31 flows.

| # | Flow | Page / where | Roles | Tour id | Notes |
|---|---|---|---|---|---|
| 1 | Read the Sales invoices tab (4 figures, table, statuses) | Sales invoices | Accountant, Admin | `invoices.sales` (new) | Read-only. |
| 2 | Read the Purchase invoices tab | Purchase invoices | Accountant, Admin | `invoices.purchases` (new) | |
| 3 | Read the Payments tab, filter in / out, open a payment's invoice | Payments | Accountant, Admin | `invoices.payments` (new) | |
| 4 | Filter by status | Filter Bar · «كل الحالات» | Accountant, Admin | `invoices.filter` (new) | Steps advance on the URL (Filters sheet below 1024). |
| 5 | Filter by period | Filter Bar · «آخر 90 يوم» | Accountant, Admin | `invoices.filter` (new) | |
| 6 | Filter by branch | Filter Bar · «كل الفروع» | Accountant, Admin | `invoices.filter` (new) | |
| 7 | Clear filters (bar and no-results card) | Filter Bar | Accountant, Admin | `invoices.filter` (new) | Optional step (inside the sheet below 1024). |
| 8 | Search by invoice number or party | Filter Bar search | Accountant, Admin | `invoices.search` (new) | Same search on all three tabs. |
| 9 | «صدّر كشف حساب» (CSV of the tab, with the filters) | Page top (1024+) | Accountant, Admin | `invoices.export` (new) | Dropped below 1024: the step's `missing` copy says so. |
| 10 | Move between pages of the table | Table footer | Accountant, Admin | `invoices.sales` (new) | Named in the table step. |
| 11 | Open an invoice (row tap) | Any tab | Accountant, Admin | `invoices.detail` (new), `invoices.record` | |
| 12 | Read an invoice (seller, buyer, details, lines, payment, sent) | Invoice detail | Accountant, Admin | `invoices.detail` (new) | |
| 13 | Open the order from the lines card | Invoice detail | Accountant, Admin | `invoices.detail` (new) | Named in the lines step. |
| 14 | Record a payment from the invoice | Sales invoice detail | Accountant, Admin | `invoices.record` | Full or part payment = the amount step. |
| 15 | Record a payment from the page top (pick the invoice) | Any tab · «سجّل دفعة» | Accountant, Admin | `invoices.quickRecord` | |
| 16 | Record a payment from a row ⋯ | Sales invoices | Accountant, Admin | `invoices.recordFromRow` (new) | |
| 17 | Record by mada / cash, with a reference | Record dialog | Accountant, Admin | `invoices.record` | Same dialog: the method step. |
| 18 | Send an invoice from the invoice | Sales invoice detail | Accountant, Admin | `invoices.send` | |
| 19 | Send an invoice from a row ⋯ | Sales invoices | Accountant, Admin | `invoices.sendFromRow` (new) | |
| 20 | Send a payment reminder | Sales invoice detail · Payment status | Accountant, Admin | `invoices.remind` | |
| 21 | Pay a purchase invoice by bank transfer | Purchase invoice detail | Accountant, Admin | `invoices.pay` | Turns «قيد التحويل». |
| 22 | Pay a purchase invoice by mada | Purchase invoice detail | Accountant, Admin | `invoices.payMada` (new) | Settles at once. |
| 23 | Pay from a row ⋯ | Purchase invoices | Accountant, Admin | `invoices.payFromRow` (new) | |
| 24 | Pay from the Payment status card's button | Purchase invoice detail | Accountant, Admin | `invoices.pay` | Same sheet as the page top button. |
| 25 | Row ⋯ › «نزّل PDF» (print / save as PDF) | Sales and purchase rows | Accountant, Admin | `invoices.pdf` (new) | Opens the invoice and the print window. |
| 26 | Row ⋯ › «شوف الفاتورة» | Any tab | Accountant, Admin | `invoices.detail` (new) | Same as a row tap. |
| 27 | Row ⋯ › «شوف أمر الشراء» | Purchase invoices | Accountant, Admin | `invoices.viewPo` (new) | Also needs purchase-orders. |
| 28 | Payments row ⋯ › «شوف الفاتورة» | Payments | Accountant, Admin | `invoices.payments` (new) | Same as the row tap in its open step. |
| 29 | Breadcrumb back to the invoices | Invoice detail | Accountant, Admin | none | A plain link. |
| 30 | Empty tab «شوف طلبات البيع» | Sales invoices (no invoices) | Accountant, Admin | none | Not reachable on the demo data (there are invoices). |
| 31 | Dev only: «أكّد التحويل» (provider confirms a transfer) | Purchase rows / detail | — | none | Dev-only mock, hidden in production: not a user flow. |
