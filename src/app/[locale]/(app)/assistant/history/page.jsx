import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getHistoryView } from '@/lib/server/assistant'
import { HistoryView } from '@/components/assistant/history-view'
import { AssistantError, TableLoading } from '@/components/assistant/states'
import { emptyPage, previewState, readLastRun } from '../last-run'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<TableLoading rows={8} />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const state = previewState(sp)
  if (state === 'loading') return <TableLoading rows={8} />
  let data
  try {
    if (state === 'error') throw new Error('preview: error state')
    data = await getHistoryView({ q: sp.q, branch: sp.branch, outcome: sp.outcome, period: sp.period, page: sp.page })
  } catch (e) {
    console.error('[assistant/history]', e)
    return <AssistantError table time={await readLastRun(locale)} />
  }
  return <HistoryView {...(state === 'empty' ? emptyPage(data) : data)} />
}
