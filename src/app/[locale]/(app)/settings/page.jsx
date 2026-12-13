import { redirect } from '@/i18n/navigation'

/** /settings opens the first section (Company), as in Figma 3:16. */
export default async function SettingsIndex({ params }) {
  const { locale } = await params
  redirect({ href: '/settings/company', locale })
}
