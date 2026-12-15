'use client'

// Supply app shell (WAVE0 map §3.4).
//   ≥1024: Supply Sidebar 256 (its collapse button folds it into the Rail; the rail's expand button unfolds it).
//   768–1023: Supply Rail 64 (expand opens the full sidebar as a Sheet from the logical start).
//   <768: Rail as well (not designed; DS rules kept: 44 px targets, bottom sheets for overlays).
// Header = DashboardHeader. Content: p-8 gap-6 at ≥1024, p-6 gap-4 at 768–1023, p-4 gap-4 below 768.
// Props pass through to the sidebar/rail: hiddenModules (per-branch / role visibility), counts, crumbs, unread.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { DashboardHeader } from '@/components/nabdi/dashboard-header'
import { SupplySidebar, SHELL_T } from '@/components/supply/supply-sidebar'
import { SupplyRail } from '@/components/supply/supply-rail'
import { CrumbsContext } from '@/components/supply/page-crumbs'
import { TourProvider } from '@/components/tours/tour-host'
import { QuickTourItems } from '@/components/tours/entry-points'

export function AppShell({
  children,
  hiddenModules = [],
  counts = {},
  crumbs,
  unread = true,
  defaultCollapsed = false,
  provider,
  user,
  providerLogo: providerLogoProp,
  /** org.logo (data URL) from Settings › Company: shown in the provider tile. */
  logoUrl,
  onSignOut,
  activeHref,
  className,
  contentClassName,
  /** Guided tours (v1.2): { userId, roleId, roleNames, progress, hiddenModules } from the session. */
  tours,
}) {
  const locale = useLocale()
  const providerLogo = providerLogoProp ?? (logoUrl ? (
    <Avatar className="size-8 rounded-md">
      <AvatarImage src={logoUrl} alt="" className="object-contain" />
    </Avatar>
  ) : undefined)
  const [collapsed, setCollapsed] = React.useState(defaultCollapsed)
  const [drawer, setDrawer] = React.useState(false)
  const pathname = usePathname()
  // Close the slide-out sidebar after navigating.
  const [lastPath, setLastPath] = React.useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setDrawer(false)
  }
  const [pageCrumbs, setPageCrumbs] = React.useState(null)
  const shared = { hiddenModules, providerLogo, onSignOut, activeHref, ...(user ? { user } : {}) }

  return (
    <TourProvider value={tours}>
    <div data-slot="app-shell" className={cn('flex min-h-dvh bg-background', className)}>
      {/* ≥1024: full sidebar, or the rail when collapsed */}
      <div className="sticky top-0 h-dvh shrink-0 max-lg:hidden print:hidden">
        {collapsed ? (
          <SupplyRail {...shared} onExpand={() => setCollapsed(false)} />
        ) : (
          <SupplySidebar {...shared} {...(provider ? { provider } : {})} counts={counts} collapsed={false} onCollapsedChange={setCollapsed} />
        )}
      </div>
      {/* <1024: the rail; expand opens the sidebar in a Sheet from the logical start */}
      <div className="sticky top-0 h-dvh shrink-0 lg:hidden print:hidden">
        <SupplyRail {...shared} onExpand={() => setDrawer(true)} />
      </div>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="start" showCloseButton={false} className="w-64 border-e-0 lg:hidden">
          <SheetTitle className="sr-only">{SHELL_T.nav[locale]}</SheetTitle>
          <SheetDescription className="sr-only">{SHELL_T.nav[locale]}</SheetDescription>
          <SupplySidebar
            {...shared}
            {...(provider ? { provider } : {})}
            counts={counts}
            collapsed={false}
            onCollapsedChange={() => setDrawer(false)}
            className="w-full"
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Printing a document (waybill, order) shows the page content only. */}
        <div className="contents print:hidden">
          <QuickTourItems>
            {(menuItems) => (
              <DashboardHeader crumbs={crumbs ?? pageCrumbs ?? undefined} unread={unread} onSignOut={onSignOut} menuItems={menuItems} {...(user ? { user } : {})} />
            )}
          </QuickTourItems>
        </div>
        <main
          id="main"
          className={cn('flex min-w-0 flex-1 flex-col gap-4 p-4 md:gap-4 md:p-6 lg:gap-6 lg:p-8 print:p-0', contentClassName)}
        >
          <CrumbsContext.Provider value={setPageCrumbs}>{children}</CrumbsContext.Provider>
        </main>
      </div>
    </div>
    </TourProvider>
  )
}
