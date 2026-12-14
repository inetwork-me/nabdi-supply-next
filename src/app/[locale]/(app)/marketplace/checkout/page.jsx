import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getMarketCart } from '@/lib/server/marketplace'
import { CheckoutView } from '@/components/marketplace/checkout-view'
import { CartLoading, MarketError } from '@/components/marketplace/market-states'
import { previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CartLoading />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <CartLoading />
  if (preview === 'error') return <MarketError tab={null} />
  let data
  try {
    data = await getMarketCart()
  } catch (e) {
    console.error('[marketplace] checkout read failed', e)
  }
  if (!data) return <MarketError tab={null} />
  if (!data.lineCount) redirect(`/${locale}/marketplace/cart`)
  return <CheckoutView data={preview === 'empty' ? { ...data, lineCount: 0, groups: [] } : data} />
}
