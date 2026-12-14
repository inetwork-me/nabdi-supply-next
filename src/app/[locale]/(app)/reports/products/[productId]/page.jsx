import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getByBatch } from '@/lib/server/reports'
import { ByBatchView } from '@/components/reports/by-batch-view'
import { ByBatchLoading, ProductNotFound, ReportsError } from '@/components/reports/states'
import { one, previewState } from '../../_shared'

// P&L by batch (map §3.4). params are read inside the Suspense child only: the segment is dynamic.
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ByBatchLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, productId }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <ByBatchLoading />
  if (preview === 'error') return <ReportsError tab={null} />
  let data
  let failed = false
  try {
    data = await getByBatch(decodeURIComponent(productId), { period: one(sp.period), from: one(sp.from), to: one(sp.to), branch: one(sp.branch) })
  } catch (e) {
    failed = true
    console.error('[reports] by-batch read failed', e)
  }
  if (failed) return <ReportsError tab={null} />
  if (!data) return <ProductNotFound />
  return <ByBatchView data={data} />
}
