'use client'

// Stock › Upload Excel (v1.3 gaps, brief §5.3 / map §5.3; Figma 208:25149 … 209:31658, EN 212:34974 … 212:52551).
// A clone of the Write-off dialog shell (720 wide ≥ md, Bottom Sheet below). Steps:
//   pick → reading (File Row Uploading, primary Loading) → check (some errors · all fine · nothing importable)
//   or fileError (wrong type / over 5 MB / unreadable) or mismatch (missing columns).
// The file is read in the browser only (.csv → parseCsv, .xlsx → read-excel-file); the Check step and the
// POST /api/actions/stock/import route share validateImport(). Import → toast → Movements.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { postAction } from '@/lib/client/api'
import { useMediaQuery } from '@/hooks/use-media-query'
import { COLUMN_TITLES, latinDigits, parseCsv, parseNumber, sheetToRows, validateImport } from '@/lib/domain/stock-import'
import { formatNumber } from '@/lib/format'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { FileRow, FileUpload, SHEET_TYPES, useFileSize } from '@/components/nabdi/file-upload'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { downloadErrorRows, downloadTemplate } from './import-files'

export function ImportDialog({ open, onOpenChange, form }) {
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="lg" className="md:max-w-[min(720px,calc(100%-4rem))]">
        {open && form && <ImportFlow form={form} onClose={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const PICK = { step: 'pick' }
const isCsv = (meta) => /\.csv$/i.test(meta?.name ?? '') || meta?.type === 'text/csv'
const filled = (row) => (row ?? []).some((c) => c != null && String(c).trim() !== '')

/** FileReader with real progress events (0–1). Resolves text (CSV, UTF-8) or an ArrayBuffer (.xlsx). */
function readFile(file, asText, onProgress, readerRef) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    readerRef.current = reader
    reader.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total)
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.onabort = () => reject(new Error('abort'))
    if (asText) reader.readAsText(file, 'UTF-8')
    else reader.readAsArrayBuffer(file)
  })
}

