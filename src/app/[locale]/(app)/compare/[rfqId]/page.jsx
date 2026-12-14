import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getComparison } from '@/lib/server/compare'
import { ComparisonView } from '@/components/compare/comparison-view'
import { CompareError, ComparisonLoading, ComparisonNotFound } from '@/components/compare/compare-frame'
import { previewState } from '../_shared'

// params are read inside the Suspense child only: the segment is dynamic (Next's instant-navigation check).
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<ComparisonLoading />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const { locale } = await params
  setRequestLocale(locale)
  const { rfqId } = await params
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <ComparisonLoading />
  let data
  try {
    if (preview === 'error') throw new Error('preview: error state')
    data = await getComparison(decodeURIComponent(rfqId))
  } catch (e) {
    console.error('[compare] comparison read failed', e)
    return <CompareError top={false} />
  }
  if (!data) return <ComparisonNotFound />
  return <ComparisonView data={data} />
}
