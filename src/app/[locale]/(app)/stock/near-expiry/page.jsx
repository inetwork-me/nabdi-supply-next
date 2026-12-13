import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getNearExpiryTab } from '@/lib/server/stock-views'
import { NEAR_WINDOWS } from '@/lib/domain/stock-views'
import { NearExpiryView } from '@/components/stock/near-expiry-view'
import { StockLoading } from '@/components/stock/stock-states'
import { StockReadError, one, previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<StockLoading tab="nearExpiry" kpis={false} />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <StockLoading tab="nearExpiry" kpis={false} />
  if (preview === 'error') return <StockReadError tab="nearExpiry" locale={locale} />
  const w = Number(one(sp.window, '90'))
  const pill = one(sp.pill)
  let data
  try {
    data = await getNearExpiryTab({
      branch: one(sp.branch), q: one(sp.q, ''), window: NEAR_WINDOWS.includes(w) ? w : 90,
      pill: ['near', 'expired'].includes(pill) ? pill : 'all',
    })
  } catch (e) {
    console.error('[stock] near-expiry read failed', e)
  }
  if (!data) return <StockReadError tab="nearExpiry" locale={locale} />
  return <NearExpiryView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
