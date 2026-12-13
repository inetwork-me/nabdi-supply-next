import { setRequestLocale } from 'next-intl/server'
import { PoTabPage } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  // legacy: old Dashboard URLs ?po=<id> / ?tab=… redirect (inside the Suspense child, where searchParams are read).
  return <PoTabPage tab="inProgress" searchParams={searchParams} locale={locale} legacy />
}
