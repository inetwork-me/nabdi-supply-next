import { setRequestLocale } from 'next-intl/server'
import { ProvidersTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProvidersTabPage tab="directory" searchParams={searchParams} locale={locale} />
}
