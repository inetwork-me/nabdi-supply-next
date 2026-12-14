import { setRequestLocale } from 'next-intl/server'
import { SoTabPage } from '../_shared'

export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SoTabPage tab="inProgress" searchParams={searchParams} />
}
