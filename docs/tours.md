# Guided tours (v1.2): authoring guide

A guided tour walks someone through one real task on the real screens. It highlights the next control, says what to do, and moves on once the user has done it. Tours run on the demo data and make real changes: the user presses the real buttons, and the tour never submits anything by itself. Brief: `docs/CODE_CHAT_NABDI_SUPPLY_V1_2_GUIDED_TOURS.md`. Map of flows and targets: `docs/V1_2_TOURS_MAP.md`.

The engine is ported from the Medical System flows (v17.0) to JS. There is no tour library.

## Pieces

| Piece | File |
|---|---|
| Pure logic: advancing, roles, progress, placement (unit-tested) | `src/components/tours/logic.js` · `tests/unit/tours-logic.test.js` |
| Runner (ring + dim + card) and context: `useTours()`, `useTourText()` | `src/components/tours/tour-host.jsx` (mounted once by `AppShell` through `<TourProvider>`) |
| Entry points | `src/components/tours/entry-points.jsx` |
| Registry: one import and one spread per module | `src/components/tours/registry.js` |
| A module's tours | `src/components/tours/flows/<module>.js` |
| A module's tour copy | `messages/{ar,en}/<ns>.json` › `tours.<key>` |
| Shared runner copy (Step n of N, Next, End tour…) and entry-point copy | `messages/{ar,en}/common.json` › `tours` |
| Saved progress per user | `users[].tourProgress`, `POST /api/actions/tours/progress` (`src/lib/server/tours.js`) |
| Dev only: sign in as another seeded user | `POST /api/dev/as { userId }` with header `x-dev-reset: 1` |

