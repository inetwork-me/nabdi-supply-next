'use client'

// Company (map §2.1, Figma 147:60 · 768 147:1261 · EN 151:6349): «هوية المنشأة» card (identity row + 8 fields, two per row
// ≥1024) + «المستندات» card (two switches) + Actions. Save → POST settings/company → Saved toast. «غيّر الشعار» opens a
// hidden file picker behind the DS Button (DS gap §2.D #2) → POST settings/logo (≤ 1 MB PNG / JPG / SVG).
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { PhoneInput } from '@/components/nabdi/phone-input'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { BUSINESS_TYPES, CITIES, LOGO_MAX_BYTES, mobileForInput } from '@/lib/domain/settings-view'
import { FormActions, LtrInput, SettingsCard, SettingsField } from './parts'
import { SettingsFrame } from './settings-frame'
import { useErrorText, useSettingsAction, useSettingsFormat, useToast } from './use-settings'

const FIELD_OF = {
  nameInvalid: 'name', typeInvalid: 'type', crInvalid: 'cr', vatNoInvalid: 'vatNo', cityInvalid: 'city',
  nationalAddressInvalid: 'nationalAddress', mobileInvalid: 'mobile', emailInvalid: 'purchasingEmail',
}
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml']

function draftOf(org, pick) {
  return {
    name: pick(org.name), type: org.typeKey ?? '', cr: org.cr, vatNo: org.vatNo, city: org.cityKey ?? '',
    nationalAddress: org.nationalAddress, mobile: mobileForInput(org.mobile), purchasingEmail: org.purchasingEmail,
    printLogo: org.documents.printLogo, hijriFirst: org.documents.hijriFirst,
  }
}

