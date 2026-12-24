'use client'

// Purchase orders page top (v1.1 compact): sr-only title; Segmented Tabs at the start, «Page actions» (Export list +
// New purchase order) at the end.
// Tabs are routes (router.push, locale kept). New purchase order has no designed flow → /rfq/new (lead decision).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { TABS } from '@/lib/domain/purchase-orders'

export const NEW_PO_HREF = '/rfq/new'

export function PoPageTop({ tab, onExport }) {
  const t = useTranslations('purchaseOrders')
  const router = useRouter()
  // The clicked tab shows as active only while its navigation is pending; otherwise the route decides. (Next keeps
  // the state of visited routes, so a local "active" state would come back stale when returning to a tab.)
  const [isPending, startTransition] = React.useTransition()
  const [target, setTarget] = React.useState(tab)
  const active = isPending ? target : tab
  React.useEffect(() => {
    for (const s of TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setTarget(key)
    startTransition(() => router.push(s.href))
  }
  return (
    <PageHeader
      title={t('title')}
      secondary={{ label: t('actions.exportList'), icon: 'export', onClick: onExport, disabled: !onExport, tour: 'po-export' }}
      primary={{ label: t('actions.newPo'), icon: 'add', href: NEW_PO_HREF, tour: 'po-new' }}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={s.key === 'approval' ? 'po-tab-approval' : s.key === 'completed' ? 'po-tab-completed' : undefined}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
