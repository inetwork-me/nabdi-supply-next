'use client'

// Approve dialog (Figma AR 73:2602 · EN 78:14289 · 768 73:8616; map §4.5) and the approve / send-back actions (§4.6).
// The dialog is client state mirrored in `?approve=<poId>` so links and reloads reopen it.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { ltr } from '@/lib/domain/ids'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { KeyValue } from './parts'
import { usePoFormat } from './use-po'

/** Error message for an action failure: the module's own key, then common, then the generic one. */
export function useActionError() {
  const t = useTranslations('purchaseOrders')
  const tc = useTranslations('common')
  return (code) => (t.has(`errors.${code}`) ? t(`errors.${code}`) : tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server'))
}

/** approve(poId) / sendBack(poId): POST, toast (designed copy), router.refresh(). Resolve true on success. */
export function usePoActions() {
  const t = useTranslations('purchaseOrders')
  const f = usePoFormat()
  const router = useRouter()
  const errorText = useActionError()
  const approve = React.useCallback(
    async (poId) => {
      try {
        const res = await postAction('/api/actions/purchase-orders/approve', { poId })
        const description = res.needsSecond && res.secondApprover
          ? t('toast.sentToSecond', { name: f.pick(res.secondApprover.name) })
          : t('toast.sentToProvider_proposed')
        notify.success(t('toast.approvedTitle'), { description, action: { label: t('toast.open'), onClick: () => router.push(`/purchase-orders/${poId}`) } })
        router.refresh()
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return false
      }
    },
    [t, f, router, errorText],
  )
  const sendBack = React.useCallback(
    async (poId) => {
      try {
        await postAction('/api/actions/purchase-orders/reject', { poId })
        notify.success(t('toast.sentBack_proposed'), { description: t('toast.sentBackBody_proposed', { id: ltr(poId) }) })
        router.refresh()
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return false
      }
    },
    [t, router, errorText],
  )
  const submit = React.useCallback(
    async (poId) => {
      try {
        const res = await postAction('/api/actions/purchase-orders/submit', { poId })
        const description = res.status === 'approved' ? t('toast.sentToProvider_proposed') : res.approver ? t('toast.resubmittedBody_proposed', { name: f.pick(res.approver.name) }) : undefined
        notify.success(t('toast.resubmitted_proposed'), { description })
        router.refresh()
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return false
      }
    },
    [t, f, router, errorText],
  )
  const cancel = React.useCallback(
    async (poId) => {
      try {
        const res = await postAction('/api/actions/purchase-orders/cancel', { poId })
        notify.success(t('toast.cancelled_proposed'), { description: res.reopenedRfqId ? t('toast.rfqReopened_proposed', { id: ltr(res.reopenedRfqId) }) : undefined })
        router.refresh()
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        router.refresh()
        return false
      }
    },
    [t, router, errorText],
  )
  return { approve, sendBack, submit, cancel }
}

/** Confirm before cancelling a draft PO (not designed: `confirmCancel_proposed` copy). poId null = closed. */
export function CancelPoDialog({ poId, onOpenChange }) {
  const t = useTranslations('purchaseOrders')
  const { cancel } = usePoActions()
  const [pending, setPending] = React.useState(false)
  const run = async () => {
    setPending(true)
    const done = await cancel(poId)
    setPending(false)
    if (done) onOpenChange(false)
  }
  return (
    <ResponsiveDialog kind="dialog" open={!!poId} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('confirmCancel_proposed.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('confirmCancel_proposed.draftBody')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('confirmCancel_proposed.keep')}
          </Button>
          <Button type="button" variant="destructive" onClick={run} loading={pending} disabled={pending} data-tour="po-cancel-confirm">
            {t('confirmCancel_proposed.submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/**
 * row: a list row (or the detail's row) with approval info; limitHalalas: my limit for the alert.
 * open/onOpenChange controlled by the page (URL param).
 */
export function ApproveDialog({ row, limitHalalas, branches, open, onOpenChange }) {
  return (
    <ResponsiveDialog kind="dialog" open={open && !!row} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {row && <ApproveBody row={row} limitHalalas={limitHalalas} branches={branches} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function ApproveBody({ row, limitHalalas, branches, onDone }) {
  const t = useTranslations('purchaseOrders.approve')
  const f = usePoFormat(branches)
  const { approve } = usePoActions()
  const [pending, setPending] = React.useState(false)
  const second = row.approval?.secondApprover
  const submit = async () => {
    setPending(true)
    const done = await approve(row.id)
    setPending(false)
    if (done) onDone()
  }
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4" data-tour="po-approve-summary">
        <dl className="flex flex-col gap-3">
          <KeyValue label={t('po')} value={<bdi dir="ltr">{row.id}</bdi>} />
          <KeyValue label={t('provider')} value={f.pick(row.provider)} />
          <KeyValue label={t('products')} value={f.products(row.products, row.title, { titled: true })} />
          <KeyValue label={t('deliverTo')} value={t('deliverToValue', { branch: f.branch(row.branchId), date: f.hijri(row.expectedAt) })} />
          <KeyValue label={t('payment')} value={f.payment(row.paymentTerms)} />
          <KeyValue label={t('totalWithVat')} value={<bdi>{f.money2(row.totalHalalas)}</bdi>} emphasis />
        </dl>
        {row.approval?.overLimit && second && (
          <Alert variant="warning" icon="danger">
            <AlertTitle>{t('overLimitTitle')}</AlertTitle>
            <AlertDescription>
              {t('overLimitBody', { limit: f.money(limitHalalas ?? 0), name: f.pick(second.name), title: f.pick(second.title) })}
            </AlertDescription>
          </Alert>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type="button" onClick={submit} loading={pending} disabled={pending} data-tour="po-approve-confirm">
          {t('submit')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}
