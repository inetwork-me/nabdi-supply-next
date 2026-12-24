'use client'

// Receiving › Receipts (GRN) (Figma AR 74:1357 · EN 78:27005 · 768 74:3811 / 78:29955; map §5.2).
// Row click / toast «افتحه» → ?grn=<id>: read-only receipt sheet (not designed; lead decision) + row highlight.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { PAGE_SIZE, RECEIPT_STATUSES } from '@/lib/domain/receiving'
import { ReceivingPageTop, ReceivingProvider, useReceivingActions } from './receiving-frame'
import { ReceivingEmpty } from './states'
import { KpiRow, NoResults, ReceivingFilters, RowMenu, TableCard, TableFooter, ToneBadge, signed } from './parts'
import { RECEIPT_TONE, downloadCsv, receiptStatusKey, useReceivingFormat, useReceivingQuery } from './use-receiving'

const DEFAULTS = {}

export function ReceiptsView({ data }) {
  return (
    <ReceivingProvider data={{ ...data, detailKind: 'receipt' }}>
      <ReceiptsInner data={data} />
    </ReceivingProvider>
  )
}

function ReceiptsInner({ data }) {
  const f = useReceivingFormat(data.branches)
  const { t } = f
  const query = useReceivingQuery(DEFAULTS)
  const router = useRouter()
  const actions = useReceivingActions()
  const highlight = query.sp.get('grn')
  // The highlighted receipt (toast «افتحه») opens on its page.
  const idx = highlight ? data.rows.findIndex((r) => r.id === highlight) : -1
  const pg = paginate(data.rows, query.sp.get('page') ?? (idx >= 0 ? String(Math.floor(idx / PAGE_SIZE) + 1) : '1'), PAGE_SIZE)
  const k = data.kpis

  const receivedCell = (r) => {
    if (r.status === 'matched' || !r.issue) {
      return {
        value: t('table.productsQty', { count: r.count, qty: f.n(r.qtyReceived), unit: f.unit(r.unit, r.qtyReceived) }),
        caption: t('table.batchesToStock', { count: r.batchCount }),
      }
    }
    const i = r.issue
    const key = i.kind === 'damaged' ? 'table.damagedLine' : 'table.shortLine_proposed'
    return {
      value: t('table.receivedOf', { received: f.n(r.qtyReceived), ordered: f.n(r.qtyOrdered) }),
      caption: t(key, { qty: f.n(i.qty), unit: f.unit(i.product?.unit, i.qty), product: f.short(i.product?.name) }),
    }
  }

  const onExport = () => {
    const head = [t('table.receipt'), t('table.purchaseOrder'), t('table.received'), t('table.receivedOn'), t('table.match'), t('table.receivedValue')]
    const body = data.rows.map((r) => [r.id, r.poId, r.qtyReceived, String(r.receivedAt).slice(0, 10), t(receiptStatusKey(r.status)), (r.valueHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'receiving-receipts.csv')
  }

  if (data.empty) {
    return (
      <>
        <ReceivingPageTop tab="receipts" onExport={onExport} />
        <ReceivingEmpty tab="receipts" />
      </>
    )
  }

  const menu = (r) => [
    { key: 'po', label: t('rowMenu_proposed.viewPo'), icon: 'eye', onSelect: () => router.push(`/purchase-orders/${encodeURIComponent(r.poId)}`) },
    { key: 'ret', label: t('rowMenu_proposed.newReturn'), icon: 'refresh', onSelect: () => actions.newReturn(r.id) },
    { key: 'b', label: t('rowMenu_proposed.viewBatches'), icon: 'box', onSelect: () => router.push(`/stock/batches?q=${encodeURIComponent(r.id)}`) },
  ]

  const columns = [
    {
      key: 'grn', header: t('table.receipt'), mobile: 'title',
      cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={t('table.providerPo', { provider: f.pick(r.providerName), po: ltr(r.poId) })} />,
    },
    { key: 'received', header: t('table.received'), width: 200, mobile: 'meta', cell: (r) => <TwoLine {...receivedCell(r)} /> },
    {
      key: 'on', header: t('table.receivedOn'), width: 170, hideBelow: 'lg',
      cell: (r) => <TwoLine value={f.hijri(r.receivedAt)} caption={r.byName ? t('table.receivedBy', { name: f.pick(r.byName) }) : '—'} />,
    },
    { key: 'status', header: t('table.match'), width: 130, mobile: 'status', cell: (r) => <ToneBadge tone={RECEIPT_TONE[r.status]}>{t(receiptStatusKey(r.status))}</ToneBadge> },
    { key: 'value', header: t('table.receivedValue'), width: 120, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-label text-foreground"><bdi>{f.money2(r.valueHalalas)}</bdi></span> },
  ]

  return (
    <>
      <ReceivingPageTop tab="receipts" onExport={onExport} />
      <KpiRow>
        <StatCard data-tour="rcv-kpi-receipts" label={t('kpi.receipts')} icon="document-text" value={f.n(k.count)} delta={signed(k.countDelta)} caption={t('kpi.last90Days')} />
        <StatCard
          label={t('kpi.matched')} icon="tick-circle" value={k.matchedPct == null ? '—' : formatPercent(k.matchedPct, { decimals: 0, locale: 'en' })}
          delta={signed(k.matchedDelta, '%')} caption={t('kpi.matchedOf', { count: f.n(k.matched), total: f.n(k.count) })}
        />
        <StatCard label={t('kpi.batchesAdded')} icon="box" value={f.n(k.batches)} delta={signed(k.batchesDelta)} caption={t('kpi.withExpiry')} />
        <StatCard label={t('kpi.receivedValue')} icon="wallet-money" value={f.money(k.valueHalalas)} delta={signed(k.valueDeltaPct, '%')} caption={t('kpi.withVat')} />
      </KpiRow>
      <ReceivingFilters
        query={query} f={f} branches={data.branches} statuses={RECEIPT_STATUSES} statusLabel={(s) => t(receiptStatusKey(s))}
        results={t('filters.resultsReceipts', { count: data.rows.length })}
      />
      <TableCard>
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.receipts')} selectedKeys={highlight ? [highlight] : []}
              onRowClick={(r) => query.set({ grn: r.id })} actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} />}
              rowTour={(r, i) => (i === 0 ? 'rcv-receipt-row' : undefined)}
            />
            <TableFooter text={t('footer.receipts', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
    </>
  )
}
