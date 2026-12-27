'use client'

// Edit product / New product sheet (v1.3 gaps, brief §5.1–5.2; Figma Edit 202:17679 · New 217:49437). One form, two modes.
// Side sheet End (400) from md up, Bottom Sheet below. Groups: heading outside + «Form / Group» card with Separators.
// Save → validateProduct (client) → POST /api/actions/stock/product-save (422 invalidFields → field errors) → toast → refresh.
// v1.6 (Figma section 241:61038, states 1–17): a new first group «صورة المنتج *». File Upload (DS 132:503) Dropzone from lg
// up, Button style below · File Row (132:504) while the picked file is downscaled (uploading / failed) · Image Preview
// (182:633) once picked, or with the current image in Edit. The 600 px WebP copy goes into IndexedDB only when the save
// is sent; the body's `image` is the new metadata, null (removed) or left out (Edit, unchanged).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { deleteImage, prepareImage, putImage } from '@/lib/client/image-store'
import { checkImageFile, IMAGE_TYPES, imageMeta } from '@/lib/domain/product-image'
import { useMediaQuery } from '@/hooks/use-media-query'
import { acceptFor, FileRow, FileUpload, useFilePick } from '@/components/nabdi/file-upload'
import { ImagePreview } from '@/components/nabdi/image-preview'
import { formatPercent } from '@/lib/money'
import { latinDigits } from '@/lib/domain/stock-import'
import { normCode, productOptions, validateProduct } from '@/lib/domain/product-form'
import { notify } from '@/components/nabdi/notify'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { FilterChip } from '@/components/nabdi/filter-chip'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { cn } from '@/lib/utils'
import { useStockFormat } from './use-stock'

/** Field order (the first invalid one gets focus) → input id. */
const FIELDS = ['image', 'nameAr', 'nameEn', 'category', 'code', 'aliases', 'unit', 'packSize', 'cartonSize', 'leadTimeDays', 'reorderPoint']
const ID = {
  image: 'ps-image', nameAr: 'ps-name-ar', nameEn: 'ps-name-en', category: 'ps-category', code: 'ps-code', aliases: 'ps-alias', unit: 'ps-unit',
  packSize: 'ps-pack', cartonSize: 'ps-carton', leadTimeDays: 'ps-lead', reorderPoint: 'ps-reorder',
}
const PLACEHOLDER = { packSize: 'packSize', cartonSize: 'cartonSize', leadTimeDays: 'leadTime', reorderPoint: 'reorderPoint' }
/** Example unit for the hints until a unit is picked (the Figma New frame keeps «قطعة في العلبة»). */
const BOX = { ar: 'علبة', en: 'box' }
const digits = (s) => latinDigits(s).replace(/[^\d]/g, '')
const str = (n) => (n == null ? '' : String(n))
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const ACCEPT = acceptFor(IMAGE_TYPES)
/** Server / validateProduct image error key → the Dropzone error («ضيف صورة للمنتج», wrong type, too big). */
const IMAGE_ERROR = { required: 'image', type: 'imageType', imageType: 'imageType', size: 'imageSize', imageSize: 'imageSize' }
/** Shortest time the uploading row shows (Figma: uploading → picked after a moment), so the state never just flickers. */
const MIN_UPLOAD_MS = 600

/**
 * Props: { open, onOpenChange, mode: 'edit' | 'new', product (form.productsFull row in edit mode), form,
 *          focus ('image': open with the image group in view and its trigger focused; Stock product «غيّر الصورة») }
 */
