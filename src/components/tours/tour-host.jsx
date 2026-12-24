'use client'

// Guided tours (v1.2) · runner + context. «جولات تعريفية»: a ring on the next control and a card that says what to do.
// The user does it; the tour notices (click, filled field, page change, sheet opened/closed) and moves on, across pages
// and sheets, until the task is done. Ported from the Medical System flows runner (v17.0). DS parts only: the card is a
// Popover-styled surface (bg-popover, border, shadow-lg, rounded-xl) with Badge, Progress and Button.
//
// Mounted once by the app shell (<TourProvider>). Start one with useTours().start(id). Authoring guide: docs/tours.md.
// The run lives in sessionStorage (it survives page changes and reloads); progress is saved per user on the server
// (users.tourProgress) through POST /api/actions/tours/progress.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { createPortal } from 'react-dom'
import { DismissableLayer } from 'radix-ui/internal'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { postAction } from '@/lib/client/api'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ActionGroup } from '@/components/nabdi/page-header'
import {
  advanceRun,
  applyProgress,
  backRun,
  canPressNext,
  clickCompletes,
  dockSide,
  isFilled,
  matchRoute,
  onMissing,
  cardMode,
  pillSpot,
  placeCard,
  progressOf,
  restoreRun,
  showIntro,
  showRing as ringShows,
  stepAside,
  stepsFor,
  targetSelector,
  tourAccess,
  tourForArticle,
  tourForPage,
  moduleTours, quickTourGroups,
  tourState,
  toursByModule,
} from './logic'
import { TOURS, tourById } from './registry'

export const RUN_KEY = 'nabdi.tour.run'
const RUN_EVENT = 'nabdi:tour'

/* ------------------------------------------------------------------ context */

const TourContext = React.createContext(null)

/** Tours for the signed-in user: what they can run, their progress, and start(). null outside the app shell. */
export function useTours() {
  return React.useContext(TourContext)
}

/** Copy of a tour (its module namespace › tours.<key>). */
export function useTourText(tour) {
  const t = useTranslations(tour?.ns ?? 'common')
  if (!tour) return null
  const k = `tours.${tour.key}`
  return {
    title: t(`${k}.title`),
    summary: t(`${k}.summary`),
    done: t(`${k}.done`),
    // `missing` (optional): what the missing card says when this step's target isn't there (nothing waiting, etc.).
    step: (key) => ({
      title: t(`${k}.steps.${key}.title`),
      text: t(`${k}.steps.${key}.text`),
      missing: t.has(`${k}.steps.${key}.missing`) ? t(`${k}.steps.${key}.missing`) : null,
    }),
  }
}

const readRun = () => {
  try {
    return JSON.parse(sessionStorage.getItem(RUN_KEY) ?? 'null')
  } catch {
    return null
  }
}
const saveRun = (r) => {
  try {
    if (r) sessionStorage.setItem(RUN_KEY, JSON.stringify(r))
    else sessionStorage.removeItem(RUN_KEY)
  } catch {}
}

/**
 * value = { userId, roleId, roleNames: {roleId: {ar,en}}, progress, hiddenModules } from the session (app layout).
 * Without a userId (the shell's loading fallback) tours stay idle.
 */
