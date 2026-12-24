'use client'

// Small My listings pieces composed from DS parts (map §3.D): status badge, row ⋯ menu, table footer, filtered-empty
// block, key-value line and the stats row (same on all three tabs).
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { StatCard } from '@/components/nabdi/stat-card'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { BADGE_TONE } from '@/lib/domain/listings-view'

/** Badge Soft for a listing display status (gold only for the near-expiry deal). */
export function ListingBadge({ status }) {
  const t = useTranslations('listings.status')
  return (
    <Badge variant={BADGE_TONE[status] ?? 'secondary'} tone="soft">
      {t(status)}
    </Badge>
  )
}

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items, tour }) {
  const t = useTranslations('listings.actions')
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${t('more')} · ${title}`} data-tour={tour}>
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}

/** Footer: results text at the start, Pagination at the end (only with more than one page). */
export function TableFooter({ text, page, pages, hrefFor }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      {pages > 1 && <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={(p) => hrefFor({ page: p })} linkAs={Link} />}
    </div>
  )
}

/** Empty tab / no filter match (not designed: `_proposed` titles). */
export function NoRows({ title, onClear }) {
  const t = useTranslations('listings.actions')
  return (
    <Empty
      icon="search-normal-1"
      title={title}
      action={
        onClear && (
          <Button variant="outline" onClick={onClear}>
            <Icon name="refresh" size={16} />
            {t('clearFilters')}
          </Button>
        )
      }
    />
  )
}

/** Key-value line inside a <dl> (label Body sm muted at the start, value Label at the end). */
export function KeyValue({ label, value, tone, emphasis = false, className }) {
  return (
    <div className={cn('flex min-h-7 items-baseline justify-between gap-3', className)}>
      <dt className="min-w-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'shrink-0 text-end tabular-nums',
          emphasis ? 'type-title' : 'type-label',
          tone === 'loss' ? 'text-destructive' : tone === 'profit' ? 'text-success' : 'text-foreground',
        )}
      >
        <bdi>{value}</bdi>
      </dd>
    </div>
  )
}

/** Stats row (map §3.0): listed value · sales 30 days · profit · views. 4 columns at 1440, 2 at 768. */
export function ListingStats({ k, f }) {
  const { t } = f
  const s = k.sales
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="lst-stats">
      <StatCard
        label={t('kpi.listedValue')} icon="shop" value={f.money(k.listedValueHalalas)}
        delta={k.activeCount ? t('kpi.listingsBadge', { count: k.activeCount }) : undefined} tone="secondary"
        caption={t('kpi.activeCount', { count: k.activeCount })}
      />
      <StatCard
        label={t('kpi.sales30')} icon="money" value={f.money(s.net)}
        delta={s.deltaPct == null ? undefined : f.signedPct(s.deltaPct)} tone={s.deltaPct == null ? 'secondary' : s.deltaPct >= 0 ? 'success' : 'destructive'}
        caption={t('kpi.vsPrev')}
      />
      <StatCard
        label={t('kpi.profit')} icon="chart" value={f.money(s.profit)}
        delta={s.marginPct == null ? undefined : `${s.marginPct}%`} tone="secondary" caption={t('kpi.afterDealLoss')}
      />
      <StatCard
        label={t('kpi.views')} icon="eye" value={f.n(k.views30)}
        delta={k.viewsDelta ? f.signed(k.viewsDelta) : undefined} tone="secondary" caption={t('kpi.last30')}
      />
    </div>
  )
}
