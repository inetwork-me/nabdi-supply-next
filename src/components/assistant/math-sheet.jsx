'use client'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { SummaryBox } from '@/components/supply/summary-box'
import { ltr } from '@/lib/domain/ids'
import { TYPE_STYLE } from './recommendation-card'

/**
 * Math sheet (map 4.3): Sheet size lg (480) at the logical end. Groups of label/value lines, the muted ones in a
 * Summary box. Only the `list` math is designed; the other types follow the same pattern from `rec.inputs` (gap 4.D-3).
 * Without a card (Product analysis, Balanced rows) it shows Your sales / Market / Cover and no footer.
 */
const TINT = { primary: 'text-primary', success: 'text-success', destructive: 'text-destructive', warning: 'text-warning-soft-foreground' }

function Line({ label, value, tint }) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-3">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('text-end type-label tabular-nums text-foreground', TINT[tint])}><bdi>{value}</bdi></dd>
    </div>
  )
}

function Group({ label, lines, boxed }) {
  const items = lines.filter(Boolean)
  if (!items.length) return null
  return (
    <section className="flex flex-col gap-2">
      <h3 className="type-label-sm text-muted-foreground">{label}</h3>
      {boxed ? (
        <SummaryBox>{items.map((l) => <Line key={l.label} {...l} />)}</SummaryBox>
      ) : (
        <dl className="flex flex-col">{items.map((l) => <Line key={l.label} {...l} />)}</dl>
      )}
    </section>
  )
}

function salesGroup(f, src, p) {
  return {
    label: f.t('math.yourSales'),
    lines: [
      { label: f.t('math.daily30'), value: f.qty(src.avgDaily30 ?? 0, p) },
      src.avgDaily90 != null && { label: f.t('math.daily90'), value: f.qty(src.avgDaily90, p) },
      src.trendPct != null && { label: f.t('math.trend'), value: f.signedPct(Math.round(src.trendPct)), tint: src.trendPct >= 0 ? 'success' : 'destructive' },
    ],
  }
}

function marketGroup(f, m, p) {
  if (!m) return null
  return {
    label: f.t('math.market'),
    lines: [
      { label: f.t('math.marketSold'), value: f.qty(m.sold ?? 0, p) },
      { label: f.t('math.marketAvailable'), value: f.qty(m.available ?? 0, p) },
      m.medianHalalas != null && { label: f.t('math.marketMedian'), value: f.money(m.medianHalalas) },
    ],
  }
}

