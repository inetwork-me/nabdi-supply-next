# Nabdi Supply · Wave 6 screen map: Settings, Notifications, Help

This is a read-only survey of the approved Figma file `JQwXya61gTBSESpw5yfQRy`, done 2026-12-14. It covers two pages: Settings `3:16` and Notifications & Help `3:17`, plus the frame → route list of every page `3:3` → `3:17` (§6).
- **AR 1440:** every frame was dumped node by node: auto-layout, sizes, component sets and variants, text, icons and prototype links.
- **AR 768:** dumped for layout, hidden columns and the 768-only links.
- **EN 1440:** dumped for copy (every frame, overlays included). EN 768 Company was read too (the "Section" label).
- **EN 768:** not dumped otherwise (EN 1440 copy + AR 768 layout cover them; §7).

Nothing in Figma or the repo was changed except this file.

Companion docs. Don't repeat them here; reference them:
- `docs/WAVE5_SCREEN_MAP.md` §1 (and through it WAVE4 / WAVE3 / WAVE2 §1): the reading rules, the component tables and the patterns tables. They all apply unchanged here.
- `docs/WAVE0_DS_MAP.md`: the per-set DS spec, the shell (§3) and the known DS gaps (§6; #16 already lists "a settings vertical section nav in a card").
- `design-sync.json`: Figma set → code file. **`frames` is empty today** (§6).
- `docs/DATA_MODEL.md`: collections and the numbered decisions 1–59. This map proposes **60–70** (§5.2).
- `docs/WAVE1_SEED_MAP.md` §1 (Org, Branches), §2 (Users & roles), §17 (Notifications), §18 (Help): the Figma values. Not repeated; this map points elements at fields and lists where the seed differs.
- `src/lib/domain/visibility.js` (`isModuleVisible`, `ALWAYS_ON`, `MODULE_KEYS`, `BRANCH_LOCKED_ON`), `src/lib/server/session.js` (`getSession`, `actionSession`), `src/lib/server/access.js` (`canUseBranch`, `assertBranchAccess`).
- `src/lib/domain/counts.js` `shellCounts`: the sidebar «الإشعارات» badge = `notifications.filter(n => !n.read).length` (all users, all branches today; §5.1 C).
- `src/lib/server/outbound.js`: `sendToPartyLocked` (providers) and `sendToAddressLocked` (any address; no `print`). Both return `{sentVia:{whatsapp:{at}|null, sms:{at}|null, email:{at}|null, printed:false}, skipped:[]}`.
- `src/lib/server/invoices-core.js` line 214: the private `notify({kind,type,ref,at,params})`, the **only** notification writer in the app today (kinds `payment-received`, `payment-confirmed`). Wave 6 lifts it into a shared core (§5.1 B).
- `src/components/supply/section-nav.jsx` (settings nav card ≥ 1024 / "Section" Select below), `supply/channel-rows.jsx`, `supply/list-row.jsx`, `nabdi/help-bar.jsx`, `nabdi/filter-chip.jsx`, `ui/accordion.jsx`, `ui/empty.jsx`, `nabdi/choice-row.jsx` + `ui/switch.jsx`, `ui/input-group.jsx` (`InputGroupAddon` / `InputGroupText`), `nabdi/phone-input.jsx`, `nabdi/currency-input.jsx`.

## 1. How to read this map

Same rules as `docs/WAVE5_SCREEN_MAP.md` §1:
- Reference = AR 1440. Frame ids are given AR / EN × 1440 / 768.
- **Order is logical (start → end).** Figma returns RTL row children visually left→right; every list here is already reversed into reading order. Examples on these pages:
  - Settings body reads in Figma `[Panel, Settings nav]`; logically the **nav card is at the start** (right in AR), the panel at the end.
  - Company field rows read `[Business type, Business name]`; logically Business name → Business type (the 768 single column confirms the order of every row).
  - Notifications body reads `[Channels card, Notifications card]`; logically the **list is first** (736) and the Channels card is at the end (360). At 768 the list comes first, Channels below.
  - Help body reads `[Side, FAQ]`; logically FAQ (696) first, the side column (Contact + My tickets, 400) at the end. Article body: Article card (736) first, side (Related + Help Bar, 360) at the end.
  - Notifications tabs read `[Payments, Stock & expiry, Orders, All]`; logically All → Orders → Stock & expiry → Payments.
  - The Help popular row reads `[Adding a user, Overdue invoice, Adding a batch, Receiving a shipment, «الأكثر بحثًا:»]`; logically the label first, then Receiving a shipment → Adding a batch → Overdue invoice → Adding a user (EN confirms).
- Button order: primary rightmost in AR, last (right) in EN, overlay footers included. Every footer and page header on these pages already follows it.
- Widths: content 1120 at 1440, 656 at 768. Fixed widths only for the settings nav card (**264**), the Channels card (**360**), the Help side column (**400**), the Article side column (**360**) and the sheets (**400**).
- Copy is word for word «AR» / "EN". LRM marks are not part of the messages. Numbers through `formatMoney` / `formatPercent` / `formatNumber` inside `<bdi>`. Ids (PO-, SO-, RFQ-, INV-, B-, TCK-), phones, IBANs, emails and the invoice prefix LTR via `ltr()` or `<bdi dir="ltr">`.
- Data cells name `collection.field` or say "derived".
- **"Not wired"** = a target Figma can't link (cross-page, or not designed). The target given is a **proposal** and always an existing app route.
- Message keys ending `_proposed` hold copy for undesigned flows; the design chat confirms them.
- **Page pattern** (`docs/CODING_CONVENTIONS.md`): sections and tabs are sub-routes; overlays are client state mirrored in a query param; writes go through `src/app/api/actions/<module>/<action>/route.js` and run inside `withStoreLock`.
- **⚠ = Figma number ≠ seed.** Data wins; the seed value is given. Where the difference is **copy** inside a seed record (help articles, role lines, branch areas) the map proposes aligning the seed text to Figma (copy wins for copy; §5.2 decision 67).

**Wave 6 components** (all exist in code and in `design-sync.json` unless marked):

| Group | Components |
|---|---|
| Settings nav | `supply/section-nav.jsx` (`SectionNav` with `href` items; Sidebar Item ×5 in a card ≥ 1024, Field + Select "Section" below 1024) |
| Forms | `ui/field.jsx` + `ui/label.jsx` (Required=Yes shows «*»), `ui/input.jsx`, `ui/select.jsx` / `nabdi/responsive-select.jsx`, `nabdi/phone-input.jsx` (Input Group Type=Phone, «🇸🇦 +966»), `nabdi/currency-input.jsx` (auto-approve limit), `ui/textarea.jsx` (ticket problem) |
| Switch rows | `nabdi/choice-row.jsx` Control=Switch (+ `ui/switch.jsx`; the nested Switch is Dir=LTR in every Figma instance, WAVE0 §6 #17) |
| Lists | `supply/list-row.jsx` (`ListRow` / `ListRows`: icon tile 40 · text · trailing; Separators between rows) for roles, channels, notifications, contact, tickets, related articles. ⚠ `list-row.jsx` is missing from `design-sync.json` `local` (§6) |
| Tables | `nabdi/data-table.jsx` (Branches, Users), `nabdi/pager.jsx` (Users, 4 per page) |
| Channels | `supply/channel-rows.jsx` (Invite user, Notification settings, Ticket; never app-only). Needs an `inApp` row (always checked, disabled) for the Notification settings sheet (§5.1 F) |
| Help | `nabdi/filter-chip.jsx` (popular), `ui/accordion.jsx` (FAQ, item 1 open), `nabdi/help-bar.jsx` (Article), `ui/empty.jsx` (No results, notifications Empty), `ui/avatar.jsx` Type=Initials Size=xl (company logo) |
| Feedback | `notify.success(title, {description, action:{label:'تمام'}})` toasts (Tone=Success, `tick-circle`), `ui/alert.jsx` Info / Destructive, `ui/skeleton.jsx` Type=Card |

**Patterns to reuse:**

| Need | File |
|---|---|
| Sheet with fields + channel rows + info alert + footer | `providers/invite-sheet` (Wave 5), `invoices/send-sheet` |
| Equal-height side card with a `flex-1` spacer pinning a button to the bottom | `purchase-orders/po-detail.jsx` (Wave 3) |
| Tabs as sub-routes with Segmented tabs | `invoices/*`, `sales-orders/*` |
| Error row (Alert Destructive + Outline «جرّب مرة ثانية») + skeleton | every module's Error state |
| Toast with a dismiss-only «تمام» | Wave 5 §2.D #4 |

---

## 2. Settings (page `3:16`)

Sections on the page: **Main** `147:58`, **Overlays** `148:4558`, **States** `148:5067`.

**Routes** (exist as `ModulePlaceholder` pages; `/settings` already redirects to `/settings/company`):

| Route | Screen | Overlays / query |
|---|---|---|
| `/settings/company` | Company («بيانات المنشأة») | — |
| `/settings/branches` | Branches | `?branch=<branchId>` = whose modules card shows (default §2.2); `?sheet=branch_proposed` (Add branch, not designed) |
| `/settings/users` | Users & roles | `?invite=1` (Invite user sheet), `?page=` |
| `/settings/payment` | Payment & VAT | — |
| `/settings/assistant` | Assistant thresholds | — |

Module key `settings`. Only `role-admin` (`modules: "*"`) has it (`roles.json`); `settings` is in `BRANCH_LOCKED_ON`, so no branch switch hides it. Writes use `actionSession('settings')` → 403 `notAllowed` for other roles. A non-admin opening the URL: §5.3 Q15.

### 2.0 Frames and shared page top

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Company | `147:60` | `147:1261` | `151:6349` | `151:7659` |
| Branches | `147:2030` | `147:2657` | `151:8501` | `151:9439` |
| Users & roles | `147:3136` | `147:3846` | `151:10111` | `151:11137` |
| Payment & VAT | `147:4397` | `147:5100` | `151:11895` | `151:12798` |
| Assistant thresholds | `147:5663` | `147:6380` | `151:13463` | `151:14360` |
| Invite user sheet | `148:4560` | `148:4887` | `151:15020` | `151:18148` |
| Invite sent toast | `148:4752` | — | `151:16184` | — |
| Settings saved toast | `148:4831` | — | `151:17228` | — |
| Loading | `148:5069` | — | `151:19057` | — |
| Error | `148:5166` | — | `151:19777` | — |

**Shell (all frames):** Sidebar item «الإعدادات» active (`setting-2`, group «النظام»); the sidebar badges stay 6 · 3 · 2 · 5. Dashboard Header crumb «الرئيسية › الإعدادات › <section>» / "Home › Settings › <section>" (section = the nav label: «بيانات المنشأة» / "Company", «الفروع», «المستخدمون والصلاحيات», «الدفع والضريبة», «حدود المساعد الذكي»). The «الإعدادات» crumb links to Company (`147:60`) in every frame. Code: add the five `/settings/<section>` keys to `SUB_CRUMBS` in `nav-config.js` (lead file).

**Page Header Desktop** (same title and subtitle on every section):

| Element | DS → code | Icon | AR | EN | Link |
|---|---|---|---|---|---|
| Title | Page Header Desktop | — | الإعدادات | Settings | — |
| Subtitle | description | — | بيانات منشأتك وفروعك ومستخدميك، وطريقة الدفع والضريبة، وحدود المساعد الذكي. | Your business, branches and users, how you take payment and VAT, and the smart assistant’s limits. | — |
| Primary (Branches only) | Button Default, icon start | `add` | أضف فرع | Add branch | Not wired (no sheet designed). Proposal: `?sheet=branch_proposed` (§2.2 F) |
| Primary (Users only) | Button Default, icon start | `user-add` | ادعُ مستخدم | Invite a user | → Invite user sheet `148:4560` → `?invite=1` |

Company, Payment & VAT and Assistant thresholds have no header action (their Save sits at the panel's end).

**768:** Page Header Mobile. Branches shows one round primary Icon Button `add` (not wired); Users shows one round primary `user-add` → Invite sheet `148:4887` (aria `actions.inviteUser`). Under the header, a full-width **Field "Section"** (Label «القسم» / "Section", Select with the section label as value) replaces the nav card; in Figma it cycles to the next section (Company → Branches → Users → Payment → Assistant → Company). Code: `SectionNav` already renders it; selecting routes to the section.

**Settings body** (1440): `flex gap-6`, nav card **264** (Card p-3 gap-1, five Sidebar Items 238×40) at the logical start, panel **832** (`flex-col gap-6`) at the end. The nav card hugs its content (242 high); it does not stretch.

**Settings nav** (`SectionNav items`, logical top → bottom):

| key | Icon | AR | EN | href |
|---|---|---|---|---|
| company | `building-3` | بيانات المنشأة | Company | `/settings/company` |
| branches | `location` | الفروع | Branches | `/settings/branches` |
| users | `profile-2-user` | المستخدمون والصلاحيات | Users & roles | `/settings/users` |
| payment | `receipt-2` | الدفع والضريبة | Payment & VAT | `/settings/payment` |
| assistant | `magic-star` | حدود المساعد الذكي | Assistant thresholds | `/settings/assistant` |

All five are wired in Figma (Active = current section).

**Card anatomy** used by every panel card: Card p-6 gap-5 (Branches / Users list cards gap-4); Card header = Titles (Title + optional Caption muted, gap 0.5). Panel end: **Actions** row (`flex gap-3`, start-aligned in the 832 panel; logical order Outline «إلغاء» then Default «احفظ التغييرات»), on Company, Payment & VAT and Assistant thresholds only.

**Save behaviour (all form sections, proposal):** the form holds a draft of the stored values. **Cancel** resets the draft (no navigation; Figma can't link a frame to itself). **Save** posts the whole section, shows the Saved toast (§2.7) and `router.refresh()`. Field errors show on the Field (`aria-invalid`, Field description in destructive) and `notify.error(t(code))`. Save stays enabled (Figma shows no disabled state); a save with no change still succeeds (idempotent).

### 2.1 Company (`/settings/company`)

**Card «هوية المنشأة» / "Business identity"** (832×578), caption «تطلع على الفواتير وأوامر الشراء وفي دليل نبضي» / "Shown on invoices, purchase orders and in the Nabdi directory".

**Identity row** (`flex gap-4`, logical order): Avatar Type=Initials Size=xl 80 «صر» / "AR" → Titles (name Title «صيدلية الريحان الطبية» / "Al Rayhan Medical Pharmacy"; Caption «على نبضي من 1446 · 3 فروع» / "On Nabdi since 1446 · 3 branches") → Button Outline sm `gallery` «غيّر الشعار» / "Change logo" at the logical end.

| Element | Data | Notes |
|---|---|---|
| Avatar initials | ⚠ no field. Proposal `org.initials {ar:'صر', en:'AR'}` (decision 69) | the sidebar provider tile uses the same |
| Name | `org.name[locale]` | the stored value (not the unsaved draft) |
| Caption | `org.onNabdiSince` (1446) · `org.branches.length` (3, ICU plural) | — |
| «غيّر الشعار» | Not designed (no upload UI). Proposal: hidden file input behind the DS Button, image ≤ 1 MB PNG/JPG/SVG, stored `org.logo` (data URL in the mock store), shown in the Avatar (Type=Image) and the sidebar tile | **DS gap** §2.D #2 |

**Fields** (Field Size=default; two per row `grid-cols-2 gap-4` at 1440, one column at 768; logical order):

| # | Label AR / EN | Req | DS control | Figma value | Data | Validation (proposal) |
|---|---|---|---|---|---|---|
| 1 | اسم المنشأة / Business name | * | Input | صيدلية الريحان الطبية / Al Rayhan Medical Pharmacy | `org.name[locale]` | 2–80 chars → `nameInvalid` (exists). Edits the current locale only (Q7) |
| 2 | نوع المنشأة / Business type | * | Select | صيدلية / Pharmacy | `org.type {ar,en}` | one of `businessTypes_proposed` (pharmacy, hospital, clinic, medicalStore, careCenter, supplier) |
| 3 | السجل التجاري / Commercial registration | * | Input (LTR) | 1010563278 | `org.cr` ⚠ seed **1000000001** (decision 17 placeholder) | 10 digits → `crInvalid` |
| 4 | الرقم الضريبي / VAT number | * | Input (LTR) | 310563278900003 | `org.vatNo` ⚠ seed **300000000000001** | 15 digits, starts and ends with 3 → `vatNoInvalid`. Same field as Payment & VAT #1 (one value) |
| 5 | المدينة / City | — | Select | الرياض / Riyadh | `org.city {ar,en}` | one of `cities_proposed` |
| 6 | العنوان الوطني / National address | — | Input (LTR) + Field description = the address line | RHNA3251; description «حي النخيل، الرياض 12382» / "Al Nakheel, Riyadh 12382" | `org.nationalAddress`; description `org.address[locale]` (read-only) | 4 letters + 4 digits → `nationalAddressInvalid` |
| 7 | جوال التواصل / Contact mobile | — | Input Group Type=Phone (`nabdi/phone-input.jsx`, «🇸🇦 +966») | 55 418 7721 | `org.mobile` ⚠ seed **055 000 7721** (shown "55 000 7721") | Saudi mobile 5XXXXXXXX → `mobileInvalid` (exists). Also feeds `org.whatsapp`? No: separate field, not on screen (Q2 of §5.3 for the notifications number) |
| 8 | إيميل المشتريات / Purchasing email | — | Input (LTR) | purchasing@alrayhan-pharma.sa | `org.purchasingEmail` ⚠ seed `purchasing@alrayhan-pharma.example` | email → `emailInvalid` (exists) |

**Card «المستندات» / "Documents"** (Card p-6 gap-5; title only):

| Choice Row (Switch, at the logical end) | Figma | Data |
|---|---|---|
| «اطبع الشعار على الفواتير وأوامر الشراء» / "Print the logo on invoices and purchase orders" (no description) | On | `org.documents.printLogo` ✓ true. Read by the invoice / PO print pages (Wave 3/5 print routes) |
| «التاريخ الهجري أول، والميلادي تحته» / "Hijri date first, Gregorian below it"; description «على كل المستندات والتقارير» / "On every document and report" | On | `org.documents.hijriFirst` ✓ true. Proposal: `dateTwin()` keeps Hijri first regardless (app rule); the flag only affects printed documents and exports (Q in §5.3 Q6 note) |

**Actions:** «إلغاء» / "Cancel" (Outline), «احفظ التغييرات» / "Save changes" (Default). Not wired in Figma (same-frame). → `POST /api/actions/settings/company` → Saved toast with `toast.savedBody.company_proposed`.

**768** (`147:1261`): one column, order as the table; the identity row stays horizontal (titles fill).

### 2.2 Branches (`/settings/branches`)

**Card «فروعك» / "Your branches"** (832×344, gap-4), caption «قيمة المخزون بالتكلفة، المجموع 1,284,000 ر.س» / "Stock value at cost, SAR 1,284,000 in total" = Σ branch stock value (derived from live batches at cost, decision 12; ✓ 612,000 + 438,000 + 234,000 if the stock still sums so).

**Table** (Data Table, Header + 3 rows of 60, no pager), columns logical order:

| # | Header AR / EN | Cell (two lines = value + Caption muted) | Data |
|---|---|---|---|
| 1 | الفرع / Branch | «فرع النخيل» / caption «الرياض · حي النخيل»; EN "Al Nakheel" / "Riyadh" | `branch.shortName[locale]` / `branch.area[locale]`. ⚠ copy: seed area «الرياض · النخيل» (Figma adds «حي»); EN Figma shortened to "Riyadh" only for the fixed column (DESIGN_LOG). Proposal: seed area AR → «الرياض · حي النخيل» etc.; EN shows the seed's "Riyadh · Al Nakheel" (code columns aren't fixed) |
| 2 | المدير والمستخدمين / Manager and users | «ريم العتيبي» / «6 مستخدمين»; EN "Reem Al Otaibi" / "6 users" | manager = `users[branch.managerId].name`; count derived. ⚠ Figma 6 / 4 / 2; by home branch (`users.branchId`) the seed gives **7 / 4 / 1**, by access (`branchIds` incl. "all") **7 / 7 / 5**. Proposal: home branch (sums to 12 = the users card; Q5) |
| 3 | الوحدات / Modules | all on: «كل الوحدات شغالة» / «11 وحدة» (EN "All modules on" / "11 modules"); Al Malaz: «البيع على نبضي موقّف» / «9 من 11 وحدة» (EN "Selling on Nabdi off" / "9 of 11 modules") | derived from `branch.modules` over the 11 switchable modules (§2.9). First line = the first group that is off (`modules.offLine.<group>`), generic `modules.offCount_proposed` when 2+ groups are off |
| 4 | الحالة / Status | Badge Soft: main «الفرع الرئيسي» Primary / "Main branch"; «نشط» Success / "Active"; «شراء فقط» Warning / "Buying only" | derived: `isMain` → main; selling group off (`branch.sell === false`) → buyingOnly; buying group off → `sellingOnly_proposed` «بيع فقط» Warning; else active. (Seed `branch.status` agrees; derive, don't read) |
| 5 | قيمة المخزون / Stock value | «612,000 ر.س» / "SAR 612,000" (whole riyals) | derived Σ live batch qtyOnHand × cost in the branch |
| 6 | — | Icon Button Ghost sm `more` (aria `actions.more_proposed`) | menu not designed. Proposal: «وحدات الفرع» (`?branch=<id>`, scrolls to the modules card) · «عدّل الفرع» (`_proposed`, the branch sheet) |

Row click (proposal): selects the branch for the modules card (`?branch=<id>`), the row gets `aria-current`.

**768** (`147:2657`): columns Branch · Status · Stock value only (Manager and Modules hidden; ⋯ hidden too in Figma's text read; keep ⋯ for the menu).

**Card «وحدات فرع الملز» / "Al Malaz branch modules"** (832×414, gap-5), caption «شغّل أو وقّف أي وحدة لهالفرع بس» / "Turn any module on or off for this branch only". Title = `modules.title` with `{branch}` = `branch.shortName` («وحدات {branch}» / "{branch} modules").

Which branch: `?branch=` if given; otherwise (proposal, to match Figma) the first branch that has a module off, else the session branch (Q4).

| Choice Row (Switch) | Figma (Al Malaz) | Modules it switches (proposal, decision 61) | Seed |
|---|---|---|---|
| «السوق والشراء» / "Marketplace and buying"; «يطلب من المزوّدين ويستلم» / "Orders from providers and receives" | On | marketplace, rfq, compare, purchase-orders, receiving; sets `branch.buy` | `buy: true` ✓ |
| «البيع على نبضي» / "Selling on Nabdi"; «يعرض منتجاته ويستقبل طلبات بيع» / "Lists products and takes sales orders" | **Off** | listings, sales-orders; sets `branch.sell` | `sell:false`, `modules.listings:false`, `modules['sales-orders']:false` ✓ |
| «المساعد الذكي» / "Smart assistant"; «توصيات إعادة الطلب للفرع» / "Reorder recommendations for the branch" | On | assistant | ✓ (missing key = on) |
| invoices / reports / providers | not in Figma | three more rows `_proposed` (Q3): «الفواتير والمدفوعات», «التقارير», «المزوّدون» | — |

Then **Alert Info** (`info-circle`): «إيقاف وحدة ما يكسر شي» / "Turning a module off breaks nothing"; «الطلبات المفتوحة تكمل عادي، بس الفرع ما يقدر يبدأ طلب جديد في الوحدة الموقّفة.» / "Open orders carry on as normal; the branch just can’t start new ones in that module."

Switching saves at once (no Save button in Figma) → `POST /api/actions/settings/branch-modules` → Saved toast with `toast.savedBody.branches_proposed`; the row's Modules / Status cells update; if the switched branch is the session branch, the sidebar updates on refresh. The main branch can be switched like any other (proposal); `stock` and `settings` are never switches (§2.9).

**F. Add branch (not designed):** proposal = Sheet 400 like the Invite sheet: «اسم الفرع» Input (AR) + «اسم الفرع بالإنجليزي» Input, «الحي» Input, «المدينة» Select, «مدير الفرع» Select (active users), Switches «السوق والشراء» / «البيع على نبضي»; footer «إلغاء» / «أضف الفرع». All copy `_proposed`; **DS gap** §2.D #3 (no design). `POST /api/actions/settings/add-branch_proposed` → id `br-<slug>`, `isMain:false`, `modules:{}`.

### 2.3 Users & roles (`/settings/users`)

**Card «المستخدمون» / "Users"** (832×456, gap-4), caption «12 مستخدم في 3 فروع» / "12 users in 3 branches" (`users.length`, `org.branches.length`; ✓ seed 12 / 3; invited users count).

**Table** (Header + 4 rows of 60; page size **4**, Figma «عرض 1 إلى 4 من 12 مستخدم» / "Showing 1 to 4 of 12 users", Pagination 3 pages). Order = `users.json` order (✓ Reem, Saad, Nouf, Majed). Columns logical:

| # | Header AR / EN | Cell | Data |
|---|---|---|---|
| 1 | المستخدم / User | name / Caption title: «ريم العتيبي» / «مديرة المشتريات» | `user.name`, `user.title` (✓ all four). EN row 1 "Purchasing lead" ✓ seed |
| 2 | الفروع / Branches | «كل الفروع» / «3 فروع» ("All branches" / "3 branches") when `branchIds === 'all'`; two branches: «فرع النخيل» / «وفرع الملز» ("Al Nakheel" / "and Al Malaz"); one: «فرع العليا» / «فرع واحد» ("Al Olaya" / "1 branch") | `user.branchIds` → `org.branches[].shortName` |
| 3 | الدور / Role | role name / short line: «مدير النظام» / «كل الصلاحيات»; «مسؤول مخزون» / «استلام ومرتجعات وتشغيلات»; «محاسب» / «فواتير ومدفوعات وتقارير»; «مسؤول مبيعات» / «عروض وطلبات بيع». EN "Admin" / "All permissions", "Stock officer" / "Receiving and batches", "Accountant" / "Invoices and reports", "Sales officer" / "Listings and sales orders" | `roles[roleId].name`; short line from messages `users.roleShort.<roleId>` (⚠ not the seed `permissions`, which is the long line) |
| 4 | الحالة / Status | Badge Soft «نشط» Success / "Active"; «الدعوة معلّقة» Warning / "Invite pending" | `user.status` (`active` / `invited`); `inviteExpired_proposed` «انتهت الدعوة» Destructive when `inviteExpiresAt < today` (decision 62) |
| 5 | آخر دخول / Last sign-in | «اليوم 9:12 ص», «أمس 4:15 م», «ما دخل للحين»; EN on two lines "Today" / "9:12 AM", "Yesterday" / "4:15 PM", "Not yet" / "signed in" | `user.lastSignInAt` vs `settings.today` (✓ 09:12, 08:40, yesterday 16:15, null). Older: `lastSignIn.date_proposed` «{date}» (short Hijri) |
| 6 | — | Icon Button Ghost sm `more` | menu not designed. Proposal: «غيّر الدور» · «غيّر الفروع» (sheet `_proposed`), «أرسل الدعوة مرة ثانية» (invited only → `POST settings/resend-invite_proposed`), «وقّف الحساب» (`_proposed`; not for the current user) |

**768** (`147:3846`): columns User · Status · Last sign-in.

**Card «الأدوار» / "Roles"** (832×520, gap-5), caption «كل دور يشوف الوحدات اللي يحتاجها بس» / "Each role sees only the modules it needs". A list of 5 rows (78 high, p-3/0, gap 12, Separators between): icon tile 40 (primary soft) · Title (role name) + Body sm muted «<line> · <count>».

| Role (`roles.id`) | Icon | Title AR / EN | Line AR | Line EN | Users ✓ |
|---|---|---|---|---|---|
| role-admin | `crown-1` | مدير النظام / Admin | كل الصلاحيات، ويضيف فروع ومستخدمين · 1 مستخدم | Everything, including branches and users · 1 user | 1 |
| role-purchasing | `shopping-cart` | مسؤول مشتريات / Purchasing officer | طلبات تسعير وأوامر شراء حتى 20,000 ر.س · 3 مستخدمين | RFQs and purchase orders up to SAR 20,000 · 3 users | 3 |
| role-stock | `box` | مسؤول مخزون / Stock officer | استلام ومرتجعات وتشغيلات · 4 مستخدمين | Receiving, returns and batches · 4 users | 4 |
| role-sales | `shop` | مسؤول مبيعات / Sales officer | عروض وطلبات بيع · 2 مستخدمين | Listings and sales orders · 2 users | 2 |
| role-accountant | `receipt-2` | محاسب / Accountant | فواتير ومدفوعات وتقارير · 2 مستخدمين | Invoices, payments and reports · 2 users | 2 |

⚠ Copy: the seed `roles.permissions` differ slightly («كل الصلاحيات، ومعها الفروع والمستخدمين», «طلبات التسعير وأوامر الشراء لحد 20,000 ر.س», …; EN "Everything, incl. branches and users"). Proposal: the lines come from messages `roles.line.<roleId>` (amount = `role.poLimitHalalas` through `formatMoney`, whole riyals); the seed field stays for other screens. Rows aren't links (no role editor designed; Q in §5.3 Q17 note).

### 2.4 Payment & VAT (`/settings/payment`)

**Card «ضريبة القيمة المضافة» / "VAT"** (832×308):

| # | Element | DS | Figma | Data | Notes |
|---|---|---|---|---|---|
| 1 | «الرقم الضريبي» * / "VAT number" | Field + Input (LTR) | 310563278900003 | `org.vatNo` ⚠ seed placeholder | same value and validation as Company #4 |
| 2 | «نسبة الضريبة» * / "VAT rate" | Field + Input | «15%» (LRM-wrapped) | `org.vatRatePct` ✓ 15 | Proposal: **read-only** (`readOnly`, description `vatRateFixed_proposed`), the rate is statutory (Q6) |
| 3 | «أسعاري المعروضة تشمل الضريبة» / "My listed prices include VAT"; «لو مقفل، تنضاف 15% وقت الطلب» / "If off, 15% is added at checkout" | Choice Row Switch | **Off** | `org.paymentMethods.pricesIncludeVat` ✓ false | Used by new listings / SOs and Reports (decision 59: SO flag first, then org). Changing it never re-prices existing documents |
| 4 | «فواتير إلكترونية مع رمز QR» / "E-invoices with a QR code"; «حسب متطلبات الفوترة الإلكترونية» / "As e-invoicing rules require" | Choice Row Switch | On | `org.paymentMethods.eInvoiceQr` ✓ true | invoice print shows the QR when on |

At 768 the two Fields stack (VAT number first).

**Card «طرق الدفع اللي تقبلها من المشترين» / "Payment methods you accept from buyers"** (832×290), three Choice Rows (Switch):

| Row | Figma | Data |
|---|---|---|
| «تحويل بنكي» / "Bank transfer"; «للحساب اللي تحت» / "To the account below" | On | `org.paymentMethods.bankTransfer` ✓ |
| «بطاقة مدى أو بطاقة ائتمانية» / "mada or credit card"; «يوصلك المبلغ خلال يومين عمل» / "Funds arrive within 2 working days" | On | `org.paymentMethods.card` ✓; «يومين» = `cardSettlementDays` 2 ✓ |
| «آجل 30 يوم للمشترين الموثوقين» / "30-day terms for trusted buyers"; «حد أعلى 20,000 ر.س لكل مشتري» / "Up to SAR 20,000 per buyer" | On | ⚠ no boolean in the seed: add `org.paymentMethods.terms: true` (decision 69); `termsDays` 30 ✓, `termsLimitHalalas` 2,000,000 ✓ shown as text only (no input designed) |

At least one method must stay on → 400 `noPaymentMethod`. These are what **our** listings accept from buyers (Sales orders / Marketplace buyer side); turning terms off makes new SOs prepaid (proposal; no effect on existing SOs).

**Card «حساب التحصيل وترقيم الفواتير» / "Collection account and invoice numbers"** (832×252), two rows of two Fields (logical order):

| # | Label | Req | Figma | Data | Validation / note |
|---|---|---|---|---|---|
| 1 | «الآيبان» / "IBAN" | * | SA44 8000 0123 4567 8901 2345 | `org.bank.iban` ⚠ seed `SA00 0000 0000 0000 0000 0001` (decision 17) | `SA` + 22 digits (spaces ignored, stored grouped by 4) → `ibanInvalid`; no checksum (placeholders fail mod-97) |
| 2 | «اسم صاحب الحساب» / "Account holder" | * | صيدلية الريحان الطبية | `org.bank.holder[locale]` | 2–80 → `holderInvalid` |
| 3 | «بادئة الفاتورة» / "Invoice prefix" | — | «INV-1448-» (LRM) | `org.invoicePrefix` ✓ | Proposal: read-only; numbering is `allocateDocNoLocked('invoices','INV')` (decision 54) |
| 4 | «رقم الفاتورة الجاية» / "Next invoice number" | — | 0319 | derived next free number; ⚠ seed `org.nextInvoiceNo` **0320** (INV-0319 was backfilled for SO-065, decision 54) | read-only (Q6) |

Actions «إلغاء» / «احفظ التغييرات» → `POST /api/actions/settings/payment` → Saved toast (`toast.savedBody.payment_proposed`). Changing the IBAN updates `org.bank.payoutLabel` (last 4 digits) used by the Pay sheet.

### 2.5 Assistant thresholds (`/settings/assistant`)

**Alert Info** at the top of the panel (`info-circle`): «كيف يحسب المساعد الكمية اللي يعرضها» / "How the assistant works out what to list"; «الفائض = المخزون − (أيام التغطية × متوسط البيع اليومي) − مخزون الأمان. يعرض الفائض بحدود طلب السوق، والتشغيلات الأقرب انتهاءً أول.» / "Surplus = stock − (cover days × average daily sales) − safety stock. It lists the surplus up to market demand, earliest-expiring batches first." (= the engine doc in `src/lib/domain/assistant.js`.)

Fields: Field with Label + control + description (100 high), **three per row** at 1440 (`grid-cols-3 gap-4`, 250 each), one per row at 768. Figma uses a plain Input holding «30 يوم»; code: numeric Input inside an Input Group with an `InputGroupText` unit suffix (DS gap §2.D #4).

| Card | # | Label AR / EN | Value (Figma) | Description AR / EN | Data | Range (proposal) |
|---|---|---|---|---|---|---|
| «المخزون» / "Stock" | 1 | أيام التغطية المستهدفة / Target cover | 30 يوم / 30 days | كم يوم يكفيك المخزون / How many days your stock should last | `settings.thresholds.targetCoverDays` ✓ 30 | integer 1–365 |
| | 2 | مدة التوريد / Lead time | 3 أيام / 3 days | من الطلب لين يوصل / From order to arrival | `leadTimeDays` ✓ 3 | 0–90 |
| | 3 | مخزون الأمان / Safety stock | 7 أيام / 7 days | احتياط فوق التغطية / A buffer on top of cover | `safetyStockDays` ✓ 7 | 0–90 |
| «الانتهاء والأسعار» / "Expiry and prices" | 4 | نافذة قرب الانتهاء / Near-expiry window | 90 يوم / 90 days | قبلها يقترح عرض بخصم / Suggests a deal inside it | `nearExpiryWindowDays` ✓ 90 | 7–365 |
| | 5 | أقل هامش ربح / Minimum margin | 8% | ما يقترح سعر أقل منه / Never suggests a lower price | `minMarginPct` ✓ 8 | 0–100 |
| | 6 | أقصى خصم قرب الانتهاء / Maximum near-expiry discount | 25% | ولو فيه خسارة، تبان لك / Any loss is shown to you | `maxNearExpiryDiscountPct` ✓ 25 | 0–90 |
| «الموافقات» / "Approvals" | 7 | اعتمد أوامر الشراء تلقائيًا تحت / Auto-approve purchase orders under | 20,000 ر.س (Input Group Type=Currency, full width) | اللي فوقها تحتاج موافقة مدير النظام / Above this, an admin approves | `autoApprovePoUnderHalalas` ✓ 2,000,000 | ≥ 0, ≤ the approver role's `poLimitHalalas` (20,000) → `autoApproveAboveLimit` |
| | 8 | Choice Row Switch «خلّ المساعد يجهّز مسودات عروض لوحده» / "Let the assistant draft listings"; «ما تنعرض في السوق إلا بعد موافقتك» / "Nothing goes live without your OK" | On | `assistantDraftsListings` ✓ true | bool |
| | 9 | Choice Row Switch «نبهني لما تقرب تشغيلة من الانتهاء» / "Alert me when a batch nears expiry"; «بإشعار وإيميل ورسالة واتساب» / "By notification, email and WhatsApp" | On | `nearExpiryAlerts {inApp, email, whatsapp}` ✓ all true | one switch sets all three (the object stays for the notifications writer) |

Errors: any field out of range → 400 `thresholdInvalid` with `{field}`; shown on that Field.

Actions «إلغاء» / «احفظ التغييرات» → (wired in Figma) **Settings saved toast `148:4831`** → `POST /api/actions/settings/thresholds`. Effect (decision 68): thresholds are read live by Stock (`domain/stock.js` reorder/cover), Listings (price band 48), Marketplace, PO auto-approve, Reports; the stored recommendations are **not** recomputed (the toast says "the next recommendations").

Fields not on screen stay as stored: `approverUserId`, `secondApproverUserId`, `soReplyHours`, `listUndercutPct`, `dropPriceWithinDays`, `slowDays` (Reports).

### 2.6 Invite user sheet (`?invite=1`)

Sheet 400 at the logical end (left edge in AR, right edge in EN = `side="end"`, as every Supply sheet), p-6 gap-6. Header: Close Icon Button Ghost sm `nabdi-x` (→ Users `147:3136`), Title «ادعُ مستخدم» / "Invite a user", description «يوصله رابط يفعّل فيه حسابه ويختار كلمة المرور.» / "They get a link to activate their account and set a password."

Body (gap-4), logical order:

| # | Field | Req | DS | Figma sample | Saves to | Validation |
|---|---|---|---|---|---|---|
| 1 | «الاسم» / "Full name" | * | Input | لمى الشهري / Lama Al Shehri | `user.name {ar,en}` (both = typed text) | 2–60 → `nameInvalid` |
| 2 | «الجوال» / "Mobile" | * | Input (LTR; Figma uses Input, not the Phone group, same as the Providers invite) | 0561237788 | `user.mobile` | `05XXXXXXXX` → `mobileInvalid`; taken → 409 `userExists` |
| 3 | «الإيميل» / "Email" | * | Input (LTR) | lama@alrayhan-pharma.sa | `user.email` | email → `emailInvalid`; taken → 409 `userExists` |
| 4 | «الفرع» / "Branch" | * | Select | فرع العليا / Al Olaya branch | `user.branchId` + `branchIds:[id]`; option `allBranches_proposed` «كل الفروع» → `'all'` | `branchNotFound` (exists) |
| 5 | «الدور» / "Role" | * | Select (5 roles) | مسؤول مشتريات / Purchasing officer | `user.roleId` | `roleNotFound` |

Fields start empty in code (Figma shows a filled sample); placeholders `invite.placeholder.*_proposed`.

Label «وين نرسل الدعوة؟» / "Where should we send the invite?" then `ChannelRows` with `channels=[whatsapp, sms, email]` (no print), details = the typed mobile / email (empty → the row's detail is «—» and the row is disabled until typed). Defaults ✓ Figma: WhatsApp checked, SMS unchecked, Email checked. None checked → 400 `channelsInvalid`.

**Alert Info** (`info-circle`): «يشوف بس الوحدات اللي يسمح فيها دوره» / "They only see the modules their role allows"; body follows the chosen role: purchasing (designed) «مسؤول المشتريات يطلب أسعار ويصدر أوامر شراء حتى 20,000 ر.س. الرابط صالح 7 أيام.» / "A purchasing officer can request prices and issue purchase orders up to SAR 20,000. The link is valid for 7 days."; other roles `invite.roleNote.<roleId>_proposed`.

Footer (`flex gap-2`, two equal buttons): «إلغاء» / "Cancel" (Outline, → Users) · «أرسل الدعوة» / "Send invite" (Default) → `POST /api/actions/settings/invite-user` → Invite sent toast (1440 wired `148:4752`; 768 Figma returns to Users). On success the list refreshes: 13 users, the new row «الدعوة معلّقة».

### 2.7 Toasts (Tone=Success, `tick-circle`, Action Outline sm «تمام» / "OK" = dismiss)

| Toast | Frame | Title | Body | Background |
|---|---|---|---|---|
| Invite sent | `148:4752` / `151:16184` | «انرسلت الدعوة» / "Invite sent" | «وصلت للمى الشهري على واتساب والإيميل.» / "Sent to Lama Al Shehri by WhatsApp and email." → `toast.inviteSentBody` with `{name}` and `{channels}` (Intl.ListFormat over the channels that went, `sentVia`) | Users page |
| Settings saved | `148:4831` / `151:17228` | «انحفظت الإعدادات» / "Settings saved" | Assistant section (designed): «المساعد بيحسب توصياته الجاية بالحدود الجديدة.» / "The assistant will use the new limits for its next recommendations."; other sections `toast.savedBody.<section>_proposed` | Assistant thresholds |

Toasts sit bottom-left in AR, bottom-right in EN (Sonner `position` by dir, as in Waves 4–5).

### 2.8 States (1440 designed; 768 = same blocks stacked)

| State | Frame | Blocks | Copy |
|---|---|---|---|
| Loading | `148:5069` / EN `151:19057` | real page top + **real nav card** (Company active; it's static) + panel: Skeleton Type=Card 832×420 + 832×160 | aria `states.loading_proposed` «نحمّل الإعدادات…» |
| Error | `148:5166` / EN `151:19777` | page top + nav; panel: Error row (Alert Destructive `info-circle` fills + Button Outline `refresh` at the logical end, wired → Company) + Skeleton Card 832×420 | «ما قدرنا نحمّل الإعدادات» / "We couldn’t load the settings"; «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» / "Something went wrong with the connection. Try again, and contact support if it keeps happening."; button: Figma «حاول مرة ثانية» → shipped `actions.tryAgain` «جرّب مرة ثانية» (WAVE5 §5.4 #1) / "Try again" |

Each section route uses the same Loading / Error (the nav shows that section active). No Empty state (settings always exist).

### 2.9 Modular rules (brief §6 "Modular"; decision 61)

1. **Visibility** stays in `domain/visibility.js` `isModuleVisible(module, {branch, role})`: shown only if the branch has it on **and** the role allows it. Settings › Branches writes `branch.modules[key] = false` (on = key removed, as the seed does).
2. **What can be switched per branch (11):** assistant, marketplace, rfq, compare, purchase-orders, receiving, listings, sales-orders, invoices, reports, providers. Always on: dashboard, notifications, help (`ALWAYS_ON`). Never switchable: `settings` (already `BRANCH_LOCKED_ON`) and **`stock`** (add to `BRANCH_LOCKED_ON`: a branch always holds stock; this makes the Figma «11 وحدة» true). Malaz = 11 − listings − sales-orders = **9** ✓.
3. **Groups in the card** (Figma): buying (marketplace, rfq, compare, purchase-orders, receiving) ↔ `branch.buy`; selling (listings, sales-orders) ↔ `branch.sell`; assistant. A group switch writes all its keys and the flag together, so the existing checks keep working: `branchDoesNotSell` (listings, rfq incoming offers, assistant list cards: `b.sell`) and `branchDoesNotBuy` (market checkout `.buy`).
4. **Hiding never breaks a flow:** hidden modules disappear from the sidebar, tabs and links for that branch; their **open records keep working** (an accepted SO of Al Malaz can still ship, a pending PO can still be received). `actionSession(module)` checks the role only, on purpose (session.js comment). **New work** in a switched-off module for that branch is refused: creating a listing, an RFQ, a market checkout or a PO for the branch → 409 `branchDoesNotSell` / `branchDoesNotBuy` (existing) or the new generic `moduleOff` for assistant / invoices / reports / providers writes that create records (proposal).
5. **Role → module** (Users & roles card): `roles.modules` is the list; the Roles card shows it as text only. No role editor in v1. A user only sees modules in `role.modules ∩ branch modules`.
6. **Branch switcher:** the session branch (`settings.currentBranchId`) decides `hiddenModules`. When the current branch has a module off and the user stands on that module's page, the page still renders (no redirect), so a link from a notification or an order keeps working.
7. A notification row whose target module is hidden for the user's **role** is not listed; one hidden only for the **branch** is listed and still opens (rule 4) (decision 63).

### 2.D DS gaps (Settings)

1. **Settings section nav** is a local pattern (`supply/section-nav.jsx`, WAVE0 §6 #16); keep it.
2. **Logo upload («غيّر الشعار»)**: no DS file picker / upload state. Compose a DS Button that opens a visually hidden file input; report it.
3. **Add branch** sheet is not designed (header button unwired); also the branch / user row ⋯ menus, the role editor and the users "edit" sheet.
4. **Number input with a unit** («30 يوم», «8%»): Figma puts the unit inside the Input text. Code: Input Group + `InputGroupText` suffix (no DS variant "Input with unit"); the % fields LRM-wrap the sign.
5. **Read-only Input** (VAT rate, prefix, next number): DS Input has disabled, no read-only look; use `readOnly` + muted background (`data-[disabled]` styling) and say so.
6. **Choice Row nested Switch** Dir=LTR in AR (WAVE0 §6 #17): Radix under `dir=rtl` handles it.
7. **Invite mobile** is a plain Input while Company's mobile is the Phone Input Group (consistency, report only).
8. **Status column `⋯`** and the Users / Branches tables use fixed-width Table Row columns in Figma (two-line cells); code uses the flexible Data Table with two-line cells.

### 2.C Copy-rule and consistency problems (Settings), report only

| # | Where | Problem | Proposal |
|---|---|---|---|
| 1 | Error state | «حاول مرة ثانية» vs shipped «جرّب مرة ثانية» | keep «جرّب مرة ثانية» |
| 2 | Branches cell 2 | «6 مستخدمين» etc. can't be derived (seed 7/4/1) | derived (Q5) |
| 3 | Roles card / Users role cell | lines differ from `roles.permissions` | messages per role id (§2.3) |
| 4 | Branch area | «الرياض · حي النخيل» vs seed «الرياض · النخيل»; EN "Riyadh" only | align the seed AR to Figma; EN shows the full area |
| 5 | Company / Payment | CR, VAT, IBAN, mobile, email, next number | data wins (decision 17, 54) |
| 6 | Users row 4 EN | "Not yet / signed in" split over two lines because of the fixed column | keep Figma's words; render them as value + caption lines like the other two-line cells |
| 7 | Invite toast | «وصلت للمى…» builds from «ل{name}», fine for any name | — |
| 8 | Header crumb | «الإعدادات» crumb links to Company from every section | as Figma |
| 9 | Sidebar user role | `nav-config.js` `DEMO_USER.role.en` "Procurement manager" vs Users table "Purchasing lead" (seed title) | the shell already reads `user.title` from the session; drop the demo constant |

Checked and fine: Saudi register («شغّل أو وقّف», «لهالفرع بس», «ما دخل للحين», «خلّ المساعد يجهّز»), no «تم», Outline secondaries only (Ghost only icon-only ⋯ / Close), no gold, Latin digits, «تشغيلة» in the thresholds switch and Help.

### 2.M Messages (`messages/{ar,en}/settings.json`, both `{}` today)

Word for word from Figma; `_proposed` = undesigned. Arabic plurals use `one / two / few / many / other` (ICU, `ar`); EN `one / other`. Amounts arrive pre-formatted (`{amount}` from `formatMoney`, whole riyals here), times from `formatTime` («9:12 ص» / "9:12 AM").

**AR**

```json
{
  "title": "الإعدادات",
  "subtitle": "بيانات منشأتك وفروعك ومستخدميك، وطريقة الدفع والضريبة، وحدود المساعد الذكي.",
  "crumbs": { "home": "الرئيسية", "settings": "الإعدادات" },
  "nav": {
    "label_proposed": "أقسام الإعدادات",
    "section": "القسم",
    "company": "بيانات المنشأة",
    "branches": "الفروع",
    "users": "المستخدمون والصلاحيات",
    "payment": "الدفع والضريبة",
    "assistant": "حدود المساعد الذكي"
  },
  "actions": {
    "save": "احفظ التغييرات",
    "cancel": "إلغاء",
    "addBranch": "أضف فرع",
    "inviteUser": "ادعُ مستخدم",
    "changeLogo": "غيّر الشعار",
    "sendInvite": "أرسل الدعوة",
    "ok": "تمام",
    "tryAgain": "جرّب مرة ثانية",
    "close_proposed": "إغلاق",
    "more_proposed": "خيارات أكثر",
    "branchModules_proposed": "وحدات الفرع",
    "editBranch_proposed": "عدّل الفرع",
    "changeRole_proposed": "غيّر الدور",
    "changeBranches_proposed": "غيّر الفروع",
    "resendInvite_proposed": "أرسل الدعوة مرة ثانية",
    "deactivateUser_proposed": "وقّف الحساب",
    "addBranchConfirm_proposed": "أضف الفرع"
  },
  "company": {
    "title": "هوية المنشأة",
    "description": "تطلع على الفواتير وأوامر الشراء وفي دليل نبضي",
    "onNabdi": "على نبضي من {year} · {count, plural, one {فرع واحد} two {فرعين} few {# فروع} many {# فرع} other {# فرع}}",
    "logoAlt_proposed": "شعار {name}",
    "logoHint_proposed": "صورة PNG أو JPG أو SVG، أقل من 1 ميغا",
    "fields": {
      "businessName": "اسم المنشأة",
      "businessType": "نوع المنشأة",
      "cr": "السجل التجاري",
      "vatNo": "الرقم الضريبي",
      "city": "المدينة",
      "nationalAddress": "العنوان الوطني",
      "contactMobile": "جوال التواصل",
      "purchasingEmail": "إيميل المشتريات"
    },
    "businessTypes_proposed": {
      "pharmacy": "صيدلية",
      "hospital": "مستشفى",
      "clinic": "مستوصف",
      "medicalStore": "مستودع طبي",
      "careCenter": "مركز رعاية",
      "supplier": "مورّد مستلزمات طبية"
    },
    "cities_proposed": {
      "riyadh": "الرياض",
      "jeddah": "جدة",
      "makkah": "مكة",
      "madinah": "المدينة المنورة",
      "dammam": "الدمام",
      "khobar": "الخبر",
      "qassim": "القصيم",
      "abha": "أبها",
      "tabuk": "تبوك",
      "hail": "حائل"
    },
    "documents": {
      "title": "المستندات",
      "printLogo": "اطبع الشعار على الفواتير وأوامر الشراء",
      "hijriFirst": "التاريخ الهجري أول، والميلادي تحته",
      "hijriFirstHint": "على كل المستندات والتقارير"
    }
  },
  "branches": {
    "title": "فروعك",
    "description": "قيمة المخزون بالتكلفة، المجموع {amount}",
    "cols": {
      "branch": "الفرع",
      "managerUsers": "المدير والمستخدمين",
      "modules": "الوحدات",
      "status": "الحالة",
      "stockValue": "قيمة المخزون"
    },
    "users": "{count, plural, one {# مستخدم} two {# مستخدمين} few {# مستخدمين} many {# مستخدم} other {# مستخدم}}",
    "status": {
      "main": "الفرع الرئيسي",
      "active": "نشط",
      "buyingOnly": "شراء فقط",
      "sellingOnly_proposed": "بيع فقط"
    },
    "modules": {
      "allOn": "كل الوحدات شغالة",
      "count": "{count} وحدة",
      "onOf": "{on} من {total} وحدة",
      "offLine": {
        "selling": "البيع على نبضي موقّف",
        "buying_proposed": "السوق والشراء موقّف",
        "assistant_proposed": "المساعد الذكي موقّف",
        "other_proposed": "{module} موقّفة"
      },
      "offCount_proposed": "{count, plural, one {وحدة موقّفة} two {وحدتين موقّفة} few {# وحدات موقّفة} many {# وحدة موقّفة} other {# وحدة موقّفة}}"
    },
    "modulesCard": {
      "title": "وحدات {branch}",
      "description": "شغّل أو وقّف أي وحدة لهالفرع بس",
      "buying": "السوق والشراء",
      "buyingHint": "يطلب من المزوّدين ويستلم",
      "selling": "البيع على نبضي",
      "sellingHint": "يعرض منتجاته ويستقبل طلبات بيع",
      "assistant": "المساعد الذكي",
      "assistantHint": "توصيات إعادة الطلب للفرع",
      "invoices_proposed": "الفواتير والمدفوعات",
      "invoicesHint_proposed": "فواتير الفرع ومدفوعاته",
      "reports_proposed": "التقارير",
      "reportsHint_proposed": "الأرباح وعمر المخزون وخسائر الانتهاء",
      "providers_proposed": "المزوّدون",
      "providersHint_proposed": "المزوّدين والمشترين ودليل نبضي",
      "alertTitle": "إيقاف وحدة ما يكسر شي",
      "alertBody": "الطلبات المفتوحة تكمل عادي، بس الفرع ما يقدر يبدأ طلب جديد في الوحدة الموقّفة."
    },
    "sheet_proposed": {
      "title": "أضف فرع",
      "description": "الفرع الجديد يبدأ وكل وحداته شغالة، وتقدر توقّف اللي ما يحتاجه.",
      "nameAr": "اسم الفرع",
      "nameEn": "اسم الفرع بالإنجليزي",
      "district": "الحي",
      "city": "المدينة",
      "manager": "مدير الفرع"
    }
  },
  "users": {
    "title": "المستخدمون",
    "description": "{users, plural, one {# مستخدم} two {# مستخدمين} few {# مستخدمين} many {# مستخدم} other {# مستخدم}} في {branches, plural, one {فرع واحد} two {فرعين} few {# فروع} many {# فرع} other {# فرع}}",
    "cols": {
      "user": "المستخدم",
      "branches": "الفروع",
      "role": "الدور",
      "status": "الحالة",
      "lastSignIn": "آخر دخول"
    },
    "branchesAll": "كل الفروع",
    "branchesCount": "{count, plural, one {فرع واحد} two {فرعين} few {# فروع} many {# فرع} other {# فرع}}",
    "branchesAnd": "و{branch}",
    "roleShort": {
      "role-admin": "كل الصلاحيات",
      "role-purchasing_proposed": "طلبات تسعير وأوامر شراء",
      "role-stock": "استلام ومرتجعات وتشغيلات",
      "role-sales": "عروض وطلبات بيع",
      "role-accountant": "فواتير ومدفوعات وتقارير"
    },
    "status": {
      "active": "نشط",
      "invited": "الدعوة معلّقة",
      "inviteExpired_proposed": "انتهت الدعوة",
      "inactive_proposed": "موقّف"
    },
    "lastSignIn": {
      "today": "اليوم {time}",
      "yesterday": "أمس {time}",
      "never": "ما دخل للحين",
      "date_proposed": "{date}"
    },
    "pager": {
      "showing": "عرض {from} إلى {to} من {total, plural, one {# مستخدم} two {# مستخدمين} few {# مستخدمين} many {# مستخدم} other {# مستخدم}}",
      "previous": "السابق",
      "next": "التالي"
    }
  },
  "roles": {
    "title": "الأدوار",
    "description": "كل دور يشوف الوحدات اللي يحتاجها بس",
    "count": "{count, plural, one {# مستخدم} two {# مستخدمين} few {# مستخدمين} many {# مستخدم} other {# مستخدم}}",
    "lineWithCount": "{line} · {count}",
    "line": {
      "role-admin": "كل الصلاحيات، ويضيف فروع ومستخدمين",
      "role-purchasing": "طلبات تسعير وأوامر شراء حتى {limit}",
      "role-stock": "استلام ومرتجعات وتشغيلات",
      "role-sales": "عروض وطلبات بيع",
      "role-accountant": "فواتير ومدفوعات وتقارير"
    }
  },
  "payment": {
    "vat": {
      "title": "ضريبة القيمة المضافة",
      "vatNo": "الرقم الضريبي",
      "vatRate": "نسبة الضريبة",
      "vatRateFixed_proposed": "النسبة النظامية، ما تتغيّر من هنا",
      "pricesIncludeVat": "أسعاري المعروضة تشمل الضريبة",
      "pricesIncludeVatHint": "لو مقفل، تنضاف {rate} وقت الطلب",
      "eInvoiceQr": "فواتير إلكترونية مع رمز QR",
      "eInvoiceQrHint": "حسب متطلبات الفوترة الإلكترونية"
    },
    "methods": {
      "title": "طرق الدفع اللي تقبلها من المشترين",
      "bankTransfer": "تحويل بنكي",
      "bankTransferHint": "للحساب اللي تحت",
      "card": "بطاقة مدى أو بطاقة ائتمانية",
      "cardHint": "يوصلك المبلغ خلال يومين عمل",
      "terms": "آجل {days} يوم للمشترين الموثوقين",
      "termsHint": "حد أعلى {amount} لكل مشتري"
    },
    "account": {
      "title": "حساب التحصيل وترقيم الفواتير",
      "iban": "الآيبان",
      "holder": "اسم صاحب الحساب",
      "invoicePrefix": "بادئة الفاتورة",
      "nextInvoiceNo": "رقم الفاتورة الجاية",
      "autoNumberHint_proposed": "يتحدّث تلقائيًا مع كل فاتورة"
    }
  },
  "assistant": {
    "formulaTitle": "كيف يحسب المساعد الكمية اللي يعرضها",
    "formulaBody": "الفائض = المخزون − (أيام التغطية × متوسط البيع اليومي) − مخزون الأمان. يعرض الفائض بحدود طلب السوق، والتشغيلات الأقرب انتهاءً أول.",
    "days": "{count, plural, one {يوم} two {يومين} few {أيام} many {يوم} other {يوم}}",
    "stock": {
      "title": "المخزون",
      "targetCover": "أيام التغطية المستهدفة",
      "targetCoverHint": "كم يوم يكفيك المخزون",
      "leadTime": "مدة التوريد",
      "leadTimeHint": "من الطلب لين يوصل",
      "safetyStock": "مخزون الأمان",
      "safetyStockHint": "احتياط فوق التغطية"
    },
    "expiry": {
      "title": "الانتهاء والأسعار",
      "window": "نافذة قرب الانتهاء",
      "windowHint": "قبلها يقترح عرض بخصم",
      "minMargin": "أقل هامش ربح",
      "minMarginHint": "ما يقترح سعر أقل منه",
      "maxDiscount": "أقصى خصم قرب الانتهاء",
      "maxDiscountHint": "ولو فيه خسارة، تبان لك"
    },
    "approvals": {
      "title": "الموافقات",
      "autoApprove": "اعتمد أوامر الشراء تلقائيًا تحت",
      "autoApproveHint": "اللي فوقها تحتاج موافقة مدير النظام",
      "draftListings": "خلّ المساعد يجهّز مسودات عروض لوحده",
      "draftListingsHint": "ما تنعرض في السوق إلا بعد موافقتك",
      "expiryAlerts": "نبهني لما تقرب تشغيلة من الانتهاء",
      "expiryAlertsHint": "بإشعار وإيميل ورسالة واتساب"
    }
  },
  "invite": {
    "title": "ادعُ مستخدم",
    "description": "يوصله رابط يفعّل فيه حسابه ويختار كلمة المرور.",
    "fields": {
      "name": "الاسم",
      "mobile": "الجوال",
      "email": "الإيميل",
      "branch": "الفرع",
      "role": "الدور"
    },
    "placeholder": {
      "name_proposed": "مثلًا: لمى الشهري",
      "mobile_proposed": "05XXXXXXXX",
      "email_proposed": "name@example.com",
      "branch_proposed": "اختر الفرع",
      "role_proposed": "اختر الدور"
    },
    "allBranches_proposed": "كل الفروع",
    "channelsLegend": "وين نرسل الدعوة؟",
    "alertTitle": "يشوف بس الوحدات اللي يسمح فيها دوره",
    "roleNote": {
      "role-purchasing": "مسؤول المشتريات يطلب أسعار ويصدر أوامر شراء حتى {limit}. الرابط صالح 7 أيام.",
      "role-admin_proposed": "مدير النظام يشوف كل الوحدات ويضيف فروع ومستخدمين. الرابط صالح 7 أيام.",
      "role-stock_proposed": "مسؤول المخزون يستلم الشحنات ويسجّل المرتجعات والتشغيلات. الرابط صالح 7 أيام.",
      "role-sales_proposed": "مسؤول المبيعات يعرض المنتجات ويتابع طلبات البيع. الرابط صالح 7 أيام.",
      "role-accountant_proposed": "المحاسب يتابع الفواتير والمدفوعات والتقارير. الرابط صالح 7 أيام."
    }
  },
  "channels": {
    "whatsapp": "واتساب",
    "sms": "رسالة SMS",
    "email": "الإيميل"
  },
  "toast": {
    "inviteSentTitle": "انرسلت الدعوة",
    "inviteSentBody": "وصلت ل{name} على {channels}.",
    "savedTitle": "انحفظت الإعدادات",
    "savedBody": {
      "assistant": "المساعد بيحسب توصياته الجاية بالحدود الجديدة.",
      "company_proposed": "البيانات الجديدة تطلع في الفواتير وأوامر الشراء الجاية.",
      "branches_proposed": "وحدات {branch} تغيّرت، والطلبات المفتوحة تكمل عادي.",
      "payment_proposed": "طرق الدفع والحساب الجديد تطلع في الفواتير الجاية.",
      "branchAdded_proposed": "انضاف {branch}، وكل وحداته شغالة."
    }
  },
  "states": {
    "loading_proposed": "نحمّل الإعدادات…",
    "errorTitle": "ما قدرنا نحمّل الإعدادات",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.",
    "noAccessTitle_proposed": "الإعدادات لمدير النظام بس",
    "noAccessBody_proposed": "كلّم مدير النظام لو تبي تغيّر شي في بيانات المنشأة أو الفروع أو المستخدمين."
  }
}
```

**EN**

```json
{
  "title": "Settings",
  "subtitle": "Your business, branches and users, how you take payment and VAT, and the smart assistant’s limits.",
  "crumbs": { "home": "Home", "settings": "Settings" },
  "nav": {
    "label_proposed": "Settings sections",
    "section": "Section",
    "company": "Company",
    "branches": "Branches",
    "users": "Users & roles",
    "payment": "Payment & VAT",
    "assistant": "Assistant thresholds"
  },
  "actions": {
    "save": "Save changes",
    "cancel": "Cancel",
    "addBranch": "Add branch",
    "inviteUser": "Invite a user",
    "changeLogo": "Change logo",
    "sendInvite": "Send invite",
    "ok": "OK",
    "tryAgain": "Try again",
    "close_proposed": "Close",
    "more_proposed": "More options",
    "branchModules_proposed": "Branch modules",
    "editBranch_proposed": "Edit branch",
    "changeRole_proposed": "Change role",
    "changeBranches_proposed": "Change branches",
    "resendInvite_proposed": "Send the invite again",
    "deactivateUser_proposed": "Deactivate account",
    "addBranchConfirm_proposed": "Add branch"
  },
  "company": {
    "title": "Business identity",
    "description": "Shown on invoices, purchase orders and in the Nabdi directory",
    "onNabdi": "On Nabdi since {year} · {count, plural, one {# branch} other {# branches}}",
    "logoAlt_proposed": "{name} logo",
    "logoHint_proposed": "PNG, JPG or SVG, under 1 MB",
    "fields": {
      "businessName": "Business name",
      "businessType": "Business type",
      "cr": "Commercial registration",
      "vatNo": "VAT number",
      "city": "City",
      "nationalAddress": "National address",
      "contactMobile": "Contact mobile",
      "purchasingEmail": "Purchasing email"
    },
    "businessTypes_proposed": {
      "pharmacy": "Pharmacy",
      "hospital": "Hospital",
      "clinic": "Clinic",
      "medicalStore": "Medical store",
      "careCenter": "Care center",
      "supplier": "Medical supplies provider"
    },
    "cities_proposed": {
      "riyadh": "Riyadh",
      "jeddah": "Jeddah",
      "makkah": "Makkah",
      "madinah": "Madinah",
      "dammam": "Dammam",
      "khobar": "Al Khobar",
      "qassim": "Qassim",
      "abha": "Abha",
      "tabuk": "Tabuk",
      "hail": "Hail"
    },
    "documents": {
      "title": "Documents",
      "printLogo": "Print the logo on invoices and purchase orders",
      "hijriFirst": "Hijri date first, Gregorian below it",
      "hijriFirstHint": "On every document and report"
    }
  },
  "branches": {
    "title": "Your branches",
    "description": "Stock value at cost, {amount} in total",
    "cols": {
      "branch": "Branch",
      "managerUsers": "Manager and users",
      "modules": "Modules",
      "status": "Status",
      "stockValue": "Stock value"
    },
    "users": "{count, plural, one {# user} other {# users}}",
    "status": {
      "main": "Main branch",
      "active": "Active",
      "buyingOnly": "Buying only",
      "sellingOnly_proposed": "Selling only"
    },
    "modules": {
      "allOn": "All modules on",
      "count": "{count} modules",
      "onOf": "{on} of {total} modules",
      "offLine": {
        "selling": "Selling on Nabdi off",
        "buying_proposed": "Marketplace and buying off",
        "assistant_proposed": "Smart assistant off",
        "other_proposed": "{module} off"
      },
      "offCount_proposed": "{count, plural, one {# module off} other {# modules off}}"
    },
    "modulesCard": {
      "title": "{branch} modules",
      "description": "Turn any module on or off for this branch only",
      "buying": "Marketplace and buying",
      "buyingHint": "Orders from providers and receives",
      "selling": "Selling on Nabdi",
      "sellingHint": "Lists products and takes sales orders",
      "assistant": "Smart assistant",
      "assistantHint": "Reorder recommendations for the branch",
      "invoices_proposed": "Invoices & payments",
      "invoicesHint_proposed": "The branch’s invoices and payments",
      "reports_proposed": "Reports",
      "reportsHint_proposed": "Profit, stock age and expiry losses",
      "providers_proposed": "Providers",
      "providersHint_proposed": "Suppliers, buyers and the Nabdi directory",
      "alertTitle": "Turning a module off breaks nothing",
      "alertBody": "Open orders carry on as normal; the branch just can’t start new ones in that module."
    },
    "sheet_proposed": {
      "title": "Add branch",
      "description": "A new branch starts with every module on; turn off what it doesn’t need.",
      "nameAr": "Branch name (Arabic)",
      "nameEn": "Branch name (English)",
      "district": "District",
      "city": "City",
      "manager": "Branch manager"
    }
  },
  "users": {
    "title": "Users",
    "description": "{users, plural, one {# user} other {# users}} in {branches, plural, one {# branch} other {# branches}}",
    "cols": {
      "user": "User",
      "branches": "Branches",
      "role": "Role",
      "status": "Status",
      "lastSignIn": "Last sign-in"
    },
    "branchesAll": "All branches",
    "branchesCount": "{count, plural, one {# branch} other {# branches}}",
    "branchesAnd": "and {branch}",
    "roleShort": {
      "role-admin": "All permissions",
      "role-purchasing_proposed": "RFQs and purchase orders",
      "role-stock": "Receiving and batches",
      "role-sales": "Listings and sales orders",
      "role-accountant": "Invoices and reports"
    },
    "status": {
      "active": "Active",
      "invited": "Invite pending",
      "inviteExpired_proposed": "Invite expired",
      "inactive_proposed": "Deactivated"
    },
    "lastSignIn": {
      "today": "Today",
      "yesterday": "Yesterday",
      "time": "{time}",
      "never": "Not yet",
      "neverLine2": "signed in",
      "date_proposed": "{date}"
    },
    "pager": {
      "showing": "Showing {from} to {to} of {total, plural, one {# user} other {# users}}",
      "previous": "Previous",
      "next": "Next"
    }
  },
  "roles": {
    "title": "Roles",
    "description": "Each role sees only the modules it needs",
    "count": "{count, plural, one {# user} other {# users}}",
    "lineWithCount": "{line} · {count}",
    "line": {
      "role-admin": "Everything, including branches and users",
      "role-purchasing": "RFQs and purchase orders up to {limit}",
      "role-stock": "Receiving, returns and batches",
      "role-sales": "Listings and sales orders",
      "role-accountant": "Invoices, payments and reports"
    }
  },
  "payment": {
    "vat": {
      "title": "VAT",
      "vatNo": "VAT number",
      "vatRate": "VAT rate",
      "vatRateFixed_proposed": "The statutory rate; it can’t be changed here",
      "pricesIncludeVat": "My listed prices include VAT",
      "pricesIncludeVatHint": "If off, {rate} is added at checkout",
      "eInvoiceQr": "E-invoices with a QR code",
      "eInvoiceQrHint": "As e-invoicing rules require"
    },
    "methods": {
      "title": "Payment methods you accept from buyers",
      "bankTransfer": "Bank transfer",
      "bankTransferHint": "To the account below",
      "card": "mada or credit card",
      "cardHint": "Funds arrive within 2 working days",
      "terms": "{days}-day terms for trusted buyers",
      "termsHint": "Up to {amount} per buyer"
    },
    "account": {
      "title": "Collection account and invoice numbers",
      "iban": "IBAN",
      "holder": "Account holder",
      "invoicePrefix": "Invoice prefix",
      "nextInvoiceNo": "Next invoice number",
      "autoNumberHint_proposed": "Updates automatically with every invoice"
    }
  },
  "assistant": {
    "formulaTitle": "How the assistant works out what to list",
    "formulaBody": "Surplus = stock − (cover days × average daily sales) − safety stock. It lists the surplus up to market demand, earliest-expiring batches first.",
    "days": "{count, plural, one {day} other {days}}",
    "stock": {
      "title": "Stock",
      "targetCover": "Target cover",
      "targetCoverHint": "How many days your stock should last",
      "leadTime": "Lead time",
      "leadTimeHint": "From order to arrival",
      "safetyStock": "Safety stock",
      "safetyStockHint": "A buffer on top of cover"
    },
    "expiry": {
      "title": "Expiry and prices",
      "window": "Near-expiry window",
      "windowHint": "Suggests a deal inside it",
      "minMargin": "Minimum margin",
      "minMarginHint": "Never suggests a lower price",
      "maxDiscount": "Maximum near-expiry discount",
      "maxDiscountHint": "Any loss is shown to you"
    },
    "approvals": {
      "title": "Approvals",
      "autoApprove": "Auto-approve purchase orders under",
      "autoApproveHint": "Above this, an admin approves",
      "draftListings": "Let the assistant draft listings",
      "draftListingsHint": "Nothing goes live without your OK",
      "expiryAlerts": "Alert me when a batch nears expiry",
      "expiryAlertsHint": "By notification, email and WhatsApp"
    }
  },
  "invite": {
    "title": "Invite a user",
    "description": "They get a link to activate their account and set a password.",
    "fields": {
      "name": "Full name",
      "mobile": "Mobile",
      "email": "Email",
      "branch": "Branch",
      "role": "Role"
    },
    "placeholder": {
      "name_proposed": "e.g. Lama Al Shehri",
      "mobile_proposed": "05XXXXXXXX",
      "email_proposed": "name@example.com",
      "branch_proposed": "Choose a branch",
      "role_proposed": "Choose a role"
    },
    "allBranches_proposed": "All branches",
    "channelsLegend": "Where should we send the invite?",
    "alertTitle": "They only see the modules their role allows",
    "roleNote": {
      "role-purchasing": "A purchasing officer can request prices and issue purchase orders up to {limit}. The link is valid for 7 days.",
      "role-admin_proposed": "An admin sees every module and adds branches and users. The link is valid for 7 days.",
      "role-stock_proposed": "A stock officer receives shipments and records returns and batches. The link is valid for 7 days.",
      "role-sales_proposed": "A sales officer lists products and handles sales orders. The link is valid for 7 days.",
      "role-accountant_proposed": "An accountant handles invoices, payments and reports. The link is valid for 7 days."
    }
  },
  "channels": {
    "whatsapp": "WhatsApp",
    "sms": "SMS",
    "email": "email"
  },
  "toast": {
    "inviteSentTitle": "Invite sent",
    "inviteSentBody": "Sent to {name} by {channels}.",
    "savedTitle": "Settings saved",
    "savedBody": {
      "assistant": "The assistant will use the new limits for its next recommendations.",
      "company_proposed": "The new details appear on your next invoices and purchase orders.",
      "branches_proposed": "{branch}’s modules changed; open orders carry on as normal.",
      "payment_proposed": "The payment methods and account appear on your next invoices.",
      "branchAdded_proposed": "{branch} added, with every module on."
    }
  },
  "states": {
    "loading_proposed": "Loading settings…",
    "errorTitle": "We couldn’t load the settings",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening.",
    "noAccessTitle_proposed": "Settings are for admins only",
    "noAccessBody_proposed": "Ask your admin if you need to change the company, branches or users."
  }
}
```

Notes: EN `lastSignIn` is split into two lines in Figma ("Today" / "9:12 AM", "Not yet" / "signed in"), AR is one line («اليوم 9:12 ص»): the AR keys `today` / `yesterday` carry `{time}`, the EN keys are the first line and `time` the second; render AR as one line. The `days` unit key is the Input Group suffix («30 يوم», «3 أيام», «7 أيام»). `channels.*` here are the in-sentence forms for the invite toast (AR «واتساب والإيميل» via `Intl.ListFormat('ar', {type:'conjunction'})`); the channel **rows** keep their labels in `supply/channel-rows.jsx`. `{limit}` / `{amount}` = `formatMoney(…, {whole:true})` («20,000 ر.س» / "SAR 20,000"); `{rate}` = «15%» via `formatPercent`.

### 2.X Contracts (Settings)

All writes: `actionSession('settings')` (admin only, else 403 `notAllowed`), inside `withStoreLock`, return the saved record. Reads: server components call `src/lib/server/settings.js` (builder-owned) over `readCollection`.

| Action route | Body | Writes | Success | Errors |
|---|---|---|---|---|
| `POST /api/actions/settings/company` | `{name, type:'pharmacy'\|…, cr, vatNo, city, nationalAddress, mobile, purchasingEmail, documents:{printLogo, hijriFirst}}` (`name`/`type`/`city` for the current locale; the other locale's text kept, or set from the option list) | `org` | `{org}` → toast `savedBody.company_proposed` | 400 `nameInvalid` / `typeInvalid` / `crInvalid` / `vatNoInvalid` / `cityInvalid` / `nationalAddressInvalid` / `mobileInvalid` / `emailInvalid`, 403 |
| `POST /api/actions/settings/logo` (proposal) | `{dataUrl}` (image ≤ 1 MB) or `{remove:true}` | `org.logo` | `{org}` | 400 `logoInvalid`, 413 `logoTooBig` |
| `POST /api/actions/settings/branch-modules` | `{branchId, groups?:{buying?, selling?, assistant?}, modules?:{invoices?, reports?, providers?}}` (booleans) | `org.branches[i].modules`, `.buy`, `.sell` | `{branch, onCount, total:11}` → toast `savedBody.branches_proposed` | 404 `branchNotFound`, 400 `moduleLocked` (stock / settings / always-on keys), 403 |
| `POST /api/actions/settings/add-branch_proposed` | `{name:{ar,en}, district:{ar,en}, city, managerId}` | `org.branches` (+ `br-<slug>`, `isMain:false`, `buy:true`, `sell:true`, `modules:{}`) | `{branch}` | 400 `nameInvalid` / `branchExists`, 404 `userNotFound` |
| `POST /api/actions/settings/invite-user` | `{name, mobile, email, branchId \| 'all', roleId, channels:['whatsapp'\|'sms'\|'email']}` | `users` (+ `{id:'u-<slug>', name:{ar:name,en:name}, initials, title:{ar:'',en:''}, roleId, branchId, branchIds, status:'invited', mobile, email, lastSignInAt:null, invitedAt, inviteExpiresAt: at + 7 d, invitedBy, inviteSentVia}`) + `sendToAddressLocked({to:{whatsapp:mobile, sms:mobile, email}, channels, template:'user-invite', params:{org, role, link}, ref:{type:'user', id}, at})` | `{user, sentVia}`; toast lists the channels that went | 400 `nameInvalid` / `mobileInvalid` / `emailInvalid` / `channelsInvalid`, 404 `branchNotFound` / `roleNotFound`, 409 `userExists` / `notSent` (every channel skipped), 403 |
| `POST /api/actions/settings/resend-invite_proposed` | `{userId, channels}` | `users[i].inviteExpiresAt`, `inviteSentVia` | `{user}` | 404 `userNotFound`, 409 `notInvited` |
| `POST /api/actions/settings/payment` | `{vatNo, pricesIncludeVat, eInvoiceQr, methods:{bankTransfer, card, terms}, bank:{iban, holder}}` | `org.vatNo`, `org.paymentMethods.*`, `org.bank.{iban, holder[locale], account, payoutLabel}` | `{org}` → toast `savedBody.payment_proposed` | 400 `vatNoInvalid` / `noPaymentMethod` / `ibanInvalid` / `holderInvalid`, 403 |
| `POST /api/actions/settings/thresholds` | `{targetCoverDays, leadTimeDays, safetyStockDays, nearExpiryWindowDays, minMarginPct, maxNearExpiryDiscountPct, autoApprovePoUnderHalalas, assistantDraftsListings, nearExpiryAlerts:boolean}` | `settings.thresholds` (merged; `nearExpiryAlerts` → `{inApp, email, whatsapp}` all = value) | `{thresholds}` → toast `savedBody.assistant` | 400 `thresholdInvalid` `{field}`, 400 `autoApproveAboveLimit`, 403 |

Reads: `settingsPage(section, {userId})` → `{org, branches:[…{stockValueHalalas, usersCount, manager, onCount, total, displayStatus}], users (page), roles:[…{count}], thresholds, nextInvoiceNo}`; pure helpers in `src/lib/domain/settings-view.js` (builder) with unit tests: `branchModulesSummary(branch)`, `branchDisplayStatus(branch)`, `userBranchesLabel(user, branches)`, `lastSignInLabel(at, today)`, `roleCounts(users)`.

---

## 3. Notifications — `/notifications`

### 3.0 Routes, frames, shell

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 | App route |
|---|---|---|---|---|---|
| All | 155:2900 | 155:3652 | 161:7935 | 161:9241 | `/notifications` |
| Orders | 155:4202 | 155:4773 | 161:10105 | 161:10938 | `/notifications/orders` |
| Stock & expiry | 155:5256 | 155:5823 | 161:11567 | 161:12396 | `/notifications/stock` |
| Payments | 155:6302 | 155:6869 | 161:13021 | 161:13850 | `/notifications/payments` |
| Notification settings sheet | 158:5067 | 158:6582 | 161:17486 | 161:22354 | `?settings=1` on any tab |
| Settings saved toast | 158:5419 | — | 161:18536 | — | toast after save |
| All read | 158:5575 | — | 161:19474 | — | state + toast after Mark all as read |
| Loading | 159:6701 | — | 161:24017 | — | `loading.jsx` |
| Empty | 159:6933 | — | 161:24724 | — | 0 visible rows on All |
| Error | 159:7444 | — | 161:25453 | — | `error.jsx` |

Use sub-routes, not `?tab=`. Then each tab can be linked from the bell or the sidebar badge, and the Segmented control behaves like the tabs in other modules (one `Link` per segment, with `aria-current`). The tab routes share one `layout.jsx` holding the page top, the Segmented control and the Channels card. The list is the page.

**Shell.** Crumb «الرئيسية › الإشعارات» / "Home › Notifications". The sidebar's Notifications item is active; it is ALWAYS_ON. The sidebar badges in the dump read 6 / 3 / 2 / 5, which are the `shellCounts` values. The **Notifications** badge is the session user's unread, visible count: 5 in the seed (see 3.3). In the 1440 frame the Help item is wired to 156:2910, which maps to `/help`.

**Page top** (compact page top rule). The title sits in the breadcrumb row with the description under it. The buttons sit on the tabs row, in logical order with the primary first:
1. Primary `tick-circle` «علّم الكل كمقروء» / "Mark all as read". It calls `POST notifications/mark-all-read {tab}`, then shows the All read state and a toast. Proposal: **disable** it when the current tab has 0 unread. Figma has no disabled frame.
2. Outline `setting-2` «إعدادات الإشعارات» / "Notification settings", which opens `?settings=1`.

At 768 there is only a round primary icon button `tick-circle`, with the full label as its aria-label. Settings is reached through the Channels card button, which stacks under the list at 768.

**Body at 1440.** Two columns, in logical order the **list card (736) then the Channels card (360)**, with a gap of 24. Both cards are `h-full`. The Channels card's last button is pinned to the bottom with `mt-auto`, matching Figma's Spacer (the equal-height rule). At 768 there is one column: the list, then the Channels card.

### 3.1 List card

The card has p24 and gap 8. The header row has the title (H4) at the start and the count (Caption, muted) at the end.

| Tab | Title AR / EN | Count (seed) |
|---|---|---|
| All | «كل الإشعارات» / "All notifications" | «5 جديدة من 9» / "5 new of 9" |
| Orders | «إشعارات الطلبات» / "Order notifications" | «2 جديدة من 3» / "2 new of 3" |
| Stock & expiry | «إشعارات المخزون والانتهاء» / "Stock and expiry notifications" | ⚠ Figma says «1 جديد من 3». The seed gives **2 new of 3**: 007 and 005 are unread, 002 is read |
| Payments | «إشعارات المدفوعات» / "Payment notifications" | «1 جديد من 3» / "1 new of 3": 006 is unread, 003 and 001 are read |

Which kinds go in which tab (decision 64):

| Tab | Kinds |
|---|---|
| orders | po-shipped, so-new, rfq-offer, and `_proposed` po-approval-needed and so-shipped |
| stock | batch-expiring, low-stock, reorder. Figma puts the reorder row in the Stock frame |
| payments | payment-received, payment-confirmed, invoice-overdue, provider-invoice-due |

**Grouping.** Each group header is a Caption (muted) in an h48 row, not a card:
- «اليوم» / "Today" is the same date as `settings.today` (2026-12-10).
- «أمس» / "Yesterday" is one day before.
- «هذا الأسبوع» / "This week" is 2 to 6 days before.
- `earlier_proposed` «قبل كذا» / "Earlier" is anything older.

Empty groups are not shown. In the seed:
- Today: 009, 008, 007, 006.
- Yesterday: 005, 004, 003.
- This week: 002, 001.

**Row.** It is like a ListRow and 78 high, with separators between rows inside a group. The whole row is a `Link`. In logical order it has:
- An icon tile, 40, in the row's tone.
- A text column: the title (Body-strong) and the body (Body-sm, muted, at most 2 lines).
- A meta column at the end: the time (Caption), then the New badge.

Unread rows get the New badge (Primary Solid «جديد» / "New") and a semibold title. Read rows have no badge and normal weight. ⚠ Figma shows the badge on only 4 rows (today's), while the header says 5 new. The data wins: all 5 unread rows get the badge.

**Row click.** It calls `POST notifications/read {id}` optimistically, without waiting, then goes to the target. Enter does the same from the keyboard. Because the row is a real link, opening it in a new tab still works; the read call only runs on click.

#### Rows: Figma copy vs seed

The seed wins. All copy comes from the kind templates in 3.M.

| # | id | kind → icon, tone | Figma copy (AR / EN) | Copy rendered from the seed | Target route |
|---|---|---|---|---|---|
| 1 | ntf-009 | po-shipped → `truck-fast`, primary | «أمر الشراء ‎PO-1448-0212‎ انشحن» / «شركة الواحة للتوريد شحنت 12 صنف، ويوصل فرع النخيل بكرة.» — "Purchase order PO-1448-0212 shipped" / "Al Waha Supply shipped 12 items; they reach Al Nakheel tomorrow." · «قبل 20 دقيقة» | ⚠ «أمر الشراء PO-1448-125 انشحن» / «شركة الواحة للمستلزمات شحنت 3 أصناف، ويوصل فرع النخيل اليوم.» — "Purchase order PO-1448-125 shipped" / "Al Waha Supplies Co. shipped 3 items; they reach Al Nakheel today." · «قبل 20 دقيقة» (10:40 − 10:20) | `/purchase-orders/PO-1448-125` |
| 2 | ntf-008 | so-new → `shopping-cart`, primary | «طلب بيع جديد ‎SO-1448-0087‎» / «صيدلية الشفاء طلبت 40 علبة باراسيتامول 500 ملغ.» · «قبل ساعة» | ⚠ «طلب بيع جديد SO-1448-074», using the multi-line template: «مجمع الشفاء الطبي طلب 90 علبة من صنفين بقيمة 1,842.30 ر.س.» — "Al Shifa Medical Complex ordered 90 boxes across 2 items (SAR 1,842.30)." · «قبل ساعة» | `/sales-orders/SO-1448-074` |
| 3 | ntf-007 | batch-expiring → `timer-1`, warning | «تشغيلة قربت تنتهي» / «أموكسيسيلين 500 ملغ · التشغيلة ‎B2207‎ تنتهي بعد 45 يوم، وباقي منها 120 علبة.» · «قبل 3 ساعات» | ⚠ «شاش معقم 10×10 سم (100) · التشغيلة B-2609-0233 تنتهي بعد 15 يوم، وباقي منها 180 علبة.» — "Sterile gauze 10×10 cm (100) · batch B-2609-0233 expires in 15 days; 180 boxes left." · «قبل 3 ساعات» | `/stock/near-expiry?q=B-2609-0233` |
| 4 | ntf-006 | payment-received → `tick-circle`, success | «وصلتك دفعة» / «صيدلية الشفاء دفعت 4,860.00 ر.س لفاتورة ‎INV-1448-0312‎.» · «قبل 5 ساعات» | ⚠ «مؤسسة النخبة الطبية دفعت 634.80 ر.س لفاتورة INV-1448-0312.» — "Al Nukhba Medical Est. paid SAR 634.80 for INV-1448-0312." · «قبل 5 ساعات» | `/invoices/INV-1448-0312`, from `params.invoiceId` (the ref is the payment) |
| 5 | ntf-005 | reorder → `magic-star`, primary | «المساعد يقترح تعيد الطلب» / «أوميبرازول 20 ملغ يكفيك 6 أيام بس. الكمية المقترحة 300 علبة.» · «أمس 6:40 م» | ⚠ «سرنجات 5 مل (100 حبة) يكفيك 9 أيام بس. الكمية المقترحة 160 علبة.» Cover 9.5 is floored to 9. · «أمس 6:40 م» | `/assistant?rec=rec-066` |
| 6 | ntf-004 | rfq-offer → `message-text`, info | «عرض سعر جديد على ‎RFQ-1448-0031‎» / «مستودع الندى الطبي قدّم 18.50 ر.س للعلبة، أقل من متوسط السوق بـ ‎6%‎.» · «أمس 2:15 م» | ⚠ «عرض سعر جديد على RFQ-1448-031» / «مستودع المنار الطبي قدّم 22.80 ر.س للعلبة، أقل من متوسط السوق بـ 6%.» · «أمس 2:15 م» | `/compare/RFQ-1448-031` |
| 7 | ntf-003 | invoice-overdue → `danger`, destructive | «فاتورة متأخرة 10 أيام» / «مستوصف الرحمة ما دفع ‎INV-1448-0298‎ بقيمة 518.00 ر.س.» · «أمس 9:05 ص» | ⚠ «مستوصف الرعاية ما دفع INV-1448-0297 بقيمة 518.00 ر.س.» · «أمس 9:05 ص» | `/invoices/INV-1448-0297` |
| 8 | ntf-002 | low-stock → `box`, warning | «مخزون منخفض في فرع العليا» / «شاش طبي معقّم باقي منه 14 علبة، ويكفي 3 أيام.» · «الأحد 11:30 ص» | ⚠ «شاش معقم 10×10 سم (100) باقي منه 14 علبة، ويكفي يومين.» Cover 2.3 is floored to 2, giving «يومين» / "2 days". 2026-12-06 is a Sunday, so «الأحد 11:30 ص» is correct | `/stock/products/prd-gauze` |
| 9 | ntf-001 | provider-invoice-due → `receipt-2`, warning | «فاتورة مزوّد تستحق بعد 3 أيام» / «شركة الواحة للتوريد · 12,400.00 ر.س» · «السبت 4:00 م» | ⚠ «شركة نوفا الطبية · 2,185.00 ر.س». The days in the title are counted from today, and the due date 2026-12-13 gives 3, so the title is correct. 2026-12-05 is a Saturday, so the time is correct | `/invoices/NV-77804` |

`payment-confirmed` is written by invoices-core today but has no seed row. It uses icon `tick-circle` (success), the `_proposed` title «انأكدت الدفعة» / "Payment confirmed", and target `/invoices/<params.invoiceId>`.

**Targets** come from one pure helper, `notificationTarget(n)`, in the domain layer with unit tests. A target page always renders, even when its module is switched off for the branch (§2.9 #6), so every row shown opens.

**Visibility (decision 63, same as §2.9 #7).** A user sees a row when:
- the user's **role** has the module: `role.modules === '*'` or it includes `notificationModule(kind)`. A module hidden only for the **branch** does not hide the row, and the row still opens; and
- the row has no `branchId`, or the user can access that branch (`assertBranchAccess` rules).

`notificationModule` maps kinds to modules:

| Kinds | Module |
|---|---|
| po-shipped | purchase-orders |
| so-new | sales-orders |
| rfq-offer | compare, falling back to rfq |
| batch-expiring, low-stock | stock |
| reorder | assistant |
| payment-*, invoice-overdue, provider-invoice-due | invoices |

So a stock-officer role without `sales-orders` never sees so-new rows. `u-saad` on br-malaz (where sales-orders is off for the branch) still sees them if his role has the module.

**Relative time.** `relativeTime(at, {today, now})` is a pure helper:

| When | AR | EN |
|---|---|---|
| Under 1 min | «الحين» (`_proposed`) | "Just now" |
| Under 60 min | ICU: «قبل دقيقة» / «قبل دقيقتين» / «قبل # دقايق» / «قبل # دقيقة» | "{n} min ago" |
| Same day, 1 h or more (whole hours, rounded down) | «قبل ساعة» / «قبل ساعتين» / «قبل # ساعات» (3–10) / «قبل # ساعة» (11+) | "1 hour ago" / "{n} hours ago" |
| Yesterday | «أمس {time}» | "Yesterday {time}" |
| 2–6 days ago | «{weekday} {time}», full weekday such as «الأحد» | "{weekday} {time}", short weekday such as "Sun" |
| Older | `{date}`, a short date with Hijri first per `org.documents.hijriFirst` (`_proposed`) | same |

### 3.2 Channels card (side, 360)

The card has p24 and gap 16. Title H4 «توصلك الإشعارات على» / "Where notifications reach you"; description «تختار القنوات لكل نوع إشعار» / "Pick the channels for each type".

Rows read from `settings.notifications`. In logical order each has an icon tile, the label and detail, then a badge at the end. Rows have separators.

| Channel | Icon | Label AR / EN | Detail (from the seed) | Badge |
|---|---|---|---|---|
| inApp | `notification` | «داخل النظام» / "In the app" | «كل الإشعارات» / "All notifications" | Success Solid «شغّال» / "On", always |
| whatsapp | `whatsapp` | «واتساب» / "WhatsApp" | «{number} · العاجل بس» / "{number} · urgent only". ⚠ Figma shows «0554187721»; the seed has **055 000 7721**, shown as stored. When `urgentOnly` is false, show «كل الإشعارات» | On: «شغّال» / "On". Off: Secondary Solid «موقّف» / "Off" |
| sms | `message` | «رسائل SMS» / "SMS" | Off: «موقّفة» / "Off". On: «{number}» | from `sms.on` |
| email | `sms` (Iconsax's envelope icon is named `sms`) | «الإيميل» / "Email" | When `summary` is `daily`: «ملخص يومي الساعة {time}» / "Daily summary at {time}", with the time in words («8 الصبح» / "8 AM") | from `email.on` |

Under the rows, an Alert Info appears only when `quietHours.on` is true. Title «ساعات الهدوء» / "Quiet hours"; body «من {from} إلى {to} ما يوصلك إلا العاجل.» / "From {from} to {to} only urgent alerts reach you." The times come from `formatClockWords` («10 الليل», «7 الصبح» / "10 PM", "7 AM").

Pinned at the bottom: Outline, full width, `setting-2` «عدّل إعدادات الإشعارات» / "Edit notification settings", which opens `?settings=1`.

### 3.3 Read / unread and counts

- Unread means `!readBy.includes(userId)` (decision 63: per user).
- Seed migration: rows with `read:true` get `readBy` set to all 12 user ids, and rows with `read:false` get `[]`. Until the lead migrates, fall back to the global `read` flag (Q1).
- The sidebar Notifications badge and the header bell dot use `shellCounts.notifications`, which counts rows that are unread **and visible** to the session user: 5 for u-reem.
- The badge is hidden at 0; the design log says the All read frame hides it.
- Each tab's header count uses ICU on the unread number. At 0 it reads «ما فيه جديد · {total}», as in the All read frame: «ما فيه جديد · 9 إشعارات» / "Nothing new · 9 notifications". The full message is in 3.M.

### 3.4 Notification settings sheet (`?settings=1`)

The sheet is `side="end"`, 400 wide, with form groups per the form-groups rule. Close, «إلغاء» or Esc removes the param and returns to the tab it was opened from. Figma wires Close to All.

| # | Block | DS | Copy AR / EN | Data | Notes |
|---|---|---|---|---|---|
| 0 | Header | SheetHeader | «إعدادات الإشعارات» / "Notification settings"; «اختر وش ينبهك عنه نبضي، ووين يوصلك.» / "Choose what Nabdi alerts you about, and where." | — | |
| 1 | Legend | Label (group) | «وش ينبهك عنه» / "What to alert you about" | | Form / Group card |
| 1a | Switch row | Switch + label + hint | «الطلبات» «أوامر شراء وطلبات بيع وعروض أسعار» / "Orders" "Purchase orders, sales orders and quotes" | `types.orders` (default true) | |
| 1b | Switch row | same | «المخزون والانتهاء» «تشغيلات قربت تنتهي ومخزون منخفض» / "Stock and expiry" "Batches nearing expiry and low stock" | `types.stock` | |
| 1c | Switch row | same | «المدفوعات» «دفعات واصلة وفواتير متأخرة» / "Payments" "Payments received and overdue invoices" | `types.payments` | |
| 1d | Switch row | same | «اقتراحات المساعد الذكي» «إعادة طلب وعروض للفائض» / "Smart assistant suggestions" "Reorders and surplus listings" | `types.assistant` | Hidden when the assistant module is off for the branch (modular rule) |
| — | Separator | | | | |
| 2 | Legend | | «وين يوصلك» / "Where to send them" | | |
| 2a | Checkbox row | ChannelRows inApp row, **checked and disabled** | «داخل النظام» «شغّال دايمًا» / "In the app" "Always on" | — | DS gap: ChannelRows has no inApp row and no disabled state (§5.F) |
| 2b | Checkbox row | ChannelRows | «واتساب» «{number} · العاجل بس» / "WhatsApp" "{number} · urgent only" | `whatsapp.on`, `.number`, `.urgentOnly` | ⚠ the seed number is 055 000 7721 |
| 2c | Checkbox row | ChannelRows | «رسالة SMS» «{number}» / "SMS" | `sms.on`, `sms.number` (default `org.mobile`) | |
| 2d | Checkbox row | ChannelRows | «الإيميل» «{email}» / "Email" | `email.on`, `email.address`. It defaults to `org.purchasingEmail`; ⚠ Figma shows «purchasing@alrayhan-pharma.sa», the seed ends in `.example` | |
| 2e | Field Select | Select (DS) | «ملخص الإيميل» / "Email summary". Options: «يومي، الساعة 8 الصبح» / "Daily, at 8 AM" (`daily`), and `_proposed` «كل إشعار أول بأول» / "Every notification as it happens" (`instant`) | `email.summary`, `email.dailyAt` | Disabled when email is off |
| — | Separator | | | | |
| 3 | Switch row | Switch | «ساعات الهدوء» «من 10 الليل إلى 7 الصبح، ما يوصلك إلا العاجل» / "Quiet hours" "10 PM to 7 AM, urgent alerts only" | `quietHours.on`, `.from`, `.to` | The design has no way to edit the times; the hint is built from the data |
| 4 | Footer | SheetFooter, primary first in RTL | «احفظ» / "Save" (primary), «إلغاء» / "Cancel" (outline) | | |

**Validation and save:**
- Any or all `types.*` can be off. The types only gate the **outbound** channels; the in-app list always shows everything (decision 65).
- WhatsApp or SMS on needs a valid Saudi mobile (`mobileInvalid`). Email on needs a valid address (`emailInvalid`).
- Save calls `POST notifications/settings`, closes the sheet, and shows the toast «انحفظت إعدادات الإشعارات» «التغييرات تبدأ من الإشعار الجاي.» / "Notification settings saved" "Changes apply from the next notification."
- At 768 Figma's Save also returns to the list.

**Who can edit (decision 65).** In the seed the preferences are org-level (`settings.notifications`), and the Figma frames show the org's numbers. Proposal: only admins can save. Other users see the sheet read-only with the note `readOnlyNote_proposed`. Per-user preferences are left for later (Q2).

### 3.5 All read state + toast

After Mark all as read:
- Rows lose their New badges and bold titles.
- The header reads «ما فيه جديد · {total}».
- The sidebar badge is hidden and the Primary button is disabled.
- A toast shows «صارت كل الإشعارات مقروءة» «{count} إشعارات، وما فيه شي جديد.» / "All notifications marked as read" "{count} notifications, nothing new.", with ICU on the count.

On a tab, only that tab's rows are marked, and the count is the tab's total.

### 3.6 States

| State | Frame | Content |
|---|---|---|
| Loading | 159:6701 / 161:24017 | Skeleton list card 736×720 (a header bar and 6 row skeletons) and Channels card 360×520. The tabs row is real and static |
| Empty | 159:6933 / 161:24724 | A full-width card 1120×416 with the DS Empty and icon `notification`: «ما عندك إشعارات للحين» / "No notifications yet"; «أول ما يصير شي في طلباتك أو مخزونك أو مدفوعاتك، بتلقاه هنا ويوصلك على القنوات اللي اخترتها.» / "As soon as something happens with your orders, stock or payments, you’ll see it here and on the channels you chose." Outline «عدّل إعدادات الإشعارات» opens `?settings=1`. The Channels card is hidden in this frame |
| Empty tab `_proposed` | — | Inside the list card, a small Empty: `emptyTab_proposed`, with no button |
| Error | 159:7444 / 161:25453 | Destructive Empty: «ما قدرنا نحمّل الإشعارات» / "We couldn’t load your notifications"; «صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.» / "Something went wrong with the connection. Try again, and contact support if it keeps happening." The button calls `reset()`. A 1120×560 skeleton sits behind |

⚠ The Error button differs between frames: Notifications says «حاول مرة ثانية» and Settings says «جرّب مرة ثانية». Proposal: one shared `common.tryAgain`, «جرّب مرة ثانية» (3.C #4).

### 3.7 Modular rules

- Notifications is ALWAYS_ON and its tabs are never hidden. A tab whose kinds all belong to modules the role lacks (for example Stock for a sales-only role) shows the empty-tab state.
- The settings sheet hides the assistant switch when the assistant module is hidden for the role or the branch. It hides nothing else.
- Kinds from modules the **role** lacks are left out of the list and the counts. Branch switches don't hide rows (see Visibility in 3.1).

### 3.D DS gaps (Notifications)

1. `ChannelRows` needs an `inApp` row and a per-row `disabled` state (lead, §5.F).
2. There is no DS notification item. Build the row from `ListRow` (`supply/list-row.jsx`) with a meta slot for the time and New badge, and add `ListRow` to design-sync `local`.
3. The heavier title on unread rows is not a DS variant; use a local class.
4. The disabled Mark all as read button (0 unread) is not designed; use the DS Button's disabled state.
5. The empty-tab state is not designed.

### 3.C Copy problems (Notifications)

1. The row copy uses made-up entities that are not in the seed (PO-0212, SO-0087, Amoxicillin, Omeprazole, Al Nada, Al Rahma…). The templates render seed data instead.
2. The card says «العاجلة بس» and the sheet says «العاجل بس». Proposal: «العاجل بس» in both.
3. The Stock tab count reads «1 جديد من 3» against 2 in the seed, and 4 New badges are shown against 5 unread.
4. «حاول مرة ثانية» vs «جرّب مرة ثانية».
5. EN row 7 uses a curly apostrophe ("hasn’t"); keep it.
6. Sales orders with several lines need a template the design doesn't have (`so-new.bodyMulti_proposed`).
7. The WhatsApp number and email domain differ from the seed (`.sa` vs `.example`).

### 3.M Messages (`messages/{ar,en}/notifications.json`)

**AR**

```json
{
  "title": "الإشعارات",
  "subtitle": "كل اللي يصير في طلباتك ومخزونك ومدفوعاتك، أول بأول.",
  "crumbs": { "home": "الرئيسية", "notifications": "الإشعارات" },
  "actions": {
    "markAllRead": "علّم الكل كمقروء",
    "settings": "إعدادات الإشعارات",
    "editSettings": "عدّل إعدادات الإشعارات",
    "save": "احفظ",
    "cancel": "إلغاء",
    "close_proposed": "إغلاق",
    "tryAgain": "جرّب مرة ثانية"
  },
  "tabs": { "all": "الكل", "orders": "الطلبات", "stock": "المخزون والانتهاء", "payments": "المدفوعات" },
  "list": {
    "title": {
      "all": "كل الإشعارات",
      "orders": "إشعارات الطلبات",
      "stock": "إشعارات المخزون والانتهاء",
      "payments": "إشعارات المدفوعات"
    },
    "count": "{unread, plural, =0 {ما فيه جديد · {total, plural, one {إشعار واحد} two {إشعارين} few {# إشعارات} many {# إشعار} other {# إشعار}}} one {جديد واحد من {total}} two {2 جديدة من {total}} few {# جديدة من {total}} many {# جديد من {total}} other {# جديد من {total}}}",
    "new": "جديد",
    "groups": { "today": "اليوم", "yesterday": "أمس", "thisWeek": "هذا الأسبوع", "earlier_proposed": "قبل كذا" },
    "emptyTab_proposed": "ما فيه إشعارات هنا للحين"
  },
  "time": {
    "justNow_proposed": "الحين",
    "minutes": "{n, plural, one {قبل دقيقة} two {قبل دقيقتين} few {قبل # دقايق} many {قبل # دقيقة} other {قبل # دقيقة}}",
    "hours": "{n, plural, one {قبل ساعة} two {قبل ساعتين} few {قبل # ساعات} many {قبل # ساعة} other {قبل # ساعة}}",
    "yesterday": "أمس {time}",
    "weekday": "{weekday} {time}",
    "date_proposed": "{date}"
  },
  "kinds": {
    "po-shipped": {
      "title": "أمر الشراء {poId} انشحن",
      "body": "{provider} شحنت {items, plural, one {صنف واحد} two {صنفين} few {# أصناف} many {# صنف} other {# صنف}}، ويوصل {branch} {when}.",
      "today": "اليوم",
      "tomorrow": "بكرة",
      "onDate_proposed": "يوم {date}"
    },
    "so-new": {
      "title": "طلب بيع جديد {soId}",
      "body": "{buyer} طلب {qty} علبة {product}.",
      "bodyMulti_proposed": "{buyer} طلب {qty} علبة من {lines, plural, two {صنفين} few {# أصناف} many {# صنف} other {# صنف}} بقيمة {amount}."
    },
    "batch-expiring": {
      "title": "تشغيلة قربت تنتهي",
      "body": "{product} · التشغيلة {batchNo} تنتهي بعد {days, plural, one {يوم} two {يومين} few {# أيام} many {# يوم} other {# يوم}}، وباقي منها {qty} علبة."
    },
    "payment-received": {
      "title": "وصلتك دفعة",
      "body": "{party} دفعت {amount} لفاتورة {invoiceId}."
    },
    "payment-confirmed": {
      "title_proposed": "انأكدت الدفعة",
      "body_proposed": "تأكدت دفعتك {amount} لفاتورة {invoiceId}."
    },
    "reorder": {
      "title": "المساعد يقترح تعيد الطلب",
      "body": "{product} يكفيك {days, plural, one {يوم واحد} two {يومين} few {# أيام} many {# يوم} other {# يوم}} بس. الكمية المقترحة {qty} علبة."
    },
    "rfq-offer": {
      "title": "عرض سعر جديد على {rfqId}",
      "body": "{provider} قدّم {price} للعلبة، أقل من متوسط السوق بـ {pct}.",
      "bodyAbove_proposed": "{provider} قدّم {price} للعلبة، أعلى من متوسط السوق بـ {pct}."
    },
    "invoice-overdue": {
      "title": "فاتورة متأخرة {days, plural, one {يوم واحد} two {يومين} few {# أيام} many {# يوم} other {# يوم}}",
      "body": "{party} ما دفع {invoiceId} بقيمة {amount}."
    },
    "low-stock": {
      "title": "مخزون منخفض في {branch}",
      "body": "{product} باقي منه {qty} علبة، ويكفي {days, plural, =0 {أقل من يوم} one {يوم واحد} two {يومين} few {# أيام} many {# يوم} other {# يوم}}."
    },
    "provider-invoice-due": {
      "title": "فاتورة مزوّد تستحق {days, plural, =0 {اليوم} one {بكرة} two {بعد يومين} few {بعد # أيام} many {بعد # يوم} other {بعد # يوم}}",
      "body": "{provider} · {amount}"
    }
  },
  "channels": {
    "title": "توصلك الإشعارات على",
    "description": "تختار القنوات لكل نوع إشعار",
    "inApp": "داخل النظام",
    "inAppDetail": "كل الإشعارات",
    "whatsapp": "واتساب",
    "urgentOnly": "{number} · العاجل بس",
    "allAlerts_proposed": "{number} · كل الإشعارات",
    "sms": "رسائل SMS",
    "smsOff": "موقّفة",
    "email": "الإيميل",
    "emailDaily": "ملخص يومي الساعة {time}",
    "emailInstant_proposed": "كل إشعار أول بأول",
    "on": "شغّال",
    "off": "موقّف",
    "quietTitle": "ساعات الهدوء",
    "quietBody": "من {from} إلى {to} ما يوصلك إلا العاجل."
  },
  "sheet": {
    "title": "إعدادات الإشعارات",
    "description": "اختر وش ينبهك عنه نبضي، ووين يوصلك.",
    "whatLegend": "وش ينبهك عنه",
    "types": {
      "orders": "الطلبات",
      "ordersHint": "أوامر شراء وطلبات بيع وعروض أسعار",
      "stock": "المخزون والانتهاء",
      "stockHint": "تشغيلات قربت تنتهي ومخزون منخفض",
      "payments": "المدفوعات",
      "paymentsHint": "دفعات واصلة وفواتير متأخرة",
      "assistant": "اقتراحات المساعد الذكي",
      "assistantHint": "إعادة طلب وعروض للفائض"
    },
    "whereLegend": "وين يوصلك",
    "inApp": "داخل النظام",
    "inAppHint": "شغّال دايمًا",
    "whatsapp": "واتساب",
    "sms": "رسالة SMS",
    "email": "الإيميل",
    "emailSummary": "ملخص الإيميل",
    "summary": { "daily": "يومي، الساعة {time}", "instant_proposed": "كل إشعار أول بأول" },
    "quiet": "ساعات الهدوء",
    "quietHint": "من {from} إلى {to}، ما يوصلك إلا العاجل",
    "readOnlyNote_proposed": "مدير النظام بس يقدر يغيّر إعدادات الإشعارات."
  },
  "clock": {
    "morning": "{h} الصبح",
    "noon_proposed": "{h} الظهر",
    "afternoon_proposed": "{h} العصر",
    "evening_proposed": "{h} المغرب",
    "night": "{h} الليل"
  },
  "toast": {
    "savedTitle": "انحفظت إعدادات الإشعارات",
    "savedBody": "التغييرات تبدأ من الإشعار الجاي.",
    "allReadTitle": "صارت كل الإشعارات مقروءة",
    "allReadBody": "{count, plural, one {إشعار واحد} two {إشعارين} few {# إشعارات} many {# إشعار} other {# إشعار}}، وما فيه شي جديد."
  },
  "states": {
    "emptyTitle": "ما عندك إشعارات للحين",
    "emptyBody": "أول ما يصير شي في طلباتك أو مخزونك أو مدفوعاتك، بتلقاه هنا ويوصلك على القنوات اللي اخترتها.",
    "errorTitle": "ما قدرنا نحمّل الإشعارات",
    "errorBody": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم."
  }
}
```

**EN**

```json
{
  "title": "Notifications",
  "subtitle": "Everything happening across your orders, stock and payments, as it happens.",
  "crumbs": { "home": "Home", "notifications": "Notifications" },
  "actions": {
    "markAllRead": "Mark all as read",
    "settings": "Notification settings",
    "editSettings": "Edit notification settings",
    "save": "Save",
    "cancel": "Cancel",
    "close_proposed": "Close",
    "tryAgain": "Try again"
  },
  "tabs": { "all": "All", "orders": "Orders", "stock": "Stock and expiry", "payments": "Payments" },
  "list": {
    "title": {
      "all": "All notifications",
      "orders": "Order notifications",
      "stock": "Stock and expiry notifications",
      "payments": "Payment notifications"
    },
    "count": "{unread, plural, =0 {Nothing new · {total, plural, one {# notification} other {# notifications}}} other {# new of {total}}}",
    "new": "New",
    "groups": { "today": "Today", "yesterday": "Yesterday", "thisWeek": "This week", "earlier_proposed": "Earlier" },
    "emptyTab_proposed": "Nothing here yet"
  },
  "time": {
    "justNow_proposed": "Just now",
    "minutes": "{n} min ago",
    "hours": "{n, plural, one {1 hour ago} other {# hours ago}}",
    "yesterday": "Yesterday {time}",
    "weekday": "{weekday} {time}",
    "date_proposed": "{date}"
  },
  "kinds": {
    "po-shipped": {
      "title": "Purchase order {poId} shipped",
      "body": "{provider} shipped {items, plural, one {# item} other {# items}}; they reach {branch} {when}.",
      "today": "today",
      "tomorrow": "tomorrow",
      "onDate_proposed": "on {date}"
    },
    "so-new": {
      "title": "New sales order {soId}",
      "body": "{buyer} ordered {qty} boxes of {product}.",
      "bodyMulti_proposed": "{buyer} ordered {qty} boxes across {lines} items ({amount})."
    },
    "batch-expiring": {
      "title": "A batch is nearing expiry",
      "body": "{product} · batch {batchNo} expires in {days, plural, one {# day} other {# days}}; {qty} boxes left."
    },
    "payment-received": { "title": "Payment received", "body": "{party} paid {amount} for {invoiceId}." },
    "payment-confirmed": {
      "title_proposed": "Payment confirmed",
      "body_proposed": "Your payment of {amount} for {invoiceId} is confirmed."
    },
    "reorder": {
      "title": "The assistant suggests a reorder",
      "body": "{product} covers only {days, plural, one {# day} other {# days}}. Suggested quantity: {qty} boxes."
    },
    "rfq-offer": {
      "title": "New quote on {rfqId}",
      "body": "{provider} offered {price} a box, {pct} under the market average.",
      "bodyAbove_proposed": "{provider} offered {price} a box, {pct} above the market average."
    },
    "invoice-overdue": {
      "title": "Invoice {days, plural, one {# day} other {# days}} overdue",
      "body": "{party} hasn’t paid {invoiceId} ({amount})."
    },
    "low-stock": {
      "title": "Low stock at {branch}",
      "body": "{product} is down to {qty} boxes, enough for {days, plural, =0 {less than a day} one {# day} other {# days}}."
    },
    "provider-invoice-due": {
      "title": "Provider invoice due {days, plural, =0 {today} one {tomorrow} other {in # days}}",
      "body": "{provider} · {amount}"
    }
  },
  "channels": {
    "title": "Where notifications reach you",
    "description": "Pick the channels for each type",
    "inApp": "In the app",
    "inAppDetail": "All notifications",
    "whatsapp": "WhatsApp",
    "urgentOnly": "{number} · urgent only",
    "allAlerts_proposed": "{number} · all notifications",
    "sms": "SMS",
    "smsOff": "Off",
    "email": "Email",
    "emailDaily": "Daily summary at {time}",
    "emailInstant_proposed": "Every notification as it happens",
    "on": "On",
    "off": "Off",
    "quietTitle": "Quiet hours",
    "quietBody": "From {from} to {to} only urgent alerts reach you."
  },
  "sheet": {
    "title": "Notification settings",
    "description": "Choose what Nabdi alerts you about, and where.",
    "whatLegend": "What to alert you about",
    "types": {
      "orders": "Orders",
      "ordersHint": "Purchase orders, sales orders and quotes",
      "stock": "Stock and expiry",
      "stockHint": "Batches nearing expiry and low stock",
      "payments": "Payments",
      "paymentsHint": "Payments received and overdue invoices",
      "assistant": "Smart assistant suggestions",
      "assistantHint": "Reorders and surplus listings"
    },
    "whereLegend": "Where to send them",
    "inApp": "In the app",
    "inAppHint": "Always on",
    "whatsapp": "WhatsApp",
    "sms": "SMS",
    "email": "Email",
    "emailSummary": "Email summary",
    "summary": { "daily": "Daily, at {time}", "instant_proposed": "Every notification as it happens" },
    "quiet": "Quiet hours",
    "quietHint": "{from} to {to}, urgent alerts only",
    "readOnlyNote_proposed": "Only an admin can change notification settings."
  },
  "clock": {
    "am": "{h} AM",
    "pm": "{h} PM"
  },
  "toast": {
    "savedTitle": "Notification settings saved",
    "savedBody": "Changes apply from the next notification.",
    "allReadTitle": "All notifications marked as read",
    "allReadBody": "{count, plural, one {# notification} other {# notifications}}, nothing new."
  },
  "states": {
    "emptyTitle": "No notifications yet",
    "emptyBody": "As soon as something happens with your orders, stock or payments, you’ll see it here and on the channels you chose.",
    "errorTitle": "We couldn’t load your notifications",
    "errorBody": "Something went wrong with the connection. Try again, and contact support if it keeps happening."
  }
}
```

**Notes:**
- `{branch}` in po-shipped and low-stock is the branch name with the «فرع» prefix in AR («فرع النخيل», as in Figma's «فرع العليا») and the plain name in EN ("Al Nakheel").
- `{price}` and `{amount}` use `formatMoney` with 2 decimals; `{pct}` is «6%».
- AR numbers stay in Western digits (house rule). IDs are wrapped in LRM marks, as in Figma (‎…‎); use the existing `Ltr` / `bdi` helper.
- `clock` feeds `formatClockWords(hhmm, locale)` (§5.E). The AR key depends on the hour:

  | Hours | Key | Example |
  |---|---|---|
  | 05–11 | morning | «8 الصبح» |
  | 12–14 | noon | «12 الظهر» |
  | 15–17 | afternoon | «4 العصر» |
  | 18 | evening | «6 المغرب» |
  | 19–04 | night | «10 الليل» |

  EN uses only `am` / `pm`.

### 3.X Contracts (Notifications)

Every action uses `actionSession('notifications')`, which allows all roles, and takes the user id from the session.

| Action route | Body | Writes | Success | Errors |
|---|---|---|---|---|
| `POST /api/actions/notifications/read` | `{id}` | `notifications[i].readBy += userId` | `{id, unread}`, the new count for the badge | 404 `notificationNotFound`, also returned when the row isn't visible to the user |
| `POST /api/actions/notifications/mark-all-read` | `{tab?: 'orders'\|'stock'\|'payments'}` | adds `userId` to `readBy` on every visible row in the tab | `{marked, total, unread:0}`, then the `allRead*` toast with `count = total` | 400 `tabInvalid` |
| `POST /api/actions/notifications/settings` | `{types:{orders, stock, payments, assistant}, whatsapp:{on, urgentOnly}, sms:{on}, email:{on, summary:'daily'\|'instant'}, quietHours:{on}}`. Numbers and addresses aren't edited here; they come from org | merges into `settings.notifications` | `{notifications}`, then the toast | 403 `notAllowed` for non-admins (decision 65); 400 `channelsInvalid` / `summaryInvalid` |

**Read.** `notificationsPage({tab, userId, branchId, roleId})` returns:
- `rows`: each row has `{id, kind, at, unread, group, target, module, params}`, with names already resolved.
- `counts`: `{all, orders, stock, payments}`, each as `{unread, total}`.
- `prefs` and `channelsView`.

The server resolves provider, product and branch names for the current locale, so the templates only format.

---

## 4. Help — `/help`

### 4.0 Routes, frames, shell

| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 | App route |
|---|---|---|---|---|---|
| Help centre | 156:2910 | 156:3733 | 161:14475 | 161:15433 | `/help` |
| Article | 156:4303 | 156:4824 | 161:16155 | 161:16920 | `/help/articles/[articleId]` (**new route**; Figma shows art-034) |
| Ticket sheet | 158:6083 | 158:6910 | 161:20380 | 161:23188 | `?ticket=1` on `/help` and on any article, plus `&topic=<topicId>&order=<ref>` to prefill |
| Ticket sent toast | 158:6441 | — | 161:21409 | — | toast after Send |
| Help no results | 159:7686 | — | 161:26178 | — | `/help?q=<text>` with 0 hits |
| Topic list `_proposed` | — | — | — | — | `/help/topics/[topicId]` (not designed, Q18) |
| Search results `_proposed` | — | — | — | — | `/help?q=<text>` with hits (not designed) |
| Loading / Error `_proposed` | — | — | — | — | none designed; reuse the Notifications skeleton and error pattern |

**Shell.** Crumb «الرئيسية › المساعدة» / "Home › Help". The sidebar's Help item is active; it is ALWAYS_ON. The Notifications item in the frame is wired to 155:2900, which maps to `/notifications`. The page top follows the compact page top rule: description «أجوبة سريعة، وشروحات خطوة بخطوة، وفريق نبضي جاهز يساعدك.» / "Quick answers, step-by-step guides, and the Nabdi team ready to help.", and one Primary `ticket` button «افتح تذكرة» / "Open a ticket" that opens `?ticket=1`.

**Layout at 1440, in logical order.** A main column (696 wide where the FAQ sits) and a side column (400):
1. Search card, full width.
2. «تصفّح حسب الموضوع» / "Browse by topic": a grid of 3 per row (357 wide, gap 24).
3. A row with the FAQ card (696) and the side column (400). The side column holds the Contact card, then My tickets. The FAQ card's "See all questions" button is pinned to the bottom so it lines up with the side column (equal-height rule).

At 768 the order is Search, Topics (2 per row, 316 wide), FAQ, Contact, Tickets.

### 4.1 Search card

The card has p24 and gap 16.

| Block | DS | Copy AR / EN | Behaviour |
|---|---|---|---|
| Title | H4 | «وش تبي تعرف؟» / "What do you need help with?" | |
| Input | Input Group with a `search-normal` addon | placeholder «دوّر في المساعدة… مثلًا: كيف أستلم شحنة» / "Search help… e.g. how to receive a shipment" | Enter submits a GET form to `/help?q=`. No live search; a server component filters |
| Popular row | Caption, then Filter Chips | «الأكثر بحثًا:» / "Popular:", then «استلام شحنة» "Receiving a shipment", «إضافة تشغيلة» "Adding a batch", «فاتورة متأخرة» "Overdue invoice", «إضافة مستخدم» "Adding a user" | Each chip links to its article: art-017, art-031, art-043, art-002 |

**Chips data.** The seed marks 5 articles `popular`: 002, 016, 017, 031, 043. Figma shows 4 chips, and their copy matches the seed titles for 017, 031, 043 and 002. art-016 is also `top`, so it appears in the FAQ instead. Rule: chips are articles that are `popular && !top`, ordered by a new `popularOrder` field (017→1, 031→2, 043→3, 002→4).

**Search (decision 70).** Search is case-insensitive and matches the title and body in the current locale, after normalising Arabic (strip tashkeel, treat أ/إ/آ as ا, ة as ه, ى as ي). Title hits rank above body hits.
- **0 hits** shows the No results frame (4.7).
- **Hits** `_proposed`: below the search card, a "Results" card replaces Topics and FAQ. Its title is «{count} نتيجة لـ «{q}»» / "{count} results for “{q}”", and it lists ListRows with a `document-text` icon, the title, and the topic name as the subtitle, each linking to the article.
- Clearing the input (the ✕ addon `_proposed`) returns to `/help`.

### 4.2 Topics

The card has p24 and gap 12. In logical order: an icon tile (primary soft, assumed), the title (H5), the description (Body-sm, muted), a spacer, and the count (Caption) pinned to the bottom. All cards in a row are the same height. The whole card is a link.

| seed id | Figma title AR / EN | Figma description AR / EN | Count (= `articleIds.length`) | Figma icon (seed icon) | Target |
|---|---|---|---|---|---|
| topic-start | «البداية مع نبضي سبلاي» / "Getting started". ⚠ The seed AR is «البداية» | «أنشئ حسابك وأضف فروعك ومستخدميك.» / "Set up your account, branches and users." | 6 | `info-circle` (seed `rocket`) | `/help/topics/topic-start` `_proposed` |
| topic-buying | «الشراء وطلبات التسعير» / "Buying and RFQs" | «اطلب أسعار، قارن، وأصدر أوامر شراء.» / "Request prices, compare and issue POs." | 9 | `shopping-cart` | `_proposed` |
| topic-receiving | «الاستلام والمرتجعات» / "Receiving and returns" | «طابق الشحنات وسجّل النقص والتلف.» / "Match shipments and log shortages." | 7 | `truck-fast` (seed `box-tick`) | `_proposed` |
| topic-selling | «البيع والعروض» / "Selling and listings" | «اعرض فائضك واستقبل طلبات البيع.» / "List your surplus and take sales orders." | 8 | `shop` | `_proposed` |
| topic-stock | «المخزون والمساعد الذكي» / "Stock and the smart assistant" | «التشغيلات، أيام التغطية، وكيف يحسب المساعد.» / "Batches, days of cover and how the assistant works." | 11 | `magic-star` | Figma wires this card to the Article (art-034). In code it goes to `_proposed` `/help/topics/topic-stock` |
| topic-invoices | «الفواتير والمدفوعات» / "Invoices and payments" | «الضريبة، التحصيل، والدفع الآجل.» / "VAT, collection and payment terms." | 8 | `receipt-2` (seed `receipt`) | `_proposed` |

Counts use ICU: «6 مقالات», «11 مقالة» / "6 articles". Seed changes (decision 67): add `description` to each topic, use the Figma icons, and change the start topic's AR title to «البداية مع نبضي سبلاي».

**Topic page `_proposed` (not designed, Q18).** Crumb «الرئيسية › المساعدة › {topic}». One card with the topic title and description, then a ListRow per article (`document-text` icon, title), each linking to `/help/articles/[id]`. The side column has the Help Bar. It reuses article-page components, so there is no new DS.

**Topics and modules.** Topics are never hidden. Proposal (Q13 analogue): when a topic's module is hidden for the branch (for example selling on br-malaz), keep showing it. Help explains features; it doesn't operate them.

### 4.3 FAQ card («أكثر الأسئلة»)

The card has p24. Title «أكثر الأسئلة» / "Top questions"; description «اللي يسأل عنه أغلب المستخدمين هالشهر» / "What most users asked about this month". It uses the DS Accordion (single, collapsible) with the first item open. Each item's answer is the article's `lead`, followed by a link «اقرأ المقالة كاملة» / "Read the full article" `_proposed` to the article.

| Order | Article | Figma question AR / EN | Seed title | Answer (open item) |
|---|---|---|---|---|
| 1 | art-016 | «كيف أستلم شحنة وأطابقها مع أمر الشراء؟» / "How do I receive a shipment and match it to the PO?" | ✓ matches | «افتح «الاستلام والمرتجعات»، اختر الشحنة، وامسح باركود كل صنف أو اكتب الكمية. لو فيه نقص أو تلف سجّله قبل ما تعتمد الاستلام، ويطلع للمزوّد إشعار دائن.» / "Open Receiving & returns, pick the shipment and scan each item or type the quantity. Log any shortage or damage before you approve, and the provider gets a credit note." This becomes art-016's `lead` |
| 2 | art-033 | «ليش المساعد يقترح كمية أقل من طلب السوق؟» / "Why does the assistant suggest less than market demand?" | ⚠ seed AR «ليش المساعد يقترح أقل من طلب السوق؟» (no «كمية») | from the article `lead` |
| 3 | art-032 | «كيف أضيف تشغيلة جديدة بتاريخ انتهائها؟» / "How do I add a new batch with its expiry date?" | ✓ | from the `lead` |
| 4 | art-042 | «متى يوصلني مبلغ طلب بعته؟» / "When do I get paid for an order I sold?" | ⚠ seed AR «متى توصلني فلوس الطلب اللي بعته؟» | from the `lead` |

Order the items with a new `topOrder` field (016→1, 033→2, 032→3, 042→4). Decision 67: the Figma copy wins for these titles.

Pinned at the bottom: Outline «شوف كل الأسئلة» / "See all questions". It isn't wired in Figma. Proposal: link to `/help/topics/all` `_proposed`, a list of all 49 articles grouped by topic (the same component as the topic page). Until that exists, link to `/help?q=` with an empty query, which shows every article as results.

### 4.4 Side column: Contact + My tickets

**Contact card.** Title «كلّم فريق نبضي» / "Talk to the Nabdi team"; description «من الأحد إلى الخميس، من 8 الصبح إلى 10 الليل» / "Sunday to Thursday, 8 AM to 10 PM". ⚠ The seed's `helpContact.hours` says «من الأحد للخميس، من 8 الصبح لين 10 الليل». Proposal: build the hours from `{days:'sun-thu', from:'08:00', to:'22:00'}` with `formatClockWords`, so the copy follows Figma.

Rows (icon tile · label + detail · Outline sm button at the end), with separators:

| Row | Icon | Label | Detail: Figma ⚠ seed | Button | href |
|---|---|---|---|---|---|
| WhatsApp | `whatsapp` | «واتساب» / "WhatsApp" | Figma «0533 210 400 · نرد خلال 10 دقايق» / "replies within 10 min". Seed number **053 000 0210**, `repliesWithinMin` 10 | «راسلنا» / "Message us" | `https://wa.me/966530000210` (built from the seed) |
| Phone | `call` | «اتصال» / "Phone" | Figma «920 001 234»; seed **920 000 000** | «اتصل» / "Call" | `tel:920000000` |
| Email | `sms` | «الإيميل» / "Email" | Figma «support@nabdisupply.sa»; seed **support@nabdi-supply.example** | «أرسل» / "Send" | `mailto:` the seed address |

The seed contact values are placeholders (fictional demo data rule), so the data wins. Last row: Primary, full width, «افتح تذكرة دعم» / "Open a support ticket", which opens `?ticket=1`.

**My tickets card.** Title «تذاكري» / "My tickets". The description counts open tickets with ICU: «تذكرة مفتوحة وحدة» / "1 open ticket", where open means `status` is not `resolved`. Rows use ListRow with a `ticket` icon, the subject, and a line `{id} · {when}`. Seed:

| Ticket | Subject | Line | Badge |
|---|---|---|---|
| TCK-0142 | «شحنة ناقصة من الواحة» / "Short shipment from Al Waha" | «TCK-0142 · آخر رد قبل ساعتين» / "last reply 2 hours ago" (lastReplyAt 08:40, now 10:40) | Warning Solid «قيد المعالجة» / "In progress" |
| TCK-0137 | «تغيير الآيبان» / "Changing the IBAN" | «TCK-0137 · انقفلت أمس» / "closed yesterday" | Success Solid «انحلّت» / "Resolved" |

Statuses: `open` gets Info Solid «مفتوحة» / "Open" `_proposed`; `in-progress` and `resolved` are as above. Order: open and in-progress first, then by last activity, newest first. Show at most 3 rows. There is no ticket detail page in the design. Proposal: rows aren't links in v1; Q20.

**Whose tickets.** The seed tickets have no `byUserId`. Proposal: they belong to the org, so every user sees them. New tickets record `byUserId`.

### 4.5 Article page (`/help/articles/[articleId]`)

**Page top.** Crumb «الرئيسية › المساعدة › {topic}». The Help crumb links to `/help`; the topic crumb links to the topic page `_proposed`, or is plain text until that exists. Title = the article title. Figma: «كيف يحسب المساعد الكمية؟» / "How the assistant works out quantities"; ⚠ the seed art-034 title is «كيف يحسب المساعد الكمية المقترحة» / "How the assistant works out the suggested quantity", and decision 67 adopts the Figma copy. Description «آخر تحديث {date} · تقرأها في {min} دقايق» / "Updated {date} · {min}-minute read". The date is Hijri: 3 Jumada II 1448 = `updatedAt` 2026-11-13 ⚠ (verify the conversion with the app's Hijri helper; Q21).

**Layout.** At 1440, the article card (736) and the side column (360), gap 24. At 768 they stack: article, Related, Help Bar.

**Article card** (p32, gap 16). Blocks are rendered from structured fields, not free markdown:

| Block | DS | Copy (art-034, Figma) | Field |
|---|---|---|---|
| Lead | Body | «المساعد يراجع كل صنف كل يوم، ويقارن مخزونك بمبيعاتك وبطلب السوق. كل رقم يعرضه تقدر تفتحه وتشوف حسبته.» / "The assistant reviews every product daily and compares your stock with your sales and market demand. You can open any number it shows to see how it was worked out." | `lead` |
| Steps heading | H5 | «الخطوات اللي يمشي عليها» / "The steps it follows" | `stepsTitle` |
| Steps | Ordered list; Badge Secondary Solid for the number, then Body | 1 «يحسب متوسط بيعك اليومي لآخر 30 و90 يوم، ويشوف الاتجاه.» / "Works out your average daily sales over 30 and 90 days, and the trend." · 2 «يحسب أيام التغطية: المخزون ÷ متوسط البيع اليومي.» / "Works out days of cover: stock ÷ average daily sales." · 3 «يطرح اللي تحتاجه: أيام التغطية المستهدفة ومخزون الأمان من الإعدادات.» / "Subtracts what you need: target cover and safety stock from Settings." · 4 «يعرض الفائض بحدود طلب السوق، والتشغيلات الأقرب انتهاءً أول.» / "Lists the surplus up to market demand, earliest-expiring batches first." | `steps[]` |
| Formula | Alert Info | «المعادلة» / "The formula"; «الفائض = المخزون − (أيام التغطية × متوسط البيع اليومي) − مخزون الأمان» / "Surplus = stock − (cover days × average daily sales) − safety stock" | `formula{title, body}` |
| Example heading | H5 | «مثال» / "An example" | |
| Example | Body | ⚠ Figma uses Omeprazole: «عندك 900 علبة أوميبرازول وتبيع 20 علبة باليوم. التغطية المستهدفة 30 يوم ومخزون الأمان 7 أيام، يعني تحتاج 740 علبة. الفائض 160 علبة، والسوق طلب 400 علبة الشهر اللي فات، فيقترح تعرض 160 علبة.» The seed and decision 27 use **syringes 5 ml** with the same numbers. Rendered: «عندك 900 علبة سرنجات 5 مل وتبيع 20 علبة باليوم. التغطية المستهدفة 30 يوم ومخزون الأمان 7 أيام، يعني تحتاج 740 علبة. الفائض 160 علبة، والسوق طلب 400 علبة الشهر اللي فات، فيقترح تعرض 160 علبة.» / "You have 900 boxes of 5 ml syringes and sell 20 a day. Target cover is 30 days and safety stock 7 days, so you need 740 boxes. The surplus is 160, and the market asked for 400 last month, so it suggests listing 160." Check: (30 + 7) × 20 = 740, and 900 − 740 = 160 ✓ | `example` |
| — | Separator | | |
| Feedback | Row: Body-strong, then 2 Outline sm buttons | «أفادتك المقالة؟» / "Was this article helpful?"; «إيه، أفادتني» / "Yes, it helped"; «لا» / "No" | `POST help/feedback` |

**The worked example (decision 27 + 68).** The example's numbers are **static copy**, not computed live. The formula text mentions Settings, so the 30 and 7 match the seed thresholds (`targetCoverDays` 30, `safetyStockDays` 7). If an admin changes the thresholds, the article doesn't change. That is acceptable for help content, and is noted as Q16's sibling.

**Articles without structured fields.** The other 48 articles keep only `body` (markdown-lite with `**bold**`). Render `body` as paragraphs with `<strong>`; there are no steps, formula or example blocks. The seed art-034 `body` becomes the `example` field after the rewrite above.

**Feedback `_proposed` behaviour.**
- Clicking either button replaces the row with Caption text: «شكرًا، وصلنا رأيك» / "Thanks for your feedback".
- On "No", the text adds an inline link «افتح تذكرة» / "Open a ticket" that opens `?ticket=1&topic=<topicId>`.
- One vote per user per article; a second vote overwrites the first.

**Side column (360):**
- **Related card.** «مقالات قريبة» / "Related articles". ListRows with a `document-text` icon and the title, linking to `/help/articles/[id]`, in this Figma order:

  | Figma title | Proposed relatedIds |
  |---|---|
  | «وش معنى أيام التغطية؟» / "What are days of cover?" | ⚠ not in the seed (Q10) |
  | «كيف أعدّل حدود المساعد؟» / "How do I change the assistant’s limits?" | ⚠ not in the seed |
  | «ليش التشغيلة الأقرب انتهاءً تنعرض أول؟» / "Why are earliest-expiring batches listed first?" | ⚠ not in the seed |
  | «كيف يقترح المساعد سعر العرض؟» / "How does the assistant suggest a price?" | ⚠ not in the seed |

  Proposal: the lead maps these titles onto existing topic-stock articles (art-035…041) by renaming them, and sets art-034 `relatedIds`. Fallback: when `relatedIds` is missing, use the other articles in the same topic, `top` ones first, at most 4.
- **Help Bar.** `nabdi/help-bar.jsx`: «ما لقيت جوابك؟» / "Didn’t find your answer?"; «كلّم فريق نبضي أو افتح تذكرة دعم» / "Talk to the Nabdi team or open a ticket". It opens `?ticket=1&topic=<article.topicId>`.

**Article not found** → `notFound()`, using the app's 404.

### 4.6 Ticket sheet (`?ticket=1`) — never app-only

The sheet is `side="end"`, 400 wide. Close, «إلغاء» or Esc removes `ticket`, `topic` and `order` from the URL.

| # | Field | DS | Copy AR / EN | Data / prefill | Validation |
|---|---|---|---|---|---|
| 0 | Header | SheetHeader | «افتح تذكرة دعم» / "Open a support ticket"; «نرد عليك خلال ساعتين في أوقات العمل.» / "We reply within 2 hours during working hours." | | |
| 1 | Topic | Select (DS) | «الموضوع» / "Topic"; options are the 6 topic titles plus «شي ثاني» / "Something else" (`other`) `_proposed` | `?topic=` or empty with placeholder «اختر الموضوع» / "Choose a topic" `_proposed`. Figma's example value is «الاستلام والمرتجعات» | required → `topicNotFound` |
| 2 | Order number | Input (LTR) | «رقم الطلب» / "Order number". Hint `_proposed`: «اختياري · أمر شراء أو طلب بيع أو فاتورة» / "Optional · a PO, sales order or invoice". Placeholder `_proposed` «PO-1448-…» | `?order=`. Figma's example is «PO-1448-0212» ⚠ (not in the seed; a seed example is PO-1448-116) | optional. When filled, it must match an existing PO, SO, RFQ or invoice id → `orderRefInvalid`. The server stores `{type, id}` |
| 3 | Description | Textarea | «وش المشكلة؟» / "What’s the problem?"; placeholder `_proposed` «اكتب اللي صار بالتفصيل…» / "Tell us what happened…". Figma's example text: «وصلتنا شحنة أمر الشراء ناقصة 2 كرتون شاش معقّم، وأبي أعرف كيف أسجّل النقص.» / "The PO shipment arrived 2 cartons of sterile gauze short, and I want to know how to log it." | | required, 10–2000 characters → `descriptionInvalid` |
| 4 | Attach | Outline `paperclip-2` | «أرفق صورة أو ملف» / "Attach a photo or file" | Mock: picking a file adds a chip with the file name and a remove ✕; it stores `{name, size}` only, with no upload (§2.D #3, Q8) | max 3 files, 5 MB each → `attachmentInvalid` `_proposed` |
| 5 | Reply channels | ChannelRows (whatsapp, sms, email) | «كيف نرد عليك؟» / "How should we reply?" | Defaults: WhatsApp ✓ and Email ✓, SMS ✗. Details are the user's `mobile` and `email` (fallback org). ⚠ Figma shows 0554187721 / purchasing@… | at least 1 → `channelsInvalid`. **Never app-only**: there is no in-app-only option |
| 6 | Footer | SheetFooter, primary first | «أرسل التذكرة» / "Send ticket", «إلغاء» / "Cancel" | | |

**Send.** `POST help/ticket` creates the ticket with the next number. The seed's highest is TCK-0142, so the next is **TCK-0143**; ⚠ the Figma toast says TCK-0151 (Q11). The server then sends a confirmation through `sendToAddressLocked` on the chosen channels (template `ticket-received`). Print isn't allowed, which matches `sendToAddressLocked`.

**Toast** (Tone Success): «انرسلت التذكرة {id}» / "Ticket {id} sent". Body «بنرد عليك على {channels} خلال ساعتين.» / "We’ll reply by {channels} within 2 hours." `{channels}` is the list of channels that actually went (`sentVia`), joined with `Intl.ListFormat` («واتساب والإيميل» / "WhatsApp and email"). If every channel was skipped, there is no toast; show the inline error `notSent`.

**Where the sheet opens from.** The Help page header button, the Contact card's primary button, the Article Help Bar, the feedback "No" link, the No results button, and (cross-module, optional for the lead) the PO, SO and invoice detail pages via `/help?ticket=1&order=<id>&topic=<topic>`.

### 4.7 No results

The search input keeps the query (Figma: «تأمين طبي»). Below the search card, a full-width card holds the DS Empty with icon `message-question`:
- Title «ما لقينا نتايج لـ «{q}»» / "No results for “{q}”". ⚠ The EN frame capitalises the query ("Medical insurance"); render it as typed.
- Body «جرّب كلمة ثانية، أو افتح تذكرة ويرد عليك فريق نبضي خلال ساعتين.» / "Try another word, or open a ticket and the Nabdi team will reply within 2 hours."
- Primary «افتح تذكرة دعم», which opens `?ticket=1`.

Topics and FAQ are hidden; the side column (Contact and Tickets) stays.

### 4.8 States

- **Loading `_proposed`:** a skeleton search card, a skeleton grid of 6 topic cards, and a skeleton FAQ and side column.
- **Error `_proposed`:** «ما قدرنا نحمّل المساعدة» / "We couldn’t load Help", with the shared error body and `common.tryAgain`. The Contact numbers must still render in the error state if `helpContact` loaded. Otherwise show a static fallback line «تقدر تكلمنا على 920 000 000» from the seed via the message `states.errorContact_proposed`, so the user is never stuck.

### 4.D DS gaps (Help)

1. There is no search results list design; compose it from ListRow (4.1).
2. The topic page and "See all questions" page aren't designed (Q18).
3. The attachment picker is a mock; there is no DS file chip, so use Badge Secondary with an ✕ button.
4. Help Loading and Error states aren't designed.
5. The article's numbered steps use Badge as a number marker, which is a local composition.
6. The feedback "thanks" state isn't designed.

### 4.C Copy problems (Help)

1. Contact numbers, email and hours differ from the seed placeholders (the seed wins).
2. FAQ titles 2 and 4 and the art-034 title differ from the seed (Figma wins, decision 67).
3. The example uses Omeprazole; the seed and decision 27 use syringes.
4. Related article titles don't exist in the seed.
5. The toast says TCK-0151 against the seed's next number, TCK-0143.
6. The order number PO-1448-0212 doesn't exist in the seed.
7. «تقرأها في 4 دقايق»: for 1 or 2 minutes, AR needs ICU («دقيقة» / «دقيقتين»).
8. The EN No results title capitalises the query.

### 4.M Messages (`messages/{ar,en}/help.json`)

Article content (titles, leads, steps, formula, example) lives in the **seed** (`articles.json`, `{ar, en}` fields), not in messages. Topic titles and descriptions are seed fields too.

**AR**

```json
{
  "title": "المساعدة",
  "subtitle": "أجوبة سريعة، وشروحات خطوة بخطوة، وفريق نبضي جاهز يساعدك.",
  "crumbs": { "home": "الرئيسية", "help": "المساعدة" },
  "actions": {
    "openTicket": "افتح تذكرة",
    "openSupportTicket": "افتح تذكرة دعم",
    "seeAllQuestions": "شوف كل الأسئلة",
    "readArticle_proposed": "اقرأ المقالة كاملة",
    "sendTicket": "أرسل التذكرة",
    "cancel": "إلغاء",
    "close_proposed": "إغلاق",
    "attach": "أرفق صورة أو ملف",
    "removeFile_proposed": "شيل الملف",
    "clearSearch_proposed": "امسح البحث",
    "tryAgain": "جرّب مرة ثانية"
  },
  "search": {
    "title": "وش تبي تعرف؟",
    "placeholder": "دوّر في المساعدة… مثلًا: كيف أستلم شحنة",
    "label_proposed": "دوّر في المساعدة",
    "popular": "الأكثر بحثًا:",
    "resultsTitle_proposed": "{count, plural, one {نتيجة وحدة} two {نتيجتين} few {# نتايج} many {# نتيجة} other {# نتيجة}} لـ «{q}»",
    "allTitle_proposed": "كل المقالات",
    "noResultsTitle": "ما لقينا نتايج لـ «{q}»",
    "noResultsBody": "جرّب كلمة ثانية، أو افتح تذكرة ويرد عليك فريق نبضي خلال ساعتين."
  },
  "topics": {
    "title": "تصفّح حسب الموضوع",
    "count": "{count, plural, one {مقالة وحدة} two {مقالتين} few {# مقالات} many {# مقالة} other {# مقالة}}",
    "other_proposed": "شي ثاني"
  },
  "faq": {
    "title": "أكثر الأسئلة",
    "description": "اللي يسأل عنه أغلب المستخدمين هالشهر"
  },
  "contact": {
    "title": "كلّم فريق نبضي",
    "hours": "من {fromDay} إلى {toDay}، من {from} إلى {to}",
    "days": { "sun": "الأحد", "mon": "الاثنين", "tue": "الثلاثاء", "wed": "الأربعاء", "thu": "الخميس", "fri": "الجمعة", "sat": "السبت" },
    "whatsapp": "واتساب",
    "whatsappDetail": "{number} · نرد خلال {min} دقايق",
    "phone": "اتصال",
    "email": "الإيميل",
    "messageUs": "راسلنا",
    "call": "اتصل",
    "send": "أرسل"
  },
  "tickets": {
    "title": "تذاكري",
    "open": "{count, plural, =0 {ما عندك تذاكر مفتوحة} one {تذكرة مفتوحة وحدة} two {تذكرتين مفتوحة} few {# تذاكر مفتوحة} many {# تذكرة مفتوحة} other {# تذكرة مفتوحة}}",
    "lastReply": "{id} · آخر رد {when}",
    "closed": "{id} · انقفلت {when}",
    "opened_proposed": "{id} · انفتحت {when}",
    "when": {
      "minutes_proposed": "قبل {n} دقيقة",
      "hours": "{n, plural, one {قبل ساعة} two {قبل ساعتين} few {قبل # ساعات} many {قبل # ساعة} other {قبل # ساعة}}",
      "yesterday": "أمس",
      "date_proposed": "{date}"
    },
    "status": {
      "open_proposed": "مفتوحة",
      "in-progress": "قيد المعالجة",
      "resolved": "انحلّت"
    },
    "empty_proposed": "ما فتحت أي تذكرة للحين"
  },
  "article": {
    "meta": "آخر تحديث {date} · تقرأها في {min, plural, one {دقيقة} two {دقيقتين} few {# دقايق} many {# دقيقة} other {# دقيقة}}",
    "example": "مثال",
    "feedbackQuestion": "أفادتك المقالة؟",
    "feedbackYes": "إيه، أفادتني",
    "feedbackNo": "لا",
    "feedbackThanks_proposed": "شكرًا، وصلنا رأيك",
    "feedbackNoTicket_proposed": "تبي تكلمنا؟ افتح تذكرة",
    "related": "مقالات قريبة",
    "helpBarTitle": "ما لقيت جوابك؟",
    "helpBarBody": "كلّم فريق نبضي أو افتح تذكرة دعم"
  },
  "ticket": {
    "title": "افتح تذكرة دعم",
    "description": "نرد عليك خلال ساعتين في أوقات العمل.",
    "topic": "الموضوع",
    "topicPlaceholder_proposed": "اختر الموضوع",
    "order": "رقم الطلب",
    "orderHint_proposed": "اختياري · أمر شراء أو طلب بيع أو فاتورة",
    "problem": "وش المشكلة؟",
    "problemPlaceholder_proposed": "اكتب اللي صار بالتفصيل…",
    "filesHint_proposed": "لين 3 ملفات، كل ملف أقل من 5 ميغا",
    "channelsLegend": "كيف نرد عليك؟"
  },
  "toast": {
    "ticketSentTitle": "انرسلت التذكرة {id}",
    "ticketSentBody": "بنرد عليك على {channels} خلال ساعتين.",
    "ok": "تمام"
  },
  "states": {
    "loading_proposed": "نحمّل المساعدة…",
    "errorTitle_proposed": "ما قدرنا نحمّل المساعدة",
    "errorBody_proposed": "صار خلل في الاتصال. جرّب مرة ثانية، ولو تكرر الخطأ كلّم الدعم.",
    "errorContact_proposed": "تقدر تكلمنا على {phone}"
  }
}
```

**EN**

```json
{
  "title": "Help",
  "subtitle": "Quick answers, step-by-step guides, and the Nabdi team ready to help.",
  "crumbs": { "home": "Home", "help": "Help" },
  "actions": {
    "openTicket": "Open a ticket",
    "openSupportTicket": "Open a support ticket",
    "seeAllQuestions": "See all questions",
    "readArticle_proposed": "Read the full article",
    "sendTicket": "Send ticket",
    "cancel": "Cancel",
    "close_proposed": "Close",
    "attach": "Attach a photo or file",
    "removeFile_proposed": "Remove file",
    "clearSearch_proposed": "Clear search",
    "tryAgain": "Try again"
  },
  "search": {
    "title": "What do you need help with?",
    "placeholder": "Search help… e.g. how to receive a shipment",
    "label_proposed": "Search help",
    "popular": "Popular:",
    "resultsTitle_proposed": "{count, plural, one {# result} other {# results}} for “{q}”",
    "allTitle_proposed": "All articles",
    "noResultsTitle": "No results for “{q}”",
    "noResultsBody": "Try another word, or open a ticket and the Nabdi team will reply within 2 hours."
  },
  "topics": {
    "title": "Browse by topic",
    "count": "{count, plural, one {# article} other {# articles}}",
    "other_proposed": "Something else"
  },
  "faq": {
    "title": "Top questions",
    "description": "What most users asked about this month"
  },
  "contact": {
    "title": "Talk to the Nabdi team",
    "hours": "{fromDay} to {toDay}, {from} to {to}",
    "days": { "sun": "Sunday", "mon": "Monday", "tue": "Tuesday", "wed": "Wednesday", "thu": "Thursday", "fri": "Friday", "sat": "Saturday" },
    "whatsapp": "WhatsApp",
    "whatsappDetail": "{number} · replies within {min} min",
    "phone": "Phone",
    "email": "Email",
    "messageUs": "Message us",
    "call": "Call",
    "send": "Send"
  },
  "tickets": {
    "title": "My tickets",
    "open": "{count, plural, =0 {No open tickets} one {# open ticket} other {# open tickets}}",
    "lastReply": "{id} · last reply {when}",
    "closed": "{id} · closed {when}",
    "opened_proposed": "{id} · opened {when}",
    "when": {
      "minutes_proposed": "{n} min ago",
      "hours": "{n, plural, one {1 hour ago} other {# hours ago}}",
      "yesterday": "yesterday",
      "date_proposed": "{date}"
    },
    "status": {
      "open_proposed": "Open",
      "in-progress": "In progress",
      "resolved": "Resolved"
    },
    "empty_proposed": "You haven’t opened any tickets yet"
  },
  "article": {
    "meta": "Updated {date} · {min}-minute read",
    "example": "An example",
    "feedbackQuestion": "Was this article helpful?",
    "feedbackYes": "Yes, it helped",
    "feedbackNo": "No",
    "feedbackThanks_proposed": "Thanks for your feedback",
    "feedbackNoTicket_proposed": "Want to talk to us? Open a ticket",
    "related": "Related articles",
    "helpBarTitle": "Didn’t find your answer?",
    "helpBarBody": "Talk to the Nabdi team or open a ticket"
  },
  "ticket": {
    "title": "Open a support ticket",
    "description": "We reply within 2 hours during working hours.",
    "topic": "Topic",
    "topicPlaceholder_proposed": "Choose a topic",
    "order": "Order number",
    "orderHint_proposed": "Optional · a PO, sales order or invoice",
    "problem": "What’s the problem?",
    "problemPlaceholder_proposed": "Tell us what happened…",
    "filesHint_proposed": "Up to 3 files, under 5 MB each",
    "channelsLegend": "How should we reply?"
  },
  "toast": {
    "ticketSentTitle": "Ticket {id} sent",
    "ticketSentBody": "We’ll reply by {channels} within 2 hours.",
    "ok": "OK"
  },
  "states": {
    "loading_proposed": "Loading Help…",
    "errorTitle_proposed": "We couldn’t load Help",
    "errorBody_proposed": "Something went wrong with the connection. Try again, and contact support if it keeps happening.",
    "errorContact_proposed": "You can call us on {phone}"
  }
}
```

**Notes:**
- The AR WhatsApp detail is «نرد خلال 10 دقايق». For `min` values other than 3–10, AR needs ICU; the seed is 10, so the plain form is fine. Proposal: keep `{min}` plain and only allow 5, 10 or 15.
- The ticket channel rows reuse `ChannelRows` labels. `{channels}` in the toast uses `settings.channels.*` style in-sentence words, so add a shared `common.channelWords {whatsapp, sms, email}` (lead, §5.1 G).
- The Article step numbers are plain numbers inside a Badge, with no message.
- The Hijri `{date}` in `article.meta` uses the app's Hijri formatter («3 جمادى الآخرة 1448» / "3 Jumada II 1448").

### 4.X Contracts (Help)

`actionSession('help')` allows all roles (ALWAYS_ON).

| Action route | Body | Writes | Success | Errors |
|---|---|---|---|---|
| `POST /api/actions/help/ticket` | `{topicId \| 'other', orderRef?: string, description, attachments?: [{name, size, type}], channels: ['whatsapp'\|'sms'\|'email']}` | `tickets` (+ `{id: nextTicketId() → 'TCK-0143', subject: {ar, en}, topicId, orderRef: {type, id} \| null, description, attachments, channels, sentVia, status: 'open', createdAt: now, lastReplyAt: null, byUserId, branchId, channel: {whatsapp, sms, email}}`). Then `sendToAddressLocked({to, channels, template: 'ticket-received', params: {id}, ref: {type: 'ticket', id}, at})` | `{ticket, sentVia}` | 400 `topicNotFound` / `descriptionInvalid` / `channelsInvalid` / `attachmentInvalid`; 404 `orderRefInvalid` (no PO / SO / RFQ / invoice with that id); 409 `notSent` (every channel skipped) |
| `POST /api/actions/help/feedback` | `{articleId, helpful: boolean}` | `articleFeedback` upsert `{articleId, userId, helpful, at}` | `{articleId, helpful}` | 404 `articleNotFound` |

**Subject.** The design has no subject field. The server builds it from the first 60 characters of the description, cut at a word boundary, in the user's locale; the other locale gets the same text (Q22).

**Order ref parsing.** Trim the input and uppercase it, then match a prefix:
- `PO-` → purchaseOrder
- `SO-` → salesOrder
- `RFQ-` → rfq
- `INV-` → invoice (sales)
- otherwise, look it up in purchase invoices (`NV-…`, `WH-INV-…`)

**Reads** (`src/lib/server/help.js`):
- `helpHome({q, userId})` returns `{topics: [...{count}], popular, faq, contact, tickets: [...view], results | null}`.
- `helpArticle(id)` returns `{article, topic, related}`.
- `helpTopic(id)` returns the topic and its article list (`_proposed`).
- The pure helpers live in `src/lib/domain/help-view.js` with unit tests: `searchArticles(articles, q, locale)`, `normaliseArabic`, `ticketLine(ticket, now)`, `openTicketCount`, `relatedFor(article, articles)`.

---

## 5. Plumbing (lead, before the builders start)

### 5.1 Shared changes

**A. Collections and fields** (seed + `DATA_MODEL.md`)

| Collection | Change | Why |
|---|---|---|
| `org` | `initials {ar:'صر', en:'AR'}`; `logo` (null \| data URL); `paymentMethods.terms` (boolean; seed `true`, because `termsDays` 30 and the limit are set); `bank.holder` per locale | Company avatar, logo upload, Payment terms switch (decision 69) |
| `org.branches[]` | AR `area` aligned to Figma («الرياض · حي النخيل»); `modules` keys for the 11 switchable modules (missing key = on) | §2.2, decision 61 |
| `users` | `invitedAt`, `inviteExpiresAt` (+7 d), `invitedBy`, `inviteSentVia`, `status: 'active'\|'invited'\|'inactive'` (seed: majed `invited`, so give him `invitedAt` 2026-12-08, `inviteExpiresAt` 2026-12-15) | Invite sheet (decision 62) |
| `notifications` | `readBy: string[]` (migrated from `read`); `branchId?`; `dedupeKey?`; keep `read` until every reader uses `readBy` | decision 63 |
| `settings.notifications` | `types {orders, stock, payments, assistant}` (all true); `quietHours.on` (true); `email.summary` ('daily'); `sms.number` (= org.mobile); `email.address` (= org.purchasingEmail) | Sheet (decision 65) |
| `helpTopics` | `description {ar, en}` (Figma copy), Figma icons, start title AR «البداية مع نبضي سبلاي» | decision 67 |
| `articles` | `lead`, `stepsTitle`, `steps[]`, `formula {title, body}`, `example`, `updatedAt`, `readMinutes`, `relatedIds[]`, `popularOrder`, `topOrder` (all `{ar, en}` where text). art-034 is fully structured with the Figma copy and syringes (decision 27). art-016, 032, 033 and 042 get a `lead` (the FAQ answer). FAQ titles 033 and 042 are aligned to Figma | decision 67 |
| `tickets` | `description`, `attachments`, `channels`, `sentVia`, `byUserId`, `branchId`; status adds `open` | decision 66 |
| `articleFeedback` (**new**, `[]`) | `{articleId, userId, helpful, at}` | decision 70 |
| `helpContact` | `hours` as `{days:['sun','thu'], from:'08:00', to:'22:00'}` (drop the hard-coded text) | §4.4 |

**B. Shared notification writer: `src/lib/server/notifications-core.js`**
- `notifyLocked(store, {kind, ref, params, at, branchId, dedupeKey})` is called **inside** an existing lock. It:
  - assigns the next `ntf-NNN`;
  - sets `readBy: []`;
  - skips the write if a row with the same `dedupeKey` exists;
  - then fans out to channels via `outbound.sendToAddressLocked`. The fan-out follows `settings.notifications`: the `types` gate, `whatsapp.urgentOnly`, and quiet hours, where only urgent kinds go out between `from` and `to`. In-app always gets the row.
- `invoices-core.js` line 214's private `notify()` is replaced by `notifyLocked`. Its kinds stay `payment-received` and `payment-confirmed`.
- **New writers** (one line each in existing cores, lead or the owning builder, Q12):

  | Event | Kind |
  |---|---|
  | `purchase-orders` ship (provider side) | po-shipped |
  | `sales-orders-core` create | so-new |
  | rfq offer submit | rfq-offer |

- **Derived kinds** (batch-expiring, low-stock, reorder, invoice-overdue, provider-invoice-due) come from a lazy **sweep**: `sweepNotificationsLocked(store, today)`. It runs at most once per `settings.today` from `notificationsPage` and `shellCounts`, and uses dedupe keys like `batch-expiring:B-2609-0233:2026-12-10`. In the demo the seed rows already exist, so the sweep must not duplicate them: the seed rows get matching `dedupeKey`s.
- Urgent kinds (decision 65): invoice-overdue, batch-expiring, low-stock, provider-invoice-due.

**C. `src/lib/domain/notifications.js`** (pure, unit-tested; shared by counts, Notifications and the writer)
- `NOTIFICATION_TABS`
- `notificationTab(kind)` and `notificationModule(kind)`
- `notificationTarget(n)`, which returns a route string
- `isNotificationVisible(n, {user, role})`, role-based per §2.9 #7
- `isUnread(n, userId)`
- `groupOf(at, today)`
- `relativeTime(at, {today, now})`, which returns `{key, values}` for `t()`
- `URGENT_KINDS`

**D. `counts.js`.** `shellCounts.notifications` becomes the count of rows that pass `isNotificationVisible` and `isUnread` for the session user. `shellCounts` needs the session `{user, role}`; check its callers.

**E. Visibility and shell**
- `domain/visibility.js`: add `stock` to `BRANCH_LOCKED_ON`. Every branch holds stock, and §2.2 shows it as always on. The branch-modules action rejects `stock`, `settings` and the ALWAYS_ON keys with `moduleLocked`.
- `SUB_CRUMBS` entries:

  | Route | Crumb AR / EN |
  |---|---|
  | settings sections | «بيانات المنشأة» … from `settings.nav.*` |
  | `/help/articles/[id]` | the topic title, then the article title |
  | `/help/topics/[id]` | the topic title |
  | notification tabs | none: tabs aren't crumbs |

- `formatClockWords(hhmm, locale)` goes in `src/lib/format.js` (§3.M note), with tests for 08:00, 22:00, 07:00, 12:00, 16:00 and 18:00.
- `nextTicketId(tickets)` goes in `domain/ids.js`.

**F. `supply/channel-rows.jsx`.** Add an optional `inApp` row (`{inApp: {label, hint}}`, always checked) and a per-row `disabled`. Add a `details` override for the WhatsApp line («{number} · العاجل بس»). Update the DS showcase entry.

**G. Common messages** (`messages/*/common.json`): new `errors.*`. The copy is `_proposed`, so the design chat confirms it.

| key | AR | EN |
|---|---|---|
| crInvalid | «رقم السجل التجاري لازم يكون 10 أرقام» | "The commercial registration must be 10 digits" |
| vatNoInvalid | «الرقم الضريبي لازم يكون 15 رقم ويبدأ وينتهي بـ 3» | "The VAT number must be 15 digits, starting and ending with 3" |
| nationalAddressInvalid | «اكتب العنوان الوطني كامل (4 حروف و4 أرقام)» | "Enter the full national address (4 letters and 4 digits)" |
| ibanInvalid | «الآيبان لازم يبدأ بـ SA وفيه 24 خانة» | "The IBAN must start with SA and have 24 characters" |
| holderInvalid | «اكتب اسم صاحب الحساب» | "Enter the account holder’s name" |
| noPaymentMethod | «اختر طريقة دفع وحدة على الأقل» | "Pick at least one payment method" |
| thresholdInvalid | «الرقم هذا برا الحدود المسموحة» | "This number is outside the allowed range" |
| autoApproveAboveLimit | «حد الاعتماد التلقائي ما يصير أعلى من حد مسؤول المشتريات» | "The auto-approve limit can’t be above the purchasing officer’s limit" |
| moduleLocked | «هالوحدة لازم تبقى شغالة في كل الفروع» | "This module has to stay on in every branch" |
| moduleOff | «هالوحدة موقّفة في هالفرع» | "This module is off for this branch" |
| userExists | «فيه مستخدم بنفس الجوال أو الإيميل» | "A user with this mobile or email already exists" |
| roleNotFound | «الدور هذا مو موجود» | "This role doesn’t exist" |
| userNotFound | «المستخدم هذا مو موجود» | "This user doesn’t exist" |
| notInvited | «المستخدم هذا فعّل حسابه» | "This user has already activated their account" |
| notSent | «ما قدرنا نرسل على أي قناة، جرّب قناة ثانية» | "We couldn’t send on any channel; try another one" |
| logoInvalid / logoTooBig | «الشعار لازم يكون صورة PNG أو JPG أو SVG» / «الشعار أكبر من 1 ميغا» | "The logo must be a PNG, JPG or SVG image" / "The logo is over 1 MB" |
| notificationNotFound | «الإشعار هذا مو موجود» | "This notification doesn’t exist" |
| tabInvalid / summaryInvalid | «اختيار غير صحيح» | "Invalid choice" |
| topicNotFound | «اختر الموضوع» | "Choose a topic" |
| descriptionInvalid | «اكتب المشكلة بـ 10 حروف على الأقل» | "Describe the problem in at least 10 characters" |
| orderRefInvalid | «ما لقينا طلب بهالرقم» | "We couldn’t find an order with this number" |
| attachmentInvalid | «لين 3 ملفات، كل ملف أقل من 5 ميغا» | "Up to 3 files, under 5 MB each" |
| articleNotFound | «المقالة هذي مو موجودة» | "This article doesn’t exist" |
| typeInvalid / cityInvalid / branchExists | «اختر من القائمة» / «اختر من القائمة» / «فيه فرع بنفس الاسم» | "Pick from the list" / "Pick from the list" / "A branch with this name already exists" |

Also add `common.channelWords {whatsapp: «واتساب» "WhatsApp", sms: «رسالة SMS» "SMS", email: «الإيميل» "email"}` and `common.tryAgain` «جرّب مرة ثانية».

### 5.2 Decisions 60–70 (proposed for `DATA_MODEL.md`)

| # | Decision |
|---|---|
| 60 | **Settings writes are admin only.** `actionSession('settings')` + role check (`role.modules === '*'`). Non-admins: Settings is not in their sidebar. A direct URL renders the `noAccess_proposed` state, not a redirect (Q15). |
| 61 | **Branch modules.** 11 switchable modules in three Figma groups plus three `_proposed` rows. A group switch writes `branch.modules[key]` for each module and `branch.buy` / `branch.sell` together. Locked: stock, settings, dashboard, notifications, help. Turning a module off hides it for new work only; open records keep working (§2.9). |
| 62 | **User invites.** Status `invited` until activation (activation is not built; demo only). The link is valid 7 days; after that, `inviteExpired` is a derived status. Sent through `sendToAddressLocked` on the chosen channels (no print). Branch `all` sets `branchIds` to every branch. |
| 63 | **Notification read state is per user** (`readBy`). Visibility is by **role** module and branch access. A branch-hidden module doesn't hide rows. Counts and the badge use the same filter. |
| 64 | **One notification writer** (`notifyLocked`) with dedupe keys. Kind → tab / module / target / icon / tone live in one domain table. Derived kinds come from a lazy daily sweep. |
| 65 | **Notification preferences are org-level** (`settings.notifications`) and admin-editable. Types gate only the outbound channels; the in-app list shows everything. Urgent kinds bypass quiet hours and `urgentOnly`. |
| 66 | **Support tickets** are org-level: everyone sees all of them. Numbered `TCK-NNNN` from the highest existing id. Confirmation always goes out on at least one outbound channel (never app-only). Attachments store metadata only. |
| 67 | **Help content follows Figma copy.** Topic and article copy in the seed is aligned to Figma (titles, descriptions, FAQ, art-034). Entity numbers in examples follow the seed and decision 27 (syringes). Contact details stay as seed placeholders. |
| 68 | **Thresholds.** Saved values feed `domain/stock` (cover / near-expiry), listings (min margin, max discount), PO auto-approve (`autoApprovePoUnderHalalas`) and the assistant engine from the **next** run. Saved recommendations are not recalculated (Q16). Bounds: cover 1–180, lead time 0–60, safety 0–60, window 7–365, margin 0–90, discount 0–90; auto-approve ≤ the purchasing role's `poLimitHalalas`. |
| 69 | **Payment & VAT.** `vatRatePct`, `invoicePrefix` and `nextInvoiceNo` are read-only in the UI (statutory / system-numbered, Q6). New `paymentMethods.terms` boolean and `org.initials`. `pricesIncludeVat` affects only new listings and new invoices. |
| 70 | **Help search and feedback.** Server-side search over the title and body in the current locale with Arabic normalisation; title hits first. One feedback vote per user per article (upsert). |

### 5.3 Open questions

| # | Question | Proposal used in this map |
|---|---|---|
| Q1 | Notification read state: per user or global? | Per user (`readBy`); fall back to `read` until migrated |
| Q2 | Notification preferences and numbers: per user or org? | Org (seed shape); per user later |
| Q3 | Which modules does the branch modules card switch, and does it show all 11? | 3 Figma groups + invoices / reports / providers rows `_proposed` |
| Q4 | Which branch does the modules card show by default? | `?branch=`, else the first branch with a module off, else the session branch |
| Q5 | "Users per branch": from `branchIds` or `branchId`? | Count of users whose `branchIds` include the branch (all-branch users count everywhere) |
| Q6 | Are the VAT rate, invoice prefix and next number editable? | Read-only |
| Q7 | Is the org name edited per locale? | Edit the current locale only; the other is kept |
| Q8 | Logo and attachment upload: real storage? | Logo as a data URL in `org.logo` (≤ 1 MB); ticket attachments metadata only |
| Q9 | Align the seed help copy to Figma? | Yes (decision 67) |
| Q10 | The 4 related-article titles aren't in the seed | Rename 4 topic-stock articles to them, or fall back to same-topic articles |
| Q11 | New ticket number: TCK-0151 (Figma) or TCK-0143 (seed)? | TCK-0143 |
| Q12 | Who writes po-shipped / so-new / rfq-offer, and are derived kinds swept? | One line in each core + a lazy daily sweep |
| Q13 | Notifications whose module is hidden | Role-hidden: not listed; branch-hidden: listed and opens |
| Q14 | "This week" definition | 2–6 days before today; older is "Earlier" |
| Q15 | A non-admin opens `/settings` | `noAccess_proposed` state, no redirect |
| Q16 | Does saving thresholds re-run the assistant? | No; the next run uses them |
| Q17 | Add branch, row ⋯ menus, role editor not designed | Add branch sheet `_proposed`; menus with resend invite / change role `_proposed`; no role editor |
| Q18 | Topic pages and "See all questions" not designed | `/help/topics/[topicId]` + `/help/topics/all` with ListRows |
| Q19 | Invite mobile: plain Input (Figma) or the Phone Input Group (Company)? | Phone Input Group for consistency |
| Q20 | Ticket detail / conversation page not designed | Ticket rows not links in v1 |
| Q21 | Article "updated" Hijri date 3 Jumada II 1448: which Gregorian date? | Store `updatedAt` Gregorian; check with the app's Umm al-Qura converter |
| Q22 | Tickets have no subject field in the design | Derive it from the description (first 60 characters) |

### 5.4 Counts and cross-module links

- **Sidebar badges:** Notifications = the per-user unread visible count (5 for u-reem). Help and Settings have no badge.
- **Thresholds →**
  - `domain/stock.js`: cover days, near-expiry window
  - `domain/listings.js`: min margin, max discount
  - `server/purchase-orders.js`: the auto-approve limit
  - `domain/assistant.js`: target cover, lead time, safety stock
  - `settings.thresholds.nearExpiryAlerts`, which gates batch-expiring outbound channels
- **Payment & VAT →** `invoices-core.js` (`vatRatePct`, `pricesIncludeVat`, `termsDays`, `bank.payoutLabel`), checkout payment options (`paymentMethods.*`, `cardSettlementDays`).
- **Company →** invoice and PO print headers (`org.name`, CR, VAT, logo when `documents.printLogo`), Hijri-first on documents and exports.
- **Branch modules →** `isModuleVisible`, the existing `branchDoesNotSell` / `branchDoesNotBuy` checks, and the new `moduleOff`.
- **Users →** the shell user card (`user.title`; drop `DEMO_USER`), approvers (`settings.approverUserId`).
- **Notifications →** deep links into PO, SO, stock, assistant, compare and invoices (§3.1 table).
- **Help ←** PO, SO and invoice details can link "Open a ticket" with `?ticket=1&order=<id>` (optional, lead's call); the Dashboard help tile links to `/help`.

### 5.5 Builder split (3 builders, in parallel after §5.1)

The **lead** owns everything shared: seed and DATA_MODEL changes (A), `server/notifications-core.js` and the `invoices-core` swap (B), `domain/notifications.js` (C), `counts.js` (D), `visibility.js`, `SUB_CRUMBS`, `format.js`, `ids.js` (E), `supply/channel-rows.jsx` (F), `messages/*/common.json` (G), the shell, and `design-sync.json`.

| Builder | Owns (folders and files) | Delivers |
|---|---|---|
| **B1 Settings** | `src/app/[locale]/(app)/settings/**`, `src/components/settings/**`, `src/app/api/actions/settings/**`, `src/lib/server/settings.js`, `src/lib/domain/settings-view.js`, `messages/{ar,en}/settings.json`, tests for these | §2 in full: 5 sections, the Invite sheet, toasts, states, the modules card, the `_proposed` Add branch sheet and row menus |
| **B2 Notifications** | `src/app/[locale]/(app)/notifications/**` (layout + 4 tab pages), `src/components/notifications/**`, `src/app/api/actions/notifications/**`, `src/lib/server/notifications.js` (page reads only; the writer is the lead's), `src/lib/domain/notifications-view.js`, `messages/{ar,en}/notifications.json`, tests | §3 in full: list, groups, rows, the Channels card, the settings sheet, mark read / all read, states |
| **B3 Help** | `src/app/[locale]/(app)/help/**` (incl. `articles/[articleId]`, `topics/[topicId]`), `src/components/help/**`, `src/app/api/actions/help/**`, `src/lib/server/help.js`, `src/lib/domain/help-view.js`, `messages/{ar,en}/help.json`, tests | §4 in full: help centre, search / no results, topics, FAQ, contact, tickets, the article page, feedback, the ticket sheet |

Rules:
- No builder edits another builder's folders or the lead's shared files. A builder who needs a shared change asks the lead.
- B2 must not write notifications. B1's invite and B3's ticket use `sendToAddressLocked` directly; neither creates notification rows.
- All three use `ListRow`, `ChannelRows`, `SectionNav` / Segmented, and `Sheet side="end"` from the existing kit.

---

## 6. design-sync.json completeness (pages `3:3` → `3:17`)

**Today:** `design-sync.json` → `frames` is **empty `[]`**, so **every frame below is missing**. `local` lists the Supply Sidebar/Rail, the app shell, summary-box, rating, channel-rows, section-nav, action-row and quantity-stepper. **`supply/list-row.jsx` (`ListRow`) is missing from `local`**, and Waves 5–6 lean on it; add it.

**Proposed entry shape** (one per screen; the lead fills it):

```json
{ "figma": "147:60", "frame": "Settings / Company", "route": "/settings/company", "overlay": null, "dir": "rtl", "width": 1440,
  "twins": { "ar768": "147:1261", "en1440": "151:6349", "en768": "151:7659" } }
```

For an overlay frame: `"route"` is the page under it, and `"overlay"` is the query or state (`"?invite=1"`, `"toast:inviteSent"`, `"state:loading"`).

Columns below: AR 1440 / AR 768 / EN 1440 / EN 768 → route + overlay. "—" means no frame at that size.

### 3:3 Dashboard
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Overview | 7:72 | 14:1818 | 27:14393 | 27:15551 | `/dashboard` |
| Purchasing | 12:852 | 14:2773 | 27:18500 | 27:19611 | `/dashboard/purchasing` |
| Sales | 13:1335 | 14:3527 | 27:22577 | 27:23709 | `/dashboard/sales` |
| Loading / Empty / Error | 16:3214 / 16:3800 / 16:4317 | — | 27:24637 / 27:25367 / 27:26138 | — | `/dashboard` state:loading / empty / error |

### 3:4 Stock
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Products | 31:60 | 41:6627 | 43:12991 | 43:14387 | `/stock` |
| Batches | 34:986 | 41:7423 | 43:15483 | 43:16769 | `/stock/batches` |
| Near expiry | 35:1578 | 43:6658 | 43:17761 | 43:19062 | `/stock/near-expiry` |
| Movements | 36:2163 | 43:7526 | 43:20038 | 43:21232 | `/stock/movements` |
| Product | 39:2712 | 43:8190 | 43:22141 | 43:23251 | `/stock/products/[id]` |
| Add batch | 40:3200 | 43:8741 | 43:26352 | 43:29280 | `/stock` `?sheet=add-batch` |
| Write-off | 40:4389 | 43:9372 | 43:27926 | 43:30540 | `/stock/products/[id]`, write-off dialog (client state) |
| Loading / Empty / Error | 40:5794 / 40:6359 / 40:6812 | — | 43:24138 / 43:24871 / 43:25600 | — | `/stock` states |

### 3:5 Smart assistant
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Recommendations | 47:59 | 49:5128 | 51:8693 | 51:10749 | `/assistant` |
| Math | 48:893 | 50:5813 | 51:18712 | 51:24924 | `/assistant` `?rec=<id>`, overlay `math` |
| Edit | 48:1639 | 50:6148 | 51:20311 | 51:26294 | `/assistant` `?rec=<id>`, overlay `edit` |
| Dismiss | 48:2721 | 50:6430 | 51:21904 | 51:27645 | `/assistant` `?rec=<id>`, overlay `dismiss` |
| Accepted | 48:4227 | 50:6704 | 51:23460 | 51:28972 | `/assistant` toast:accepted |
| Product analysis | 49:3188 | 49:6219 | 51:12237 | 51:13525 | `/assistant/analysis` |
| History | 49:4310 | 49:6921 | 51:14433 | 51:15609 | `/assistant/history` |
| Loading / Empty / Error | 50:8930 / 50:9497 / 50:9953 | — | 51:16500 / 51:17225 / 51:17948 | — | `/assistant` states |

### 3:6 RFQs
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| My RFQs | 53:59 | 62:4556 | 65:7004 | 65:8796 | `/rfq` |
| Detail | 56:1388 | 63:4700 | 65:11890 | 65:13002 | `/rfq/[id]` |
| New | 58:1396 | 64:4864 | 65:13890 | 65:15917 | `/rfq/new` |
| Send | 58:2630 | 64:24774 | 65:14885 | 65:16696 | `/rfq/new`, send step / dialog |
| Incoming | 60:2254 | 62:5220 | 65:17530 | 65:20325 | `/rfq/incoming` |
| Submit offer | 61:2831 | 64:5627 | 65:18799 | 65:21179 | `/rfq/incoming` `?sheet=offer` |
| Loading / Empty / Error | 64:23541 / 64:23696 / 64:23844 | — | 65:22291 / 65:23007 / 65:23725 | — | `/rfq` states |

⚠ Stray page-level nodes on 3:6: `62:6503` "Card / Status", `62:6504`, `62:6510`, `62:6511`. Not screens; leave them out of design-sync and tell the design chat.

### 3:7 Compare prices
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Awaiting | 67:59 | 68:3477 | 69:4883 | 69:7524 | `/compare` |
| Awarded | 67:1363 | 68:4433 | 69:6443 | 69:8539 | `/compare/awarded` |
| RFQ-058 | 68:1287 | 68:5099 | 69:9400 | 69:10391 | `/compare/[rfqId]` |
| Award dialog | 68:2073 | 68:5660 | 69:11166 | 69:13219 | `/compare/[rfqId]` `?award=<offerId>` |
| Awarded toast | 68:2499 | — | 69:12201 | — | toast:awarded |
| Loading / Empty / Error | 68:5866 / 68:6010 / 68:6152 | — | 69:14043 / 69:14752 / 69:15463 | — | `/compare` states |

### 3:8 Purchase orders
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| In progress | 72:59 | 73:6097 | 78:6092 | 78:9845 | `/purchase-orders` |
| Approval | 72:1384 | 73:6783 | 78:7743 | 78:10946 | `/purchase-orders/approval` |
| Completed | 72:2162 | 73:7419 | 78:8749 | 78:11711 | `/purchase-orders/completed` |
| PO-125 | 73:1811 | 73:8082 | 78:12563 | 78:13524 | `/purchase-orders/[id]` |
| Approve dialog | 73:2602 | 73:8616 | 78:14289 | 78:16393 | `/purchase-orders/[id]` `?approve=1` |
| Toast | 73:2883 | — | 78:15356 | — | toast:approved |
| Loading / Empty / Error | 73:9063 / 73:9201 / 73:9337 | — | 78:17216 / 78:17931 / 78:18652 | — | states |

### 3:9 Receiving & returns
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Awaiting | 74:59 | 74:2966 | 78:25956 | 78:29149 | `/receiving` |
| Receipts | 74:1357 | 74:3811 | 78:27005 | 78:29955 | `/receiving/receipts` |
| Returns | 74:2161 | 74:4473 | 78:28100 | 78:30807 | `/receiving/returns` |
| Receive | 75:3109 | 76:5788 | 78:31613 | 78:32546 | `/receiving/[poId]` |
| Confirm | 76:3492 | 76:6553 | 78:33371 | 78:35462 | `/receiving/[poId]` confirm dialog |
| Toast | 76:3842 | — | 78:34336 | — | toast:received |
| Return sheet | 76:4235 | 76:6671 | 78:36337 | 78:37545 | `/receiving/returns` `?return=new` |
| Loading / Empty / Error | 76:7539 / 76:7676 / 76:7811 | — | 78:38510 / 78:39225 / 78:39937 | — | states |

### 3:10 Marketplace
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| All products | 84:929 | 92:4625 | 95:7247 | 95:11405 | `/marketplace` |
| Deals | 86:927 | 92:5625 | 95:9031 | 95:12640 | `/marketplace/deals` |
| Bought before | 86:2389 | 92:6275 | 95:10283 | 95:13621 | `/marketplace/bought-before` |
| Product | 87:1983 | 93:6111 | 95:14460 | 95:15475 | `/marketplace/products/[productId]` |
| Cart | 89:2419 | 93:6707 | 95:16257 | 95:18698 | `/marketplace/cart` |
| Checkout | 90:2818 | 93:7124 | 95:17162 | 95:19368 | `/marketplace/checkout` |
| Placed | 90:3538 | 93:7515 | 95:17995 | 95:19997 | `/marketplace/placed` |
| Loading / Empty / Error | 90:3981 / 90:4150 / 90:4304 | — | 95:20504 / 95:21321 / 95:22134 | — | states |

### 3:11 My listings
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Active | 98:59 | 103:4933 | 106:8534 | 106:12368 | `/listings` |
| Paused | 98:1409 | 103:5998 | 106:10228 | 106:13511 | `/listings/paused` |
| Ended | 98:2216 | 103:6665 | 106:11275 | 106:14318 | `/listings/ended` |
| Gauze listing | 99:1834 | 103:7327 | 106:15171 | 106:21201 | `/listings/[id]` |
| New listing | 100:3308 | 103:7983 | 106:16256 | 106:23005 | `/listings` `?sheet=new` |
| Published toast | 100:3617 | — | 106:17611 | — | toast:published |
| Pause dialog | 100:4994 | 103:7892 | 106:18820 | 106:22077 | `/listings/[id]` `?pause=1` |
| Edit listing | 105:7602 | 105:8018 | 106:19957 | 106:24100 | `/listings/[id]` `?sheet=edit` |
| Loading / Empty / Error | 100:5587 / 100:5722 / 100:5857 | — | 106:25136 / 106:25847 / 106:26564 | — | states |

⚠ A stray INSTANCE `100:3515` "Input Group" sits on 3:11; leave it out.

### 3:12 Sales orders
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| New | 109:1773 | 113:6932 | 115:7351 | 115:11007 | `/sales-orders` |
| In progress | 109:2749 | 113:7545 | 115:8827 | 115:11940 | `/sales-orders/in-progress` |
| Completed | 109:3559 | 113:8214 | 115:9915 | 115:12788 | `/sales-orders/completed` |
| SO-074 | 110:1755 | 113:8876 | 115:13640 | 115:18904 | `/sales-orders/[id]` |
| Decline | 111:2893 | 113:9337 | 115:14500 | 115:19543 | `/sales-orders/[id]` `?decline=1` |
| Accepted toast | 111:3068 | — | 115:15431 | — | toast:accepted |
| Ship sheet | 111:3103 | 113:9439 | 115:16549 | 115:20239 | `/sales-orders/[id]` `?ship=1` |
| Shipped toast | 111:3410 | — | 115:17794 | — | toast:shipped |
| Loading / Empty / Error | 112:4051 / 112:4195 / 112:4343 | — | 115:21242 / 115:21953 / 115:22670 | — | states |

⚠ A stray FRAME `113:6859` "Table / Sales orders" sits on 3:12; leave it out.

### 3:13 Invoices & payments
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Sales invoices | 117:59 | 120:6628 | 123:9404 | 123:13207 | `/invoices` |
| Purchase invoices | 117:1357 | 120:7634 | 123:11016 | 123:14268 | `/invoices/purchases` |
| Payments | 117:2162 | 120:8298 | 123:12112 | 123:15120 | `/invoices/payments` |
| Invoice detail | 118:1829 | 120:8958 | 123:15972 | 123:24246 | `/invoices/[id]` |
| Send sheet | 119:2940 | 120:9415 | 123:16812 | 123:24888 | `/invoices/[id]` `?send=1` |
| Sent toast | 119:3236 | — | 123:17744 | — | toast:sent |
| Record dialog (detail) | 119:3357 | 120:9560 | 123:18612 | 123:25610 | `/invoices/[id]` `?record=1` |
| Record dialog (list) | 119:3630 | 120:9755 | 123:19561 | 123:27360 | `/invoices` `?record=1` |
| Recorded toast | 119:3812 | — | 123:20768 | — | toast:recorded |
| Pay sheet | 119:4019 | 120:9697 | 123:21886 | 123:26364 | `/invoices/purchases` `?pay=<invoiceId>` |
| Paid toast | 119:4296 | — | 123:23130 | — | toast:paid |
| Loading / Empty / Error | 120:5369 / 120:5519 / 120:5671 | — | 123:28324 / 123:29039 / 123:29760 | — | states |

### 3:14 Reports
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| P&L | 130:59 | 132:4865 | 134:25266 | 134:29097 | `/reports` |
| Stock ageing | 130:1484 | 132:5935 | 134:26719 | 134:30099 | `/reports/ageing` |
| Expiry losses | 130:2413 | 132:6664 | 134:27935 | 134:31073 | `/reports/expiry` |
| P&L by batch | 131:2490 | 132:7387 | 134:31995 | 134:35594 | `/reports/products/[productId]` |
| Export dialog | 131:3260 | 132:7935 | 134:33001 | 134:36388 | any report `?export=1` |
| Exported toast | 131:3499 | — | 134:34361 | — | toast:exported |
| Loading / Empty / Error | 132:3595 / 132:3751 / 132:3902 | — | 134:37483 / 134:38199 / 134:38916 | — | states |

### 3:15 Providers
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| I buy from | 140:59 | 140:2975 | 144:7846 | 144:11642 | `/providers` |
| They buy from me | 140:1364 | 140:3820 | 144:9457 | 144:12703 | `/providers/buyers` |
| Directory | 140:2171 | 140:4486 | 144:10553 | 144:13555 | `/providers/directory` |
| Al Waha detail | 141:3708 | 142:4621 | 144:14407 | 144:17748 | `/providers/[id]` |
| Rate dialog | 141:4533 | 142:5293 | 144:15471 | 144:18599 | `/providers/[id]` `?rate=<poId>` |
| Rated toast | 141:4751 | — | 144:16653 | — | toast:rated |
| Invite sheet | 143:5673 | 143:5889 | 144:19551 | 144:21893 | `/providers` `?invite=1` |
| Invite sent toast | 143:5854 | — | 144:20775 | — | toast:inviteSent |
| Loading / Empty / Error | 143:7446 / 143:7583 / 143:7720 | — | 144:22873 / 144:23588 / 144:24309 | — | states |

### 3:16 Settings (Wave 6)
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| Company | 147:60 | 147:1261 | 151:6349 | 151:7659 | `/settings/company` |
| Branches | 147:2030 | 147:2657 | 151:8501 | 151:9439 | `/settings/branches` |
| Users & roles | 147:3136 | 147:3846 | 151:10111 | 151:11137 | `/settings/users` |
| Payment & VAT | 147:4397 | 147:5100 | 151:11895 | 151:12798 | `/settings/payment` |
| Assistant thresholds | 147:5663 | 147:6380 | 151:13463 | 151:14360 | `/settings/assistant` |
| Invite sheet | 148:4560 | 148:4887 | 151:15020 | 151:18148 | `/settings/users` `?invite=1` |
| Invite toast | 148:4752 | — | 151:16184 | — | toast:inviteSent |
| Saved toast | 148:4831 | — | 151:17228 | — | toast:saved |
| Loading / Error | 148:5069 / 148:5166 | — | 151:19057 / 151:19777 | — | states |

### 3:17 Notifications & Help (Wave 6)
| Screen | AR1440 | AR768 | EN1440 | EN768 | Route / overlay |
|---|---|---|---|---|---|
| All | 155:2900 | 155:3652 | 161:7935 | 161:9241 | `/notifications` |
| Orders | 155:4202 | 155:4773 | 161:10105 | 161:10938 | `/notifications/orders` |
| Stock & expiry | 155:5256 | 155:5823 | 161:11567 | 161:12396 | `/notifications/stock` |
| Payments | 155:6302 | 155:6869 | 161:13021 | 161:13850 | `/notifications/payments` |
| Notification settings sheet | 158:5067 | 158:6582 | 161:17486 | 161:22354 | `?settings=1` |
| Settings saved toast | 158:5419 | — | 161:18536 | — | toast:saved |
| All read | 158:5575 | — | 161:19474 | — | `/notifications` toast:allRead |
| Notif Loading / Empty / Error | 159:6701 / 159:6933 / 159:7444 | — | 161:24017 / 161:24724 / 161:25453 | — | states |
| Help centre | 156:2910 | 156:3733 | 161:14475 | 161:15433 | `/help` |
| Article | 156:4303 | 156:4824 | 161:16155 | 161:16920 | `/help/articles/art-034` |
| Ticket sheet | 158:6083 | 158:6910 | 161:20380 | 161:23188 | `/help` `?ticket=1` |
| Ticket sent toast | 158:6441 | — | 161:21409 | — | toast:ticketSent |
| Help no results | 159:7686 | — | 161:26178 | — | `/help?q=تأمين طبي` |

**Missing in Figma (routes with no frame):** `/help/topics/[topicId]` and the "all questions" list, Help search results with hits, Help Loading and Error, the Settings Add branch sheet and row ⋯ menus, Settings Empty (not needed), the notifications empty-tab state, and the purchase-invoice detail variant (Wave 5).

---

## 7. What couldn't be read / assumptions

- EN 768 frames were not dumped; they are assumed to mirror AR 768 with EN copy from EN 1440.
- The icon tile tones for Help topics and the Contact rows were assumed to be primary soft (not read from fills).
- Toast background and tone fills were not read; all are assumed Tone=Success (as in Waves 3–5).
- The All read frame's sidebar Notifications badge was not confirmed visually; the dump read badges 6 / 3 / 2 / 5. The design log says it is hidden, so the map hides it.
- The Branches 768 ⋯ menu content was not seen (it isn't designed).
- The FAQ answers for items 2–4 aren't in Figma (collapsed). They come from the article `lead` (to be written; decision 67).
- The Hijri date «3 جمادى الآخرة 1448» → 2026-11-13 conversion is unverified (Q21).
- The assistant overlay param names (math / edit / dismiss) are described as the overlays the Wave 3 code uses; check them against `components/assistant/*` before writing design-sync entries.
