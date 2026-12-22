'use client'

/**
 * GitHub Pages build: the app's own API route handlers, run in the browser (no server on static hosting).
 * callRoute('/api/actions/rfq/send', { method: 'POST', body }) → the same Response the server would send.
 * After a successful write every page and the shell re-read their data (DATA_EVENT).
 */
import { ROUTES } from './routes'

export const DATA_EVENT = 'nabdi:data-changed'

function match(pathname) {
  const parts = pathname.replace(/^\/+|\/+$/g, '').split('/')
  // Static segments before dynamic ones, like Next's router.
  const ranked = [...ROUTES].sort((a, b) => a[0].filter((s) => s.startsWith('[')).length - b[0].filter((s) => s.startsWith('[')).length)
  for (const [segs, load] of ranked) {
    if (segs.length !== parts.length) continue
    const params = {}
    if (segs.every((s, i) => (s.startsWith('[') ? ((params[s.slice(1, -1)] = decodeURIComponent(parts[i])), true) : s === parts[i]))) return { load, params }
  }
  return null
}

/** Strip the Pages base path so '/nabdi-supply-next/api/…' and '/api/…' both match. */
function apiPath(url) {
  const u = new URL(url, window.location.origin)
  const base = process.env.NEXT_PUBLIC_BASE_PATH || ''
  const path = base && u.pathname.startsWith(base) ? u.pathname.slice(base.length) : u.pathname
  return { u, path }
}

export function isApiUrl(url) {
  try {
    return apiPath(url).path.startsWith('/api/')
  } catch {
    return false
  }
}

/** Writes that change nothing a page shows. */
const QUIET = ['/api/actions/tours/']

export async function callRoute(url, { method = 'GET', body } = {}) {
  const { u, path } = apiPath(url)
  const hit = match(path)
  if (!hit) return Response.json({ ok: false, error: 'notFound' }, { status: 404 })
  const mod = await hit.load()
  const handler = mod[method]
  if (!handler) return Response.json({ ok: false, error: 'notFound' }, { status: 405 })
  const request = new Request(u.toString(), {
    method,
    headers: { 'content-type': 'application/json' },
    body: method === 'GET' || method === 'HEAD' ? undefined : JSON.stringify(body ?? {}),
  })
  const res = await handler(request, { params: Promise.resolve(hit.params) })
  // A write re-reads every page (like router.refresh()). Tour progress is bookkeeping, not page data: re-reading on each
  // tour step hid an open sheet for a moment, and the tour took that as "closed without saving" (v1.4).
  if (method !== 'GET' && res.ok && !QUIET.some((q) => path.startsWith(q))) window.dispatchEvent(new Event(DATA_EVENT))
  return res
}

/** postAction for the Pages build: same answer shape as the fetch version. */
export async function staticPostAction(url, body) {
  let res
  try {
    res = await callRoute(url, { method: 'POST', body })
  } catch (e) {
    console.error('[static action]', url, e)
    throw Object.assign(new Error('server'), { code: 'server' })
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw Object.assign(new Error(data.error ?? 'server'), { code: data.error ?? 'server', data })
  return data
}

/** A download link to /api/export/… : run its GET route here and save the file it returns. */
export async function downloadFrom(url) {
  const res = await callRoute(url, { method: 'GET' })
  if (!res.ok) throw Object.assign(new Error('server'), { code: 'server' })
  const blob = await res.blob()
  const cd = res.headers.get('content-disposition') ?? ''
  const name = /filename\*=UTF-8''([^;]+)/i.exec(cd)?.[1] ?? /filename="?([^";]+)"?/i.exec(cd)?.[1] ?? 'export'
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = decodeURIComponent(name)
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
