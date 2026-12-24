'use client'

// Shared pieces of the Receiving tables: card frame, badges, row ⋯ menu, footer (results + pager), filtered-empty, filters.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

/** Card / Awaiting receipt (map §5.1 b4): DS Card with gap-4. */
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

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). */
/**
 * Row-menu items that reach the provider's order desk outside the app (WhatsApp / email / call),
 * the same channels as Providers «راسلهم». Empty when the provider has no contact on file.
 */
export function contactMenuItems(contact, t) {
  if (!contact) return []
  const items = []
  if (contact.whatsapp) items.push({ key: 'cw', tour: 'rcv-contact', label: t('rowMenu_proposed.whatsappProvider'), icon: 'whatsapp', onSelect: () => window.open(contact.whatsapp, '_blank', 'noopener,noreferrer') })
  if (contact.email) items.push({ key: 'ce', label: t('rowMenu_proposed.emailProvider'), icon: 'sms', onSelect: () => { window.location.href = `mailto:${contact.email}` } })
  if (contact.tel) items.push({ key: 'cc', label: t('rowMenu_proposed.callProvider'), icon: 'call', onSelect: () => { window.location.href = contact.tel } })
  return items
}

export function RowMenu({ title, items, tour }) {
  const t = useTranslations('receiving.actions')
  // Menu items render in a portal, but React bubbles their clicks to the row's onRowClick: stop them here.
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <ResponsiveMenu
        title={title}
        items={items}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={`${t('more')} · ${title}`} data-tour={tour}>
            <Icon name="more" size={16} />
          </Button>
        }
      />
    </span>
  )
}

/** Footer: «عرض 1 إلى 4 من 4 شحنات» at the start; Pagination at the end only when there is more than one page. */
export function TableFooter({ text, page, pages, hrefFor }) {
  const getHref = (p) => hrefFor({ page: p })
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      {pages > 1 && (
        <>
          <div className="max-lg:hidden">
            <Pager variant="default" page={page} pageCount={pages} getHref={getHref} linkAs={Link} />
          </div>
          <div className="lg:hidden">
            <Pager variant="compact" page={page} pageCount={pages} getHref={getHref} linkAs={Link} />
          </div>
        </>
      )}
    </div>
  )
}

/** Filtered-empty (not designed; map §5.10 `_proposed`). */
export function NoResults({ onClear }) {
  const t = useTranslations('receiving')
  return (
    <Empty
      icon="search-normal-1"
      title={t('states.noResultsTitle_proposed')}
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

/** Search field state that commits to the URL 300 ms after typing stops. */
export function useDebouncedSearch(value, commit) {
  const [text, setText] = React.useState(value ?? '')
  const [seen, setSeen] = React.useState(value ?? '')
  if ((value ?? '') !== seen) {
    setSeen(value ?? '')
    setText(value ?? '')
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const onChange = (e) => {
    const v = typeof e === 'string' ? e : (e?.target?.value ?? '')
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(v.trim()), 300)
  }
  return { value: text, onChange }
}

export function FilterSelect({ label, value, onChange, options, className, tour }) {
  return <ResponsiveSelect aria-label={label} title={label} value={value} onValueChange={onChange} options={options} className={className} data-tour={tour} />
}

/**
 * Filter Bar of the three tabs (map §5.1 b3): Search · Branch 180 · Period 200 · Status 160 · Reset; results below.
 * Desktop ≥1024; below that the Mobile Filter Bar (search + filters sheet), as Stock.
 */
export function ReceivingFilters({ query, results, statuses, statusLabel, showPeriod = true, periodDefault = '90', branches, f }) {
  const t = f.t
  const search = useDebouncedSearch(query.get('q') === 'all' ? '' : query.get('q'), (q) => query.set({ q }))
  const controls = [
    <FilterSelect
      key="b" tour="rcv-filter-branch" label={t('filters.branch')} value={query.get('branch')} onChange={(v) => query.set({ branch: v })}
      options={[{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
    />,
    showPeriod && (
      <FilterSelect
        key="p" tour="rcv-filter-period" label={t('filters.period')} value={query.get('period') === 'all' ? periodDefault : query.get('period')} onChange={(v) => query.set({ period: v === periodDefault ? null : v })}
        options={[
          { value: '30', label: t('filters.last30Days_proposed') },
          { value: '90', label: t('filters.last90Days') },
          { value: 'year', label: t('filters.thisYear_proposed') },
          { value: 'any', label: t('filters.allTime_proposed') },
        ]}
      />
    ),
    <FilterSelect
      key="s" tour="rcv-filter-status" label={t('filters.status')} value={query.get('status')} onChange={(v) => query.set({ status: v })}
      options={[{ value: 'all', label: t('filters.allStatuses') }, ...statuses.map((s) => ({ value: s, label: statusLabel(s) }))]}
    />,
  ].filter(Boolean)
  const props = {
    search: { ...search, placeholder: t('filters.search'), shortcut: false },
    controls,
    slotClassNames: showPeriod ? ['w-[180px]', 'w-[200px]', 'w-[160px]'] : ['w-[180px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results,
  }
  return (
    <>
      <FilterBar mode="mobile" className="lg:hidden" {...props} />
      <FilterBar mode="desktop" className="max-lg:hidden" {...props} />
    </>
  )
}

/** KPI row: 4 per row at 1440, 2×2 below. */
export function KpiRow({ children }) {
  return <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6">{children}</div>
}

/** Signed delta text for a KPI badge («+6», «−5», «0»). */
export function signed(n, suffix = '') {
  if (n == null) return undefined
  if (n > 0) return `+${n}${suffix}`
  if (n < 0) return `−${Math.abs(n)}${suffix}`
  return `0${suffix}`
}
