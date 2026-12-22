'use client'

// Record payment dialog (sales, money in; Figma from detail 119:3357 · from the list 119:3630 · 768 120:9560 /
// 120:9755; map §2.7). Dialog 512 (Drawer below 768). From the page header there is no invoice yet, so an invoice
// Select (not drawn, DS gap §2.D-1) sits above the summary: default = the oldest overdue, else the nearest due.
// Record → POST invoices/record-payment → Recorded toast (§2.8).
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { SummaryBox } from '@/components/supply/summary-box'
import { ltr } from '@/lib/domain/ids'
import { amountError, amountText, defaultRecordInvoice, parseAmount, recordDateError, riyadhDay } from '@/lib/domain/invoices-view'
import { useErrorText, useInvActions, useInvFormat } from './use-invoices'

const METHODS = ['bank-transfer', 'mada', 'cash']

/** options: open sales invoices [{ id, partyName, balance, issuedAt, dueAt }]. invoiceId: fixed invoice (Select hidden). */
export function RecordDialog({ options, invoiceId = null, today, open, onOpenChange }) {
  const ready = open && options.length > 0
  return (
    <ResponsiveDialog kind="dialog" open={ready} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {ready && <RecordForm options={options} fixedId={invoiceId} today={today} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function RecordForm({ options, fixedId, today, onDone }) {
  const f = useInvFormat()
  const { t } = f
  const { record } = useInvActions()
  const errorText = useErrorText()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const fixed = fixedId && options.some((o) => o.id === fixedId) ? fixedId : null
  const [invoiceId, setInvoiceId] = React.useState(fixed ?? defaultRecordInvoice(options, today))
  const inv = options.find((o) => o.id === invoiceId) ?? options[0]
  const [amount, setAmount] = React.useState(amountText(inv.balance))
  const [method, setMethod] = React.useState('bank-transfer')
  const [date, setDate] = React.useState(today)
  const [ref, setRef] = React.useState('')
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const issued = riyadhDay(inv.issuedAt)

  const pickInvoice = (id) => {
    const next = options.find((o) => o.id === id)
    setInvoiceId(id)
    if (next) {
      setAmount(amountText(next.balance))
      if (date < riyadhDay(next.issuedAt)) setDate(today)
    }
    setErrors({})
  }
  const edit = (setter, key) => (v) => {
    setter(v)
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e) => {
    e?.preventDefault()
    const halalas = parseAmount(amount)
    const errs = {}
    const a = amount.trim() ? amountError(halalas, inv.balance) : 'amountRequired'
    if (a) errs.amount = errorText(a)
    const d = recordDateError(date, { today, issuedAt: inv.issuedAt })
    if (d) errs.date = errorText(d)
    if (!METHODS.includes(method)) errs.method = errorText('methodInvalid')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const res = await record({ invoiceId: inv.id, party: f.pick(inv.partyName), amountHalalas: halalas, date, method, ref: ref.trim() || null })
    setPending(false)
    if (res) onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('record.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('record.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        {!fixed && (
          <Field>
            <FieldLabel required htmlFor="rec-invoice">{t('record.invoice_proposed')}</FieldLabel>
            <ResponsiveSelect
              id="rec-invoice" data-tour="inv-record-invoice" size={size} title={t('record.invoice_proposed')} value={invoiceId} onValueChange={pickInvoice}
              options={options.map((o) => ({ value: o.id, label: `${ltr(o.id)} · ${f.pick(o.partyName)} · ${f.money(o.balance)}` }))}
            />
          </Field>
        )}
        <SummaryBox
          lines={[
            { key: 'i', label: t('record.summaryInvoice'), value: <span dir="ltr">{inv.id}</span> },
            { key: 'b', label: t('record.summaryBuyer'), value: f.pick(inv.partyName) },
            { key: 'r', label: t('record.summaryBalance'), value: f.money(inv.balance) },
          ]}
        />
        <Field data-invalid={!!errors.amount || undefined}>
          <FieldLabel required htmlFor="rec-amount">{t('record.amount')}</FieldLabel>
          <CurrencyInput
            id="rec-amount" data-tour="inv-record-amount" size={size} value={amount} aria-invalid={!!errors.amount || undefined}
            onChange={(e) => edit(setAmount, 'amount')(e.target.value.replace(/[^\d.,]/g, '').slice(0, 14))}
          />
          <FieldError>{errors.amount}</FieldError>
        </Field>
        <div className="grid grid-cols-2 items-start gap-4 max-md:grid-cols-1">
          <Field data-invalid={!!errors.method || undefined}>
            <FieldLabel required htmlFor="rec-method">{t('record.method')}</FieldLabel>
            <ResponsiveSelect
              id="rec-method" data-tour="inv-record-method" size={size} title={t('record.method')} value={method} onValueChange={edit(setMethod, 'method')} invalid={!!errors.method}
              options={METHODS.map((m) => ({ value: m, label: f.method(m) }))}
            />
            <FieldError>{errors.method}</FieldError>
          </Field>
          <Field data-invalid={!!errors.date || undefined}>
            <FieldLabel required htmlFor="rec-date">{t('record.date')}</FieldLabel>
            <DateField id="rec-date" data-tour="inv-record-date" size={size} value={date} onChange={edit(setDate, 'date')} today={today} minDate={issued} maxDate={today} invalid={!!errors.date} />
            <FieldError>{errors.date}</FieldError>
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="rec-ref">{t('record.ref')}</FieldLabel>
          <Input id="rec-ref" size={size} dir="ltr" autoComplete="off" value={ref} maxLength={40} onChange={(e) => setRef(e.target.value)} className="text-start" />
          <FieldDescription>{t(method === 'mada' ? 'record.refHintMada_proposed' : 'record.refHint')}</FieldDescription>
        </Field>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="inv-record-submit">
          {t('record.submit')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
