import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getReceiptsTab } from '@/lib/server/receiving'
import { ReceiptsView } from '@/components/receiving/receipts-view'
import { ReceivingError, ReceivingLoading } from '@/components/receiving/states'
import { one, previewState, readTwice } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<ReceivingLoading tab="receipts" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <ReceivingLoading tab="receipts" />
  if (preview === 'error') return <ReceivingError tab="receipts" />
  let data
  try {
    data = await readTwice(() => getReceiptsTab({ branch: one(sp.branch), q: one(sp.q, ''), status: one(sp.status), period: one(sp.period, '90'), grn: one(sp.grn, null) }))
  } catch (e) {
    console.error('[receiving] receipts read failed', e)
  }
  if (!data) return <ReceivingError tab="receipts" />
  return <ReceiptsView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