function ImportFlow({ form, onClose }) {
  const t = useTranslations('stock.import')
  const tc = useTranslations('common')
  const locale = useLocale()
  const lang = locale === 'ar' ? 'ar' : 'en'
  const router = useRouter()
  const mobile = useResponsiveDialogIsMobile()
  const wide = useMediaQuery('(min-width: 1024px)')
  const fmtSize = useFileSize()
  const n = (v) => formatNumber(v)
  const [s, setS] = React.useState(PICK)
  const [pickKey, setPickKey] = React.useState(0)
  const [pending, setPending] = React.useState(false)
  const token = React.useRef(0)
  const readerRef = React.useRef(null)
  const zoneRef = React.useRef(null)

  React.useEffect(() => () => {
    token.current++
    readerRef.current?.abort?.()
  }, [])

  const reset = () => {
    token.current++
    if (readerRef.current?.readyState === 1) readerRef.current.abort()
    setPickKey((k) => k + 1)
    setS(PICK)
  }

  const start = async (meta) => {
    if (!meta?.file) return
    const id = ++token.current
    const file = { name: meta.name, size: meta.size, type: meta.type }
    setS({ step: 'reading', file, progress: 0 })
    try {
      const csv = isCsv(meta)
      const content = await readFile(
        meta.file,
        csv,
        (p) => token.current === id && setS((prev) => (prev.step === 'reading' ? { ...prev, progress: Math.round(p * 90) } : prev)),
        readerRef,
      )
      if (token.current !== id) return
      setS((prev) => (prev.step === 'reading' ? { ...prev, progress: 95 } : prev))
      let data
      if (csv) data = parseCsv(content)
      else {
        const { readSheet } = await import('read-excel-file/browser')
        data = await readSheet(content)
      }
      if (token.current !== id) return
      const rowCount = (data ?? []).slice(1).filter(filled).length
      const { rows, missing } = sheetToRows(data ?? [])
      if (missing.length) {
        setS({ step: 'mismatch', file, rowCount, missing })
        return
      }
      const result = validateImport(rows, {
        products: form.productsFull ?? [],
        branches: form.importBranches ?? [],
        batches: form.batchKeys ?? [],
        today: form.today,
      })
      setS({ step: 'check', file, rowCount, rows, result })
    } catch {
      if (token.current === id) setS({ step: 'fileError', file, reason: 'read' })
    }
  }

  const reject = (reason, meta) => setS({ step: 'fileError', file: { name: meta?.name, size: meta?.size, type: meta?.type }, reason })
  const repick = () => zoneRef.current?.querySelector('input[type=file]')?.click()

  const reasonText = (r) => (t.has(`reasons.${r}`) ? t(`reasons.${r}`) : r)

  const doImport = async (result) => {
    const okRows = new Set(result.rows.filter((r) => r.ok).map((r) => r.row))
    const rows = s.rows
      .filter((r) => okRows.has(r.row))
      .map(({ row, code, batchNo, branch, qty, unitCost, sellingPrice, expiry }) => ({ row, code, batchNo, branch, qty, unitCost, sellingPrice, expiry }))
    setPending(true)
    try {
      const res = await postAction('/api/actions/stock/import', { fileName: s.file.name, rows })
      const count = res.imported ?? rows.length
      notify.success(t('doneTitle', { count, n: n(count) }), {
        description: t('doneDescription', { file: `\u2066${s.file.name}\u2069` }),
      })
      onClose()
      router.push('/stock/movements')
      router.refresh()
    } catch (err) {
      const msg = err.code === 'nothingToImport' ? t('none.title') : tc.has(`errors.${err.code}`) ? tc(`errors.${err.code}`) : tc('errors.server')
      notify.error(msg)
    } finally {
      setPending(false)
    }
  }

  const downloadErrors = () =>
    downloadErrorRows(s.result, { fileName: s.file.name, locale: lang, reasonText, reasonTitle: t('errorFile.reasonColumn') }).catch(() =>
      notify.error(tc('errors.server')),
    )
  const getTemplate = () => downloadTemplate({ locale: lang, form }).catch(() => notify.error(tc('errors.server')))

  // ── pieces ──
  const xlBtn = mobile ? 'xl' : undefined
  const smOutline = 'max-md:h-11'

  const templateCard = (
    <div className="flex items-center gap-3 rounded-lg bg-muted px-4 py-3" data-tour="stock-import-template">
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon name="document-download" size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="type-label text-foreground">{t('template.title')}</p>
        <p className="type-body-sm text-muted-foreground">
          {t.rich('template.file', { file: (c) => <bdi dir="ltr" className="break-words">{c}</bdi> })}
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" className={cn('shrink-0', smOutline)} onClick={getTemplate}>
        <Icon name="document-download" size={16} />
        {t('template.download')}
      </Button>
    </div>
  )

  const columnsNote = (
    <div className="flex flex-col gap-1.5 type-body-sm">
      <p className="type-label-sm text-foreground">{t('columns.title')}</p>
      <p className="text-muted-foreground">{t('columns.list')}</p>
      <p className="text-muted-foreground">{t('columns.rule')}</p>
    </div>
  )

  const fileErrorText = s.step === 'fileError' ? t(`errors.${s.reason}`) : undefined
  const dropzone = (
    <div ref={zoneRef} data-tour="stock-import-drop">
      <FileUpload
        key={pickKey}
        variant={mobile ? 'button' : 'dropzone'}
        size={mobile ? 'xl' : 'md'}
        types={SHEET_TYPES}
        title={t('drop.title')}
        hint={t('drop.hint')}
        label={t('drop.pick')}
        error={fileErrorText}
        onChange={(meta) => meta && start(meta)}
        onReject={reject}
      />
    </div>
  )

  const doneRow = (
    <FileRow
      file={s.file}
      state="uploaded"
      size={mobile ? 'xl' : 'md'}
      detail={
        s.file && (
          <bdi>
            {t('row.done', { count: s.rowCount ?? 0, n: n(s.rowCount ?? 0), size: fmtSize(s.file.size) })}
          </bdi>
        )
      }
      onRemove={reset}
    />
  )

  const uploadAnother = (variant) => (
    <Button key="another" type="button" variant={variant} size={xlBtn} onClick={reset} data-tour="stock-import-another">
      <Icon name="document-upload" size={mobile ? 20 : 16} />
      {t('uploadAnother')}
    </Button>
  )
  const cancel = (
    <Button key="cancel" type="button" variant="outline" size={xlBtn} onClick={onClose}>
      {t('cancel')}
    </Button>
  )

  let description = t('step1')
  let body
  let footer

  if (s.step === 'pick' || s.step === 'reading' || s.step === 'fileError') {
    const reading = s.step === 'reading'
    body = (
      <>
        {templateCard}
        {reading ? (
          <FileRow
            file={s.file}
            state="uploading"
            progress={s.progress}
            size={mobile ? 'xl' : 'md'}
            statusText={t('row.reading', { pct: s.progress, size: fmtSize(s.file.size) })}
            onCancel={reset}
          />
        ) : (
          dropzone
        )}
        {s.step === 'fileError' && (
          <FileRow
            file={s.file}
            state="error"
            size={mobile ? 'xl' : 'md'}
            errorText={
              s.reason === 'type' ? t('row.typeError') : s.reason === 'size' ? t('row.sizeError', { size: fmtSize(s.file.size) }) : t('row.readError')
            }
            onRetry={repick}
            onRemove={reset}
          />
        )}
        {columnsNote}
      </>
    )
    footer = [
      cancel,
      <Button key="check" type="button" size={xlBtn} disabled loading={reading}>
        {reading ? t('checking') : t('check')}
      </Button>,
    ]
  } else if (s.step === 'mismatch') {
    description = t('step1Short')
    const titles = COLUMN_TITLES[lang]
    const list = new Intl.ListFormat(lang, { type: 'conjunction' }).format(s.missing.map((k) => titles[k]))
    body = (
      <>
        {doneRow}
        <Alert variant="destructive" live>
          <AlertTitle>{t('mismatch.title')}</AlertTitle>
          <AlertDescription>{t('mismatch.body', { count: s.missing.length, n: n(s.missing.length), list })}</AlertDescription>
        </Alert>
        {templateCard}
        {columnsNote}
      </>
    )
    footer = [cancel, uploadAnother('default')]
  } else {
    description = t('step2')
    const r = s.result
    const kind = r.ready === 0 ? 'none' : r.errors === 0 ? 'fine' : 'some'
    const errRows = r.rows.filter((x) => !x.ok)
    const limit = kind === 'none' ? 4 : wide ? 7 : 5
    const list = new Intl.ListFormat(lang, { type: 'conjunction' }).format(
      r.topReasons.slice(0, 2).map(({ reason, count }) => t('none.reasonCount', { reason: t(`reasonsShort.${reason}`), count, n: n(count) })),
    )
    body = (
      <>
        {doneRow}
        <div className="grid auto-rows-fr grid-cols-2 gap-3 md:grid-cols-4" data-tour="stock-import-summary">
          <Stat value={r.ready} tone="text-success" label={t('stats.ready')} />
          <Stat value={r.errors} tone="text-destructive" label={t('stats.errors')} />
          <Stat value={r.newBatches} tone="text-foreground" label={t('stats.newBatches')} />
          <Stat value={r.missingProducts} tone="text-warning" label={t('stats.notFound')} />
        </div>
        {kind === 'fine' && (
          <Alert variant="success">
            <AlertTitle>{t('allFine.title')}</AlertTitle>
            <AlertDescription>
              {t('allFine.body', {
                newBatches: t('allFine.newBatches', { count: r.newBatches, n: n(r.newBatches) }),
                topUps: r.toppedUp ? t('allFine.topUps', { count: r.toppedUp, n: n(r.toppedUp) }) : '',
              })}
            </AlertDescription>
          </Alert>
        )}
        {kind === 'none' && (
          <Alert variant="destructive" live>
            <AlertTitle>{t('none.title')}</AlertTitle>
            {r.topReasons.length > 0 && <AlertDescription>{t('none.body', { list })}</AlertDescription>}
          </Alert>
        )}
        {errRows.length > 0 && (
          <ErrorRows
            rows={errRows}
            limit={limit}
            title={t('errorList.title')}
            download={t('errorList.download')}
            onDownload={downloadErrors}
            badge={(row) => t('errorList.row', { n: n(row) })}
            reason={reasonText}
            more={(count) => t('errorList.more', { count, n: n(count) })}
            buttonClass={smOutline}
          />
        )}
        {kind === 'some' && (
          <p className="type-body-sm text-muted-foreground">
            {t('someErrors.note')}
            {r.toppedUp > 0 && <> {t('someErrors.topUps', { count: r.toppedUp, n: n(r.toppedUp) })}</>}
          </p>
        )}
      </>
    )
    footer =
      kind === 'none'
        ? [cancel, uploadAnother('default')]
        : [
            uploadAnother('outline'),
            <Button key="import" type="button" size={xlBtn} loading={pending} disabled={pending} onClick={() => doImport(r)} data-tour="stock-import-submit">
              {kind === 'fine' ? t('importAll', { count: r.ready, n: n(r.ready) }) : t('importGood', { n: n(r.ready) })}
            </Button>,
          ]
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="*:shrink-0">{body}</ResponsiveDialogBody>
      <ResponsiveDialogFooter>{footer}</ResponsiveDialogFooter>
    </div>
  )
}

