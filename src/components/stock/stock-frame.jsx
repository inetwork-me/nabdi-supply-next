'use client'

// Stock page top (map §3.0) + the module's overlays (Add batch sheet, Write-off dialog, v1.3: Product sheet and
// Upload Excel dialog) shared by every Stock route.
// Tabs are routes: Segmented Tabs (manual activation) whose triggers push the locale-aware route.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { AddBatchSheet } from './add-batch-sheet'
import { WriteOffDialog } from './write-off-dialog'
import { ProductSheet } from './product-sheet'
import { ImportDialog } from './import-dialog'
import { downloadTemplate } from './import-files'

export const STOCK_TABS = [
  { key: 'products', href: '/stock' },
  { key: 'batches', href: '/stock/batches' },
  { key: 'nearExpiry', href: '/stock/near-expiry' },
  { key: 'movements', href: '/stock/movements' },
]

/** Guided-tour `data-tour` ids on the tab triggers. */
const TAB_TOUR = { products: 'stock-tab-products', batches: 'stock-tab-batches', nearExpiry: 'stock-tab-near-expiry', movements: 'stock-tab-movements' }

const noop = () => {}
const Ctx = React.createContext({ addBatch: noop, writeOff: noop, newProduct: noop, editProduct: noop, importExcel: noop, downloadTemplate: noop })
/**
 * { addBatch(productId?), writeOff(batchId?, onlyIds?), newProduct(), editProduct(productId, { focus? }), importExcel(), downloadTemplate() };
 * onlyIds limits the dialog's batch list. editProduct(id, { focus: 'image' }) opens the sheet with the image group in view
 * and its trigger focused (v1.6, Stock product page «غيّر الصورة»).
 */
export const useStockActions = () => React.useContext(Ctx)

/**
 * Holds the Add batch sheet and Write-off dialog for the page. `form` = stock-views formData.
 * Deep links: `?sheet=add-batch&productId=<id>` on any Stock route opens the sheet; `?upload=1` (Dashboard onboarding)
 * opens Upload Excel. Closing drops the params (replace).
 */
export function StockActionsProvider({ form, children }) {
  const locale = useLocale()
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
  const dropParams = (...keys) => {
    const next = new URLSearchParams(sp.toString())
    for (const k of keys) next.delete(k)
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }
  const [dialog, setDialog] = React.useState({ open: false, batchId: null, only: null })
  const [product, setProduct] = React.useState({ open: false, mode: 'new', productId: null, focus: null })
  const urlUpload = sp.get('upload') === '1'
  const [importOpen, setImportOpen] = React.useState(false)
  const closeImport = (open) => {
    setImportOpen(open)
    if (!open && urlUpload) dropParams('upload')
  }
  const value = React.useMemo(
    () => ({
      addBatch: (productId = null) => setSheet({ open: true, productId }),
      writeOff: (batchId = null, only = null) => setDialog({ open: true, batchId, only }),
      newProduct: () => setProduct({ open: true, mode: 'new', productId: null, focus: null }),
      editProduct: (productId, { focus = null } = {}) => setProduct({ open: true, mode: 'edit', productId, focus }),
      importExcel: () => setImportOpen(true),
      downloadTemplate: () => downloadTemplate({ locale, form }),
    }),
    [locale, form],
  )
  const editing = product.mode === 'edit' ? form?.productsFull?.find((p) => p.id === product.productId) ?? null : null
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
          <ProductSheet
            open={product.open} onOpenChange={(open) => setProduct((s) => ({ ...s, open }))}
            mode={product.mode} product={editing} form={form} focus={product.focus}
          />
          <ImportDialog open={importOpen || urlUpload} onOpenChange={closeImport} form={form} />
        </>
      )}
    </Ctx.Provider>
  )
}

/**
 * Compact page top: sr-only title; tabs at the start, «Page actions» at the end. lg+, left → right in both languages:
 * Export list (Outline sm) · New product · Upload Excel (Outline) · Add batch (primary). Below lg: Export list · ⋯ «More
 * actions» (New product · Upload Excel · Download import template; Figma 209:35359) · round primary. Empty state: no export.
 */
export function StockPageTop({ tab, onExport, showExport = true }) {
  const t = useTranslations('stock')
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
    <PageHeader
      title={t('title')}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {STOCK_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={TAB_TOUR[s.key]}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
      extra={[
        showExport && { label: t('actions.exportList'), icon: 'document-download', onClick: onExport, disabled: !onExport, tour: 'stock-export' },
        <span key="more" className="inline-flex lg:hidden">
          <ResponsiveMenu
            title={t('actions.more')}
            items={[
              { key: 'new', label: t('pageMenu.newProduct'), icon: 'additem', onSelect: () => actions.newProduct(), tour: 'stock-menu-new-product' },
              { key: 'upload', label: t('pageMenu.uploadExcel'), icon: 'document-upload', onSelect: () => actions.importExcel(), tour: 'stock-menu-upload' },
              { key: 'template', label: t('pageMenu.downloadTemplate'), icon: 'document-download', onSelect: () => actions.downloadTemplate() },
            ]}
            trigger={
              <Button variant="outline" size="icon-sm" aria-label={t('actions.more')} className="max-md:size-11" data-tour="stock-more">
                <Icon name="more" size={16} />
              </Button>
            }
          />
        </span>,
      ].filter(Boolean)}
      actions={[
        <Button key="new" variant="outline" onClick={() => actions.newProduct()} data-tour="stock-new-product">
          <Icon name="additem" size={16} />
          {t('actions.newProduct')}
        </Button>,
        <Button key="upload" variant="outline" onClick={() => actions.importExcel()} data-tour="stock-upload-excel">
          <Icon name="document-upload" size={16} />
          {t('actions.uploadExcel')}
        </Button>,
        <Button key="add" onClick={() => actions.addBatch()} data-tour="stock-add-batch">
          <Icon name="add" size={16} />
          {t('actions.addBatch')}
        </Button>,
      ]}
      primary={{ label: t('actions.addBatch'), icon: 'add', onClick: () => actions.addBatch(), tour: 'stock-add-batch' }}
    />
  )
}
