import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { helpHome } from '@/lib/server/help'
import { HelpHomeView } from '@/components/help/help-home-view'
import { HelpError, HelpLoading } from '@/components/help/help-states'
import { one, previewState } from './_shared'

// Help centre (map §4): ?q= search (decision 70), ?ticket=1[&topic=][&order=] the ticket sheet.
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<HelpLoading />}>
      <Content locale={locale} searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ locale, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <HelpLoading />
  if (preview === 'error') return <HelpError />
  let data
  try {
    data = await helpHome({ q: one(sp.q), locale })
  } catch (e) {
    console.error('[help] read failed', e)
  }
  if (!data) return <HelpError />
  return <HelpHomeView data={data} />
}
