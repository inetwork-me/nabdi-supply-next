# Nabdi Supply v1.2: guided tours ("take a tour") for every flow

Written for: the coding chat that built Nabdi Supply (repo `nabdi-supply-web`, GitHub `inetwork-me/nabdi-supply-next`).

## 1. Goal
Add the final touch to Nabdi Supply: a **step-by-step guided tour for each real workflow**, labelled with **who can do it**. A tour walks the user through the actual task on the real screens, for example sending a request for prices, awarding an offer or receiving a delivery. The app points at each control and moves on when the user does the step.

Tours are listed per role: a user only sees the tours their role can run. Arabic and English.

## 2. Sources of truth
| What | Where | Notes |
|---|---|---|
| The app | `D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web` (HEAD `dbb2340`, v1.1) | The flows and controls the tours point at |
| Data model, roles, decisions | `docs/DATA_MODEL.md`, `docs/CODING_CONVENTIONS.md`, `docs/DESIGN_LOG.md` | Roles: Admin, Purchasing, Stock, Sales, Accountant (seed users per role). Read the separation-of-duties rules (decision 47) before writing approval tours. |
| Figma (read-only) | https://www.figma.com/design/JQwXya61gTBSESpw5yfQRy | **There's no tour design.** Use Figma only to check the look of the DS parts you compose. |
| DS in code | `src/components/ui` (popover, progress, badge, button, tooltip, sheet …) + `src/components/nabdi` | Build tours only from these |
| Proven engine to port | Medical System `D:\INetwork\Hillal ahmr\medical-system-web\src\components\flows\` (`flow-host.tsx`, `logic.ts`, `registry.ts`, `logic.test.ts`) + authoring guide `docs\flows.md` | Same idea, already reviewed by the user (66 flows). **Port it to JS** and adapt it to this repo; don't add a tour library. |

## 3. Stack
No change: Next.js 16 App Router, JavaScript, Tailwind v4, shadcn/ui (JS), the repo's i18n.

**Ask the user before adding any dependency.** No tour library.

## 4. Tokens
No new tokens. Use the ones below:

| Part | Token |
|---|---|
| Tour card | `bg-popover`, `border-border`, `shadow-lg`, `rounded-xl` |
| Target ring | `ring-ring` + `Focus/Ring` |
| Dim layer | `--overlay` |
| Progress | `primary` / `primary-soft` |
| Role badges | `Badge` Secondary Soft |

## 5. What to build
### 5a. The engine (`src/components/tours/`)
**A tour is data:**
```
{ id, module, roles[], titleKey, descKey,
  steps[{ route?, target: 'data-tour id', textKey, advanceOn: 'click'|'input'|'route'|'open'|'manual', waitFor?, placement? }] }
