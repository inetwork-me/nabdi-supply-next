// Shared bits of the Invoices routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getInvoicesTab } from '@/lib/server/invoices'
import { InvListView } from '@/components/invoices/inv-list-view'
import { InvError, InvLoading } from '@/components/invoices/inv-states'

/** First value of a search param, or the fallback. */
export const one = (v, fallback = null) => (Array.isArray(v) ? v[0] : v) ?? fallback

const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames (map §2.11). */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state)
  return PREVIEW_STATES.has(v) ? v : null
}

/** A list tab: Suspense (Loading state) around the uncached read. */
export function InvTabPage({ tab, searchParams }) {
  return (
    <Suspense fallback={<InvLoading tab={tab} />}>
      <TabContent tab={tab} searchParams={searchParams} />
    </Suspense>
  )
}

async function TabContent({ tab, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <InvLoading tab={tab} />
  if (preview === 'error') return <InvError tab={tab} />
  let data
  try {
    data = await getInvoicesTab(
      tab,
      { q: one(sp.q), branch: one(sp.branch), period: one(sp.period), status: one(sp.status) },
      { send: one(sp.send), pay: one(sp.pay) },
    )
  } catch (e) {
    console.error('[invoices] list read failed', e)
  }
  if (!data) return <InvError tab={tab} />
  return <InvListView data={preview === 'empty' ? { ...data, rows: [], total: 0 } : data} />
}
