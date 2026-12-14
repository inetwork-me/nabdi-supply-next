import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getProviderDetail } from '@/lib/server/providers'
import { ProviderDetailView } from '@/components/providers/provider-detail-view'
import { ProviderDetailLoading, ProviderNotFound, ProvidersError } from '@/components/providers/providers-states'
import { one, previewState } from '../_shared'

// params are read inside the Suspense child only: the [id] segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ProviderDetailLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, id }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <ProviderDetailLoading />
  if (preview === 'error') return <ProvidersError tab={null} />
  let data
  let failed = false
  try {
    data = await getProviderDetail(decodeURIComponent(id), { rate: one(sp.rate, null) })
  } catch (e) {
    failed = true
    console.error('[providers] detail read failed', e)
  }
  if (failed) return <ProvidersError tab={null} />
  if (!data) return <ProviderNotFound />
  return <ProviderDetailView data={data} />
}
