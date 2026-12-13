import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { getRfqDetail } from '@/lib/server/rfq'
import { RfqDetailView } from '@/components/rfq/rfq-detail-view'
import { RfqDetailLoading, RfqError, RfqNotFound } from '@/components/rfq/states'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<RfqDetailLoading />}>
      <Content locale={locale} params={params} />
    </Suspense>
  )
}

async function Content({ locale, params }) {
  await connection()
  const { id } = await params
  let data
  let failed = false
  try {
    data = await getRfqDetail(decodeURIComponent(id))
  } catch (e) {
    failed = true
    console.error('[rfq] detail read failed', e)
  }
  if (failed) return <RfqError tab="mine" top={false} />
  if (data?.redirect) redirect(`/${locale}${data.redirect}`)
  if (!data) return <RfqNotFound />
  return <RfqDetailView data={data} />
}
