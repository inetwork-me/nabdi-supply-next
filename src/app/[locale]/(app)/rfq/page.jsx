import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getMyRfqsView } from '@/lib/server/rfq'
import { MyRfqsView } from '@/components/rfq/my-rfqs-view'
import { RfqEmpty, RfqError, RfqLoading } from '@/components/rfq/states'
import { listFilters, one, previewState } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<RfqLoading tab="mine" />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

/**
 * Old Dashboard / Stock URLs (map §2.X, §6.2) → the new routes:
 *   ?new=1&from=… → /rfq/new?from=…   ·  ?tab=incoming(&rfq=<id>&sheet=offer) → /rfq/incoming(?offer=<id>)
 *   ?productId=<id>&qty=<n> (Stock "Request quotes") → /rfq/new?product=<id>&qty=<n>
 */
function legacyTarget(sp) {
  if (one(sp.new, null) === '1') {
    const from = one(sp.from, null)
    return `/rfq/new${from ? `?from=${encodeURIComponent(from)}` : ''}`
  }
  if (one(sp.tab, null) === 'incoming') {
    const id = one(sp.rfq, null)
    return id && one(sp.sheet, null) === 'offer' ? `/rfq/incoming?offer=${encodeURIComponent(id)}` : '/rfq/incoming'
  }
  const product = one(sp.productId, null)
  if (product) {
    const qty = one(sp.qty, null)
    return `/rfq/new?product=${encodeURIComponent(product)}${qty ? `&qty=${encodeURIComponent(qty)}` : ''}`
  }
  return null
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const target = legacyTarget(sp)
  if (target) redirect(`/${locale}${target}`)
  const preview = previewState(sp)
  if (preview === 'loading') return <RfqLoading tab="mine" />
  if (preview === 'empty') return <RfqEmpty tab="mine" />
  let data
  try {
    if (preview === 'error') throw new Error('preview: error state')
    data = await getMyRfqsView(listFilters(sp))
  } catch (e) {
    console.error('[rfq] my RFQs read failed', e)
  }
  if (!data) return <RfqError tab="mine" />
  return <MyRfqsView data={data} />
}
