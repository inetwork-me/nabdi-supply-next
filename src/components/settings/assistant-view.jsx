'use client'

// Assistant thresholds (map §2.5, Figma 147:5663 · 768 147:6380 · EN 151:13463): formula Info alert, «المخزون» and
// «الانتهاء والأسعار» cards (three number fields with a unit, three per row ≥1024), «الموافقات» card (auto-approve
// amount + two switches), Actions. Save → POST settings/thresholds → Saved toast 148:4831 (decision 68: next run).
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { sar } from '@/lib/money'
import { formatNumber } from '@/lib/format'
import { FormActions, SettingsCard, SettingsField, UnitInput } from './parts'
import { SettingsFrame } from './settings-frame'
import { useErrorText, useSettingsAction, useSettingsFormat, useToast } from './use-settings'

const CARDS = [
  {
    key: 'stock',
    fields: [
      { key: 'targetCoverDays', label: 'targetCover', unit: 'days' },
      { key: 'leadTimeDays', label: 'leadTime', unit: 'days' },
      { key: 'safetyStockDays', label: 'safetyStock', unit: 'days' },
    ],
  },
  {
    key: 'expiry',
    fields: [
      { key: 'nearExpiryWindowDays', label: 'window', unit: 'days' },
      { key: 'minMarginPct', label: 'minMargin', unit: 'pct' },
      { key: 'maxNearExpiryDiscountPct', label: 'maxDiscount', unit: 'pct' },
    ],
  },
]
const NUMBER_FIELDS = CARDS.flatMap((c) => c.fields.map((x) => x.key))

const riyalsText = (h) => (h == null ? '' : formatNumber(Math.round(h / 100)))

function draftOf(th) {
  const d = {}
  for (const k of NUMBER_FIELDS) d[k] = th[k] == null ? '' : String(th[k])
  d.autoApprove = riyalsText(th.autoApprovePoUnderHalalas)
  d.drafts = th.assistantDraftsListings !== false
  const a = th.nearExpiryAlerts
  d.alerts = typeof a === 'boolean' ? a : !!(a && (a.inApp || a.email || a.whatsapp))
  return d
}

export function AssistantView({ data }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const errorText = useErrorText()
  const initial = React.useMemo(() => draftOf(data.thresholds), [data.thresholds])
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
  const edit = (k) => (v) => {
    setDraft((d) => ({ ...d, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const body = {}
    for (const k of NUMBER_FIELDS) body[k] = draft[k] === '' ? null : Number(draft[k])
    const riyals = draft.autoApprove.replace(/,/g, '').trim()
    body.autoApprovePoUnderHalalas = riyals === '' || Number.isNaN(Number(riyals)) ? null : sar(riyals)
    body.assistantDraftsListings = draft.drafts
    body.nearExpiryAlerts = draft.alerts
    setPending(true)
    await run('thresholds', body, {
      onOk: () => {
        setErrors({})
        toast(t('toast.savedTitle'), t('toast.savedBody.assistant'))
      },
      onError: (err) => {
        const field = err.data?.field === 'autoApprovePoUnderHalalas' ? 'autoApprove' : err.data?.field
        if (field) setErrors({ [field]: errorText(err.code) })
        return false
      },
    })
    setPending(false)
  }

  const unitOf = (unit, value) => (unit === 'pct' ? '%' : t('assistant.days', { count: Number(value) || 0 }))

  return (
    <SettingsFrame section="assistant">
      <Alert variant="info" icon="info-circle">
        <AlertTitle>{t('assistant.formulaTitle')}</AlertTitle>
        <AlertDescription>{t('assistant.formulaBody')}</AlertDescription>
      </Alert>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 lg:gap-6">
        {CARDS.map((card) => (
          <SettingsCard key={card.key} title={t(`assistant.${card.key}.title`)}>
            <div className="grid gap-4 lg:grid-cols-3" data-tour={card.key === 'stock' ? 'set-th-stock' : 'set-th-expiry'}>
              {card.fields.map((fl) => (
                <SettingsField key={fl.key} id={`th-${fl.key}`} label={t(`assistant.${card.key}.${fl.label}`)} description={t(`assistant.${card.key}.${fl.label}Hint`)} error={errors[fl.key]}>
                  <UnitInput id={`th-${fl.key}`} value={draft[fl.key]} onChange={edit(fl.key)} unit={unitOf(fl.unit, draft[fl.key])} invalid={!!errors[fl.key]} />
                </SettingsField>
              ))}
            </div>
          </SettingsCard>
        ))}
        <SettingsCard title={t('assistant.approvals.title')}>
          <SettingsField id="th-auto" label={t('assistant.approvals.autoApprove')} description={t('assistant.approvals.autoApproveHint')} error={errors.autoApprove}>
            <CurrencyInput
              id="th-auto" data-tour="set-auto-approve" placeholder="0" value={draft.autoApprove} aria-invalid={!!errors.autoApprove || undefined}
              onChange={(e) => edit('autoApprove')(e.target.value.replace(/[^\d.,]/g, ''))}
            />
          </SettingsField>
          <div className="flex flex-col gap-5" data-tour="set-th-switches">
            <ChoiceRow control="switch" label={t('assistant.approvals.draftListings')} description={t('assistant.approvals.draftListingsHint')} checked={draft.drafts} onCheckedChange={(v) => edit('drafts')(v === true)} />
            <ChoiceRow control="switch" label={t('assistant.approvals.expiryAlerts')} description={t('assistant.approvals.expiryAlertsHint')} checked={draft.alerts} onCheckedChange={(v) => edit('alerts')(v === true)} />
          </div>
        </SettingsCard>
        <FormActions pending={pending} onCancel={() => { setDraft(initial); setErrors({}) }} />
      </form>
    </SettingsFrame>
  )
}
