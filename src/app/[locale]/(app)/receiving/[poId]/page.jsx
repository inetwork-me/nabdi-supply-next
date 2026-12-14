import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound, redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getReceivePage } from '@/lib/server/receiving'
import { ReceiveView } from '@/components/receiving/receive-view'
import { ReceiveLoading } from '@/components/receiving/states'
import { ReceiveReadError } from '@/components/receiving/receive-error'
import { readTwice } from '../_shared'

// params are read inside the Suspense child only: the segment is dynamic (Next's instant-navigation check).
export default function Page({ params }) {
  return (
    <Suspense fallback={<ReceiveLoading />}>
      <Content params={params} />
    </Suspense>
  )
}

async function Content({ params }) {
  await connection()
  const { locale } = await params
  setRequestLocale(locale)
  const { poId } = await params
  const id = decodeURIComponent(poId)
  let data
  let failed = false
  try {
    data = await readTwice(() => getReceivePage(id))
  } catch (e) {
    failed = true
    console.error('[receiving] receive page read failed', e)
  }
  if (failed) return <ReceiveReadError />
  if (!data) notFound()
  // Only POs waiting on a receipt (accepted, preparing, shipped) can be received; others open their PO.
  if (data.redirect) redirect(`/${locale}${data.redirect}`)
  return <ReceiveView key={id} data={data} />
}
