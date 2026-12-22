'use client'

/**
 * GitHub Pages build: the app's own page and layout components, run in the browser.
 * scripts/build-pages.mjs keeps every page.jsx as page.source.jsx and puts a thin page in front of it that renders
 * <StaticPage page={…} />. Here the page's async server parts (Content(), ShellWithSession() …) are awaited with the
 * URL's params and search params, over the browser store; the client components they return render as usual.
 * Writes (the same route handlers, see actions.js) fire DATA_EVENT and every page re-reads, like router.refresh().
 */
import * as React from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useLocale, useMessages } from 'next-intl'
import { callRoute, DATA_EVENT, downloadFrom, isApiUrl } from './actions'
import { setIntl } from './runtime'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const isAsync = (fn) => typeof fn === 'function' && fn.constructor?.name === 'AsyncFunction'

/* ------------------------------------------------------------------ /api/* in the browser */

let installed = false
function installApi() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const realFetch = window.fetch.bind(window)
  window.fetch = (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input?.url
    if (url && isApiUrl(url)) {
      let body
      try {
        body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined
      } catch {
        body = undefined
      }
      return callRoute(url, { method: (init.method ?? 'GET').toUpperCase(), body })
    }
    return realFetch(input, init)
  }
  // <a href="/api/export/…" download>: run the export route here and save its file.
  document.addEventListener(
    'click',
    (e) => {
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!a || !isApiUrl(a.getAttribute('href'))) return
      e.preventDefault()
      downloadFrom(a.getAttribute('href')).catch((err) => console.error('[static download]', err))
    },
    true,
  )
  // Links the server built as '/ar/…' (print views opened in a new tab) need the Pages base path.
  const open = window.open.bind(window)
  window.open = (url, ...rest) => open(typeof url === 'string' && BASE && url.startsWith('/') && !url.startsWith(`${BASE}/`) ? BASE + url : url, ...rest)
}

/* ------------------------------------------------------------------ resolving the server parts */

class Redirect extends Error {
  constructor(url) {
    super('redirect')
    this.url = url
  }
}

function asControl(e) {
  const d = typeof e?.digest === 'string' ? e.digest : ''
  if (d.startsWith('NEXT_REDIRECT')) return new Redirect(d.split(';')[2] ?? null)
  if (d.startsWith('NEXT_HTTP_ERROR_FALLBACK;404') || d === 'NEXT_NOT_FOUND') return 'notFound'
  return null
}

/** Await every async component in the tree (server parts); leave client components and host elements as they are. */
async function resolve(node) {
  if (node == null || typeof node !== 'object') return node
  if (Array.isArray(node)) return Promise.all(node.map(resolve))
  if (typeof node.then === 'function') return resolve(await node)
  if (!React.isValidElement(node)) return node
  if (isAsync(node.type)) return resolve(await node.type(node.props))
  const { children } = node.props ?? {}
  if (children === undefined) return node
  const out = await resolve(children)
  return out === children ? node : React.cloneElement(node, undefined, ...(Array.isArray(out) ? out : [out]))
}

function useDataTick() {
  const [tick, setTick] = React.useState(0)
  React.useEffect(() => {
    const on = () => setTick((n) => n + 1)
    window.addEventListener(DATA_EVENT, on)
    return () => window.removeEventListener(DATA_EVENT, on)
  }, [])
  return tick
}

/**
 * `dynamic` = the route's dynamic segment names. A detail page for something made in the browser (a new RFQ) was not
 * built: 404.html sends it to the '_' copy with ?__id=<id>, read back here.
 */
function useRouteParams(dynamic) {
  const params = useParams()
  const sp = useSearchParams()
  return React.useMemo(() => {
    const out = { ...params }
    for (const name of dynamic) if (out[name] === '_' && sp.get('__id')) out[name] = sp.get('__id')
    return out
  }, [params, sp, dynamic])
}

function spObject(sp) {
  const out = {}
  for (const [k, v] of sp) {
    if (k === '__id') continue
    out[k] = k in out ? [].concat(out[k], v) : v
  }
  return out
}

/**
 * Call the root server component (page or layout, sync or async), show its own Suspense fallback (the skeleton) at
 * once, then await the rest. Re-runs when `key` changes and after every write.
 */
function useResolved(Root, props, key) {
  const router = useRouter()
  const tick = useDataTick()
  const locale = useLocale()
  const messages = useMessages()
  setIntl({ locale, messages })
  const [state, setState] = React.useState({ tree: null, fallback: null, notFound: false })
  const shown = React.useRef(null) // the key + locale of the tree on screen
  React.useEffect(() => {
    installApi()
    let live = true
    // Re-read after a write on the same page (not a page change): it refreshes data only. Its redirects are skipped,
    // because the action that wrote already sends the user on (checkout → placed; a re-read of the emptied checkout
    // used to win that race and land on the cart).
    const reread = shown.current === `${key}|${locale}`
    ;(async () => {
      const top = await Root(props)
      if (live && React.isValidElement(top) && top.type === React.Suspense) setState((s) => (s.tree ? s : { ...s, fallback: top.props.fallback ?? null }))
      const tree = await resolve(top)
      // A transition: when part of the new tree suspends, React keeps the current screen (an open sheet, the tour on it)
      // instead of hiding it behind a fallback, like router.refresh() does in the real app.
      if (live) {
        shown.current = `${key}|${locale}`
        React.startTransition(() => setState({ tree, fallback: null, notFound: false }))
      }
    })().catch((e) => {
      const c = asControl(e)
      if (c instanceof Redirect && reread) return
      if (c instanceof Redirect && c.url) router.replace(c.url.startsWith(BASE) ? c.url.slice(BASE.length) || '/' : c.url)
      else if (c === 'notFound') {
        if (live) setState({ tree: null, fallback: null, notFound: true })
      } else console.error('[static page]', e)
    })
    return () => {
      live = false
    }
  }, [key, tick, locale]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

/* ------------------------------------------------------------------ pages and layouts */

export function StaticPage({ page, dynamic = [] }) {
  const params = useRouteParams(dynamic)
  const sp = useSearchParams()
  const key = `${JSON.stringify(params)}?${sp.toString()}`
  const { tree, fallback, notFound } = useResolved(page, { params: Promise.resolve(params), searchParams: Promise.resolve(spObject(sp)) }, key)
  if (notFound) return <NotFoundNote />
  return tree ?? fallback
}

/** The layout is resolved once with a slot for its children, so a page change never waits for the shell. */
const Children = React.createContext(null)
function Slot() {
  return React.useContext(Children)
}

export function StaticLayout({ layout, children }) {
  const params = useParams()
  const { tree, fallback } = useResolved(layout, { params: Promise.resolve(params), children: <Slot /> }, JSON.stringify(params?.locale ?? ''))
  return <Children.Provider value={children}>{tree ?? fallback}</Children.Provider>
}

function NotFoundNote() {
  return <div className="p-6 type-body-sm text-muted-foreground">404</div>
}
