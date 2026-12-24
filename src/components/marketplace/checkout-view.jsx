'use client'

// Marketplace checkout (map §2.6, 90:2818): 4 crumbs · Page Header · Columns [1fr 380]: Delivery card (branch, deliver-by
// Date Field + Hijri picker, note), Payment card (Radio Cards), approval alert (status-driven: market orders always
// need approval, decisions 44/47) · summary per provider + Confirm. The place-order write is checkoutLocked.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { DateField } from '@/components/nabdi/date-field'
import { PageHeader } from '@/components/nabdi/page-header'
import { PriceTag } from '@/components/nabdi/price-tag'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { useMarketError, useMarketFormat } from './use-market'

// `tour`: v1.5 guided tours hook on each Radio Card.
const METHODS = [
  { key: 'terms-30', icon: 'wallet-money', title: 'terms', help: 'termsHelp', tour: 'mkt-pay-terms' },
  { key: 'card', icon: 'card', title: 'card', help: 'cardHelp', tour: 'mkt-pay-card' },
  { key: 'bank', icon: 'money', title: 'bank', help: 'bankHelp', tour: 'mkt-pay-bank' },
]

/** Save a checkout field between visits (silent: the order itself re-validates everything). */
const saveDetails = (patch) => postAction('/api/actions/marketplace/cart-details', patch).catch(() => {})

