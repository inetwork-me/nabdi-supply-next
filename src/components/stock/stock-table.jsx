'use client'

// Shared pieces of the Stock tables: card frame, select column, row ⋯ menu, footer (results + pager), filtered-empty.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

/** Card / <Table> frame (map §3.D #3): DS Card with gap-4. */
export function TableCard({ className, children, ...props }) {
  return (
    <Card className={cn('min-w-0 gap-4', className)} {...props}>
      {children}
    </Card>
  )
}

export function ToneBadge({ tone, children }) {
  return (
    <Badge variant={tone} tone="soft">
      {children}
    </Badge>
  )
}

/** Row selection over the visible page (no bulk bar is designed: selection feeds the Near expiry write-off). */
export function useSelection(rows) {
  const [selected, setSelected] = React.useState(() => new Set())
  const ids = rows.map((r) => r.id)
  const all = ids.length > 0 && ids.every((id) => selected.has(id))
  const some = ids.some((id) => selected.has(id))
  return {
    selected,
    toggle: (id, on) =>
      setSelected((s) => {
        const n = new Set(s)
        if (on) n.add(id)
        else n.delete(id)
        return n
      }),
    toggleAll: (on) => setSelected(on ? new Set(ids) : new Set()),
    headerState: all ? true : some ? 'indeterminate' : false,
  }
}

/** Select column (44, hidden below 1024 like the 768 frames). */
export function selectColumn(sel, nameOf) {
  return {
    key: 'select',
    width: 44,
    hideBelow: 'lg',
    header: <SelectAll sel={sel} />,
    cell: (r) => <SelectRow sel={sel} id={r.id} name={nameOf(r)} />,
  }
}
function SelectAll({ sel }) {
  const t = useTranslations('stock.columns')
  return <Checkbox aria-label={t('selectAll')} checked={sel.headerState} onCheckedChange={(v) => sel.toggleAll(v === true)} />
}
function SelectRow({ sel, id, name }) {
  const t = useTranslations('stock.columns')
  return (
    <Checkbox
      aria-label={t('selectRow', { name })}
      checked={sel.selected.has(id)}
      onCheckedChange={(v) => sel.toggle(id, v === true)}
      className="relative z-10"
    />
  )
}

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). items: ResponsiveMenu items. */
export function RowMenu({ title, items }) {
  const t = useTranslations('stock.actions')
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

/** Footer: «عرض 1 إلى 10 من 48 منتج» at the start, Pagination at the end (Compact below 1024, as the 768 frames). */
export function TableFooter({ text, page, pages, hrefFor }) {
  const getHref = (p) => hrefFor({ page: p })
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      <div className="max-lg:hidden">
        <Pager variant="default" page={page} pageCount={pages} getHref={getHref} linkAs={Link} />
      </div>
      <div className="lg:hidden">
        <Pager variant="compact" page={page} pageCount={pages} getHref={getHref} linkAs={Link} />
      </div>
    </div>
  )
}

/** Filtered-empty (not designed; map §3.8 proposal). */
export function NoResults({ title, onClear }) {
  const t = useTranslations('stock')
  return (
    <Empty
      icon="search-normal-1"
      title={title ?? t('empty.noResults')}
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

/** Value + muted caption (two-line cell). */
export function Cell2({ value, caption, className, valueClassName }) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <span className={cn('truncate type-label-sm text-foreground', valueClassName)}>{value}</span>
      {caption != null && <span className="truncate type-caption text-muted-foreground">{caption}</span>}
    </div>
  )
}
