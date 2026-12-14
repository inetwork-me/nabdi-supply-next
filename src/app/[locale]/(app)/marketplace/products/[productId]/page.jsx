import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getMarketProduct } from '@/lib/server/marketplace'
import { ProductView } from '@/components/marketplace/product-view'
import { MarketError, ProductLoading, ProductNotFound } from '@/components/marketplace/market-states'
import { one, previewState } from '../../_shared'

// params are read inside the Suspense child only: the segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ProductLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const { locale } = await params
  setRequestLocale(locale)
  const [{ productId }, sp] = await Promise.all([params, searchParams])
  const preview = previewState(sp)
  if (preview === 'loading') return <ProductLoading />
  if (preview === 'error') return <MarketError tab={null} />
  let data
  let failed = false
  try {
    data = await getMarketProduct(decodeURIComponent(productId), { offerId: one(sp.offer, null), qty: one(sp.qty, null) })
  } catch (e) {
    failed = true
    console.error('[marketplace] product read failed', e)
  }
  if (failed) return <MarketError tab={null} />
  if (!data) return <ProductNotFound />
  return <ProductView data={data} />
}
