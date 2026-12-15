'use client'

// Invite sheet (Figma 143:5673 · 768 143:5889; map §4.7). Side sheet End 400 from 768 up, Bottom Sheet below.
// Send → POST /api/actions/providers/invite (WhatsApp / SMS / email, never app-only) → «انرسلت الدعوة» toast.
// Duplicates come back as 409 alreadyOnNabdi / alreadyInvited and show under the fields.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { CHANNELS, ChannelRows } from '@/components/supply/channel-rows'
import { useErrorText, useProviderActions } from './use-providers'

const INVITE_CHANNELS = ['whatsapp', 'sms', 'email']
const FIELD_OF = { nameInvalid: 'name', mobileInvalid: 'mobile', emailInvalid: 'email', channelsInvalid: 'channels', alreadyOnNabdi: 'name', alreadyInvited: 'mobile' }

export function InviteSheet({ open, onOpenChange }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <InviteForm onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const digits = (s) => s.replace(/\D/g, '')

function InviteForm({ onDone }) {
  const t = useTranslations('providers')
  const errorText = useErrorText()
  const { invite } = useProviderActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [name, setName] = React.useState('')
  const [mobile, setMobile] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [channels, setChannels] = React.useState({ whatsapp: true, sms: false, email: true })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)

  const edit = (setter, key) => (v) => {
    setter(v)
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e) => {
    e?.preventDefault()
    const errs = {}
    const n = name.trim()
    if (n.length < 2 || n.length > 120) errs.name = t('errors.nameInvalid')
    const m = digits(mobile)
    if (!/^(05\d{8}|9665\d{8})$/.test(m)) errs.mobile = t('errors.mobileInvalid')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = t('errors.emailInvalid')
    const chosen = INVITE_CHANNELS.filter((k) => channels[k])
    if (!chosen.length) errs.channels = t('errors.channelsInvalid')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const res = await invite({ name: n, mobile: m, email: email.trim(), channels: chosen, message: message.trim() || null }, (err) => {
      const field = FIELD_OF[err.code]
      if (!field) return false
      setErrors({ [field]: errorText(err.code) })
      return true
    })
    setPending(false)
    if (res) onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('invite.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('invite.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field data-invalid={!!errors.name || undefined}>
          <FieldLabel required htmlFor="inv-name">{t('invite.name')}</FieldLabel>
          <Input
            id="inv-name" data-tour="prov-invite-name" size={size} value={name} maxLength={120} autoComplete="organization" placeholder={t('invite.namePlaceholder_proposed')}
            aria-invalid={!!errors.name || undefined} onChange={(e) => edit(setName, 'name')(e.target.value)}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>
        <Field data-invalid={!!errors.mobile || undefined}>
          <FieldLabel required htmlFor="inv-mobile">{t('invite.mobile')}</FieldLabel>
          <Input
            id="inv-mobile" data-tour="prov-invite-mobile" size={size} dir="ltr" type="tel" inputMode="tel" autoComplete="tel-national" value={mobile} maxLength={16}
            placeholder={t('invite.mobilePlaceholder_proposed')} className="text-start tabular-nums"
            aria-invalid={!!errors.mobile || undefined} onChange={(e) => edit(setMobile, 'mobile')(e.target.value.replace(/[^\d+ ]/g, ''))}
          />
          <FieldError>{errors.mobile}</FieldError>
        </Field>
        <Field data-invalid={!!errors.email || undefined}>
          <FieldLabel required htmlFor="inv-email">{t('invite.email')}</FieldLabel>
          <Input
            id="inv-email" data-tour="prov-invite-email" size={size} dir="ltr" type="email" inputMode="email" autoComplete="email" value={email} maxLength={120}
            placeholder={t('invite.emailPlaceholder_proposed')} className="text-start"
            aria-invalid={!!errors.email || undefined} onChange={(e) => edit(setEmail, 'email')(e.target.value)}
          />
          <FieldError>{errors.email}</FieldError>
        </Field>
        <div className="flex flex-col gap-2" data-tour="prov-invite-channels">
          <ChannelRows
            legend={t('invite.legend')} value={channels} onChange={edit(setChannels, 'channels')}
            channels={CHANNELS.filter((c) => INVITE_CHANNELS.includes(c.key))}
            details={{ whatsapp: digits(mobile) || undefined, sms: digits(mobile) || undefined, email: email.trim() || undefined }}
          />
          {errors.channels && <FieldError>{errors.channels}</FieldError>}
        </div>
        <Field>
          <FieldLabel htmlFor="inv-message">{t('invite.message')}</FieldLabel>
          <Textarea
            id="inv-message" size={size} value={message} maxLength={500} rows={3} placeholder={t('invite.messagePlaceholder_proposed')}
            onChange={(e) => setMessage(e.target.value)}
          />
        </Field>
        <Alert variant="info">
          <AlertTitle>{t('invite.infoTitle')}</AlertTitle>
          <AlertDescription>{t('invite.infoBody')}</AlertDescription>
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="prov-invite-send">
          {t('actions.sendInvite')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
