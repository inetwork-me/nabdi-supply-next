'use client'

// Notification settings sheet (map §3.4; 158:5067 · 768 158:6582): Side sheet End 400 from 768 up, Bottom Sheet below.
// What to alert you about (4 switches; the assistant one hidden when the assistant module is off) · Where to send them
// (in-app locked on + WhatsApp / SMS / email; numbers come from the org) · Email summary · Quiet hours.
// Org-level and admin-only (decision 65): other users get the same sheet read-only with a note and a Close button.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { CHANNELS, ChannelRows, IN_APP } from '@/components/supply/channel-rows'
import { formatClockWords } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { useNtfActions } from './use-notifications'

const TYPES = ['orders', 'stock', 'payments', 'assistant']
const SHEET_CHANNELS = [IN_APP, ...CHANNELS.filter((c) => ['whatsapp', 'sms', 'email'].includes(c.key))]

export function NtfSettingsSheet({ open, onOpenChange, form, canEdit, showAssistant }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {open && <SettingsForm initial={form} canEdit={canEdit} showAssistant={showAssistant} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function SettingsForm({ initial, canEdit, showAssistant, onDone }) {
  const t = useTranslations('notifications')
  const locale = useLocale()
  const { saveSettings } = useNtfActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [types, setTypes] = React.useState(initial.types)
  const [channels, setChannels] = React.useState({ whatsapp: initial.whatsapp.on, sms: initial.sms.on, email: initial.email.on })
  const [summary, setSummary] = React.useState(initial.email.summary)
  const [quiet, setQuiet] = React.useState(initial.quietHours.on)
  const [pending, setPending] = React.useState(false)
  const ro = !canEdit
  const clock = (hhmm) => formatClockWords(hhmm, locale)
  const shown = TYPES.filter((k) => k !== 'assistant' || showAssistant)

  const submit = async (e) => {
    e?.preventDefault()
    if (ro) return onDone()
    setPending(true)
    const res = await saveSettings({
      types,
      whatsapp: { on: !!channels.whatsapp, urgentOnly: initial.whatsapp.urgentOnly },
      sms: { on: !!channels.sms },
      email: { on: !!channels.email, summary },
      quietHours: { on: quiet },
    })
    setPending(false)
    if (res) onDone()
  }

  // a node (not a string), so ChannelRows doesn't set the whole line LTR; the number itself is isolated LTR
  const waNumber = ltr(initial.whatsapp.number)
  const details = {
    whatsapp: <span>{t(initial.whatsapp.urgentOnly ? 'channels.urgentOnly' : 'channels.allAlerts_proposed', { number: waNumber })}</span>,
    sms: initial.sms.number || undefined,
    email: initial.email.address || undefined,
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('sheet.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('sheet.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        {ro && (
          <Alert variant="info" icon="info-circle">
            <AlertDescription>{t('sheet.readOnlyNote_proposed')}</AlertDescription>
          </Alert>
        )}
        <fieldset className="flex flex-col gap-4" disabled={ro} data-tour="ntf-prefs-types">
          <legend className="mb-4 type-label text-foreground">{t('sheet.whatLegend')}</legend>
          {shown.map((k) => (
            <ChoiceRow
              key={k}
              control="switch"
              label={t(`sheet.types.${k}`)}
              description={t(`sheet.types.${k}Hint`)}
              checked={!!types[k]}
              disabled={ro}
              onCheckedChange={(v) => setTypes((s) => ({ ...s, [k]: v === true }))}
            />
          ))}
        </fieldset>
        <Separator />
        <div data-tour="ntf-prefs-channels">
          <ChannelRows
            legend={t('sheet.whereLegend')}
            channels={SHEET_CHANNELS}
            value={channels}
            onChange={setChannels}
            details={details}
            disabled={ro ? true : []}
          />
        </div>
        <Field>
          <FieldLabel htmlFor="ntf-summary">{t('sheet.emailSummary')}</FieldLabel>
          <ResponsiveSelect
            id="ntf-summary"
            data-tour="ntf-prefs-summary"
            size={size}
            title={t('sheet.emailSummary')}
            value={summary}
            onValueChange={setSummary}
            disabled={ro || !channels.email}
            options={[
              { value: 'daily', label: t('sheet.summary.daily', { time: clock(initial.email.dailyAt) }) },
              { value: 'instant', label: t('sheet.summary.instant_proposed') },
            ]}
          />
        </Field>
        <Separator />
        <ChoiceRow
          control="switch"
          label={t('sheet.quiet')}
          controlProps={{ 'data-tour': 'ntf-prefs-quiet' }}
          description={t('sheet.quietHint', { from: clock(initial.quietHours.from), to: clock(initial.quietHours.to) })}
          checked={quiet}
          disabled={ro}
          onCheckedChange={(v) => setQuiet(v === true)}
        />
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        {ro ? (
          <Button type="button" variant="outline" onClick={onDone} data-tour="ntf-prefs-close">
            {t('actions.close_proposed')}
          </Button>
        ) : (
          [
            <Button key="c" type="button" variant="outline" onClick={onDone} data-tour="ntf-prefs-close">
              {t('actions.cancel')}
            </Button>,
            <Button key="s" type="submit" loading={pending} disabled={pending} data-tour="ntf-prefs-save">
              {t('actions.save')}
            </Button>,
          ]
        )}
      </ResponsiveDialogFooter>
    </form>
  )
}
