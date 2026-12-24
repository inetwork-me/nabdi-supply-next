'use client'

// Open a support ticket (Figma 158:6083 · 768 158:6910; map §4.6). Side sheet End 400 from 768 up, Bottom Sheet below.
// Lives in the URL: ?ticket=1[&topic=<topicId>][&order=<id>] prefill. Send → POST /api/actions/help/ticket; the
// confirmation goes out on WhatsApp / SMS / email (never app-only) → «انرسلت التذكرة TCK-…» toast.
// Attachments are a mock (metadata only, Q8): a DS Outline button opens the system file picker; files show as Badge chips.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { CHANNELS, ChannelRows } from '@/components/supply/channel-rows'
import { DESCRIPTION_MAX, DESCRIPTION_MIN, MAX_FILE_BYTES, MAX_FILES, TICKET_CHANNELS } from '@/lib/domain/help-view'
import { useErrorText, useHelpActions, useHelpFormat, useTicketOverlay } from './use-help'

const FIELD_OF = {
  topicNotFound: 'topic', descriptionInvalid: 'problem', orderRefInvalid: 'order', attachmentInvalid: 'files', channelsInvalid: 'channels', ticketNotSent: 'channels',
}

/** Mount once per page; it opens itself from the URL. form = helpHome().ticketForm. */
export function TicketSheet({ form }) {
  const overlay = useTicketOverlay()
  return (
    <ResponsiveDialog kind="sheet" open={overlay.isOpen} onOpenChange={(v) => !v && overlay.close()}>
      <ResponsiveDialogContent>
        {overlay.isOpen && <TicketForm form={form} topic={overlay.topic} order={overlay.order} onDone={overlay.close} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function TicketForm({ form, topic, order, onDone }) {
  const t = useTranslations('help')
  const f = useHelpFormat()
  const errorText = useErrorText()
  const { ticket } = useHelpActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const topics = form?.topics ?? []
  const [topicId, setTopicId] = React.useState(topics.some((x) => x.id === topic) || topic === 'other' ? topic : '')
  const [orderRef, setOrderRef] = React.useState(order ?? '')
  const [problem, setProblem] = React.useState('')
  const [files, setFiles] = React.useState([])
  const [channels, setChannels] = React.useState({ whatsapp: true, sms: false, email: true })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const picker = React.useRef(null)

  const clear = (key) => errors[key] && setErrors((e) => ({ ...e, [key]: undefined }))
  const options = [...topics.map((x) => ({ value: x.id, label: f.pick(x.title) })), { value: 'other', label: t('topics.other_proposed') }]

  const pickFiles = (e) => {
    const list = [...(e.target.files ?? [])].map((x) => ({ name: x.name, size: x.size, type: x.type }))
    e.target.value = ''
    const next = [...files, ...list]
    if (next.length > MAX_FILES || next.some((x) => x.size > MAX_FILE_BYTES)) {
      setErrors((er) => ({ ...er, files: errorText('attachmentInvalid') }))
      return
    }
    clear('files')
    setFiles(next)
  }

  const submit = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!topicId) errs.topic = errorText('topicNotFound')
    const text = problem.trim()
    if (text.length < DESCRIPTION_MIN || text.length > DESCRIPTION_MAX) errs.problem = errorText('descriptionInvalid')
    const chosen = TICKET_CHANNELS.filter((k) => channels[k])
    if (!chosen.length) errs.channels = errorText('channelsInvalid')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const res = await ticket({ topicId, orderRef: orderRef.trim() || null, description: text, attachments: files, channels: chosen }, (err) => {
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
        <ResponsiveDialogTitle>{t('ticket.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('ticket.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field data-invalid={!!errors.topic || undefined}>
          <FieldLabel required htmlFor="tck-topic">{t('ticket.topic')}</FieldLabel>
          <ResponsiveSelect
            id="tck-topic" data-tour="help-ticket-topic" aria-label={t('ticket.topic')} size={size} value={topicId || undefined} options={options}
            placeholder={t('ticket.topicPlaceholder_proposed')} title={t('ticket.topic')} invalid={!!errors.topic}
            onValueChange={(v) => { setTopicId(v); clear('topic') }}
          />
          <FieldError>{errors.topic}</FieldError>
        </Field>
        <Field data-invalid={!!errors.order || undefined}>
          <FieldLabel htmlFor="tck-order">{t('ticket.order')}</FieldLabel>
          <Input
            id="tck-order" size={size} dir="ltr" value={orderRef} maxLength={40} autoComplete="off" placeholder={t('ticket.orderPlaceholder_proposed')}
            className="text-start" aria-invalid={!!errors.order || undefined} aria-describedby="tck-order-hint"
            onChange={(e) => { setOrderRef(e.target.value); clear('order') }}
          />
          {errors.order ? <FieldError>{errors.order}</FieldError> : <FieldDescription id="tck-order-hint">{t('ticket.orderHint_proposed')}</FieldDescription>}
        </Field>
        <Field data-invalid={!!errors.problem || undefined}>
          <FieldLabel required htmlFor="tck-problem">{t('ticket.problem')}</FieldLabel>
          <Textarea
            id="tck-problem" data-tour="help-ticket-problem" size={size} rows={3} value={problem} maxLength={DESCRIPTION_MAX} placeholder={t('ticket.problemPlaceholder_proposed')}
            aria-invalid={!!errors.problem || undefined} onChange={(e) => { setProblem(e.target.value); clear('problem') }}
          />
          <FieldError>{errors.problem}</FieldError>
        </Field>
        <div className="flex flex-col items-start gap-2">
          {/* DS gap: no file picker / file chip in the DS. The system picker stays hidden behind the Outline button. */}
          <input ref={picker} type="file" multiple hidden tabIndex={-1} aria-hidden="true" onChange={pickFiles} />
          <Button type="button" variant="outline" size={size === 'xl' ? 'lg' : 'default'} onClick={() => picker.current?.click()} disabled={files.length >= MAX_FILES} data-tour="help-ticket-attach">
            <Icon name="paperclip-2" size={16} />
            {t('actions.attach')}
          </Button>
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={t('actions.attach')}>
              {files.map((x, i) => (
                <li key={`${x.name}-${i}`}>
                  <Badge variant="secondary" tone="soft" className="h-7 gap-1 pe-0.5">
                    <span className="max-w-48 truncate" dir="auto">{x.name}</span>
                    <Button
                      type="button" variant="outline" size="icon-xs" className="size-6 rounded-full border-0 bg-transparent shadow-none max-md:size-11"
                      aria-label={`${t('actions.removeFile_proposed')}: ${x.name}`} onClick={() => { setFiles((l) => l.filter((_, j) => j !== i)); clear('files') }}
                    >
                      <Icon name="nabdi-x" size={12} />
                    </Button>
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          {errors.files ? <FieldError>{errors.files}</FieldError> : files.length > 0 && <p className="type-caption text-muted-foreground">{t('ticket.filesHint_proposed')}</p>}
        </div>
        <div className="flex flex-col gap-2" data-tour="help-ticket-channels">
          <ChannelRows
            legend={t('ticket.channelsLegend')} value={channels} onChange={(v) => { setChannels(v); clear('channels') }}
            channels={CHANNELS.filter((c) => TICKET_CHANNELS.includes(c.key))}
            details={{ whatsapp: form?.details?.whatsapp ?? undefined, sms: form?.details?.sms ?? undefined, email: form?.details?.email ?? undefined }}
          />
          {errors.channels && <FieldError>{errors.channels}</FieldError>}
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="help-ticket-send">
          {t('actions.sendTicket')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
