import { setRequestLocale } from 'next-intl/server'
import { SettingsPage } from '../_shared'

/** Settings › assistant (Figma 3:16, map §2). A fixed route per section, so unknown sections 404 by routing. */
export default async function Page({ params, searchParams }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SettingsPage section="assistant" searchParams={searchParams} />
}
