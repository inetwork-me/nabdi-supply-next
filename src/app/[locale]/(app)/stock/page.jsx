import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getProductsTab } from '@/lib/server/stock-views'
import { ProductsView } from '@/components/stock/products-view'
import { StockLoading } from '@/components/stock/stock-states'
import { StockReadError, one, previewState } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<StockLoading tab="products" />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <StockLoading tab="products" />
  if (preview === 'error') return <StockReadError tab="products" locale={locale} />
  let data
  try {
    data = await getProductsTab({ locale, branch: one(sp.branch), q: one(sp.q, ''), status: one(sp.status), category: one(sp.category) })
  } catch (e) {
    console.error('[stock] products read failed', e)
  }
  if (!data) return <StockReadError tab="products" locale={locale} />
  return <ProductsView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
