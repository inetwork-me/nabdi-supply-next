'use client'

// Order placed (map §2.7, 90:3538): crumb · Page Header · centred Card 560 (success tile, title, body, one row per PO,
// total, actions). Status-driven copy: market POs wait for approval (decisions 44/47), so the pending `_proposed`
// texts show whenever a PO is pending-approval. Reads the POs from `?pos=` (reload-safe).
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { ActionGroup, PageHeader } from '@/components/nabdi/page-header'
import { ListRow } from '@/components/supply/list-row'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { useMarketFormat } from './use-market'

export function PlacedView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const crumbs = (
    <PageCrumbs
      items={[
        { label: t('crumbs.home'), href: '/dashboard' },
        { label: t('crumbs.marketplace'), href: '/marketplace' },
        { label: t('crumbs.placed') },
      ]}
    />
  )
  const shop = (
    <Button key="s" variant="outline" asChild className="max-md:h-11">
      <Link href="/marketplace">
        <Icon name="shop" size={16} />
        {t('actions.continueShopping')}
      </Link>
    </Button>
  )
  if (!data) {
    return (
      <>
        {crumbs}
        <Card className="min-h-[416px] items-center justify-center">
          <Empty icon="receipt-2" title={t('cart.empty.title_proposed')} action={shop} />
        </Card>
      </>
    )
  }
  const count = data.rows.length
  const approver = data.approver ? f.pick(data.approver.name) : ''
  return (
    <>
      {crumbs}
      <PageHeader
        title={t('placed.title')}
        description={data.pending ? t('placed.subtitlePending_proposed', { count, approver }) : t('placed.subtitleApproved', { count })}
      />
      <Card className="mx-auto w-full max-w-[560px] items-stretch gap-5 text-center md:p-8">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-success-soft text-success" aria-hidden="true">
          <Icon name="tick-circle" size={28} />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="type-h3 text-foreground">{data.pending ? t('placed.cardTitlePending_proposed') : t('placed.cardTitle')}</h2>
          <p className="type-body-sm text-muted-foreground">{data.pending ? t('placed.cardBodyPending_proposed', { approver }) : t('placed.cardBody')}</p>
        </div>
        <ul className="flex flex-col gap-3 text-start">
          {data.rows.map((r) => (
            <li key={r.id} className="relative rounded-xl border border-border px-4 transition-colors hover:bg-muted/50 has-[a:focus-visible]:ring-[3px] has-[a:focus-visible]:ring-ring/50">
              <ListRow
                icon="receipt-2"
                title={
                  <Link href={`/purchase-orders/${encodeURIComponent(r.id)}`} className="outline-none after:absolute after:inset-0 after:rounded-xl">
                    {f.pick(r.provider?.name)}
                  </Link>
                }
                meta={t('placed.poMeta', { count: r.lineCount, date: f.hijri(r.expectedAt) })}
                trailing={
                  <div className="flex flex-col items-end gap-0.5">
                    <span className="type-price tabular-nums text-foreground"><bdi>{f.money2(r.totalHalalas)}</bdi></span>
                    <bdi dir="ltr" className="type-caption text-muted-foreground">{r.id}</bdi>
                  </div>
                }
              />
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-4 text-start">
          <span className="type-body-sm text-muted-foreground">{t('placed.total', { method: t(`placed.method.${data.method ?? 'terms-30'}`) })}</span>
          <span className="type-price-lg tabular-nums text-foreground"><bdi>{f.money2(data.totalHalalas)}</bdi></span>
        </div>
        <ActionGroup className="justify-center max-md:flex-nowrap max-md:*:flex-1">
          {shop}
          <Button key="p" asChild className="max-md:h-11">
            <Link href={data.pending ? '/purchase-orders/approval' : '/purchase-orders'}>
              <Icon name="receipt-2" size={16} />
              {t('actions.trackPos')}
            </Link>
          </Button>
        </ActionGroup>
      </Card>
    </>
  )
}
