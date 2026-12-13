import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getAwardedView } from '@/lib/server/compare'
import { AwardedView } from '@/components/compare/lists-view'
import { CompareEmpty, CompareError, CompareLoading } from '@/components/compare/compare-frame'
import { listFilters, previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CompareLoading tab="awarded" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <CompareLoading tab="awarded" />
  if (preview === 'empty') return <CompareEmpty tab="awarded" />
  let data
  try {
    if (preview === 'error') throw new Error('preview: error state')
    data = await getAwardedView(listFilters(sp))
  } catch (e) {
    console.error('[compare] awarded read failed', e)
  }
  if (!data) return <CompareError tab="awarded" />
  return <AwardedView data={data} />
}
