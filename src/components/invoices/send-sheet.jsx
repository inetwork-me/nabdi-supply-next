'use client'

// Send sheet (Figma AR 119:2940 · 768 120:9415 · EN 123:16812; map §2.5). Sheet 400 from the logical end (Bottom
// Sheet below 768). Channels never app-only; the message is prefilled. Send → POST invoices/send → Sent toast (§2.6).
// reminder: same sheet from «ذكّرهم بالدفع», message prefilled with the reminder text (proposal).
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { ChannelRows } from '@/components/supply/channel-rows'
import { ltr } from '@/lib/domain/ids'
import { useInvActions, useInvFormat } from './use-invoices'

/** form: server `send` data (null when the invoice can't be sent). */
export function SendSheet({ form, open, reminder = false, onOpenChange }) {
  return (
    <ResponsiveDialog kind="sheet" open={open && !!form} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && form && <SendForm form={form} reminder={reminder} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function SendForm({ form, reminder, onDone }) {
  const f = useInvFormat()
  const { t } = f
  const { send } = useInvActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const party = f.pick(form.partyName)
  const params = { order: ltr(form.orderId ?? ''), due: f.hijri(form.dueAt) }
  const [message, setMessage] = React.useState(t(reminder ? 'send.reminderMessage_proposed' : 'send.defaultMessage', params))
  const [channels, setChannels] = React.useState(form.defaults)
  const [pending, setPending] = React.useState(false)
  const chosen = Object.keys(channels).filter((k) => channels[k])

  const submit = async (e) => {
    e?.preventDefault()
    if (!chosen.length) return
    setPending(true)
    const res = await send({ invoiceId: form.id, party, channels: chosen, message: message.trim() || null, reminder })
    setPending(false)
    if (res) onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('send.title', { id: ltr(form.id) })}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('send.description', { party, amount: f.money(form.total) })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <div data-tour="inv-send-channels">
          <ChannelRows legend={t('send.legend')} value={channels} onChange={setChannels} details={form.contact} />
        </div>
        <Field>
          <FieldLabel htmlFor="send-message">{t('send.message')}</FieldLabel>
          <Textarea id="send-message" data-tour="inv-send-message" size={size} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={4} />
        </Field>
        <Alert variant="info" icon="info-circle">
          <AlertTitle>{t('send.infoTitle')}</AlertTitle>
          <AlertDescription>{t('send.infoBody')}</AlertDescription>
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending || !chosen.length} data-tour="inv-send-submit">
          {t('send.submit')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