/** Header copy + groups for a card (or a product without a card). */
export function mathContent(f, { rec, row, market }) {
  const t = f.t
  if (!rec) {
    const p = row.product
    const m = market[p.id]
    return {
      title: t('math.titleProduct', { product: f.name(p) }),
      description: t('math.descriptionProduct'),
      groups: [
        salesGroup(f, p, p),
        marketGroup(f, m && { sold: m.sold, available: m.available, medianHalalas: m.medianHalalas }, p),
        { label: t('math.coverMath'), boxed: true, lines: [
          { label: t('math.yourStock'), value: f.qty(row.stock, p) },
          { label: t('math.coverNow'), value: row.coverDays == null ? '—' : f.days(row.coverDays), tint: 'primary' },
          { label: t('math.coverTarget'), value: f.days(row.targetCoverDays) },
        ] },
      ].filter(Boolean),
      note: null,
    }
  }
  const p = rec.product
  const i = rec.inputs ?? {}
  const a = rec.action ?? {}
  const e = rec.effect ?? {}
  const prod = f.name(p)
  const branch = f.branchName(rec.branch)
  const confidence = { label: t('math.confidence'), value: t(`confidence.${rec.confidence}`), tint: rec.confidence === 'high' ? 'success' : rec.confidence === 'medium' ? 'warning' : undefined }
  const note = rec.type === 'list' && rec.confidence === 'high' ? t('math.confidenceNoteHigh') : t(`math.confidenceNote.${rec.confidence}`)
  const sales = salesGroup(f, i, p)
  const left = f.daysLeft(rec)
  switch (rec.type) {
    case 'list':
      return {
        title: t('math.title', { qty: f.qty(a.qty, p) }),
        description: t('math.description', { product: prod, branch }),
        groups: [
          sales,
          marketGroup(f, { sold: i.marketSold, available: i.marketAvailable, medianHalalas: i.marketMedianHalalas }, p),
          { label: t('math.qtyMath'), boxed: true, lines: [
            { label: t('math.yourStock'), value: f.qty(i.stock, p) },
            { label: t('math.minusTarget', { days: f.num(i.targetCoverDays, 0), daily: f.num(i.avgDaily30) }), value: f.qty(i.targetQty, p) },
            { label: t('math.minusSafety', { days: f.days(i.safetyStockDays) }), value: f.qty(i.safetyQty, p) },
            { label: t('math.surplus'), value: f.qty(i.surplus, p), tint: 'primary' },
            { label: t('math.suggestedQty', { carton: f.qty(i.cartonSize, p) }), value: f.qty(a.qty, p), tint: 'primary' },
          ] },
          { label: t('math.priceMath'), boxed: true, lines: [
            { label: t('math.batchCost'), value: f.money(i.batchCostHalalas) },
            { label: t('math.floor', { pct: f.pct(i.minMarginPct) }), value: f.money(i.floorHalalas) },
            i.ceilingHalalas != null && { label: t('math.ceiling'), value: f.money(i.ceilingHalalas) },
            { label: t('math.suggestedPrice'), value: f.money(a.priceHalalas), tint: 'primary' },
          ] },
          { label: t('math.result'), lines: [
            { label: t('math.expectedProfit'), value: f.whole(e.profitHalalas ?? 0, { sign: 'always' }), tint: (e.profitHalalas ?? 0) < 0 ? 'destructive' : 'success' },
            confidence,
          ] },
        ].filter(Boolean),
        note,
      }
    case 'reorder': {
      const needDays = (i.targetCoverDays ?? 0) + (i.leadTimeDays ?? 0) + (i.safetyStockDays ?? 0)
      return {
        title: t('math.title', { qty: f.qty(a.qty, p) }),
        description: t('math.descriptionReorder', { product: prod, branch }),
        groups: [
          sales,
          { label: t('math.qtyMath'), boxed: true, lines: [
            { label: t('math.coverNow'), value: f.days(i.coverDays ?? 0), tint: 'destructive' },
            { label: t('math.need', { days: f.days(needDays), daily: f.num(i.avgDaily30) }), value: f.qty(needDays * (i.avgDaily30 ?? 0), p) },
            { label: t('math.minusStock'), value: f.qty(i.stock ?? 0, p) },
            i.onOrder ? { label: t('math.minusOnOrder'), value: f.qty(i.onOrder, p) } : null,
            i.needQty != null && { label: t('math.shortage'), value: f.qty(i.needQty, p), tint: 'primary' },
            { label: t('math.suggestedQty', { carton: f.qty(i.cartonSize, p) }), value: f.qty(a.qty, p), tint: 'primary' },
          ] },
          a.priceHalalas != null && { label: t('math.priceMath'), boxed: true, lines: [
            { label: t('math.lastBuyPrice'), value: f.money(a.priceHalalas) },
            { label: t('metric.expectedCost'), value: f.money(a.costHalalas), tint: 'primary' },
          ] },
          { label: t('math.result'), lines: [
            { label: t('math.protectedProfit'), value: f.whole(e.profitHalalas ?? 0, { sign: 'always' }), tint: 'success' },
            confidence,
          ] },
        ].filter(Boolean),
        note,
      }
    }
    case 'sell-first':
    case 'drop-price': {
      const batchLines = [
        { label: t('math.expiresIn'), value: t('metric.expiresIn', { days: f.days(left) }), tint: 'warning' },
        { label: t('math.yourStock'), value: f.qty(i.qty ?? a.qty, p) },
        i.aheadQty ? { label: t('math.aheadQty'), value: f.qty(i.aheadQty, p) } : null,
        { label: t('math.sellableBefore'), value: f.qty(i.sellableBeforeExpiry ?? 0, p) },
        { label: t('math.leftover'), value: f.qty(i.leftover ?? 0, p), tint: (i.leftover ?? 0) > 0 ? 'destructive' : 'primary' },
        i.laterBatchId && { label: t('math.newerBatch'), value: ltr(i.laterBatchId) },
      ]
      if (rec.type === 'sell-first') {
        return {
          title: t('math.titleSellFirst'),
          description: t('math.descriptionSellFirst', { batch: ltr(rec.batchId), product: prod, branch }),
          groups: [
            sales,
            { label: t('math.batchMath'), boxed: true, lines: batchLines },
            { label: t('math.priceMath'), boxed: true, lines: [
              { label: t('math.batchCost'), value: f.money(i.batchCostHalalas) },
              { label: t('math.sellPrice'), value: f.money(a.priceHalalas), tint: 'primary' },
            ] },
            { label: t('math.result'), lines: [
              { label: t('math.expectedProfit'), value: f.whole(e.profitHalalas ?? 0, { sign: 'always' }), tint: 'success' },
              e.lossIfUnsoldHalalas ? { label: t('metric.ifNotSold'), value: f.whole(-e.lossIfUnsoldHalalas), tint: 'destructive' } : null,
              confidence,
            ] },
          ],
          note,
        }
      }
      return {
        title: t('math.titleDrop', { pct: f.pct(a.discountPct) }),
        description: t('math.descriptionDrop', { batch: ltr(rec.batchId), product: prod, branch }),
        groups: [
          sales,
          { label: t('math.batchMath'), boxed: true, lines: batchLines },
          { label: t('math.priceMath'), boxed: true, lines: [
            { label: t('math.currentPrice'), value: f.money(i.batchPriceHalalas) },
            { label: t('math.discount', { pct: f.pct(a.discountPct) }), value: f.money((i.batchPriceHalalas ?? 0) - (a.priceHalalas ?? 0)) },
            { label: t('math.newPrice'), value: f.money(a.priceHalalas), tint: 'primary' },
            { label: t('math.batchCost'), value: f.money(i.batchCostHalalas) },
          ] },
          { label: t('math.result'), lines: [
            { label: t('metric.ifSold'), value: f.whole(e.profitHalalas ?? 0, { sign: 'always' }), tint: (e.profitHalalas ?? 0) < 0 ? 'destructive' : 'success' },
            { label: t('metric.ifNotSold'), value: f.whole(-(e.lossIfUnsoldHalalas ?? 0)), tint: 'destructive' },
            confidence,
          ] },
        ],
        note,
      }
    }
    case 'write-off':
      return {
        title: t('math.titleWriteOff'),
        description: t('math.descriptionWriteOff', { batch: ltr(rec.batchId), product: prod, branch }),
        groups: [
          { label: t('math.batchMath'), boxed: true, lines: [
            { label: t('math.expiredSince'), value: left != null && left < 0 ? f.expiredAgo(left) : t('metric.expired'), tint: 'destructive' },
            { label: t('math.qtyLeft'), value: f.qty(a.qty, p) },
            { label: t('math.unitCost'), value: f.money(i.batchCostHalalas) },
            { label: t('metric.lossAtCost'), value: f.whole(-(a.costHalalas ?? 0)), tint: 'destructive' },
          ] },
          { label: t('math.result'), lines: [confidence] },
        ],
        note,
      }
    default:
      return { title: '', description: '', groups: [], note: null }
  }
}

export function MathSheet({ open, onOpenChange, rec, row, market = {}, f, onEdit, onPrimary, readOnly = false, busy = false }) {
  const content = rec || row ? mathContent(f, { rec, row, market }) : null
  const s = rec ? TYPE_STYLE[rec.type] : null
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="lg" closeLabel={f.t('math.close')} className="gap-0">
        {content && (
          <>
            <SheetHeader>
              <SheetTitle>{content.title}</SheetTitle>
              <SheetDescription>{content.description}</SheetDescription>
            </SheetHeader>
            <SheetBody className="gap-5">
              {content.groups.map((g) => <Group key={g.label} {...g} />)}
              {content.note && <p className="type-caption text-muted-foreground">{content.note}</p>}
            </SheetBody>
            {rec && !readOnly && rec.status === 'open' && (
              <SheetFooter>
                <Button variant="outline" onClick={onEdit} disabled={busy}>
                  {f.t('math.edit')}
                </Button>
                <Button variant={s?.primaryVariant ?? 'default'} onClick={onPrimary} loading={busy}>
                  {f.t(`card.primary.${rec.type}`)}
                </Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
