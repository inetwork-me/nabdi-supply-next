'use client'

// Receiving › Returns (Figma AR 74:2161 · EN 78:28100 · 768 74:4473 / 78:30807; map §5.3).
// ?ret=<id> (Dashboard link, toast «افتحه», row click) → row highlight + read-only return sheet (not designed; lead decision).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { StatCard } from '@/components/nabdi/stat-card'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { PAGE_SIZE } from '@/lib/domain/receiving'
import { ReceivingPageTop, ReceivingProvider } from './receiving-frame'
import { ReceivingEmpty } from './states'
import { KpiRow, NoResults, ReceivingFilters, RowMenu, TableCard, TableFooter, ToneBadge, contactMenuItems, signed } from './parts'
import { RETURN_TONE, downloadCsv, returnStatusKey, useErrorText, useReceivingFormat, useReceivingQuery } from './use-receiving'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

const DEFAULTS = {}

export function ReturnsView({ data }) {
  return (
    <ReceivingProvider data={{ ...data, detailKind: 'return' }}>
      <ReturnsInner data={data} />
    </ReceivingProvider>
  )
}

function ReturnsInner({ data }) {
  const f = useReceivingFormat(data.branches)
  const { t } = f
  const query = useReceivingQuery(DEFAULTS)
  const router = useRouter()
  const highlight = query.sp.get('ret')
  // The highlighted return opens on its page.
  const idx = highlight ? data.rows.findIndex((r) => r.id === highlight) : -1
  const pageParam = query.sp.get('page') ?? (idx >= 0 ? String(Math.floor(idx / PAGE_SIZE) + 1) : '1')
  const pg = paginate(data.rows, pageParam, PAGE_SIZE)
  const k = data.kpis
  const [cancelling, setCancelling] = React.useState(null)

  React.useEffect(() => {
    if (!highlight) return
    document.querySelector('[data-slot="data-table"] tr[data-state="selected"]')?.scrollIntoView({ block: 'center' })
  }, [highlight])

  const onExport = () => {
    const head = [t('table.return'), t('table.productAndReason'), t('table.date'), t('table.status'), t('table.valueWithVat')]
    const body = data.rows.map((r) => [r.id, `${f.pick(r.product?.name)} · ${r.qty}`, String(r.createdAt).slice(0, 10), t(returnStatusKey(r.status)), (r.valueHalalas / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'receiving-returns.csv')
  }

  if (data.empty) {
    return (
      <>
        <ReceivingPageTop tab="returns" onExport={onExport} />
        <ReceivingEmpty tab="returns" />
      </>
    )
  }

  const menu = (r) => [
    r.grnId && { key: 'grn', label: t('rowMenu_proposed.viewReceipt'), icon: 'document-text', onSelect: () => router.push(`/receiving/receipts?grn=${encodeURIComponent(r.grnId)}`) },
    ...contactMenuItems(r.contact, t),
    r.cancellable && { key: 'x', label: t('rowMenu_proposed.cancelReturn'), icon: 'close-circle', variant: 'destructive', separatorBefore: true, onSelect: () => setCancelling(r), tour: 'rcv-cancel-return' },
  ].filter(Boolean)

  const columns = [
    { key: 'ret', header: t('table.return'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={f.pick(r.providerName)} /> },
    {
      key: 'product', header: t('table.productAndReason'), width: 200, mobile: 'meta',
      cell: (r) => <TwoLine value={`${f.short(r.product?.name)} · ${f.n(r.qty)} ${f.unit(r.product?.unit, r.qty)}`} caption={r.reason ? f.pick(r.reason) : '—'} />,
    },
    {
      key: 'date', header: t('table.date'), width: 170, hideBelow: 'lg',
      cell: (r) => <TwoLine value={f.hijri(r.createdAt)} caption={r.grnId ? t('table.fromGrn', { grn: r.grnId }) : '—'} />,
    },
    { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <ToneBadge tone={RETURN_TONE[r.status]}>{t(returnStatusKey(r.status))}</ToneBadge> },
    { key: 'value', header: t('table.valueWithVat'), width: 120, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-label text-foreground"><bdi>{f.money2(r.valueHalalas)}</bdi></span> },
  ]

  return (
    <>
      <ReceivingPageTop tab="returns" onExport={onExport} />
      <KpiRow>
        <StatCard data-tour="rcv-kpi-open" label={t('kpi.openReturns')} icon="refresh" value={f.n(k.open)} delta={f.n(k.open)} caption={t('kpi.awaitingProviderReply')} />
        <StatCard label={t('kpi.returnsValue')} icon="wallet-money" value={f.money(k.valueHalalas)} delta={f.n(k.valueCount)} caption={t('kpi.last90Days')} />
        <StatCard label={t('kpi.credited')} icon="money-recive" value={f.money(k.creditedHalalas)} delta={f.n(k.creditedCount)} caption={t('kpi.withProviders')} />
        <StatCard label={t('kpi.avgResolution')} icon="timer-1" value={k.avgDays == null ? '—' : t('kpi.days', { days: k.avgDays })} delta={signed(k.avgDelta)} caption={t('kpi.requestToReply')} />
      </KpiRow>
      <ReceivingFilters
        query={query} f={f} branches={data.branches} statuses={data.statuses} statusLabel={(s) => t(returnStatusKey(s))}
        results={t('filters.resultsReturns', { count: data.rows.length })}
      />
      <TableCard>
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.returns')} selectedKeys={highlight ? [highlight] : []}
              onRowClick={(r) => query.set({ ret: r.id })} actionsHeader={t('actions.more')}
              rowActions={(r) => <RowMenu title={r.id} items={menu(r)} tour={r === pg.rows.find((x) => x.cancellable) ? 'rcv-return-menu' : undefined} />}
              rowTour={(r, i) => (i === 0 ? 'rcv-return-row' : undefined)}
            />
            <TableFooter text={t('footer.returns', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
      <CancelReturnDialog ret={cancelling} onOpenChange={(o) => !o && setCancelling(null)} f={f} />
    </>
  )
}

/** Row ⋯ › Cancel (not designed; DS Alert Dialog, destructive): releases the held qty (POST receiving/cancel-return). */
function CancelReturnDialog({ ret, onOpenChange, f }) {
  const { t } = f
  const router = useRouter()
  const errText = useErrorText()
  const [pending, setPending] = React.useState(false)
  const onConfirm = async () => {
    setPending(true)
    try {
      await postAction('/api/actions/receiving/cancel-return', { returnId: ret.id })
      notify.success(t('cancelReturn_proposed.toast', { id: ret.id }))
      onOpenChange(false)
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
      if (err.code === 'returnNotCancellable') {
        onOpenChange(false)
        router.refresh()
      }
    } finally {
      setPending(false)
    }
  }
  return (
    <AlertDialog open={!!ret} onOpenChange={(o) => !pending && onOpenChange(o)}>
      {ret && (
        <AlertDialogContent tone="destructive">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('cancelReturn_proposed.title', { id: ret.id })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('cancelReturn_proposed.description', { qty: `${f.n(ret.qtyHeld)} ${f.unit(ret.product?.unit, ret.qtyHeld)}` })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t('cancelReturn_proposed.keep')}</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={onConfirm} loading={pending} disabled={pending} data-tour="rcv-cancel-return-confirm">
              {t('cancelReturn_proposed.confirm')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  )
}
