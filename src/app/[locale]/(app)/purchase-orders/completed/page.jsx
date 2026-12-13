import { setRequestLocale } from 'next-intl/server'
import { PoTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <PoTabPage tab="completed" searchParams={searchParams} />
}
