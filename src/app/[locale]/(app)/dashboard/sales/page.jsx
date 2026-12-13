import { setRequestLocale } from 'next-intl/server'
import { DashboardScreen } from '@/components/dashboard/dashboard-screen'

/** Dashboard › Sales (Figma 13:1335). */
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardScreen tab="sales" locale={locale} searchParams={searchParams} />
}
