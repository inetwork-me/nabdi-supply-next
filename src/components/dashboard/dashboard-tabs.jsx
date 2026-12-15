'use client'

import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const DASHBOARD_TABS = [
  { key: 'overview', href: '/dashboard' },
  { key: 'purchasing', href: '/dashboard/purchasing' },
  { key: 'sales', href: '/dashboard/sales' },
]
const HREF = Object.fromEntries(DASHBOARD_TABS.map((x) => [x.key, x.href]))

/**
 * Segmented Tabs (Figma 248×37, logical start). Tabs are routes: picking a tab navigates (locale kept by the
 * next-intl router, scroll to top); the active tab = the current route. Manual activation: arrows move focus,
 * Enter / Space / click open the tab.
 */
export function DashboardTabs({ tab }) {
  const t = useTranslations('dashboard')
  const router = useRouter()
  const [, start] = useTransition()
  return (
    <Tabs value={tab} activationMode="manual" onValueChange={(v) => v !== tab && start(() => router.push(HREF[v]))}>
      <TabsList aria-label={t('tabs.label')}>
        {DASHBOARD_TABS.map((x) => (
          <TabsTrigger key={x.key} value={x.key} data-tour={{ overview: 'dash-tab-overview', purchasing: 'dash-tab-purchasing', sales: 'dash-tab-sales' }[x.key]} onMouseEnter={() => router.prefetch(x.href)} onFocus={() => router.prefetch(x.href)}>
            {t(`tabs.${x.key}`)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
