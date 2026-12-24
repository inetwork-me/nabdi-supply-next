import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  advanceRun, applyProgress, backRun, canPressNext, clickCompletes, dockSide, isFilled, matchPage, matchRoute, onMissing,
  pillSpot, placeCard, progressOf, restoreRun, showIntro, showRing, stepAside, targetSelector, tourAccess, tourForArticle,
  stepsFor, tourForPage, tourProblems, tourState, toursByModule, moduleTours, sectionOf, cardMode, quickTourGroups,
} from '@/components/tours/logic'
import { TOURS } from '@/components/tours/registry'

const root = path.resolve(import.meta.dirname, '../..')
const roles = JSON.parse(fs.readFileSync(path.join(root, 'data/seed/roles.json'), 'utf8'))
const ROLE_IDS = roles.map((r) => r.id)

const T = (over = {}) => ({
  id: 'rfq.send', ns: 'rfq', key: 'send', module: 'rfq', roles: ['role-purchasing', 'role-admin'], minutes: 3, pages: ['/rfq', '/rfq/new'],
  articles: ['art-rfq'],
  steps: [
    { key: 'open', route: '/rfq', target: 'rfq-new', advanceOn: 'click' },
    { key: 'name', target: 'rfq-name', advanceOn: 'input' },
    { key: 'send', target: 'rfq-send', advanceOn: 'click' },
    { key: 'sent', advanceOn: 'manual' },
  ],
  ...over,
})
const env = (roleId, hidden = []) => ({ roleId, moduleOn: (m) => !hidden.includes(m) })

describe('targets and routes', () => {
  it('maps ids to data-tour selectors and keeps raw selectors', () => {
    expect(targetSelector('rfq-send')).toBe('[data-tour="rfq-send"]')
    expect(targetSelector('[data-slot=sheet] button')).toBe('[data-slot=sheet] button')
    expect(targetSelector('#main')).toBe('#main')
  })
  it('matches routes with query pairs', () => {
    expect(matchRoute('/rfq/', '', '/rfq')).toBe(true)
    expect(matchRoute('/rfq', '?tab=sent&x=1', '/rfq?tab=sent')).toBe(true)
    expect(matchRoute('/rfq', '?tab=drafts', '/rfq?tab=sent')).toBe(false)
    expect(matchRoute('/rfq/new', '', '/rfq')).toBe(false)
  })
  it('matches page patterns', () => {
    expect(matchPage('/rfq/RFQ-1448-012', '/rfq/:id')).toBe(true)
    expect(matchPage('/rfq', '/rfq/:id')).toBe(false)
    expect(matchPage('/settings/users', '/settings/*')).toBe(true)
    expect(matchPage('/settings', '/settings/*')).toBe(true)
    expect(matchPage('/stock', '/settings/*')).toBe(false)
  })
})

describe('advancing', () => {
  it('fills', () => {
    expect(isFilled({ kind: 'text', value: '  ' })).toBe(false)
    expect(isFilled({ kind: 'text', value: '12' }, '^\\d+$')).toBe(true)
    expect(isFilled({ kind: 'text', value: 'ab' }, '^\\d+$')).toBe(false)
    expect(isFilled({ kind: 'select', placeholder: true })).toBe(false)
    expect(isFilled({ kind: 'check', checked: true })).toBe(true)
    expect(isFilled({ kind: 'none' })).toBe(false)
  })
  it('next is allowed on manual, filled or optional input steps', () => {
    expect(canPressNext({ advanceOn: 'manual' }, false)).toBe(true)
    expect(canPressNext({ advanceOn: 'input' }, false)).toBe(false)
    expect(canPressNext({ advanceOn: 'input', optional: true }, false)).toBe(true)
    expect(canPressNext({ advanceOn: 'click' }, true)).toBe(false)
  })
  it('a click on the next target after a filled field completes both', () => {
    const steps = T().steps
    const hits = (x) => x === 'rfq-send'
    expect(clickCompletes(steps, 1, hits, true)).toBe(2)
    expect(clickCompletes(steps, 1, hits, false)).toBe(0)
    expect(clickCompletes(steps, 0, (x) => x === 'rfq-new', false)).toBe(1)
  })
  it('runs: advance, back, done, missing, progress', () => {
    const t = T()
    let r = { id: t.id, i: 0, status: 'active', startedAt: 'x' }
    expect(progressOf(r, t)).toEqual({ n: 1, total: 4, pct: 0 })
    r = advanceRun(r, t, 2)
    expect(r.i).toBe(2)
    expect(backRun(r).i).toBe(1)
    expect(backRun({ ...r, i: 0 }).i).toBe(0)
    r = advanceRun(r, t, 5)
    expect(r.status).toBe('done')
    expect(progressOf(r, t).pct).toBe(100)
    // Not there: the step is explained and the tour goes on (never a dead end).
    const ex = onMissing({ ...r, i: 1, status: 'active' }, t)
    expect(ex).toMatchObject({ i: 1, status: 'active', explain: 1, quick: true, partial: true })
    const on = advanceRun(ex, t)
    expect(on).toMatchObject({ i: 2, status: 'active', partial: true })
    expect(on.explain === on.i).toBe(false)
    expect(advanceRun({ ...ex, i: 3 }, t)).toMatchObject({ status: 'done', partial: true })
    // An older saved 'missing' run comes back as that step explained.
    expect(restoreRun({ id: t.id, i: 1, status: 'missing' }, [t], env('role-admin'))).toMatchObject({ status: 'active', explain: 1, partial: true })
    const opt = T({ steps: [{ key: 'a', route: '/x', target: 'a', advanceOn: 'click', optional: true }, { key: 'b', advanceOn: 'manual' }] })
    expect(onMissing({ id: opt.id, i: 0, status: 'active' }, opt).i).toBe(1)
  })
})

