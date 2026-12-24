'use client'

// New listing sheet (Figma AR 100:3308 · EN 106:16256 · 768 103:7983; map §3.5) and Edit sheet (AR 105:7602 ·
// EN 106:19957 · 768 105:8018; map §3.7). Side sheet End (400) from 768 up, Bottom Sheet below.
// Live checks use the shared rules (domain/listings: listingPriceBand, checkListingPrice) through checkListingForm;
// the server re-checks inside the lock (createListingLocked / updateListingLocked).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { formatMoney, sar } from '@/lib/money'
import { toHijri } from '@/lib/dates'
import { pickListPrice } from '@/lib/domain/assistant'
import { listingPriceBand } from '@/lib/domain/listings'
import { DELIVERY_OPTIONS, checkListingForm, defaultListQty, fefoCost, freeToList } from '@/lib/domain/listings-view'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupDivider, InputGroupInput } from '@/components/ui/input-group'
import { Input } from '@/components/ui/input'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { useActionError, useListingsFormat, usePublishedToast } from './use-listings'

/** Server error key → the field it belongs to. */
const FIELD_OF = {
  qtyInvalid: 'qty', qtyAboveFree: 'qty', priceInvalid: 'price', priceBelowFloor: 'price', dealTooDeep: 'price',
  batchNotListable: 'batch', productNotFound: 'product',
}

const toHalalas = (v) => {
  const s = String(v ?? '').replace(/,/g, '').trim()
  if (!s || Number.isNaN(Number(s))) return null
  return sar(s)
}
const toInt = (v) => {
  const s = String(v ?? '').trim()
  return /^\d+$/.test(s) ? Number(s) : null
}
const riyals = (h) => (h == null ? '' : (h / 100).toFixed(2))

/**
 * mode 'new' | 'edit'. form = server formOf(). init (new) = { productId, batchId, recId }; listing (edit) = an editable
 * row from form.editable. open/onOpenChange controlled by the page (URL).
 */
