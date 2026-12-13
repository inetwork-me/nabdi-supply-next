import { setRequestLocale } from 'next-intl/server'
import { ModulePlaceholder } from '@/components/supply/module-placeholder'

export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ModulePlaceholder module="purchase-orders" />
}
