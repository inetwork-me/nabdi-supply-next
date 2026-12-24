'use client'

// Receive page (Figma AR 75:3109 · EN 78:31613 · 768 76:5788 / 78:32546; map §5.4–5.7).
// Lines card (form grid at 1440, one block per product below 1024) → Receiver + Summary cards (equal height) →
// Save draft / Confirm receipt → Confirm dialog → POST /api/actions/receiving/confirm → toast → Receipts tab.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { addDays } from '@/lib/dates'
import { formatPercent, VAT_RATE } from '@/lib/money'
import { CONDITIONS, lineOutcome, receiveTotals, validateReceive } from '@/lib/domain/receiving'
import { ltr } from '@/lib/domain/ids'
import { notify } from '@/components/nabdi/notify'
import { PageHeader, ActionGroup } from '@/components/nabdi/page-header'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { SummaryBox } from '@/components/supply/summary-box'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Icon } from '@/components/icons'
import { ConfirmDialog } from './confirm-dialog'
import { conditionKey, useErrorText, useReceivingFormat } from './use-receiving'

const toInt = (s) => (s === '' || s == null ? NaN : Number.parseInt(s, 10))

export function ReceiveView({ data }) {
  const t = useTranslations('receiving')
  const f = useReceivingFormat(data.po.branch ? [data.po.branch] : [])
  const errText = useErrorText()
  const router = useRouter()
  const po = data.po
  const branchName = f.branch(po.branchId)

  const [lines, setLines] = React.useState(() =>
    data.lines.map((l) => ({ received: String(l.received), batchId: l.batchId ?? '', expiry: l.expiry ?? null, condition: l.condition ?? 'good' })),
  )
  const [byUserId, setBy] = React.useState(data.receiver.byUserId ?? '')
  const [receivedOn, setOn] = React.useState(data.receiver.receivedOn)
  const [note, setNote] = React.useState(data.receiver.note ?? '')
  const [openReturn, setOpenReturn] = React.useState(data.receiver.openReturn !== false)
  const [errors, setErrors] = React.useState({})
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [pending, setPending] = React.useState(null)

  const model = data.lines.map((l, i) => ({
    ...l, productId: l.productId, ordered: l.ordered, received: toInt(lines[i].received), batchId: lines[i].batchId,
    expiry: lines[i].expiry, condition: lines[i].condition,
  }))
  const outcomes = model.map((l) => lineOutcome({ ...l, received: Number.isNaN(l.received) ? 0 : l.received }))
  const totals = receiveTotals(model.map((l, i) => ({ ...l, received: outcomes[i].good })))
  const diff = totals.damaged + totals.short
  const affected = model.map((l, i) => ({ l, o: outcomes[i] })).filter((x) => x.o.damaged + x.o.short > 0)
  const oneUnit = (xs) => (new Set(xs.map((x) => x.l.product?.unit?.en)).size === 1 ? xs[0]?.l.product?.unit : null)

  const setLine = (i, k) => (v) => {
    setLines((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
    setErrors((e) => ({ ...e, [`${i}:${k === 'received' ? 'received' : k}`]: undefined, lines: undefined }))
  }

  const body = () => ({
    poId: po.id, receivedOn, byUserId, note, openReturn,
    lines: model.map((l) => ({ productId: l.productId, received: l.received, batchId: l.batchId.trim().toUpperCase(), expiry: l.expiry, condition: l.condition })),
  })

  const check = () => {
    const errs = validateReceive({ lines: model, receivedOn, today: data.today })
    if (!errs.length) return true
    const map = {}
    for (const e of errs) map[e.index >= 0 ? `${e.index}:${e.field}` : e.field] = errText(e.code)
    setErrors(map)
    if (map.lines) notify.error(map.lines)
    return false
  }

  const confirm = async () => {
    setPending('confirm')
    try {
      const res = await postAction('/api/actions/receiving/confirm', body())
      setConfirmOpen(false)
      notify.success(t('toast.receivedTitle'), {
        description: t('toast.receivedBody', { count: res.batchIds.length, branch: branchName }),
        action: { label: t('actions.open'), onClick: () => router.push(`/receiving/receipts?grn=${encodeURIComponent(res.grnId)}`) },
      })
      router.push('/receiving/receipts')
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
      if (err.code === 'poTransition' || err.code === 'poNotFound') {
        setConfirmOpen(false)
        router.refresh()
      }
    } finally {
      setPending(null)
    }
  }

  const saveDraft = async () => {
    setPending('draft')
    try {
      await postAction('/api/actions/receiving/draft', body())
      notify.success(t('receive.draftSaved_proposed'))
      router.push('/receiving')
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
    } finally {
      setPending(null)
    }
  }

  const unitOf = (l, qty) => f.unit(l.product?.unit, qty)
  const orderedText = (l) => `${f.n(l.ordered)} ${unitOf(l, l.ordered)}`
  const fieldErr = (i, k) => errors[`${i}:${k}`]
  const id = (i, k) => `rl-${i}-${k}`

  // One control per field, shared by the 1440 row and the 768 block (labels differ: header row vs Field label).
  const controls = (l, i, mobile) => {
    const o = outcomes[i]
    const lack = o.ordered - o.good
    const sfx = mobile ? 'm' : 'd'
    const product = f.pick(l.product?.name)
    const aria = (field) => (mobile ? undefined : t('receive.lineLabel', { field, product }))
    return {
      received: (
        <Field data-invalid={!!fieldErr(i, 'received') || undefined} className="gap-1" data-tour={i === 0 ? 'rcv-line-received' : undefined}>
          {mobile && <FieldLabel required htmlFor={id(i, `r${sfx}`)}>{t('receive.received')}</FieldLabel>}
          <Input
            id={id(i, `r${sfx}`)} inputMode="numeric" autoComplete="off" dir="ltr" value={lines[i].received} aria-label={aria(t('receive.received'))}
            aria-invalid={!!fieldErr(i, 'received') || undefined} aria-describedby={id(i, `rh${sfx}`)}
            onChange={(e) => setLine(i, 'received')(e.target.value.replace(/[^\d]/g, ''))} className="tabular-nums text-start rtl:text-end"
          />
          {fieldErr(i, 'received') ? (
            <FieldError id={id(i, `rh${sfx}`)}>{fieldErr(i, 'received')}</FieldError>
          ) : (
            lack > 0 && (
              // DS gap: no Input warning state → helper text in warning tone (lead decision), never blocks confirm.
              <FieldDescription id={id(i, `rh${sfx}`)} className="type-caption text-warning">
                {t('receive.lineWarning_proposed', { qty: f.n(lack), unit: unitOf(l, lack) })}
              </FieldDescription>
            )
          )}
        </Field>
      ),
      batch: (
        <Field data-invalid={!!fieldErr(i, 'batchId') || undefined} className="gap-1" data-tour={i === 0 ? 'rcv-line-batch' : undefined}>
          {mobile && <FieldLabel required htmlFor={id(i, `b${sfx}`)}>{t('receive.batchNumber')}</FieldLabel>}
          <Input
            id={id(i, `b${sfx}`)} dir="ltr" autoComplete="off" placeholder="B-2612-0091" value={lines[i].batchId} aria-label={aria(t('receive.batchNumber'))}
            aria-invalid={!!fieldErr(i, 'batchId') || undefined} onChange={(e) => setLine(i, 'batchId')(e.target.value)} className="text-center"
          />
          <FieldError>{fieldErr(i, 'batchId')}</FieldError>
        </Field>
      ),
      expiry: (
        <Field data-invalid={!!fieldErr(i, 'expiry') || undefined} className="gap-1" data-tour={i === 0 ? 'rcv-line-expiry' : undefined}>
          {mobile && <FieldLabel required={!l.noExpiry} htmlFor={id(i, `e${sfx}`)}>{t('receive.expiryDate')}</FieldLabel>}
          <DateField
            id={id(i, `e${sfx}`)} value={lines[i].expiry ?? undefined} onChange={setLine(i, 'expiry')} today={data.today} minDate={addDays(data.today, 1)}
            invalid={!!fieldErr(i, 'expiry')} aria-label={aria(t('receive.expiryDate'))}
            placeholder={l.noExpiry ? t('receive.noExpiry_proposed') : undefined}
          />
          <FieldError>{fieldErr(i, 'expiry')}</FieldError>
        </Field>
      ),
      condition: (
        <Field className="gap-1" data-tour={i === 0 ? 'rcv-line-condition' : undefined}>
          {mobile && <FieldLabel required htmlFor={id(i, `c${sfx}`)}>{t('receive.condition')}</FieldLabel>}
          <ResponsiveSelect
            id={id(i, `c${sfx}`)} value={lines[i].condition} onValueChange={setLine(i, 'condition')} title={t('receive.condition')}
            aria-label={aria(t('receive.condition'))}
            options={CONDITIONS.map((c) => ({ value: c, label: t(conditionKey(c)) }))}
          />
        </Field>
      ),
    }
  }

  const GRID = 'lg:grid lg:grid-cols-[minmax(0,1fr)_96px_120px_170px_170px_150px] lg:gap-3'

  const linesCard = (
    <Card className="gap-4" data-tour="rcv-lines">
      <CardHeader>
        <CardTitle as="h2">{t('receive.linesTitle')}</CardTitle>
        <CardDescription>{t('receive.linesSubtitle', { count: data.lines.length, qty: f.n(totals.ordered) })}</CardDescription>
      </CardHeader>
      {/* 1440: header Labels + one row of controls per product */}
      <div className="max-lg:hidden" role="group" aria-label={t('receive.productsLabel')}>
        <div className={`${GRID} items-center pb-2`} aria-hidden="true">
          <Label>{t('receive.product')}</Label>
          <Label>{t('receive.ordered')}</Label>
          <Label required>{t('receive.received')}</Label>
          <Label required>{t('receive.batchNumber')}</Label>
          <Label required>{t('receive.expiryDate')}</Label>
          <Label required>{t('receive.condition')}</Label>
        </div>
        <div className="flex flex-col gap-4">
          {data.lines.map((l, i) => {
            const c = controls(l, i, false)
            return (
              <div key={l.productId} className={`${GRID} items-start`}>
                <div className="flex min-h-9 min-w-0 flex-col justify-center">
                  <span className="truncate type-label text-foreground">{f.pick(l.product?.name)}</span>
                  <span className="type-caption text-muted-foreground"><bdi dir="ltr">{l.product?.code}</bdi></span>
                </div>
                <div className="flex h-9 items-center type-body-sm text-foreground">{orderedText(l)}</div>
                {c.received}
                {c.batch}
                {c.expiry}
                {c.condition}
              </div>
            )
          })}
        </div>
      </div>
      {/* 768: one bordered block per product with 2×2 Fields */}
      <div className="flex flex-col gap-3 lg:hidden">
        {data.lines.map((l, i) => {
          const c = controls(l, i, true)
          return (
            <section key={l.productId} aria-label={f.pick(l.product?.name)} className="flex flex-col gap-3 rounded-lg border border-border p-3">
              <div className="flex flex-col">
                <span className="type-label text-foreground">{f.pick(l.product?.name)}</span>
                <span className="type-caption text-muted-foreground">
                  {t('receive.orderedLine', { code: ltr(l.product?.code ?? ''), qty: f.n(l.ordered), unit: unitOf(l, l.ordered) })}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {c.batch}
                {c.received}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {c.condition}
                {c.expiry}
              </div>
            </section>
          )
        })}
      </div>
      {affected.map(({ l, o }) => (
        <Alert key={l.productId} variant="warning" data-tour={l === affected[0].l ? 'rcv-discrepancy' : undefined}>
          <AlertTitle>{t(o.damaged > 0 ? 'receive.discrepancyTitle' : 'receive.shortTitle_proposed', { product: f.short(l.product?.name) })}</AlertTitle>
          <AlertDescription>
            {o.damaged > 0
              ? t('receive.discrepancyBody', { received: f.n(o.good), ordered: f.n(o.ordered), damaged: f.n(o.damaged), unit: unitOf(l, o.damaged) })
              : t('receive.shortBody_proposed', { received: f.n(o.good), ordered: f.n(o.ordered), unit: unitOf(l, o.ordered) })}
          </AlertDescription>
        </Alert>
      ))}
      {errors.lines && <FieldError>{errors.lines}</FieldError>}
      {diff > 0 && (
        <div className="flex items-center gap-2" data-tour="rcv-open-return">
          <Checkbox id="rl-open-return" checked={openReturn} onCheckedChange={(v) => setOpenReturn(v === true)} />
          <label htmlFor="rl-open-return" className="type-body-sm text-foreground">
            {totals.short === 0
              ? t('receive.openReturn', { damaged: f.n(totals.damaged), unit: f.unit(oneUnit(affected), totals.damaged) })
              : t('receive.openReturnMixed_proposed', { qty: f.n(diff), unit: f.unit(oneUnit(affected), diff) })}
          </label>
        </div>
      )}
    </Card>
  )

  const damagedText = () => {
    const xs = affected.filter((x) => x.o.damaged > 0)
    if (!xs.length) return f.n(0)
    if (xs.length === 1) return t('receive.damagedValue', { qty: f.n(totals.damaged), unit: unitOf(xs[0].l, totals.damaged), product: f.short(xs[0].l.product?.name) })
    return t('receive.units', { qty: f.n(totals.damaged) })
  }

  const receiverCard = (
    <Card className="h-full flex-1 gap-4" data-tour="rcv-receiver">
      <CardHeader>
        <CardTitle as="h2">{t('receive.receiverTitle')}</CardTitle>
      </CardHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel required htmlFor="rc-by">{t('receive.receivedBy')}</FieldLabel>
          <ResponsiveSelect
            id="rc-by" value={byUserId || undefined} onValueChange={setBy} title={t('receive.receivedBy')} placeholder={t('receive.pickUser')}
            options={data.users.map((u) => ({ value: u.id, label: f.pick(u.name) }))}
          />
        </Field>
        <Field data-invalid={!!errors.receivedOn || undefined}>
          <FieldLabel required htmlFor="rc-on">{t('receive.receivedOn')}</FieldLabel>
          <DateField id="rc-on" value={receivedOn} onChange={(v) => { setOn(v); setErrors((e) => ({ ...e, receivedOn: undefined })) }} today={data.today} maxDate={data.today} invalid={!!errors.receivedOn} />
          <FieldError>{errors.receivedOn}</FieldError>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="rc-note">{t('receive.notes')}</FieldLabel>
        <Textarea id="rc-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={1} className="min-h-0" />
      </Field>
      <div className="flex-1" />
    </Card>
  )

  const summaryCard = (
    <Card className="h-full gap-4 lg:w-[400px] lg:shrink-0" data-tour="rcv-summary">
      <CardHeader>
        <CardTitle as="h2">{t('receive.summaryTitle')}</CardTitle>
      </CardHeader>
      <dl className="flex flex-col gap-4">
        {[
          { k: 'o', label: t('receive.sumOrdered'), value: t('receive.units', { qty: f.n(totals.ordered) }) },
          { k: 'g', label: t('receive.sumGood'), value: t('receive.units', { qty: f.n(totals.good) }), cls: 'text-success' },
          { k: 'd', label: t('receive.sumDamaged'), value: damagedText(), cls: totals.damaged ? 'text-warning' : undefined },
          totals.short > 0 && { k: 's', label: t('receive.sumShort_proposed'), value: t('receive.units', { qty: f.n(totals.short) }), cls: 'text-warning' },
          { k: 'a', label: t('receive.sumAdded'), value: t('receive.batchesBranch', { count: totals.batchCount, branch: branchName }) },
        ].filter(Boolean).map((x) => (
          <div key={x.k} className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{x.label}</dt>
            <dd className={`type-label tabular-nums text-foreground ${x.cls ?? ''}`}><bdi>{x.value}</bdi></dd>
          </div>
        ))}
      </dl>
      <div className="flex-1" />
      <SummaryBox
        lines={[
          { key: 'n', label: t('receive.beforeVat'), value: f.money2(totals.net) },
          { key: 'v', label: t('receive.vat', { pct: formatPercent(VAT_RATE * 100, { decimals: 0, locale: 'en' }) }), value: f.money2(totals.vat) },
        ]}
      >
        <div className="flex items-baseline justify-between gap-4">
          <dt className="type-body-sm text-muted-foreground">{t('receive.receivedValueWithVat')}</dt>
          <dd className="type-title tabular-nums text-foreground"><bdi>{f.money2(totals.payable)}</bdi></dd>
        </div>
      </SummaryBox>
      <p className="type-caption text-muted-foreground">{t('receive.invoiceNote')}</p>
    </Card>
  )

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.module'), href: '/receiving' }, { label: ltr(po.id) }]} />
      <PageHeader title={t('receive.title', { po: ltr(po.id) })} />
      <Alert variant="info" data-tour="rcv-how">
        <AlertTitle>{t('receive.howTitle')}</AlertTitle>
        <AlertDescription>{t('receive.howBody', { branch: branchName })}</AlertDescription>
      </Alert>
      {linesCard}
      <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:gap-6">
        {receiverCard}
        {summaryCard}
      </div>
      <div className="flex justify-end max-md:*:flex-1">
        <ActionGroup className="max-md:w-full max-md:flex-nowrap max-md:*:h-11 max-md:*:flex-1">
          <Button variant="outline" onClick={saveDraft} loading={pending === 'draft'} disabled={!!pending} data-tour="rcv-save-draft">
            {t('actions.saveDraft')}
          </Button>
          <Button onClick={() => check() && setConfirmOpen(true)} disabled={!!pending} data-tour="rcv-confirm">
            <Icon name="tick-circle" size={16} />
            {t('actions.confirmReceipt')}
          </Button>
        </ActionGroup>
      </div>
      <ConfirmDialog
        open={confirmOpen} onOpenChange={setConfirmOpen} onConfirm={confirm} pending={pending === 'confirm'}
        po={po} preview={data.preview} totals={totals} branchName={branchName} damagedText={damagedText()}
        withReturn={openReturn && diff > 0} f={f}
      />
    </>
  )
}
