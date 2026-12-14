'use client'

// Small Invoices pieces composed from DS parts: key-value line, status badge, row ⋯ menu, table footer, no-rows.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { STATUS_TONE } from '@/lib/domain/invoices-view'

/** Key-value line (label Body sm muted at the start, value Label at the end). Inside a <dl>. */
export function KeyValue({ label, value, emphasis = false, className }) {
  return (
    <div className={cn('flex min-h-7 items-baseline justify-between gap-3', className)}>
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 text-end', emphasis ? 'type-title text-foreground' : 'type-label text-foreground')}>{value}</dd>
    </div>
  )
}

/** Badge for a display status ({ key, days? }): Soft by tone, Outline for «ما انرسلت». */
export function InvBadge({ display, label }) {
  const v = STATUS_TONE[display.key] ?? 'secondary'
  return (
    <Badge variant={v} tone={v === 'outline' ? undefined : 'soft'}>
      {label}
    </Badge>
  )
}

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). Not designed (map §2.D-3). */
export function RowMenu({ title, items }) {
  const t = useTranslations('invoices.actions')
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

/** Footer: results text at the start, Pagination at the end (Figma «عرض 1 إلى 4 من 38 فاتورة»). */
export function TableFooter({ text, page, pages, hrefFor }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      {pages > 1 && <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={(p) => hrefFor({ page: p })} linkAs={Link} />}
    </div>
  )
}

/** Empty tab / no results (not designed; `_proposed` copy). */
export function NoRows({ icon = 'search-normal-1', title, description, onClear }) {
  const t = useTranslations('invoices')
  return (
    <Empty
      icon={icon}
      title={title}
      description={description}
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
