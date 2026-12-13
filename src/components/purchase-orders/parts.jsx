'use client'

// Small Purchase orders pieces composed from DS parts (map §4.D #4, #8): key-value line, status badge, row ⋯ menu,
// table footer (results + pager) and the filtered-empty block.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { STATUS_TONE } from '@/lib/domain/purchase-orders'

/** Key-value line (label Body sm muted at the start, value Label at the end; `emphasis` = Title value). Inside a <dl>. */
export function KeyValue({ label, value, emphasis = false, className }) {
  return (
    <div className={cn('flex min-h-7 items-baseline justify-between gap-3', className)}>
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 text-end', emphasis ? 'type-title text-foreground' : 'type-label text-foreground')}>{value}</dd>
    </div>
  )
}

/** Badge Soft for a display status. */
export function StatusBadge({ status, label }) {
  return (
    <Badge variant={STATUS_TONE[status] ?? 'secondary'} tone="soft">
      {label}
    </Badge>
  )
}

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items }) {
  const t = useTranslations('purchaseOrders.actions')
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${t('more')} · ${title}`}>
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}

/** Footer: results text at the start, Pagination at the end (only when there is more than one page). */
export function TableFooter({ text, page, pages, hrefFor }) {
  const getHref = (p) => hrefFor({ page: p })
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      {pages > 1 && <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={getHref} linkAs={Link} />}
    </div>
  )
}

/** Filtered-empty / empty tab (not designed; map §4.7 proposals). */
export function NoRows({ title, onClear }) {
  const t = useTranslations('purchaseOrders')
  return (
    <Empty
      icon="search-normal-1"
      title={title}
      action={
        onClear && (
          <Button variant="outline" onClick={onClear}>
            <Icon name="refresh" size={16} />
            {t('actions.clearFilters')}
          </Button>
        )
      }
    />
  )
}