export function CompanyView({ data }) {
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
  const [logoPending, setLogoPending] = React.useState(false)
  const fileRef = React.useRef(null)

  const edit = (key) => (v) => {
    setDraft((d) => ({ ...d, [key]: v }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setPending(true)
    await run(
      'company',
      {
        locale: f.locale, name: draft.name, type: draft.type, cr: draft.cr.trim(), vatNo: draft.vatNo.trim(), city: draft.city,
        nationalAddress: draft.nationalAddress.trim(), mobile: draft.mobile, purchasingEmail: draft.purchasingEmail.trim(),
        documents: { printLogo: draft.printLogo, hijriFirst: draft.hijriFirst },
      },
      {
        onOk: () => {
          setErrors({})
          toast(t('toast.savedTitle'), t('toast.savedBody.company_proposed'))
        },
        onError: (err) => {
          const field = FIELD_OF[err.code]
          if (!field) return false
          setErrors({ [field]: errorText(err.code) })
          return false // the toast also tells (map §2.0: field error + notify.error)
        },
      },
    )
    setPending(false)
  }

  const onLogo = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    // the server checks again (400 logoInvalid / 413 logoTooBig)
    if (!LOGO_TYPES.includes(file.type)) return notify.error(errorText('logoInvalid'))
    if (file.size > LOGO_MAX_BYTES) return notify.error(errorText('logoTooBig'))
    const dataUrl = await new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(r.result)
      r.onerror = reject
      r.readAsDataURL(file)
    })
    setLogoPending(true)
    await run('logo', { dataUrl }, { onOk: () => toast(t('toast.logoChangedTitle_proposed'), t('toast.logoChangedBody_proposed')) })
    setLogoPending(false)
  }

  const name = f.pick(org.name)
  const typeOptions = BUSINESS_TYPES.map((k) => ({ value: k, label: t(`company.businessTypes_proposed.${k}`) }))
  const cityOptions = CITIES.map((k) => ({ value: k, label: t(`company.cities_proposed.${k}`) }))

  return (
    <SettingsFrame section="company">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 lg:gap-6">
        <SettingsCard title={t('company.title')} description={t('company.description')}>
          <div className="flex items-center gap-4">
            <Avatar size="xl">
              {org.logo && <AvatarImage src={org.logo} alt={t('company.logoAlt_proposed', { name })} />}
              <AvatarFallback>{f.pick(org.initials)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="type-title text-foreground">{name}</p>
              <p className="type-body-sm text-muted-foreground">
                {t('company.onNabdi', { year: org.onNabdiSince, count: org.branchCount })}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" loading={logoPending} onClick={() => fileRef.current?.click()} aria-describedby="logo-hint" data-tour="set-logo">
              <Icon name="gallery" size={16} />
              {t('actions.changeLogo')}
            </Button>
            <span id="logo-hint" className="sr-only">{t('company.logoHint_proposed')}</span>
            {/* hidden picker behind the DS Button (no DS file picker: map §2.D #2) */}
            <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onLogo} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <SettingsField id="co-name" label={t('company.fields.businessName')} required error={errors.name}>
              <Input id="co-name" data-tour="set-co-name" value={draft.name} maxLength={80} autoComplete="organization" aria-invalid={!!errors.name || undefined} onChange={(e) => edit('name')(e.target.value)} />
            </SettingsField>
            <SettingsField id="co-type" label={t('company.fields.businessType')} required error={errors.type}>
              <ResponsiveSelect id="co-type" className="w-full" value={draft.type || undefined} onValueChange={edit('type')} options={typeOptions} title={t('company.fields.businessType')} invalid={!!errors.type} />
            </SettingsField>
            <SettingsField id="co-cr" label={t('company.fields.cr')} required error={errors.cr}>
              <LtrInput id="co-cr" data-tour="set-co-cr" inputMode="numeric" value={draft.cr} maxLength={10} aria-invalid={!!errors.cr || undefined} onChange={(e) => edit('cr')(e.target.value.replace(/\D/g, ''))} />
            </SettingsField>
            <SettingsField id="co-vat" label={t('company.fields.vatNo')} required error={errors.vatNo}>
              <LtrInput id="co-vat" inputMode="numeric" value={draft.vatNo} maxLength={15} aria-invalid={!!errors.vatNo || undefined} onChange={(e) => edit('vatNo')(e.target.value.replace(/\D/g, ''))} />
            </SettingsField>
            <SettingsField id="co-city" label={t('company.fields.city')} error={errors.city}>
              <ResponsiveSelect id="co-city" className="w-full" value={draft.city || undefined} onValueChange={edit('city')} options={cityOptions} title={t('company.fields.city')} invalid={!!errors.city} />
            </SettingsField>
            <SettingsField id="co-na" label={t('company.fields.nationalAddress')} error={errors.nationalAddress} description={f.pick(org.address) || undefined}>
              <LtrInput id="co-na" value={draft.nationalAddress} maxLength={8} autoCapitalize="characters" aria-invalid={!!errors.nationalAddress || undefined} onChange={(e) => edit('nationalAddress')(e.target.value.toUpperCase())} />
            </SettingsField>
            <SettingsField id="co-mobile" label={t('company.fields.contactMobile')} error={errors.mobile}>
              <PhoneInput id="co-mobile" value={draft.mobile} maxLength={12} aria-label={t('company.fields.contactMobile')} aria-invalid={!!errors.mobile || undefined} onChange={(e) => edit('mobile')(e.target.value.replace(/[^\d ]/g, ''))} />
            </SettingsField>
            <SettingsField id="co-email" label={t('company.fields.purchasingEmail')} error={errors.purchasingEmail}>
              <LtrInput id="co-email" data-tour="set-co-email" type="email" inputMode="email" autoComplete="email" value={draft.purchasingEmail} maxLength={120} aria-invalid={!!errors.purchasingEmail || undefined} onChange={(e) => edit('purchasingEmail')(e.target.value)} />
            </SettingsField>
          </div>
        </SettingsCard>
        <SettingsCard title={t('company.documents.title')}>
          <div className="flex flex-col gap-5" data-tour="set-co-docs">
            <ChoiceRow control="switch" label={t('company.documents.printLogo')} checked={draft.printLogo} onCheckedChange={(v) => edit('printLogo')(v === true)} />
            <ChoiceRow control="switch" label={t('company.documents.hijriFirst')} description={t('company.documents.hijriFirstHint')} checked={draft.hijriFirst} onCheckedChange={(v) => edit('hijriFirst')(v === true)} />
          </div>
        </SettingsCard>
        <FormActions pending={pending} onCancel={() => { setDraft(initial); setErrors({}) }} />
      </form>
    </SettingsFrame>
  )
}
