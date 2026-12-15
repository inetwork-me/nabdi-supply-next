'use client'

// Stock document (write-off / adjustment / transfer / added by hand) behind a Movements row: NOT designed. Same lead
// decision as the Receiving receipt/return sheets: a read-only DS Sheet (?doc=<id> on Movements) so «افتح المرجع»
// has a target for every movement. Composed of DS parts only.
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

/** doc = movements stockDocs[id]; f = useStockFormat(branches). */
export function StockDocSheet({ open, onOpenChange, doc, f }) {
  const { t } = f
  const router = useRouter()
  if (!doc) return null
  const moveType = doc.type === 'manual' ? 'receive' : doc.type
  const signed = (q) => (q > 0 ? `+${formatNumber(q)}` : `−${formatNumber(Math.abs(q))}`)
  const transfer = doc.type === 'transfer'
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {t(`movements.doc_proposed.titles.${doc.type in TITLES ? doc.type : 'adjust'}`, { id: `⁦${doc.id}⁩` })}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('movements.doc_proposed.description', { date: f.hijri(doc.at), time: f.time(doc.at) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <SummaryBox
            lines={[
              transfer && doc.fromBranchId && { key: 'from', label: t('movements.doc_proposed.fromBranch'), value: f.branch(doc.fromBranchId) },
              { key: 'b', label: t(transfer ? 'movements.doc_proposed.toBranch' : 'movements.doc_proposed.branch'), value: f.branch(doc.branchId) },
              doc.byName && { key: 'u', label: t('movements.doc_proposed.by'), value: f.pick(doc.byName) },
              doc.type !== 'manual' && { key: 'r', label: t('movements.doc_proposed.reason'), value: doc.reason ? f.pick(doc.reason) : t('movements.doc_proposed.noReason') },
            ].filter(Boolean)}
          >
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('columns.type')}</dt>
              <dd>
                <ToneBadge tone={MOVEMENT_TONE[moveType]}>{t(`movements.types.${moveType}`)}</ToneBadge>
              </dd>
            </div>
          </SummaryBox>
          <div className="flex flex-col gap-1">
            <h3 className="type-label text-foreground">{t('movements.doc_proposed.lines')}</h3>
            <div className="flex flex-col">
              {doc.lines.map((l, i) => (
                <React.Fragment key={`${l.productId}-${l.batchId}`}>
                  {i > 0 && <Separator />}
                  <div className="flex items-center gap-3 py-3">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="type-label-sm text-foreground">{f.pick(l.product?.name)}</span>
                      <span className="type-body-sm text-muted-foreground">
                        {t('movements.doc_proposed.batch', { batch: `⁦${l.batchId}⁩` })}
                      </span>
                    </div>
                    <span className={cn('type-label-sm tabular-nums', l.qty > 0 ? 'text-success' : 'text-destructive')}>
                      <bdi dir="ltr">{signed(l.qty)}</bdi> {f.unit(l.product?.unit, Math.abs(l.qty))}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => router.push(`/stock/products/${encodeURIComponent(l.productId)}`)}>
                      {t('movements.doc_proposed.viewProduct')}
                    </Button>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('movements.doc_proposed.close')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const TITLES = { 'write-off': 1, adjust: 1, transfer: 1, manual: 1 }
