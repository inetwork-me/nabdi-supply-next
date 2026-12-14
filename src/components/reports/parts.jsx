'use client'

// Small Reports pieces composed from DS parts: row ⋯ menu, table footer, filtered empty, key-value line, money cells.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { marginTone } from '@/lib/domain/reports-view'

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items }) {
  const t = useTranslations('reports.actions')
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

/** Footer: results text at the start, Pagination at the end (hidden when everything fits on one page). */
export function TableFooter({ text, page, pages, hrefFor }) {
  if (pages <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={(p) => hrefFor({ page: p })} linkAs={Link} />
    </div>
  )
}

/** No rows for the search (not designed; `_proposed`). */
export function NoRows({ onClear }) {
  const t = useTranslations('reports')
  return (
    <Empty
      icon="search-normal-1"
      title={t('table.noResults_proposed')}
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

/** Key-value line (label Body sm muted at the start, value at the end). Inside a <dl>. */
export function KeyValue({ label, value, className, valueClassName }) {
  return (
    <div className={cn('flex min-h-7 items-baseline justify-between gap-3', className)}>
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 text-end type-label tabular-nums text-foreground', valueClassName)}>
        <bdi>{value}</bdi>
      </dd>
    </div>
  )
}

/** Signed profit: Success text when > 0, Destructive when < 0, plain at 0. */
export function ProfitText({ halalas, f, className }) {
  return (
    <span
      className={cn(
        'whitespace-nowrap type-price tabular-nums',
        halalas > 0 ? 'text-success' : halalas < 0 ? 'text-destructive' : 'text-foreground',
        className,
      )}
    >
      <bdi>{halalas === 0 ? f.money2(0) : f.signed(halalas)}</bdi>
    </span>
  )
}

/** Plain money cell. */
export function MoneyText({ halalas, f, className }) {
  return (
    <span className={cn('whitespace-nowrap type-price tabular-nums text-foreground', className)}>
      <bdi>{f.money2(halalas)}</bdi>
    </span>
  )
}

/** Margin Badge Soft, tone from marginTone (Q17). */
export function MarginBadge({ pct, f }) {
  return (
    <Badge variant={marginTone(pct)} tone="soft">
      <bdi dir="ltr">{f.pct(pct)}</bdi>
    </Badge>
  )
}
