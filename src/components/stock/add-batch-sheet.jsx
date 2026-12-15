'use client'

// Add batch sheet (Figma 40:3200 / sheet 40:3433; map §3.6). Side sheet End (400) from 768 up, Bottom Sheet below.
// Save → POST /api/actions/stock/add-batch (shared addBatch: batch + manual stockDoc + receive movement) → toast → refresh.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { sar, formatPercent } from '@/lib/money'
import { addDays } from '@/lib/dates'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { DateField } from '@/components/nabdi/date-field'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { useStockFormat } from './use-stock'

/** Server error key → field it belongs to. */
const FIELD_OF = {
  batchNoInvalid: 'batchNo', batchExists: 'batchNo', productNotFound: 'productId', branchNotFound: 'branchId',
  qtyInvalid: 'qty', priceInvalid: 'price', expiryInvalid: 'expiry',
}

const toHalalas = (v) => {
  const s = String(v ?? '').replace(/,/g, '').trim()
  if (!s || Number.isNaN(Number(s))) return null
  return sar(s)
}

export function AddBatchSheet({ open, onOpenChange, form, productId }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <AddBatchForm form={form} initialProductId={productId} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function AddBatchForm({ form, initialProductId, onDone }) {
  const t = useTranslations('stock.addBatch')
  const tc = useTranslations('common')
  const f = useStockFormat(form.branches)
  const router = useRouter()
  const mobile = useResponsiveDialogIsMobile()
  const size = mobile ? 'xl' : 'default'
  const [v, setV] = React.useState({
    productId: initialProductId ?? '', batchNo: '', branchId: form.defaultBranchId ?? form.branches[0]?.id ?? '', qty: '', cost: '', price: '', expiry: null,
  })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined, ...(k === 'cost' || k === 'price' ? { price: undefined } : {}) }))
  }
  const product = form.products.find((p) => p.id === v.productId)
  const unit = product?.unit ?? form.products[0]?.unit

  const cost = toHalalas(v.cost)
  const price = toHalalas(v.price)
  const qty = Number.parseInt(v.qty, 10)
  const ready = cost > 0 && price > 0
  const lines = [
    { key: 'm', label: t('margin'), value: ready ? formatPercent(((price - cost) / cost) * 100, { locale: f.locale }) : '—' },
    {
      key: 'p', label: t('expectedProfit'),
      value: ready && qty > 0 ? f.money(qty * (price - cost), { sign: price < cost ? 'auto' : 'never' }) : '—',
      tint: ready && qty > 0 ? (price >= cost ? 'profit' : 'loss') : undefined,
    },
    { key: 's', label: t('assistantSuggests'), value: product?.suggestedPriceHalalas ? t('sellAt', { amount: f.money2(product.suggestedPriceHalalas) }) : '—' },
  ]

  const submit = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!v.batchNo.trim()) errs.batchNo = t('errors.batchNoRequired')
    if (!v.productId) errs.productId = tc('errors.productNotFound')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    try {
      const res = await postAction('/api/actions/stock/add-batch', {
        batchId: v.batchNo.trim().toUpperCase(), productId: v.productId, branchId: v.branchId, qty: Number(v.qty),
        costHalalas: cost, priceHalalas: price, expiry: v.expiry ?? null,
      })
      notify.success(t('toast', { batch: res.batch?.id ?? v.batchNo }))
      onDone()
      router.refresh()
    } catch (err) {
      const field = FIELD_OF[err.code]
      const msg = tc.has(`errors.${err.code}`) ? tc(`errors.${err.code}`) : tc('errors.server')
      if (field) setErrors({ [field]: msg })
      else notify.error(msg)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col md:gap-0">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field data-invalid={!!errors.productId || undefined}>
          <FieldLabel required htmlFor="ab-product">{t('product')}</FieldLabel>
          <ResponsiveSelect
            id="ab-product" data-tour="stock-batch-product" size={size} value={v.productId || undefined} onValueChange={set('productId')} placeholder={t('pickProduct')}
            title={t('product')} invalid={!!errors.productId}
            options={form.products.map((p) => ({ value: p.id, label: f.pick(p.name) }))}
          />
          <FieldError>{errors.productId}</FieldError>
        </Field>
        <Field data-invalid={!!errors.batchNo || undefined}>
          <FieldLabel required htmlFor="ab-batch">{t('batchNo')}</FieldLabel>
          <Input
            id="ab-batch" data-tour="stock-batch-no" size={size} dir="ltr" autoComplete="off" placeholder="B-2612-0091" value={v.batchNo} aria-required="true"
            aria-invalid={!!errors.batchNo || undefined} aria-describedby="ab-batch-d" onChange={(e) => set('batchNo')(e.target.value)}
            className="text-start rtl:text-end"
          />
          {errors.batchNo ? <FieldError id="ab-batch-d">{errors.batchNo}</FieldError> : <FieldDescription id="ab-batch-d">{t('batchNoHelp')}</FieldDescription>}
        </Field>
        <Field data-invalid={!!errors.branchId || undefined}>
          <FieldLabel required htmlFor="ab-branch">{t('branch')}</FieldLabel>
          <ResponsiveSelect
            id="ab-branch" data-tour="stock-batch-branch" size={size} value={v.branchId} onValueChange={set('branchId')} title={t('branch')} invalid={!!errors.branchId}
            options={form.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))}
          />
          <FieldError>{errors.branchId}</FieldError>
        </Field>
        <Field data-invalid={!!errors.qty || undefined}>
          <FieldLabel required htmlFor="ab-qty">{t('quantity')}</FieldLabel>
          <Input
            id="ab-qty" data-tour="stock-batch-qty" size={size} inputMode="numeric" autoComplete="off" placeholder="0" value={v.qty} aria-required="true"
            aria-invalid={!!errors.qty || undefined} aria-describedby="ab-qty-d" onChange={(e) => set('qty')(e.target.value.replace(/[^\d]/g, ''))}
            className="tabular-nums"
          />
          {errors.qty ? <FieldError id="ab-qty-d">{errors.qty}</FieldError> : <FieldDescription id="ab-qty-d">{t('quantityHelp', { unit: f.unit(unit, 2) })}</FieldDescription>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field data-invalid={!!errors.price || undefined}>
            <FieldLabel required htmlFor="ab-cost">{t('unitCost', { unit: f.unit(unit, 1) })}</FieldLabel>
            <CurrencyInput id="ab-cost" data-tour="stock-batch-cost" size={size} value={v.cost} aria-invalid={!!errors.price || undefined} onChange={(e) => set('cost')(e.target.value)} />
          </Field>
          <Field data-invalid={!!errors.price || undefined}>
            <FieldLabel required htmlFor="ab-price">{t('sellingPrice')}</FieldLabel>
            <CurrencyInput id="ab-price" data-tour="stock-batch-price" size={size} value={v.price} aria-invalid={!!errors.price || undefined} onChange={(e) => set('price')(e.target.value)} />
          </Field>
          {errors.price && <FieldError className="col-span-2">{errors.price}</FieldError>}
        </div>
        <Field data-invalid={!!errors.expiry || undefined}>
          <FieldLabel required htmlFor="ab-expiry">{t('expiry')}</FieldLabel>
          <DateField
            id="ab-expiry" data-tour="stock-batch-expiry" size={size} value={v.expiry ?? undefined} onChange={set('expiry')} today={form.today} minDate={addDays(form.today, 1)}
            invalid={!!errors.expiry} aria-describedby="ab-expiry-d"
          />
          {errors.expiry ? <FieldError id="ab-expiry-d">{errors.expiry}</FieldError> : <FieldDescription id="ab-expiry-d">{t('expiryHelp')}</FieldDescription>}
        </Field>
        <SummaryBox lines={lines} />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="stock-batch-save">
          {t('save')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