export function CheckoutView({ data }) {
  const f = useMarketFormat()
  const { t } = f
  const router = useRouter()
  const errorText = useMarketError()
  const d = data.details
  const [branchId, setBranchId] = React.useState(d.branchId)
  const [deliverBy, setDeliverBy] = React.useState(d.deliverBy)
  const [note, setNote] = React.useState(f.pick(d.note))
  const overLimit = data.totalHalalas > data.creditAvailableHalalas
  const firstMethod = METHODS.find((m) => data.methods[m.key] && !(m.key === 'terms-30' && overLimit))?.key ?? 'terms-30'
  const [method, setMethod] = React.useState(data.methods[d.paymentMethod] && !(d.paymentMethod === 'terms-30' && overLimit) ? d.paymentMethod : firstMethod)
  const [errors, setErrors] = React.useState({})
  const [saving, setSaving] = React.useState(false)

  const validate = () => {
    const e = {}
    if (!branchId) e.branch = t('checkout.errors.branchRequired_proposed')
    if (!deliverBy) e.date = t('checkout.errors.dateRequired_proposed')
    else if (deliverBy < data.earliest) e.date = t('checkout.errors.dateTooEarly_proposed', { date: f.hijri(data.earliest) })
    return e
  }

  const place = async () => {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    try {
      const r = await postAction('/api/actions/marketplace/checkout', { branchId, deliverBy, paymentMethod: method, note })
      router.push(`/marketplace/placed?pos=${r.poIds.map(encodeURIComponent).join(',')}`)
    } catch (err) {
      setSaving(false)
      if (err.code === 'cartChanged') {
        notify.error(t('checkout.errors.cartChanged_proposed'), { action: { label: t('crumbs.cart'), onClick: () => router.push('/marketplace/cart') } })
      } else if (err.code === 'deliverByTooEarly') {
        setErrors({ date: t('checkout.errors.dateTooEarly_proposed', { date: f.hijri(data.earliest) }) })
      } else if (err.code === 'server' || err.code === 'network') {
        notify.error(t('checkout.errors.failed_proposed'))
      } else {
        notify.error(errorText(err.code))
      }
      router.refresh()
    }
  }

  const approver = data.approver ? f.pick(data.approver.name) : ''
  const methodHelp = (m) => (m.key === 'terms-30' ? t('checkout.payment.termsHelp', { amount: formatMoney(data.creditAvailableHalalas, f.locale) }) : t(`checkout.payment.${m.help}`))

  return (
    <>
      <PageCrumbs
        items={[
          { label: t('crumbs.home'), href: '/dashboard' },
          { label: t('crumbs.marketplace'), href: '/marketplace' },
          { label: t('crumbs.cart'), href: '/marketplace/cart' },
          { label: t('crumbs.checkout') },
        ]}
      />
      <PageHeader title={t('checkout.title')} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <Card className="min-w-0 gap-4" data-tour="mkt-delivery">
            <div className="flex flex-col gap-1">
              <CardTitle as="h2">{t('checkout.delivery.title')}</CardTitle>
              <CardDescription className="type-body-sm text-muted-foreground">{t('checkout.delivery.caption', { count: data.providerCount })}</CardDescription>
            </div>
            <div className="grid items-start gap-4 md:grid-cols-2">
              <Field data-invalid={!!errors.branch || undefined}>
                <FieldLabel required htmlFor="co-branch">{t('checkout.delivery.branch')}</FieldLabel>
                <ResponsiveSelect
                  id="co-branch" data-tour="mkt-co-branch" title={t('checkout.delivery.branch')} value={branchId ?? undefined} invalid={!!errors.branch}
                  onValueChange={(v) => {
                    setBranchId(v)
                    setErrors((x) => ({ ...x, branch: null }))
                    saveDetails({ deliveryBranchId: v })
                  }}
                  options={data.branches.map((b) => ({ value: b.id, label: b.area ? `${f.pick(b.name)} · ${f.pick(b.area).split(' · ')[0]}` : f.pick(b.name) }))}
                />
                <FieldError>{errors.branch}</FieldError>
              </Field>
              <Field data-invalid={!!errors.date || undefined}>
                <FieldLabel required htmlFor="co-date">{t('checkout.delivery.deliverBy')}</FieldLabel>
                <DateField
                  id="co-date" data-tour="mkt-co-date" value={deliverBy} today={data.today} minDate={data.earliest} invalid={!!errors.date} aria-describedby="co-date-d"
                  onChange={(v) => {
                    setDeliverBy(v)
                    setErrors((x) => ({ ...x, date: null }))
                    saveDetails({ deliverBy: v })
                  }}
                />
                {errors.date ? (
                  <FieldError id="co-date-d">{errors.date}</FieldError>
                ) : (
                  <FieldDescription id="co-date-d">{t('checkout.delivery.earliest', { date: f.hijri(data.earliest) })}</FieldDescription>
                )}
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="co-note">{t('checkout.delivery.note')}</FieldLabel>
              <Textarea
                id="co-note" data-tour="mkt-co-note" rows={1} maxLength={500} className="min-h-0" value={note} placeholder={t('checkout.delivery.notePlaceholder_proposed')}
                onChange={(e) => setNote(e.target.value)}
                onBlur={() => saveDetails({ note: note.trim() || null })}
              />
            </Field>
          </Card>

          <Card className="min-w-0 gap-4" data-tour="mkt-payment">
            <CardTitle as="h2" id="co-pay">{t('checkout.payment.title')}</CardTitle>
            <RadioGroup
              aria-labelledby="co-pay" value={method}
              onValueChange={(v) => {
                setMethod(v)
                saveDetails({ paymentMethod: v })
              }}
            >
              {METHODS.filter((m) => data.methods[m.key]).map((m) => (
                <RadioCard
                  key={m.key} value={m.key} data-tour={m.tour} icon={m.icon} title={t(`checkout.payment.${m.title}`)} description={methodHelp(m)}
                  disabled={m.key === 'terms-30' && overLimit}
                >
                  {m.key === 'terms-30' && overLimit && (
                    <span className="type-body-sm text-destructive">{t('checkout.payment.overLimit_proposed', { amount: formatMoney(data.creditAvailableHalalas, f.locale) })}</span>
                  )}
                </RadioCard>
              ))}
            </RadioGroup>
          </Card>

          {/* Figma shows «ينعتمد تلقائي»; market POs always need approval (decisions 44/47) → status-driven copy. */}
          <Alert variant="info">
            <AlertTitle>{t('checkout.approval.neededTitle_proposed')}</AlertTitle>
            <AlertDescription>{t('checkout.approval.neededBody_proposed', { approver })}</AlertDescription>
          </Alert>
        </div>

        <section aria-labelledby="co-sum" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-6">
          <h2 id="co-sum" className="type-title text-foreground">{t('cart.summary.title')}</h2>
          <dl className="flex flex-col gap-2.5">
            {data.groups.map((g) => (
              <SumLine key={g.providerId} label={t('checkout.summary.providerLine', { provider: f.pick(g.provider?.name), count: g.lines.length })} value={f.money2(g.netHalalas)} />
            ))}
            <SumLine label={t('cart.summary.delivery')} value={t('cart.summary.free')} className="text-success" />
            <SumLine label={t('cart.summary.vat')} value={f.money2(data.vatHalalas)} />
          </dl>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <span className="type-title text-foreground">{t('cart.summary.total')}</span>
            <PriceTag type="price" size="lg" amount={data.totalHalalas} decimals />
          </div>
          <Button size="xl" className="w-full" onClick={place} disabled={saving || data.hasGone} data-tour="mkt-place">
            <Icon name="tick-circle" size={20} />
            {t('actions.placeOrder')}
          </Button>
          <p className="text-center type-caption text-muted-foreground">{t('checkout.summary.note', { count: data.providerCount })}</p>
        </section>
      </div>
    </>
  )
}

function SumLine({ label, value, className }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('shrink-0 type-label-sm tabular-nums text-foreground', className)}>
        <bdi>{value}</bdi>
      </dd>
    </div>
  )
}
