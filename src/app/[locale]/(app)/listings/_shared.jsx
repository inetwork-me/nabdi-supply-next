// Shared bits of the My listings routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getListingsTab } from '@/lib/server/listings'
import { ListingsView } from '@/components/listings/listings-view'
import { ListingsError, ListingsLoading } from '@/components/listings/states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error), to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

/** A list tab: Suspense (Loading state) around the uncached read. */
export function ListingsTabPage({ tab, searchParams }) {
  return (
    <Suspense fallback={<ListingsLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} />
    </Suspense>
  )
}

async function TabContent({ tab, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <ListingsLoading tab={tab} />
  if (preview === 'error') return <ListingsError tab={tab} />
  let data
  try {
    data = await getListingsTab(tab, { q: one(sp.q, ''), branch: one(sp.branch), status: one(sp.status), period: one(sp.period) })
  } catch (e) {
    console.error('[listings] list read failed', e)
  }
  if (!data) return <ListingsError tab={tab} />
  return <ListingsView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
