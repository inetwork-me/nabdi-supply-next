import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { pick, formatNumber, formatTime } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { deltaTone, poDelivery, relativeDay } from '@/lib/domain/dashboard'
import { poTotalWithVat } from '@/lib/domain/po-status'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { Progress } from '@/components/ui/progress'
import { Empty } from '@/components/ui/empty'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { KpiLink, SectionCard, OutlineLink } from './parts'
import { KpiMoney } from './overview-view'
import { RowMenu } from './row-menu'
import { LINKS } from './links'
import { Clip } from './parts'
import { money, pct, qtyUnit, relText, deltaText, hijriDayMonth } from './format'

const PO_BADGE = {
  draft: 'secondary',
  'pending-approval': 'warning',
  approved: 'warning',
  accepted: 'info',
  preparing: 'warning',
  shipped: 'info',
  delivered: 'success',
  closed: 'secondary',
  cancelled: 'destructive',
}

/** Row button: the first row of a card is the primary (Default), the others Outline (map §2.2). */
function RowButton({ href, primary, children }) {
  return (
    <Button variant={primary ? 'default' : 'outline'} size="sm" asChild>
      <Link href={href}>{children}</Link>
    </Button>
  )
}

export async function PurchasingView({ data, locale }) {
  const t = await getTranslations('dashboard')
  const { kpis, decisions, stockAlerts, orders, today } = data
  const ship = kpis.inShipping.next
  const arrives = ship ? relativeDay(ship.date, today) : null
  const arrivesText = arrives
    ? arrives.kind === 'today' || arrives.kind === 'tomorrow' || arrives.kind === 'inDays'
      ? t(`purchasing.kpi.arrives.${arrives.kind}`)
      : t('purchasing.kpi.arrives.date', { date: hijriDayMonth(ship.date, locale) })
    : undefined

  return (
    <>
      <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6" data-testid="kpis">
        <KpiLink
          href={LINKS.rfq}
          label={t('purchasing.kpi.inPricing')}
          icon="clipboard-text"
          value={formatNumber(kpis.inPricing.count)}
          delta={formatNumber(kpis.inPricing.offers)}
          tone="secondary"
          caption={t('purchasing.kpi.inPricingCaption')}
        />
        <KpiLink
          href={LINKS.purchaseOrders}
          label={t('purchasing.kpi.inShipping')}
          icon="truck-fast"
          value={formatNumber(kpis.inShipping.count)}
          delta={ship ? formatNumber(ship.count) : undefined}
          tone="secondary"
          caption={arrivesText}
        />
        <KpiLink
          href={LINKS.invoicesPurchases}
          label={t('purchasing.kpi.purchasesMonth')}
          icon="bag-2"
          value={<KpiMoney value={kpis.purchases.value} locale={locale} />}
          delta={deltaText(kpis.purchases.delta, locale)}
          tone={deltaTone(kpis.purchases.delta)}
          trend="up"
          caption={kpis.purchases.delta != null ? t('common.vsLastMonth') : undefined}
        />
        <KpiLink
          href={LINKS.reports}
          label={t('purchasing.kpi.savings')}
          icon="discount-circle"
          value={<KpiMoney value={kpis.savings.value} locale={locale} />}
          delta={kpis.savings.pct != null ? pct(kpis.savings.pct, locale) : undefined}
          tone={deltaTone(kpis.savings.pct)}
          trend="up"
          caption={t('purchasing.kpi.savingsCaption')}
        />
      </section>

      <section className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <SectionCard data-tour="dash-decisions" gap="gap-2" title={t('purchasing.decisions.title')} subtitle={decisions.length ? t('purchasing.decisions.subtitle', { count: decisions.length }) : undefined}>
          {decisions.length ? (
            <ListRows>
              {decisions.map((d, i) => (
                <Decision key={d.kind} d={d} primary={i === 0} t={t} locale={locale} />
              ))}
            </ListRows>
          ) : (
            <Empty icon="tick-circle" title={t('purchasing.decisions.empty')} />
          )}
        </SectionCard>

        <SectionCard
          gap="gap-2"
          title={t('purchasing.alerts.title')}
          subtitle={t('purchasing.alerts.subtitle', { count: stockAlerts.count })}
          action={
            stockAlerts.count > 0 && (
              <OutlineLink href={LINKS.rfqFromReorder} icon="clipboard-text">
                {t('purchasing.alerts.rfqAll')}
              </OutlineLink>
            )
          }
        >
          {stockAlerts.rows.length ? (
            <ListRows>
              {stockAlerts.rows.map((r) => {
                const qty = qtyUnit(t, r.qty, r.product, locale)
                const days = formatNumber(r.days ?? 0)
                const cover = (r.days ?? 0) <= 0 ? 'zero' : 'other'
                const name = pick(r.product.name, locale)
                return (
                  <Link key={r.productId} href={LINKS.product(r.productId)} className="block rounded-md text-inherit no-underline outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50">
                    <ListRow
                      title={name}
                      meta={r.limit != null ? t('purchasing.alerts.row', { qty, limit: formatNumber(r.limit), days, cover }) : t('purchasing.alerts.rowNoLimit', { qty, days, cover })}
                      trailing={r.progress != null && <Progress value={r.progress} className="w-[120px]" aria-label={name} />}
                    />
                  </Link>
                )
              })}
            </ListRows>
          ) : (
            <Empty icon="box-tick" title={t('purchasing.alerts.empty')} />
          )}
          <div className="mt-auto pt-2">
            <Badge variant="outline" tone="solid">
              <Icon name="magic-star" />
              {t('purchasing.alerts.autoReorderSoon')}
            </Badge>
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title={t('purchasing.orders.title')}
        action={
          <OutlineLink href={LINKS.purchaseOrders} arrow>
            {t('purchasing.orders.all')}
          </OutlineLink>
        }
      >
        <DataTable
          caption={t('purchasing.orders.title')}
          rows={orders}
          rowHref={(po) => LINKS.po(po.id)}
          rowLabel={(po) => `${po.id} · ${pick(po.provider?.name, locale)}`}
          actionsHeader={t('common.rowMenu')}
          rowActions={(po) => (
            <RowMenu
              label={po.id}
              title={po.id}
              items={[
                { key: 'open', label: t('purchasing.orders.open'), icon: 'document-text', href: LINKS.po(po.id) },
                ...(po.status === 'shipped' || po.status === 'delivered'
                  ? [{ key: 'receive', label: t('purchasing.orders.receive'), icon: 'box-tick', href: LINKS.receive(po.id) }]
                  : []),
                { key: 'track', label: t('purchasing.orders.track'), icon: 'truck-fast', href: LINKS.po(po.id) },
              ]}
            />
          )}
          columns={[
            {
              key: 'order',
              header: t('purchasing.orders.colOrder'),
              mobile: 'title',
              cell: (po) => <TwoLine value={ltr(po.id)} caption={pick(po.provider?.name, locale)} />,
            },
            { key: 'items', header: t('purchasing.orders.colItems'), width: 200, hideBelow: 'lg', mobile: 'meta', className: 'type-body-sm', cell: (po) => <Clip max>{poItems(t, po, locale)}</Clip> },
            { key: 'delivery', header: t('purchasing.orders.colDelivery'), width: 170, mobile: 'meta', className: 'type-body-sm', cell: (po) => poDeliveryText(t, po, today, locale) },
            {
              key: 'status',
              header: t('purchasing.orders.colStatus'),
              width: 130,
              mobile: 'status',
              cell: (po) => (
                <Badge variant={PO_BADGE[po.status] ?? 'secondary'} tone="soft">
                  {t(`purchasing.orders.status.${po.status}`)}
                </Badge>
              ),
            },
            { key: 'value', header: t('purchasing.orders.colValue'), width: 120, mobile: 'amount', className: 'type-body-sm', cell: (po) => money(poTotalWithVat(po), locale) },
          ]}
        />
      </SectionCard>
    </>
  )
}

