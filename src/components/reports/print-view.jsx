'use client'

// Formal A4 print view of an export (map §3.5 "Formal output", like the Treasury ledger): business header (name, VAT
// no, CR), report name, Hijri period (Gregorian second), branch, generated at; the table and its totals; page numbers
// in the page footer via CSS @page margin boxes («صفحة n من total»). The browser prints it to PDF.
import * as React from 'react'
import { useTranslations, useLocale } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableFooter as TFoot, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionGroup } from '@/components/nabdi/page-header'
import { formatGregorian, formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'
import { exportTable, REPORT_NAME_KEY } from './export-table'

const cssString = (s) => `"${String(s).replace(/["\\]/g, '\\$&')}"`

export function PrintView({ data }) {
  const t = useTranslations('reports')
  const locale = useLocale()
  const sp = useSearchParams()
  const table = exportTable(data, { t, locale, mode: 'print' })
  const reportName = t(`export.reports.${REPORT_NAME_KEY[data.report]}`)
  const ageing = data.report === 'ageing'
  const longDate = (iso) => `${formatHijri(iso, locale)} (${formatGregorian(iso, locale)})`
  // «صفحة {n} من {total}» → CSS content with counter(page) / counter(pages).
  const parts = t('export.page_proposed', { n: '\u0001', total: '\u0002' }).split(/\u0001|\u0002/)
  const pageCss = `@page { size: A4; margin: 16mm 14mm 18mm; @bottom-center { content: ${cssString(parts[0])} counter(page) ${cssString(parts[1] ?? '')} counter(pages) ${cssString(parts[2] ?? '')}; font-size: 9pt; } }`
  const auto = sp.get('auto') === '1'
  React.useEffect(() => {
    if (!auto) return undefined
    const id = setTimeout(() => window.print(), 300)
    return () => clearTimeout(id)
  }, [auto])
  const lastCols = new Set(table.head.map((_, i) => i).slice(-1))

  return (
    <div className="flex flex-col gap-6">
      <style>{pageCss}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <ActionGroup>
          <Button variant="outline" asChild>
            <Link href="/reports" data-tour="rep-print-back">{t('actions.backToReports_proposed')}</Link>
          </Button>
          <Button onClick={() => window.print()} data-tour="rep-print">
            <Icon name="printer" size={16} />
            {t('actions.print_proposed')}
          </Button>
        </ActionGroup>
      </div>
      <article data-testid="print-report" data-tour="rep-print-doc" className="mx-auto flex w-full max-w-[210mm] flex-col gap-6 rounded-xl border border-border bg-card p-8 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-col gap-1 border-b border-border pb-4">
          <h1 className="type-h3 text-foreground">{pick(data.org.name, locale)}</h1>
          <p className="type-body-sm text-muted-foreground">
            <bdi>{t('export.vatNo_proposed', { no: data.org.vatNo })}</bdi>
            {' · '}
            <bdi>{t('export.cr_proposed', { no: data.org.cr })}</bdi>
          </p>
          <h2 className="mt-3 type-title text-foreground">{reportName}</h2>
          <p className="type-body-sm text-foreground">
            {ageing ? t('export.asOf_proposed', { date: longDate(data.generatedAt.date) }) : t('export.periodLine_proposed', { from: longDate(data.window.from), to: longDate(data.window.to) })}
          </p>
          <p className="type-body-sm text-foreground">{t('export.branchLine_proposed', { branch: data.branchName ? pick(data.branchName, locale) : t('filters.allBranches') })}</p>
          <p className="type-caption text-muted-foreground">
            {t('export.generatedAt_proposed', { date: longDate(data.generatedAt.date), time: data.generatedAt.time ?? '' })}
          </p>
        </header>
        <Table className="[&_td]:type-caption [&_th]:type-label-sm">
          <TableHeader>
            <TableRow>
              {table.head.map((h, i) => (
                <TableHead key={i} className={lastCols.has(i) ? 'text-end' : undefined}>
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row, r) => (
              <TableRow key={r} className="break-inside-avoid">
                {row.map((cell, i) => (
                  <TableCell key={i} className={i === 0 ? 'whitespace-normal' : lastCols.has(i) ? 'whitespace-nowrap text-end' : 'whitespace-nowrap'}>
                    <bdi>{cell}</bdi>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
          {table.total && (
            <TFoot>
              <TableRow>
                {table.total.map((cell, i) => (
                  <TableCell key={i} className={lastCols.has(i) ? 'whitespace-nowrap text-end type-label-sm' : 'whitespace-nowrap type-label-sm'}>
                    <bdi>{cell}</bdi>
                  </TableCell>
                ))}
              </TableRow>
            </TFoot>
          )}
        </Table>
      </article>
    </div>
  )
}