export function TourProvider({ value, children }) {
  const { userId, roleId, roleNames = {}, hiddenModules = [] } = value ?? {}
  const [progress, setProgress] = React.useState(value?.progress ?? {})
  const [seenProgress, setSeenProgress] = React.useState(value?.progress)
  if (value?.progress !== seenProgress) {
    setSeenProgress(value?.progress)
    setProgress(value?.progress ?? {})
  }
  const hiddenKey = hiddenModules.join(',')
  const env = React.useMemo(() => ({ roleId, moduleOn: (m) => !hiddenKey.split(',').includes(m) }), [roleId, hiddenKey])

  // Progress events: applied locally at once, then saved (a failed save only costs the badge; the run goes on).
  const record = React.useCallback((tourId, event, step = 0) => {
    setProgress((p) => applyProgress(p, { tourId, event, step, at: new Date().toISOString() }))
    postAction('/api/actions/tours/progress', { tourId, event, step }, { keepalive: true })
      .then((d) => d?.progress && setProgress(d.progress))
      .catch(() => {})
  }, [])

  const start = React.useCallback(
    (id) => {
      const tour = tourById(id)
      if (!tour) return
      const ok = tourAccess(tour, env) === 'ok'
      saveRun({ id, i: 0, status: ok ? 'active' : 'denied', startedAt: new Date().toISOString(), userId })
      if (ok) record(id, 'start', 0)
      window.dispatchEvent(new Event(RUN_EVENT))
    },
    [env, record, userId],
  )

  const api = React.useMemo(
    () => ({
      ready: !!userId,
      env,
      roleNames,
      progress,
      start,
      record,
      byModule: () => toursByModule(TOURS, env),
      forArticle: (slug) => tourForArticle(TOURS, slug),
      forPage: (pathname) => tourForPage(TOURS, env, pathname),
      forModule: (pathname) => moduleTours(TOURS, env, pathname),
      quickGroups: (pathname) => quickTourGroups(TOURS, env, pathname),
      state: (id) => tourState(progress, id),
      access: (id) => tourAccess(tourById(id), env),
      intro: showIntro(progress),
      dismissIntro: () => record(null, 'dismissIntro'),
    }),
    [userId, env, roleNames, progress, start, record],
  )

  return (
    <TourContext.Provider value={api}>
      {children}
      {userId && <TourHost userId={userId} env={env} record={record} />}
    </TourContext.Provider>
  )
}

/* ------------------------------------------------------------------ DOM helpers */

const visible = (el) => {
  if (!el || !(el instanceof HTMLElement)) return false
  const r = el.getBoundingClientRect()
  // Next keeps left routes alive in a hidden <Activity> (display: none): their copies have no box and never match.
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}
const find = (selector) => {
  try {
    return [...document.querySelectorAll(selector)].find(visible) ?? null
  } catch {
    return null
  }
}
/** The nearest earlier step whose target is on screen now (the button that opened a sheet), or null. */
function lastShown(steps, i) {
  for (let j = i - 1; j >= 0; j--) if (steps[j].target && find(targetSelector(steps[j].target))) return j
  return null
}
const FIELD = 'input:not([type=hidden]), textarea, button[role=combobox], button[aria-haspopup=dialog], [role=checkbox], [role=switch]'
/** What an input step's target holds: the field itself or the first field inside it. */
function fieldOf(el) {
  const f = el.matches(FIELD) ? el : el.querySelector(FIELD)
  if (!f) return { kind: 'none' }
  if (f instanceof HTMLInputElement && (f.type === 'checkbox' || f.type === 'radio')) return { kind: 'check', checked: f.checked }
  if (f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement) return { kind: 'text', value: f.value }
  const role = f.getAttribute('role')
  if (role === 'checkbox' || role === 'switch') return { kind: 'check', checked: f.getAttribute('aria-checked') === 'true' || f.dataset.state === 'checked' }
  if (f.hasAttribute('data-placeholder')) return { kind: 'select', placeholder: true }
  const value = (f.textContent ?? '').trim()
  return { kind: 'select', placeholder: !value, value }
}
const sameRect = (a, b) => !!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
/** Overlays the tour must never paint over: sheets, dialogs (Radix + vaul), and anything in a Radix popper. */
const LAYERS = '[role=dialog], [role=alertdialog], [data-vaul-drawer], [data-radix-popper-content-wrapper]'
const boxOf = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })
function openLayers(target) {
  // A layer playing its close animation (data-state=closed) no longer counts.
  const closing = (n) => n.getAttribute('data-state') === 'closed' || !!n.querySelector(':scope > [data-state=closed]')
  const all = [...document.querySelectorAll(LAYERS)].filter((n) => visible(n) && !n.closest('[data-tour-host]') && !closing(n))
  const outer = all.filter((n) => !all.some((o) => o !== n && o.contains(n)))
  return outer.map((n) => ({ box: boxOf(n.getBoundingClientRect()), holdsTarget: !!target && n.contains(target) }))
}
/** Something other than the target is on top of its middle: no ring over it. */
function coveredAt(el) {
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > window.innerHeight) return false
  const x = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1)
  const y = Math.min(Math.max(r.top + r.height / 2, 1), window.innerHeight - 1)
  const hit = document.elementsFromPoint(x, y).find((n) => !n.closest('[data-tour-host]'))
  return !!hit && !el.contains(hit) && !hit.contains(el)
}
const DIALOGS = '[role=dialog], [role=alertdialog], [data-vaul-drawer]'
const HEADERS = '[data-slot=dialog-header], [data-slot=sheet-header], [data-slot=alert-dialog-header], [data-slot=drawer-header]'
const TITLES = '[data-slot=dialog-title], [data-slot=sheet-title], [data-slot=alert-dialog-title], [data-slot=drawer-title]'
function dialogFrame(el) {
  const d = el?.parentElement?.closest(DIALOGS)
  if (!d || d.closest('[data-tour-host]')) return null
  const head = d.querySelector(HEADERS) ?? d.querySelector(TITLES)
  const header = head && visible(head) && !head.contains(el) ? boxOf(head.getBoundingClientRect()) : null
  return { box: boxOf(d.getBoundingClientRect()), header }
}
const toastBoxes = () => [...document.querySelectorAll('[data-slot=toast]')].filter(visible).map((n) => boxOf(n.getBoundingClientRect()))
/** Opens a list on pointerdown (Radix Select, menus, popovers): the click that follows never lands on it. */
const POPUP_TRIGGER = '[role=combobox], [aria-haspopup]'
// Controls that use the arrow keys themselves: the tour leaves them alone.
const ARROW_WIDGETS = '[role=radiogroup], [role=listbox], [role=menu], [role=tablist], [role=slider], [role=grid]'
const offSideways = (r) => r.left < 0 || r.right > window.innerWidth
/** The nearest box that scrolls sideways (a wide table's wrapper), or null. */
function sideScroller(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX
    if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return p
  }
  return null
}
/** A row wider than its scroller: ring only its visible part (scrolling it sideways would hide the ID column). */
function clipTo(r, box) {
  const b = box.getBoundingClientRect()
  const left = Math.max(r.left, b.left)
  const right = Math.min(r.right, b.right)
  return { left, right, top: r.top, bottom: r.bottom, width: Math.max(0, right - left), height: r.height, x: left, y: r.top }
}

