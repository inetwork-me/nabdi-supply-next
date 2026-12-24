/*
 * Guided tours (v1.2) · pure logic. A tour walks someone through one real task on the real screens: it highlights the
 * next control, says what to do, and moves on by itself once they've done it (a click, a filled field, a page change, a
 * sheet opening or closing). Ported from the Medical System flows engine (v17.0) to JS, with role gating and per-user
 * progress. Nothing here touches React or the DOM, so it is unit-tested (tests/unit/tours-logic.test.js).
 * Authoring guide: docs/tours.md.
 *
 * A tour (one per flow):
 *   { id: '<module>.<key>', ns, key, module, roles: ['role-…'], minutes, pages?: ['/rfq'], articles?: ['art-…'],
 *     steps: [{ key, route?, target?, advanceOn, path?, selector?, match?, optional?, waitFor?, avoid?, placement? }] }
 *   copy: messages/<loc>/<ns>.json › tours.<key>.{title, summary, done, steps.<stepKey>.{title, text}}
 *
 * advanceOn:
 *   'click'  the target (or anything inside it) is clicked
 *   'input'  the target is filled (text: a value matching `match` if given; a select: a value; a checkbox: checked)
 *   'route'  the page is at `path` (`?k=v` pairs must also be in the URL)
 *   'open'   `selector` shows up on screen (a sheet or dialog opened)
 *   'gone'   the target was seen and is now gone (a sheet's Save button after the sheet closed)
 *   'manual' read-only: the user presses Next (Enter or → too)
 */

export const ADVANCE = ['click', 'input', 'route', 'open', 'gone', 'manual']

/* ------------------------------------------------------------------ targets */

