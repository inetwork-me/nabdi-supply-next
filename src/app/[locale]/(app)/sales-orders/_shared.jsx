// Shared bits of the Sales orders routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { getSoTab } from '@/lib/server/sales-orders'
import { SoListView } from '@/components/sales-orders/so-list-view'
import { SoError, SoLoading } from '@/components/sales-orders/so-states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

/** A list tab: Suspense (Loading state) around the uncached read. */
export function SoTabPage({ tab, searchParams, locale, legacy = false }) {
  return (
    <Suspense fallback={<SoLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} locale={locale} legacy={legacy} />
    </Suspense>
  )
}

const OLD_TABS = { 'in-progress': 'in-progress', inProgress: 'in-progress', completed: 'completed' }

async function TabContent({ tab, searchParams, locale, legacy }) {
  await connection()
  const sp = await searchParams
  if (legacy) {
    // Old Dashboard URLs (map §5.2): ?so=<id> → /sales-orders/<id>; ?tab=in-progress|completed → the tab route.
    const so = one(sp.so, null)
    if (so) redirect(`/${locale}/sales-orders/${encodeURIComponent(so)}`)
    const old = OLD_TABS[one(sp.tab, '')]
    if (old) redirect(`/${locale}/sales-orders/${old}`)
  }
  const preview = previewState(sp)
  if (preview === 'loading') return <SoLoading tab={tab} />
  if (preview === 'error') return <SoError tab={tab} />
  let data
  try {
    data = await getSoTab(tab, {
      q: one(sp.q, ''), branch: one(sp.branch), status: one(sp.status), period: one(sp.period, 'all'), ship: one(sp.ship, null),
    })
  } catch (e) {
    console.error('[sales-orders] list read failed', e)
  }
  if (!data) return <SoError tab={tab} />
  return <SoListView data={preview === 'empty' ? { ...data, rows: [], total: 0, empty: true } : data} />
}
