import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getProductDetail } from '@/lib/server/stock-views'
import { ProductDetailView } from '@/components/stock/product-detail-view'
import { ProductLoading } from '@/components/stock/stock-states'
import { StockReadError } from '../../_shared'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<ProductLoading />}>
      <Content locale={locale} params={params} />
    </Suspense>
  )
}

async function Content({ locale, params }) {
  await connection()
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
