import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getAwaitingView } from '@/lib/server/compare'
import { AwaitingView } from '@/components/compare/lists-view'
import { CompareEmpty, CompareError, CompareLoading } from '@/components/compare/compare-frame'
import { listFilters, one, previewState } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CompareLoading tab="awaiting" />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  // Old Dashboard URL (map §6): /compare?rfq=<id> → /compare/<id>.
  const legacy = one(sp.rfq, null)
  if (legacy) redirect(`/${locale}/compare/${encodeURIComponent(legacy)}`)
  const preview = previewState(sp)
  if (preview === 'loading') return <CompareLoading tab="awaiting" />
  if (preview === 'empty') return <CompareEmpty tab="awaiting" />
  let data
  try {
    if (preview === 'error') throw new Error('preview: error state')
    data = await getAwaitingView(listFilters(sp))
  } catch (e) {
    console.error('[compare] awaiting read failed', e)
  }
  if (!data) return <CompareError tab="awaiting" />
  return <AwaitingView data={data} />
}
