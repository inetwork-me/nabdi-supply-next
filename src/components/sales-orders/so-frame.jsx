'use client'

// Sales orders page top (map §4.0): Page Header (Export orders Outline at 1440; round primary Export at 768, as Figma)
// and the Segmented Tabs row. Tabs are routes (router.push, locale kept).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { SO_TABS } from '@/lib/domain/sales-orders-view'

export function SoPageTop({ tab, onExport }) {
  const t = useTranslations('salesOrders')
  const router = useRouter()
  // Optimistic tab while the next route loads. Next keeps a left route alive in a hidden <Activity>; the effect
  // cleanup runs when it is hidden, so a route shown again starts from its own tab, not the one clicked last time.
  const [pending, setPending] = React.useState(null)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setPending(null)
  }
  React.useEffect(() => () => setPending(null), [])
  const active = pending ?? tab
  React.useEffect(() => {
    for (const s of SO_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = SO_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  const exportAction = { label: t('actions.exportOrders'), icon: 'document-download', onClick: onExport, disabled: !onExport, tour: 'so-export' }
  return (
    <PageHeader
      title={t('title')}
      actions={[
        <Button key="e" variant="outline" onClick={onExport} disabled={!onExport} data-tour="so-export">
          <Icon name="document-download" size={16} />
          {t('actions.exportOrders')}
        </Button>,
      ]}
      primary={exportAction}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {SO_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={s.key === 'inProgress' ? 'so-tab-in-progress' : s.key === 'completed' ? 'so-tab-completed' : 'so-tab-new'}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
