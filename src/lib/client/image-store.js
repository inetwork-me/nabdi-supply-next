'use client'

/**
 * Product images in the browser (v1.6, user choice 2026-12-27: IndexedDB). The product record keeps only the metadata
 * { id, name, type, size, width, height }; the downscaled picture is a Blob in IndexedDB `nabdi-supply-images` › `images`,
 * keyed by that id. Works the same in dev and on the GitHub Pages build (no server storage, brief §9).
 * prepareImage(file) → { blob, meta }: checks the file, draws it on a canvas at most 600 px on the long side and encodes
 * WebP (JPEG when the browser can't).
 */
import * as React from 'react'
import { checkImageFile, fitSize, IMAGE_MAX_SIDE } from '@/lib/domain/product-image'

const DB = 'nabdi-supply-images'
const STORE = 'images'
const urls = new Map() // id → object URL (kept for the page's life; images are small)
const listeners = new Set()

function open() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('noIndexedDB'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx(mode, fn) {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode)
      const req = fn(t.objectStore(STORE))
      t.oncomplete = () => resolve(req?.result)
      t.onerror = () => reject(t.error)
      t.onabort = () => reject(t.error)
    })
  } finally {
    db.close()
  }
}

export function newImageId() {
  const rnd = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `img-${rnd.toLowerCase()}`
}

export async function putImage(id, blob) {
  await tx('readwrite', (s) => s.put(blob, id))
  const old = urls.get(id)
  if (old) URL.revokeObjectURL(old)
  urls.delete(id)
  listeners.forEach((l) => l())
}

export async function deleteImage(id) {
  if (!id) return
  await tx('readwrite', (s) => s.delete(id)).catch(() => {})
  const old = urls.get(id)
  if (old) URL.revokeObjectURL(old)
  urls.delete(id)
  listeners.forEach((l) => l())
}

/** Object URL of a stored image, or null when it isn't in this browser. */
export async function imageUrl(id) {
  if (!id) return null
  if (urls.has(id)) return urls.get(id)
  const blob = await tx('readonly', (s) => s.get(id)).catch(() => null)
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  urls.set(id, url)
  return url
}

function loadBitmap(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(Object.assign(new Error('decode'), { code: 'failed' }))
    }
    img.src = url
  })
}

const toBlob = (canvas, type, q) => new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, q))

/**
 * Check + downscale a picked file. Throws { code: 'type' | 'size' | 'failed' }.
 * Returns { blob, meta: { id, name, type, size, width, height }, sourceSize }.
 */
export async function prepareImage(file, { max = IMAGE_MAX_SIDE } = {}) {
  const bad = checkImageFile(file)
  if (bad) throw Object.assign(new Error(bad), { code: bad })
  const { img, url } = await loadBitmap(file)
  try {
    const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, max)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Object.assign(new Error('canvas'), { code: 'failed' })
    ctx.fillStyle = '#fff' // transparent PNGs become JPEG-safe
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)
    let blob = await toBlob(canvas, 'image/webp', 0.85)
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.85)
    if (!blob) throw Object.assign(new Error('encode'), { code: 'failed' })
    const id = newImageId()
    return { blob, sourceSize: file.size, meta: { id, name: String(file.name || `${id}.webp`).slice(0, 120), type: blob.type, size: blob.size, width, height } }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** The stored image's URL for `image` metadata: undefined while loading, null when this browser doesn't have it. */
export function useStoredImage(image) {
  const id = image?.id ?? null
  const [state, setState] = React.useState(() => ({ id, url: id && urls.has(id) ? urls.get(id) : undefined }))
  React.useEffect(() => {
    let live = true
    const load = () => {
      if (!id) return setState({ id, url: null })
      imageUrl(id).then((url) => live && setState({ id, url }), () => live && setState({ id, url: null }))
    }
    load()
    listeners.add(load)
    return () => {
      live = false
      listeners.delete(load)
    }
  }, [id])
  return state.id === id ? state.url : id && urls.has(id) ? urls.get(id) : undefined
}
