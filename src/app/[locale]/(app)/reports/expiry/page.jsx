import { setRequestLocale } from 'next-intl/server'
import { ReportTabPage } from '../_shared'

// /reports/expiry = Expiry losses (map §3.3).
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ReportTabPage tab="expiry" searchParams={searchParams} />
}