export function ListingSheet({ mode, open, onOpenChange, form, init, listing }) {
  const ready = open && form && (mode === 'new' || listing)
  return (
    <ResponsiveDialog kind="sheet" open={!!ready} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {ready && <ListingForm key={mode === 'edit' ? listing.id : `${init?.productId}-${init?.batchId}-${init?.recId}`} mode={mode} form={form} init={init ?? {}} listing={listing} onClose={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** The branch the sheet lists from: the listing's, the deep-linked batch's, else the session's selling branch. */
function startBranch(form, { mode, listing, init }) {
  if (mode === 'edit') return listing.branchId
  if (init.batchId) for (const p of form.products) for (const [br, v] of Object.entries(p.byBranch)) if (v.batches.some((b) => b.id === init.batchId)) return br
  const rec = init.recId && form.recs.find((r) => r.id === init.recId)
  if (rec) return rec.branchId
  if (init.productId) {
    const p = form.products.find((x) => x.id === init.productId)
    if (p && !p.byBranch[form.defaultBranchId]) return Object.keys(p.byBranch)[0] ?? form.defaultBranchId
  }
  return form.defaultBranchId
}

function ListingForm({ mode, form, init, listing, onClose }) {
  const t = useTranslations('listings')
  const f = useListingsFormat(form.branches)
  const router = useRouter()
  const errorText = useActionError()
  const published = usePublishedToast()
  const mobile = useResponsiveDialogIsMobile()
  const size = mobile ? 'xl' : 'default'
  const edit = mode === 'edit'
  const branchId = React.useMemo(() => startBranch(form, { mode, listing, init }), [form, mode, listing, init])
  const productById = React.useMemo(() => Object.fromEntries(form.products.map((p) => [p.id, p])), [form.products])
  const batchesOf = React.useCallback((pid) => productById[pid]?.byBranch[branchId]?.batches ?? [], [productById, branchId])
  const freeOf = React.useCallback(
    (pid, ids) => freeToList({ batches: batchesOf(pid), listings: form.holds, batchIds: ids, exceptListingId: listing?.id ?? null }),
    [batchesOf, form.holds, listing],
  )
  const idsFor = React.useCallback((pid, sel) => (sel === 'all' ? batchesOf(pid).map((b) => b.id) : sel ? [sel] : []), [batchesOf])

  /** Defaults for a product (New): open card values when there is one, else first FEFO batch + surplus + list price. */
  const defaultsFor = React.useCallback(
    (pid, { batchId = null, recId = null } = {}) => {
      const p = productById[pid]
      if (!p) return { productId: pid ?? '', batch: '', qty: '', price: '', minOrder: '', delivery: '2', recId: null }
      const bs = batchesOf(pid)
      const recs = form.recs.filter((r) => r.productId === pid && r.branchId === branchId && (!batchId || r.batchIds.includes(batchId)))
      const rec = (recId && form.recs.find((r) => r.id === recId && r.productId === pid)) || recs.find((r) => r.type === 'list') || recs[0] || null
      let batch = batchId && bs.some((b) => b.id === batchId) ? batchId : (bs.find((b) => freeOf(pid, [b.id]) > 0)?.id ?? bs[0]?.id ?? '')
      if (rec && !batchId) batch = rec.batchIds.length > 1 && bs.length > 1 ? 'all' : (rec.batchIds[0] ?? batch)
      const ids = idsFor(pid, batch)
      const free = freeOf(pid, ids)
      const band = bandFor(p, bs.filter((b) => ids.includes(b.id)), form)
      const qty = defaultListQty({ free, avgDaily30: p.avgDaily30, thresholds: form.thresholds, recQty: rec?.qty ?? null })
      const price = rec?.priceHalalas ?? (bs.length ? pickListPrice({ floor: band.floor, ceiling: band.ceiling }) : null)
      return { productId: pid, batch, qty: qty ? String(qty) : '', price: riyals(price), minOrder: String(Math.min(p.cartonSize ?? 1, qty || Infinity)), delivery: '2', recId: rec?.id ?? null }
    },
    [productById, batchesOf, form, branchId, freeOf, idsFor],
  )

  const [v, setV] = React.useState(() => {
    if (edit) {
      return {
        productId: listing.productId, batch: listing.batchIds.length > 1 ? 'listing' : listing.batchIds[0], qty: String(listing.qtyListed),
        price: riyals(listing.priceHalalas), minOrder: String(listing.minOrderQty), delivery: String(listing.deliveryDays), recId: null,
      }
    }
    return init.productId ? defaultsFor(init.productId, { batchId: init.batchId, recId: init.recId }) : defaultsFor(null)
  })
  const [touched, setTouched] = React.useState({})
  const [submitted, setSubmitted] = React.useState(false)
  const [serverErr, setServerErr] = React.useState({})
  const [pending, setPending] = React.useState(null)

  const product = productById[v.productId] ?? null
  const unitOf = (q) => f.unit(product?.unit, q)
  const bs = batchesOf(v.productId)
  const ids = edit ? listing.batchIds : idsFor(v.productId, v.batch)
  const picked = bs.filter((b) => ids.includes(b.id))
  const free = v.productId ? freeOf(v.productId, ids) : 0
  const band = product && picked.length ? bandFor(product, picked, form) : null
  const qty = toInt(v.qty)
  const price = toHalalas(v.price)
  const minOrder = toInt(v.minOrder)
  const stockQty = product?.byBranch[branchId]?.stock ?? 0
  const safetyQty = Math.ceil((product?.avgDaily30 ?? 0) * (form.thresholds.safetyStockDays ?? 7))
  const check = checkListingForm({ qty, priceHalalas: price, minOrderQty: minOrder, free, band, safetyQty, stockQty })
  const rec = v.recId ? form.recs.find((r) => r.id === v.recId) : null

  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    setTouched((s) => ({ ...s, [k]: true }))
    setServerErr((e) => ({ ...e, [k === 'productId' ? 'product' : k]: undefined }))
  }
  const pickProduct = (pid) => {
    setV(defaultsFor(pid))
    setTouched({})
    setServerErr({})
  }
  const pickBatch = (sel) => {
    const nextIds = idsFor(v.productId, sel)
    const nextFree = freeOf(v.productId, nextIds)
    setV((s) => ({ ...s, batch: sel, qty: toInt(s.qty) > nextFree ? String(nextFree || '') : s.qty }))
    setTouched((s) => ({ ...s, batch: true }))
    setServerErr((e) => ({ ...e, batch: undefined, qty: undefined }))
  }

  // Field errors: required ones after a submit; range errors as soon as the field has a value (live band checks).
  const shown = (field, valueSet) => submitted || (touched[field] && valueSet)
  const errorFor = (field) => {
    if (serverErr[field]) return serverErr[field]
    if (field === 'product') return submitted && !v.productId ? t('sheet.errors.productRequired_proposed') : null
    if (field === 'batch') return submitted && v.productId && !ids.length ? t('sheet.errors.batchRequired_proposed') : null
    const code = check.errors[field === 'minOrder' ? 'minOrder' : field]
    if (!code || !shown(field, field === 'qty' ? v.qty !== '' : field === 'price' ? v.price !== '' : v.minOrder !== '')) return null
    switch (code) {
      case 'qtyRequired': return t('sheet.errors.qtyRequired_proposed')
      case 'qtyAboveFree': return t('sheet.errors.qtyAboveFree_proposed', { qty: f.n(free), unit: unitOf(free) })
      case 'priceRequired': return t('sheet.errors.priceRequired_proposed')
      case 'priceBelowFloor': return t('sheet.errors.priceBelowFloor_proposed', { price: f.money2(band.floor), pct: product?.minMarginPct ?? form.thresholds.minMarginPct ?? 8 })
      case 'dealTooDeep': return t('sheet.errors.dealTooDeep_proposed', { pct: form.thresholds.maxNearExpiryDiscountPct ?? 25 })
      case 'minOrderAboveQty': return t('sheet.errors.minOrderAboveQty_proposed')
      default: return errorText(code)
    }
  }
  const errs = { product: errorFor('product'), batch: errorFor('batch'), qty: errorFor('qty'), price: errorFor('price'), minOrder: errorFor('minOrder') }

  const submit = async (publish) => {
    setSubmitted(true)
    const blocking = !v.productId || !ids.length || Object.keys(check.errors).length > 0
    if (blocking) return
    setPending(publish ? 'publish' : 'draft')
    try {
      if (edit) {
        await postAction('/api/actions/listings/update', { id: listing.id, qty, priceHalalas: price, minOrderQty: minOrder, deliveryDays: Number(v.delivery) })
        notify.success(t('toasts.saved_proposed'))
        onClose()
        router.refresh()
      } else {
        const res = await postAction('/api/actions/listings/create', {
          productId: v.productId, branchId, batchIds: ids, qty, priceHalalas: price, minOrderQty: minOrder, deliveryDays: Number(v.delivery),
          publish, recommendationId: rec?.id ?? null,
        })
        if (publish) {
          published({ id: res.id, qty: res.qty ?? qty, unit: unitOf(res.qty ?? qty), product: f.pick(product.name) })
          router.push('/listings')
        } else {
          notify.success(t('toasts.draftSaved_proposed'), { description: t('toasts.draftSavedBody_proposed') })
          router.push('/listings/paused')
        }
        router.refresh()
      }
    } catch (err) {
      const field = FIELD_OF[err.code]
      if (field) setServerErr({ [field]: errorText(err.code) })
      else notify.error(err.code === 'server' ? t('toasts.failed_proposed') : errorText(err.code))
    } finally {
      setPending(null)
    }
  }

  // Options.
  const productOptions = (edit ? form.products.filter((p) => p.id === listing.productId) : form.products.filter((p) => p.byBranch[branchId] && (freeOf(p.id, p.byBranch[branchId].batches.map((b) => b.id)) > 0 || p.id === v.productId)))
    .map((p) => ({ value: p.id, label: f.pick(p.name) }))
  if (edit && !productOptions.length) productOptions.push({ value: listing.productId, label: listing.productId })
  const monthYear = (iso) => {
    if (!iso) return '—'
    const h = toHijri(String(iso).slice(0, 10))
    return `${String(h.month).padStart(2, '0')}/${h.year}`
  }
  const batchLabel = (b, long) => t('sheet.batchOption', { date: b?.expiry ? (long ? f.hijri(b.expiry) : monthYear(b.expiry)) : '—', batch: b?.id ?? '' })
  let batchOptions
  if (edit) {
    const first = picked[0] ?? null
    batchOptions = [{ value: v.batch, label: first ? batchLabel(first, true) : listing.batchIds[0] }]
  } else {
    batchOptions = bs.map((b) => ({ value: b.id, label: batchLabel(b, false), disabled: freeOf(v.productId, [b.id]) === 0 }))
    if (bs.length > 1) batchOptions.unshift({ value: 'all', label: t('sheet.batchAll_proposed') })
  }
  const deliveryOptions = [...new Set([...DELIVERY_OPTIONS, Number(v.delivery)])].sort((a, b) => a - b).map((d) => ({ value: String(d), label: t('sheet.deliveryOption', { days: d }) }))

  // Summary (map §3.5 / §3.7).
  const okNums = qty > 0 && price > 0
  const cost = okNums ? fefoCost(picked, qty) : null
  const net = okNums ? qty * price - cost.cost : null
  const lines = edit
    ? [
        { key: 'v', label: t('sheet.summary.valueLeft', { qty: okNums ? f.n(qty) : '—', price: okNums ? f.price(price) : '—' }), value: okNums ? f.money2(qty * price) : '—' },
        { key: 'c', label: t('sheet.summary.costLeft', { qty: okNums ? f.n(qty) : '—', price: cost ? f.price(cost.unit) : '—' }), value: cost ? f.money2(cost.cost) : '—' },
        { key: 'n', label: t('sheet.summary.netLeft'), value: net == null ? '—' : f.money2(net), tint: net == null ? undefined : net >= 0 ? 'profit' : 'loss' },
      ]
    : [
        { key: 'v', label: t('sheet.summary.value', { qty: okNums ? f.n(qty) : '—', price: okNums ? f.price(price) : '—' }), value: okNums ? f.money2(qty * price) : '—' },
        { key: 'c', label: t('sheet.summary.cost', { qty: okNums ? f.n(qty) : '—', price: cost ? f.price(cost.unit) : '—' }), value: cost ? f.money2(cost.cost) : '—' },
        { key: 'n', label: t('sheet.summary.profit'), value: net == null ? '—' : formatMoney(net, f.locale, { decimals: true, sign: 'always' }), tint: net == null ? undefined : net >= 0 ? 'profit' : 'loss' },
      ]

  const priceHelp = band ? t('sheet.priceHelp', { min: f.money2(band.floor), max: f.money2(band.ceiling != null && band.ceiling >= band.floor ? band.ceiling : band.floor) }) : null
  const firstFree = picked.find((b) => freeOf(v.productId, [b.id]) > 0) ?? picked[0]
  const batchHelp = edit ? (picked.length > 1 ? t('sheet.batchHelpEdit') : null) : v.batch && v.batch !== 'all' && firstFree?.id === v.batch && bs[0]?.id === v.batch ? t('sheet.batchHelp') : v.batch === 'all' ? t('sheet.batchHelp') : null
  const productHelp = edit
    ? t('sheet.productHelpEdit', { qty: f.n(listing.qtyListed), unit: unitOf(listing.qtyListed) })
    : product ? t('sheet.productHelp', { qty: f.n(stockQty), unit: unitOf(stockQty), branch: f.branch(branchId) }) : null
  const daysAfter = rec && rec.avgDaily && qty ? Math.max(0, Math.floor(((rec.stock ?? stockQty) - qty) / rec.avgDaily)) : null

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(true) }} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t(edit ? 'sheet.editTitle' : 'sheet.newTitle')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t(edit ? 'sheet.editDescription' : 'sheet.newDescription')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <Field data-invalid={!!errs.product || undefined}>
          <FieldLabel required htmlFor="ls-product">{t('sheet.product')}</FieldLabel>
          <ResponsiveSelect
            id="ls-product" data-tour="lst-sheet-product" size={size} value={v.productId || undefined} onValueChange={pickProduct} placeholder={t('sheet.productPlaceholder_proposed')}
            title={t('sheet.product')} invalid={!!errs.product} disabled={edit} aria-label={t('sheet.product')} options={productOptions}
          />
          {errs.product ? <FieldError>{errs.product}</FieldError> : productHelp && <FieldDescription>{productHelp}</FieldDescription>}
        </Field>
        <Field data-invalid={!!errs.batch || undefined}>
          <FieldLabel required htmlFor="ls-batch">{t('sheet.batch')}</FieldLabel>
          <ResponsiveSelect
            id="ls-batch" data-tour="lst-sheet-batch" size={size} value={v.batch || undefined} onValueChange={pickBatch} title={t('sheet.batch')} aria-label={t('sheet.batch')}
            invalid={!!errs.batch} disabled={edit || !v.productId} options={batchOptions}
          />
          {errs.batch ? <FieldError>{errs.batch}</FieldError> : batchHelp && <FieldDescription>{batchHelp}</FieldDescription>}
        </Field>
        <div className="grid grid-cols-2 items-start gap-4">
          <Field data-invalid={!!errs.qty || undefined}>
            <FieldLabel required htmlFor="ls-qty">{t('sheet.qty')}</FieldLabel>
            <Input
              id="ls-qty" data-tour="lst-sheet-qty" size={size} inputMode="numeric" autoComplete="off" placeholder="0" value={v.qty} aria-required="true"
              aria-invalid={!!errs.qty || undefined} aria-describedby="ls-qty-d" onChange={(e) => set('qty')(e.target.value.replace(/[^\d]/g, ''))}
              className="tabular-nums"
            />
            {errs.qty
              ? <FieldError id="ls-qty-d">{errs.qty}</FieldError>
              : (edit || product) && <FieldDescription id="ls-qty-d">{edit ? t('sheet.qtyHelpEdit') : t('sheet.qtyHelp', { qty: f.n(free), unit: unitOf(free) })}</FieldDescription>}
          </Field>
          <Field data-invalid={!!errs.price || undefined}>
            <FieldLabel required htmlFor="ls-price">{t('sheet.price')}</FieldLabel>
            <CurrencyInput
              id="ls-price" data-tour="lst-sheet-price" size={size} value={v.price} aria-required="true" aria-invalid={!!errs.price || undefined} aria-describedby="ls-price-d"
              onChange={(e) => set('price')(e.target.value.replace(/[^\d.]/g, ''))}
            />
            {errs.price ? <FieldError id="ls-price-d">{errs.price}</FieldError> : priceHelp && <FieldDescription id="ls-price-d">{priceHelp}</FieldDescription>}
          </Field>
        </div>
        <div className="grid grid-cols-2 items-start gap-4" data-tour="lst-sheet-terms">
          <Field data-invalid={!!errs.minOrder || undefined}>
            <FieldLabel htmlFor="ls-min">{t('sheet.minOrder')}</FieldLabel>
            <InputGroup size={size}>
              <InputGroupInput
                id="ls-min" inputMode="numeric" autoComplete="off" value={v.minOrder} aria-invalid={!!errs.minOrder || undefined}
                onChange={(e) => set('minOrder')(e.target.value.replace(/[^\d]/g, ''))} className="tabular-nums"
              />
              <InputGroupAddon align="inline-end" className="gap-2">
                <InputGroupDivider />
                <span className="type-label-xs text-muted-foreground">{unitOf(minOrder || 10)}</span>
              </InputGroupAddon>
            </InputGroup>
            {errs.minOrder && <FieldError>{errs.minOrder}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="ls-delivery">{t('sheet.delivery')}</FieldLabel>
            <ResponsiveSelect id="ls-delivery" size={size} value={v.delivery} onValueChange={set('delivery')} title={t('sheet.delivery')} aria-label={t('sheet.delivery')} options={deliveryOptions} />
          </Field>
        </div>
        <SummaryBox lines={lines} />
        {check.warnings.price === 'priceAboveCeiling' && !errs.price && (
          <Alert variant="warning">
            <AlertDescription>{t('sheet.errors.priceAboveCeiling_proposed')}</AlertDescription>
          </Alert>
        )}
        {check.warnings.qty === 'belowSafety' && !errs.qty && (
          <Alert variant="warning">
            <AlertDescription>{t('sheet.errors.belowSafety_proposed', { qty: f.n(safetyQty), unit: unitOf(safetyQty) })}</AlertDescription>
          </Alert>
        )}
        {check.belowCost && !errs.price && band && (
          <Alert variant="info">
            <AlertTitle>{t('sheet.belowCostTitle', { diff: f.money2(band.costHalalas - price) })}</AlertTitle>
            <AlertDescription>{t('sheet.belowCostBody', { amount: f.money2((qty || 0) * band.costHalalas) })}</AlertDescription>
          </Alert>
        )}
        {!edit && rec && (
          <Alert variant="info">
            <AlertTitle>{t('sheet.suggestionTitle')}</AlertTitle>
            <AlertDescription>
              {t('sheet.suggestionBody', {
                daily: `${f.n(rec.avgDaily ?? product?.avgDaily30 ?? 0)} ${unitOf(rec.avgDaily ?? 0)}`,
                onHand: f.n(rec.stock ?? stockQty),
                demand: rec.demand != null ? `${f.n(rec.demand)} ${unitOf(rec.demand)}` : '—',
                days: daysAfter ?? '—',
              })}
            </AlertDescription>
          </Alert>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        {edit ? (
          <Button type="button" variant="outline" onClick={onClose}>
            {t('actions.cancel')}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => submit(false)} loading={pending === 'draft'} disabled={!!pending} data-tour="lst-sheet-draft">
            {t('actions.saveDraft')}
          </Button>
        )}
        <Button type="submit" loading={pending === 'publish'} disabled={!!pending} data-tour="lst-sheet-submit">
          {t(edit ? 'actions.saveChanges' : 'actions.publish')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}

/** Price band from the shared rule, with the form's medians and thresholds. */
function bandFor(product, picked, form) {
  return listingPriceBand({ product: { minMarginPct: product.minMarginPct ?? undefined }, batches: picked, medianHalalas: product.medianHalalas, thresholds: form.thresholds, today: form.today })
}
