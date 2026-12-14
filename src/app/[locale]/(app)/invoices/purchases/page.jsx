import { setRequestLocale } from 'next-intl/server'
import { InvTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <InvTabPage tab="purchases" searchParams={searchParams} />
}
