'use client'

// New RFQ page (Figma AR 58:1396 · EN 65:13890 · 768 64:4864 / 65:15917; map §2.4) + Send dialog (58:2785; §2.5) and
// the provider picker for "Chosen providers" (not designed, map 2.D #3: a Sheet with search + Checkbox rows).
// `?draft=<id>` loads and edits any draft (assistant drafts show the Info alert). Writes: rfq/save-draft, rfq/send.
import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { sar } from '@/lib/money'
import { addDays } from '@/lib/dates'
import { ltr } from '@/lib/domain/ids'
import { matches } from '@/lib/domain/stock-views'
import { PAYMENT_TERMS, SHELF_LIFE_OPTIONS, validateRfqForm } from '@/lib/domain/rfq'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { ActionGroup, PageHeader } from '@/components/nabdi/page-header'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { DateField } from '@/components/nabdi/date-field'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { SearchInput } from '@/components/nabdi/search-input'
import { notify } from '@/components/nabdi/notify'
import { Rating } from '@/components/supply/rating'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { cn } from '@/lib/utils'
import { useErrorText, useRfqFormat } from './use-rfq'

let seq = 0
const key = () => `l${++seq}`
const riyals = (h) => (h == null ? '' : (h / 100).toFixed(2))
const toHalalas = (v) => {
  const s = String(v ?? '').replace(/,/g, '').trim()
  if (!s || Number.isNaN(Number(s))) return null
  return sar(s)
}
const toLine = (l) => ({ key: key(), productId: l?.productId ?? '', qty: l?.qty ? String(l.qty) : '', price: riyals(l?.targetPriceHalalas), shelf: l?.minShelfLifeMonths ? String(l.minShelfLifeMonths) : 'none' })
const GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_80px_120px_124px_36px] md:items-start md:gap-2 lg:grid-cols-[minmax(0,1fr)_96px_140px_140px_36px] lg:gap-3'

function initial(data) {
  const d = data.draft
  const today = data.today
  const src = d?.lines?.length ? d.lines : data.prefill ?? [null]
  return {
    lines: src.map(toLine),
    branchId: d?.branchId ?? data.currentBranchId ?? data.branches[0]?.id ?? '',
    deliverBy: d?.deliverBy && d.deliverBy > today ? d.deliverBy : addDays(today, 9),
    closesAt: d?.closesAt && d.closesAt >= today ? d.closesAt : addDays(today, 2),
    paymentTerms: d?.paymentTerms ?? 'net-30',
    scope: d?.scope ?? (data.invite?.length ? 'selected' : 'market'),
    invited: d?.invitedProviderIds ?? data.invite ?? [],
    note: d?.note ?? '',
  }
}

function Line({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="text-end type-label text-foreground">{value}</dd>
    </div>
  )
}