```

**How it behaves:**
- **Targets:** each step points at a real control through a `data-tour="…"` attribute. Add these attributes to the existing pages; don't change the layout.
- **The tour card** (built from DS Popover + Button + Progress + Badge) shows:
  - step text;
  - "step 3 of 8";
  - the role badges;
  - Back / Next / End tour buttons. In Arabic the primary button is rightmost, then the secondary, then ⋯. Use Outline, never ghost text buttons.
- **Ring and dim:** a ring highlights the target and the rest of the page dims.
- **Stepping aside:** when a Sheet, Dialog, Select or Date Picker opens that doesn't hold the target, the tour **steps aside**. It shrinks to a small pill, with no ring and no dim, until the overlay closes. The Medical System fix for "the ring painted over the date picker" applies here.
- **Advancing:** a step moves on when the user does the action: a click, a filled field, a route change, or a sheet opening.
- **Across pages:** a tour can move between pages (route steps). If a target is missing (no data, no access), show a friendly «ما لقينا هذا العنصر» line with Skip / End.
- **Progress per user:** save which tours a user started and finished on the server (`users.tourProgress`) through an action route that follows the repo's action/session pattern. Restarting a tour is always allowed.
- **Pure logic:** step resolution, role filtering, progress and `advanceOn` matching live in a pure module with unit tests (vitest).
- **Next 16 hidden routes:** Next 16 keeps left routes alive in hidden `<Activity>`. Only the visible route's targets may be used, so resolve targets inside the active route (see the gotcha in `CODING_CONVENTIONS`).

### 5b. Entry points
1. **Help:** a new «جولات تعريفية» / "Guided tours" card on the Help home.
   - It lists the tours for **my role**, grouped by module. Each tour shows its role badges and a done/in-progress state.
   - The Help page has a filter by module.
2. **Help articles:** a «وريني في النظام» / "Show me in the app" button on every Help article that has a matching tour.
3. **Quick page tour:** a «جولة سريعة» action in the page's ⋯ menu, or the header help menu, wherever the repo already puts Help actions. It starts the tour for the current page.
4. **Dashboard, first sign-in:** a dismissible Alert suggesting «ابدأ الجولة», shown only until the user starts any tour.

### 5c. Flows (draft; confirm each against the app in the map step)
For each flow, find the real controls. Drop or merge any flow that the app doesn't support, and list it. **Roles** follow the role `modules` and the action checks in the code (code wins over this table).

| # | Module | Flow | Roles |
|---|---|---|---|
| 1 | Dashboard | Read the dashboard, switch the Overview / Purchasing / Sales tabs, open a recommendation | All |
| 2 | Stock | Add a product with its first batch (number, cost, price, expiry) | Stock, Admin |
| 3 | Stock | Handle a near-expiry batch (discount, list or write-off) | Stock, Admin |
| 4 | Smart assistant | Accept a "list on market" recommendation → draft listing | Sales, Stock, Admin |
| 5 | Smart assistant | Edit or dismiss a recommendation, and read "the math" | Sales, Stock, Admin |
| 6 | RFQ | Create and send a request for prices | Purchasing, Admin |
| 7 | RFQ | Answer an incoming request with an offer | Sales, Admin |
| 8 | Compare prices | Compare offers and award (including a split award) | Purchasing, Admin |
| 9 | Purchase orders | Create, submit, and resubmit after a send-back | Purchasing, Admin |
| 10 | Purchase orders | Approve or send back a PO (not your own; decision 47) | Approver roles per settings |
| 11 | Receiving | Receive a delivery into batches | Stock, Admin |
| 12 | Receiving | Raise a return with a reason | Stock, Purchasing, Admin |
| 13 | Marketplace | Find a product, add it to the cart, check out | Purchasing, Admin |
| 14 | My listings | Publish a listing | Sales, Admin |
| 15 | My listings | Pause, resume, or change price/quantity | Sales, Admin |
| 16 | Sales orders | Accept an order (FEFO reserve), prepare, ship | Sales, Stock, Admin |
| 17 | Sales orders | Decline or reply to an order | Sales, Admin |
| 18 | Invoices | Record a payment received / pay a purchase invoice | Accountant, Admin |
| 19 | Invoices | Send an invoice (SMS / WhatsApp / Email / print) | Accountant, Admin |
| 20 | Invoices | Issue a credit | Accountant, Admin |
| 21 | Reports | Run a P&L-by-batch report, filter it, export it | Accountant, Admin |
| 22 | Providers | Invite a provider; rate a provider after delivery | Purchasing, Admin |
| 23 | Settings | Invite a user and give them a role | Admin |
| 24 | Settings | Set the approval thresholds and the assistant thresholds | Admin |
| 25 | Notifications | Read, filter and mark as read; set preferences | All |
| 26 | Help | Search Help and contact support | All |

### 5d. Copy
Tour copy isn't in Figma. Write it in **both AR and EN**, in each module's own message namespace under `tours.*`.

**Arabic:**
- Saudi conversational, short, one action per step: «اضغط هنا عشان ترسل الطلب», «اختر التشغيلة اللي تنتهي أول».
- No formal «تم». Use «تشغيلة» for batch and «المزوّدون» for providers, matching the UI labels word for word.

**Put all tour copy in the report** for the user to check.

## 6. Behaviour
- **Real data:** tours run on the demo data. Writing tours make **real changes** to it, and the user presses the real buttons; the tour never submits on its own. The last step sums up what changed. In dev, the reset header brings the data back.
- **Access:**
  - A role that can't run a tour doesn't see it.
  - A direct start, for example from an article, shows a no-access line instead of failing.
  - A module switched off for a branch hides its tours.
- **Sizes and languages:** 1440 and 768, AR and EN. The tour card never covers its target. It flips side and is clamped to the viewport.
- **Keyboard:** Esc ends the tour, and Enter or → moves to the next step when the step is manual. Focus moves to the card, the card has a visible focus ring, and targets are 44 px below md. Icon-only buttons have an `aria-label`.
- **Hijri dates in steps:** convert at noon, never midnight (Medical System gotcha).

## 7. Non-negotiable rules
- **Components:** DS parts only. No one-off colours or pixel values where a token exists.
- **Layout:** RTL through logical classes. Numbers, IDs (PO-…, B-…, INV-…), prices and phone numbers stay LTR inside Arabic.
- **Buttons:** in Arabic the primary is rightmost; in English, primary last. Use Outline, never ghost text buttons.
- **Colours:** gold never appears in tours.
- **Existing pages:** no change in look. Only `data-tour` attributes and the entry points are added.

## 8. Steps (with agents)
1. **Map**, with one read-only agent. It walks every flow in §5c in the running app (localhost:3300) and writes `docs/V1_2_TOURS_MAP.md` with:
   - the real steps;
   - the route and control for each step;
   - the `data-tour` ids to add;
   - the roles allowed (from the code);
   - the flows to drop or merge.
2. **Plumbing, done by you in the main chat only:**
   - port the engine to JS;
   - add the progress action;
   - add the entry points (Help card, article button, quick tour, Dashboard alert);
   - unit tests.

   Then **report the map plus one pilot tour (flow 6, RFQ) and wait for the user's OK.**
3. **Build**, after the OK. Use 3 builder agents in parallel; each owns its modules' tour files, its `data-tour` attributes and its `messages/<loc>/<ns>.json` `tours.*` keys:
   - **A: Buying.** RFQ, Compare, Purchase orders, Receiving, Marketplace, Providers.
   - **B: Selling and stock.** Stock, Assistant, Listings, Sales orders.
   - **C: Finance and the rest.** Invoices, Reports, Dashboard, Settings, Notifications, Help.
4. **Connect:** registry, the Help list and article buttons.
5. **Verify:**
   - lint and build;
   - vitest, plus one Playwright e2e per tour that runs every step as its role (`--workers=1`);
   - screenshots of each tour's first, middle and last step at 1440 and 768, in AR and EN.
6. **Review**, with fresh read-only reviewer agents given this brief, **not** your conclusions. They walk every tour at 1440 and 768 in AR and EN, as each allowed role, and check that:
   - the ring never covers an open overlay;
   - the card never hides its target;
   - the copy is right;
   - role filtering works.

   Fix what they find, then report to the user with:
   - the tour list with roles;
   - all tour copy;
   - dropped or merged flows;
   - screenshots.
7. **Git:** commit locally after each step. **Don't push until the user says so.**

## 9. Not in this step
- No Figma design for tours.
- No tour library.
- No changes to existing page layouts or flows.
- No video or animation tours.
- No tours for the `/ds` pages.
