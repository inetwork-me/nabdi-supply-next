'use client'

import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ActionGroup } from '@/components/nabdi/page-header'
import { isolateLtr } from './use-assistant-fmt'

/**
 * Recommendation card (WAVE2 map 4.2, DS gap 4.D-1: no DS set, composed from Card styling + icon tile + Badge +
 * metric boxes + Buttons). Head (tile · title + meta · type badge), 4 metric boxes, why row, actions pinned to the bottom.
 * `write-off` has no design: destructive tone, Stock write-off wording (gap 4.D-2).
 */
export const TYPE_STYLE = {
  list: { icon: 'shop', tile: 'bg-primary-soft text-primary', badge: 'primary', primaryIcon: 'add' },
  reorder: { icon: 'refresh', tile: 'bg-info-soft text-info', badge: 'info', primaryIcon: 'document-text' },
  'sell-first': { icon: 'timer-1', tile: 'bg-warning-soft text-warning', badge: 'warning', primaryIcon: 'add' },
  'drop-price': { icon: 'discount-shape', tile: 'bg-destructive-soft text-destructive', badge: 'destructive', primaryIcon: 'discount-shape' },
  'write-off': { icon: 'trash', tile: 'bg-destructive-soft text-destructive', badge: 'destructive', primaryIcon: 'trash', primaryVariant: 'destructive' },
}

export const CONFIDENCE_BADGE = { high: 'success', medium: 'warning', low: 'secondary' }

const TINT = { success: 'text-success', destructive: 'text-destructive', warning: 'text-warning-soft-foreground' }

export function ConfidenceBadge({ level, t }) {
  return <Badge variant={CONFIDENCE_BADGE[level] ?? 'secondary'} tone="soft">{t(`confidence.${level}`)}</Badge>
}

function MetricBox({ label, value, tint, children }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg bg-muted px-3 py-2.5">
      <span className="truncate type-caption text-muted-foreground">{label}</span>
      {children ?? <span className={cn('truncate type-label tabular-nums text-foreground', TINT[tint])}><bdi>{value}</bdi></span>}
    </div>
  )
}

/** Meta line parts (joined by « · »). */
export function metaParts(rec, f) {
  const p = rec.product
  const prod = f.name(p)
  const br = f.branchName(rec.branch)
  const batch = rec.batchId ? <bdi key="b" dir="ltr" className="whitespace-nowrap">{rec.batchId}</bdi> : null
  switch (rec.type) {
    case 'list': return [prod, br, batch]
    case 'reorder': return [prod, f.t('meta.inStock', { qty: f.qty(rec.inputs?.stock ?? 0, p) }), br]
    case 'sell-first': return [prod, f.qty(rec.action?.qty, p), br]
    default: return [prod, f.qty(rec.action?.qty, p), br, batch]
  }
}

