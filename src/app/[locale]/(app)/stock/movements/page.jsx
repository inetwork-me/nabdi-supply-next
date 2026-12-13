import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getMovementsTab } from '@/lib/server/stock-views'
import { MovementsView } from '@/components/stock/movements-view'
import { StockLoading } from '@/components/stock/stock-states'
import { StockReadError, one } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<StockLoading tab="movements" kpis={false} />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  let data
  try {
    data = await getMovementsTab({ branch: one(sp.branch), q: one(sp.q, ''), type: one(sp.type), period: one(sp.period, '30') })
  } catch (e) {
    console.error('[stock] movements read failed', e)
  }
  if (!data) return <StockReadError tab="movements" locale={locale} />
  return <MovementsView data={data} />
}