describe('roles and access', () => {
  const tours = [T(), T({ id: 'settings.invite', ns: 'settings', key: 'invite', module: 'settings', roles: ['role-admin'], pages: ['/settings/*'] })]
  it('filters by role and by module switched off', () => {
    expect(tourAccess(tours[0], env('role-purchasing'))).toBe('ok')
    expect(tourAccess(tours[0], env('role-sales'))).toBe('denied')
    expect(tourAccess(tours[0], env('role-purchasing', ['rfq']))).toBe('off')
    expect(tourAccess(undefined, env('role-admin'))).toBe('missing')
    expect(tourAccess(tours[0], env(null))).toBe('denied')
  })
  it('groups by module for the role', () => {
    expect(toursByModule(tours, env('role-admin')).map((g) => g.module)).toEqual(['rfq', 'settings'])
    expect(toursByModule(tours, env('role-purchasing')).map((g) => g.module)).toEqual(['rfq'])
    expect(toursByModule(tours, env('role-accountant'))).toEqual([])
  })
  it('finds the page tour and the article tour', () => {
    expect(tourForPage(tours, env('role-admin'), '/settings/users')?.id).toBe('settings.invite')
    expect(tourForPage(tours, env('role-purchasing'), '/settings/users')).toBe(null)
    expect(tourForPage(tours, env('role-purchasing'), '/rfq/new')?.id).toBe('rfq.send')
    expect(tourForArticle(tours, 'art-rfq')?.id).toBe('rfq.send')
    expect(tourForArticle(tours, 'nope')).toBe(null)
  })
  it('keeps Next on screen when a sheet is open but the step needs it (v1.4)', () => {
    expect(cardMode(true, false, true)).toBe('card')
    expect(cardMode(true, true, true)).toBe('pill') // close the sheet / act: the pill says «ننتظرك تسويها…»
    expect(cardMode(true, true, false)).toBe('aside') // explained or read-only: full card with Next, beside the sheet
    expect(cardMode(false, true, false)).toBe('card') // done / denied cards
  })
  it('lists the module tours for the account menu, page tour first (v1.4)', () => {
    const list = [
      T({ id: 'rfq.send', pages: ['/rfq/new'] }),
      T({ id: 'rfq.offer', key: 'offer', pages: ['/rfq/incoming'], roles: ['role-sales', 'role-admin'] }),
      T({ id: 'rfq.close', key: 'close', pages: ['/rfq/:id'] }),
      T({ id: 'settings.invite', module: 'settings', pages: ['/settings/users'], roles: ['role-admin'] }),
    ]
    expect(sectionOf('/rfq/RFQ-1?x=1')).toBe('rfq')
    expect(sectionOf('/')).toBe('')
    expect(moduleTours(list, env('role-admin'), '/rfq/incoming').map((t) => t.id)).toEqual(['rfq.offer', 'rfq.send', 'rfq.close'])
    expect(moduleTours(list, env('role-admin'), '/rfq/RFQ-1').map((t) => t.id)).toEqual(['rfq.close', 'rfq.send', 'rfq.offer'])
    expect(moduleTours(list, env('role-purchasing'), '/rfq').map((t) => t.id)).toEqual(['rfq.send', 'rfq.close'])
    expect(moduleTours(list, env('role-purchasing'), '/settings/users')).toEqual([])
  })
  it('groups the quick tour: this page, the rest of the module, app-wide (v1.5)', () => {
    const list = [
      T({ id: 'rfq.send', pages: ['/rfq', '/rfq/new'] }),
      T({ id: 'rfq.detail', pages: ['/rfq/:id'] }),
      T({ id: 'rfq.offer', pages: ['/rfq/incoming'] }),
      T({ id: 'rfq.filter', pages: ['/rfq'] }),
      T({ id: 'help.branch', module: 'help', shell: true, pages: ['*'], roles: ROLE_IDS }),
      T({ id: 'help.topics', module: 'help', pages: ['/help'], roles: ROLE_IDS }),
    ]
    const ids = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((t) => t.id)]))
    expect(ids(quickTourGroups(list, env('role-admin'), '/rfq'))).toEqual({
      here: ['rfq.send', 'rfq.filter'], module: ['rfq.detail', 'rfq.offer'], shell: ['help.branch'],
    })
    // Exact pages before patterns: '/rfq/incoming' is a page of its own, not an RFQ id.
    expect(ids(quickTourGroups(list, env('role-admin'), '/rfq/incoming')).here).toEqual(['rfq.offer'])
    expect(ids(quickTourGroups(list, env('role-admin'), '/rfq/RFQ-1448-059')).here).toEqual(['rfq.detail'])
    expect(ids(quickTourGroups(list, env('role-admin'), '/help'))).toEqual({ here: ['help.topics'], module: [], shell: ['help.branch'] })
    // Help › tours list: app-wide tours are a group of their own, first.
    expect(toursByModule(list, env('role-admin')).map((g) => [g.module, g.tours.map((t) => t.id)])).toEqual([
      ['shell', ['help.branch']], ['rfq', ['rfq.send', 'rfq.detail', 'rfq.offer', 'rfq.filter']], ['help', ['help.topics']],
    ])
  })
  it('prefers exact pages over :id patterns on the quick tour', () => {
    const list = [T({ id: 'so.accept', pages: ['/so', '/so/:id'] }), T({ id: 'so.ship', pages: ['/so/in-progress'] })]
    expect(tourForPage(list, env('role-purchasing'), '/so/in-progress')?.id).toBe('so.ship')
    expect(tourForPage(list, env('role-purchasing'), '/so/SO-1')?.id).toBe('so.accept')
  })
  it('needs every module a tour walks through (alsoModules)', () => {
    const t = T({ alsoModules: ['stock'] })
    expect(tourAccess(t, env('role-purchasing'))).toBe('ok')
    expect(tourAccess(t, env('role-purchasing', ['stock']))).toBe('off')
  })
  it('leaves out steps whose module is off for the user (needs)', () => {
    const t = T({ steps: [{ key: 'a', route: '/x', target: 'a', advanceOn: 'manual' }, { key: 'b', target: 'b', advanceOn: 'manual', needs: 'assistant' }] })
    expect(stepsFor(t, env('role-admin')).steps).toHaveLength(2)
    expect(stepsFor(t, env('role-admin')) ).toBe(t)
    expect(stepsFor(t, env('role-accountant', ['assistant'])).steps.map((s) => s.key)).toEqual(['a'])
  })
  it('restores a saved run, denied when the role lost it', () => {
    expect(restoreRun({ id: 'rfq.send', i: 9, status: 'active' }, tours, env('role-admin'))).toMatchObject({ i: 3, status: 'active' })
    expect(restoreRun({ id: 'rfq.send', i: 1, status: 'active' }, tours, env('role-sales'))).toMatchObject({ status: 'denied' })
    expect(restoreRun({ id: 'gone', i: 0 }, tours, env('role-admin'))).toBe(null)
    expect(restoreRun('junk', tours, env('role-admin'))).toBe(null)
  })
})