/* ------------------------------------------------------------------ host */

function TourHost({ userId, env, record }) {
  const [run, setRun] = React.useState(null)
  React.useEffect(() => {
    const load = () => {
      const saved = readRun()
      // A run belongs to the user who started it (the dev "sign in as" switch).
      setRun(saved && saved.userId === userId ? restoreRun(saved, TOURS, env) : null)
    }
    load()
    window.addEventListener(RUN_EVENT, load)
    return () => window.removeEventListener(RUN_EVENT, load)
  }, [userId, env])
  const cur = React.useRef(run)
  React.useLayoutEffect(() => {
    cur.current = run
  })
  const set = React.useCallback(
    (r) => {
      const was = cur.current
      if (was && r.status === 'done' && was.status !== 'done') record(r.id, 'done', r.i)
      else if (was && r.status === 'active' && r.i > was.i) record(r.id, 'step', r.i)
      const next = { ...r, userId }
      cur.current = next
      saveRun(next)
      setRun(next)
    },
    [record, userId],
  )
  const end = React.useCallback(
    (how) => {
      const was = cur.current
      if (how === 'exit' && was && was.status !== 'denied' && was.status !== 'done') record(was.id, 'exit', was.i)
      cur.current = null
      saveRun(null)
      setRun(null)
    },
    [record],
  )
  // Steps that need a module this user doesn't have (`needs`) are left out, once per run.
  const tour = React.useMemo(() => (run ? stepsFor(tourById(run.id), env) : undefined), [run?.id, env]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!run || !tour) return null
  return <TourRunner key={`${run.id}:${run.startedAt}`} run={run} tour={tour} set={set} end={end} />
}

/* ------------------------------------------------------------------ runner */

const CARD_W = 340
const GAP = 12
const PAD = 6

