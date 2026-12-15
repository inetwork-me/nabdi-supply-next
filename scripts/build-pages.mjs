// Static build for GitHub Pages: `npm run build:pages` → ./out (same idea as the Medical System's build:pages).
// GitHub Pages serves files only, so the app's data and its API routes run in the visitor's browser:
//   · the work happens in a throwaway copy (.pages-build/), the repo itself is never changed;
//   · src/lib/server/store.js → the browser store (src/lib/static/store.browser.js, seeded from data/seed);
//   · src/app/api → src/static-api: the same route handlers, called in the browser (src/lib/static/actions.js);
//   · every page/layout keeps its code (page.source.jsx) behind a thin page that runs it in the browser
//     (src/lib/static/static-page.jsx) — params, search params, redirects, skeletons and re-reads after writes;
//   · connection() / cookies() / setRequestLocale() and 'server-only' are swapped for browser versions;
//   · src/proxy.js (locale redirect) can't run on static hosting: index.html sends the site root to /ar/;
//   · 404.html sends a detail page that was made in the browser (a new RFQ) to its '_' copy, ?__id=<id>.
// Then the static export (NEXT_PUBLIC_STATIC_EXPORT=1 in next.config.mjs) under the base path.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, lstatSync, readFileSync, readdirSync, renameSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync, copyFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

const ROOT = resolve('.')
const WORK = join(ROOT, '.pages-build')
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '/nabdi-supply-next'
const version = process.env.GITHUB_SHA?.slice(0, 12) || `local-${Date.now()}`
const posix = (p) => p.split(sep).join('/')

/* ---------------------------------------------------------------- 1. a throwaway copy */
const SKIP = new Set(['node_modules', '.next', 'out', '.git', '.pages-build', 'test-results', 'playwright-report', 'screenshots'])
/** Remove the copy. Its node_modules is a link to the real one: drop the link first, never what it points to. */
function dropWork() {
  const link = join(WORK, 'node_modules')
  try {
    if (lstatSync(link)) {
      try {
        unlinkSync(link)
      } catch {
        rmdirSync(link)
      }
    }
  } catch {}
  if (existsSync(join(WORK, 'node_modules'))) throw new Error('could not remove the node_modules link in .pages-build')
  rmSync(WORK, { recursive: true, force: true })
}
dropWork()
for (const entry of readdirSync(ROOT)) {
  if (SKIP.has(entry)) continue
  cpSync(join(ROOT, entry), join(WORK, entry), { recursive: true, filter: (src) => !posix(relative(ROOT, src)).startsWith('data/db') })
}
symlinkSync(join(ROOT, 'node_modules'), join(WORK, 'node_modules'), 'junction')
const w = (...p) => join(WORK, ...p)

const walk = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}
const read = (p) => readFileSync(p, 'utf8')

/* ---------------------------------------------------------------- 2. no server */
rmSync(w('src/proxy.js'), { force: true })
renameSync(w('src/app/api'), w('src/static-api'))
copyFileSync(w('src/lib/static/store.browser.js'), w('src/lib/server/store.js'))

const seedFiles = readdirSync(w('data/seed')).filter((f) => f.endsWith('.json'))
const ident = (name) => `seed_${name.replace(/\W/g, '_')}`
writeFileSync(
  w('src/lib/static/seed.js'),
  `${seedFiles.map((f) => `import ${ident(f.slice(0, -5))} from '../../../data/seed/${f}'`).join('\n')}\n\nexport const SEED = {\n${seedFiles.map((f) => `  ${JSON.stringify(f.slice(0, -5))}: ${ident(f.slice(0, -5))},`).join('\n')}\n}\n`,
)

