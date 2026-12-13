import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { AppShell } from '@/components/supply/app-shell'
import { getSession } from '@/lib/server/session'

/** The signed-in app: Supply shell (sidebar/rail + header) around every module page. */
export default async function AppLayout({ children, params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<AppShell counts={{}}>{null}</AppShell>}>
      <ShellWithSession>{children}</ShellWithSession>
    </Suspense>
  )
}

async function ShellWithSession({ children }) {
  await connection()
  const s = await getSession()
  const provider = { name: s.org.shortName, branch: s.branch?.shortName ?? s.branch?.name }
  const user = { initials: s.user.initials, name: s.user.name, role: s.user.title }
  return (
    <AppShell hiddenModules={s.hiddenModules} counts={s.counts} unread={s.unread} provider={provider} user={user}>
      {children}
    </AppShell>
  )
}
