'use client'

// Decline dialog (Figma 111:2893 · 768 113:9337; map §4.5) and the Cancel confirm (not designed: `_proposed`).
// Both are client state mirrored in the URL (?decline=1 / ?cancel=1 on the detail).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { DECLINE_REASONS, reasonMessageKey } from '@/lib/domain/sales-orders-view'
import { KeyValue } from './parts'
import { useSoActions, useSoFormat } from './use-so'

/** order = { id, buyer (display name), totalHalalas, status }. */
export function DeclineDialog({ order, open, onOpenChange }) {
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <DeclineBody order={order} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function DeclineBody({ order, onDone }) {
  const t = useTranslations('salesOrders')
  const f = useSoFormat()
  const { decline } = useSoActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [reason, setReason] = React.useState('notEnough')
  const [text, setText] = React.useState('')
  const [error, setError] = React.useState(null)
  const [pending, setPending] = React.useState(false)
  const submit = async () => {
    if (reason === 'other' && !text.trim()) return setError(t('declineDialog.otherLabel_proposed'))
    setPending(true)
    const res = await decline({ id: order.id, buyer: order.buyer }, { reasonKey: reason, reasonText: reason === 'other' ? text.trim() : undefined })
    // Success navigates to the New tab (which closes the dialog); only a failure stays here.
    if (!res) setPending(false)
  }
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('declineDialog.title')}</ResponsiveDialogTitle>
        {/* A new order reserves nothing (decision 49): its quantity stays listed. */}
        <ResponsiveDialogDescription>{t(order.status === 'new' ? 'declineDialog.descriptionNew_proposed' : 'declineDialog.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4">
        <dl className="flex flex-col gap-2">
          <KeyValue label={t('declineDialog.buyer')} value={order.buyer} />
          <KeyValue label={t('declineDialog.order')} value={<bdi dir="ltr">{order.id}</bdi>} />
          <KeyValue label={t('declineDialog.total')} value={<bdi>{f.money2(order.totalHalalas)}</bdi>} />
        </dl>
        <Field>
          <FieldLabel required htmlFor="so-decline-reason">{t('declineDialog.reason')}</FieldLabel>
          <ResponsiveSelect
            id="so-decline-reason" data-tour="so-decline-reason" size={size} value={reason} title={t('declineDialog.reason')}
            onValueChange={(v) => {
              setReason(v)
              setError(null)
            }}
            options={DECLINE_REASONS.map((r) => ({ value: r, label: t(`declineDialog.reasons.${reasonMessageKey(r)}`) }))}
          />
          <FieldDescription>{t('declineDialog.reasonHelp')}</FieldDescription>
        </Field>
        {reason === 'other' && (
          <Field data-invalid={!!error || undefined}>
            <FieldLabel required htmlFor="so-decline-text">{t('declineDialog.otherLabel_proposed')}</FieldLabel>
            <Textarea
              id="so-decline-text" size={size} value={text} maxLength={300} rows={2} aria-invalid={!!error || undefined}
              onChange={(e) => {
                setText(e.target.value)
                setError(null)
              }}
            />
            <FieldError>{error}</FieldError>
          </Field>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="button" variant="destructive" onClick={submit} loading={pending} disabled={pending} data-tour="so-decline-confirm">
          {t('declineDialog.confirm')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/** Confirm before cancelling an accepted / preparing order (releases the reservation). */
export function CancelSoDialog({ order, open, onOpenChange }) {
  const t = useTranslations('salesOrders')
  const { cancel } = useSoActions()
  const [pending, setPending] = React.useState(false)
  const run = async () => {
    setPending(true)
    const res = await cancel({ id: order.id, buyer: order.buyer })
    setPending(false)
    if (res) onOpenChange(false)
  }
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('cancelDialog_proposed.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('cancelDialog_proposed.body')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancelDialog_proposed.keep')}
          </Button>
          <Button type="button" variant="destructive" onClick={run} loading={pending} disabled={pending} data-tour="so-cancel-confirm">
            {t('cancelDialog_proposed.confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
