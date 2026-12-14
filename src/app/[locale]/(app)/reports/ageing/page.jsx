import { setRequestLocale } from 'next-intl/server'
import { ReportTabPage } from '../_shared'

// /reports/ageing = Stock age (map §3.2).
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ReportTabPage tab="ageing" searchParams={searchParams} />
}
