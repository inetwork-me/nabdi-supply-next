'use client'

// Payment & VAT (map §2.4, Figma 147:4397 · 768 147:5100 · EN 151:11895): VAT card (VAT number + read-only rate, two
// switches), payment methods card (three switches, at least one on), collection account card (IBAN, holder, read-only
// prefix + next number). Save → POST settings/payment → Saved toast.
import * as React from 'react'
import { Input } from '@/components/ui/input'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { FieldError } from '@/components/ui/field'
import { FormActions, LtrInput, ReadOnlyInput, SettingsCard, SettingsField } from './parts'
import { SettingsFrame } from './settings-frame'
import { useErrorText, useSettingsAction, useSettingsFormat, useToast } from './use-settings'

const FIELD_OF = { vatNoInvalid: 'vatNo', noPaymentMethod: 'methods', ibanInvalid: 'iban', holderInvalid: 'holder' }

function draftOf(org, pick) {
  const pm = org.paymentMethods
  return {
    vatNo: org.vatNo, pricesIncludeVat: !!pm.pricesIncludeVat, eInvoiceQr: pm.eInvoiceQr !== false,
    bankTransfer: pm.bankTransfer !== false, card: pm.card !== false, terms: pm.terms !== false,
    iban: org.bank.iban ?? '', holder: pick(org.bank.holder) ?? '',
  }
}

export function PaymentView({ data }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const errorText = useErrorText()
  const org = data.org
  const initial = React.useMemo(() => draftOf(org, f.pick), [org, f.pick])
  const [draft, setDraft] = React.useState(initial)
  // reset the draft only when the stored values change (a failed save refreshes with the same data: keep the typing)
  const stored = JSON.stringify(initial)
  const [seen, setSeen] = React.useState(stored)
  if (seen !== stored) {
    setSeen(stored)
    setDraft(initial)
  }
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const edit = (k, errKey = k) => (v) => {
    setDraft((d) => ({ ...d, [k]: v }))
    if (errors[errKey]) setErrors((e) => ({ ...e, [errKey]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setPending(true)
    await run(
      'payment',
      {
        locale: f.locale, vatNo: draft.vatNo.trim(), pricesIncludeVat: draft.pricesIncludeVat, eInvoiceQr: draft.eInvoiceQr,
        methods: { bankTransfer: draft.bankTransfer, card: draft.card, terms: draft.terms }, bank: { iban: draft.iban, holder: draft.holder },
      },
      {
        onOk: () => {
          setErrors({})
          toast(t('toast.savedTitle'), t('toast.savedBody.payment_proposed'))
        },
        onError: (err) => {
          const field = FIELD_OF[err.code]
          if (field) setErrors({ [field]: errorText(err.code) })
          return false
        },
      },
    )
    setPending(false)
  }

  const rate = f.pct(org.vatRatePct)
  const pm = org.paymentMethods
  return (
    <SettingsFrame section="payment">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 lg:gap-6">
        <SettingsCard title={t('payment.vat.title')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <SettingsField id="pay-vat" label={t('payment.vat.vatNo')} required error={errors.vatNo}>
              <LtrInput id="pay-vat" data-tour="set-pay-vat" inputMode="numeric" value={draft.vatNo} maxLength={15} aria-invalid={!!errors.vatNo || undefined} onChange={(e) => edit('vatNo')(e.target.value.replace(/\D/g, ''))} />
            </SettingsField>
            <SettingsField id="pay-rate" label={t('payment.vat.vatRate')} required description={t('payment.vat.vatRateFixed_proposed')}>
              <ReadOnlyInput id="pay-rate" value={rate} />
            </SettingsField>
          </div>
          <div className="flex flex-col gap-5" data-tour="set-pay-vat-switches">
            <ChoiceRow control="switch" label={t('payment.vat.pricesIncludeVat')} description={t('payment.vat.pricesIncludeVatHint', { rate })} checked={draft.pricesIncludeVat} onCheckedChange={(v) => edit('pricesIncludeVat')(v === true)} />
            <ChoiceRow control="switch" label={t('payment.vat.eInvoiceQr')} description={t('payment.vat.eInvoiceQrHint')} checked={draft.eInvoiceQr} onCheckedChange={(v) => edit('eInvoiceQr')(v === true)} />
          </div>
        </SettingsCard>
        <SettingsCard title={t('payment.methods.title')}>
          <div className="flex flex-col gap-5" role="group" aria-label={t('payment.methods.title')} data-tour="set-pay-methods">
            <ChoiceRow control="switch" label={t('payment.methods.bankTransfer')} description={t('payment.methods.bankTransferHint')} checked={draft.bankTransfer} onCheckedChange={(v) => edit('bankTransfer', 'methods')(v === true)} />
            <ChoiceRow control="switch" label={t('payment.methods.card')} description={t('payment.methods.cardHint')} checked={draft.card} onCheckedChange={(v) => edit('card', 'methods')(v === true)} />
            <ChoiceRow
              control="switch" label={t('payment.methods.terms', { days: pm.termsDays ?? 30 })}
              description={t('payment.methods.termsHint', { amount: f.money(pm.termsLimitHalalas ?? 0) })}
              checked={draft.terms} onCheckedChange={(v) => edit('terms', 'methods')(v === true)}
            />
            {errors.methods && <FieldError>{errors.methods}</FieldError>}
          </div>
        </SettingsCard>
        <SettingsCard title={t('payment.account.title')}>
          <div className="grid gap-4 lg:grid-cols-2">
            <SettingsField id="pay-iban" label={t('payment.account.iban')} required error={errors.iban}>
              <LtrInput id="pay-iban" data-tour="set-pay-iban" value={draft.iban} maxLength={29} autoCapitalize="characters" aria-invalid={!!errors.iban || undefined} onChange={(e) => edit('iban')(e.target.value.toUpperCase())} />
            </SettingsField>
            <SettingsField id="pay-holder" label={t('payment.account.holder')} required error={errors.holder}>
              <Input id="pay-holder" value={draft.holder} maxLength={80} aria-invalid={!!errors.holder || undefined} onChange={(e) => edit('holder')(e.target.value)} />
            </SettingsField>
            <SettingsField id="pay-prefix" label={t('payment.account.invoicePrefix')}>
              <ReadOnlyInput id="pay-prefix" data-tour="set-pay-prefix" ltr value={org.invoicePrefix} />
            </SettingsField>
            <SettingsField id="pay-next" label={t('payment.account.nextInvoiceNo')} description={t('payment.account.autoNumberHint_proposed')}>
              <ReadOnlyInput id="pay-next" data-tour="set-pay-next" ltr value={org.nextInvoiceNo} />
            </SettingsField>
          </div>
        </SettingsCard>
        <FormActions pending={pending} onCancel={() => { setDraft(initial); setErrors({}) }} />
      </form>
    </SettingsFrame>
  )
}
