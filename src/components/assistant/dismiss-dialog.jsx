'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { DISMISS_REASONS } from '@/lib/domain/assistant-view'

/**
 * Dismiss dialog (map 4.5, Dialog sm 400). Reason Select: the designed «عندي خطة ثانية لهالمخزون» + proposed options;
 * «سبب ثاني» opens a Textarea and the free text is sent instead of a key.
 */
function DismissForm({ rec, f, onSubmit, onCancel, busy }) {
  const t = f.t
  const [reason, setReason] = useState('otherPlan')
  const [text, setText] = useState('')
  const other = reason === 'other'
  const value = other ? text.trim() : reason
  const options = [...DISMISS_REASONS, 'other'].map((k) => ({ value: k, label: t(`dismiss.reasons.${k}`) }))
  const id = `dismiss-${rec.id}`
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (value) onSubmit(value) }} noValidate className="contents">
      <DialogBody>
        <Field>
          <FieldLabel htmlFor={`${id}-reason`}>{t('dismiss.reason')}<span aria-hidden="true" className="text-destructive">*</span></FieldLabel>
          <ResponsiveSelect id={`${id}-reason`} data-tour="assist-dismiss-reason" value={reason} onValueChange={setReason} options={options} title={t('dismiss.reason')} aria-label={t('dismiss.reason')} />
          <FieldDescription>{t('dismiss.reasonHelp')}</FieldDescription>
        </Field>
        {other && (
          <Field>
            <FieldLabel htmlFor={`${id}-text`}>{t('dismiss.otherReason')}<span aria-hidden="true" className="text-destructive">*</span></FieldLabel>
            <Textarea id={`${id}-text`} required maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
        )}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>{t('dismiss.cancel')}</Button>
        <Button type="submit" disabled={!value} loading={busy} data-tour="assist-dismiss-submit">{t('dismiss.submit')}</Button>
      </DialogFooter>
    </form>
  )
}

export function DismissDialog({ rec, open, onOpenChange, f, onSubmit, busy }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" closeLabel={f.t('math.close')}>
        {rec && (
          <>
            <DialogHeader>
              <DialogTitle>{f.t('dismiss.title')}</DialogTitle>
              <DialogDescription>{f.t('dismiss.description')}</DialogDescription>
            </DialogHeader>
            <DismissForm key={rec.id} rec={rec} f={f} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} busy={busy} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
