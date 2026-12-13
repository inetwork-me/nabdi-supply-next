import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getReturnsTab } from '@/lib/server/receiving'
import { ReturnsView } from '@/components/receiving/returns-view'
import { ReceivingError, ReceivingLoading } from '@/components/receiving/states'
import { one, previewState, readTwice } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<ReceivingLoading tab="returns" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <ReceivingLoading tab="returns" />
  if (preview === 'error') return <ReceivingError tab="returns" />
  let data
  try {
    data = await readTwice(() => getReturnsTab({ branch: one(sp.branch), q: one(sp.q, ''), status: one(sp.status), period: one(sp.period, '90'), ret: one(sp.ret, null) }))
  } catch (e) {
    console.error('[receiving] returns read failed', e)
  }
  if (!data) return <ReceivingError tab="returns" />
  return <ReturnsView data={preview === 'empty' ? { ...data, empty: true } : data} />
}
