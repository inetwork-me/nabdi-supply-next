'use client'

// Write-off dialog (Figma 40:4389 / dialog 40:4612; map §3.7). Dialog 512 from 768 up, Bottom Sheet below.
// Record → POST /api/actions/stock/write-off (shared writeOffBatch: batch qty/status + WO stockDoc + movement) → toast → refresh.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { WRITE_OFF_REASONS } from '@/lib/domain/stock-views'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { useStockFormat } from './use-stock'

export function WriteOffDialog({ open, onOpenChange, form, batchId }) {
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <WriteOffForm form={form} initialBatchId={batchId} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function WriteOffForm({ form, initialBatchId, onDone }) {
  const t = useTranslations('stock.writeOff')
  const tc = useTranslations('common')
  const f = useStockFormat(form.branches)
  const router = useRouter()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const first = form.writeOff.find((b) => b.id === initialBatchId) ?? form.writeOff[0]
  const [batchId, setBatchId] = React.useState(first?.id ?? '')
  const batch = form.writeOff.find((b) => b.id === batchId)
  const [qty, setQty] = React.useState(first ? String(first.max) : '')
  const [reason, setReason] = React.useState(first && !first.expired ? 'damaged' : 'expired')
  const [error, setError] = React.useState(null)
  const [pending, setPending] = React.useState(false)

  const pickBatch = (id) => {
    const b = form.writeOff.find((x) => x.id === id)
    setBatchId(id)
    setQty(b ? String(b.max) : '')
    setReason(b && !b.expired ? 'damaged' : 'expired')
    setError(null)
  }
  const q = Number.parseInt(qty, 10) || 0
  const unitName = batch ? f.unit(batch.unit, 1) : ''

  const submit = async (e) => {
    e?.preventDefault()
    if (!batch) return
    setPending(true)
    try {
      await postAction('/api/actions/stock/write-off', { batchId, qty: q, reason })
      notify.success(t('toast', { qty: f.n(q), unit: f.unit(batch.unit, q), batch: batchId }))
      onDone()
      router.refresh()
    } catch (err) {
      const msg = tc.has(`errors.${err.code}`) ? tc(`errors.${err.code}`) : tc('errors.server')
      if (err.code === 'qtyInvalid' || err.code === 'qtyTooHigh') setError(msg)
      else notify.error(msg)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-5">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field>
          <FieldLabel required htmlFor="wo-batch">{t('batch')}</FieldLabel>
          <ResponsiveSelect
            id="wo-batch" data-tour="stock-writeoff-batch" size={size} value={batchId || undefined} onValueChange={pickBatch} title={t('batch')}
            options={form.writeOff.map((b) => ({ value: b.id, label: t('batchOption', { product: f.pick(b.productName), batch: b.id }) }))}
          />
        </Field>
        <Field data-invalid={!!error || undefined}>
          <FieldLabel required htmlFor="wo-qty">{t('quantity')}</FieldLabel>
          <Input
            id="wo-qty" data-tour="stock-writeoff-qty" size={size} inputMode="numeric" autoComplete="off" value={qty} aria-invalid={!!error || undefined} aria-describedby="wo-qty-d"
            onChange={(e) => {
              setQty(e.target.value.replace(/[^\d]/g, ''))
              setError(null)
            }}
            className="tabular-nums"
          />
          {error ? (
            <FieldError id="wo-qty-d">{error}</FieldError>
          ) : (
            batch && (
              <FieldDescription id="wo-qty-d">
                {batch.listed > 0
                  ? t('quantityHelpListed', { listed: f.n(batch.listed), unit: f.unit(batch.unit, batch.listed), branch: f.branch(batch.branchId) })
                  : t('quantityHelp', { branch: f.branch(batch.branchId) })}
              </FieldDescription>
            )
          )}
        </Field>
        <Field>
          <FieldLabel required htmlFor="wo-reason">{t('reason')}</FieldLabel>
          <ResponsiveSelect
            id="wo-reason" data-tour="stock-writeoff-reason" size={size} value={reason} onValueChange={setReason} title={t('reason')}
            options={WRITE_OFF_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))}
          />
        </Field>
        {batch && (
          <SummaryBox
            tone="destructive"
            lines={[
              { key: 'c', label: t('unitCost', { unit: unitName }), value: f.money2(batch.costHalalas) },
              { key: 'l', label: t('lossAtCost'), value: f.money(-q * batch.costHalalas), tint: 'loss' },
            ]}
          />
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type="submit" variant="destructive" loading={pending} disabled={pending || !batch} data-tour="stock-writeoff-confirm">
          {t('confirm')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
