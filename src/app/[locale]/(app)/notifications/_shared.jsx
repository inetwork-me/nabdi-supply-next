// Shared bits of the Notifications routes (private file: not a route).
import { Suspense } from 'react'
import { connection } from 'next/server'
import { notificationsPage } from '@/lib/server/notifications'
import { NtfView } from '@/components/notifications/ntf-view'
import { NtfError, NtfLoading } from '@/components/notifications/ntf-states'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? null
const PREVIEW_STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) to check the Figma state frames (map §3.6). */
function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state)
  return PREVIEW_STATES.has(v) ? v : null
}

/** A tab route: Suspense (Loading state) around the uncached read. */
export function NtfTabPage({ tab, locale, searchParams }) {
  return (
    <Suspense fallback={<NtfLoading tab={tab} />}>
      <TabContent tab={tab} locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function TabContent({ tab, locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <NtfLoading tab={tab} />
  if (preview === 'error') return <NtfError tab={tab} />
  let data
  try {
    data = await notificationsPage({ tab, locale })
  } catch (e) {
    console.error('[notifications] read failed', e)
  }
  if (!data) return <NtfError tab={tab} />
  if (preview === 'empty') {
    const zero = { unread: 0, total: 0 }
    data = { ...data, rows: [], counts: { all: zero, orders: zero, stock: zero, payments: zero } }
  }
  return <NtfView data={data} />
}
