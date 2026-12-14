import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getNewRfqForm } from '@/lib/server/rfq'
import { readCollection } from '@/lib/server/store'
import { NewRfqView } from '@/components/rfq/new-rfq-view'
import { RfqError, RfqNewLoading } from '@/components/rfq/states'
import { one } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<RfqNewLoading />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

/** `?from=reorder` (Dashboard): the newest assistant draft if there is one, else the assistant's reorder tips (map §6.2). */
async function reorderTarget() {
  const rfqs = await readCollection('rfqs')
  const d = rfqs
    .filter((r) => r.direction === 'mine' && r.status === 'draft' && r.source === 'assistant')
    .sort((a, b) => String(b.createdAt ?? b.editedAt ?? '').localeCompare(String(a.createdAt ?? a.editedAt ?? '')))[0]
  return d ? `/rfq/new?draft=${encodeURIComponent(d.id)}` : '/assistant?type=reorder'
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const draftId = one(sp.draft, null)
  const from = one(sp.from, null)
  if (!draftId && from === 'reorder') redirect(`/${locale}${await reorderTarget()}`)
  let data
  try {
    data = await getNewRfqForm({ draftId, productId: one(sp.product, null), qty: one(sp.qty, null), fromId: from && from !== 'upload' ? from : null, missing: one(sp.missing, null), providerId: one(sp.provider, null) })
  } catch (e) {
    console.error('[rfq] new RFQ read failed', e)
  }
  if (!data) return <RfqError tab="mine" top={false} />
  return <NewRfqView key={data.draft?.id ?? 'new'} data={data} />
}
