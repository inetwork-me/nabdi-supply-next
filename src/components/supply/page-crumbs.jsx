'use client'

import * as React from 'react'

/** Setter from AppShell; null outside the shell (DS showcase). */
export const CrumbsContext = React.createContext(null)

/**
 * A page sets its own breadcrumb (detail pages with a record name):
 *   <PageCrumbs items={[{ label: 'الرئيسية', href: '/dashboard' }, { label: 'المخزون', href: '/stock' }, { label: name }]} />
 * Labels are plain strings for the current locale. Cleared when the page unmounts; falls back to the nav-based crumbs.
 */
export function PageCrumbs({ items }) {
  const set = React.useContext(CrumbsContext)
  const key = JSON.stringify(items)
  React.useEffect(() => {
    if (!set) return undefined
    set(JSON.parse(key))
    return () => set(null)
  }, [set, key])
  return null
}
