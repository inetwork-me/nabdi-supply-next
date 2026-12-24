'use client'

// Small Providers pieces composed from DS parts: key-value line, status badge, rating text, row ⋯ menu, table footer,
// filtered empty and the «راسلهم» menu (WhatsApp / email / call from the provider contact; no in-app chat in v1, Q11).
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { STATUS_TONE } from '@/lib/domain/providers-view'

/** Key-value line (label Body sm muted at the start, value Label at the end). Inside a <dl>. */
export function KeyValue({ label, value, className }) {
  return (
    <div className={cn('flex min-h-7 items-baseline justify-between gap-3', className)}>
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end type-label text-foreground">{value}</dd>
    </div>
  )
}

/** Status Badge Soft (preferred / active / watch / regular / late). */
export function StatusBadge({ status }) {
  const t = useTranslations('providers.status')
  return (
    <Badge variant={STATUS_TONE[status] ?? 'secondary'} tone="soft">
      {t(status)}
    </Badge>
  )
}

/** «★ 4.7 من 5»: only the ★ in amber (warning), never gold. text = the full message with ★ in it. */
export function StarText({ text, className }) {
  const i = text.indexOf('★')
  if (i < 0) return <span className={className}>{text}</span>
  return (
    <span className={cn('tabular-nums', className)}>
      {text.slice(0, i)}
      <span className="text-warning" aria-hidden="true">★</span>
      {text.slice(i + 1)}
    </span>
  )
}

/** Ghost sm `more` icon button opening a menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items }) {
  const t = useTranslations('providers.actions')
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
  if (pages <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="type-body-sm text-muted-foreground">{text}</span>
      <Pager variant="default" className="w-auto" page={page} pageCount={pages} getHref={(p) => hrefFor({ page: p })} linkAs={Link} />
    </div>
  )
}

/** No rows for the filters (not designed: `_proposed`). */
export function NoRows({ onClear }) {
  const t = useTranslations('providers')
  return (
    <Empty
      icon="search-normal-1"
      title={t('states.noResultsTitle_proposed')}
      description={t('states.noResultsBody_proposed')}
      action={
        onClear && (
          <Button variant="outline" onClick={onClear} data-tour="prov-clear-filters">
            <Icon name="refresh" size={16} />
            {t('actions.clearFilters')}
          </Button>
        )
      }
    />
  )
}

/** Menu items to reach the provider outside the app; empty when there is no contact. */
export function contactItems(contact, t) {
  if (!contact) return []
  const open = (href) => window.open(href, '_blank', 'noopener,noreferrer')
  const items = []
  if (contact.whatsapp) items.push({ key: 'w', label: t('actions.whatsapp_proposed'), icon: 'message', onSelect: () => open(contact.whatsapp) })
  if (contact.email) items.push({ key: 'e', label: t('actions.email_proposed'), icon: 'sms', onSelect: () => { window.location.href = `mailto:${contact.email}` } })
  if (contact.tel) items.push({ key: 'c', label: t('actions.call_proposed'), icon: 'call', onSelect: () => { window.location.href = contact.tel } })
  return items
}

/** Outline «راسلهم» opening the contact menu. */
export function MessageMenu({ contact, title, className }) {
  const t = useTranslations('providers')
  const items = contactItems(contact, t)
  if (!items.length) return null
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="outline" className={className} data-tour="prov-message">
          <Icon name="message" size={16} />
          {t('actions.message')}
        </Button>
      }
    />
  )
}
