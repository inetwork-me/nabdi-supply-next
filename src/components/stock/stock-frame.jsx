'use client'

// Stock page top (map §3.0) + the module's overlays (Add batch sheet, Write-off dialog) shared by every Stock route.
// Tabs are routes: Segmented Tabs (manual activation) whose triggers push the locale-aware route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { notify } from '@/components/nabdi/notify'
import { AddBatchSheet } from './add-batch-sheet'
import { WriteOffDialog } from './write-off-dialog'

export const STOCK_TABS = [
  { key: 'products', href: '/stock' },
  { key: 'batches', href: '/stock/batches' },
  { key: 'nearExpiry', href: '/stock/near-expiry' },
  { key: 'movements', href: '/stock/movements' },
]

const Ctx = React.createContext({ addBatch: () => {}, writeOff: () => {}, comingSoon: () => {} })
/** { addBatch(productId?), writeOff(batchId?), comingSoon() } */
export const useStockActions = () => React.useContext(Ctx)

/** Holds the Add batch sheet and Write-off dialog for the page. `form` = stock-views formData. */
export function StockActionsProvider({ form, children }) {
  const tc = useTranslations('common')
  const [sheet, setSheet] = React.useState({ open: false, productId: null })
  const [dialog, setDialog] = React.useState({ open: false, batchId: null })
  const value = React.useMemo(
    () => ({
      addBatch: (productId = null) => setSheet({ open: true, productId }),
      writeOff: (batchId = null) => setDialog({ open: true, batchId }),
      comingSoon: () => notify.info(tc('comingSoon')),
    }),
    [tc],
  )
  return (
    <Ctx.Provider value={value}>
      {children}
      {form && (
        <>
          <AddBatchSheet open={sheet.open} onOpenChange={(open) => setSheet((s) => ({ ...s, open }))} form={form} productId={sheet.productId} />
          <WriteOffDialog open={dialog.open} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} form={form} batchId={dialog.batchId} />
        </>
      )}
    </Ctx.Provider>
  )
}

/** Page Header (title, subtitle, Upload Excel + Add batch) and the tabs row with Export at the logical end. */
export function StockPageTop({ tab, onExport, showExport = true }) {
  const t = useTranslations('stock')
  const tc = useTranslations('common')
  const actions = useStockActions()
  const [active, setActive] = React.useState(tab)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setActive(tab)
  }
  const router = useRouter()
  React.useEffect(() => {
    for (const s of STOCK_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = STOCK_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setActive(key)
    router.push(s.href)
  }
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        secondary={{ label: t('actions.uploadExcel'), icon: 'document-upload', onClick: () => notify.info(tc('comingSoon')) }}
        primary={{ label: t('actions.addBatch'), icon: 'add', onClick: () => actions.addBatch() }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {STOCK_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {showExport && (
          <Button variant="outline" size="sm" onClick={onExport} disabled={!onExport}>
            <Icon name="document-download" size={16} />
            {t('actions.exportList')}
          </Button>
        )}
      </div>
    </>
  )
}