// Server-only calls → browser versions; 'server-only' guards dropped (the code runs in the browser on purpose).
const rootLayout = posix(w('src/app/[locale]/layout.jsx'))
const keepServer = new Set([rootLayout, posix(w('src/i18n/request.js'))])
let swapped = 0
for (const file of walk(w('src'))) {
  if (!/\.(js|jsx|mjs)$/.test(file) || keepServer.has(posix(file))) continue
  const text = read(file)
  const next = text
    .replace(/^import 'server-only'\r?\n/m, '')
    .replace(/import \{ connection \} from 'next\/server'/g, "import { connection } from '@/lib/static/runtime'")
    .replace(/import \{ cookies \} from 'next\/headers'/g, "import { cookies } from '@/lib/static/runtime'")
    .replace(/from 'next-intl\/server'/g, "from '@/lib/static/runtime'")
  if (next !== text) {
    writeFileSync(file, next)
    swapped++
  }
}
const left = walk(w('src')).filter((f) => !keepServer.has(posix(f)) && /\.(jsx?|mjs)$/.test(f) && /from 'next\/server'|from 'next\/headers'|from 'next-intl\/server'/.test(read(f)))
if (left.length) {
  console.error('Server-only imports left:', left.map((f) => posix(relative(WORK, f))))
  process.exit(1)
}

/* ---------------------------------------------------------------- 3. API routes in the browser */
const routes = walk(w('src/static-api'))
  .filter((f) => f.endsWith(`${sep}route.js`))
  .map((f) => posix(relative(w('src/static-api'), f)).replace(/\/?route\.js$/, ''))
writeFileSync(
  w('src/lib/static/routes.js'),
  `export const ROUTES = [\n${routes
    .map((r) => `  [${JSON.stringify(['api', ...(r ? r.split('/') : [])])}, () => import('@/static-api/${r ? `${r}/` : ''}route.js')],`)
    .join('\n')}\n]\n`,
)

/* ---------------------------------------------------------------- 4. pages and layouts run in the browser */
// Detail pages built for the seed's ids (+ '_' for anything made in the browser later).
const seed = (name) => JSON.parse(read(w('data/seed', `${name}.json`)))
const ids = (name) => {
  const rows = seed(name)
  return (Array.isArray(rows) ? rows : []).map((r) => r.id).filter(Boolean)
}
const DYNAMIC_IDS = {
  'rfq/[id]': () => ids('rfqs'),
  'compare/[rfqId]': () => ids('rfqs'),
  'help/articles/[articleId]': () => ids('articles'),
  'help/topics/[topicId]': () => ids('helpTopics'),
  'invoices/[id]': () => ids('invoices'),
  'listings/[id]': () => ids('listings'),
  'marketplace/products/[productId]': () => ids('products'),
  'providers/[id]': () => ids('providers'),
  'purchase-orders/[id]': () => ids('purchaseOrders'),
  'receiving/[poId]': () => ids('purchaseOrders'),
  'reports/products/[productId]': () => ids('products'),
  'sales-orders/[id]': () => ids('salesOrders'),
  'stock/products/[id]': () => ids('products'),
}

const appDir = w('src/app/[locale]')
const dynamicRoutes = []
let pages = 0
for (const file of walk(appDir)) {
  const name = file.split(sep).pop()
  if (name !== 'page.jsx' && name !== 'layout.jsx') continue
  if (posix(file) === rootLayout) continue
  const dir = file.slice(0, -name.length - 1)
  const kind = name.slice(0, -4) // page | layout
  renameSync(file, join(dir, `${kind}.source.jsx`))
  const route = posix(relative(appDir, dir)).replace(/\(app\)\/?/, '')
  const dyn = route.split('/').filter((s) => s.startsWith('[')).map((s) => s.slice(1, -1))
  if (kind === 'layout') {
    writeFileSync(
      join(dir, 'layout.static.jsx'),
      `'use client'\nimport { StaticLayout } from '@/lib/static/static-page'\nimport Layout from './layout.source'\n\nexport default function StaticRouteLayout({ children }) {\n  return <StaticLayout layout={Layout}>{children}</StaticLayout>\n}\n`,
    )
    writeFileSync(join(dir, 'layout.jsx'), `import StaticRouteLayout from './layout.static'\n\nexport default function Layout({ children }) {\n  return <StaticRouteLayout>{children}</StaticRouteLayout>\n}\n`)
    continue
  }
  pages++
  writeFileSync(
    join(dir, 'page.static.jsx'),
    `'use client'\nimport { Suspense } from 'react'\nimport { StaticPage } from '@/lib/static/static-page'\nimport Page from './page.source'\n\nconst DYNAMIC = ${JSON.stringify(dyn)}\n\nexport default function StaticRoute() {\n  return (\n    <Suspense fallback={null}>\n      <StaticPage page={Page} dynamic={DYNAMIC} />\n    </Suspense>\n  )\n}\n`,
  )
  let params = ''
  if (dyn.length) {
    const list = DYNAMIC_IDS[route]
    if (!list) {
      console.error(`No id list for the dynamic route ${route}: add it to DYNAMIC_IDS`)
      process.exit(1)
    }
    const values = [...new Set([...list(), '_'])]
    params = `export function generateStaticParams() {\n  return ${JSON.stringify(values.map((v) => ({ [dyn[0]]: v })))}\n}\n\n`
    dynamicRoutes.push(route)
  }
  writeFileSync(join(dir, 'page.jsx'), `import StaticRoute from './page.static'\n\n${params}export default function Page() {\n  return <StaticRoute />\n}\n`)
}
console.log(`Pages build copy: ${pages} pages, ${routes.length} API routes, ${swapped} files with browser runtime calls`)

