import { setRequestLocale } from 'next-intl/server'
import { DashboardScreen } from '@/components/dashboard/dashboard-screen'

/** Dashboard › Overview (Figma 7:72). */
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardScreen tab="overview" locale={locale} searchParams={searchParams} />
}
