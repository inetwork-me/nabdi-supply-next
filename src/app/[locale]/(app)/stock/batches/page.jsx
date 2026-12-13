import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getBatchesTab } from '@/lib/server/stock-views'
import { BatchesView } from '@/components/stock/batches-view'
import { StockLoading } from '@/components/stock/stock-states'
import { StockReadError, one, previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<StockLoading tab="batches" kpis={false} />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <StockLoading tab="batches" kpis={false} />
  if (preview === 'error') return <StockReadError tab="batches" locale={locale} />
  let data
  try {
    data = await getBatchesTab({ branch: one(sp.branch), q: one(sp.q, ''), status: one(sp.status) })
  } catch (e) {
    console.error('[stock] batches read failed', e)
  }
  if (!data) return <StockReadError tab="batches" locale={locale} />
  return <BatchesView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
