import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getAnalysisView } from '@/lib/server/assistant'
import { AnalysisView } from '@/components/assistant/analysis-view'
import { AssistantError, TableLoading } from '@/components/assistant/states'
import { readLastRun } from '../last-run'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<TableLoading rows={10} />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  let data
  try {
    data = await getAnalysisView({ q: sp.q, branch: sp.branch, status: sp.status, page: sp.page })
  } catch (e) {
    console.error('[assistant/analysis]', e)
    return <AssistantError table time={await readLastRun(locale)} />
  }
  return <AnalysisView {...data} />
}