Entry points:
- **Help › «جولات تعريفية»** (`#tours`): the user's tours, grouped by module, with a filter by module.
- **«وريني في النظام»** on a Help article listed in a tour's `articles`.
- **«جولة سريعة»** in the header's account menu, next to Help (v1.4). It lists every tour of the current page's module (`module` = the first URL segment) that the user can run: one tour → an item that starts it; several → a sub-menu (the page's own tour first, from `pages`; ✓ when done) + «كل الجولات», which opens this Help list in a Sheet on the current page. Below md the sub-menu is a second Bottom Sheet. So **every flow in a module needs its own tour** to show up here.
  - v1.5: there is a tour for **every flow** (295 tours; per-module inventories in `docs/tours-inventory/<module>.md`), so the sub-menu is grouped under headings: «في هذي الصفحة» (tours whose `pages` name this page; `:id` / `*` patterns count only on pages no tour names exactly), «باقي جولات <القسم>» (the module's other tours) and «جولات عامة» (app-wide tours, below). Help › «جولات تعريفية» lists the app-wide tours first, in their own group.
- **Dashboard first-sign-in Alert**: shown until the user starts any tour or presses «مو الحين».

## Define a tour

```js
// src/components/tours/flows/rfq.js
export const RFQ_TOURS = [
  {
    id: 'rfq.send',              // always '<module>.<key>'
    ns: 'rfq',                   // message namespace with the copy
    key: 'send',                 // messages › rfq.json › tours.send
    module: 'rfq',               // nav module key: hidden when the module is off for the branch or role
    roles: ['role-purchasing', 'role-admin'], // who can run it, FROM THE CODE (role.modules + action checks)
    minutes: 3,
    pages: ['/rfq', '/rfq/new'], // «جولة سريعة» on these pages (patterns: '/rfq/:id', '/settings/*')
    articles: ['art-…'],         // Help articles that get «وريني في النظام»
    steps: [
      { key: 'open', route: '/rfq', target: 'rfq-new', advanceOn: 'click' },
      // …
    ],
  },
]
```

Then add one line to `registry.js`: `import { RFQ_TOURS } from './flows/rfq'` and `...RFQ_TOURS`.

### Step fields

| Field | Meaning |
|---|---|
| `key` | Copy key: `tours.<tour key>.steps.<key>.title` and `.text`. |
| `route` | The page the step happens on. If the user is elsewhere, the tour takes them there (once per step). **The first step must have one.** |
| `target` | A `data-tour` id (`'rfq-send'`) or a raw CSS selector (starts with `[`, `.` or `#`, or has a space). The first **visible** match is used, so hidden `<Activity>` copies of left routes never match. |
| `advanceOn` | `click` · `input` · `route` (+ `path`) · `open` (+ `selector`) · `gone` · `manual`. See below. |
| `match` | For `input`: a RegExp source the text must match. |
| `optional` | When the target is missing, the step is skipped instead of explained. On input steps, Next works while empty. On click steps, a **disabled** target is skipped too. |
| `needs` | A module key. The step is left out for users who don't have that module (the Accountant's dashboard tour skips the assistant steps). Step numbers count only the steps the user gets. |
| `waitFor` | Milliseconds to wait for the target to mount. Default 6000. |
| `avoid` | Something the card must not sit on (a `data-tour` id or selector). The next step's target and toasts are always kept clear. |
| `placement` | Preferred card side: `bottom`, `top`, `start` or `end`. It's tried first; the card still never covers the target. |

### advanceOn

| Value | Finishes when… | Use for |
|---|---|---|
| `click` | The target, or anything inside it, is clicked. | Buttons, tabs, rows, chips, radio cards |
| `input` | The target is filled. Text: Enter, Next, or a click on the next step's target. Select or checkbox: as soon as the value changes. | Fields, Selects, quantity steppers |
| `route` | The URL is at `path` (`?k=v` pairs must be present too). | "Open the Sent tab" when the tab is a link |
| `open` | `selector` appears on screen. | A sheet or dialog the user opens some other way |
| `gone` | The target was **pressed** (or its form sent) and is now gone. Closed without pressing it (Cancel, Esc): the tour goes back to the step that opened the sheet. | A sheet's Save button: it disappears when the sheet closes after a successful save; a failed save keeps it, so the step waits |
| `manual` | The user presses Next (or Enter / → on the card). | Read-only explanations and the summary step |

## data-tour hooks

- Naming: `<module>-<control>`, kebab-case. Modules: `dash-`, `stock-`, `assist-`, `rfq-`, `cmp-`, `po-`, `rcv-`, `mkt-`, `lst-`, `so-`, `inv-`, `rep-`, `prov-`, `set-`, `ntf-`, `help-`.
- Add the attribute to the control itself when the component spreads `...props`: DS `Button`, `Input`, `SelectTrigger`, `Card`, `ListRow` and `FilterChip` all do.
- Components that drop unknown props need a wrapping element with a box. Never use `display: contents` on it: it has no box, so it can't be highlighted.
- Put the same hook on every variant (desktop table and mobile list). Only the visible one is used.
- **Attributes only.** Adding a `data-tour` must not change any class, element or layout.

## Copy

```json
"tours": {
  "send": {
    "title": "أرسل طلب تسعير",
    "summary": "…one line for the Help list…",
    "done": "…what changed in the demo data, one or two sentences…",
    "steps": { "open": { "title": "…", "text": "…" } }
  }
}
```

- **Arabic:**
  - Saudi and short, one action per step: «اضغط هنا عشان ترسل الطلب».
  - No formal «تم».
  - Use «تشغيلة» and «المزوّدون».
  - Quote buttons with their exact on-screen label.
  - Numbers and IDs stay LTR.
- **English:** plain and short.
- `done` says what the task changed (stock, money, who was told). It doesn't just say "Done".
- Roles are never written in the copy: the card shows them as badges from `roles`.
- Writing tours make real changes. Say so in `summary` when they do ("This sends a real request on the demo data").

## Test

1. `npm test`. `tours-logic.test.js` checks every registered tour:
   - ids;
   - roles are seeded and include Admin;
   - the first step has a route;
   - step keys are unique;
   - each `advanceOn` has the target, `path` or `selector` it needs;
   - AR and EN copy exists for everything;
   - no formal «تم»;
   - every `data-tour` id exists in `src`.
2. One Playwright e2e per tour, `tests/e2e/tours-<module>.spec.mjs`, run with `--workers=1`:
   - sign in as the role with `POST /api/dev/as`;
   - start the tour from Help;
   - do every step, then expect the done card;
   - reset the data afterwards (`POST /api/dev/reset`).
3. Screenshots of the first, middle and last step at 1440 and 768, in AR and EN.

### Tour fields beyond the basics

- `shell: true` (v1.5): an app-wide tour (sidebar, header search, language, bell, account menu…). It is listed under «جولات عامة» on every page and never stands in for a page's own tour. Shell tours live in `flows/help.js` (`module: 'help'`, every role) and start on `/dashboard`.
- A step's `route` + `advanceOn: 'route'`: the step finishes on `path` only after the user has been on its `route` (v1.5), so a tour started on the page a step ends on doesn't skip that step.
- `alsoModules: ['stock']`: the tour also walks through another module's pages; it's only listed when every one of them is on for the user.
- **A tour never stops half-way.** When a step can't be done (its target isn't there after `waitFor`, or its button is disabled by the data), the step is *explained*: the card keeps the step's text, adds a note and Next carries on (a `route` step's Next opens its `path`). The next steps then wait only 1.5 s. If the real target shows up, the step goes back to normal. The done card adds «بعض الخطوات شرحناها لك بس…» when any step was only explained; progress still counts it as done.
- Copy `steps.<key>.missing` (optional): the note on that step when it is explained, instead of the general «ما نقدر نوريك هذي الخطوة الحين…». Use it where an empty list is a normal state ("no orders are waiting for your approval").
- `pages`: the quick tour picks exact pages before `:id` / `*` patterns, then registry order.

### Data-dependent steps

Some buttons are disabled by the data, not by the tour: «اقبل الطلب» when stock is short, the row ⋯ «سجّل إتلاف» when nothing is left to write off, «علّم الكل كمقروء» with nothing unread. The tour explains such a step and carries on; mark it `optional` when skipping it silently is better, or give it `missing` copy that says why.

## Gotchas (carried over from the Medical System)

- **Prefilled fields:** a text step whose field already has a value is filled at once. Say «اضغط التالي» in the copy.
- **Pickers that open on press** (Radix Select, menus, popovers): they open on pointerdown. The runner counts a mouse press on a `[role=combobox]` or `[aria-haspopup]` target as the click.
- **Stepping aside:** while any open overlay (sheet, dialog, select list, menu, date picker) doesn't hold the step's target:
  - the ring and dim disappear;
  - the card shrinks to a small «الخطوة 3 من 8 · ننتظرك تسويها…» pill clear of the overlay.

  Don't add steps that target the inside of a picker the user opened from a field. Advance on the field instead (`input`).
- **Dialog cards:** the card is a Radix `DismissableLayer.Branch`, so using it never closes the sheet under it.
- **Hijri dates in steps:** convert at noon, never at midnight.
