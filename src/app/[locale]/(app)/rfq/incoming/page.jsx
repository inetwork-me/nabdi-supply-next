import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { getIncomingView } from '@/lib/server/rfq'
import { IncomingView } from '@/components/rfq/incoming-view'
import { RfqEmpty, RfqError, RfqLoading } from '@/components/rfq/states'
import { listFilters, one, previewState } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<RfqLoading tab="incoming" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <RfqLoading tab="incoming" />
  if (preview === 'empty') return <RfqEmpty tab="incoming" />
  let data
  try {
    if (preview === 'error') throw new Error('preview: error state')
    data = await getIncomingView({ ...listFilters(sp), offer: one(sp.offer, null) })
  } catch (e) {
    console.error('[rfq] incoming read failed', e)
  }
  if (!data) return <RfqError tab="incoming" />
  return <IncomingView data={data} />
}