/* ---------------------------------------------------------------- 5. build */
const r = spawnSync('npx next build', {
  cwd: WORK,
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    NEXT_PUBLIC_STATIC_EXPORT: '1',
    NEXT_PUBLIC_BASE_PATH: base,
    NEXT_PUBLIC_DATA_VERSION: version,
    PAGES_TURBOPACK_ROOT: ROOT,
    NEXT_TELEMETRY_DISABLED: '1',
  },
})
if (r.status !== 0) process.exit(r.status ?? 1)

/* ---------------------------------------------------------------- 6. finish ./out */
const OUT = join(ROOT, 'out')
rmSync(OUT, { recursive: true, force: true })
renameSync(w('out'), OUT)

// Client navigation asks for the dot-joined payload names (__next.$d$locale.….txt); write a flat copy of each nested
// one so in-app navigation stays soft on static hosting (as in the Medical System build).
let flat = 0
function flatten(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (!e.isDirectory()) continue
    if (e.name.startsWith('__next.')) {
      const inner = (d, prefix) => {
        for (const x of readdirSync(d, { withFileTypes: true })) {
          const q = join(d, x.name)
          if (x.isDirectory()) inner(q, `${prefix}.${x.name}`)
          else {
            copyFileSync(q, join(dir, `${prefix}.${x.name}`))
            flat++
          }
        }
      }
      inner(p, e.name)
    } else flatten(p)
  }
}
flatten(OUT)

const title = 'Nabdi Supply'
writeFileSync(
  join(OUT, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>${title}</title><meta http-equiv="refresh" content="0; url=${base}/ar/"><link rel="canonical" href="${base}/ar/"><a href="${base}/ar/">${title}</a>\n`,
)
// Unknown path: a detail page for something made in this browser → its '_' copy with ?__id=; else the dashboard.
writeFileSync(
  join(OUT, '404.html'),
  `<!doctype html><meta charset="utf-8"><title>${title}</title><script>
(function () {
  var base = ${JSON.stringify(base)}
  var routes = ${JSON.stringify(dynamicRoutes)}
  var path = location.pathname.indexOf(base) === 0 ? location.pathname.slice(base.length) : location.pathname
  var parts = path.replace(/^\\/+|\\/+$/g, '').split('/')
  var locale = parts[0] === 'en' ? 'en' : 'ar'
  var rest = parts.slice(1)
  for (var i = 0; i < routes.length; i++) {
    var segs = routes[i].split('/')
    if (segs.length !== rest.length) continue
    var id = null, ok = true
    for (var j = 0; j < segs.length; j++) {
      if (segs[j].charAt(0) === '[') id = rest[j]
      else if (segs[j] !== rest[j]) { ok = false; break }
    }
    if (ok && id && id !== '_') {
      var target = segs.map(function (s) { return s.charAt(0) === '[' ? '_' : s }).join('/')
      var q = new URLSearchParams(location.search)
      q.set('__id', decodeURIComponent(id))
      location.replace(base + '/' + locale + '/' + target + '/?' + q.toString() + location.hash)
      return
    }
  }
  location.replace(base + '/' + locale + '/dashboard/')
})()
</script>\n`,
)
writeFileSync(join(OUT, '.nojekyll'), '')
dropWork()
console.log(`Flattened ${flat} navigation payloads\nStatic site ready in ./out (base path ${base || '/'}, data version ${version})`)
