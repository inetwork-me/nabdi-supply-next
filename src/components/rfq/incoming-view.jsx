'use client'

// RFQ › Incoming tab (Figma AR 60:2254 · EN 65:17530 · 768 62:5220 / 65:20325; map §2.2) + the Submit offer sheet.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter, Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/nabdi/stat-card'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { notify } from '@/components/nabdi/notify'
import { TableFooter } from '@/components/stock/stock-table'
import { StockFilters } from '@/components/stock/stock-filters'
import { paginate, toCsv } from '@/lib/domain/stock-views'
import { formatPercent } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { DEFAULT_PERIOD, INCOMING_STATUSES, PAGE_SIZE } from '@/lib/domain/rfq'
import { RfqPageTop, RowMenu, TableCard } from './rfq-frame'
import { RfqEmpty } from './states'
import { OfferSheet } from './offer-sheet'
import { NoResults, useRfqFilters } from './my-rfqs-view'
import { INCOMING_TONE, downloadCsv, useErrorText, useRfqFormat, useRfqQuery } from './use-rfq'

const DEFAULTS = { period: DEFAULT_PERIOD }

export function IncomingView({ data }) {
  const f = useRfqFormat()
  const { t } = f
  const errText = useErrorText()
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const query = useRfqQuery(DEFAULTS)
  const filterProps = useRfqFilters({
    query, branches: data.branches, count: data.rows.length,
    statusOptions: INCOMING_STATUSES.map((s) => ({ value: s, label: t(`myStatus.${s}`) })),
  })
  const missingShown = React.useRef(false)
  React.useEffect(() => {
    if (data.sheetMissing && !missingShown.current) {
      missingShown.current = true
      notify.error(errText('notFound'))
    }
  }, [data.sheetMissing, errText])

  const hrefWith = (patch) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(patch)) (v == null ? next.delete(k) : next.set(k, v))
    const qs = next.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }
  const openOffer = (id) => router.replace(hrefWith({ offer: id }), { scroll: false })
  const closeOffer = () => router.replace(hrefWith({ offer: null }), { scroll: false })

  if (data.empty) return <RfqEmpty tab="incoming" />
  const pg = paginate(data.rows, query.get('page'), PAGE_SIZE)
  const k = data.kpis

  const supplyCell = (r) => {
    if (r.group === 'awaiting')
      return (
        <TwoLine
          value={t('row.canSupplyOf', { have: f.n(r.have), total: f.n(r.total) })}
          caption={r.missing ? t('row.missing', { product: f.pick(r.missing.name) }) : t('row.fromStock')}
        />
      )
    if (r.group === 'submitted')
      return (
        <TwoLine
          value={r.myOfferTotal != null ? <bdi>{t('row.yourOffer', { amount: f.money(r.myOfferTotal) })}</bdi> : t('row.empty')}
          caption={r.myRank ? t('row.rank', { rank: String(r.myRank), offers: f.offers(r.offersCount ?? r.myRank) }) : r.offersCount ? f.offers(r.offersCount) : t('row.empty')}
        />
      )
    if (r.myStatus === 'won')
      return <TwoLine value={t('row.awardedToYou')} caption={r.soId ? <Link href={`/sales-orders/${r.soId}`} className="relative z-10 text-inherit underline-offset-2 hover:underline"><bdi dir="ltr">{r.soId}</bdi></Link> : t('row.empty')} />
    if (r.myOfferTotal != null) return <TwoLine value={<bdi>{t('row.yourOffer', { amount: f.money(r.myOfferTotal) })}</bdi>} caption={t('row.notAwardedToYou_proposed')} />
    return <TwoLine value={t('row.noOfferSent')} caption={t('row.empty')} />
  }
  const closeCell = (r) => {
    if (r.group === 'ended' || r.daysLeft < 0) return <TwoLine value={f.hijri(r.closesAt)} caption={t('row.deadlinePassed')} />
    return <TwoLine value={f.hijri(r.closesAt)} caption={f.daysLeft(r.daysLeft)} />
  }
  const canOpen = (r) => r.group !== 'ended'
  const menu = (r) => [
    r.group === 'awaiting' && { key: 'o', label: t('menu_proposed.sendOffer'), icon: 'send-2', onSelect: () => openOffer(r.id) },
    r.group === 'submitted' && { key: 'v', label: t('menu_proposed.viewOffer'), icon: 'eye', onSelect: () => openOffer(r.id) },
    r.soId && { key: 'so', label: t('menu_proposed.openSo'), icon: 'document-text', onSelect: () => router.push(`/sales-orders/${r.soId}`) },
  ].filter(Boolean)

  const columns = [
    { key: 'rfq', header: t('table.rfq'), mobile: 'title', cell: (r) => <TwoLine value={<bdi dir="ltr">{r.id}</bdi>} caption={t('row.buyerCaption', { buyer: f.pick(r.buyer), products: f.products(r.productsCount) })} /> },
    { key: 'supply', header: t('table.canSupply'), width: 200, mobile: 'meta', cell: supplyCell },
    { key: 'close', header: t('table.offersClose'), width: 170, hideBelow: 'lg', cell: closeCell },
    { key: 'status', header: t('table.status'), width: 130, mobile: 'status', cell: (r) => <Badge variant={INCOMING_TONE[r.group]} tone="soft">{t(`myStatus.${r.group}`)}</Badge> },
    { key: 'value', header: t('table.estValue'), width: 120, hideBelow: 'lg', cell: (r) => <span className="type-price text-foreground"><bdi>{f.money(r.estimate)}</bdi></span> },
  ]

  const onExport = () => {
    const head = [t('table.rfq'), t('table.canSupply'), t('table.offersClose'), t('table.status'), t('table.estValue')]
    const body = data.rows.map((r) => [r.id, `${r.have}/${r.total}`, r.closesAt ?? '', t(`myStatus.${r.group}`), (r.estimate / 100).toFixed(2)])
    downloadCsv(toCsv([head, ...body]), 'rfqs-incoming.csv')
  }

  return (
    <>
      <RfqPageTop tab="incoming" onExport={onExport} />
      <StockFilters variant="mobile" {...filterProps} />
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6">
        <StatCard data-tour="rfq-kpi-matching" label={t('kpi.matching')} icon="document-text" value={f.n(k.matching)} delta={k.matchingNew ? `+${f.n(k.matchingNew)}` : undefined} caption={t('kpi.ofOpenInMarket', { count: f.n(k.openInMarket) })} />
        <StatCard label={t('kpi.awaitingYourOffer')} icon="calendar-tick" trend="up" value={f.n(k.awaiting)} delta={k.awaiting ? f.n(k.awaiting) : undefined} caption={k.awaitingMaxDays != null ? t('kpi.allCloseWithin', { days: f.days(Math.max(1, k.awaitingMaxDays)) }) : undefined} />
        <StatCard data-tour="rfq-kpi-offers-sent" label={t('kpi.offersSent')} icon="wallet-money" trend="up" value={f.n(k.offersSent)} delta={k.offersSentDelta ? `${k.offersSentDelta > 0 ? '+' : '−'}${f.n(Math.abs(k.offersSentDelta))}` : undefined} tone={k.offersSentDelta < 0 ? 'secondary' : undefined} caption={t('kpi.thisMonth')} />
        <StatCard label={t('kpi.winRate')} icon="tick-circle" value={k.winRate != null ? formatPercent(k.winRate, { decimals: 0, locale: 'en' }) : '—'} caption={k.decided ? t('kpi.wonOf', { won: f.n(k.won), total: f.n(k.decided) }) : undefined} />
      </div>
      <StockFilters variant="desktop" {...filterProps} />
      <TableCard data-tour="rfq-incoming-table">
        {pg.total === 0 ? (
          <NoResults onClear={() => query.clear()} />
        ) : (
          <>
            <DataTable
              columns={columns} rows={pg.rows} caption={t('tabs.incoming')}
              onRowClick={(r) => (canOpen(r) ? openOffer(r.id) : r.soId && router.push(`/sales-orders/${r.soId}`))}
              rowLabel={(r) => `${ltr(r.id)} · ${f.pick(r.buyer)}`} actionsHeader={t('actions.more')}
              rowTour={(r) => (r === pg.rows.find((x) => x.group === 'awaiting') ? 'rfq-incoming-row' : r === pg.rows.find((x) => x.group === 'submitted') ? 'rfq-incoming-sent' : r === pg.rows.find((x) => x.soId) ? 'rfq-incoming-won' : undefined)}
              rowActions={(r) => (menu(r).length ? <RowMenu title={r.id} items={menu(r)} label={t('actions.more')} /> : null)}
            />
            <TableFooter text={t('table.showing', { from: pg.from, to: pg.to, total: pg.total })} page={pg.page} pages={pg.pages} hrefFor={query.hrefFor} />
          </>
        )}
      </TableCard>
      <OfferSheet sheet={data.sheet} today={data.today} onClose={closeOffer} />
    </>
  )
}
