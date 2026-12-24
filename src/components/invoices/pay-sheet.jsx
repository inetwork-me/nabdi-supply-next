'use client'

// Pay sheet (purchase, money out; Figma AR 119:4019 · 768 120:9697 · EN 123:21886; map §2.9). Sheet 400.
// Method Radio Cards (bank transfer → pending «قيد التحويل» until the provider confirms; mada settles at once),
// From account (hidden for mada), Amount → Date (only today, lead decision), info alert. Pay → Paid toast (§2.10).
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { DateField } from '@/components/nabdi/date-field'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { SummaryBox } from '@/components/supply/summary-box'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { amountError, amountText, parseAmount } from '@/lib/domain/invoices-view'
import { useErrorText, useInvActions, useInvFormat } from './use-invoices'

/** form: server `pay` data (null when not a purchase invoice). Opens only while something is left to pay. */
export function PaySheet({ form, open, onOpenChange }) {
  const ready = open && !!form && form.balance > 0 && !form.pending
  return (
    <ResponsiveDialog kind="sheet" open={ready} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{ready && <PayForm form={form} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function PayForm({ form, onDone }) {
  const f = useInvFormat()
  const { t } = f
  const { pay } = useInvActions()
  const errorText = useErrorText()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const party = f.pick(form.partyName)
  const account = form.payoutLabel ? 'main' : null
  const [method, setMethod] = React.useState('bank-transfer')
  const [amount, setAmount] = React.useState(amountText(form.balance))
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const halalas = parseAmount(amount)

  const submit = async (e) => {
    e?.preventDefault()
    const a = amount.trim() ? amountError(halalas, form.balance) : 'amountRequired'
    if (a) return setErrors({ amount: errorText(a) })
    setPending(true)
    const res = await pay({
      invoiceId: form.id, party, amountHalalas: halalas, method, date: form.today,
      fromAccount: method === 'mada' ? null : f.pick(form.payoutLabel) || null,
    })
    setPending(false)
    if (res) onDone()
  }

  const lines = [
    { key: 'po', label: t('payOut.po'), value: <span dir="ltr">{form.poId}</span> },
    { key: 's', label: t('payOut.beforeVat'), value: f.money(form.subtotal) },
    { key: 'v', label: t('payOut.vat', { rate: formatPercent(form.vatRatePct, { decimals: 0, locale: f.locale }) }), value: f.money(form.vat) },
    { key: 't', label: t('payOut.total'), value: f.money(form.total) },
  ]
  if (form.paid > 0) lines.push({ key: 'b', label: t('payOut.balance_proposed'), value: f.money(form.balance) })

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('payOut.title', { party })}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          {t('payOut.description', { due: f.hijri(form.dueAt), number: ltr(form.number) })}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SummaryBox lines={lines} />
        {!form.received && (
          <Alert variant="warning" icon="danger">
            <AlertDescription>{t('payOut.notReceived_proposed')}</AlertDescription>
          </Alert>
        )}
        <fieldset className="flex flex-col gap-3" data-tour="inv-pay-method">
          <legend className="mb-3 type-label-sm text-foreground">{t('payOut.methodLegend')}</legend>
          <RadioGroup value={method} onValueChange={setMethod} aria-label={t('payOut.methodLegend')}>
            <RadioCard value="bank-transfer" icon="wallet-money" title={t('payOut.bankTransfer')} description={t('payOut.bankTransferHint')} />
            <RadioCard value="mada" data-tour="inv-pay-mada" icon="card" title={t('payOut.mada')} description={t('payOut.madaHint')} />
          </RadioGroup>
        </fieldset>
        {method !== 'mada' && account && (
          <Field>
            <FieldLabel required htmlFor="pay-account">{t('payOut.fromAccount')}</FieldLabel>
            <ResponsiveSelect
              id="pay-account" size={size} title={t('payOut.fromAccount')} value={account} onValueChange={() => {}}
              options={[{ value: 'main', label: f.pick(form.payoutLabel) }]}
            />
          </Field>
        )}
        <div className="grid grid-cols-2 items-start gap-4 max-md:grid-cols-1">
          <Field data-invalid={!!errors.amount || undefined}>
            <FieldLabel required htmlFor="pay-amount">{t('payOut.amount')}</FieldLabel>
            <CurrencyInput
              id="pay-amount" data-tour="inv-pay-amount" size={size} value={amount} aria-invalid={!!errors.amount || undefined}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^\d.,]/g, '').slice(0, 14))
                if (errors.amount) setErrors({})
              }}
            />
            <FieldError>{errors.amount}</FieldError>
          </Field>
          <Field>
            <FieldLabel required htmlFor="pay-date">{t('payOut.date')}</FieldLabel>
            <DateField id="pay-date" size={size} value={form.today} onChange={() => {}} today={form.today} minDate={form.today} maxDate={form.today} />
          </Field>
        </div>
        <Alert variant="info" icon="info-circle">
          <AlertTitle>{t('payOut.infoTitle')}</AlertTitle>
          <AlertDescription>{t('payOut.infoBody')}</AlertDescription>
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="inv-pay-submit">
          {t('payOut.submit', { amount: f.money(halalas ?? 0) })}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
