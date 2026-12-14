import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { helpArticle } from '@/lib/server/help'
import { ArticleView } from '@/components/help/article-view'
import { HelpError, HelpLoading, HelpNotFound } from '@/components/help/help-states'
import { previewState } from '../../_shared'

// params are read inside the Suspense child only: the [articleId] segment is dynamic.
export default function Page({ params, searchParams }) {
  return (
    <Suspense fallback={<HelpLoading variant="article" />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ params, searchParams }) {
  await connection()
  const [{ locale, articleId }, sp] = await Promise.all([params, searchParams])
  setRequestLocale(locale)
  const preview = previewState(sp)
  if (preview === 'loading') return <HelpLoading variant="article" />
  if (preview === 'error') return <HelpError withTop={false} />
  let data
  let failed = false
  try {
    data = await helpArticle(decodeURIComponent(articleId))
  } catch (e) {
    failed = true
    console.error('[help] article read failed', e)
  }
  if (failed) return <HelpError withTop={false} />
  if (!data) return <HelpNotFound />
  return <ArticleView data={data} />
}