/** Summary tile (Figma «Stat / …»): number over label; the number keeps its tone only when > 0. */
function Stat({ value, tone, label }) {
  return (
    <div className="flex h-full flex-col gap-1 rounded-lg border border-border bg-card px-4 py-3">
      <p className={cn('type-h3 tabular-nums', value > 0 ? tone : 'text-foreground')}>
        <bdi>{formatNumber(value)}</bdi>
      </p>
      <p className="type-body-sm text-muted-foreground">{label}</p>
    </div>
  )
}

const money = (v) => {
  const x = parseNumber(v)
  return Number.isFinite(x) ? x.toFixed(2) : latinDigits(v)
}

/** The bad value as written in the file (Latin digits, LTR). Price below cost shows «price / cost». */
function badValue(r) {
  if (r.reason === 'priceBelowCost') return `${money(r.sellingPrice)} / ${money(r.unitCost)}`
  return r.value == null ? '' : latinDigits(r.value)
}

function ErrorRows({ rows, limit, title, download, onDownload, badge, reason, more, buttonClass }) {
  const shown = rows.slice(0, limit)
  const rest = rows.length - shown.length
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card" data-tour="stock-import-errors">
      <div className="flex flex-wrap items-center gap-3 bg-muted px-4 py-2.5">
        <h3 className="min-w-0 flex-1 type-label text-foreground">{title}</h3>
        <Button type="button" variant="outline" size="sm" className={buttonClass} onClick={onDownload} data-tour="stock-import-download-errors">
          <Icon name="document-download" size={16} />
          {download}
        </Button>
      </div>
      <ul>
        {shown.map((r) => (
          <li key={r.row}>
            <Separator />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
              <Badge variant="destructive" tone="soft" className="shrink-0">
                <bdi>{badge(r.row)}</bdi>
              </Badge>
              <span className="min-w-0 flex-1 type-body-sm text-foreground">{reason(r.reason)}</span>
              {badValue(r) !== '' && (
                <bdi dir="ltr" className="max-w-full truncate type-body-sm text-muted-foreground">
                  {badValue(r)}
                </bdi>
              )}
            </div>
          </li>
        ))}
        {rest > 0 && (
          <li>
            <Separator />
            <p className="px-4 py-2.5 type-body-sm text-muted-foreground">{more(rest)}</p>
          </li>
        )}
      </ul>
    </section>
  )
}
