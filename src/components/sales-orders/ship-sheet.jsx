'use client'

// Ship sheet (Figma 111:3103 · 768 113:9439; map §4.7). Side sheet End 400 from 768 up, Bottom Sheet below.
// Confirm → POST /api/actions/sales-orders/ship (stock out by the picks, shipment number sent on the chosen channels;
// never app-only) → Shipped toast → In progress.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { ChannelRows } from '@/components/supply/channel-rows'
import { SummaryBox } from '@/components/supply/summary-box'
import { ltr } from '@/lib/domain/ids'
import { useSoActions, useSoFormat } from './use-so'

/** form: getSoTab/getSoDetail `ship` (null when the order can't ship). */
export function ShipSheet({ form, open, onOpenChange }) {
  return (
    <ResponsiveDialog kind="sheet" open={open && !!form} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && form && <ShipForm form={form} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function ShipForm({ form, onDone }) {
  const t = useTranslations('salesOrders')
  const f = useSoFormat()
  const { ship } = useSoActions()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const buyer = f.pick(form.buyerName)
  const [trackingNo, setTrackingNo] = React.useState(form.trackingNo)
  const [method, setMethod] = React.useState(form.drivers[0] ? `driver:${form.drivers[0].id}` : 'courier')
  const [carrier, setCarrier] = React.useState('')
  const [shippedOn, setShippedOn] = React.useState(form.today)
  const [expectedAt, setExpectedAt] = React.useState(form.dueAt && form.dueAt >= form.today ? form.dueAt : form.today)
  const [cartons, setCartons] = React.useState('1')
  const [note, setNote] = React.useState('')
  const [channels, setChannels] = React.useState({ whatsapp: !!form.contact.whatsapp, sms: !!form.contact.sms, email: !!form.contact.email, print: false })
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)

  const methodOptions = [
    ...form.drivers.map((d) => ({ value: `driver:${d.id}`, label: t('shipSheet.methodOwnDriver', { driver: f.pick(d.name) }) })),
    { value: 'courier', label: t('shipSheet.methodCourier_proposed') },
    { value: 'pickup', label: t('shipSheet.methodPickup_proposed') },
  ]

  const submit = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!trackingNo.trim()) errs.trackingNo = t('shipSheet.errors.shipmentRequired_proposed')
    if (!method) errs.method = t('shipSheet.errors.methodRequired_proposed')
    if (method === 'courier' && !carrier.trim()) errs.carrier = t('shipSheet.errors.carrierRequired_proposed')
    if (expectedAt < shippedOn) errs.expectedAt = t('shipSheet.errors.arrivesBeforeShip_proposed')
    const n = cartons === '' ? null : Number(cartons)
    if (n != null && !(Number.isInteger(n) && n >= 1 && n <= 999)) errs.cartons = t('shipSheet.errors.cartonsInvalid_proposed')
    const chosen = Object.keys(channels).filter((k) => channels[k])
    if (!chosen.length) errs.channels = t('shipSheet.errors.channelRequired_proposed')
    if (Object.keys(errs).length) return setErrors(errs)
    setPending(true)
    const isDriver = method.startsWith('driver:')
    const res = await ship(
      { id: form.id, buyer },
      {
        trackingNo: trackingNo.trim(), method: isDriver ? 'own-driver' : method, driverId: isDriver ? method.slice(7) : null,
        carrier: method === 'courier' ? carrier.trim() : null, shippedOn, expectedAt, cartons: n, note: note.trim() || null, channels: chosen,
      },
    )
    // Success navigates to the In progress tab without ?ship (which closes the sheet); only a failure stays here.
    if (!res) setPending(false)
  }

  /** Setter that also clears that field's error. */
  const edit = (setter, key) => (v) => {
    setter(v)
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const first = form.lines[0]
  const pickRows = form.lines.flatMap((l) => l.picks.map((p) => ({ ...p, product: l.product })))
  const productText = form.lines.length > 1
    ? t('shipSheet.productsMore_proposed', { first: f.pick(first.product?.name), count: form.lines.length - 1 })
    : `${f.pick(first?.product?.name)} — ${f.qty(first?.qty ?? 0, first?.product?.unit)}`

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('shipSheet.title', { id: ltr(form.id) })}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('shipSheet.description', { buyer, date: f.hijri(form.dueAt) })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SummaryBox
          lines={[
            { key: 'p', label: t('shipSheet.product'), value: productText },
            ...pickRows.flatMap((p, i) => [
              { key: `b${i}`, label: t('shipSheet.batch'), value: <span dir="ltr">{p.batchId}</span> },
              { key: `e${i}`, label: t('shipSheet.expires'), value: f.hijri(p.expiry) },
            ]),
          ]}
        />
        <Field data-invalid={!!errors.trackingNo || undefined}>
          <FieldLabel required htmlFor="ship-no">{t('shipSheet.shipmentNo')}</FieldLabel>
          <Input
            id="ship-no" data-tour="so-ship-no" size={size} dir="ltr" autoComplete="off" value={trackingNo} maxLength={40}
            aria-invalid={!!errors.trackingNo || undefined} onChange={(e) => edit(setTrackingNo, 'trackingNo')(e.target.value)} className="text-start"
          />
          <FieldError>{errors.trackingNo}</FieldError>
        </Field>
        <Field data-invalid={!!errors.method || undefined}>
          <FieldLabel required htmlFor="ship-method">{t('shipSheet.method')}</FieldLabel>
          <ResponsiveSelect id="ship-method" data-tour="so-ship-method" size={size} value={method} onValueChange={edit(setMethod, 'method')} title={t('shipSheet.method')} options={methodOptions} invalid={!!errors.method} />
          <FieldError>{errors.method}</FieldError>
        </Field>
        {method === 'courier' && (
          <Field data-invalid={!!errors.carrier || undefined}>
            <FieldLabel required htmlFor="ship-carrier">{t('shipSheet.carrier_proposed')}</FieldLabel>
            <Input id="ship-carrier" data-tour="so-ship-carrier" size={size} value={carrier} maxLength={60} aria-invalid={!!errors.carrier || undefined} onChange={(e) => edit(setCarrier, 'carrier')(e.target.value)} />
            <FieldError>{errors.carrier}</FieldError>
          </Field>
        )}
        <div className="grid grid-cols-2 items-start gap-4" data-tour="so-ship-dates">
          <Field data-invalid={!!errors.shippedOn || undefined}>
            <FieldLabel required htmlFor="ship-date">{t('shipSheet.shipDate')}</FieldLabel>
            <DateField id="ship-date" size={size} value={shippedOn} onChange={edit(setShippedOn, 'shippedOn')} today={form.today} maxDate={form.today} invalid={!!errors.shippedOn} />
            <FieldError>{errors.shippedOn}</FieldError>
          </Field>
          <Field data-invalid={!!errors.expectedAt || undefined}>
            <FieldLabel required htmlFor="ship-arrives">{t('shipSheet.arrives')}</FieldLabel>
            <DateField id="ship-arrives" size={size} value={expectedAt} onChange={edit(setExpectedAt, 'expectedAt')} today={form.today} minDate={shippedOn} invalid={!!errors.expectedAt} />
            <FieldError>{errors.expectedAt}</FieldError>
          </Field>
        </div>
        <Field data-invalid={!!errors.cartons || undefined}>
          <FieldLabel htmlFor="ship-cartons">{t('shipSheet.cartons')}</FieldLabel>
          <Input
            id="ship-cartons" size={size} inputMode="numeric" autoComplete="off" value={cartons} className="tabular-nums"
            aria-invalid={!!errors.cartons || undefined} onChange={(e) => edit(setCartons, 'cartons')(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
          />
          <FieldError>{errors.cartons}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="ship-note">{t('shipSheet.note')}</FieldLabel>
          <Textarea id="ship-note" size={size} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} className="min-h-0" />
        </Field>
        <Alert variant="info">
          <AlertTitle>{t('shipSheet.sendTitle')}</AlertTitle>
          <AlertDescription>{t('shipSheet.sendBody')}</AlertDescription>
        </Alert>
        <div className="flex flex-col gap-2" data-tour="so-ship-channels">
          <ChannelRows
            legend={t('shipSheet.channelsLegend_proposed')} value={channels} onChange={edit(setChannels, 'channels')}
            details={{ whatsapp: form.contact.whatsapp, sms: form.contact.sms, email: form.contact.email }}
          />
          {errors.channels && <FieldError>{errors.channels}</FieldError>}
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending} data-tour="so-ship-confirm">
          {t('actions.confirmShip')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}
