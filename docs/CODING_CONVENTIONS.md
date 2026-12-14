# Nabdi Supply · coding conventions for module builders (Wave 2 onwards)

Read with `docs/CODE_CHAT_NABDI_SUPPLY_V1_BUILD.md` (the brief), `docs/DATA_MODEL.md` and the wave's screen map.

## Hard rules (from the brief)
- **DS only.** Pages use `src/components/ui`, `src/components/nabdi` and `src/components/supply`, plus token classes (`bg-card`, `text-foreground`, `border-border`, `type-*` text styles, spacing scale). No raw hex values, no new primitives, no native `<input>`, `<select>` or `<input type="date">`.
  - A missing component is a **gap**. Compose existing DS parts if that is faithful to Figma. Otherwise stop and list the gap in your report.
- **Figma wins** over every document. Copy comes from Figma word for word, in Saudi Arabic:
  - «تشغيلة», «الإشعارات», never «تم …».
  - All copy lives in `messages/<locale>/<namespace>.json`. Never hard-code strings in JSX.
- **RTL:** logical classes only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`). Latin digits. Money, phones, document numbers and batch numbers stay LTR inside Arabic (`formatMoney`; `ltr()` from `src/lib/domain/ids.js`, or `<bdi dir="ltr">`).
- **Buttons:**
  - In Arabic the primary is rightmost (`ActionGroup` / `primaryRightmost`); in English it comes last.
  - Use Outline, never ghost, for secondary actions.
  - Gold (`offer` variant) is only for offers and deals.
- **Dates:** Hijri first (Umm al-Qura), Gregorian below, via `dateTwin()` in `src/lib/format.js`. Every date input is the DS `DateField` + shared Date Picker.
- **Accessibility:**
  - Equal-height cards in a row (`items-stretch`, `h-full`).
  - Visible focus ring (DS default).
  - 44 px targets below md.
  - `aria-label` on icon-only buttons.

## Files and ownership
- Pages: `src/app/[locale]/(app)/<module>/**`
- Module components: `src/components/<module>/**`
- Copy: `messages/{ar,en}/<namespace>.json`. Namespaces: `dashboard`, `stock`, `assistant`, `rfq`, `compare`, `purchaseOrders`, `receiving`, `marketplace`, `listings`, `salesOrders`, `invoices`, `reports`, `providers`, `settings`, `notifications`, `help`, plus shared `common`.
- Server reads: `src/lib/server/<module>.js` (server-only).
- Actions: `src/app/api/actions/<module>/<action>/route.js`.
- Pure logic: `src/lib/domain/*.js`, with unit tests in `tests/unit/`.
- Shared files are the lead's: `src/lib/server/{store,repo,session,stock,http,procurement,stock-actions,listings-core,sales-orders-core,market-core,outbound,access,invoices-core,providers-core}.js`, `src/lib/domain/{stock,fefo,assistant,pnl,po-status,ids,visibility,counts,listings,sales-orders,invoices,reports}.js`, `src/lib/{format,money,dates,csv}.js`, `src/lib/client/api.js`, `messages/{ar,en}/common.json`, `src/components/{ui,nabdi,supply}/**`, `src/i18n/**`.
  - If you need a change in one of these, put it in your report. Don't edit it.

## Page pattern (Next 16, `cacheComponents: true`)
Data reads are uncached IO. Read inside an async child under `<Suspense>` and call `await connection()` first. The fallback is the module's Loading state from Figma, built from DS `Skeleton`s.

```jsx
// src/app/[locale]/(app)/stock/page.jsx
import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<StockLoading />}>
      <StockContent locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function StockContent({ locale, searchParams }) {
  await connection()
  const sp = await searchParams // ?tab=batches&q=…&page=2
  const state = await getStockState() // src/lib/server/stock.js
  return <StockView locale={locale} tab={sp.tab ?? 'products'} {...} /> // client component if it needs interaction
}
```

- **Tabs, filters, search and page number** live in the URL (`?tab=`, `?q=`, `?status=`, `?page=`) so reloads and links keep them. Client components update them with `useRouter().replace` from `@/i18n/navigation`, which keeps the locale.
- **Detail pages** are routes: `/stock/products/[id]`, `/stock/batches/[id]`. Sheets and dialogs are client state on top of the current page, unless Figma shows them as their own URL.
- **Error state:** wrap the data child in the module's error UI. A failed read shows the Figma Error state with a retry that calls `router.refresh()`.
- **Empty state:** use the Figma copy and action (DS `Empty`).
- The shell is already in `(app)/layout.jsx`. Pages render only their content: `PageHeader` first.

## Shared helpers
- `getSession()` (`src/lib/server/session.js`): org, branch, user, role, settings, hiddenModules.
- `getStockState()` (`src/lib/server/stock.js`): returns `today`, `thresholds`, `products` rows (onHand, reserved, listed, free, valueHalalas, batchCount, nearestExpiry, daysToNearest, coverDays, status: `out` | `reorder` | `near-expiry` | `listed` | `partly-reserved` | `in-stock`), `batches` rows (+daysToExpiry, listedQty, freeQty, valueHalalas, display status), `productsById` and `branchesById`.
- `src/lib/format.js`: `pick(text, locale)`, `formatNumber`, `daysBetween`, `dateTwin`, `formatTime`.
- `src/lib/money.js`: `formatMoney(halalas, locale)`, `vat`, `totals`, `netFromGross`.
- **Today is `settings.today` (2026-12-10). Never `new Date()`** for business dates.

## Module actions (writes)
```js
// src/app/api/actions/stock/write-off/route.js
import { connection } from 'next/server'
import { action, readJson, ok, ActionError } from '@/lib/server/http'
import { updateCollection } from '@/lib/server/store'
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request); if (bad) return bad
  // validate → ActionError('qtyTooHigh') → { ok:false, error:'qtyTooHigh' } 400
  // write with updateCollection (atomic, per-collection lock); append a movement; return ok({ id })
})
```
- Client side: `postAction(url, body)` from `src/lib/client/api.js`. On success, show `notify.success(...)` (the Figma toast copy) and call `router.refresh()`. On failure, show `notify.error(t(err.code))`.
- **Every write that changes stock** appends a `movements` row (type, signed qty, ref, byUserId = session user) and keeps batch status consistent (see DATA_MODEL §6.40).
- **Validate on the server:**
  - quantities are integers > 0 and ≤ free qty;
  - prices are integer halalas;
  - dates are ISO and not in the past where Figma forbids it.

## Verify before you report
- `npm run lint` and `npx vitest run` pass.
- `node scripts/screens.mjs <route>` (AR/EN × 1440/768) compared with the Figma frames from the screen map.
- Click every control. Check the browser console is clean.
- Report your files, any DS gaps, any copy problems, and any change you need in a shared file.
