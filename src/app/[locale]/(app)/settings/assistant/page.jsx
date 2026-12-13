import { setRequestLocale } from 'next-intl/server'
import { ModulePlaceholder } from '@/components/supply/module-placeholder'

/** Settings › assistant (Figma 3:16). A fixed route per section, so unknown sections 404 by routing. */
export default async function Page({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ModulePlaceholder module="settings" />
}
