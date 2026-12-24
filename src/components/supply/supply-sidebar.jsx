'use client'

// Supply Sidebar (Supply file local component 5:2757 · RTL 5:1809 / LTR 5:2756; WAVE0 map §3.1).
// w-64 (256) p-3 gap-4 bg-sidebar, 1 px sidebar-border on the inner edge, full height.
// Header (p-2 gap-2): Nabdi tile 44×32 bg-primary (logo on dark 34×14) · provider tile size-8 bg-primary-soft
// (`hospital`, the provider logo goes here) · name (Label sm) + branch (Caption muted), both truncate ·
// collapse Icon Button ghost sm `sidebar-left` (mirrored in RTL) with aria-label + tooltip.
// Groups (gap 0.5): Caption group label h-7 px-3 + Sidebar Items; counts = Badge primary soft. Built from nav-config;
// hidden modules aren't rendered. Spacer, then the user card (Avatar sm + name/role + `more` → account menu).
import * as React from 'react'
import Image from 'next/image'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SidebarItem } from '@/components/nabdi/sidebar-item'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_PROVIDER, DEMO_USER, isActive, visibleGroups } from '@/components/supply/nav-config'

export const SHELL_T = {
  collapse: { ar: 'صغّر القائمة', en: 'Collapse sidebar' },
  expand: { ar: 'كبّر القائمة', en: 'Expand sidebar' },
  nav: { ar: 'القائمة الرئيسية', en: 'Main navigation' },
  nabdi: { ar: 'نبضي', en: 'Nabdi' },
  accountMenu: { ar: 'قائمة الحساب', en: 'Account menu' },
  account: { ar: 'حسابي', en: 'My account' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  signOut: { ar: 'سجّل خروج', en: 'Sign out' },
}

const pickL = (v, locale) => (v && typeof v === 'object' && !React.isValidElement(v) ? v[locale] : v)

/** Nabdi tile: bg-primary with the white logo mark (Nabdi owns the system; first tile, no "Powered by" row). */
export function NabdiTile({ className, compact = false }) {
  const locale = useLocale()
  return (
    <span className={cn('inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary', compact ? 'w-10' : 'w-11', className)}>
      <Image
        // Unoptimized images don't get the base path (GitHub Pages build: /nabdi-supply-next).
        src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/brand/nabdi-logo-mark-on-dark.svg`}
        alt={SHELL_T.nabdi[locale]}
        width={compact ? 32 : 34}
        height={compact ? 13 : 14}
        unoptimized
      />
    </span>
  )
}

/** Provider tile: the hospital / provider logo slot. Pass `logo` (an element) to replace the icon. */
export function ProviderTile({ logo, className }) {
  return (
    <span className={cn('inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary-soft text-primary', className)}>
      {logo ?? <Icon name="hospital" size={20} />}
    </span>
  )
}

/** Account menu items shared by the sidebar user card, the rail avatar and the header avatar. */
export function useAccountItems(onSignOut) {
  const locale = useLocale()
  const router = useRouter()
  return [
    { key: 'account', label: SHELL_T.account[locale], icon: 'user', onSelect: () => router.push('/settings') },
    { key: 'settings', label: SHELL_T.settings[locale], icon: 'setting-2', onSelect: () => router.push('/settings') },
    { key: 'out', label: SHELL_T.signOut[locale], icon: 'logout', variant: 'destructive', separatorBefore: true, onSelect: onSignOut },
  ]
}

export function SupplySidebar({
  hiddenModules = [],
  counts = {},
  collapsed = false,
  onCollapsedChange,
  provider = DEMO_PROVIDER,
  user = DEMO_USER,
  providerLogo,
  onSignOut,
  activeHref,
  className,
}) {
  const locale = useLocale()
  const pathname = usePathname()
  const current = activeHref ?? pathname
  const groups = visibleGroups(hiddenModules)
  const accountItems = useAccountItems(onSignOut)
  const p = (v) => pickL(v, locale)

  return (
    <aside
      data-slot="supply-sidebar"
      data-collapsed={collapsed}
      className={cn('flex h-full w-64 shrink-0 flex-col gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3 text-sidebar-foreground', className)}
    >
      <div className="flex items-center gap-2 p-2">
        <NabdiTile />
        <ProviderTile logo={providerLogo} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate type-label-sm text-foreground">{p(provider.name)}</span>
          <span className="truncate type-caption text-muted-foreground">{p(provider.branch)}</span>
        </div>
        <SimpleTooltip label={SHELL_T.collapse[locale]} side={locale === 'ar' ? 'left' : 'right'}>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={SHELL_T.collapse[locale]}
            aria-expanded={!collapsed}
            onClick={() => onCollapsedChange?.(!collapsed)}
            className="text-muted-foreground"
            data-tour="shell-collapse"
          >
            <Icon name="sidebar-left" size={16} />
          </Button>
        </SimpleTooltip>
      </div>

      <nav aria-label={SHELL_T.nav[locale]} className="-mx-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3" data-tour="shell-nav">
        {groups.map((g) => (
          <div key={g.key} role="group" aria-labelledby={`nav-${g.key}`} className="flex flex-col gap-0.5">
            <div id={`nav-${g.key}`} className="flex h-7 items-center px-3 py-1.5 type-caption text-muted-foreground">
              {g.label[locale]}
            </div>
            {g.items.map((i) => (
              <SidebarItem
                key={i.module}
                href={i.href}
                icon={i.icon}
                label={i.label[locale]}
                count={counts[i.module]}
                active={isActive(current, i.href)}
                data-module={i.module}
              />
            ))}
          </div>
        ))}
      </nav>


      <div className="flex min-h-[54px] items-center gap-2.5 rounded-md border border-sidebar-border p-2" data-tour="shell-user">
        <Avatar size="sm">
          <AvatarFallback>{p(user.initials)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate type-label-sm text-foreground">{p(user.name)}</span>
          <span className="truncate type-caption text-muted-foreground">{p(user.role)}</span>
        </div>
        <ResponsiveMenu
          title={p(user.name)}
          showLabel
          items={accountItems}
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={SHELL_T.accountMenu[locale]} className="text-muted-foreground">
              <Icon name="more" size={16} />
            </Button>
          }
        />
      </div>
    </aside>
  )
}
