'use client'

// Offer comparison card (local composition, map 3.D #1): provider + rating + tag · unit prices (strict cheapest in green)
// · terms (border-y) · totals box (Title total) · full-width Award button. h-full flex-col; the totals block is pushed to
// the bottom (mt-auto) so totals and buttons line up across the cards in a row.
import { formatPercent } from '@/lib/money'
import { shortName } from '@/lib/domain/compare'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Rating } from '@/components/supply/rating'
import { useCompareFormat } from './compare-frame'

const TAG_TONE = { pick: 'primary', cheapestOn: 'secondary', payOnDelivery: 'secondary', awarded: 'success' }

function Term({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="text-end type-label text-foreground">{value}</dd>
    </div>
  )
}

export function OfferCard({ card, productsCount, primary, awarded, isWinner, onAward, onOpenPo, tour }) {
  const f = useCompareFormat()
  const { t } = f
  const tag = card.tag
  const tagText =
    tag?.kind === 'pick' ? t('detail.tagPick')
      : tag?.kind === 'cheapestOn' ? t('detail.tagCheapestOn', { count: tag.count })
        : tag?.kind === 'payOnDelivery' ? t('detail.tagPayOnDelivery')
          : tag?.kind === 'awarded' ? t('detail.tagAwarded') : null
  const vat = card.gross - card.net
  return (
    <Card className="h-full gap-4" aria-labelledby={`oc-${card.id}`}>
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 id={`oc-${card.id}`} className="type-title text-card-foreground">{f.pick(card.provider)}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {card.rating != null && <Rating value={card.rating} className="type-label-sm text-foreground" />}
            {card.ordersFulfilled != null && <span className="type-caption text-muted-foreground">{t('detail.ordersFulfilled', { count: f.n(card.ordersFulfilled) })}</span>}
          </div>
        </div>
        {card.expired ? (
          <Badge variant="destructive" tone="soft" className="shrink-0">{t('detail.tagExpired_proposed')}</Badge>
        ) : (
          tagText && <Badge variant={TAG_TONE[tag.kind]} tone="soft" className="shrink-0">{tagText}</Badge>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="type-label-sm text-foreground">{t('detail.unitPriceBeforeVat')}</span>
        <dl className="flex flex-col gap-2">
          {card.prices.map((p) => (
            <div key={p.productId} className="flex items-baseline justify-between gap-3">
              <dt className="min-w-0 truncate type-body-sm text-muted-foreground" title={f.pick(p.name)}>{shortName(f.pick(p.name))}</dt>
              <dd className={cn('shrink-0 tabular-nums', p.cheapest ? 'type-label text-success' : 'type-body-sm text-foreground')}>
                <bdi>{p.priceHalalas != null ? f.money2(p.priceHalalas) : '—'}</bdi>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <dl className="flex flex-col gap-2 border-y border-border py-3">
        <Term
          label={t('detail.nearestExpiry')}
          value={card.expiry ? t('detail.expiryValue', { expiry: f.hijriMonth(card.expiry), months: card.expiryMonths ?? 0 }) : t('detail.noExpiry_proposed')}
        />
        <Term label={t('detail.delivery')} value={card.deliveryDays ? t('detail.deliveryValue', { days: card.deliveryDays, date: f.hijri(card.deliveryAt) }) : '—'} />
        <Term label={t('detail.payment')} value={f.payment(card.paymentTerms)} />
        <Term label={t('detail.covers')} value={t('detail.coversValue', { covered: f.n(card.covered), all: f.n(productsCount) })} />
      </dl>

      <div className="mt-auto flex flex-col gap-4">
        <dl className="flex flex-col gap-1.5 rounded-lg bg-muted p-3">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="type-body-sm text-muted-foreground">{t('detail.beforeVat')}</dt>
            <dd className="type-label tabular-nums text-foreground"><bdi>{f.money2(card.net)}</bdi></dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="type-body-sm text-muted-foreground">{t('detail.vat', { pct: formatPercent(15, { decimals: 0, locale: f.locale }) })}</dt>
            <dd className="type-label tabular-nums text-foreground"><bdi>{f.money2(vat)}</bdi></dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="type-body-sm text-muted-foreground">{t('detail.totalWithVat')}</dt>
            <dd className="type-title tabular-nums text-foreground"><bdi>{f.money2(card.gross)}</bdi></dd>
          </div>
        </dl>
        {awarded && isWinner ? (
          <Button className="w-full" onClick={onOpenPo} data-tour="cmp-open-po">
            <Icon name="document-text" size={16} />
            {t('actions.openPo')}
          </Button>
        ) : (
          <Button className="w-full" variant={primary && card.canAward ? 'default' : 'outline'} disabled={!card.canAward} onClick={onAward} data-tour={tour} aria-label={`${t('actions.awardThis')} · ${f.pick(card.provider)}`}>
            <Icon name="tick-circle" size={16} />
            {t('actions.awardThis')}
          </Button>
        )}
      </div>
    </Card>
  )
}
