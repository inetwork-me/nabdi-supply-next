# Dashboard: flow inventory (v1.5 tours)

Roles from the code: the Dashboard is visible to every role (admin, purchasing, stock, sales, accountant). Its shortcuts open other modules, so each shortcut tour is open to the roles with that module (`alsoModules`).

| # | Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|------|--------------|-----------------------|---------|-------|
| 1 | Read the dashboard (all three tabs) | /dashboard | all | dashboard.read | Existing |
| 2 | Read the Purchasing tab | /dashboard/purchasing | all | dashboard.purchasing | Existing |
| 3 | Read the Sales tab | /dashboard/sales | all | dashboard.sales | Existing |
| 4 | Overview alerts › open the near-expiry alert | /dashboard | stock, purchasing, sales, admin | dashboard.alerts (new) | Other alerts open their pages the same way |
| 5 | Overview KPI cards › open Stock value | /dashboard | stock, purchasing, sales, admin | dashboard.kpis (new) | Other KPIs link the same way |
| 6 | Overview charts | /dashboard | all | dashboard.charts (new) | Read-only |
| 7 | Recommendation ⋯ «اقبل» | /dashboard › recs table | stock, purchasing, sales, admin | dashboard.acceptRec (new) | Writes |
| 8 | Recommendation ⋯ «عدّل» | /dashboard › recs table | stock, purchasing, sales, admin | dashboard.editRec (new) | Writes |
| 9 | Recommendation ⋯ «تجاهل» | /dashboard › recs table | stock, purchasing, sales, admin | dashboard.dismissRec (new) | Writes |
| 10 | Recommendation row tap / ⋯ «شوف الحسبة» | /dashboard | stock, purchasing, sales, admin | dashboard.read | Existing (rec + math steps) |
| 11 | «كل التوصيات» | /dashboard | stock, purchasing, sales, admin | dashboard.acceptRec (new) | Step `all` |
| 12 | «طلب تسعير جديد» | every tab | purchasing, sales, admin | dashboard.newRfq (new) | Read-only |
| 13 | «رفع قائمة نواقص» | every tab (lg+) | purchasing, sales, admin | dashboard.uploadShortage (new) | Below lg the Page actions row drops the secondary button; the step shows its `missing` copy (use «طلب تسعير جديد») |
| 14 | Purchasing › «إعادة طلب سابق» | /dashboard/purchasing | purchasing, stock, accountant, admin | dashboard.repeatOrder (new) | Ends on completed POs |
| 15 | Purchasing › «تحتاج قرارك» (compare / receive / review return) | /dashboard/purchasing | purchasing, admin | dashboard.decisions (new) | Ends on whichever page the first decision opens |
| 16 | Purchasing › «تنبيهات المخزون» › product | /dashboard/purchasing | stock, purchasing, sales, admin | dashboard.stockAlerts (new) | Read-only |
| 17 | Purchasing › «اطلب تسعير للكل» | /dashboard/purchasing | purchasing, sales, admin | dashboard.rfqAll (new) | Read-only |
| 18 | Purchasing › PO row ⋯ «افتح الطلب» | /dashboard/purchasing | purchasing, stock, accountant, admin | dashboard.poRow (new) | ⋯ «استلم» / «تتبّع» open the same PO pages (receiving has its own tours) |
| 19 | Purchasing KPIs (RFQs, POs, invoices, reports) | /dashboard/purchasing | all | dashboard.purchasing | Existing (read); links behave like #5 |
| 20 | Sales › «اعرض منتج» | /dashboard/sales | sales, admin | dashboard.listProduct (new) | Opens the New listing sheet |
| 21 | Sales › «قدّم عرض» on an incoming RFQ | /dashboard/sales | sales, admin | dashboard.sendOffer (new) | Opens the offer sheet |
| 22 | Sales › «حالة الشحن» row buttons | /dashboard/sales | sales, accountant, admin | dashboard.shipping (new) | One ready order opens it; more open the in-progress list |
| 23 | Sales › SO row ⋯ «افتح الطلب» | /dashboard/sales | sales, accountant, admin | dashboard.soRow (new) | ⋯ «اطبع البوليصة» opens the same page |
| 24 | First-time empty state (onboarding) | /dashboard (empty org) | all | — | Not reachable on the demo data |

Tours: 3 before → 20 after (17 new).
