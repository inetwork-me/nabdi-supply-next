'use client'

// Stock page top (map §3.0) + the module's overlays (Add batch sheet, Write-off dialog) shared by every Stock route.
// Tabs are routes: Segmented Tabs (manual activation) whose triggers push the locale-aware route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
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
/** { addBatch(productId?), writeOff(batchId?, onlyIds?), comingSoon() }; onlyIds limits the dialog's batch list. */
export const useStockActions = () => React.useContext(Ctx)

/**
 * Holds the Add batch sheet and Write-off dialog for the page. `form` = stock-views formData.
 * Deep link: `?sheet=add-batch&productId=<id>` on any Stock route opens the sheet; closing it drops both params (replace).
 */
export function StockActionsProvider({ form, children }) {
  const tc = useTranslations('common')
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const urlSheet = sp.get('sheet') === 'add-batch'
  const urlProduct = sp.get('productId')
  const [state, setSheet] = React.useState({ open: false, productId: null })
  const sheet = urlSheet ? { open: true, productId: urlProduct } : state
  const closeSheet = (open) => {
    setSheet((s) => ({ ...s, open }))
    if (!open && urlSheet) {
      const next = new URLSearchParams(sp.toString())
      next.delete('sheet')
      next.delete('productId')
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    }
  }
  const [dialog, setDialog] = React.useState({ open: false, batchId: null, only: null })
  const value = React.useMemo(
    () => ({
      addBatch: (productId = null) => setSheet({ open: true, productId }),
      writeOff: (batchId = null, only = null) => setDialog({ open: true, batchId, only }),
      comingSoon: () => notify.info(tc('comingSoon')),
    }),
    [tc],
  )
  return (
    <Ctx.Provider value={value}>
      {children}
      {form && (
        <>
          <AddBatchSheet open={sheet.open} onOpenChange={closeSheet} form={form} productId={sheet.productId} />
          <WriteOffDialog
            open={dialog.open} onOpenChange={(open) => setDialog((s) => ({ ...s, open }))} batchId={dialog.batchId}
            form={dialog.only ? { ...form, writeOff: form.writeOff.filter((b) => dialog.only.includes(b.id)) } : form}
          />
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
  // The clicked tab shows at once (pending) until its route renders. Next keeps a left route alive but hidden
  // (<Activity>), so the cleanup clears pending when this route is hidden: coming back shows the route's own tab.
  const [pending, setPending] = React.useState(null)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setPending(null)
  }
  React.useEffect(() => () => setPending(null), [])
  const active = pending ?? tab
  const router = useRouter()
  React.useEffect(() => {
    for (const s of STOCK_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = STOCK_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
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
