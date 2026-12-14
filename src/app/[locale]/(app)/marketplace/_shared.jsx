// Shared bits of the Marketplace routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getMarketTab } from '@/lib/server/marketplace'
import { AllProductsView, BoughtBeforeView, DealsView } from '@/components/marketplace/browse-view'
import { MarketError, MarketLoading } from '@/components/marketplace/market-frame'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = 'all') => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

const VIEWS = { all: AllProductsView, deals: DealsView, boughtBefore: BoughtBeforeView }

/** A browse tab: Suspense (Loading state) around the uncached read. */
export function MarketTabPage({ tab, searchParams }) {
  return (
    <Suspense fallback={<MarketLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} />
    </Suspense>
  )
}

async function TabContent({ tab, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <MarketLoading tab={tab} />
  if (preview === 'error') return <MarketError tab={tab} />
  let data
  try {
    data = await getMarketTab(tab, {
      q: one(sp.q, ''), provider: one(sp.provider), category: one(sp.category), delivery: one(sp.delivery), expiry: one(sp.expiry), period: one(sp.period, '90'),
    })
  } catch (e) {
    console.error('[marketplace] list read failed', e)
  }
  if (!data) return <MarketError tab={tab} />
  const View = VIEWS[tab]
  return <View data={preview === 'empty' ? { ...data, rows: [], tip: null } : data} />
}
