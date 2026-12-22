'use client'

// Add branch sheet (`_proposed`, map §2.2 F, not designed: DS gap §2.D #3). Built like the Invite sheet: Sheet 400 at the
// logical end (Bottom Sheet below 768), fields + two switches, footer «إلغاء» / «أضف الفرع». → POST settings/add-branch.
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { CITIES, textOk } from '@/lib/domain/settings-view'
import { LtrInput, SettingsField } from './parts'
import { useErrorText, useSettingsAction, useSettingsFormat, useToast } from './use-settings'

export function AddBranchSheet({ open, onOpenChange, managers, onAdded }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <AddBranchForm managers={managers} onCancel={() => onOpenChange(false)} onAdded={onAdded} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const FIELD_OF = { nameInvalid: 'nameAr', branchExists: 'nameAr', cityInvalid: 'city', userNotFound: 'manager' }

function AddBranchForm({ managers, onCancel, onAdded }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const errorText = useErrorText()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [v, setV] = React.useState({ nameAr: '', nameEn: '', district: '', city: 'riyadh', manager: managers[0]?.id ?? '', buy: true, sell: true })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const edit = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const s = (k) => `branches.sheet_proposed.${k}`

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!textOk(v.nameAr, 2, 60)) errs.nameAr = errorText('nameInvalid')
    if (!textOk(v.nameEn, 2, 60)) errs.nameEn = errorText('nameInvalid')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const res = await run(
      'add-branch',
      { name: { ar: v.nameAr.trim(), en: v.nameEn.trim() }, district: v.district.trim(), city: v.city, managerId: v.manager, buy: v.buy, sell: v.sell },
      {
        onOk: (r) => toast(t('toast.savedTitle'), t('toast.savedBody.branchAdded_proposed', { branch: f.pick(r.branch.shortName) })),
        onError: (err) => {
          const field = FIELD_OF[err.code]
          if (!field) return false
          setErrors({ [field]: errorText(err.code) })
          return true
        },
      },
    )
    setPending(false)
    if (res) onAdded(res.branch.id)
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t(s('title'))}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t(s('description'))}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SettingsField id="br-name-ar" label={t(s('nameAr'))} required error={errors.nameAr}>
          <Input id="br-name-ar" data-tour="set-branch-name-ar" size={size} dir="rtl" value={v.nameAr} maxLength={60} aria-invalid={!!errors.nameAr || undefined} onChange={(e) => edit('nameAr')(e.target.value)} />
        </SettingsField>
        <SettingsField id="br-name-en" label={t(s('nameEn'))} required error={errors.nameEn}>
          <LtrInput id="br-name-en" data-tour="set-branch-name-en" size={size} value={v.nameEn} maxLength={60} aria-invalid={!!errors.nameEn || undefined} onChange={(e) => edit('nameEn')(e.target.value)} />
        </SettingsField>
        <SettingsField id="br-district" label={t(s('district'))}>
          <Input id="br-district" size={size} value={v.district} maxLength={60} onChange={(e) => edit('district')(e.target.value)} />
        </SettingsField>
        <SettingsField id="br-city" label={t(s('city'))} required error={errors.city}>
          <ResponsiveSelect
            id="br-city" data-tour="set-branch-city" size={size} className="w-full" value={v.city} onValueChange={edit('city')} title={t(s('city'))}
            options={CITIES.map((k) => ({ value: k, label: t(`company.cities_proposed.${k}`) }))}
          />
        </SettingsField>
        <SettingsField id="br-manager" label={t(s('manager'))} required error={errors.manager}>
          <ResponsiveSelect
            id="br-manager" data-tour="set-branch-manager" size={size} className="w-full" value={v.manager || undefined} onValueChange={edit('manager')} title={t(s('manager'))} invalid={!!errors.manager}
            options={managers.map((u) => ({ value: u.id, label: f.pick(u.name) }))}
          />
        </SettingsField>
        <ChoiceRow control="switch" label={t('branches.modulesCard.buying')} description={t('branches.modulesCard.buyingHint')} controlProps={{ 'data-tour': 'set-branch-buy' }} checked={v.buy} onCheckedChange={(x) => edit('buy')(x === true)} />
        <ChoiceRow control="switch" label={t('branches.modulesCard.selling')} description={t('branches.modulesCard.sellingHint')} checked={v.sell} onCheckedChange={(x) => edit('sell')(x === true)} />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="set-branch-save">
          {t('actions.addBranchConfirm_proposed')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
