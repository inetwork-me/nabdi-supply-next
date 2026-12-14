import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getPoDetail } from '@/lib/server/purchase-orders'
import { PoDetailView } from '@/components/purchase-orders/po-detail-view'
import { PoDetailLoading, PoError, PoNotFound } from '@/components/purchase-orders/po-states'
import { previewState } from '../_shared'

// params are read inside the Suspense child only: the segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<PoDetailLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const { locale } = await params
  setRequestLocale(locale)
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const preview = previewState(sp)
  if (preview === 'loading') return <PoDetailLoading />
  if (preview === 'error') return <PoError tab={null} />
  let data
  let failed = false
  try {
    data = await getPoDetail(decodeURIComponent(id))
  } catch (e) {
    failed = true
    console.error('[purchase-orders] detail read failed', e)
  }
  if (failed) return <PoError tab={null} />
  if (!data) return <PoNotFound />
  return <PoDetailView data={data} />
}
