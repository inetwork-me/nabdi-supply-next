'use client'

// Stock document (write-off / adjustment / transfer / added by hand) behind a Movements row: read-only DS Sheet
// (?doc=<id> on Movements). Figma v1.3 Wave 3: WO 215:44879 · ADJ 215:45161 · TR 215:45437 · IMP 215:45719
// (EN 219:52068 / 219:54472 / 219:56662 / 219:58858). Composed of DS parts only.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { MOVEMENT_TONE } from './use-stock'
import { ToneBadge } from './stock-table'

/** doc = movements stockDocs[id]; f = useStockFormat(branches). Figma v1.3 Wave 3 (map §5.4). */
export function StockDocSheet({ open, onOpenChange, doc, f }) {
  const { t } = f
  const router = useRouter()
  if (!doc) return null
  // Manual / Excel-import documents read «إضافة يدوية» (Info); their stored movements stay `receive`.
  const moveType = doc.type
  const signed = (q) => (q > 0 ? `+${formatNumber(q)}` : `−${formatNumber(Math.abs(q))}`)
  const transfer = doc.type === 'transfer'
  const branchIds = doc.branchIds?.length ? doc.branchIds : [doc.branchId]
  const multiBranch = branchIds.length > 1
  // Summary order per Figma: type first, then branch(es), recorded by, reason (none on manual docs).
  const rows = [
    { key: 'type', label: t('columns.type'), value: <ToneBadge tone={MOVEMENT_TONE[moveType]}>{t(`movements.types.${moveType}`)}</ToneBadge> },
    transfer && doc.fromBranchId && { key: 'from', label: t('movements.doc_proposed.fromBranch'), value: f.branch(doc.fromBranchId) },
    {
      key: 'b',
      label: t(transfer ? 'movements.doc_proposed.toBranch' : 'movements.doc_proposed.branch'),
      value: transfer ? f.branch(doc.branchId) : branchIds.map((id) => f.branch(id)).join(' · '),
    },
    doc.byName && { key: 'u', label: t('movements.doc_proposed.by'), value: f.pick(doc.byName) },
    doc.type !== 'manual' && { key: 'r', label: t('movements.doc_proposed.reason'), value: doc.reason ? f.pick(doc.reason) : t('movements.doc_proposed.noReason') },
  ].filter(Boolean)
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {t(`movements.doc_proposed.titles.${doc.type in TITLES ? doc.type : 'adjust'}`, { id: `\u2066${doc.id}\u2069` })}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('movements.doc_proposed.description', { date: f.hijri(doc.at), time: f.time(doc.at) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="stock-doc-body">
          {/* SummaryBox container; rows composed here because Figma uses Label sm values and a Badge row first. */}
          <SummaryBox>
            {rows.map((r) => (
              <div key={r.key} className="flex items-center justify-between gap-4">
                <dt className="type-body-sm shrink-0 text-muted-foreground">{r.label}</dt>
                <dd className="type-label-sm min-w-0 text-end text-foreground">{r.key === 'type' ? r.value : <bdi>{r.value}</bdi>}</dd>
              </div>
            ))}
          </SummaryBox>
          <div className="flex flex-col gap-2">
            <h3 className="type-label text-foreground">{t('movements.doc_proposed.lines')}</h3>
            <div className="flex flex-col rounded-xl border border-border bg-card px-4">
              {doc.lines.map((l, i) => (
                <React.Fragment key={`${l.productId}-${l.batchId}-${l.branchId ?? ''}`}>
                  {i > 0 && <Separator />}
                  <div className="flex items-center gap-3 py-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="type-label-sm text-foreground">{f.pick(l.product?.name)}</span>
                      <span className="type-body-sm text-muted-foreground">
                        {t('movements.doc_proposed.batch', { batch: `\u2066${l.batchId}\u2069` })}
                      </span>
                      {multiBranch && l.branchId && <span className="type-body-sm text-muted-foreground">{f.branch(l.branchId)}</span>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className={cn('type-label-sm whitespace-nowrap tabular-nums', l.qty > 0 ? 'text-success' : 'text-destructive')}>
                        <bdi dir="ltr">{signed(l.qty)}</bdi> {f.unit(l.product?.unit, Math.abs(l.qty))}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => router.push(`/stock/products/${encodeURIComponent(l.productId)}`)}>
                        {t('movements.doc_proposed.viewProduct')}
                      </Button>
                    </div>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </ResponsiveDialogBody>
        {/* One Outline «سكّر» at the end side (not full width) on the desktop sheet. */}
        <ResponsiveDialogFooter className="*:flex-none">
          <Button variant="outline" onClick={() => onOpenChange(false)} data-tour="stock-doc-close">{t('movements.doc_proposed.close')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const TITLES = { 'write-off': 1, adjust: 1, transfer: 1, manual: 1 }
