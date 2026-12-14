import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getProductDetail } from '@/lib/server/stock-views'
import { ProductDetailView } from '@/components/stock/product-detail-view'
import { ProductLoading } from '@/components/stock/stock-states'
import { StockReadError } from '../../_shared'

// params are read inside the Suspense child only: the segment is dynamic (Next's instant-navigation check).
export default function Page({ params }) {
  return (
    <Suspense fallback={<ProductLoading />}>
      <Content params={params} />
    </Suspense>
  )
}

async function Content({ params }) {
  await connection()
  const { locale } = await params
  setRequestLocale(locale)
  const { id } = await params
  let data
  let failed = false
  try {
    data = await getProductDetail(id)
  } catch (e) {
    failed = true
    console.error('[stock] product read failed', e)
  }
  if (failed) return <StockReadError tab={null} locale={locale} />
  if (!data) notFound()
  return <ProductDetailView data={data} />
}
