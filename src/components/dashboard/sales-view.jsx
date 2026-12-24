import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { pick, formatNumber, daysBetween } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { deltaTone, riyadhDate } from '@/lib/domain/dashboard'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { KpiLink, SectionCard, OutlineLink } from './parts'
import { KpiMoney } from './overview-view'
import { RowMenu } from './row-menu'
import { LINKS } from './links'
import { Clip } from './parts'
import { money, pct, qtyUnit, relText, deltaText, ptsText } from './format'

const SO_BADGE = {
  new: 'primary',
  accepted: 'info',
  preparing: 'warning',
  ready: 'info',
  shipped: 'info',
  delivered: 'success',
  late: 'destructive',
  declined: 'secondary',
  cancelled: 'secondary',
}

function RowButton({ href, primary, children }) {
  return (
    <Button variant={primary ? 'default' : 'outline'} size="sm" asChild>
      <Link href={href}>{children}</Link>
    </Button>
  )
}

export async function SalesView({ data, locale }) {
  const t = await getTranslations('dashboard')
  const { kpis, incoming, shipping, orders, today } = data
  const prep = kpis.prepTime

  return (
    <>
      <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6" data-testid="kpis" data-tour="dash-sales-kpis">
        <KpiLink
          href={LINKS.reports}
          label={t('sales.kpi.salesValue')}
          icon="money"
          value={<KpiMoney value={kpis.sales.value} locale={locale} />}
          delta={deltaText(kpis.sales.delta, locale)}
          tone={deltaTone(kpis.sales.delta)}
          trend="up"
          caption={kpis.sales.delta != null ? t('common.vsLastMonth') : undefined}
        />
        <KpiLink
          href={LINKS.incoming}
          label={t('sales.kpi.winRate')}
          icon="cup"
          value={kpis.winRate.pct != null ? pct(kpis.winRate.pct, locale, { decimals: 0 }) : '—'}
          delta={ptsText(kpis.winRate.delta) ?? undefined}
          tone={deltaTone(kpis.winRate.delta)}
          trend="up"
          caption={kpis.winRate.delta != null ? t('sales.kpi.winRateCaption') : t('sales.kpi.winRateCaptionNoDelta')}
        />
        <KpiLink
          href={LINKS.salesOrders}
          label={t('sales.kpi.fillRate')}
          icon="tick-circle"
          value={kpis.fillRate.pct != null ? pct(kpis.fillRate.pct, locale, { decimals: 0 }) : '—'}
          delta={ptsText(kpis.fillRate.delta) ?? undefined}
          tone={deltaTone(kpis.fillRate.delta)}
          trend="up"
          caption={kpis.fillRate.delta != null ? t('sales.kpi.fillRateCaption') : undefined}
        />
        <KpiLink
          href={LINKS.soInProgress}
          label={t('sales.kpi.prepTime')}
          icon="timer-1"
          value={prep.days != null ? t('sales.kpi.prepTimeValue', { n: formatNumber(prep.days, { decimals: 1, min: 1 }) }) : '—'}
          delta={formatNumber(prep.target)}
          tone={prep.days == null ? 'secondary' : prep.days <= prep.target ? 'success' : 'warning'}
          caption={t('sales.kpi.prepTimeCaption')}
        />
      </section>

      <section className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
        <SectionCard
          data-tour="dash-incoming"
          gap="gap-2"
          title={t('sales.incoming.title')}
          subtitle={t('sales.incoming.subtitle', { count: incoming.count })}
          action={
            <OutlineLink href={LINKS.incoming} arrow>
              {t('sales.incoming.all')}
            </OutlineLink>
          }
        >
          {incoming.rows.length ? (
            <ListRows>
              {incoming.rows.map((r, i) => (
                <ListRow
                  key={r.id}
                  icon="clipboard-text"
                  tone="primary"
                  title={<Clip>{t('sales.incoming.rowTitle', { id: ltr(r.id), buyer: pick(r.buyer?.name, locale) })}</Clip>}
                  meta={<Clip>{t('sales.incoming.rowMeta', {
                    first: `${pick(r.firstProduct?.name, locale)} ${qtyUnit(t, r.lines[0]?.qty ?? 0, r.firstProduct, locale)}`,
                    more: r.lines.length > 1 ? t('sales.incoming.moreItems', { count: r.lines.length - 1 }) : '',
                    closes: closesText(t, r.closesAt, today),
                  })}</Clip>}
                  trailing={<RowButton href={LINKS.sendOffer(r.id)} primary={i === 0}>{t('sales.incoming.sendOffer')}</RowButton>}
                />
              ))}
            </ListRows>
          ) : (
            <Empty icon="clipboard-text" title={t('sales.incoming.empty')} />
          )}
        </SectionCard>

        <SectionCard data-tour="dash-shipping" gap="gap-2" title={t('sales.shipping.title')} subtitle={t('sales.shipping.subtitle')}>
          <ShippingRows t={t} shipping={shipping} today={today} locale={locale} />
        </SectionCard>
      </section>

      <SectionCard
        data-tour="dash-so-table"
        title={t('sales.orders.title')}
        action={
          <OutlineLink href={LINKS.salesOrders} arrow>
            {t('sales.orders.all')}
          </OutlineLink>
        }
      >
        <DataTable
          caption={t('sales.orders.title')}
          rows={orders}
          rowHref={(so) => LINKS.so(so.id)}
          rowLabel={(so) => `${so.id} · ${pick(so.buyer?.name, locale)}`}
          actionsHeader={t('common.rowMenu')}
          rowActions={(so) => (
            <RowMenu
              label={so.id}
              title={so.id}
              items={[
                { key: 'open', label: t('sales.orders.open'), icon: 'document-text', href: LINKS.so(so.id), tour: 'dash-so-open' },
                ...(so.display === 'ready' ? [{ key: 'waybill', label: t('sales.shipping.printWaybill'), icon: 'printer', href: LINKS.so(so.id) }] : []),
              ]}
            />
          )}
          columns={[
            { key: 'order', header: t('sales.orders.colOrder'), mobile: 'title', cell: (so) => <TwoLine value={ltr(so.id)} caption={pick(so.buyer?.name, locale)} /> },
            {
              key: 'items',
              header: t('purchasing.orders.colItems'),
              width: 200,
              hideBelow: 'lg',
              mobile: 'meta',
              className: 'type-body-sm',
              cell: (so) => <Clip max>{
                so.lines.length > 1
                  ? t('purchasing.orders.itemsMore', { product: pick(so.firstProduct?.name, locale), count: formatNumber(so.lines.length) })
                  : `${pick(so.firstProduct?.name, locale)} · ${qtyUnit(t, so.lines[0]?.qty ?? 0, so.firstProduct, locale)}`}</Clip>,
            },
            { key: 'due', header: t('sales.orders.colDue'), width: 170, mobile: 'meta', className: 'type-body-sm', cell: (so) => dueText(t, so, today, locale) },
            {
              key: 'status',
              header: t('purchasing.orders.colStatus'),
              width: 130,
              mobile: 'status',
              cell: (so) => (
                <Badge variant={SO_BADGE[so.display] ?? 'secondary'} tone="soft">
                  {t(`sales.orders.status.${so.display}`)}
                </Badge>
              ),
            },
            { key: 'value', header: t('purchasing.orders.colValue'), width: 120, mobile: 'amount', className: 'type-body-sm', cell: (so) => money(so.totalHalalas, locale) },
          ]}
        />
      </SectionCard>
    </>
  )
}

