import { setRequestLocale } from 'next-intl/server'
import { NtfTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <NtfTabPage tab="stock" locale={locale} searchParams={searchParams} />
}