function TourRunner({ run, tour, set, end }) {
  const t = useTranslations('common.tours')
  const text = useTourText(tour)
  const ctx = useTours()
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const step = tour.steps[run.i]
  const [rect, setRect] = React.useState(null)
  const [filled, setFilled] = React.useState(false)
  const [aside, setAside] = React.useState(false)
  const [avoid, setAvoid] = React.useState([])
  const [keep, setKeep] = React.useState([])
  const [frame, setFrame] = React.useState(null)
  // The modal (sheet/dialog) holding the target: aria-modal hides the card from assistive tech, so the step is mirrored inside it.
  const [modal, setModal] = React.useState(null)
  const [covered, setCovered] = React.useState(false)
  const [cardH, setCardH] = React.useState(220)
  const [cardW, setCardW] = React.useState(CARD_W)
  const [vp, setVp] = React.useState({ w: 1440, h: 900 })
  const cardRef = React.useRef(null)
  const hostRef = React.useRef(null)
  React.useEffect(() => {
    const el = hostRef.current
    if (!el) return
    el.dispatchEvent(new Event('radix-aria-hidden-exclude-mount', { bubbles: true, composed: true }))
    return () => el.dispatchEvent(new Event('radix-aria-hidden-exclude-unmount', { bubbles: true, composed: true }))
  }, [])
  const live = React.useRef({ run, filled, pathname })
  React.useLayoutEffect(() => {
    live.current = { run, filled, pathname }
  })
  const routed = React.useRef(null)
  const active = run.status === 'active'

  const go = React.useCallback((by) => set(advanceRun(live.current.run, tour, by)), [tour, set])
  // Next on an explained step: a step that would have changed the page opens that page, then the tour moves on.
  const nextExplained = React.useCallback(() => {
    const s = tour.steps[live.current.run.i]
    if (s?.advanceOn === 'route' && s.path) router.push(s.path)
    go(1)
  }, [tour, go, router])

  React.useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // Take the user to the step's page (once per step).
  React.useEffect(() => {
    if (!active || !step?.route) return
    const id = `${run.i}`
    if (routed.current === id) return
    // Marked even when the user is already there: leaving the page as part of the step (a click that opens another
    // page) must not send them back.
    routed.current = id
    if (!matchRoute(pathname, window.location.search, step.route)) router.push(step.route)
  }, [run.i, active, step?.route, pathname, router])

  // Follow the target: find it, track its box, and watch for the step being done.
  React.useEffect(() => {
    if (!active || !step) return
    const sel = step.target ? targetSelector(step.target) : null
    const started = Date.now()
    // Right after an explained step (its data wasn't there) the next ones don't make the user wait the full time.
    const wait = live.current.run.quick ? Math.min(1500, step.waitFor ?? 6000) : step.waitFor ?? 6000
    let seen = false
    let goneTicks = 0
    let lostAt = 0 // when a target that was on screen went away (not a `gone` step)
    let wasOn = false
    let scrolled = false
    let initial = null
    let last = undefined
    let lastAvoid = ''
    let lastKeep = ''
    let lastFrame = ''
    let sideScroll = 0
    const next = tour.steps[run.i + 1]
    const nextSel = next?.target ? targetSelector(next.target) : null
    const avoidSel = step.avoid ? targetSelector(step.avoid) : null
    // A step with its own `route` counts its `path` only once the user has been on that route: started from the
    // page the step should end on (Help › tours → a step that ends on /help), it must not finish before it began.
    // Any page other than the end page counts as arrived too: a route that redirects ('/settings' → '/settings/company')
    // may be passed before the first tick.
    let arrived = !step.route
    const tick = () => {
      if (
        !arrived &&
        (matchRoute(live.current.pathname, window.location.search, step.route) ||
          (step.advanceOn === 'route' && !matchRoute(live.current.pathname, window.location.search, step.path)))
      )
        arrived = true
      if (step.advanceOn === 'route' && arrived && matchRoute(live.current.pathname, window.location.search, step.path)) return go(1)
      if (step.advanceOn === 'open' && find(step.selector)) return go(1)
      const el = sel ? find(sel) : null
      const layers = openLayers(el)
      const out = layers.filter((l) => !l.holdsTarget).map((l) => l.box)
      const key = JSON.stringify(out)
      if (key !== lastAvoid) {
        lastAvoid = key
        setAvoid(out)
      }
      setAside(stepAside(layers))
      setCovered(!!el && coveredAt(el))
      const nx = nextSel ? find(nextSel) : null
      const av = avoidSel ? find(avoidSel) : null
      const kept = [
        ...(nx && nx !== el && !nx.contains(el) && !(el?.contains(nx) ?? false) ? [boxOf(nx.getBoundingClientRect())] : []),
        ...(av && av !== el ? [boxOf(av.getBoundingClientRect())] : []),
        ...toastBoxes(),
      ]
      const kk = JSON.stringify(kept)
      if (kk !== lastKeep) {
        lastKeep = kk
        setKeep(kept)
      }
      const fr = dialogFrame(el)
      const fk = JSON.stringify(fr)
      if (fk !== lastFrame) {
        lastFrame = fk
        setFrame(fr)
      }
      setModal(el?.closest?.('[aria-modal="true"]') ?? null)
      if (!el) {
        if (step.advanceOn === 'gone' && seen && ++goneTicks >= 2) {
          if (pressed) return go(1)
          // Closed some other way (Cancel, Esc): nothing was saved. Back to the step that opened it.
          const back = lastShown(tour.steps, run.i)
          return back === null ? set(onMissing(live.current.run, tour)) : set({ ...live.current.run, i: back, status: 'active' })
        }
        if (last !== null) {
          last = null
          setRect(null)
        }
        // Steps without a target (route/open/manual explanations) never go missing.
        // Not there (no data for it): the step is explained instead, and the tour carries on.
        if (sel && !seen && live.current.run.explain !== live.current.run.i && Date.now() - started > wait) set(onMissing(live.current.run, tour))
        // Seen, then gone without the step finishing (the page moved on some other way): after the same wait it is
        // explained too, so the card always has Next and the tour never stalls on «ندوّر على المكان…» (v1.4).
        if (sel && seen && step.advanceOn !== 'gone') {
          lostAt ||= Date.now()
          if (live.current.run.explain !== live.current.run.i && Date.now() - lostAt > wait) set(onMissing(live.current.run, tour))
        }
        return
      }
      seen = true
      lostAt = 0
      goneTicks = 0
      // A click step whose button is disabled (nothing to mark, order short): optional steps move on, others say so.
      // Only when it has been disabled since the step began: a button that turns disabled after its own click (mark
      // all read) is the step being done, and the click already moves on.
      const off = el.matches(':disabled, [aria-disabled="true"]')
      if (!off) wasOn = true
      const blocked = step.advanceOn === 'click' && off && !wasOn
      const cur = live.current.run
      if (blocked && cur.explain !== cur.i && (step.optional || Date.now() - started > wait)) return set(onMissing(cur, tour))
      // The real thing is here: back to doing the step (ring, waiting for the click).
      if (!blocked && (cur.quick || cur.explain === cur.i)) set({ ...cur, quick: false, explain: null })
      if (!scrolled) {
        scrolled = true
        const tall = window.innerWidth < 768 && el.getBoundingClientRect().height > window.innerHeight * 0.4
        if (tall) {
          const prev = el.style.scrollMarginTop
          el.style.scrollMarginTop = '72px'
          el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'smooth' })
          el.style.scrollMarginTop = prev
        } else el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
      }
      let r = el.getBoundingClientRect()
      const scroller = sideScroller(el)
      if (scroller && r.width > scroller.clientWidth) r = clipTo(r, scroller)
      else if (offSideways(r) && Date.now() - sideScroll > 1000) {
        sideScroll = Date.now()
        el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' })
        r = el.getBoundingClientRect()
      }
      if (!sameRect(r, last ?? null)) {
        last = r
        setRect(r)
      }
      if (step.advanceOn === 'input') {
        const f = fieldOf(el)
        const ok = isFilled(f, step.match)
        setFilled(ok)
        // Picking from a list or ticking a box is a finished action; typed text waits for Enter or Next.
        const sig = JSON.stringify(f)
        if (initial === null) initial = sig
        else if (ok && f.kind !== 'text' && sig !== initial) return go(1)
      }
    }
    // A `gone` step is done only when its button was pressed (or its form sent): a closed sheet alone is not a save.
    let pressed = false
    const onPress = (e) => {
      if (!sel || !(e.target instanceof Element)) return
      if (e.type === 'submit' ? e.target.querySelector(sel) : e.target.closest(sel)) pressed = true
    }
    const watch = step.advanceOn === 'gone'
    if (watch) for (const ev of ['click', 'submit']) document.addEventListener(ev, onPress, true)
    tick()
    const id = window.setInterval(tick, 150)
    return () => {
      window.clearInterval(id)
      if (watch) for (const ev of ['click', 'submit']) document.removeEventListener(ev, onPress, true)
    }
  }, [run.i, active, step, tour, go, set])

  // Clicks on the target (or the next step's target after a filled field) and keys.
  React.useEffect(() => {
    if (!active) return
    let handled = null
    const onPress = (el, popupOnly) => {
      if (!el || el.closest('[data-tour-host]')) return
      if (popupOnly && !el.closest(POPUP_TRIGGER)) return
      const { run: r, filled: ok } = live.current
      if (handled && handled.i === r.i && Date.now() - handled.at < 800) return
      const hits = (target) => {
        try {
          return !!el.closest(targetSelector(target))
        } catch {
          return false
        }
      }
      const n = clickCompletes(tour.steps, r.i, hits, ok)
      if (!n) return
      handled = { i: r.i, at: Date.now() }
      // Let the app handle the click first (open the sheet, add the line), then move on.
      window.setTimeout(() => go(n), 80)
    }
    const onClick = (e) => onPress(e.target instanceof Element ? e.target : null, false)
    const onDown = (e) => {
      if (e.pointerType !== 'touch') onPress(e.target instanceof Element ? e.target : null, true)
    }
    const onKey = (e) => {
      const { run: r, filled: ok } = live.current
      const s = tour.steps[r.i]
      const typing = e.target instanceof Element && e.target.closest('input, textarea, [contenteditable=true], [role=combobox]')
      const forward = e.key === (document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      // Inside a modal the card can't take focus (the modal traps it), so the arrow key moves on from there too.
      const inModal = e.target instanceof Element && e.target.closest('[aria-modal="true"]') && !e.target.closest(ARROW_WIDGETS)
      if (e.key === 'Escape' && !openLayers(null).length) end('exit')
      else if ((s?.advanceOn === 'manual' || r.explain === r.i) && !typing && e.target instanceof Element && ((e.key === 'Enter' && (e.target.matches('[data-tour-card]') || e.target === document.body)) || (forward && (e.target.closest('[data-tour-card]') || e.target === document.body || inModal)))) {
        e.preventDefault()
        if (r.explain === r.i) nextExplained()
        else go(1)
      } else if (e.key === 'Enter' && s?.advanceOn === 'input' && r.explain !== r.i && ok && s.target && e.target instanceof Element && e.target.closest(targetSelector(s.target))) {
        // Enter in a field moves the tour on; it must not also send the form before the later steps.
        e.preventDefault()
        window.setTimeout(() => go(1), 80)
      }
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [active, tour, go, end, nextExplained])

  // Escape on the card itself (outside an overlay) ends the tour; the card's own key handling for done/missing cards.
  React.useEffect(() => {
    if (active) return
    const onKey = (e) => {
      if (e.key === 'Escape') end(run.status === 'done' ? 'close' : 'exit')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, run.status, end])

  React.useLayoutEffect(() => {
    if (cardRef.current) {
      setCardH(cardRef.current.offsetHeight)
      setCardW(cardRef.current.offsetWidth)
    }
  }, [run.i, run.status, aside, filled, rect, vp])

  // Focus moves to the card on the first step, and after that only when focus was on the card (Next/Back) or nowhere.
  // A click on the page keeps its focus: taking it would close a menu that is just opening (the row ⋯).
  const focusedOnce = React.useRef(false)
  React.useEffect(() => {
    if (aside) return
    const el = cardRef.current
    const a = document.activeElement
    const fromCard = !a || a === document.body || !!a.closest?.('[data-tour-host]')
    if (el && (!focusedOnce.current || fromCard) && !el.contains(a) && !a?.closest?.(LAYERS)) el.focus({ preventScroll: true })
    focusedOnce.current = true
  }, [run.i, run.status, aside])

  const rtl = locale === 'ar'
  const mobile = vp.w < 768
  const { n, total, pct } = progressOf(run, tour)
  const s = text.step(step.key)
  // Explained step: its data isn't there right now, so the card says what happens here and Next carries on.
  const explaining = active && run.explain === run.i
  const waitingForUser = !explaining && step.advanceOn !== 'manual' && !(step.advanceOn === 'input' && filled)
  // A sheet or dialog is open and the step's target isn't in it: shrink to the pill only while the user has something
  // to do (close the sheet, then act). An explained step (its data isn't there) or a read-only step needs Next, so it
  // keeps the full card, moved to a corner clear of the open layer (v1.4: no Next button used to strand the user).
  const mode = cardMode(active, aside, waitingForUser)
  const pill = mode === 'pill'
  const asideCard = mode === 'aside'
  const ring = ringShows(active, !!rect, aside, covered)
  const titleId = React.useId()
  const bodyId = React.useId()
  const roles = tour.roles.map((id) => ctx?.roleNames?.[id]?.[locale]).filter(Boolean)

  let style = {}
  let place = ''
  if (pill) style = pillSpot(avoid, cardW, cardH, vp.w, vp.h, rtl, mobile)
  else if (asideCard) {
    place = mobile ? 'w-[calc(100vw-24px)]' : 'w-85'
    style = pillSpot(avoid, mobile ? vp.w - 24 : CARD_W, cardH, vp.w, vp.h, rtl, mobile)
  }
  else if (!active) place = mobile ? 'inset-x-3 bottom-3' : 'top-1/2 left-1/2 w-95 -translate-x-1/2 -translate-y-1/2'
  else if (mobile) place = dockSide(rect && boxOf(rect), keep, cardH, vp.h) === 'top' ? 'inset-x-3 top-3' : 'inset-x-3 bottom-3'
  else if (!rect) place = 'bottom-6 w-85 end-6'
  else {
    place = 'w-85'
    style = placeCard(boxOf(rect), keep, CARD_W, cardH, vp.w, vp.h, rtl, frame, step.placement ?? null, GAP, PAD)
  }

  const btn = 'max-md:min-h-11'
  const closeBtn = (how, label) => (
    <Button variant="ghost" size="icon-sm" aria-label={label} onClick={() => end(how)}>
      <Icon name="nabdi-x" size={16} />
    </Button>
  )
  const roleBadges = roles.length > 0 && (
    <div className="flex flex-wrap gap-1.5" aria-label={t('roles')}>
      {roles.map((r) => (
        <Badge key={r} variant="secondary" tone="soft">
          {r}
        </Badge>
      ))}
    </div>
  )
  const head = (icon, tone, title, sub) => (
    <div className="flex items-start gap-3">
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', tone)} aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 id={titleId} className="type-title text-foreground">
          {title}
        </h2>
        {sub && <span className="type-caption text-muted-foreground">{sub}</span>}
      </div>
      {closeBtn(run.status === 'done' ? 'close' : 'exit', run.status === 'done' ? t('close') : t('end'))}
    </div>
  )

  let body
  if (pill) {
    body = (
      <>
        <span className="relative flex size-2 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
        <span id={titleId} className="truncate type-caption text-foreground">
          <span className="font-medium" dir="auto">
            {t('step', { n, total })}
          </span>
          <span className="text-muted-foreground"> · {t('waiting')}</span>
        </span>
        <span id={bodyId} className="sr-only">
          {s.title}
        </span>
        {closeBtn('exit', t('end'))}
      </>
    )
  } else if (run.status === 'denied') {
    body = (
      <>
        {head('lock', 'bg-warning-soft text-warning-soft-foreground', t('deniedTitle'), text.title)}
        <p id={bodyId} className="type-body-sm text-muted-foreground">
          {t('deniedText')}
        </p>
        {roleBadges}
        <ActionGroup className="justify-end pt-1">
          <Button size="sm" className={btn} onClick={() => end('close')}>
            {t('ok')}
          </Button>
        </ActionGroup>
      </>
    )
  } else if (run.status === 'done') {
    body = (
      <>
        {head('tick-circle', 'bg-success-soft text-success-soft-foreground', t('doneTitle'), text.title)}
        <p id={bodyId} className="type-body-sm text-muted-foreground">
          {text.done}
        </p>
        {run.partial && <p className="type-caption text-muted-foreground">{t('explainedDone')}</p>}
        <ActionGroup className="justify-end pt-1">
          <Button
            variant="outline"
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              window.setTimeout(() => ctx?.start(tour.id), 50)
            }}
          >
            <Icon name="refresh" size={16} />
            {t('again')}
          </Button>
          <Button
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              router.push('/help#tours')
            }}
          >
            {t('allTours')}
          </Button>
        </ActionGroup>
      </>
    )
  } else {
    body = (
      <>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
            <Icon name="routing-2" size={18} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate type-caption font-medium text-foreground">{text.title}</span>
            <span className="type-caption text-muted-foreground tabular-nums">{t('step', { n, total })}</span>
          </div>
          {closeBtn('exit', t('end'))}
        </div>
        <Progress value={pct} aria-label={t('step', { n, total })} />
        {roleBadges}
        <h2 id={titleId} className="type-title text-foreground">
          {s.title}
        </h2>
        <p id={bodyId} className="type-body-sm text-muted-foreground">
          {s.text}
        </p>
        {explaining && (
          <p className="rounded-lg bg-info-soft px-3 py-2 type-caption text-info-soft-foreground" data-tour-explain="">
            {s.missing ?? t('explainNote')}
          </p>
        )}
        {waitingForUser && (
          <span className="flex items-center gap-2 type-caption text-primary">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {rect ? t('waiting') : t('looking')}
          </span>
        )}
        <ActionGroup className="justify-end pt-1">
          <Button variant="outline" size="sm" className={btn} onClick={() => end('exit')}>
            {t('end')}
          </Button>
          {run.i > 0 && (
            <Button variant="outline" size="sm" className={btn} onClick={() => set(backRun(run))}>
              {t('back')}
            </Button>
          )}
          {(explaining || step.advanceOn === 'manual' || step.advanceOn === 'input') && (
            <Button size="sm" className={btn} disabled={!explaining && !canPressNext(step, filled)} onClick={() => (explaining ? nextExplained() : go(1))}>
              {n === total ? t('finish') : t('next')}
            </Button>
          )}
        </ActionGroup>
      </>
    )
  }

  const card = (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      tabIndex={-1}
      data-tour-card={pill ? 'pill' : run.status}
      data-tour-step={step.key}
      className={cn(
        'pointer-events-auto absolute border border-border bg-popover text-popover-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        pill ? 'flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-full py-1.5 ps-3 pe-1.5' : 'flex flex-col gap-3 rounded-xl p-5',
        place,
      )}
      style={style}
    >
      {body}
    </div>
  )

  return (
    // Radix modals hide everything else from assistive tech (aria-hidden); `data-radix-aria-hidden-exclude` keeps the
    // tour readable while a sheet or dialog is open (hostRef tells an already-open modal that we mounted).
    <div ref={hostRef} className="pointer-events-none fixed inset-0 z-[80] print:hidden" data-tour-host="" data-radix-aria-hidden-exclude="">
      {ring && rect ? (
        <div
          aria-hidden="true"
          data-tour-ring=""
          className="pointer-events-none absolute rounded-xl transition-[left,top,width,height] duration-200 motion-reduce:transition-none"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            // The ring, then the dim around the cut-out. Never drawn while an overlay is open over the target (stepAside).
            boxShadow: '0 0 0 2px var(--ring), 0 0 0 9999px var(--overlay)',
          }}
        />
      ) : !active ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-overlay" />
      ) : null}
      {/* A sheet under the tour must not close when its card is used (Radix "outside" clicks): the card is a branch of it. */}
      <DismissableLayer.Branch asChild>{card}</DismissableLayer.Branch>
      {modal && active && !pill &&
        createPortal(
          <p role="status" aria-live="polite" className="sr-only" data-tour-mirror="">
            {`${t('step', { n, total })}: ${s.title}. ${s.text}${step.advanceOn === 'manual' ? ` ${t('keysHint')}` : ''}`}
          </p>,
          modal,
        )}
      <p role="status" aria-live="polite" className="sr-only">
        {run.status === 'done' ? t('doneTitle') : run.status === 'denied' ? t('deniedTitle') : `${t('step', { n, total })}: ${s.title}`}
      </p>
    </div>
  )
}
