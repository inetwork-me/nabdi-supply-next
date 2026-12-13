import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { ModulePlaceholder } from '@/components/supply/module-placeholder'

/** Settings sections (Figma 3:16): Company · Branches · Users & roles · Payment & VAT · Assistant thresholds. */
export const SETTINGS_SECTIONS = ['company', 'branches', 'users', 'payment', 'assistant']

export function generateStaticParams() {
  return SETTINGS_SECTIONS.map((section) => ({ section }))
}

export default async function SettingsSection({ params }) {
  const { locale, section } = await params
  if (!SETTINGS_SECTIONS.includes(section)) notFound()
  setRequestLocale(locale)
  return <ModulePlaceholder module="settings" />
}
