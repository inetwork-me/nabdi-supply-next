'use client'

// Supply Rail (Supply file local component 5:3821 · RTL 5:3289 / LTR 5:3820; WAVE0 map §3.2).
// w-16 (64) p-3 gap-4 bg-sidebar, inner-edge sidebar-border, items centred.
// Header (py-2 gap-2, stacked): Nabdi tile 40×32 · provider tile · Expand Icon Button ghost sm (`sidebar-left`, mirrored).
// Same 7 groups without labels: Rail Items 40×40 (gap 0.5 inside a group, 16 between groups), tooltips on the
// logical end side, no counts. Footer: Avatar sm only (opens the account menu).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { RailItem } from '@/components/nabdi/rail-item'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_USER, isActive, visibleGroups } from '@/components/supply/nav-config'
import { NabdiTile, ProviderTile, SHELL_T, useAccountItems } from '@/components/supply/supply-sidebar'

export function SupplyRail({ hiddenModules = [], onExpand, canExpand = true, user = DEMO_USER, providerLogo, onSignOut, activeHref, className }) {
  const locale = useLocale()
  const pathname = usePathname()
  const current = activeHref ?? pathname
  const groups = visibleGroups(hiddenModules)
  const accountItems = useAccountItems(onSignOut)
  const endSide = locale === 'ar' ? 'left' : 'right'
  const p = (v) => (v && typeof v === 'object' ? v[locale] : v)

  return (
    <aside
      data-slot="supply-rail"
      className={cn('flex h-full w-16 shrink-0 flex-col items-center gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3', className)}
    >
      <div className="flex flex-col items-center gap-2 py-2">
        <NabdiTile compact />
        <ProviderTile logo={providerLogo} />
        {canExpand && (
          <SimpleTooltip label={SHELL_T.expand[locale]} side={endSide}>
            <Button variant="ghost" size="icon-sm" aria-label={SHELL_T.expand[locale]} aria-expanded={false} onClick={onExpand} className="text-muted-foreground" data-tour="shell-expand">
              <Icon name="sidebar-left" size={16} />
            </Button>
          </SimpleTooltip>
        )}
      </div>

      <nav aria-label={SHELL_T.nav[locale]} className="-mx-3 flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-3" data-tour="shell-nav">
        {groups.map((g) => (
          <div key={g.key} role="group" aria-label={g.label[locale]} className="flex flex-col items-center gap-0.5">
            {g.items.map((i) => (
              <RailItem key={i.module} href={i.href} icon={i.icon} label={i.label[locale]} active={isActive(current, i.href)} data-module={i.module} />
            ))}
          </div>
        ))}
      </nav>


      <div className="py-2">
        <ResponsiveMenu
          title={p(user.name)}
          showLabel
          items={accountItems}
          align="start"
          trigger={
            <button
              type="button"
              aria-label={`${SHELL_T.accountMenu[locale]} · ${p(user.name)}`}
              data-tour="shell-user"
              className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Avatar size="sm">
                <AvatarFallback>{p(user.initials)}</AvatarFallback>
              </Avatar>
            </button>
          }
        />
      </div>
    </aside>
  )
}
