// Shared bits of the Reports routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getAgeing, getExpiry, getExport, getPnl } from '@/lib/server/reports'
import { PnlView } from '@/components/reports/pnl-view'
import { AgeingView } from '@/components/reports/ageing-view'
import { ExpiryView } from '@/components/reports/expiry-view'
import { PrintView } from '@/components/reports/print-view'
import { ReportsError, ReportsLoading } from '@/components/reports/states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = undefined) => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state, null)
  return PREVIEW_STATES.has(v) ? v : null
}

const READ = { pnl: getPnl, ageing: getAgeing, expiry: getExpiry }
const VIEW = { pnl: PnlView, ageing: AgeingView, expiry: ExpiryView }
const KEYS = ['period', 'from', 'to', 'branch', 'view', 'q', 'sort']

/** A report tab: Suspense (Loading state) around the uncached read. */
export function ReportTabPage({ tab, searchParams }) {
  return (
    <Suspense fallback={<ReportsLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} />
    </Suspense>
  )
}

async function TabContent({ tab, searchParams }) {
  await connection()
  const sp = await searchParams
  if (tab === 'pnl' && one(sp.print) === '1') return <PrintContent sp={sp} />
  const preview = previewState(sp)
  if (preview === 'loading') return <ReportsLoading tab={tab} />
  if (preview === 'error') return <ReportsError tab={tab} />
  let data
  try {
    data = await READ[tab](Object.fromEntries(KEYS.map((k) => [k, one(sp[k])])))
  } catch (e) {
    console.error('[reports] read failed', e)
  }
  if (!data) return <ReportsError tab={tab} />
  const View = VIEW[tab]
  return <View data={preview === 'empty' ? { ...data, empty: true } : data} />
}

async function PrintContent({ sp }) {
  let data
  try {
    data = await getExport({ report: one(sp.report), from: one(sp.from), to: one(sp.to), branch: one(sp.branch) })
  } catch (e) {
    console.error('[reports] print read failed', e)
  }
  if (!data) return <ReportsError tab={null} />
  return <PrintView data={data} />
}
