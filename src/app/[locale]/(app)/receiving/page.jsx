import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getAwaitingTab } from '@/lib/server/receiving'
import { AwaitingView } from '@/components/receiving/awaiting-view'
import { ReceivingError, ReceivingLoading } from '@/components/receiving/states'
import { one, previewState, readTwice } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<ReceivingLoading tab="awaiting" />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

/**
 * Old Dashboard URLs (map §6.2, lead decision): ?po=<id> → /receiving/<id> (that page sends POs that wait on nothing
 * to /purchase-orders/<id>); ?tab=returns&ret=<id> → /receiving/returns?ret=<id>; ?tab=receipts|returns keeps the rest.
 */
function legacyTarget(locale, sp) {
  const po = one(sp.po, null)
  if (po) return `/${locale}/receiving/${encodeURIComponent(po)}`
  const tab = one(sp.tab, null)
  if (tab === 'receipts' || tab === 'returns') {
    const rest = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (k !== 'tab' && v != null) rest.set(k, one(v, ''))
    const qs = rest.toString()
    return `/${locale}/receiving/${tab}${qs ? `?${qs}` : ''}`
  }
  return null
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const target = legacyTarget(locale, sp)
  if (target) redirect(target)
  const preview = previewState(sp)
  if (preview === 'loading') return <ReceivingLoading tab="awaiting" />
  if (preview === 'error') return <ReceivingError tab="awaiting" />
  let data
  try {
    data = await readTwice(() => getAwaitingTab({ branch: one(sp.branch), q: one(sp.q, ''), status: one(sp.status) }))
  } catch (e) {
    console.error('[receiving] awaiting read failed', e)
  }
  if (!data) return <ReceivingError tab="awaiting" />
  return <AwaitingView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