function ShippingRows({ t, shipping, today, locale }) {
  const rows = []
  const { ready, shipped, late } = shipping
  if (ready.length) {
    const ids = ready.map((s) => ltr(s.id))
    rows.push(
      <ListRow
        key="ready"
        icon="box"
        tone="info"
        title={t('sales.shipping.ready', { count: formatNumber(ready.length) })}
        meta={ids.length === 1 ? t('sales.shipping.readyOne', { a: ids[0] }) : ids.length === 2 ? t('sales.shipping.readyMeta', { a: ids[0], b: ids[1] }) : t('sales.shipping.readyMany', { count: formatNumber(ids.length) })}
        trailing={<RowButton href={ready.length === 1 ? LINKS.so(ready[0].id) : LINKS.soInProgress}>{t('sales.shipping.printWaybill')}</RowButton>}
      />,
    )
  }
  if (shipped.count) {
    rows.push(
      <ListRow
        key="shipped"
        icon="truck-fast"
        tone="success"
        title={t('sales.shipping.shipped', { count: formatNumber(shipped.count) })}
        meta={
          shipped.latest
            ? t('sales.shipping.shippedMeta', { id: ltr(shipped.latest.id), when: relText(t, riyadhDate(shipped.latest.deliveredAt), today, locale, { inline: true }) })
            : t('sales.shipping.shippedMetaNone')
        }
        trailing={<RowButton href={LINKS.soInProgress}>{t('sales.shipping.track')}</RowButton>}
      />,
    )
  }
  if (late.length) {
    rows.push(
      <ListRow
        key="late"
        icon="danger"
        tone="destructive"
        title={t('sales.shipping.late', { count: formatNumber(late.length) })}
        meta={t('sales.shipping.lateMeta', { id: ltr(late[0].so.id), days: late[0].days })}
        trailing={<RowButton href={LINKS.so(late[0].so.id)}>{t('sales.shipping.followUp')}</RowButton>}
      />,
    )
  }
  if (!rows.length) return <Empty icon="truck-fast" title={t('sales.shipping.empty')} />
  return <ListRows>{rows}</ListRows>
}

function closesText(t, closesAt, today) {
  if (!closesAt) return ''
  const days = daysBetween(today, closesAt.slice(0, 10))
  if (days < 0) return t('sales.incoming.closes.closed')
  if (days === 0) return t('sales.incoming.closes.today')
  if (days === 1) return t('sales.incoming.closes.tomorrow')
  return t('sales.incoming.closes.inDays', { days })
}

function dueText(t, so, today, locale) {
  if (so.status === 'delivered') {
    const d = riyadhDate(so.deliveredAt)
    return d === today ? t('sales.orders.deliveredToday') : t('sales.orders.deliveredOn', { date: relText(t, d, today, locale, { inline: true }) })
  }
  return relText(t, so.dueAt, today, locale)
}
