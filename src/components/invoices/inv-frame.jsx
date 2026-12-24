'use client'

// Invoices page top (map §2.0): Page Header [Outline «صدّر كشف حساب», Default «سجّل دفعة»] (768: one round primary
// Record payment; Export is dropped as Figma) and the Segmented Tabs row. Tabs are routes (router.push, locale kept).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { INVOICE_TABS } from '@/lib/domain/invoices-view'

// Guided tours: tab hooks (the Sales tab needs none).
const TAB_TOUR = { purchases: 'inv-tab-purchases', payments: 'inv-tab-payments' }

/** exportHref: CSV of the current tab (null = disabled). onRecord: opens the Record dialog (null = disabled). */
export function InvPageTop({ tab, exportHref, onExport, onRecord }) {
  const t = useTranslations('invoices')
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
    for (const s of INVOICE_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = INVOICE_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  const exportBtn = exportHref ? (
    <Button key="e" variant="outline" asChild data-tour="inv-export">
      <a href={exportHref} download onClick={onExport}>
        <Icon name="document-download" size={16} />
        {t('actions.exportStatement')}
      </a>
    </Button>
  ) : (
    <Button key="e" variant="outline" disabled data-tour="inv-export">
      <Icon name="document-download" size={16} />
      {t('actions.exportStatement')}
    </Button>
  )
  return (
    <PageHeader
      title={t('title')}
      actions={[
        exportBtn,
        <Button key="r" onClick={onRecord} disabled={!onRecord} data-tour="inv-record-top">
          <Icon name="wallet-money" size={16} />
          {t('actions.recordPayment')}
        </Button>,
      ]}
      primary={{ label: t('actions.recordPayment'), icon: 'wallet-money', onClick: onRecord, disabled: !onRecord, tour: 'inv-record-top' }}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {INVOICE_TABS.map((s) => (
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
