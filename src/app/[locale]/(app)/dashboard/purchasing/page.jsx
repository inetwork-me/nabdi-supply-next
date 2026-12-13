import { setRequestLocale } from 'next-intl/server'
import { DashboardScreen } from '@/components/dashboard/dashboard-screen'

/** Dashboard › Purchasing (Figma 12:852). */
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardScreen tab="purchasing" locale={locale} searchParams={searchParams} />
}