/** The 4 metric boxes per type, in reading order. */
export function metrics(rec, f) {
  const a = rec.action ?? {}
  const e = rec.effect ?? {}
  const i = rec.inputs ?? {}
  const p = rec.product
  const left = f.daysLeft(rec)
  const profit = (h) => ({ value: f.whole(h, { sign: 'always' }), tint: h < 0 ? 'destructive' : 'success' })
  switch (rec.type) {
    case 'list':
      return [
        { label: f.t('metric.quantity'), value: f.qty(a.qty, p) },
        { label: f.t('metric.price'), value: f.money(a.priceHalalas) },
        { label: f.t('metric.expectedProfit'), ...profit(e.profitHalalas ?? 0) },
      ]
    case 'reorder': {
      const cover = Math.round(i.coverDays ?? 0)
      return [
        { label: f.t('metric.quantity'), value: f.qty(a.qty, p) },
        { label: f.t('metric.expectedCost'), value: f.whole(a.costHalalas) },
        { label: f.t('metric.lastsNow'), value: f.days(cover), tint: cover <= (i.leadTimeDays ?? 0) ? 'destructive' : 'warning' },
      ]
    }
    case 'sell-first':
      return [
        { label: f.t('metric.quantity'), value: f.qty(a.qty, p) },
        { label: f.t('metric.expires'), value: f.t('metric.expiresIn', { days: f.days(left) }), tint: 'warning' },
        { label: f.t('metric.price'), value: f.money(a.priceHalalas) },
      ]
    case 'drop-price':
      return (e.profitHalalas ?? 0) < 0
        ? [
            { label: f.t('metric.newPrice'), value: f.money(a.priceHalalas) },
            { label: f.t('metric.ifSold'), value: f.whole(e.profitHalalas), tint: 'destructive' },
            { label: f.t('metric.ifNotSold'), value: f.whole(-(e.lossIfUnsoldHalalas ?? 0)), tint: 'destructive' },
          ]
        : [
            { label: f.t('metric.newPrice'), value: f.money(a.priceHalalas) },
            { label: f.t('metric.expectedProfit'), ...profit(e.profitHalalas ?? 0) },
            { label: f.t('metric.expires'), value: f.t('metric.expiresIn', { days: f.days(left) }), tint: 'warning' },
          ]
    case 'write-off':
      return [
        { label: f.t('metric.quantity'), value: f.qty(a.qty, p) },
        { label: f.t('metric.lossAtCost'), value: f.whole(-(a.costHalalas ?? 0)), tint: 'destructive' },
        { label: f.t('metric.expires'), value: left != null && left < 0 ? f.expiredAgo(left) : f.t('metric.expired'), tint: 'destructive' },
      ]
    default:
      return []
  }
}

export function RecommendationCard({ rec, f, onPrimary, onEdit, onDismiss, onMath, busy = false, className }) {
  const s = TYPE_STYLE[rec.type] ?? TYPE_STYLE.list
  const t = f.t
  const title = isolateLtr(f.locale === 'ar' ? rec.title?.ar : rec.title?.en)
  return (
    <article
      data-slot="recommendation-card"
      data-tour="assist-card"
      data-type={rec.type}
      aria-labelledby={`rec-${rec.id}-title`}
      className={cn('flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm', className)}
    >
      <div className="flex items-start gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', s.tile)} aria-hidden="true">
          <Icon name={s.icon} size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id={`rec-${rec.id}-title`} className="type-title text-card-foreground">{title}</h3>
          <p className="type-body-sm text-muted-foreground">
            {metaParts(rec, f).filter(Boolean).map((part, k) => <span key={k}>{k > 0 && ' · '}{part}</span>)}
          </p>
        </div>
        <Badge variant={s.badge} tone="soft" className="shrink-0">{t(`badge.${rec.type}`)}</Badge>
      </div>

      <div className="flex gap-2">
        {metrics(rec, f).map((m) => <MetricBox key={m.label} {...m} />)}
        <MetricBox label={t('confidence.label')}>
          <ConfidenceBadge level={rec.confidence} t={t} />
        </MetricBox>
      </div>

      <div className="flex items-start gap-2">
        <Icon name="info-circle" size={16} className="mt-0.5 shrink-0 text-muted-foreground" />
        <p className="type-body-sm text-muted-foreground">{f.whyOf(rec)}</p>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <ActionGroup>
          <Button variant="outline" size="sm" onClick={onDismiss} disabled={busy} data-tour="assist-card-dismiss">
            {t('card.dismiss')}
          </Button>
          <Button variant="outline" size="sm" onClick={onEdit} disabled={busy} data-tour="assist-card-edit">
            <Icon name="edit-2" size={16} />
            {t('card.edit')}
          </Button>
          <Button variant={s.primaryVariant ?? 'default'} size="sm" onClick={onPrimary} loading={busy} data-tour="assist-card-accept">
            {!busy && <Icon name={s.primaryIcon} size={16} />}
            {t(`card.primary.${rec.type}`)}
          </Button>
        </ActionGroup>
        <Button variant="link" size="sm" onClick={onMath} data-tour="assist-see-math">
          {t('card.seeMath')}
        </Button>
      </div>
    </article>
  )
}
