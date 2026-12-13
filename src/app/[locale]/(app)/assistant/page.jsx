import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getRecommendationsView } from '@/lib/server/assistant'
import { RecommendationsView } from '@/components/assistant/recommendations-view'
import { AssistantError, RecommendationsEmpty, RecommendationsLoading } from '@/components/assistant/states'
import { previewState, readLastRun } from './last-run'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<RecommendationsLoading />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const state = previewState(sp)
  if (state === 'loading') return <RecommendationsLoading />
  if (state === 'empty') return <RecommendationsEmpty />
  let data
  try {
    if (state === 'error') throw new Error('preview: error state')
    data = await getRecommendationsView({ q: sp.q, branch: sp.branch, confidence: sp.confidence, type: sp.type })
  } catch (e) {
    console.error('[assistant]', e)
    return <AssistantError time={await readLastRun(locale)} />
  }
  return <RecommendationsView {...data} />
}
