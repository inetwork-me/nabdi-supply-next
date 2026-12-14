import { setRequestLocale } from 'next-intl/server'
import { SoTabPage } from './_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  // legacy: old Dashboard URLs ?so=<id> / ?tab=… redirect (inside the Suspense child, where searchParams are read).
  return <SoTabPage tab="new" searchParams={searchParams} locale={locale} legacy />
}