const RAW = /^[[.#]|\s/
/** The CSS selector for a step's target: a `data-tour` id, or a raw selector (starts with [ . # or has a space). */
export const targetSelector = (target) => (RAW.test(target) ? target : `[data-tour="${target}"]`)

/* ------------------------------------------------------------------ routes */

const norm = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p)

/** Does the current page match a step route? `path` may carry `?k=v` pairs that must all be present. */
export function matchRoute(pathname, search, path) {
  const [want, query] = path.split('?')
  if (norm(pathname) !== norm(want)) return false
  if (!query) return true
  const have = new URLSearchParams(search)
  return [...new URLSearchParams(query)].every(([k, v]) => have.get(k) === v)
}

/** A page pattern ('/rfq', '/rfq/*', '/rfq/:id') matches a pathname (no locale). */
export function matchPage(pathname, pattern) {
  const p = norm(pathname).split('/')
  const w = norm(pattern).split('/')
  if (w[w.length - 1] === '*') return p.length >= w.length - 1 && w.slice(0, -1).every((s, i) => s === p[i] || s.startsWith(':'))
  return p.length === w.length && w.every((s, i) => s === p[i] || (s.startsWith(':') && !!p[i]))
}

/* ------------------------------------------------------------------ filled */

/** Is an input step's target filled? f = {kind:'text',value} | {kind:'select',placeholder,value} | {kind:'check',checked} | {kind:'none'} */
export function isFilled(f, match) {
  if (f.kind === 'text') {
    const v = f.value.trim()
    if (!v) return false
    if (!match) return true
    try {
      return new RegExp(match, 'i').test(v)
    } catch {
      return true
    }
  }
  if (f.kind === 'select') return !f.placeholder
  if (f.kind === 'check') return f.checked
  return false
}

/** Can the user press Next on this step? Manual steps always; input steps once filled (or when optional). */
export function canPressNext(step, filled) {
  if (step.advanceOn === 'manual') return true
  if (step.advanceOn === 'input') return filled || !!step.optional
  return false
}

/**
 * A click on the *next* step's target while this step could be passed (a read-only step, a filled or optional field)
 * finishes this one too. If the next step is a click step the click finishes it as well (2); otherwise the tour moves
 * onto it (1). Returns how many steps the click completes from `i` (0 = not ours).
 */
export function clickCompletes(steps, i, hits, filled) {
  const cur = steps[i]
  if (!cur) return 0
  if (cur.advanceOn === 'click' && cur.target && hits(cur.target)) return 1
  const nxt = steps[i + 1]
  if (!nxt?.target || !hits(nxt.target) || !canPressNext(cur, filled)) return 0
  return nxt.advanceOn === 'click' ? 2 : 1
}

/* ------------------------------------------------------------------ access */

/**
 * env = { roleId, moduleOn(module) }. A tour is open to the user when their role is in `roles` and the module is shown
 * for their branch and role. 'denied' = the role can't run it; 'off' = the module is hidden here.
 */
export function tourAccess(tour, env) {
  if (!tour) return 'missing'
  if (!env?.roleId || !tour.roles.includes(env.roleId)) return 'denied'
  // A tour that walks through another module too (`alsoModules`) needs that one switched on as well.
  if (env.moduleOn && ![tour.module, ...(tour.alsoModules ?? [])].every((m) => env.moduleOn(m))) return 'off'
  return 'ok'
}
export const tourAvailable = (tour, env) => tourAccess(tour, env) === 'ok'

/** Every available tour, grouped by module in registry order (Help › Guided tours). */
/** Help list group of the app-wide tours (`shell: true`), listed first (v1.5). */
export const SHELL_GROUP = 'shell'

export function toursByModule(all, env) {
  const out = []
  for (const t of all) {
    if (!tourAvailable(t, env)) continue
    const key = t.shell ? SHELL_GROUP : t.module
    const g = out.find((x) => x.module === key)
    if (g) g.tours.push(t)
    else out.push({ module: key, tours: [t] })
  }
  return [...out.filter((g) => g.module === SHELL_GROUP), ...out.filter((g) => g.module !== SHELL_GROUP)]
}

/** The tour a Help article's «وريني في النظام» starts (even when the role can't: the card then says so). */
export const tourForArticle = (all, slug) => all.find((t) => t.articles?.includes(slug)) ?? null

/**
 * «جولة سريعة»: the first available tour for this page. Matches `pages` patterns first, then the first step's route.
 */
export function tourForPage(all, env, pathname) {
  // App-wide tours (shell) belong to no page: they never stand in for a page's own tour.
  const ok = all.filter((t) => !t.shell && tourAvailable(t, env))
  // Exact pages first: '/sales-orders/:id' must not win '/sales-orders/in-progress' from the tour that names it.
  const exact = (p) => !p.includes(':') && !p.endsWith('*')
  return (
    ok.find((t) => t.pages?.some((p) => exact(p) && matchPage(pathname, p))) ??
    ok.find((t) => t.pages?.some((p) => matchPage(pathname, p))) ??
    ok.find((t) => t.steps[0]?.route && matchRoute(pathname, '', t.steps[0].route.split('?')[0])) ??
    null
  )
}

/** First URL segment of a page: '/stock/products/prd-x' → 'stock' (Supply modules are first segments). */
export const sectionOf = (pathname) => String(pathname ?? '/').split('?')[0].split('/').filter(Boolean)[0] ?? ''

/**
 * Account menu «جولة سريعة» (v1.4, no trip to Help): every tour of this page's module that the user can run, in
 * registry order, with the page's own tour (tourForPage) on top.
 */
export function moduleTours(all, env, pathname) {
  const here = sectionOf(pathname)
  const list = all.filter((t) => t.module === here && tourAvailable(t, env))
  const first = tourForPage(all, env, pathname)
  return first && list.includes(first) ? [first, ...list.filter((t) => t !== first)] : list
}

/**
 * «جولة سريعة» groups (v1.5, a tour for every flow): { here, module, shell }.
 * here   = this module's tours that start on this page (`pages`: exact pages first, then :id / * patterns);
 * module = the module's other tours, registry order;
 * shell  = app-wide tours (`shell: true`: branch switch, language, account menu…), on every page.
 * A tour shows in one group only. Each list holds only tours the user can run.
 */
export function quickTourGroups(all, env, pathname) {
  const here = sectionOf(pathname)
  const ok = all.filter((t) => tourAvailable(t, env))
  const shell = ok.filter((t) => t.shell)
  const own = ok.filter((t) => !t.shell && t.module === here)
  const exact = (p) => !p.includes(':') && !p.endsWith('*')
  const onPage = (t, strict) => t.pages?.some((p) => (strict ? exact(p) : !exact(p)) && matchPage(pathname, p))
  // '/rfq/:id' is an RFQ, not '/rfq/incoming': patterns count only on a page no tour names exactly.
  const named = all.some((t) => t.pages?.some((p) => exact(p) && matchPage(pathname, p)))
  const first = [...own.filter((t) => onPage(t, true)), ...(named ? [] : own.filter((t) => onPage(t, false)))]
  return { here: first, module: own.filter((t) => !first.includes(t)), shell }
}

/**
 * The tour as this user runs it: steps with `needs: '<module>'` are left out when that module is off for them (an
 * Accountant's dashboard tour skips the assistant). Same object back when nothing is left out.
 */
export function stepsFor(tour, env) {
  if (!tour || !env?.moduleOn || !tour.steps.some((s) => s.needs)) return tour
  const steps = tour.steps.filter((s) => !s.needs || env.moduleOn(s.needs))
  return steps.length === tour.steps.length ? tour : { ...tour, steps }
}

/* ------------------------------------------------------------------ runs */

/**
 * A run = { id, i, status: 'active'|'done'|'denied', startedAt, explain?, quick?, partial? }.
 * explain = the index of a step being explained (its data wasn't there); quick = the next steps wait less;
 * partial = at least one step was only explained (the done card says so). A tour never stops half-way.
 */
export function restoreRun(saved, all, env) {
  if (!saved || typeof saved !== 'object') return null
  const t = all.find((x) => x.id === saved.id)
  if (!t || typeof saved.i !== 'number') return null
  if (saved.status === 'denied' || !tourAvailable(t, env)) return { id: t.id, i: 0, status: 'denied', startedAt: saved.startedAt ?? '' }
  const i = Math.max(0, Math.min(t.steps.length - 1, Math.floor(saved.i)))
  const status = saved.status === 'done' ? 'done' : 'active'
  // An older saved 'missing' run comes back as that step explained.
  const explain = saved.status === 'missing' ? i : typeof saved.explain === 'number' ? saved.explain : null
  return { id: t.id, i, status, startedAt: saved.startedAt ?? '', explain, quick: !!saved.quick || explain === i, partial: !!saved.partial || explain === i }
}

/** Move on from step `i` by `by` steps: the next step, or done after the last. */
export function advanceRun(run, tour, by = 1) {
  const i = run.i + by
  return i >= tour.steps.length ? { ...run, i: tour.steps.length - 1, status: 'done' } : { ...run, i, status: 'active' }
}
/** Back one step (never before the first). */
export const backRun = (run) => ({ ...run, i: Math.max(0, run.i - 1), status: 'active' })

/**
 * When a step can't be done (its target isn't there, or its button is disabled by the data): optional steps are
 * skipped; others are explained (the card says what happens there, Next carries on). The tour always reaches its end.
 */
export function onMissing(run, tour) {
  return tour.steps[run.i]?.optional ? advanceRun(run, tour) : { ...run, status: 'active', explain: run.i, quick: true, partial: true }
}

/** "Step 3 of 11" + the bar's percent (the bar fills as steps are finished). */
export function progressOf(run, tour) {
  const total = tour.steps.length
  const n = Math.min(run.i + 1, total)
  return { n, total, pct: run.status === 'done' ? 100 : Math.round(((n - 1) / total) * 100) }
}

/* ------------------------------------------------------------------ progress per user (users.tourProgress) */

export const PROGRESS_EVENTS = ['start', 'step', 'done', 'exit', 'dismissIntro']
export const INTRO_KEY = '_intro'

/**
 * Apply an event to a user's progress map { [tourId]: { startedAt, doneAt?, step, runs } , _intro?: { dismissedAt } }.
 * 'start' restarts (keeps doneAt: a finished tour stays finished), 'step' records the furthest step, 'done' stamps doneAt.
 */
export function applyProgress(progress, { tourId, event, step = 0, at }) {
  const p = { ...(progress && typeof progress === 'object' ? progress : {}) }
  if (event === 'dismissIntro') {
    p[INTRO_KEY] = { dismissedAt: at }
    return p
  }
  const was = p[tourId] ?? null
  if (event === 'start') p[tourId] = { ...was, startedAt: at, step: 0, runs: (was?.runs ?? 0) + 1 }
  else if (event === 'step') p[tourId] = { ...was, startedAt: was?.startedAt ?? at, step: Math.max(was?.step ?? 0, step) }
  else if (event === 'done') p[tourId] = { ...was, startedAt: was?.startedAt ?? at, step, doneAt: at }
  else if (event === 'exit') p[tourId] = { ...was, startedAt: was?.startedAt ?? at, step: Math.max(was?.step ?? 0, step), exitedAt: at }
  return p
}

/** 'done' | 'started' | 'new' for a tour. */
export function tourState(progress, id) {
  const r = progress?.[id]
  if (!r) return 'new'
  return r.doneAt ? 'done' : 'started'
}

/** The Dashboard's first-sign-in Alert shows until the user starts any tour or dismisses it. */
export function showIntro(progress) {
  if (!progress || typeof progress !== 'object') return true
  if (progress[INTRO_KEY]?.dismissedAt) return false
  return !Object.keys(progress).some((k) => k !== INTRO_KEY)
}

/* ------------------------------------------------------------------ placement */

function overlapArea(a, b) {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
}

/**
 * Where the step card goes (≥768): `placement` first when given ('bottom'|'top'|'start'|'end'), then under the target,
 * above it, beside it (inline-start side first), then the screen corners. It never covers the target; after that it
 * keeps clear of `avoid` (the next step's target, a result list, a toast). A target inside a sheet or dialog passes the
 * `frame` ({box, header}): the card tries beside it first and keeps off its title row. Clamped to the viewport.
 */
export function placeCard(target, avoid, w, h, vw, vh, rtl, frame = null, placement = null, gap = 12, pad = 6, m = 16) {
  const clampX = (x) => Math.min(Math.max(m, x), vw - w - m)
  const clampY = (y) => Math.min(Math.max(m, y), vh - h - m)
  const mid = clampX(target.left + (target.right - target.left) / 2 - w / 2)
  const startX = rtl ? target.right + gap : target.left - gap - w
  const endX = rtl ? target.left - gap - w : target.right + gap
  const d = frame?.box
  const beside = d
    ? [
        { left: rtl ? d.right + gap : d.left - gap - w, top: clampY(target.top) },
        { left: rtl ? d.left - gap - w : d.right + gap, top: clampY(target.top) },
      ]
    : []
  const underHeader = d && frame?.header ? [{ left: clampX(d.left + (d.right - d.left) / 2 - w / 2), top: frame.header.bottom + gap }] : []
  const named = {
    bottom: { left: mid, top: target.bottom + gap },
    top: { left: mid, top: target.top - gap - h },
    start: { left: startX, top: clampY(target.top) },
    end: { left: endX, top: clampY(target.top) },
  }
  const cands = [
    ...(placement && named[placement] ? [named[placement]] : []),
    ...beside,
    named.bottom,
    named.top,
    ...underHeader,
    named.start,
    named.end,
    { left: rtl ? m : vw - w - m, top: m },
    { left: rtl ? vw - w - m : m, top: m },
    { left: rtl ? m : vw - w - m, top: vh - h - m },
    { left: rtl ? vw - w - m : m, top: vh - h - m },
  ]
  const fits = (c) => c.left >= m - 0.5 && c.left + w <= vw - m + 0.5 && c.top >= m - 0.5 && c.top + h <= vh - m + 0.5
  const grow = (b) => ({ left: b.left - pad, top: b.top - pad, right: b.right + pad, bottom: b.bottom + pad })
  const box = (c) => ({ left: c.left, top: c.top, right: c.left + w, bottom: c.top + h })
  const clip = (b) => ({ left: Math.max(0, b.left), top: Math.max(0, b.top), right: Math.min(vw, b.right), bottom: Math.min(vh, b.bottom) })
  const others = avoid.map((b) => clip(grow(b))).filter((b) => b.right > b.left && b.bottom > b.top)
  const head = d && frame?.header ? clip(grow({ left: d.left, top: frame.header.top, right: d.right, bottom: frame.header.bottom })) : null
  const cost = (c) =>
    overlapArea(box(c), grow(target)) * 1000 + (head ? overlapArea(box(c), head) * 100 : 0) + others.reduce((s, b) => s + overlapArea(box(c), b), 0)
  const ok = cands.filter(fits)
  const pool = ok.length ? ok : cands
  const free = pool.find((c) => cost(c) === 0)
  const best = free ?? [...pool].sort((a, b) => cost(a) - cost(b))[0]
  return { left: clampX(best.left), top: clampY(best.top) }
}

/**
 * Below 768 the card docks to the bottom of the screen, or the top when the bottom would cover the target or something
 * to keep clear. A target too tall for either keeps its start in view: bottom.
 */
export function dockSide(target, avoid, h, vh, m = 12) {
  const bottom = { left: -1e6, right: 1e6, top: vh - h - m - 12, bottom: vh }
  const top = { left: -1e6, right: 1e6, top: 0, bottom: h + m + 12 }
  const hit = (zone, b) => !!b && overlapArea(zone, b) > 0
  if (target && hit(bottom, target) && hit(top, target)) return 'bottom'
  if (target && hit(bottom, target)) return 'top'
  if (avoid.some((b) => hit(bottom, b)) && !hit(top, target) && !avoid.some((b) => hit(top, b))) return 'top'
  return 'bottom'
}

/* ------------------------------------------------------------------ stepping aside */

/**
 * layers = [{ box, holdsTarget }]: open sheets, dialogs, select lists, menus, date pickers. The tour steps aside (no ring,
 * no dim, a small pill) while any of them doesn't hold the step's target: the ring and dim are painted above everything
 * and would cut through the overlay. A step whose target is inside the overlay is highlighted as usual.
 */
export const stepAside = (layers) => layers.some((l) => !l.holdsTarget)

/**
 * How the card shows (v1.4). 'pill' = a sheet/dialog is open without the target and the user has something to do there
 * (close it, then act); 'aside' = same layer, but the step needs Next (explained, or read-only): full card in a clear
 * corner; 'card' = normal.
 */
export const cardMode = (active, aside, waitingForUser) => (!active || !aside ? 'card' : waitingForUser ? 'pill' : 'aside')

/** The ring (and dim) shows only for an active step with a target on screen, not stepping aside and not covered. */
export const showRing = (active, hasRect, aside, covered) => active && hasRect && !aside && !covered

/** Where the pill goes while stepping aside: the first corner clear of every overlay (≥768), top/bottom below 768. */
export function pillSpot(avoid, w, h, vw, vh, rtl, narrow, m = 12) {
  const end = rtl ? m : vw - w - m
  const start = rtl ? vw - w - m : m
  const mid = Math.max(m, (vw - w) / 2)
  const cands = narrow
    ? [
        { left: mid, top: m },
        { left: mid, top: vh - h - m },
      ]
    : [
        { left: end, top: vh - h - m },
        { left: end, top: m },
        { left: start, top: vh - h - m },
        { left: start, top: m },
      ]
  const cost = (c) => avoid.reduce((s, b) => s + overlapArea({ left: c.left, top: c.top, right: c.left + w, bottom: c.top + h }, b), 0)
  return cands.find((c) => cost(c) === 0) ?? [...cands].sort((a, b) => cost(a) - cost(b))[0]
}

/* ------------------------------------------------------------------ registry checks (tests) */

/** Problems with a tour definition (empty = fine). Used by the unit test over the whole registry. */
export function tourProblems(t, roleIds = []) {
  const out = []
  if (!t.id || t.id !== `${t.module}.${t.key}`) out.push(`id must be <module>.<key>: ${t.id}`)
  if (!t.ns) out.push('ns missing')
  if (!Array.isArray(t.roles) || !t.roles.length) out.push('roles missing')
  for (const r of t.roles ?? []) if (roleIds.length && !roleIds.includes(r)) out.push(`unknown role ${r}`)
  if (!t.steps?.length) out.push('no steps')
  else if (!t.steps[0].route) out.push('first step needs a route')
  const keys = new Set()
  for (const s of t.steps ?? []) {
    if (keys.has(s.key)) out.push(`duplicate step ${s.key}`)
    keys.add(s.key)
    if (!ADVANCE.includes(s.advanceOn)) out.push(`step ${s.key}: bad advanceOn ${s.advanceOn}`)
    if (['click', 'input', 'gone'].includes(s.advanceOn) && !s.target) out.push(`step ${s.key}: needs a target`)
    if (s.advanceOn === 'route' && !s.path) out.push(`step ${s.key}: route needs path`)
    if (s.advanceOn === 'open' && !s.selector) out.push(`step ${s.key}: open needs selector`)
  }
  return out
}