describe('progress per user', () => {
  it('start, step, done, restart, exit', () => {
    let p = applyProgress(undefined, { tourId: 'rfq.send', event: 'start', at: 'a' })
    expect(tourState(p, 'rfq.send')).toBe('started')
    p = applyProgress(p, { tourId: 'rfq.send', event: 'step', step: 2, at: 'b' })
    p = applyProgress(p, { tourId: 'rfq.send', event: 'step', step: 1, at: 'c' })
    expect(p['rfq.send'].step).toBe(2)
    p = applyProgress(p, { tourId: 'rfq.send', event: 'done', step: 3, at: 'd' })
    expect(tourState(p, 'rfq.send')).toBe('done')
    p = applyProgress(p, { tourId: 'rfq.send', event: 'start', at: 'e' })
    expect(p['rfq.send']).toMatchObject({ runs: 2, doneAt: 'd', startedAt: 'e' })
    p = applyProgress(p, { tourId: 'x.y', event: 'exit', step: 1, at: 'f' })
    expect(tourState(p, 'x.y')).toBe('started')
    expect(tourState(p, 'none')).toBe('new')
  })
  it('the intro shows until any tour starts or it is dismissed', () => {
    expect(showIntro({})).toBe(true)
    expect(showIntro(undefined)).toBe(true)
    expect(showIntro(applyProgress({}, { tourId: 'rfq.send', event: 'start', at: 'a' }))).toBe(false)
    expect(showIntro(applyProgress({}, { event: 'dismissIntro', at: 'a' }))).toBe(false)
  })
})