export function ProductSheet({ open, onOpenChange, mode = 'new', product = null, form, focus = null }) {
  const show = !!open && (mode === 'new' || !!product)
  return (
    <ResponsiveDialog kind="sheet" open={show} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {show && <ProductForm key={`${mode}:${product?.id ?? ''}`} mode={mode} product={product} form={form} focus={focus} onDone={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Group heading (Label sm muted, outside) + «Form / Group» card (rounded-xl, border, p-4, gap-4). */
function Group({ id, title, card = true, tour, required = false, children, ...props }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2" data-tour={tour} {...props}>
      <h3 id={id} className="flex items-center gap-1 type-label-sm text-muted-foreground">
        {title}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </h3>
      {card ? (
        <div data-slot="form-group" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
          {children}
        </div>
      ) : (
        children
      )}
    </section>
  )
}

function ProductForm({ mode, product, form, focus, onDone }) {
  const t = useTranslations('stock.productSheet')
  const tc = useTranslations('common')
  const f = useStockFormat(form.branches)
  const router = useRouter()
  const mobile = useResponsiveDialogIsMobile()
  const size = mobile ? 'xl' : 'default'
  const isEdit = mode === 'edit'
  const products = React.useMemo(() => form.productsFull ?? [], [form.productsFull])

  const [v, setV] = React.useState(() => ({
    nameAr: product?.name?.ar ?? '',
    nameEn: product?.name?.en ?? '',
    category: product?.category?.en ?? '',
    unit: product?.unit?.en ?? '',
    code: product?.code ?? '',
    aliases: product?.aliases ?? [],
    packSize: str(product?.packSize),
    cartonSize: str(product?.cartonSize),
    leadTimeDays: str(product?.leadTimeDays),
    reorderPoint: str(product?.reorderPoint),
  }))
  const [alias, setAlias] = React.useState('')
  const [errors, setErrors] = React.useState({})
  const [pending, setPending] = React.useState(false)
  const set = (k) => (val) => {
    setV((s) => ({ ...s, [k]: val }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  // Image group: { kind: 'empty' | 'uploading' | 'failed' | 'picked' | 'current', error?, file?, progress?, prev?, meta?, blob?, src? }.
  // 'current' = Edit, the stored image untouched (the body leaves `image` out). `prev` = where Cancel on the uploading
  // row goes back to (empty, the current image, or the earlier pick).
  const [img, setImg] = React.useState(() => (isEdit ? { kind: 'current' } : { kind: 'empty' }))
  const image = useImageGroup({ img, setImg, clearError: () => setErrors((e) => ({ ...e, image: undefined })) })
  React.useEffect(() => {
    if (focus !== 'image') return
    // After the sheet's own open focus (Radix focuses the content on mount): bring the image group into view, focus its trigger.
    const id = window.setTimeout(() => {
      document.getElementById('ps-g-image')?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'auto' })
      document.getElementById(ID.image)?.focus()
    }, 320)
    return () => window.clearTimeout(id)
  }, [focus])

  const categories = React.useMemo(() => productOptions(products, 'category'), [products])
  const units = React.useMemo(() => productOptions(products, 'unit'), [products])
  // English unit names are stored lower-case ("box"); Figma shows them capitalised in the Select.
  const opt = (o) => ({ value: o.value, label: f.locale === 'ar' ? o.ar : o.en.charAt(0).toUpperCase() + o.en.slice(1) })
  // The unit word in the hints / reorder label follows the chosen unit (edit: the product's unit until changed).
  const unitObj = units.find((u) => u.value === v.unit) ?? product?.unit ?? BOX
  const unitOne = f.locale === 'ar' ? unitObj.ar : unitObj.en
  const unitMany = f.locale === 'ar' ? unitObj.ar : f.unit(unitObj, 2)

  /** Every other product's code + aliases → that product (instant check when adding an alias). */
  const owner = React.useMemo(() => {
    const m = new Map()
    for (const p of products) if (p.id !== product?.id) for (const c of [p.code, ...(p.aliases ?? [])]) if (c) m.set(normCode(c), p)
    return m
  }, [products, product?.id])

  const message = (field, key, takenBy) => {
    if (key === 'codeTaken' || key === 'aliasTaken') return t('errors.codeTaken', { name: f.pick(takenBy?.name) })
    if (key === 'min1' || key === 'min0') return t(`errors.${key}`)
    if (field === 'image') return t(`errors.${IMAGE_ERROR[key] ?? 'image'}`)
    return t.has(`errors.${field}`) ? t(`errors.${field}`) : tc('errors.invalidBody')
  }
  const showErrors = (fieldErrors, takenBy) => {
    const out = {}
    for (const [field, key] of Object.entries(fieldErrors)) out[field] = message(field, key, takenBy)
    setErrors(out)
    // Focus the first invalid field that is on screen (the image group may show a File Row instead of its trigger).
    const ids = FIELDS.filter((k) => out[k]).map((k) => ID[k])
    if (ids.length) requestAnimationFrame(() => ids.map((id) => document.getElementById(id)).find(Boolean)?.focus())
  }

  const addAlias = () => {
    const c = normCode(alias)
    if (!c) return
    if (c === normCode(v.code) || v.aliases.some((a) => normCode(a) === c)) return setErrors((e) => ({ ...e, aliases: t('errors.aliasAdded') }))
    if (owner.has(c)) return setErrors((e) => ({ ...e, aliases: t('errors.codeTaken', { name: f.pick(owner.get(c).name) }) }))
    setV((s) => ({ ...s, aliases: [...s.aliases, c] }))
    setAlias('')
    setErrors((e) => ({ ...e, aliases: undefined }))
  }
  const removeAlias = (c) => {
    setV((s) => ({ ...s, aliases: s.aliases.filter((a) => a !== c) }))
    setErrors((e) => ({ ...e, aliases: undefined }))
  }

  const submit = async (e) => {
    e?.preventDefault()
    if (pending || img.kind === 'uploading') return
    const body = { ...(isEdit ? { id: product.id } : {}), ...v, code: normCode(v.code), aliases: v.aliases.map(normCode) }
    // Image: the new pick · null (removed, or nothing picked yet) · left out = keep the current one (Edit).
    if (img.kind === 'picked') body.image = img.meta
    else if (img.kind !== 'current') body.image = null
    const check = validateProduct(body, products)
    if (Object.keys(check.errors).length) return showErrors(check.errors, check.takenBy)
    setPending(true)
    // The picture is stored before the save, so every page that re-reads the product finds it; an unsaved pick is dropped.
    const stored = img.kind === 'picked' ? img.meta.id : null
    try {
      if (stored) await putImage(stored, img.blob)
      const res = await postAction('/api/actions/stock/product-save', body)
      // The replaced (or removed) picture isn't used by anything else any more.
      if (isEdit && product.image?.id && 'image' in body && product.image.id !== stored) deleteImage(product.image.id)
      const name = f.pick(res.product?.name ?? { ar: v.nameAr.trim(), en: v.nameEn.trim() })
      if (isEdit) notify.success(t('edit.savedTitle'), { description: name })
      else notify.success(t('new.addedTitle'), { description: t('new.addedDescription', { name }) })
      onDone()
      router.refresh()
    } catch (err) {
      if (stored) deleteImage(stored)
      if (err.code === 'invalidFields' && err.data?.fields) {
        // A pick the server turns down goes back to the Dropzone with the reason.
        if (err.data.fields.image && img.kind === 'picked') setImg({ kind: 'empty' })
        showErrors(err.data.fields, err.data.takenBy)
      }
      else notify.error(tc.has(`errors.${err.code}`) ? tc(`errors.${err.code}`) : tc('errors.server'))
    } finally {
      setPending(false)
    }
  }

  const inv = (k) => !!errors[k] || undefined
  /** Help line under a field: the error replaces the description. */
  const help = (k, text) =>
    errors[k] ? <FieldError id={`${ID[k]}-d`}>{errors[k]}</FieldError> : text ? <FieldDescription id={`${ID[k]}-d`}>{text}</FieldDescription> : null
  const numberInput = (k, tour) => (
    <Input
      id={ID[k]} data-tour={tour} size={size} inputMode="numeric" autoComplete="off" dir="ltr" value={v[k]} placeholder={isEdit ? undefined : t(`placeholders.${PLACEHOLDER[k]}`)}
      aria-required="true" aria-invalid={inv(k)} aria-describedby={`${ID[k]}-d`} onChange={(e) => set(k)(digits(e.target.value))}
      className="text-start tabular-nums rtl:text-end"
    />
  )

  const a = product ?? {}
  const hasNumbers = isEdit && (a.avgDaily30 != null || a.avgDaily90 != null || a.trendPct != null)
  const qty = (n) => (n == null ? '—' : f.qtyUnit(n, product?.unit))
  const lines = [
    { key: 'd30', label: t('assistant.daily30'), value: qty(a.avgDaily30) },
    { key: 'd90', label: t('assistant.daily90'), value: qty(a.avgDaily90) },
    {
      key: 'tr', label: t('assistant.trend'), ltr: true,
      value: a.trendPct == null ? '—' : `${a.trendPct > 0 ? '+' : ''}${formatPercent(a.trendPct, { locale: 'en' })}`,
      className: a.trendPct > 0 ? 'text-success' : a.trendPct < 0 ? 'text-destructive' : undefined,
    },
  ]

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col md:gap-0" data-mode={mode}>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t(isEdit ? 'edit.title' : 'new.title')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t(isEdit ? 'edit.description' : 'new.description')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-6">
        <Group id="ps-g-image" title={t('groups.image')} required tour="stock-product-image" data-image-state={img.kind}>
          <ImageField
            img={img} image={image} error={img.error ? t(`errors.${IMAGE_ERROR[img.error]}`) : errors.image}
            current={isEdit ? (product.image ?? null) : null} productCode={product?.code}
            productName={f.locale === 'ar' ? v.nameAr.trim() || product?.name?.ar : v.nameEn.trim() || product?.name?.en}
            mobile={mobile} disabled={pending}
          />
        </Group>

        <Group id="ps-g-name" title={t('groups.name')}>
          <Field data-invalid={inv('nameAr')}>
            <FieldLabel required htmlFor={ID.nameAr}>{t('fields.nameAr')}</FieldLabel>
            <Input
              id={ID.nameAr} data-tour="stock-product-name-ar" size={size} dir="rtl" lang="ar" autoComplete="off" value={v.nameAr}
              placeholder={isEdit || errors.nameAr ? t('placeholders.nameArEmpty') : t('placeholders.nameAr')}
              aria-required="true" aria-invalid={inv('nameAr')} aria-describedby={`${ID.nameAr}-d`} onChange={(e) => set('nameAr')(e.target.value)}
              className="font-arabic"
            />
            {help('nameAr')}
          </Field>
          <Separator />
          <Field data-invalid={inv('nameEn')}>
            <FieldLabel required htmlFor={ID.nameEn}>{t('fields.nameEn')}</FieldLabel>
            <Input
              id={ID.nameEn} data-tour="stock-product-name-en" size={size} dir="ltr" autoComplete="off" value={v.nameEn} placeholder={isEdit ? undefined : t('placeholders.nameEn')}
              aria-required="true" aria-invalid={inv('nameEn')} aria-describedby={`${ID.nameEn}-d`} onChange={(e) => set('nameEn')(e.target.value)}
              className="text-start rtl:text-end"
            />
            {help('nameEn', t('fields.nameEnHint'))}
          </Field>
          <Separator />
          <Field data-invalid={inv('category')}>
            <FieldLabel required htmlFor={ID.category}>{t('fields.category')}</FieldLabel>
            <ResponsiveSelect
              id={ID.category} data-tour="stock-product-category" size={size} value={v.category || undefined} onValueChange={set('category')} placeholder={t('placeholders.category')}
              title={t('fields.category')} invalid={!!errors.category} options={categories.map(opt)}
            />
            {help('category')}
          </Field>
        </Group>

        <Group id="ps-g-codes" title={t('groups.codes')}>
          <Field data-invalid={inv('code')}>
            <FieldLabel required htmlFor={ID.code}>{t('fields.code')}</FieldLabel>
            <Input
              id={ID.code} data-tour="stock-product-code" size={size} dir="ltr" autoComplete="off" value={v.code} placeholder={isEdit ? undefined : t('placeholders.code')}
              aria-required="true" aria-invalid={inv('code')} aria-describedby={`${ID.code}-d`} onChange={(e) => set('code')(e.target.value.toUpperCase())}
              className="text-start rtl:text-end"
            />
            {help('code', t('fields.codeHint'))}
          </Field>
          <Separator />
          <div className="flex flex-col gap-3">
            <div className="flex items-end gap-2">
              <Field data-invalid={inv('aliases')} className="min-w-0 flex-1">
                <FieldLabel htmlFor={ID.aliases}>{t('fields.aliases')}</FieldLabel>
                <Input
                  id={ID.aliases} data-tour="stock-product-alias" size={size} dir="ltr" autoComplete="off" value={alias} placeholder={t('placeholders.aliases')}
                  aria-invalid={inv('aliases')} aria-describedby={errors.aliases ? `${ID.aliases}-d` : 'ps-alias-note'}
                  onChange={(e) => {
                    setAlias(e.target.value.toUpperCase())
                    if (errors.aliases) setErrors((s) => ({ ...s, aliases: undefined }))
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addAlias()
                    }
                  }}
                  className="text-start rtl:text-end"
                />
              </Field>
              <Button type="button" variant="outline" size={size} onClick={addAlias} data-tour="stock-product-alias-add">
                <Icon name="add" />
                {t('fields.aliasAdd')}
              </Button>
            </div>
            {errors.aliases && <FieldError id={`${ID.aliases}-d`}>{errors.aliases}</FieldError>}
            {v.aliases.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label={t('fields.aliases')} data-tour="stock-product-aliases">
                {v.aliases.map((c) => (
                  <li key={c}>
                    <FilterChip onRemove={() => removeAlias(c)} removeLabel={t('fields.aliasRemove', { code: c })}>
                      <bdi dir="ltr">{c}</bdi>
                    </FilterChip>
                  </li>
                ))}
              </ul>
            )}
            <p id="ps-alias-note" className="type-body-sm text-muted-foreground">
              {t('fields.aliasesNote')}
            </p>
          </div>
        </Group>

        <Group id="ps-g-packing" title={t('groups.packing')} tour="stock-product-packing">
          <Field data-invalid={inv('unit')}>
            <FieldLabel required htmlFor={ID.unit}>{t('fields.unit')}</FieldLabel>
            <ResponsiveSelect
              id={ID.unit} size={size} value={v.unit || undefined} onValueChange={set('unit')} placeholder={t('placeholders.unit')}
              title={t('fields.unit')} invalid={!!errors.unit} options={units.map(opt)}
            />
            {help('unit')}
          </Field>
          <Separator />
          <div className="grid grid-cols-2 items-start gap-3">
            <Field data-invalid={inv('packSize')}>
              <FieldLabel required htmlFor={ID.packSize}>{t('fields.packSize')}</FieldLabel>
              {numberInput('packSize')}
              {help('packSize', t('fields.packSizeHint', { unit: unitOne }))}
            </Field>
            <Field data-invalid={inv('cartonSize')}>
              <FieldLabel required htmlFor={ID.cartonSize}>{t('fields.cartonSize')}</FieldLabel>
              {numberInput('cartonSize')}
              {help('cartonSize', t('fields.cartonSizeHint', { unit: f.locale === 'ar' ? unitMany : cap(unitMany) }))}
            </Field>
          </div>
        </Group>

        <Group id="ps-g-reorder" title={t('groups.reorder')} tour="stock-product-reorder">
          <Field data-invalid={inv('leadTimeDays')}>
            <FieldLabel required htmlFor={ID.leadTimeDays}>{t('fields.leadTime')}</FieldLabel>
            {numberInput('leadTimeDays')}
            {help('leadTimeDays', t('fields.leadTimeHint'))}
          </Field>
          <Separator />
          <Field data-invalid={inv('reorderPoint')}>
            <FieldLabel required htmlFor={ID.reorderPoint}>
              {isEdit ? t('fields.reorderPoint', { unit: unitMany }) : t('fields.reorderPointNew')}
            </FieldLabel>
            {numberInput('reorderPoint', 'stock-product-reorder-point')}
            {help('reorderPoint', t('fields.reorderPointHint'))}
          </Field>
        </Group>

        <Group id="ps-g-assistant" title={t('groups.assistant')} card={false}>
          <div data-slot="summary-box" className="flex flex-col gap-2 rounded-lg bg-muted px-4 py-3">
            {hasNumbers && (
              <dl className="flex flex-col gap-2">
                {lines.map((l) => (
                  <div key={l.key} className="flex items-baseline justify-between gap-4">
                    <dt className="type-body-sm text-muted-foreground">{l.label}</dt>
                    <dd className={cn('type-label tabular-nums text-foreground', l.className)}>
                      <bdi dir={l.ltr ? 'ltr' : undefined}>{l.value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="type-body-sm text-muted-foreground">{hasNumbers ? t('assistant.note') : t('new.assistantNote')}</p>
          </div>
        </Group>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={img.kind === 'uploading'} data-tour="stock-product-save">
          {pending ? t('saving') : t(isEdit ? 'edit.save' : 'new.submit')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}

/** The image group's state changes: pick (check → uploading → picked | failed), cancel, retry, remove, change. */
function useImageGroup({ img, setImg, clearError }) {
  const token = React.useRef(0)
  const urls = React.useRef([])
  React.useEffect(() => () => {
    // A pick still being prepared when the sheet closes is dropped (no object URL, no state update).
    token.current += 1
    urls.current.forEach((u) => URL.revokeObjectURL(u))
  }, [])
  const upload = async (file, prev) => {
    clearError()
    const bad = checkImageFile(file)
    if (bad) return setImg({ kind: 'empty', error: bad })
    const my = ++token.current
    setImg({ kind: 'uploading', file, progress: 10, prev })
    // The downscale has no real progress: the bar moves towards 90% until it is done.
    const tick = window.setInterval(() => {
      setImg((s) => (s.kind === 'uploading' && token.current === my ? { ...s, progress: Math.min(90, s.progress + 12) } : s))
    }, 90)
    const minWait = new Promise((r) => window.setTimeout(r, MIN_UPLOAD_MS))
    try {
      const { blob, meta } = await prepareImage(file.file ?? file)
      await minWait
      if (token.current !== my) return
      const src = URL.createObjectURL(blob)
      urls.current.push(src)
      // The preview's meta line describes the picked file («JPG · 480 KB», Figma 245:68637); the stored copy is the WebP.
      setImg({ kind: 'picked', meta, blob, src, source: { type: file.type, size: file.size } })
    } catch (e) {
      await minWait
      if (token.current !== my) return
      setImg(e?.code === 'type' || e?.code === 'size' ? { kind: 'empty', error: e.code } : { kind: 'failed', file, prev })
    } finally {
      window.clearInterval(tick)
    }
  }
  return {
    pick: (file) => upload(file, img.kind === 'picked' || img.kind === 'current' ? img : { kind: 'empty' }),
    cancel: () => {
      token.current += 1
      setImg(img.prev ?? { kind: 'empty' })
    },
    retry: () => upload(img.file, img.prev),
    remove: () => {
      token.current += 1
      setImg({ kind: 'empty' })
    },
  }
}

/**
 * The «صورة المنتج» group card content for the current state (Figma 241:61038):
 * empty / errors → File Upload (Dropzone lg+, Button below; gallery icon) · uploading / failed → File Row ·
 * picked → Image Preview (file name + «JPG · 480 KB») · current (Edit) → Image Preview («الصورة الحالية»).
 */
function ImageField({ img, image, error, current, productCode, productName, mobile, disabled }) {
  const t = useTranslations('stock.productSheet.image')
  const wide = useMediaQuery('(min-width: 1024px)')
  const size = mobile ? 'xl' : 'md'
  // «غيّر» on the preview opens the same kind of hidden input the Dropzone uses (one input in the group at a time).
  const picker = useFilePick({ accept: ACCEPT, onPick: image.pick })
  if (img.kind === 'empty') {
    return (
      <FileUpload
        key="upload"
        variant={wide ? 'dropzone' : 'button'}
        size={size}
        id={ID.image}
        types={[]}
        maxBytes={null}
        accept={ACCEPT}
        icon="gallery"
        title={t('drop')}
        dropOver={t('dropOver')}
        hint={t('hint')}
        label={wide ? t('pick') : t('attach')}
        error={error || null}
        disabled={disabled}
        onChange={(meta) => meta && image.pick(meta)}
      />
    )
  }
  if (img.kind === 'uploading' || img.kind === 'failed') {
    return (
      <div id={ID.image} tabIndex={-1} className="flex flex-col gap-1.5 outline-none">
      <FileRow
        file={img.file}
        state={img.kind === 'failed' ? 'error' : 'uploading'}
        progress={img.progress}
        size={size}
        statusText={t('uploading', { pct: Math.round(img.progress ?? 0) })}
        errorText={t('failed')}
        removeLabel={t('removeFile')}
        onCancel={image.cancel}
        onRetry={image.retry}
        onRemove={image.remove}
        disabled={disabled}
      />
      {error && (
        <p role="alert" className="flex items-center gap-1.5 type-caption text-destructive">
          <Icon name="danger" size={14} />
          <span>{error}</span>
        </p>
      )}
      </div>
    )
  }
  const picked = img.kind === 'picked'
  return (
    <>
      {picker.input}
      <ImagePreview
        image={picked ? null : current}
        src={picked ? img.src : undefined}
        name={picked ? img.meta.name : current?.name || `${productCode || 'product'}.webp`}
        meta={picked ? imageMeta(img.source?.type ? img.source : img.meta) : t('current')}
        productName={productName}
        size={mobile ? 'xl' : 'md'}
        disabled={disabled}
        onChange={picker.open}
        onRemove={image.remove}
        changeProps={{ id: ID.image }}
      />
    </>
  )
}