function Decision({ d, primary, t, locale }) {
  if (d.kind === 'offers') {
    return (
      <ListRow
        icon="arrow-swap-horizontal"
        tone="primary"
        title={t('purchasing.decisions.offersTitle', { count: d.count })}
        meta={t('purchasing.decisions.offersMeta', { id: ltr(d.rfq.id), product: pick(d.rfq.title ?? d.product?.name, locale), amount: money(d.bestNet, locale) })}
        trailing={<RowButton href={LINKS.compare(d.rfq.id)} primary={primary}>{t('purchasing.decisions.compare')}</RowButton>}
      />
    )
  }
  if (d.kind === 'arrived') {
    return (
      <ListRow
        icon="truck"
        tone="info"
        title={t('purchasing.decisions.arrivedTitle')}
        meta={t('purchasing.decisions.arrivedMeta', { id: ltr(d.po.id), provider: pick(d.provider?.name, locale), time: formatTime(d.po.arrivedAt, locale) })}
        trailing={<RowButton href={LINKS.receive(d.po.id)} primary={primary}>{t('purchasing.decisions.receive')}</RowButton>}
      />
    )
  }
  return (
    <ListRow
      icon="refresh"
      tone="warning"
      title={t('purchasing.decisions.returnTitle')}
      meta={t('purchasing.decisions.returnMeta', { id: ltr(d.ret.id), offer: pick(d.ret.offer, locale) })}
      trailing={<RowButton href={LINKS.ret(d.ret.id)} primary={primary}>{t('purchasing.decisions.review')}</RowButton>}
    />
  )
}

function poItems(t, po, locale) {
  const lines = po.lines ?? []
  if (lines.length > 1) return t('purchasing.orders.itemsMore', { product: pick(po.title, locale), count: formatNumber(lines.length) })
  return `${pick(po.firstProduct?.name ?? po.title, locale)} · ${qtyUnit(t, lines[0]?.qty ?? 0, po.firstProduct, locale)}`
}

function poDeliveryText(t, po, today, locale) {
  const d = poDelivery(po)
  if (d.arrived) {
    return d.date === today ? t('purchasing.orders.arrivedToday') : t('purchasing.orders.arrivedOn', { date: relText(t, d.date, today, locale, { inline: true }) })
  }
  return relText(t, d.date, today, locale)
}
