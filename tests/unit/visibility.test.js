import { describe, it, expect } from 'vitest'
import { ALWAYS_ON, MODULE_KEYS, hiddenModulesFor, isModuleVisible } from '@/lib/domain/visibility'
import { NAV_GROUPS } from '@/components/supply/nav-config'

const ALL = { modules: '*' }
const MALAZ = { id: 'br-malaz', modules: { listings: false, 'sales-orders': false } }

describe('module keys', () => {
  it('match the nav config one to one', () => {
    const navModules = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.module))
    expect([...navModules].sort()).toEqual([...MODULE_KEYS].sort())
  })
})

describe('isModuleVisible', () => {
  it('always-on modules stay visible even when the branch and role exclude them', () => {
    const branch = { modules: Object.fromEntries(MODULE_KEYS.map((m) => [m, false])) }
    const role = { modules: [] }
    for (const m of ALWAYS_ON) expect(isModuleVisible(m, { branch, role })).toBe(true)
  })

  it('branch.modules[m] === false hides the module', () => {
    expect(isModuleVisible('stock', { branch: { modules: { stock: false } }, role: ALL })).toBe(false)
  })

  it('a missing key or true on the branch keeps the module on', () => {
    expect(isModuleVisible('stock', { branch: { modules: {} }, role: ALL })).toBe(true)
    expect(isModuleVisible('stock', { branch: { modules: { stock: true } }, role: ALL })).toBe(true)
    expect(isModuleVisible('stock', { branch: {}, role: ALL })).toBe(true)
  })

  it("role '*' allows every module", () => {
    for (const m of MODULE_KEYS) expect(isModuleVisible(m, { branch: {}, role: ALL })).toBe(true)
  })

  it('a role array allows only the listed modules (plus always-on)', () => {
    const role = { modules: ['stock', 'reports'] }
    expect(isModuleVisible('stock', { role })).toBe(true)
    expect(isModuleVisible('reports', { role })).toBe(true)
    expect(isModuleVisible('marketplace', { role })).toBe(false)
    expect(isModuleVisible('dashboard', { role })).toBe(true)
  })

  it('branch off wins over a role that lists the module', () => {
    expect(isModuleVisible('stock', { branch: { modules: { stock: false } }, role: { modules: ['stock'] } })).toBe(false)
  })

  it('missing branch, role or context shows everything', () => {
    for (const m of MODULE_KEYS) {
      expect(isModuleVisible(m)).toBe(true)
      expect(isModuleVisible(m, {})).toBe(true)
      expect(isModuleVisible(m, { branch: MALAZ })).toBe(m !== 'listings' && m !== 'sales-orders')
      expect(isModuleVisible(m, { role: ALL })).toBe(true)
      expect(isModuleVisible(m, { branch: null, role: null })).toBe(true)
    }
  })
})

describe('hiddenModulesFor', () => {
  it('no context hides nothing', () => {
    expect(hiddenModulesFor({})).toEqual([])
    expect(hiddenModulesFor({ branch: {}, role: ALL })).toEqual([])
  })

  it('Al Malaz hides listings and sales-orders only', () => {
    expect(hiddenModulesFor({ branch: MALAZ, role: ALL }).sort()).toEqual(['listings', 'sales-orders'])
  })

  it('combines branch and role restrictions without duplicates and never hides always-on', () => {
    const role = { modules: ['stock', 'listings', 'marketplace'] }
    const hidden = hiddenModulesFor({ branch: MALAZ, role })
    expect(hidden).toContain('listings')
    expect(hidden).toContain('sales-orders')
    expect(hidden).not.toContain('stock')
    expect(hidden).not.toContain('marketplace')
    for (const m of ALWAYS_ON) expect(hidden).not.toContain(m)
    expect(new Set(hidden).size).toBe(hidden.length)
  })

  it('keeps MODULE_KEYS order', () => {
    const hidden = hiddenModulesFor({ branch: MALAZ, role: ALL })
    expect(hidden).toEqual(MODULE_KEYS.filter((m) => hidden.includes(m)))
  })
})
