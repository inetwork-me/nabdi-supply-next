// Shared bits of the Providers routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getProvidersTab } from '@/lib/server/providers'
import { ProvidersListView } from '@/components/providers/providers-list-view'
import { ProvidersError, ProvidersLoading } from '@/components/providers/providers-states'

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
export function ProvidersTabPage({ tab, searchParams, locale }) {
  return (
    <Suspense fallback={<ProvidersLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} locale={locale} />
    </Suspense>
  )
}

async function TabContent({ tab, searchParams, locale }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <ProvidersLoading tab={tab} />
  if (preview === 'error') return <ProvidersError tab={tab} />
  let data
  try {
    data = await getProvidersTab(tab, {
      q: one(sp.q, ''), city: one(sp.city), status: one(sp.status), period: one(sp.period, 'm6'), covers: one(sp.covers, '1') !== '0', locale,
    })
  } catch (e) {
    console.error('[providers] list read failed', e)
  }
  if (!data) return <ProvidersError tab={tab} />
  return <ProvidersListView data={preview === 'empty' ? { ...data, rows: [], total: 0, empty: true } : data} />
}
