import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getMarketCart } from '@/lib/server/marketplace'
import { CartView } from '@/components/marketplace/cart-view'
import { CartLoading, MarketError } from '@/components/marketplace/market-states'
import { previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CartLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <CartLoading />
  if (preview === 'error') return <MarketError tab={null} />
  let data
  try {
    data = await getMarketCart()
  } catch (e) {
    console.error('[marketplace] cart read failed', e)
  }
  if (!data) return <MarketError tab={null} />
  return <CartView data={preview === 'empty' ? { ...data, lineCount: 0, groups: [] } : data} />
}
