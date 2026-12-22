'use client'

// Notifications page top (map §3.0): Page Header [Outline «إعدادات الإشعارات», Default «علّم الكل كمقروء»] (768: one
// round primary Mark all as read; Settings is reached from the Channels card) and the Segmented tabs (sub-routes).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { NOTIFICATION_TAB_ROUTES } from '@/lib/domain/notifications-view'

/** v1.4 guided tours: one `data-tour` per type tab (notifications.filter). */
const TAB_TOUR = { all: 'ntf-tab-all', orders: 'ntf-tab-orders', stock: 'ntf-tab-stock', payments: 'ntf-tab-payments' }

/** onMarkAll: null = disabled (0 unread, or a state without data). onSettings: opens ?settings=1 (null = disabled). */
export function NtfPageTop({ tab, onMarkAll, onSettings, marking = false }) {
  const t = useTranslations('notifications')
  const router = useRouter()
  // Optimistic tab while the next route loads (same pattern as Invoices: reset when the route's tab changes / hides).
  const [pending, setPending] = React.useState(null)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setPending(null)
  }
  React.useEffect(() => () => setPending(null), [])
  const active = pending ?? tab
  React.useEffect(() => {
    for (const s of NOTIFICATION_TAB_ROUTES) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = NOTIFICATION_TAB_ROUTES.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  return (
    <PageHeader
      title={t('title')}
      actions={[
        <Button key="s" variant="outline" onClick={onSettings} disabled={!onSettings} data-tour="ntf-settings">
          <Icon name="setting-2" size={16} />
          {t('actions.settings')}
        </Button>,
        <Button key="m" onClick={onMarkAll} disabled={!onMarkAll || marking} loading={marking} data-tour="ntf-mark-all">
          <Icon name="tick-circle" size={16} />
          {t('actions.markAllRead')}
        </Button>,
      ]}
      primary={{ label: t('actions.markAllRead'), icon: 'tick-circle', onClick: onMarkAll, disabled: !onMarkAll || marking, tour: 'ntf-mark-all' }}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label_proposed')} data-tour="ntf-tabs">
            {NOTIFICATION_TAB_ROUTES.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={TAB_TOUR[s.key]}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
