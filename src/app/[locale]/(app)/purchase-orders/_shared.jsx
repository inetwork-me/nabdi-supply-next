// Shared bits of the Purchase orders routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { getPoTab } from '@/lib/server/purchase-orders'
import { PoListView } from '@/components/purchase-orders/po-list-view'
import { PoError, PoLoading } from '@/components/purchase-orders/po-states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error), as in Stock, to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

/** A list tab: Suspense (Loading state) around the uncached read. */
export function PoTabPage({ tab, searchParams, locale, legacy = false }) {
  return (
    <Suspense fallback={<PoLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} locale={locale} legacy={legacy} />
    </Suspense>
  )
}

const OLD_TABS = { approval: 'approval', completed: 'completed' }

async function TabContent({ tab, searchParams, locale, legacy }) {
  await connection()
  const sp = await searchParams
  if (legacy) {
    // Old Dashboard URLs (map §6.2): ?po=<id> → /purchase-orders/<id>; ?tab=approval|completed → the tab route.
    const po = one(sp.po, null)
    if (po) redirect(`/${locale}/purchase-orders/${encodeURIComponent(po)}`)
    const old = OLD_TABS[one(sp.tab, '')]
    if (old) redirect(`/${locale}/purchase-orders/${old}`)
  }
  const preview = previewState(sp)
  if (preview === 'loading') return <PoLoading tab={tab} />
  if (preview === 'error') return <PoError tab={tab} />
  let data
  try {
    data = await getPoTab(tab, { q: one(sp.q, ''), branch: one(sp.branch), status: one(sp.status), period: one(sp.period, '90') })
  } catch (e) {
    console.error('[purchase-orders] list read failed', e)
  }
  if (!data) return <PoError tab={tab} />
  return <PoListView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
