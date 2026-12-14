import { setRequestLocale } from 'next-intl/server'
import { ReportTabPage } from './_shared'

// /reports = Profit & loss (map §3.1). ?print=1 renders the formal print view of an export (§3.5).
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ReportTabPage tab="pnl" searchParams={searchParams} />
}
