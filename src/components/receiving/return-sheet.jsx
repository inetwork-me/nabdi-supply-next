'use client'

// Return sheet (Figma 76:4235 / 768 76:6671; map §5.8–5.9). Side sheet End 400 from 768 up, Bottom Sheet below.
// Send → POST /api/actions/receiving/return (RET + returnOutLocked: the batch leaves stock) → toast → Returns tab.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { linesTotal, vat, withVat, formatPercent, VAT_RATE } from '@/lib/money'
import { RETURN_REASONS, COMPENSATIONS } from '@/lib/domain/receiving'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { compensationKey, reasonKey, useErrorText, useReceivingFormat } from './use-receiving'

export function ReturnSheet({ open, onOpenChange, form, initialGrn, initialBatch }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {open && <ReturnForm form={form} initialGrn={initialGrn} initialBatch={initialBatch} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const lineKey = (l) => `${l.productId}|${l.batchId}`

function ReturnForm({ form, initialGrn, initialBatch, onDone }) {
  const t = useTranslations('receiving')
  const f = useReceivingFormat()
  const errText = useErrorText()
  const router = useRouter()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const firstReceipt = form.receipts.find((r) => r.id === initialGrn) ?? null
  const firstLine = firstReceipt ? (firstReceipt.lines.find((l) => l.batchId === initialBatch && l.max > 0) ?? firstReceipt.lines.find((l) => l.max > 0) ?? null) : null
  const [grn, setGrn] = React.useState(firstReceipt?.id ?? '')
  const [key, setKey] = React.useState(firstLine ? lineKey(firstLine) : '')
  const [qty, setQty] = React.useState(firstLine ? '1' : '')
  const [reason, setReason] = React.useState('damaged')
  const [comp, setComp] = React.useState('credit')
  const [details, setDetails] = React.useState('')
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)

  const receipt = form.receipts.find((r) => r.id === grn)
  const line = receipt?.lines.find((l) => lineKey(l) === key)
  const q = Number.parseInt(qty, 10) || 0
  const net = line ? linesTotal([{ qty: q, unit: line.priceHalalas }]) : 0

  const pickReceipt = (id) => {
    setGrn(id)
    const r = form.receipts.find((x) => x.id === id)
    const l = r?.lines.find((x) => x.max > 0)
    setKey(l ? lineKey(l) : '')
    setQty(l ? '1' : '')
    setErrors({})
  }

  const submit = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!receipt) errs.grn = t('errors.receiptNotFound')
    else if (!line) errs.line = t('returnSheet.nothingToReturn_proposed')
    else if (q < 1) errs.qty = errText('qtyInvalid')
    else if (q > line.max) errs.qty = t('errors.returnQtyTooHigh')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    try {
      const res = await postAction('/api/actions/receiving/return', {
        grnId: grn, productId: line.productId, batchId: line.batchId, qty: q, reasonKey: reason, compensation: comp, details,
      })
      notify.success(t('toast.returnSent_proposed', { id: res.returnId }), {
        action: { label: t('actions.open'), onClick: () => router.push(`/receiving/returns?ret=${encodeURIComponent(res.returnId)}`) },
      })
      onDone()
      router.push('/receiving/returns')
      router.refresh()
    } catch (err) {
      const msg = errText(err.code)
      if (err.code === 'qtyInvalid' || err.code === 'qtyTooHigh' || err.code === 'returnQtyTooHigh') setErrors({ qty: msg })
      else notify.error(msg)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col md:gap-0">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('returnSheet.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('returnSheet.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field data-invalid={!!errors.grn || undefined}>
          <FieldLabel required htmlFor="ret-grn">{t('returnSheet.receipt')}</FieldLabel>
          <ResponsiveSelect
            id="ret-grn" data-tour="rcv-return-receipt" size={size} value={grn || undefined} onValueChange={pickReceipt} title={t('returnSheet.receipt')} placeholder={t('returnSheet.pickReceipt')}
            invalid={!!errors.grn}
            options={form.receipts.map((r) => ({ value: r.id, label: t('returnSheet.receiptOption', { grn: r.id, provider: f.pick(r.providerName) }) }))}
          />
          <FieldError>{errors.grn}</FieldError>
        </Field>
        <Field data-invalid={!!errors.line || undefined}>
          <FieldLabel required htmlFor="ret-line">{t('returnSheet.productBatch')}</FieldLabel>
          <ResponsiveSelect
            id="ret-line" data-tour="rcv-return-line" size={size} value={key || undefined} disabled={!receipt}
            onValueChange={(v) => {
              setKey(v)
              setQty('1')
              setErrors({})
            }}
            title={t('returnSheet.productBatch')} placeholder={t('returnSheet.pickLine')} invalid={!!errors.line}
            options={(receipt?.lines ?? []).map((l) => ({ value: lineKey(l), label: t('returnSheet.productBatchOption', { product: f.short(l.product?.name), batch: l.batchId }), disabled: l.max <= 0 }))}
          />
          <FieldError>{errors.line}</FieldError>
        </Field>
        <div className="grid grid-cols-2 items-start gap-3">
          <Field data-invalid={!!errors.qty || undefined}>
            <FieldLabel required htmlFor="ret-qty">{t('returnSheet.quantity')}</FieldLabel>
            <Input
              id="ret-qty" data-tour="rcv-return-qty" size={size} inputMode="numeric" autoComplete="off" value={qty} disabled={!line}
              aria-invalid={!!errors.qty || undefined} aria-describedby="ret-qty-d"
              onChange={(e) => {
                setQty(e.target.value.replace(/[^\d]/g, ''))
                setErrors({})
              }}
              className="tabular-nums"
            />
          </Field>
          <Field>
            <FieldLabel required htmlFor="ret-reason">{t('returnSheet.reason')}</FieldLabel>
            <ResponsiveSelect
              id="ret-reason" data-tour="rcv-return-reason" size={size} value={reason} onValueChange={setReason} title={t('returnSheet.reason')}
              options={RETURN_REASONS.map((r) => ({ value: r, label: t(reasonKey(r)) }))}
            />
          </Field>
          {errors.qty ? (
            <FieldError id="ret-qty-d" className="col-span-2">{errors.qty}</FieldError>
          ) : (
            line && (
              <FieldDescription id="ret-qty-d" className="col-span-2">
                {t('returnSheet.quantityHelp', { qty: f.n(line.qtyReceived), unit: f.unit(line.product?.unit, line.qtyReceived) })}
              </FieldDescription>
            )
          )}
        </div>
        <Field>
          <FieldLabel required htmlFor="ret-comp">{t('returnSheet.compensation')}</FieldLabel>
          <ResponsiveSelect
            id="ret-comp" data-tour="rcv-return-compensation" size={size} value={comp} onValueChange={setComp} title={t('returnSheet.compensation')}
            options={COMPENSATIONS.map((c) => ({ value: c, label: t(compensationKey(c)) }))}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="ret-details">{t('returnSheet.details')}</FieldLabel>
          <Textarea id="ret-details" size={size} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} className="min-h-0" rows={1} />
        </Field>
        <SummaryBox
          lines={[
            { key: 'n', label: t('returnSheet.valueBeforeVat'), value: f.money2(net) },
            { key: 'v', label: t('returnSheet.vat', { pct: formatPercent(VAT_RATE * 100, { decimals: 0, locale: 'en' }) }), value: f.money2(vat(net)) },
          ]}
        >
          <div className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{t('returnSheet.total')}</dt>
            <dd className="type-title tabular-nums text-foreground">
              <bdi>{f.money2(withVat(net))}</bdi>
            </dd>
          </div>
        </SummaryBox>
        <Alert variant="info">
          <AlertTitle>{t('returnSheet.nextTitle')}</AlertTitle>
          <AlertDescription>{t('returnSheet.nextBody')}</AlertDescription>
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="rcv-return-send">
          {t('actions.sendReturn')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
