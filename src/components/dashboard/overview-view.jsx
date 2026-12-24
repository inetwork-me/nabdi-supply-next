import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { pick, formatNumber } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { relativeDay } from '@/lib/domain/dashboard'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Empty } from '@/components/ui/empty'
import { KpiLink, SectionCard, OutlineLink } from './parts'
import { SalesChart, StockDonut } from './charts'
import { RowMenu } from './row-menu'
import { LINKS } from './links'
import { money, pct, qtyUnit, relText, deltaText, monthLabel } from './format'
import { deltaTone } from '@/lib/domain/dashboard'
import { ltr } from '@/lib/domain/ids'

/**
 * Money for a KPI in whole riyals; `compact` only for Stock value below lg (the 768 frame: «1.28 مليون ر.س»).
 * An unknown value shows «—», never «0 ر.س».
 */
export function KpiMoney({ value, locale, compact = false }) {
  if (value == null || Number.isNaN(value)) return <span aria-label="—">—</span>
  if (!compact) return money(value, locale)
  return (
    <>
      <span className="lg:hidden">{money(value, locale, { compact: true })}</span>
      <span className="max-lg:hidden">{money(value, locale)}</span>
    </>
  )
}

/** A stretched link over an Alert: the whole banner goes to `href` (map 2.D #5: Figma alerts carry no action). */
function LinkedAlert({ href, variant, title, tour, children }) {
  return (
    <Alert variant={variant} className="relative h-full transition-shadow hover:shadow-md">
      <AlertTitle>
        <Link href={href} data-tour={tour} className="text-inherit no-underline outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50">
          {title}
        </Link>
      </AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export async function OverviewView({ data, locale }) {
  const t = await getTranslations('dashboard')
  const { alerts, kpis, salesChart, stockChart, recommendations, today, months } = data
  const vs = t('common.vsLastMonth')

  const alertNodes = [
    alerts.expiring.count > 0 && (
      <LinkedAlert key="exp" href={LINKS.nearExpiry} tour="dash-alert-expiring" variant="warning" title={t('overview.alerts.expiringTitle', { count: alerts.expiring.count })}>
        {t('overview.alerts.expiringText', { amount: money(alerts.expiring.value, locale) })}
      </LinkedAlert>
    ),
    alerts.expired && (
      <LinkedAlert
        key="expired"
        href={LINKS.batch(alerts.expired.batch.id)}
        variant="destructive"
        title={alerts.expired.count > 1 ? t('overview.alerts.expiredTitleMany', { count: alerts.expired.count }) : t('overview.alerts.expiredTitle')}
      >
        {t('overview.alerts.expiredText', {
          product: pick(alerts.expired.product?.name, locale),
          id: ltr(alerts.expired.batch.id),
          when: relText(t, alerts.expired.batch.expiry, today, locale, { inline: true, range: 6 }),
        })}
      </LinkedAlert>
    ),
    alerts.offers && (
      <LinkedAlert key="offers" href={LINKS.compare(alerts.offers.rfqId)} variant="info" title={t('overview.alerts.offersTitle', { count: alerts.offers.count })}>
        {t('overview.alerts.offersText', {
          id: ltr(alerts.offers.rfqId),
          product: pick(alerts.offers.title ?? alerts.offers.product?.name, locale),
        })}
      </LinkedAlert>
    ),
  ].filter(Boolean)

  const monthName = monthLabel(months.current, locale)
  const recRows = recommendations.map((r) => ({ ...r, links: { edit: LINKS.rec(r.id, 'edit'), dismiss: LINKS.rec(r.id, 'dismiss'), math: LINKS.rec(r.id, 'math') } }))

  return (
    <>
      {alertNodes.length > 0 && (
        <section aria-label={t('overview.alerts.open')} data-tour="dash-alerts" className="grid items-stretch gap-4 lg:grid-cols-3">
          {alertNodes}
        </section>
      )}

      <section className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6" data-testid="kpis" data-tour="dash-kpis">
        <KpiLink
          href={LINKS.stock}
          tour="dash-kpi-stock"
          label={t('overview.kpi.stockValue')}
          icon="box"
          value={<KpiMoney value={kpis.stockValue.value} locale={locale} compact />}
          delta={deltaText(kpis.stockValue.delta, locale)}
          tone={deltaTone(kpis.stockValue.delta)}
          trend={kpis.stockValue.delta > 0 ? 'up' : 'neutral'}
          caption={kpis.stockValue.delta != null ? vs : undefined}
        />
        <KpiLink href={LINKS.listings} label={t('overview.kpi.listed')} icon="shop" value={<KpiMoney value={kpis.listed.value} locale={locale} />} />
        <KpiLink
          href={LINKS.reports}
          label={t('overview.kpi.salesMonth')}
          icon="money"
          value={<KpiMoney value={kpis.sales.value} locale={locale} />}
          delta={deltaText(kpis.sales.delta, locale)}
          tone={deltaTone(kpis.sales.delta)}
          trend="up"
          caption={kpis.sales.delta != null ? vs : undefined}
        />
        <KpiLink
          href={LINKS.reports}
          label={t('overview.kpi.netProfit')}
          icon="wallet-money"
          value={<KpiMoney value={kpis.profit.value} locale={locale} />}
          delta={deltaText(kpis.profit.delta, locale)}
          tone={deltaTone(kpis.profit.delta)}
          trend="up"
          caption={kpis.profit.marginPct != null ? t('overview.kpi.margin', { pct: pct(kpis.profit.marginPct, locale) }) : undefined}
        />
        <KpiLink
          href={LINKS.nearExpiry}
          label={t('overview.kpi.nearExpiry')}
          icon="timer-1"
          value={<KpiMoney value={kpis.nearExpiry.value} locale={locale} />}
          delta={formatNumber(kpis.nearExpiry.count)}
          tone="secondary"
          caption={t('overview.kpi.nearExpiryCaption')}
        />
        <KpiLink
          href={LINKS.rfq}
          label={t('overview.kpi.openRfqs')}
          icon="clipboard-text"
          value={formatNumber(kpis.openRfqs.count)}
          delta={formatNumber(kpis.openRfqs.withNew)}
          tone="secondary"
          caption={t('overview.kpi.openRfqsCaption')}
        />
      </section>

      <section className="grid items-stretch gap-4 lg:grid-cols-[616fr_480fr] lg:gap-6">
        <SalesChart
          series={salesChart.series}
          delta={salesChart.delta}
          isBest={salesChart.isBest}
          current={salesChart.current}
          monthName={monthName}
          year={months.current.slice(0, 4)}
        />
        <StockDonut {...stockChart} />
      </section>

      <SectionCard
        title={t('overview.recs.title')}
        subtitle={t('overview.recs.subtitle')}
        action={
          <OutlineLink href={LINKS.assistant} arrow tour="dash-all-recs">
            {t('common.allRecommendations')}
          </OutlineLink>
        }
      >
        <DataTable
          caption={t('overview.recs.title')}
          rows={recRows}
          rowHref={(r) => LINKS.rec(r.id)}
          rowTour={(r, i) => (i === 0 ? 'dash-rec-first' : undefined)}
          rowLabel={(r) => `${pick(r.product?.name, locale)} · ${recText(t, r, locale)}`}
          actionsHeader={t('common.rowMenu')}
          rowActions={(r) => <RowMenu label={pick(r.product?.name, locale)} title={pick(r.title, locale)} rec={{ id: r.id, title: pick(r.title, locale), links: r.links }} />}
          empty={<Empty icon="magic-star" title={t('overview.recs.empty')} />}
          columns={[
            {
              key: 'product',
              header: t('overview.recs.colProduct'),
              mobile: 'title',
              cell: (r) => <TwoLine value={pick(r.product?.name, locale)} caption={recCaption(t, r, today, locale)} />,
            },
            { key: 'rec', header: t('overview.recs.colRecommendation'), width: 200, mobile: 'meta', className: 'type-body-sm', cell: (r) => recText(t, r, locale) },
            { key: 'why', header: t('overview.recs.colReason'), width: 170, hideBelow: 'lg', className: 'type-body-sm', cell: (r) => recReason(t, r, today) },
            { key: 'type', header: t('overview.recs.colType'), width: 130, hideBelow: 'lg', mobile: 'status', cell: (r) => <RecBadge t={t} type={r.type} /> },
            { key: 'impact', header: t('overview.recs.colImpact'), width: 120, mobile: 'amount', cell: (r) => <Impact t={t} r={r} locale={locale} /> },
          ]}
        />
      </SectionCard>
    </>
  )
}

const REC_BADGE = {
  list: ['primary', 'typeList'],
  'drop-price': ['sale', 'typeDrop'],
  reorder: ['info', 'typeReorder'],
  'sell-first': ['warning', 'typeSellFirst'],
  'write-off': ['destructive', 'typeWriteOff'],
}

function RecBadge({ t, type }) {
  const [variant, key] = REC_BADGE[type] ?? ['secondary', 'typeList']
  return (
    <Badge variant={variant} tone="soft">
      {t(`overview.recs.${key}`)}
    </Badge>
  )
}

function recCaption(t, r, today, locale) {
  const id = r.batchId ? ltr(r.batchId) : ''
  if (r.type === 'reorder') return t('overview.recs.captionCover', { days: formatNumber(Math.floor(r.inputs?.coverDays ?? 0)) })
  if ((r.type === 'drop-price' || r.type === 'sell-first' || r.type === 'write-off') && r.batch?.expiry)
    return t('overview.recs.captionExpiry', { id, date: formatHijri(r.batch.expiry, locale, { year: false }) })
  return t('overview.recs.captionList', { id, qty: qtyUnit(t, r.stock ?? r.action?.qty ?? 0, r.product, locale) })
}

export function recText(t, r, locale) {
  const qty = qtyUnit(t, r.action?.qty ?? 0, r.product, locale)
  const price = r.action?.priceHalalas != null ? money(r.action.priceHalalas, locale, { decimals: 'auto' }) : ''
  switch (r.type) {
    case 'drop-price':
      return t('overview.recs.doDrop', { pct: pct(r.action?.discountPct ?? 0, locale, { decimals: 0 }), qty })
    case 'reorder':
      return t('overview.recs.doReorder', { qty })
    case 'sell-first':
      return t('overview.recs.doSellFirst', { qty, price })
    case 'write-off':
      return t('overview.recs.doWriteOff', { qty })
    default:
      return t('overview.recs.doList', { qty, price })
  }
}

function recReason(t, r, today) {
  if (r.type === 'reorder') return t('overview.recs.whyBelowReorder')
  if (r.type === 'write-off') return t('overview.recs.whyExpired')
  if ((r.type === 'drop-price' || r.type === 'sell-first') && r.batch?.expiry) {
    const days = relativeDay(r.batch.expiry, today, { range: 0 }).days
    return t('overview.recs.whyExpiry', { days: formatNumber(days) })
  }
  return t('overview.recs.whySurplus', { days: formatNumber(Math.round(r.inputs?.coverDays ?? 0)) })
}

function Impact({ t, r, locale }) {
  if (r.type === 'reorder') {
    return <span className="whitespace-nowrap type-price text-foreground">{t('overview.recs.impactCost', { amount: money(r.action?.costHalalas ?? 0, locale) })}</span>
  }
  const v = r.effect?.profitHalalas ?? 0
  return (
    <span className={cn('whitespace-nowrap type-price', v > 0 ? 'text-success' : v < 0 ? 'text-destructive' : 'text-foreground')}>
      {money(v, locale, { sign: 'always' })}
    </span>
  )
}
