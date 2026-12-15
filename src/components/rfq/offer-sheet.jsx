'use client'

// Submit offer sheet (Figma 61:2831 / sheet 61:3065; map §2.7). Side sheet End (400) from 768 up, Bottom Sheet below.
// Open = `/rfq/incoming?offer=<rfqId>`. Send → POST /api/actions/rfq/submit-offer → toast → drop ?offer → refresh.
// Lines with no eligible batch are shown disabled with `offer.cantSupply_proposed` and left out (map 2.D #4).
// A submitted offer opens the same sheet read-only (`offer.viewTitle_proposed`, map 2.D #14).
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { sar, totals, formatPercent } from '@/lib/money'
import { addDays } from '@/lib/dates'
import { DELIVERY_DAYS, validateOffer } from '@/lib/domain/rfq'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { DateField } from '@/components/nabdi/date-field'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { useErrorText, useRfqFormat } from './use-rfq'

const toHalalas = (v) => {
  const s = String(v ?? '').replace(/,/g, '').trim()
  if (!s || Number.isNaN(Number(s))) return null
  return sar(s)
}
const riyals = (h) => (h == null ? '' : (h / 100).toFixed(2))

export function OfferSheet({ sheet, today, onClose }) {
  return (
    <ResponsiveDialog kind="sheet" open={!!sheet} onOpenChange={(o) => !o && onClose()}>
      <ResponsiveDialogContent>{sheet && <OfferForm key={sheet.id} sheet={sheet} today={today} onDone={onClose} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function OfferForm({ sheet, today, onDone }) {
  const f = useRfqFormat()
  const { t } = f
  const errText = useErrorText()
  const router = useRouter()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const ro = sheet.readOnly
  const mine = sheet.myOffer

  const [lines, setLines] = React.useState(() =>
    sheet.lines.map((l) => {
      const offered = mine?.lines.find((x) => x.productId === l.productId)
      const b = l.batches[0]
      if (offered) return { qty: String(offered.qty), price: riyals(offered.priceHalalas), batchId: offered.batchNo ?? '' }
      return { qty: b ? String(Math.min(l.qty, b.free)) : '', price: riyals(b?.priceHalalas), batchId: b?.id ?? '' }
    }),
  )
  const [days, setDays] = React.useState(String(mine?.deliveryDays ?? 2))
  const [validUntil, setValidUntil] = React.useState(mine?.validUntil ?? (sheet.closesAt && sheet.closesAt > today ? addDays(sheet.closesAt, 3) : addDays(today, 7)))
  const [errors, setErrors] = React.useState({ lines: {} })
  const [pending, setPending] = React.useState(false)

  const setLine = (i, k, v) => {
    setLines((s) => s.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
    setErrors((e) => ({ ...e, lines: { ...e.lines, [i]: undefined } }))
  }
  const pickBatch = (i, id) => {
    const b = sheet.lines[i].batches.find((x) => x.id === id)
    setLines((s) => s.map((x, j) => (j === i ? { ...x, batchId: id, price: x.price || riyals(b?.priceHalalas) } : x)))
  }

  const active = sheet.lines.map((l, i) => ({ l, v: lines[i], i })).filter(({ l, v }) => (ro ? mine?.lines.some((x) => x.productId === l.productId) : l.batches.length > 0 && v.batchId))
  const payload = {
    lines: active.map(({ l, v }) => ({ productId: l.productId, batchId: v.batchId, qty: Number.parseInt(v.qty, 10), priceHalalas: toHalalas(v.price) })),
    deliveryDays: Number(days),
    validUntil,
  }
  const net = payload.lines.reduce((s, x) => s + (Number.isFinite(x.qty) ? x.qty : 0) * (x.priceHalalas ?? 0), 0)
  const sum = totals(net)

  const submit = async (e) => {
    e?.preventDefault()
    const batchesById = Object.fromEntries(sheet.lines.flatMap((l) => l.batches.map((b) => [b.id, { ...b, productId: l.productId, qtyOnHand: b.free, qtyReserved: 0, status: 'in-stock' }])))
    const v = validateOffer({ lines: sheet.lines }, payload, { today, batchesById })
    if (!v.ok) {
      const byLine = {}
      for (const [k, err] of Object.entries(v.lines)) byLine[active[Number(k)].i] = err
      setErrors({ ...v.errors, lines: byLine })
      if (v.errors.lines) notify.error(errText(v.errors.lines))
      return
    }
    setPending(true)
    try {
      await postAction('/api/actions/rfq/submit-offer', { rfqId: sheet.id, offer: payload })
      notify.success(t('toasts_proposed.offerSent', { id: sheet.id }))
      onDone()
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          {ro ? t('offer.viewTitle_proposed', { id: '⁦' + sheet.id + '⁩' }) : t('offer.title', { id: '⁦' + sheet.id + '⁩' })}
        </ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('offer.description', { buyer: f.pick(sheet.buyer), date: f.hijri(sheet.closesAt) })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        {sheet.lines.map((l, i) => {
          const v = lines[i]
          const e = errors.lines?.[i] ?? {}
          const unit = f.unit(l.product?.unit, l.qty)
          const cant = l.batches.length === 0
          const offered = !ro || mine?.lines.some((x) => x.productId === l.productId)
          const disabled = ro || cant || pending
          const id = `of-${i}`
          return (
            <fieldset key={l.productId} className="flex flex-col gap-3 rounded-[10px] border border-border p-3" disabled={disabled} data-tour={i === 0 ? 'rfq-offer-line' : undefined}>
              <legend className="sr-only">{f.pick(l.product?.name)}</legend>
              <div className="flex flex-col">
                <span className="type-label text-foreground">{f.pick(l.product?.name)}</span>
                <span className="type-caption text-muted-foreground">
                  {l.minShelfLifeMonths
                    ? t('offer.lineCaption', { qty: f.n(l.qty), unit, months: t('plural.months', { count: l.minShelfLifeMonths }) })
                    : t('offer.lineCaptionNoShelf_proposed', { qty: f.n(l.qty), unit })}
                </span>
                {(cant || !offered) && <span className="type-caption text-warning-soft-foreground">{t('offer.cantSupply_proposed')}</span>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field data-invalid={!!e.qty || undefined}>
                  <FieldLabel required htmlFor={`${id}-q`}>{t('offer.quantity')}</FieldLabel>
                  <Input id={`${id}-q`} size={size} inputMode="numeric" autoComplete="off" value={cant ? '' : v.qty} aria-invalid={!!e.qty || undefined}
                    onChange={(ev) => setLine(i, 'qty', ev.target.value.replace(/[^\d]/g, ''))} className="tabular-nums" />
                  {e.qty && <FieldError>{errText(e.qty)}</FieldError>}
                </Field>
                <Field data-invalid={!!e.priceHalalas || undefined}>
                  <FieldLabel required htmlFor={`${id}-p`}>{t('offer.unitPrice', { unit: f.unit(l.product?.unit, 1) })}</FieldLabel>
                  <CurrencyInput id={`${id}-p`} size={size} value={cant ? '' : v.price} aria-invalid={!!e.priceHalalas || undefined} disabled={disabled}
                    onChange={(ev) => setLine(i, 'price', ev.target.value.replace(/[^\d.]/g, ''))} />
                  {e.priceHalalas && <FieldError>{errText(e.priceHalalas)}</FieldError>}
                </Field>
              </div>
              <Field data-invalid={!!e.batchId || undefined}>
                <FieldLabel required htmlFor={`${id}-b`}>{t('offer.batch')}</FieldLabel>
                <ResponsiveSelect
                  id={`${id}-b`} size={size} title={t('offer.batch')} value={v.batchId || undefined} onValueChange={(val) => pickBatch(i, val)} disabled={disabled} invalid={!!e.batchId}
                  options={(ro && v.batchId && !l.batches.some((b) => b.id === v.batchId) ? [{ id: v.batchId, expiry: null }, ...l.batches] : l.batches).map((b) => ({
                    value: b.id, label: b.expiry ? t('offer.batchOption', { batch: b.id, expiry: f.hijriMonth(b.expiry) }) : b.id,
                  }))}
                />
                {e.batchId && <FieldError>{errText(e.batchId)}</FieldError>}
              </Field>
            </fieldset>
          )
        })}
        <div className="grid grid-cols-2 gap-3" data-tour="rfq-offer-terms">
          <Field>
            <FieldLabel required htmlFor="of-days">{t('offer.deliveryWithin')}</FieldLabel>
            <ResponsiveSelect id="of-days" size={size} title={t('offer.deliveryWithin')} value={days} onValueChange={setDays} disabled={ro || pending}
              options={DELIVERY_DAYS.map((d) => ({ value: String(d), label: t(`options.deliveryWithin.d${d}`) }))} />
          </Field>
          <Field data-invalid={!!errors.validUntil || undefined}>
            <FieldLabel required htmlFor="of-valid">{t('offer.validUntil')}</FieldLabel>
            <DateField id="of-valid" size={size} value={validUntil} onChange={setValidUntil} today={today} minDate={today} disabled={ro || pending} invalid={!!errors.validUntil} />
            {errors.validUntil && <FieldError>{errText(errors.validUntil)}</FieldError>}
          </Field>
        </div>
        <SummaryBox
          lines={[
            { key: 's', label: t('offer.subtotal'), value: f.money2(sum.subtotal) },
            { key: 'v', label: t('offer.vat', { pct: formatPercent(15, { decimals: 0, locale: f.locale }) }), value: f.money2(sum.vat) },
          ]}
        >
          <div className="flex items-baseline justify-between gap-4">
            <dt className="type-label text-foreground">{t('offer.total')}</dt>
            <dd className="type-title tabular-nums text-foreground"><bdi>{f.money2(sum.total)}</bdi></dd>
          </div>
        </SummaryBox>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        {ro ? (
          <Button type="button" variant="outline" onClick={onDone}>{t('actions.close')}</Button>
        ) : (
          [
            <Button key="c" type="button" variant="outline" onClick={onDone}>{t('actions.cancel')}</Button>,
            <Button key="s" type="submit" loading={pending} disabled={pending || !active.length} data-tour="rfq-offer-send">{t('actions.sendOffer')}</Button>,
          ]
        )}
      </ResponsiveDialogFooter>
    </form>
  )
}
