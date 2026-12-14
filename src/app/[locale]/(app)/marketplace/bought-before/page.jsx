import { setRequestLocale } from 'next-intl/server'
import { MarketTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <MarketTabPage tab="boughtBefore" searchParams={searchParams} />
}
