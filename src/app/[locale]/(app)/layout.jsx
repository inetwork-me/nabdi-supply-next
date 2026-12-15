import { Suspense } from 'react'
import { connection } from 'next/server'
import { setRequestLocale } from 'next-intl/server'
import { AppShell } from '@/components/supply/app-shell'
import { ShellSkeleton } from '@/components/supply/shell-skeleton'
import { getSession } from '@/lib/server/session'
import { roleNames } from '@/lib/server/tours'

/** The signed-in app: Supply shell (sidebar/rail + header) around every module page. */
export default async function AppLayout({ children, params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense
      fallback={
        // The shell reads the pathname; for dynamic-param routes that is unknown at build, so it gets its own boundary.
        <Suspense fallback={<ShellSkeleton />}>
          <AppShell counts={{}}>{null}</AppShell>
        </Suspense>
      }
    >
      <ShellWithSession>{children}</ShellWithSession>
    </Suspense>
  )
}

/** A short URL for the stored logo; the version changes with the logo so the browser re-fetches it. */
function logoUrlOf(logo) {
  if (!logo) return undefined
  // GitHub Pages build: no server to serve it, the stored image (a data URL) is used as is.
  if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') return logo
  let h = 0
  for (let i = 0; i < logo.length; i += 97) h = (h * 31 + logo.charCodeAt(i)) | 0
  return `/api/org/logo?v=${(h >>> 0).toString(36)}-${logo.length}`
}

async function ShellWithSession({ children }) {
  await connection()
  const [s, names] = await Promise.all([getSession(), roleNames()])
  const provider = { name: s.org.shortName, branch: s.branch?.shortName ?? s.branch?.name }
  const user = { initials: s.user.initials, name: s.user.name, role: s.user.title }
  // Guided tours (v1.2): who's signed in, their role, and their saved progress.
  const tours = { userId: s.user.id, roleId: s.role?.id ?? null, roleNames: names, progress: s.user.tourProgress ?? {}, hiddenModules: s.hiddenModules }
  return (
    <AppShell hiddenModules={s.hiddenModules} counts={s.counts} unread={s.unread} provider={provider} user={user} logoUrl={logoUrlOf(s.org.logo)} tours={tours}>
      {children}
    </AppShell>
  )
}
