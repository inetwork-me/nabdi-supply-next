/**
 * Stock › Edit product / New product (v1.3 gaps, brief §5.1–5.2, §6 Products). Pure rules shared by the product sheet
 * (instant field errors) and POST /api/actions/stock/product-save (which checks again).
 *
 * Input: { id?, nameAr, nameEn, category, unit, code, aliases[], packSize, cartonSize, leadTimeDays, reorderPoint }.
 * category / unit = the English name of an existing category / unit (options come from the products already stored;
 * English names are unique, Arabic ones are not: «عبوة» is both a bag and a bottle).
 * Codes are trimmed and upper-cased; `code` and every alias must be unique across all products' code and aliases
 * (case ignored). Returns { errors: { field: key }, takenBy (the product a taken code belongs to), value (normalised) }.
 * Error keys: required · codeTaken · aliasTaken · min1 · min0 · imageType · imageSize.
 * v1.6: `image` (domain/product-image.js validateImage): a new product needs one; an edit keeps the stored one when the
 * body leaves `image` out, and `null` (removed in the sheet) is a required error again.
 */
import { latinDigits } from './stock-import'
import { validateImage } from './product-image'

export const normCode = (s) => latinDigits(s).trim().toUpperCase()

/** Distinct { value (en), ar, en } categories / units of the stored products, in first-seen order. */
export function productOptions(products = [], field) {
  const seen = new Map()
  for (const p of products) {
    const v = p[field]
    const key = v?.en ?? v?.ar
    if (key && !seen.has(key)) seen.set(key, { value: key, ar: v.ar ?? key, en: key })
  }
  return [...seen.values()]
}

const int = (v) => {
  if (typeof v === 'number') return v
  const s = latinDigits(v).trim()
  return /^-?\d+$/.test(s) ? Number(s) : NaN
}

export function validateProduct(input = {}, products = []) {
  const id = input.id ?? null
  const errors = {}
  let takenBy = null
  const nameAr = String(input.nameAr ?? '').trim()
  const nameEn = String(input.nameEn ?? '').trim()
  if (!nameAr) errors.nameAr = 'required'
  if (!nameEn) errors.nameEn = 'required'

  const categories = productOptions(products, 'category')
  const units = productOptions(products, 'unit')
  const category = categories.find((c) => c.value === input.category) ?? null
  const unit = units.find((u) => u.value === input.unit) ?? null
  if (!category) errors.category = 'required'
  if (!unit) errors.unit = 'required'

  const others = products.filter((p) => p.id !== id)
  const owner = new Map()
  for (const p of others) for (const c of [p.code, ...(p.aliases ?? [])]) if (c) owner.set(normCode(c), p)

  const code = normCode(input.code ?? '')
  if (!code) errors.code = 'required'
  else if (owner.has(code)) {
    errors.code = 'codeTaken'
    takenBy = owner.get(code)
  }
  const aliases = []
  for (const a of input.aliases ?? []) {
    const c = normCode(a)
    if (!c || c === code || aliases.includes(c)) continue
    if (owner.has(c) && !errors.aliases) {
      errors.aliases = 'aliasTaken'
      takenBy ??= owner.get(c)
    }
    aliases.push(c)
  }

  const packSize = int(input.packSize)
  const cartonSize = int(input.cartonSize)
  const leadTimeDays = int(input.leadTimeDays)
  const reorderPoint = int(input.reorderPoint)
  if (!(Number.isInteger(packSize) && packSize >= 1)) errors.packSize = 'min1'
  if (!(Number.isInteger(cartonSize) && cartonSize >= 1)) errors.cartonSize = 'min1'
  if (!(Number.isInteger(leadTimeDays) && leadTimeDays >= 1)) errors.leadTimeDays = 'min1'
  if (!(Number.isInteger(reorderPoint) && reorderPoint >= 0)) errors.reorderPoint = 'min0'

  const current = id ? products.find((p) => p.id === id) : null
  const img = validateImage(input.image, id ? (current?.image ?? null) : undefined)
  if (img.error) errors.image = img.error

  return {
    errors,
    takenBy,
    value: {
      id,
      code,
      aliases,
      name: { ar: nameAr, en: nameEn },
      category: category ? { ar: category.ar, en: category.en } : null,
      unit: unit ? { ar: unit.ar, en: unit.en } : null,
      packSize,
      cartonSize,
      leadTimeDays,
      reorderPoint,
      image: img.value,
    },
  }
}

/** New product id: prd-<slug of the English name>, with -2, -3… when taken. */
export function newProductId(nameEn, products = []) {
  const base =
    String(nameEn ?? '')
      .toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .split('-')
      .slice(0, 4)
      .join('-') || 'item'
  const ids = new Set(products.map((p) => p.id))
  let id = `prd-${base}`
  for (let n = 2; ids.has(id); n++) id = `prd-${base}-${n}`
  return id
}