export function NewRfqView({ data }) {
  const f = useRfqFormat()
  const { t } = f
  const errText = useErrorText()
  const router = useRouter()
  const [v, setV] = React.useState(() => initial(data))
  const [errors, setErrors] = React.useState({ lines: {} })
  const [pending, setPending] = React.useState(null)
  const [sendOpen, setSendOpen] = React.useState(false)
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const productsById = React.useMemo(() => Object.fromEntries(data.products.map((p) => [p.id, p])), [data.products])
  const missingShown = React.useRef(false)
  React.useEffect(() => {
    if (data.draftMissing && !missingShown.current) {
      missingShown.current = true
      notify.warning(errText('draftMissing'))
    }
  }, [data.draftMissing, errText])

  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const setLine = (i, patch) => {
    setV((s) => ({ ...s, lines: s.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }))
    setErrors((e) => ({ ...e, lines: { ...e.lines, [i]: undefined }, lines_: undefined }))
  }
  const pickProduct = (i, id) => setLine(i, { productId: id, ...(v.lines[i].price ? {} : { price: riyals(productsById[id]?.lastPriceHalalas) }) })
  const addLine = () => {
    setV((s) => ({ ...s, lines: [...s.lines, toLine(null)] }))
    requestAnimationFrame(() => document.getElementById(`rfq-p-${v.lines.length}`)?.focus())
  }
  const removeLine = (i) => setV((s) => ({ ...s, lines: s.lines.filter((_, j) => j !== i) }))

  const form = {
    lines: v.lines.map((l) => ({
      productId: l.productId || null,
      qty: l.qty ? Number.parseInt(l.qty, 10) : null,
      targetPriceHalalas: toHalalas(l.price),
      minShelfLifeMonths: l.shelf === 'none' ? null : Number(l.shelf),
    })),
    branchId: v.branchId,
    deliverBy: v.deliverBy,
    closesAt: v.closesAt,
    paymentTerms: v.paymentTerms,
    scope: v.scope,
    invitedProviderIds: v.scope === 'selected' ? v.invited : [],
    note: v.note,
  }
  const estimate = form.lines.reduce((s, l) => {
    const p = l.targetPriceHalalas ?? productsById[l.productId]?.lastPriceHalalas
    return l.productId && l.qty && p ? s + l.qty * p : s
  }, 0)
  const units = form.lines.reduce((s, l) => s + (l.productId && l.qty ? l.qty : 0), 0)
  const productCount = form.lines.filter((l) => l.productId).length
  const branch = data.branches.find((b) => b.id === v.branchId)

  const trySend = () => {
    const res = validateRfqForm(form, { today: data.today, mode: 'send' })
    if (!res.ok) {
      setErrors({ ...res.errors, lines: res.lines })
      if (res.errors.lines) notify.error(errText(res.errors.lines))
      else if (res.errors.invitedProviderIds) notify.error(errText(res.errors.invitedProviderIds))
      const first = document.querySelector('[aria-invalid="true"]')
      first?.focus?.()
      return
    }
    setSendOpen(true)
  }
  const submit = async (kind) => {
    setPending(kind)
    try {
      const body = { draftId: data.draft?.id ?? null, form: kind === 'draft' ? { ...form, lines: form.lines.filter((l) => l.productId || l.qty) } : form }
      const res = await postAction(`/api/actions/rfq/${kind === 'draft' ? 'save-draft' : 'send'}`, body)
      notify.success(t(kind === 'draft' ? 'toasts_proposed.draftSaved' : 'toasts_proposed.sent', { id: ltr(res.id) }))
      setSendOpen(false)
      router.replace('/rfq')
      router.refresh()
    } catch (err) {
      notify.error(errText(err.code))
    } finally {
      setPending(null)
    }
  }

  const fromAssistant = data.draft?.source === 'assistant'
  const productOptions = (i) =>
    data.products.map((p) => ({ value: p.id, label: f.pick(p.name), disabled: v.lines.some((l, j) => j !== i && l.productId === p.id) }))
  const shelfOptions = SHELF_LIFE_OPTIONS.map((m) => ({ value: m ? String(m) : 'none', label: t(`options.minShelfLife.${m ? `m${m}` : 'none'}`) }))
  const chosen = data.suppliers.filter((s) => v.invited.includes(s.id))

  return (
    <>
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.rfqs'), href: '/rfq' }, { label: t('crumbs.new') }]} />
      <PageHeader title={t('new.title')} />

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          {fromAssistant && (
            <Alert variant="info" icon="info-circle">
              <AlertTitle>{t('new.assistantTitle')}</AlertTitle>
              <AlertDescription>
                {t('new.assistantBody', { products: f.products(v.lines.length), month: f.monthName(addDays((data.draft.createdAt ?? data.today).slice(0, 10), 30)) })}
              </AlertDescription>
            </Alert>
          )}

          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{t('new.itemsTitle')}</CardTitle>
              <CardDescription>{t('new.itemsSubtitle')}</CardDescription>
            </CardHeader>
            <div className="flex flex-col gap-3">
              <div className={cn('hidden', GRID)} aria-hidden="true">
                <span className="type-label-sm text-foreground">{t('new.cols.product')}<span className="text-destructive"> *</span></span>
                <span className="type-label-sm text-foreground">{t('new.cols.quantity')}<span className="text-destructive"> *</span></span>
                <span className="type-label-sm text-foreground">{t('new.cols.targetPrice')}</span>
                <span className="type-label-sm text-foreground">{t('new.cols.minShelfLife')}</span>
                <span />
              </div>
              {v.lines.map((l, i) => {
                const e = errors.lines?.[i] ?? {}
                const p = productsById[l.productId]
                return (
                  <div key={l.key} role="group" aria-label={p ? f.pick(p.name) : t('new.cols.product')} className={cn('grid grid-cols-2 gap-3 rounded-[10px] border border-border p-3 md:rounded-none md:border-0 md:p-0', GRID)}>
                    <Field data-invalid={!!e.productId || undefined} className="col-span-2 md:col-span-1">
                      <FieldLabel required htmlFor={`rfq-p-${i}`} className="md:sr-only md:!w-px">{t('new.cols.product')}</FieldLabel>
                      <ResponsiveSelect
                        id={`rfq-p-${i}`} title={t('new.cols.product')} value={l.productId || undefined} onValueChange={(id) => pickProduct(i, id)}
                        placeholder={t('new.productPlaceholder_proposed')} options={productOptions(i)} invalid={!!e.productId} className="w-full"
                        data-tour={i === 0 ? 'rfq-line-product' : i === 1 ? 'rfq-line-product-2' : undefined}
                      />
                      {e.productId && <FieldError>{errText(e.productId)}</FieldError>}
                    </Field>
                    <Field data-invalid={!!e.qty || undefined}>
                      <FieldLabel required htmlFor={`rfq-q-${i}`} className="md:sr-only md:!w-px">{t('new.cols.quantity')}</FieldLabel>
                      <Input
                        id={`rfq-q-${i}`} inputMode="numeric" autoComplete="off" value={l.qty} aria-invalid={!!e.qty || undefined}
                        aria-describedby={p ? `rfq-u-${i}` : undefined} data-tour={i === 0 ? 'rfq-line-qty' : i === 1 ? 'rfq-line-qty-2' : undefined}
                        onChange={(ev) => setLine(i, { qty: ev.target.value.replace(/[^\d]/g, '') })} className="tabular-nums"
                      />
                      {p && <span id={`rfq-u-${i}`} className="sr-only">{t('new.unitHint_proposed', { unit: f.unit(p.unit, 2) })}</span>}
                      {e.qty && <FieldError>{errText(e.qty)}</FieldError>}
                    </Field>
                    <Field data-invalid={!!e.targetPriceHalalas || undefined} data-tour={i === 0 ? 'rfq-line-target' : undefined}>
                      <FieldLabel htmlFor={`rfq-t-${i}`} className="md:sr-only md:!w-px">{t('new.cols.targetPrice')}</FieldLabel>
                      <CurrencyInput id={`rfq-t-${i}`} value={l.price} aria-invalid={!!e.targetPriceHalalas || undefined} onChange={(ev) => setLine(i, { price: ev.target.value.replace(/[^\d.]/g, '') })} />
                      {e.targetPriceHalalas && <FieldError>{errText(e.targetPriceHalalas)}</FieldError>}
                    </Field>
                    <Field>
                      <FieldLabel htmlFor={`rfq-s-${i}`} className="md:sr-only md:!w-px">{t('new.cols.minShelfLife')}</FieldLabel>
                      <ResponsiveSelect id={`rfq-s-${i}`} title={t('new.cols.minShelfLife')} value={l.shelf} onValueChange={(val) => setLine(i, { shelf: val })} options={shelfOptions} className="w-full" data-tour={i === 0 ? 'rfq-line-shelf' : undefined} />
                    </Field>
                    <div className="flex items-end justify-end max-md:col-start-2 md:items-start">
                      <Button type="button" variant="outline" size="icon" aria-label={`${t('actions.removeProduct')}${p ? ` · ${f.pick(p.name)}` : ''}`} disabled={v.lines.length === 1} onClick={() => removeLine(i)} data-tour={i === 1 ? 'rfq-line-remove' : undefined}>
                        <Icon name="trash" size={16} />
                      </Button>
                    </div>
                  </div>
                )
              })}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="type-label text-foreground"><bdi>{t('new.estimatedTotal', { amount: f.money(estimate) })}</bdi></span>
                <Button type="button" variant="outline" onClick={addLine} data-tour="rfq-add-line">
                  <Icon name="add" size={16} />
                  {t('actions.addProduct')}
                </Button>
              </div>
            </div>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{t('new.recipientsTitle')}</CardTitle>
            </CardHeader>
            <RadioGroup value={v.scope} onValueChange={set('scope')} aria-label={t('new.recipientsTitle')} className="grid items-stretch gap-4 sm:grid-cols-2" data-tour="rfq-recipients">
              <RadioCard value="market" icon="global" title={t('new.marketTitle')} description={t('new.marketBody')} className="h-full" />
              <RadioCard value="selected" data-tour="rfq-scope-chosen" icon="shop" title={t('new.chosenTitle')} description={t('new.chosenBody')} className="h-full" />
            </RadioGroup>
            {v.scope === 'selected' && (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" onClick={() => setPickerOpen(true)} aria-invalid={!!errors.invitedProviderIds || undefined} data-tour="rfq-choose-providers">
                  <Icon name="shop" size={16} />
                  {t('new.chooseProviders_proposed')}
                </Button>
                <span className={cn('type-body-sm', errors.invitedProviderIds ? 'text-destructive' : 'text-muted-foreground')}>
                  {chosen.length ? `${t('new.chosenCount_proposed', { providers: t('plural.providers', { count: chosen.length }) })} · ${chosen.map((s) => f.pick(s.name)).join('، ')}` : errText('chooseProviders')}
                </span>
              </div>
            )}
          </Card>

          <ActionGroup className="justify-end gap-3 max-lg:order-5">
            <Button type="button" variant="outline" onClick={() => submit('draft')} loading={pending === 'draft'} disabled={!!pending} data-tour="rfq-save-draft">
              {t('actions.saveDraft')}
            </Button>
            <Button type="button" onClick={trySend} disabled={!!pending} data-tour="rfq-send">
              <Icon name="send-2" size={16} />
              {t('actions.sendRfq')}
            </Button>
          </ActionGroup>
        </div>

        <Card className="gap-4 max-lg:order-4 lg:sticky lg:top-6" data-tour="rfq-delivery">
          <CardHeader>
            <CardTitle>{t('new.deliveryTitle')}</CardTitle>
          </CardHeader>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <Field className="order-1">
              <FieldLabel required htmlFor="rfq-branch">{t('new.deliverTo')}</FieldLabel>
              <ResponsiveSelect id="rfq-branch" title={t('new.deliverTo')} value={v.branchId} onValueChange={set('branchId')} options={data.branches.map((b) => ({ value: b.id, label: f.pick(b.shortName) }))} className="w-full" data-tour="rfq-branch" />
            </Field>
            <Field className="order-3 lg:order-2" data-invalid={!!errors.deliverBy || undefined}>
              <FieldLabel required htmlFor="rfq-by">{t('new.deliverBy')}</FieldLabel>
              <DateField id="rfq-by" data-tour="rfq-deliver-by" value={v.deliverBy} onChange={set('deliverBy')} today={data.today} minDate={addDays(data.today, 1)} invalid={!!errors.deliverBy} />
              {errors.deliverBy && <FieldError>{errText(errors.deliverBy)}</FieldError>}
            </Field>
            <Field className="order-4 lg:order-3" data-invalid={!!errors.closesAt || undefined}>
              <FieldLabel required htmlFor="rfq-close">{t('new.offersClose')}</FieldLabel>
              <DateField id="rfq-close" data-tour="rfq-closes" value={v.closesAt} onChange={set('closesAt')} today={data.today} minDate={data.today} invalid={!!errors.closesAt} aria-describedby="rfq-close-d" />
              {errors.closesAt ? <FieldError id="rfq-close-d">{errText(errors.closesAt)}</FieldError> : <FieldDescription id="rfq-close-d">{t('new.offersCloseHelp')}</FieldDescription>}
            </Field>
            <Field className="order-2 lg:order-4">
              <FieldLabel htmlFor="rfq-pay">{t('new.paymentTerms')}</FieldLabel>
              <ResponsiveSelect id="rfq-pay" title={t('new.paymentTerms')} value={v.paymentTerms} onValueChange={set('paymentTerms')} options={PAYMENT_TERMS.map((p) => ({ value: p.value, label: t(`options.paymentTerms.${p.key}`) }))} className="w-full" data-tour="rfq-payment" />
            </Field>
            <Field className="order-5 col-span-2 lg:col-span-1">
              <FieldLabel htmlFor="rfq-note">{t('new.note')}</FieldLabel>
              <Textarea id="rfq-note" data-tour="rfq-note" value={v.note} onChange={(e) => set('note')(e.target.value)} rows={1} className="min-h-9" maxLength={1000} />
            </Field>
          </div>
        </Card>
      </div>

      <ResponsiveDialog kind="dialog" open={sendOpen} onOpenChange={(o) => !pending && setSendOpen(o)}>
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('send.title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('send.description')}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody>
            <dl className="flex flex-col gap-3">
              <Line label={t('send.products')} value={t('send.productsValue', { products: f.products(productCount), units: f.n(units) })} />
              <Line
                label={t('send.who')}
                value={v.scope === 'market' ? t('send.whoMarket', { count: f.n(data.marketCount) }) : t('send.whoChosen', { providers: t('plural.providers', { count: chosen.length }) })}
              />
              <Line label={t('send.deliverTo')} value={t('send.deliverToValue', { branch: f.pick(branch?.name), date: f.hijri(v.deliverBy) })} />
              <Line label={t('send.offersClose')} value={f.hijri(v.closesAt)} />
              <Line label={t('send.estimatedTotal')} value={<bdi>{f.money(estimate)}</bdi>} />
            </dl>
            <Alert variant="warning" icon="danger">
              <AlertTitle>{t('send.lockedTitle')}</AlertTitle>
              <AlertDescription>{t('send.lockedBody')}</AlertDescription>
            </Alert>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button variant="outline" onClick={() => setSendOpen(false)} disabled={!!pending}>{t('actions.backToEdit')}</Button>
            <Button onClick={() => submit('send')} loading={pending === 'send'} disabled={!!pending} data-tour="rfq-send-confirm">
              <Icon name="send-2" size={16} />
              {t('actions.sendRfq')}
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <ProviderPicker
        open={pickerOpen} onOpenChange={setPickerOpen} suppliers={data.suppliers} value={v.invited}
        onChange={(ids) => { set('invited')(ids); setErrors((e) => ({ ...e, invitedProviderIds: undefined })) }}
      />
    </>
  )
}

/** "Chosen providers" picker (not designed; DS Sheet + SearchInput + Checkbox rows). */
function ProviderPicker({ open, onOpenChange, suppliers, value, onChange }) {
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <PickerBody suppliers={suppliers} value={value} onDone={(ids) => { if (ids) onChange(ids); onOpenChange(false) }} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function PickerBody({ suppliers, value, onDone }) {
  const f = useRfqFormat()
  const { t } = f
  const mobile = useResponsiveDialogIsMobile()
  const [q, setQ] = React.useState('')
  const [sel, setSel] = React.useState(() => new Set(value))
  const rows = suppliers.filter((s) => matches(q, [s.name?.ar, s.name?.en, s.city?.ar, s.city?.en]))
  const toggle = (id, on) =>
    setSel((s) => {
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('picker_proposed.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('picker_proposed.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('picker_proposed.search')} shortcut={false} size={mobile ? 'xl' : 'default'} />
        <span className="type-body-sm text-muted-foreground">{t('picker_proposed.selected', { count: f.n(sel.size) })}</span>
        {rows.length === 0 ? (
          <p className="py-6 text-center type-body-sm text-muted-foreground">{t('picker_proposed.none')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border" data-tour="rfq-picker-list">
            {rows.map((s) => (
              <li key={s.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2.5">
                  <Checkbox checked={sel.has(s.id)} onCheckedChange={(c) => toggle(s.id, c === true)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate type-label text-foreground">{f.pick(s.name)}</span>
                    <span className="type-caption text-muted-foreground">{f.pick(s.city)}</span>
                  </span>
                  {s.rating != null && <Rating value={s.rating} className="type-label-sm" />}
                </label>
              </li>
            ))}
          </ul>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={() => onDone(null)}>{t('actions.cancel')}</Button>
        <Button type="button" onClick={() => onDone([...sel])} data-tour="rfq-picker-done">{t('picker_proposed.done')}</Button>
      </ResponsiveDialogFooter>
    </div>
  )
}
