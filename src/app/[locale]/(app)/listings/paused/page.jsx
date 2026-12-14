import { setRequestLocale } from 'next-intl/server'
import { ListingsTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ListingsTabPage tab="pausedDrafts" searchParams={searchParams} />
}
