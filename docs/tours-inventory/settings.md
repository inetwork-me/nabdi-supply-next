# Settings: every flow and its tour (v1.5)

Roles from the code: every Settings page shows a no-access state to anyone but Admin, and every Settings write is `adminSession()`. So every Settings tour is Admin only.

| Flow | Page / where | Roles (from the code) | Tour id | Notes |
|---|---|---|---|---|
| Move between the five sections (nav card ≥1024, Section Select below) | all `/settings/*` | Admin | `settings.sections` (new) | `/settings` redirects to Company. |
| Read and edit the company identity (name, type, CR, VAT no., city, national address, mobile, email) + save | `/settings/company` | Admin | `settings.company` | Business type and City Selects are part of the same form. |
| Change the logo (file picker, PNG / JPG / SVG ≤ 1 MB, saves at once) | `/settings/company` › «غيّر الشعار» | Admin | `settings.logo` (new) | The device file picker can't be followed by a tour: the step explains it. Also step 1 of `settings.company`. |
| Document switches (print the logo, Hijri first) + save | `/settings/company` › «المستندات» | Admin | `settings.documents` (new) | |
| Undo unsaved edits with «إلغاء» | Company, Payment & VAT, Assistant thresholds | Admin | `settings.cancel` (new) | Shown on Company; the same button on the other two forms. |
| A save that fails validation (field error + toast) | Company, Payment, Assistant | Admin | none | Error path of the save flows, not a task of its own. |
| Read the branch list (manager, users, modules, status, stock value) | `/settings/branches` | Admin | `settings.branchList` (new) | |
| Add a branch (names AR + EN, district, city, manager, buy / sell) | `/settings/branches` › «أضف فرع» | Admin | `settings.branch` | Sheet «إلغاء» just closes. |
| Pick a branch and switch its module groups (save at once) | `/settings/branches` row → «وحدات …» card | Admin | `settings.modules` | |
| Row ⋯ › «وحدات الفرع» | `/settings/branches` | Admin | `settings.modules` | Same result as pressing the row (selects the branch). |
| Read users and roles, page through users | `/settings/users` (+ `?page=2`) | Admin | `settings.users` (new) | 12 seeded users, 4 per page. |
| Invite a user (name, mobile, email, branch, role, channels) | `/settings/users` › «ادعُ مستخدم» | Admin | `settings.invite` | |
| Change a user's role | `/settings/users` row ⋯ › «غيّر الدور» | Admin | `settings.role` | Not offered on your own row. |
| Resend an invite | `/settings/users` invited row ⋯ › «أرسل الدعوة مرة ثانية» | Admin | `settings.resend` | Sends at once, toast. |
| VAT number, payment methods (at least one), IBAN + save | `/settings/payment` | Admin | `settings.payment` | |
| VAT switches (prices include VAT, e-invoice QR) + save | `/settings/payment` › «ضريبة القيمة المضافة» | Admin | `settings.vatPrices` (new) | |
| Read the invoice prefix and next number | `/settings/payment` › «حساب التحصيل وترقيم الفواتير» | Admin | `settings.invoiceNumbers` (new) | Read-only fields. |
| Assistant thresholds (stock, expiry, auto-approve, switches) + save | `/settings/assistant` | Admin | `settings.thresholds` | |
| No-access state | any `/settings/*` as another role | others | none | Not a task: other roles have no Settings tours. |

Before: 8 tours. After: 16.
