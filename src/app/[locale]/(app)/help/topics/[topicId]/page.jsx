import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { helpTopic } from '@/lib/server/help'
import { TopicView } from '@/components/help/topic-view'
import { HelpError, HelpLoading, HelpNotFound } from '@/components/help/help-states'
import { previewState } from '../../_shared'

// Topic page `_proposed` (Q18); /help/topics/all = every article grouped by topic ("See all questions").
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<HelpLoading variant="article" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, topicId }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <HelpLoading variant="article" />
  if (preview === 'error') return <HelpError withTop={false} />
  let data
  let failed = false
  try {
    data = await helpTopic(decodeURIComponent(topicId))
  } catch (e) {
    failed = true
    console.error('[help] topic read failed', e)
  }
  if (failed) return <HelpError withTop={false} />
  if (!data) return <HelpNotFound />
  return <TopicView data={data} />
}