describe('placement and stepping aside', () => {
  const vw = 1440
  const vh = 900
  it('never covers the target and stays on screen', () => {
    for (const target of [
      { left: 600, top: 400, right: 700, bottom: 440 },
      { left: 1300, top: 820, right: 1420, bottom: 880 },
      { left: 10, top: 10, right: 1430, bottom: 60 },
    ]) {
      for (const rtl of [false, true]) {
        const c = placeCard(target, [], 340, 220, vw, vh, rtl)
        const box = { left: c.left, top: c.top, right: c.left + 340, bottom: c.top + 220 }
        const overlap = Math.max(0, Math.min(box.right, target.right + 6) - Math.max(box.left, target.left - 6)) * Math.max(0, Math.min(box.bottom, target.bottom + 6) - Math.max(box.top, target.top - 6))
        expect(overlap).toBe(0)
        expect(box.left).toBeGreaterThanOrEqual(16)
        expect(box.right).toBeLessThanOrEqual(vw - 16)
      }
    }
  })
  it('honours a placement hint when it fits', () => {
    const target = { left: 600, top: 400, right: 700, bottom: 440 }
    expect(placeCard(target, [], 340, 220, vw, vh, false, null, 'top').top).toBe(400 - 12 - 220)
  })
  it('docks below 768 away from the target', () => {
    expect(dockSide({ left: 0, top: 700, right: 300, bottom: 740 }, [], 200, 800)).toBe('top')
    expect(dockSide({ left: 0, top: 100, right: 300, bottom: 140 }, [], 200, 800)).toBe('bottom')
  })
  it('steps aside for an overlay that does not hold the target', () => {
    expect(stepAside([{ box: {}, holdsTarget: true }])).toBe(false)
    expect(stepAside([{ box: {}, holdsTarget: false }])).toBe(true)
    expect(showRing(true, true, true, false)).toBe(false)
    expect(showRing(true, true, false, false)).toBe(true)
    const p = pillSpot([{ left: 1000, top: 0, right: 1440, bottom: 900 }], 240, 40, vw, vh, false, false)
    expect(p.left + 240).toBeLessThanOrEqual(1000)
  })
})

/* ------------------------------------------------------------------ the registry */

const msgs = (loc, ns) => JSON.parse(fs.readFileSync(path.join(root, `messages/${loc}/${ns}.json`), 'utf8'))
const at = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
const SRC = (() => {
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) { if (!p.endsWith(path.join('tours', 'flows'))) walk(p) }
      else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(fs.readFileSync(p, 'utf8'))
    }
  }
  walk(path.join(root, 'src'))
  return out.join('\n')
})()

describe('every registered tour', () => {
  it('has unique ids', () => {
    expect(new Set(TOURS.map((t) => t.id)).size).toBe(TOURS.length)
  })
  for (const t of TOURS) {
    describe(t.id, () => {
      it('is well formed with known roles (Admin always included)', () => {
        expect(tourProblems(t, ROLE_IDS)).toEqual([])
        expect(t.roles).toContain('role-admin')
        expect(t.minutes).toBeGreaterThan(0)
      })
      it('has AR and EN copy for the tour and every step', () => {
        for (const loc of ['ar', 'en']) {
          const m = msgs(loc, t.ns)
          for (const k of ['title', 'summary', 'done']) expect(at(m, `tours.${t.key}.${k}`), `${loc} ${t.ns}.tours.${t.key}.${k}`).toBeTruthy()
          for (const s of t.steps) {
            expect(at(m, `tours.${t.key}.steps.${s.key}.title`), `${loc} step ${s.key} title`).toBeTruthy()
            expect(at(m, `tours.${t.key}.steps.${s.key}.text`), `${loc} step ${s.key} text`).toBeTruthy()
          }
        }
      })
      it('Arabic copy avoids the formal «تم»', () => {
        const ar = JSON.stringify(at(msgs('ar', t.ns), `tours.${t.key}`))
        expect(ar).not.toMatch(/(^|[\s"«])تم([\s».،]|$)/)
      })
      it('every data-tour target exists in the source', () => {
        for (const s of t.steps) {
          if (!s.target || /^[[.#]|\s/.test(s.target)) continue
          const id = s.target
          // the id, quoted, somewhere in src outside the tour definitions (data-tour="id", data-tour={… 'id' …}, tour: 'id')
          const found = SRC.includes(`"${id}"`) || SRC.includes(`'${id}'`) || SRC.includes(`\`${id}\``)
          expect(found, `data-tour="${id}"`).toBe(true)
        }
      })
    })
  }
})
