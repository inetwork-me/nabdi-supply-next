import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getPlacedOrders } from '@/lib/server/marketplace'
import { parsePoIds } from '@/lib/domain/market-view'
import { PlacedView } from '@/components/marketplace/placed-view'
import { MarketError, PlacedLoading } from '@/components/marketplace/market-states'
import { previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<PlacedLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <PlacedLoading />
  if (preview === 'error') return <MarketError tab={null} />
  let data
  let failed = false
  try {
    data = await getPlacedOrders(parsePoIds(sp.pos))
  } catch (e) {
    failed = true
    console.error('[marketplace] placed read failed', e)
  }
  if (failed) return <MarketError tab={null} />
  return <PlacedView data={preview === 'empty' ? null : data} />
}
