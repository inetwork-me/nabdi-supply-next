'use client'

// Rate dialog (Figma 141:4533 · 768 142:5293; map §4.5). `?rate=<poId>` on the provider detail; only delivered /
// closed POs of ours that aren't rated yet open it. Four criteria (1–5 stars, required), optional note, public checkbox.
// Send → POST /api/actions/providers/rate → «وصل تقييمك» toast; the row badge and the rating card update on refresh.
// DS gap: Figma's dialog is 560 wide; the DS Dialog default (512) is used.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { RatingInput } from '@/components/supply/rating'
import { ltr } from '@/lib/domain/ids'
import { relativeDay } from '@/lib/domain/providers-view'
import { useProviderActions, useProvidersFormat } from './use-providers'

const CRITERIA = ['onTime', 'quality', 'prices', 'response']

/** form = { poId, deliveredAt } (null when the PO can't be rated); party = provider display name. */
export function RateDialog({ form, party, providerId, today, open, onOpenChange }) {
  return (
    <ResponsiveDialog kind="dialog" open={open && !!form} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {open && form && <RateForm form={form} party={party} providerId={providerId} today={today} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function RateForm({ form, party, providerId, today, onDone }) {
  const f = useProvidersFormat()
  const { t } = f
  const { rate } = useProviderActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [scores, setScores] = React.useState({ onTime: 0, quality: 0, prices: 0, response: 0 })
  const [note, setNote] = React.useState('')
  const [isPublic, setIsPublic] = React.useState(true)
  const [error, setError] = React.useState(null)
  const [pending, setPending] = React.useState(false)
  const rel = relativeDay(form.deliveredAt, today)
  const when = rel === 'today' ? t('detail.today') : rel === 'yesterday' ? t('detail.yesterday_proposed') : f.hijri(form.deliveredAt)

  const submit = async () => {
    if (CRITERIA.some((k) => !scores[k])) return setError(t('errors.scoresInvalid'))
    setPending(true)
    const res = await rate({ poId: form.poId, providerId, scores, note: note.trim() || null, public: isPublic })
    setPending(false)
    if (res) onDone()
  }

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('rate.title', { po: ltr(form.poId) })}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('rate.description', { party, when })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4">
        <div className="flex flex-col gap-1" data-tour="prov-rate-stars">
          {CRITERIA.map((k) => (
            <div key={k} className="flex min-h-11 items-center justify-between gap-3">
              <span id={`rate-${k}`} className="type-body text-foreground">{t(`criteria.${k}`)}</span>
              <RatingInput
                value={scores[k]} label={t(`criteria.${k}`)}
                onChange={(v) => {
                  setScores((s) => ({ ...s, [k]: v }))
                  setError(null)
                }}
              />
            </div>
          ))}
          {error && <FieldError>{error}</FieldError>}
        </div>
        <Field data-tour="prov-rate-note">
          <FieldLabel htmlFor="rate-note">{t('rate.note')}</FieldLabel>
          <Textarea id="rate-note" size={size} value={note} maxLength={500} rows={3} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <label htmlFor="rate-public" className="flex min-h-11 cursor-pointer items-center gap-3">
          <Checkbox id="rate-public" checked={isPublic} onCheckedChange={(v) => setIsPublic(v === true)} />
          <span className="type-body-sm text-foreground">{t('rate.public')}</span>
        </label>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="button" onClick={submit} loading={pending} disabled={pending} data-tour="prov-rate-send">
          {t('actions.sendRating')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}
