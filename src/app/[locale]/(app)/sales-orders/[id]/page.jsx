import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getSoDetail } from '@/lib/server/sales-orders'
import { SoDetailView } from '@/components/sales-orders/so-detail-view'
import { SoDetailLoading, SoError, SoNotFound } from '@/components/sales-orders/so-states'
import { previewState } from '../_shared'

// params are read inside the Suspense child only: the [id] segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<SoDetailLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, id }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <SoDetailLoading />
  if (preview === 'error') return <SoError tab={null} />
  let data
  let failed = false
  try {
    data = await getSoDetail(decodeURIComponent(id))
  } catch (e) {
    failed = true
    console.error('[sales-orders] detail read failed', e)
  }
  if (failed) return <SoError tab={null} />
  if (!data) return <SoNotFound />
  return <SoDetailView data={data} />
}
