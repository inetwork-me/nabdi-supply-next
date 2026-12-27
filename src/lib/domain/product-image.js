/**
 * Product images (v1.6, brief §6). Pure rules shared by the product sheet (instant checks), the save route (checks
 * again) and the image helpers. The picture itself lives in the browser (IndexedDB, src/lib/client/image-store.js);
 * a product only stores its metadata: image = { id, name, type, size, width, height } | null.
 * A product with no own image (every seeded one) shows the shared placeholder; a broken image falls back to the
 * category icon tile.
 */

/** What the user may pick (state 6 otherwise). */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** Picked file limit (state 7 otherwise). */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024
/** Stored copy: longest side, in px (WebP, JPEG fallback). */
export const IMAGE_MAX_SIDE = 600
/** What may be stored after the downscale. */
export const STORED_TYPES = ['image/webp', 'image/jpeg', 'image/png']
export const PLACEHOLDER_PATH = '/images/products/placeholder.webp'

const EXT = { 'image/jpeg': ['jpg', 'jpeg'], 'image/png': ['png'], 'image/webp': ['webp'] }
const ID = /^img-[a-z0-9-]{4,64}$/

/** The placeholder URL with the Pages base path. */
export function placeholderSrc() {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${PLACEHOLDER_PATH}`
}

/** A picked file (or its metadata): null (ok) | 'type' | 'size'. Accepts a known extension when the browser gives no MIME. */
export function checkImageFile(file) {
  if (!file) return 'type'
  const ext = String(file.name ?? '').toLowerCase().split('.').pop()
  const typeOk = IMAGE_TYPES.includes(file.type) || (!file.type && Object.values(EXT).some((e) => e.includes(ext)))
  if (!typeOk) return 'type'
  // An empty file isn't "too big": it passes here and fails to load, so the File Row shows «ما انرفعت الصورة».
  if (Number(file.size) > IMAGE_MAX_BYTES) return 'size'
  return null
}

/** Fit w × h inside max × max, keeping the ratio, never upscaling. */
export function fitSize(width, height, max = IMAGE_MAX_SIDE) {
  const w = Math.max(1, Math.round(Number(width) || 0))
  const h = Math.max(1, Math.round(Number(height) || 0))
  const k = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }
}

/** «JPG · 480 KB» meta line: the type label and a size in KB / MB (Latin digits, LTR). */
export function imageMeta(image) {
  if (!image) return ''
  const label = image.type === 'image/jpeg' ? 'JPG' : image.type === 'image/png' ? 'PNG' : image.type === 'image/webp' ? 'WebP' : ''
  const size = Number(image.size) || 0
  const human = size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`
  return [label, human].filter(Boolean).join(' · ')
}

/**
 * The save body's `image`: undefined = keep the stored one (edit only) · null = removed · object = a new stored image.
 * Returns { error: null | 'required' | 'imageType' | 'imageSize', value } where value is the image to store.
 */
export function validateImage(input, existing = undefined) {
  const isEdit = existing !== undefined
  if (input === undefined) return isEdit ? { error: null, value: existing ?? null } : { error: 'required', value: null }
  if (input === null) return { error: 'required', value: null }
  if (typeof input !== 'object' || !ID.test(String(input.id ?? ''))) return { error: 'required', value: null }
  if (!STORED_TYPES.includes(input.type)) return { error: 'imageType', value: null }
  const size = Number(input.size)
  if (!(size > 0) || size > IMAGE_MAX_BYTES) return { error: 'imageSize', value: null }
  const width = Math.round(Number(input.width) || 0)
  const height = Math.round(Number(input.height) || 0)
  if (width < 1 || height < 1 || Math.max(width, height) > IMAGE_MAX_SIDE) return { error: 'imageSize', value: null }
  const name = String(input.name ?? '').trim().slice(0, 120) || `${input.id}.webp`
  return { error: null, value: { id: input.id, name, type: input.type, size, width, height } }
}
