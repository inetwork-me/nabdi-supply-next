'use client'

// Invite user sheet (map §2.6, Figma 148:4560 · 768 148:4887 · EN 151:15020): Sheet 400 at the logical end (Bottom
// Sheet below 768). Name · Mobile (Phone Input Group, Q19) · Email · Branch · Role, «وين نرسل الدعوة؟» channel rows
// (WhatsApp / SMS / email, never app-only), Info alert by role, footer «إلغاء» / «أرسل الدعوة».
// → POST settings/invite-user → «انرسلت الدعوة» toast (148:4752).
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PhoneInput } from '@/components/nabdi/phone-input'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { CHANNELS, ChannelRows } from '@/components/supply/channel-rows'
import { isEmail, normalizeMobile, textOk } from '@/lib/domain/settings-view'
import { LtrInput, SettingsField } from './parts'
import { useErrorText, useSettingsAction, useSettingsFormat, useToast } from './use-settings'

const INVITE_CHANNELS = ['whatsapp', 'sms', 'email']
const FIELD_OF = {
  nameInvalid: 'name', mobileInvalid: 'mobile', emailInvalid: 'email', channelsInvalid: 'channels', userExists: 'mobile',
  branchNotFound: 'branch', roleNotFound: 'role', inviteNotSent: 'channels',
}

export function InviteSheet({ open, onOpenChange, data }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <InviteForm data={data} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function InviteForm({ data, onDone }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const errorText = useErrorText()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [v, setV] = React.useState({ name: '', mobile: '', email: '', branch: '', role: '' })
  const [channels, setChannels] = React.useState({ whatsapp: true, sms: false, email: true })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const edit = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const mobile = normalizeMobile(v.mobile)
  const email = v.email.trim()
  const disabled = [...(mobile ? [] : ['whatsapp', 'sms']), ...(isEmail(email) ? [] : ['email'])]
  const chosen = INVITE_CHANNELS.filter((k) => channels[k] && !disabled.includes(k))
  /** A row without its address shows unchecked (and disabled) until the mobile / email is typed. */
  const shown = Object.fromEntries(INVITE_CHANNELS.map((k) => [k, chosen.includes(k)]))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!textOk(v.name, 2, 60)) errs.name = errorText('nameInvalid')
    if (!mobile) errs.mobile = errorText('mobileInvalid')
    if (!isEmail(email)) errs.email = errorText('emailInvalid')
    if (!v.branch) errs.branch = errorText('typeInvalid')
    if (!v.role) errs.role = errorText('typeInvalid')
    if (!chosen.length) errs.channels = errorText('channelsInvalid')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const name = v.name.trim()
    const res = await run(
      'invite-user',
      { name, mobile: `0${mobile}`, email, branchId: v.branch, roleId: v.role, channels: chosen },
      {
        onOk: (r) => {
          const sent = INVITE_CHANNELS.filter((k) => r.sentVia?.[k])
          toast(t('toast.inviteSentTitle'), t('toast.inviteSentBody', { name, channels: f.channelList(sent) }))
        },
        onError: (err) => {
          const field = FIELD_OF[err.code]
          if (!field) return false
          setErrors({ [field]: errorText(err.code) })
          return true
        },
      },
    )
    setPending(false)
    if (res) onDone()
  }

  const role = data.roles.find((r) => r.id === v.role)
  const limit = role?.poLimitHalalas != null ? f.money(role.poLimitHalalas) : ''
  const roleNote = !role ? null : t.has(`invite.roleNote.${role.id}`) ? t(`invite.roleNote.${role.id}`, { limit }) : t.has(`invite.roleNote.${role.id}_proposed`) ? t(`invite.roleNote.${role.id}_proposed`, { limit }) : null

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('invite.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('invite.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SettingsField id="iu-name" label={t('invite.fields.name')} required error={errors.name}>
          <Input id="iu-name" data-tour="set-invite-name" size={size} value={v.name} maxLength={60} autoComplete="name" placeholder={t('invite.placeholder.name_proposed')} aria-invalid={!!errors.name || undefined} onChange={(e) => edit('name')(e.target.value)} />
        </SettingsField>
        <SettingsField id="iu-mobile" label={t('invite.fields.mobile')} required error={errors.mobile}>
          <PhoneInput id="iu-mobile" data-tour="set-invite-mobile" size={size} value={v.mobile} maxLength={13} aria-label={t('invite.fields.mobile')} aria-invalid={!!errors.mobile || undefined} onChange={(e) => edit('mobile')(e.target.value.replace(/[^\d ]/g, ''))} />
        </SettingsField>
        <SettingsField id="iu-email" label={t('invite.fields.email')} required error={errors.email}>
          <LtrInput id="iu-email" data-tour="set-invite-email" size={size} type="email" inputMode="email" autoComplete="email" value={v.email} maxLength={120} placeholder={t('invite.placeholder.email_proposed')} aria-invalid={!!errors.email || undefined} onChange={(e) => edit('email')(e.target.value)} />
        </SettingsField>
        <SettingsField id="iu-branch" label={t('invite.fields.branch')} required error={errors.branch}>
          <ResponsiveSelect
            id="iu-branch" data-tour="set-invite-branch" size={size} className="w-full" value={v.branch || undefined} onValueChange={edit('branch')} invalid={!!errors.branch}
            placeholder={t('invite.placeholder.branch_proposed')} title={t('invite.fields.branch')}
            options={[...data.branches.map((b) => ({ value: b.id, label: f.pick(b.shortName) })), { value: 'all', label: t('invite.allBranches_proposed') }]}
          />
        </SettingsField>
        <SettingsField id="iu-role" label={t('invite.fields.role')} required error={errors.role}>
          <ResponsiveSelect
            id="iu-role" data-tour="set-invite-role" size={size} className="w-full" value={v.role || undefined} onValueChange={edit('role')} invalid={!!errors.role}
            placeholder={t('invite.placeholder.role_proposed')} title={t('invite.fields.role')}
            options={data.roles.map((r) => ({ value: r.id, label: f.pick(r.name) }))}
          />
        </SettingsField>
        <div className="flex flex-col gap-2" data-tour="set-invite-channels">
          <ChannelRows
            legend={t('invite.channelsLegend')}
            value={shown}
            onChange={(next) => {
              // only the row that was clicked changes; rows waiting for their address keep their default
              const changed = Object.keys(next).filter((k) => next[k] !== shown[k])
              setChannels((c) => ({ ...c, ...Object.fromEntries(changed.map((k) => [k, next[k]])) }))
              if (errors.channels) setErrors((e) => ({ ...e, channels: undefined }))
            }}
            channels={CHANNELS.filter((c) => INVITE_CHANNELS.includes(c.key))}
            disabled={disabled}
            details={{ whatsapp: mobile ? `0${mobile}` : '—', sms: mobile ? `0${mobile}` : '—', email: isEmail(email) ? email : '—' }}
          />
          {errors.channels && <FieldError>{errors.channels}</FieldError>}
        </div>
        <Alert variant="info" icon="info-circle">
          <AlertTitle>{t('invite.alertTitle')}</AlertTitle>
          {roleNote && <AlertDescription>{roleNote}</AlertDescription>}
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="set-invite-send">
          {t('actions.sendInvite')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
