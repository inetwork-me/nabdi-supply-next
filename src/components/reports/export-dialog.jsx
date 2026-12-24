'use client'

// Export dialog (Figma 131:3260 / 768 132:7935; map §3.5). Dialog 560 (Figma; DS default 512) from 768 up, Bottom Sheet
// below. Report Select · Format Radio Cards (equal heights) · From / To Hijri Date Fields · Branch · Cancel / Export.
// Excel = CSV with a UTF-8 BOM, downloaded; PDF = the formal print view in a new tab. Exported toast (131:3499).
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { DateField } from '@/components/nabdi/date-field'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { notify } from '@/components/nabdi/notify'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { EXPORT_REPORTS } from '@/lib/domain/reports-view'
import { downloadBlob } from './use-reports'

const REPORT_KEY = { pnlProduct: 'pnlProduct', pnlBatch: 'pnlBatch_proposed', pnlMonth: 'pnlMonth_proposed', ageing: 'ageing_proposed', expiry: 'expiry_proposed' }

/** The export URL (also used by the print view's «افتحه»). */
export function exportUrl({ report, format, from, to, branch, locale }) {
  const p = new URLSearchParams({ report, format, from, to, locale })
  if (branch && branch !== 'all') p.set('branch', branch)
  return `/api/export/reports?${p}`
}

export function ExportDialog({ open, onOpenChange, defaults, branches, today, f }) {
  const { t } = f
  const [report, setReport] = React.useState(defaults.report)
  const [format, setFormat] = React.useState('pdf')
  const [from, setFrom] = React.useState(defaults.from)
  const [to, setTo] = React.useState(defaults.to)
  const [branch, setBranch] = React.useState(defaults.branch)
  const [pending, setPending] = React.useState(false)
  const key = JSON.stringify(defaults)
  const [seen, setSeen] = React.useState(open ? key : null)
  if (open && seen !== key) {
    setSeen(key)
    setReport(defaults.report)
    setFrom(defaults.from)
    setTo(defaults.to)
    setBranch(defaults.branch)
  }
  if (!open && seen !== null) setSeen(null)
  const error = from && to && to < from ? t('errors.periodInvalid') : to && to > today ? t('errors.periodInFuture') : null

  const submit = async () => {
    setPending(true)
    try {
      const url = exportUrl({ report, format: format === 'pdf' ? 'pdf' : 'csv', from, to, branch, locale: f.locale })
      if (format === 'pdf') {
        const res = await fetch(`${url}&meta=1`)
        if (!res.ok) throw new Error(String(res.status))
        const { pages, printUrl } = await res.json()
        window.open(printUrl, '_blank', 'noopener')
        notify.success(t('toasts.exportedTitle'), {
          description: t('toasts.exportedBody', { pages }),
          action: { label: t('actions.open'), onClick: () => window.open(printUrl, '_blank', 'noopener') },
        })
      } else {
        const res = await fetch(url)
        if (!res.ok) throw new Error(String(res.status))
        const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'report.csv'
        const blob = await res.blob()
        downloadBlob(blob, name)
        notify.success(t('toasts.exportedTitle'), {
          description: t('toasts.exportedExcel_proposed'),
          action: { label: t('actions.open'), onClick: () => downloadBlob(blob, name) },
        })
      }
      onOpenChange(false)
    } catch {
      notify.error(t('toasts.failed_proposed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent className="md:max-w-[min(560px,calc(100%-2rem))]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('export.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('export.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field>
            <FieldLabel htmlFor="rx-report">
              {t('export.report')}
              <span aria-hidden="true" className="text-destructive">*</span>
            </FieldLabel>
            <ResponsiveSelect
              id="rx-report" data-tour="rep-export-report" title={t('export.report')} aria-label={t('export.report')} value={report} onValueChange={setReport}
              options={EXPORT_REPORTS.map((r) => ({ value: r, label: t(`export.reports.${REPORT_KEY[r]}`) }))}
            />
          </Field>
          <fieldset className="flex flex-col gap-2" data-tour="rep-export-format">
            <legend className="sr-only">{t('export.formatLegend_proposed')}</legend>
            <RadioGroup value={format} onValueChange={setFormat} aria-label={t('export.formatLegend_proposed')} className="grid-cols-1 items-stretch sm:grid-cols-2">
              <RadioCard value="pdf" data-tour="rep-export-pdf" icon="document-text" title={t('export.pdf')} description={t('export.pdfHint')} className="h-full" />
              <RadioCard value="excel" icon="grid-1" title={t('export.excel')} description={t('export.excelHint')} className="h-full" />
            </RadioGroup>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2" data-tour="rep-export-dates">
            <Field>
              <FieldLabel htmlFor="rx-from">
                {t('export.from')}
                <span aria-hidden="true" className="text-destructive">*</span>
              </FieldLabel>
              <DateField id="rx-from" value={from} onChange={setFrom} today={today} maxDate={today} aria-label={t('export.from')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="rx-to">
                {t('export.to')}
                <span aria-hidden="true" className="text-destructive">*</span>
              </FieldLabel>
              <DateField id="rx-to" value={to} onChange={setTo} today={today} minDate={from} maxDate={today} invalid={!!error} aria-label={t('export.to')} />
            </Field>
          </div>
          {error && (
            <p role="alert" className="type-body-sm text-destructive">
              {error}
            </p>
          )}
          <Field>
            <FieldLabel htmlFor="rx-branch">{t('export.branch')}</FieldLabel>
            <ResponsiveSelect
              id="rx-branch" data-tour="rep-export-branch" title={t('export.branch')} aria-label={t('export.branch')} value={branch} onValueChange={setBranch}
              options={[{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
            />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" onClick={submit} data-tour="rep-export-submit" loading={pending} disabled={pending || !from || !to || !!error}>
            {t('actions.exportSubmit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
