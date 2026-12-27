'use client'

// My listings tabs (map §3.1 Active 98:59 · §3.2 Paused & drafts 98:1409 · §3.3 Ended 98:2216).
// Stats → Filter Bar → table card (rows → detail). Overlays in the URL: `?sheet=new` (+ product/batch/rec),
// `?sheet=edit&listing=`, `?pause=` / `?end=` / `?del=` <id>.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { Card } from '@/components/ui/card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { ProductImage } from '@/components/nabdi/product-image'
import { categoryIcon } from '@/lib/domain/market-view'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { paginate } from '@/lib/domain/stock-views'
import { PAGE_SIZE, PERIODS } from '@/lib/domain/listings-view'
import { ListingsPageTop } from './listings-frame'
import { ListingsEmpty } from './states'
import { ListingBadge, ListingStats, NoRows, RowMenu, TableFooter } from './parts'
import { EndDialog, PauseDialog } from './listing-dialogs'
import { ListingSheet } from './listing-sheet'
import { useListingActions, useListingsFormat, useListingsQuery } from './use-listings'

const DEFAULTS = {}

/** Search field state that commits to the URL 300 ms after typing stops. */
function useDebouncedSearch(value, commit) {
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

/** Row ⋯ menu items (not designed; map §3.1–3.3 proposals). */
export function useRowMenu({ onEdit, onPause, onEnd, onDelete }) {
  const router = useRouter()
  const actions = useListingActions()
  const f = useListingsFormat()
  const { t } = f
  return (r, { onDetail = false } = {}) => {
    const items = []
    if (!onDetail) items.push({ key: 'v', label: t('actions.viewListing'), icon: 'eye', onSelect: () => router.push(`/listings/${r.id}`) })
    if (r.status === 'draft') {
      items.push({ key: 'p', label: t('actions.publishDraft_proposed'), icon: 'shop', onSelect: () => actions.publish(r, { after: '/listings' }) })
      items.push({ key: 'e', label: t('actions.editListing'), icon: 'edit-2', onSelect: () => onEdit(r) })
      items.push({ key: 'd', label: t('actions.deleteDraft_proposed'), icon: 'trash', variant: 'destructive', onSelect: () => onDelete(r) })
    } else if (r.status === 'active') {
      items.push({ key: 'e', label: t('actions.editListing'), icon: 'edit-2', onSelect: () => onEdit(r) })
      items.push({ key: 'p', label: t('actions.pauseListing'), icon: 'pause', onSelect: () => onPause(r) })
      items.push({ key: 'x', label: t('actions.endListing_proposed'), icon: 'close-circle', variant: 'destructive', onSelect: () => onEnd(r) })
    } else if (r.status === 'paused') {
      items.push({ key: 'r', label: t('actions.resumeListing_proposed'), icon: 'play', onSelect: () => actions.resume(r), tour: 'lst-resume-item' })
      items.push({ key: 'e', label: t('actions.editListing'), icon: 'edit-2', onSelect: () => onEdit(r) })
      items.push({ key: 'x', label: t('actions.endListing_proposed'), icon: 'close-circle', variant: 'destructive', onSelect: () => onEnd(r) })
    } else if (r.relistBatchId) {
      items.push({
        key: 'l', label: t('actions.relist_proposed'), icon: 'repeat',
        onSelect: () => router.push(`/listings?sheet=new&product=${encodeURIComponent(r.productId)}&batch=${encodeURIComponent(r.relistBatchId)}`),
      })
    }
    if (r.batchIds[0]) items.push({ key: 'b', label: t('actions.viewBatch_proposed'), icon: 'box', onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(r.batchIds[0])}`) })
    return items
  }
}

export function ListingsView({ data }) {
  const f = useListingsFormat(data.branches)
  const { t } = f
  const tab = data.tab
  const query = useListingsQuery(DEFAULTS)
  const sp = query.sp
  const q = query.get('q')
  const search = useDebouncedSearch(q === 'all' ? '' : q, (v) => query.set({ q: v }))
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)

  const rowById = (id) => (id ? (data.rows.find((r) => r.id === id) ?? null) : null)
  const sheet = sp.get('sheet')
  const editId = sheet === 'edit' ? sp.get('listing') : null
  const editable = editId ? (data.form.editable.find((l) => l.id === editId) ?? null) : null
  const pauseRow = rowById(sp.get('pause'))
  const endRow = rowById(sp.get('end'))
  const delRow = rowById(sp.get('del'))
  const openNew = () => query.set({ sheet: 'new', listing: null })
  const closeAll = () => query.closeOverlays()
  const menu = useRowMenu({
    onEdit: (r) => query.set({ sheet: 'edit', listing: r.id }),
    onPause: (r) => query.set({ pause: r.id }),
    onEnd: (r) => query.set({ end: r.id }),
    onDelete: (r) => query.set({ del: r.id }),
  })

  const overlays = (
    <>
      <ListingSheet
        mode="new" open={sheet === 'new'} onOpenChange={(o) => !o && closeAll()} form={data.form}
        init={{ productId: sp.get('product'), batchId: sp.get('batch'), recId: sp.get('rec') }}
      />
      <ListingSheet mode="edit" open={!!editable} onOpenChange={(o) => !o && closeAll()} form={data.form} listing={editable} />
      <PauseDialog row={pauseRow} onOpenChange={(o) => !o && closeAll()} />
      <EndDialog row={endRow} kind="end" onOpenChange={(o) => !o && closeAll()} />
      <EndDialog row={delRow} kind="del" onOpenChange={(o) => !o && closeAll()} />
    </>
  )

  if (data.empty) {
    return (
      <>
        <ListingsPageTop tab={tab} onNew={openNew} />
        <ListingsEmpty onNew={openNew} />
        {overlays}
      </>
    )
  }

  const product = (r) => {
    const batch = r.batchIds[0] ? (r.batchIds.length > 1 ? t('cells.moreBatches', { batch: r.batchIds[0], count: r.batchIds.length - 1 }) : r.batchIds[0]) : '—'
    // v1.6 Table Row «Show thumb» on every tab (Figma Active 244:107336 / 244:108022 · EN 247:126590 / 247:127276).
    const thumb = <ProductImage image={r.image} alt={f.pick(r.name)} icon={categoryIcon(r.category)} iconSize={16} className="size-9 rounded-md" />
    return <TwoLine thumb={thumb} value={f.pick(r.name)} caption={<bdi dir="ltr">{t('cells.productMeta', { code: r.code ?? '—', batch })}</bdi>} />
  }
  const soldCell = (r) => {
    if (r.status === 'draft') {
      return <TwoLine value={t('cells.readyQty', { qty: f.n(r.qtyListed), unit: f.unit(r.unit, r.qtyListed) })} caption={t(r.createdBy === 'assistant' ? 'cells.assistantDraft' : 'cells.notListedYet')} />
    }
    const value = t('cells.soldOf', { sold: f.n(r.soldQty), listed: f.n(r.total) })
    let caption
    if (r.status === 'active') caption = r.badge === 'new' ? t('cells.listedToday') : t('cells.listedOn', { date: f.hijri(r.startedAt) })
    else if (r.status === 'paused') caption = t(r.badge === 'autoPaused' ? 'cells.belowSafety' : 'cells.pausedByYou')
    else caption = t(r.badge === 'soldOut' ? 'cells.soldOut' : r.badge === 'expired' ? 'cells.removedBeforeExpiry' : 'cells.removedByYou')
    return <TwoLine value={value} caption={caption} />
  }
  const viewsCell = (r) => {
    let caption
    if (r.status === 'active') caption = r.lastSaleAt ? t('cells.lastSale', { date: f.hijri(r.lastSaleAt) }) : t('cells.noSalesYet')
    else if (r.status === 'paused') caption = t('cells.pausedOn', { date: f.hijri(r.pausedAt ?? r.lastEventAt) })
    else if (r.status === 'ended') caption = t(r.badge === 'removed' ? 'cells.removedOn' : 'cells.endedOn', { date: f.hijri(r.endedAt) })
    else caption = r.lastSaleAt ? t('cells.lastSale', { date: f.hijri(r.lastSaleAt) }) : t('cells.noSalesYet')
    return <TwoLine value={t('cells.views', { count: r.views })} caption={caption} />
  }
  const priceCell = (r) =>
    r.wasPriceHalalas ? (
      <div className="flex flex-col items-start">
        <span className="type-price whitespace-nowrap text-foreground"><bdi>{f.money2(r.priceHalalas)}</bdi></span>
        <span className="type-caption whitespace-nowrap text-muted-foreground line-through">
          <bdi>{t('cells.wasPrice', { price: f.money2(r.wasPriceHalalas) })}</bdi>
        </span>
      </div>
    ) : (
      <span className="type-price whitespace-nowrap text-foreground"><bdi>{f.money2(r.priceHalalas)}</bdi></span>
    )

  const columns = [
    { key: 'product', header: t('cols.product'), mobile: 'title', cell: product },
    { key: 'sold', header: t('cols.sold'), width: 190, mobile: 'meta', cell: soldCell },
    { key: 'views', header: t('cols.views'), width: 200, hideBelow: 'lg', cell: viewsCell },
    { key: 'status', header: t('cols.status'), width: 150, mobile: 'status', cell: (r) => <ListingBadge status={r.badge} /> },
    { key: 'price', header: t('cols.price'), width: 130, hideBelow: 'lg', mobile: 'amount', cell: priceCell },
  ]

  const filterProps = {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls: [
      <ResponsiveSelect
        key="b" data-tour="lst-filter-branch" aria-label={t('filters.allBranches')} title={t('filters.allBranches')} value={query.get('branch')} onValueChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <ResponsiveSelect
        key="p" data-tour="lst-filter-period" aria-label={t('filters.period.label')} title={t('filters.period.label')} value={query.get('period')} onValueChange={(v) => query.set({ period: v })}
        options={PERIODS.map((p) => ({ value: p, label: t(p === '30' ? 'filters.period.last30' : p === '90' ? 'filters.period.last90_proposed' : 'filters.period.all_proposed') }))}
      />,
      <ResponsiveSelect
        key="s" data-tour="lst-filter-status" aria-label={t('filters.allStatuses')} title={t('filters.allStatuses')} value={query.get('status')} onValueChange={(v) => query.set({ status: v })}
        options={[{ value: 'all', label: t('filters.allStatuses') }, ...data.statuses.map((s) => ({ value: s, label: f.status(s) }))]}
      />,
    ],
    slotClassNames: ['w-[170px]', 'w-[160px]', 'w-[170px]'],
    onReset: () => query.clear(),
    results: t('filters.results', { count: data.rows.length }),
  }

  const emptyTitle = { active: 'states.emptyTitle', pausedDrafts: 'states.noPausedTitle_proposed', ended: 'states.noEndedTitle_proposed' }[tab]
  const filtered = ['q', 'branch', 'status', 'period'].some((k) => sp.has(k))

  return (
    <>
      <ListingsPageTop tab={tab} onNew={openNew} />
      <ListingStats k={data.kpis} f={f} />
      <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
      <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
      <Card className="min-w-0 gap-4">
        {pg.total === 0 ? (
          filtered ? <NoRows title={t('states.noResultsTitle_proposed')} onClear={() => query.clear()} /> : <NoRows title={t(emptyTitle)} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t(`tabs.${tab}`)}
              rowHref={(r) => `/listings/${r.id}`}
              rowTour={(r, i) => (r.status === 'paused' ? 'lst-row-paused' : r.status === 'draft' ? 'lst-row-draft' : r.status === 'ended' && r.relistBatchId ? 'lst-row-relist' : i === 0 ? 'lst-row-first' : undefined)}
              rowLabel={(r) => `${f.pick(r.name)} · ${r.id}`}
              actionsHeader={t('cols.actions')}
              rowActions={(r) => <RowMenu title={f.pick(r.name)} items={menu(r)} tour={r.status === 'paused' && r.badge === 'paused' ? 'lst-resume-menu' : undefined} />}
            />
            <TableFooter text={t('pager', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </Card>
      {overlays}
    </>
  )
}
