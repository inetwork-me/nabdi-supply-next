'use client'

// Pause dialog (Figma AR 100:4994 · EN 106:18820 · 768 103:7892; map §3.9) and the not-designed confirms with the
// same anatomy: remove a listing (`end_proposed`) and delete a draft (`deleteDraft_proposed`). Open state lives in
// the URL (`?pause=` / `?end=` / `?del=`), so links and reloads reopen them.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { KeyValue } from './parts'
import { useListingActions, useListingsFormat } from './use-listings'

/** row: a list row (with `pause` facts) or null (closed). after: where to go once paused. */
export function PauseDialog({ row, onOpenChange, after = '/listings/paused' }) {
  return (
    <ResponsiveDialog kind="dialog" open={!!row} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{row && <PauseBody row={row} after={after} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function PauseBody({ row, after, onDone }) {
  const t = useTranslations('listings')
  const f = useListingsFormat()
  const { pause } = useListingActions()
  const [pending, setPending] = React.useState(false)
  const p = row.pause
  const first = p.first
  const inDays = first?.days != null ? t('detail.batches.inDays', { days: Math.max(0, first.days) }) : null
  const run = async () => {
    setPending(true)
    const done = await pause(row, { after })
    setPending(false)
    // With `after` the page navigates away; closing here would replace that navigation with the current URL.
    if (done && !after) onDone()
  }
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('pause.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('pause.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-5">
        <dl className="flex flex-col gap-1">
          <KeyValue label={t('pause.listing')} value={f.pick(row.name)} />
          <KeyValue label={t('pause.left')} value={t('pause.leftValue', { qty: f.n(p.left), unit: f.unit(row.unit, p.left), batches: p.batches })} />
          {first?.expiry && <KeyValue label={t('pause.nearestExpiry')} value={t('pause.nearestValue', { date: f.hijri(first.expiry), left: inDays ?? '—' })} />}
          <KeyValue label={t('pause.openOrders')} value={p.openOrders ? t('pause.openCount_proposed', { count: p.openOrders }) : t('pause.none')} />
        </dl>
        {p.nearExpiry && first && (
          <Alert variant="warning">
            <AlertTitle>{t('pause.warnTitle', { left: inDays })}</AlertTitle>
            <AlertDescription>{t('pause.warnBody', { qty: f.n(first.left), unit: f.unit(row.unit, first.left) })}</AlertDescription>
          </Alert>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="button" onClick={run} loading={pending} disabled={pending} data-tour="lst-pause-confirm">
          {t('pause.confirm')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/** Remove a listing (kind 'end') or delete a draft (kind 'del'). Not designed: Pause anatomy, Destructive primary. */
export function EndDialog({ row, kind = 'end', onOpenChange, after }) {
  return (
    <ResponsiveDialog kind="dialog" open={!!row} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{row && <EndBody row={row} kind={kind} after={after} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function EndBody({ row, kind, after, onDone }) {
  const t = useTranslations('listings')
  const f = useListingsFormat()
  const actions = useListingActions()
  const [pending, setPending] = React.useState(false)
  const ns = kind === 'del' ? 'deleteDraft_proposed' : 'end_proposed'
  const run = async () => {
    setPending(true)
    const done = await (kind === 'del' ? actions.deleteDraft : actions.end)(row, { after })
    setPending(false)
    // With `after` the page navigates away; closing here would replace that navigation with the current URL.
    if (done && !after) onDone()
  }
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t(`${ns}.title`)}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t(`${ns}.description`)}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <dl className="flex flex-col gap-1">
          <KeyValue label={t('pause.listing')} value={f.pick(row.name)} />
          <KeyValue label={t('pause.left')} value={t('pause.leftValue', { qty: f.n(row.qtyListed), unit: f.unit(row.unit, row.qtyListed), batches: row.pause?.batches ?? 1 })} />
        </dl>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="button" variant="destructive" onClick={run} loading={pending} disabled={pending} data-tour={kind === 'end' ? 'lst-end-confirm' : 'lst-del-confirm'}>
          {t(`${ns}.confirm`)}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}
