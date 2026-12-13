'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { SummaryBox } from '@/components/supply/summary-box'
import { sar } from '@/lib/money'
import { applyEdit, editBounds, editFieldsError, validateEdit } from '@/lib/domain/assistant-view'

/**
 * Edit dialog (map 4.4). Designed for `list` only (quantity + price, Summary box: expected profit, left in stock).
 * Other types use the same pattern (gap 4.D-3): reorder → quantity · drop-price → discount % · sell-first → price ·
 * write-off → quantity (Stock write-off wording, destructive summary + button).
 */
const COPY = {
  list: { desc: 'edit.description', submit: 'edit.submit' },
  reorder: { desc: 'edit.descriptionReorder', submit: 'edit.submitReorder' },
  'sell-first': { desc: 'edit.descriptionSellFirst', submit: 'edit.submitSellFirst' },
  'drop-price': { desc: 'edit.descriptionDrop', submit: 'edit.submitDrop' },
  'write-off': { desc: 'edit.descriptionWriteOff', submit: 'edit.submitWriteOff' },
}

const toInt = (s) => (String(s).trim() === '' ? NaN : /^\d+$/.test(String(s).trim()) ? Number(s) : NaN)
const toHalalas = (s) => (/^\d+(\.\d{1,2})?$/.test(String(s).trim()) ? sar(String(s).trim()) : NaN)

