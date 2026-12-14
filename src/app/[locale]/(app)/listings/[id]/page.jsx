import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getListingDetail } from '@/lib/server/listings'
import { ListingDetailView } from '@/components/listings/listing-detail-view'
import { ListingDetailLoading, ListingNotFound, ListingsError } from '@/components/listings/states'
import { previewState } from '../_shared'

// params are read inside the Suspense child only: the [id] segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ListingDetailLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, id }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <ListingDetailLoading />
  if (preview === 'error') return <ListingsError tab={null} />
  let data
  let failed = false
  try {
    data = await getListingDetail(decodeURIComponent(id))
  } catch (e) {
    failed = true
    console.error('[listings] detail read failed', e)
  }
  if (failed) return <ListingsError tab={null} />
  if (!data) return <ListingNotFound />
  return <ListingDetailView data={data} />
}
