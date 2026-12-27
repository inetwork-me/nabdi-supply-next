import { describe, expect, it } from 'vitest'
import { checkImageFile, fitSize, imageMeta, IMAGE_MAX_BYTES, placeholderSrc, validateImage } from '@/lib/domain/product-image'

describe('product images (v1.6)', () => {
  it('accepts JPG / PNG / WebP up to 5 MB (by MIME, or by extension when the browser gives none)', () => {
    expect(checkImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 1000 })).toBe(null)
    expect(checkImageFile({ name: 'a.webp', type: '', size: 1000 })).toBe(null)
    expect(checkImageFile({ name: 'a.gif', type: 'image/gif', size: 1000 })).toBe('type')
    expect(checkImageFile({ name: 'a.pdf', type: 'application/pdf', size: 1000 })).toBe('type')
    expect(checkImageFile({ name: 'a.png', type: 'image/png', size: IMAGE_MAX_BYTES + 1 })).toBe('size')
    expect(checkImageFile({ name: 'a.png', type: 'image/png', size: 0 })).toBe('size')
    expect(checkImageFile(null)).toBe('type')
  })
  it('downscales to 600 px on the long side, keeps the ratio, never upscales', () => {
    expect(fitSize(1615, 1615)).toEqual({ width: 600, height: 600 })
    expect(fitSize(3000, 1500)).toEqual({ width: 600, height: 300 })
    expect(fitSize(400, 1200)).toEqual({ width: 200, height: 600 })
    expect(fitSize(320, 200)).toEqual({ width: 320, height: 200 })
  })
  it('meta line: type · size', () => {
    expect(imageMeta({ type: 'image/jpeg', size: 480 * 1024 })).toBe('JPG · 480 KB')
    expect(imageMeta({ type: 'image/webp', size: 2.5 * 1024 * 1024 })).toBe('WebP · 2.5 MB')
    expect(imageMeta(null)).toBe('')
  })
  it('validateImage: required for new, kept on edit, rules on the stored copy', () => {
    const ok = { id: 'img-abcd-1234', name: 'x.jpg', type: 'image/webp', size: 40000, width: 600, height: 450 }
    expect(validateImage(undefined)).toEqual({ error: 'required', value: null })
    expect(validateImage(undefined, null)).toEqual({ error: null, value: null })
    expect(validateImage(undefined, ok).value).toEqual(ok)
    expect(validateImage(null, ok).error).toBe('required')
    expect(validateImage(ok).value).toEqual(ok)
    expect(validateImage({ ...ok, id: '../etc' }).error).toBe('required')
    expect(validateImage({ ...ok, type: 'image/svg+xml' }).error).toBe('imageType')
    expect(validateImage({ ...ok, width: 1200 }).error).toBe('imageSize')
  })
  it('placeholder path honours the Pages base path', () => {
    expect(placeholderSrc()).toMatch(/\/images\/products\/placeholder\.webp$/)
  })
})