function EditForm({ rec, f, onSubmit, onCancel, busy }) {
  const t = f.t
  const b = editBounds(rec)
  const a = rec.action ?? {}
  const p = rec.product
  const [qty, setQty] = useState(String(a.qty ?? ''))
  const [price, setPrice] = useState(a.priceHalalas != null ? (a.priceHalalas / 100).toFixed(2) : '')
  const [discount, setDiscount] = useState(String(a.discountPct ?? ''))
  const [touched, setTouched] = useState(false)

  const values = {
    ...(b.fields.includes('qty') ? { qty: toInt(qty) } : {}),
    ...(b.fields.includes('price') ? { priceHalalas: toHalalas(price) } : {}),
    ...(b.fields.includes('discount') ? { discountPct: toInt(discount) } : {}),
  }
  const err = validateEdit(rec, values)
  // Nothing differs from the card → the server would answer invalidBody; keep Save off until a value changes.
  const unchanged = !err && editFieldsError(rec, values) === 'invalidBody'
  const ok = !err && !unchanged
  const v = ok ? applyEdit(rec, values) : null
  const show = touched || (qty !== String(a.qty ?? '') || discount !== String(a.discountPct ?? ''))
  const money = f.money
  const qtyErr = show && (err === 'qtyInvalid' ? t('edit.errorQty') : err === 'qtyAboveMax' ? t(rec.type === 'write-off' ? 'edit.errorQtyMaxWriteOff' : 'edit.errorQtyMax', { max: f.num(b.qty?.max, 0) }) : null)
  const priceErr = show && (err === 'priceInvalid' ? t('edit.errorPrice') : err === 'priceBelowFloor' ? t('edit.errorPriceFloor', { floor: money(b.price?.min) }) : err === 'priceAboveCeiling' ? t('edit.errorPriceCeiling', { ceiling: money(b.price?.max) }) : null)
  const discErr = show && err === 'discountInvalid' ? t('edit.errorDiscount', { min: f.pct(b.discount.min), max: f.pct(b.discount.max) }) : null

  const summary = (() => {
    if (!v) return null
    switch (rec.type) {
      case 'list':
        return [
          { label: t('edit.expectedProfit'), value: f.whole(v.profitHalalas, { sign: 'always' }), tint: v.profitHalalas < 0 ? 'loss' : 'profit' },
          { label: t('edit.leftInStock'), value: f.qty(v.leftInStock, p) },
        ]
      case 'reorder':
        return [{ label: t('edit.expectedCost'), value: f.whole(v.costHalalas) }]
      case 'sell-first':
        return [{ label: t('edit.expectedProfit'), value: f.whole(v.profitHalalas, { sign: 'always' }), tint: v.profitHalalas < 0 ? 'loss' : 'profit' }]
      case 'drop-price':
        return [
          { label: t('edit.newPrice'), value: money(v.priceHalalas) },
          { label: t('metric.ifSold'), value: f.whole(v.profitHalalas, { sign: 'always' }), tint: v.profitHalalas < 0 ? 'loss' : 'profit' },
          { label: t('metric.ifNotSold'), value: f.whole(-v.lossIfUnsoldHalalas), tint: 'loss' },
        ]
      case 'write-off':
        return [
          { label: t('edit.unitCost'), value: money(rec.inputs?.batchCostHalalas) },
          { label: t('edit.lossAtCost'), value: f.whole(v.profitHalalas), tint: 'loss' },
        ]
      default:
        return null
    }
  })()

  const submit = (e) => {
    e.preventDefault()
    setTouched(true)
    if (ok) onSubmit(values)
  }
  const id = (k) => `edit-${rec.id}-${k}`
  const qtyHelp = rec.type === 'list'
    ? t('edit.quantityHelp', { suggested: f.num(b.qty.suggested, 0), max: f.num(b.qty.max, 0) })
    : rec.type === 'write-off'
      ? t('edit.quantityHelpWriteOff', { branch: f.branchName(rec.branch) })
      : t('edit.quantityHelpReorder', { suggested: f.num(b.qty?.suggested, 0) })
  const priceHelp = rec.type === 'sell-first'
    ? t('edit.priceHelpCost', { floor: f.money(b.price?.min, { currency: false }) })
    : b.price?.max != null
      ? t('edit.priceHelp', { floor: f.money(b.price?.min, { currency: false }), ceiling: f.money(b.price.max, { currency: false }) })
      : t('edit.priceHelpNoCeiling', { floor: f.money(b.price?.min, { currency: false }) })

  return (
    <form onSubmit={submit} noValidate className="contents">
      <DialogBody>
        {b.fields.includes('qty') && (
          <Field data-invalid={!!qtyErr || undefined}>
            <FieldLabel htmlFor={id('qty')}>{t('edit.quantity')}<span aria-hidden="true" className="text-destructive">*</span></FieldLabel>
            <Input id={id('qty')} inputMode="numeric" autoComplete="off" required value={qty} onChange={(e) => setQty(e.target.value)} aria-invalid={!!qtyErr || undefined} aria-describedby={id('qty-d')} className="tabular-nums" />
            {qtyErr ? <FieldError id={id('qty-d')}>{qtyErr}</FieldError> : <FieldDescription id={id('qty-d')}>{qtyHelp}</FieldDescription>}
          </Field>
        )}
        {b.fields.includes('price') && (
          <Field data-invalid={!!priceErr || undefined}>
            <FieldLabel htmlFor={id('price')}>{f.unitKey(p) === 'box' ? t('edit.price') : t('edit.priceUnit')}<span aria-hidden="true" className="text-destructive">*</span></FieldLabel>
            <CurrencyInput id={id('price')} required value={price} onChange={(e) => setPrice(e.target.value)} aria-invalid={!!priceErr || undefined} aria-describedby={id('price-d')} />
            {priceErr ? <FieldError id={id('price-d')}>{priceErr}</FieldError> : <FieldDescription id={id('price-d')}>{priceHelp}</FieldDescription>}
          </Field>
        )}
        {b.fields.includes('discount') && (
          <Field data-invalid={!!discErr || undefined}>
            <FieldLabel htmlFor={id('disc')}>{t('edit.discount')}<span aria-hidden="true" className="text-destructive">*</span></FieldLabel>
            <Input id={id('disc')} inputMode="numeric" autoComplete="off" required value={discount} onChange={(e) => setDiscount(e.target.value)} aria-invalid={!!discErr || undefined} aria-describedby={id('disc-d')} className="tabular-nums" />
            {discErr ? <FieldError id={id('disc-d')}>{discErr}</FieldError> : <FieldDescription id={id('disc-d')}>{t('edit.discountHelp', { min: f.pct(b.discount.min), max: f.pct(b.discount.max), price: money(rec.inputs?.batchPriceHalalas) })}</FieldDescription>}
          </Field>
        )}
        {summary && <SummaryBox lines={summary} tone={rec.type === 'write-off' ? 'destructive' : 'muted'} />}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>{t('edit.cancel')}</Button>
        <Button type="submit" variant={rec.type === 'write-off' ? 'destructive' : 'default'} loading={busy} disabled={unchanged}>{t(COPY[rec.type]?.submit ?? 'edit.submit')}</Button>
      </DialogFooter>
    </form>
  )
}

export function EditDialog({ rec, open, onOpenChange, f, onSubmit, busy }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={f.t('math.close')}>
        {rec && (
          <>
            <DialogHeader>
              <DialogTitle>{f.t('edit.title')}</DialogTitle>
              <DialogDescription>{f.t(COPY[rec.type]?.desc ?? 'edit.description')}</DialogDescription>
            </DialogHeader>
            <EditForm key={rec.id} rec={rec} f={f} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} busy={busy} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
