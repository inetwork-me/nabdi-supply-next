'use client'

// Confirm dialog (Figma 76:3492 / 768 76:6553; map §5.5): Dialog 512 from 768 up, Bottom Sheet below.
// Body = label/value lines without a muted box (map §5.D #4: local <dl>, SummaryBox has no plain tone).
import { useTranslations } from 'next-intl'
import { ltr } from '@/lib/domain/ids'
import { Button } from '@/components/ui/button'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'

export function ConfirmDialog({ open, onOpenChange, onConfirm, pending, po, preview, totals, branchName, damagedText, withReturn, f }) {
  const t = useTranslations('receiving')
  const rows = [
    { k: 'po', label: t('confirm.po'), value: ltr(po.id) },
    { k: 'grn', label: t('confirm.grn'), value: t('confirm.newId', { id: ltr(preview.grn) }) },
    { k: 'good', label: t('confirm.good'), value: t('receive.units', { qty: f.n(totals.good) }), cls: 'text-success' },
    totals.damaged > 0 && { k: 'd', label: t('confirm.damaged'), value: damagedText, cls: 'text-warning' },
    totals.short > 0 && { k: 's', label: t('receive.confirmShort_proposed'), value: t('receive.units', { qty: f.n(totals.short) }), cls: 'text-warning' },
    withReturn && { k: 'ret', label: t('confirm.returnRequest'), value: t('confirm.newId', { id: ltr(preview.ret) }) },
    { k: 'add', label: t('confirm.added'), value: t('receive.batchesBranch', { count: totals.batchCount, branch: branchName }) },
  ].filter(Boolean)
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('confirm.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('confirm.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <dl className="flex flex-col gap-4">
            {rows.map((r) => (
              <div key={r.k} className="flex items-baseline justify-between gap-4">
                <dt className="type-body-sm text-muted-foreground">{r.label}</dt>
                <dd className={`type-label tabular-nums text-foreground ${r.cls ?? ''}`}><bdi>{r.value}</bdi></dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('confirm.value')}</dt>
              <dd className="type-title tabular-nums text-foreground"><bdi>{f.money2(totals.payable)}</bdi></dd>
            </div>
          </dl>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" onClick={onConfirm} loading={pending} disabled={pending} data-tour="rcv-confirm-ok">
            {t('actions.confirmReceipt')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
