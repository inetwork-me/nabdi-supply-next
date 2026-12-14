// Shared helpers for the Wave 1 shell e2e tests. Selectors use roles + accessible names only.
import { expect } from '@playwright/test'
import { NAV_GROUPS } from '../../src/components/supply/nav-config.js'

export { NAV_GROUPS }
export const LOCALES = ['ar', 'en']
export const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)
export const SETTINGS_SECTIONS = ['company', 'branches', 'users', 'payment', 'assistant']

// Copy from supply-sidebar.jsx SHELL_T / language-switch.jsx (accessible names).
export const MAIN_NAV = { ar: 'القائمة الرئيسية', en: 'Main navigation' }
export const EXPAND = { ar: 'كبّر القائمة', en: 'Expand sidebar' }
export const COLLAPSE = { ar: 'صغّر القائمة', en: 'Collapse sidebar' }
export const SWITCH_TO = { ar: 'Switch to English', en: 'التبديل إلى العربية' }
export const DIR = { ar: 'rtl', en: 'ltr' }

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Link name: label, optionally followed by a count badge (sidebar). Rail links are the label only. */
export const itemName = (item, locale) => new RegExp(`^${esc(item.label[locale])}(\\s*[\\d٠-٩]+)?$`)

/** Desktop is ≥1024 (sidebar); below that the rail is shown and the full sidebar opens in a sheet. */
export const isDesktop = (page) => (page.viewportSize()?.width ?? 0) >= 1024

/** The one visible main nav (sidebar on desktop, rail below 1024). Hidden copies are out of the a11y tree. */
export const mainNav = (page, locale) => page.getByRole('navigation', { name: MAIN_NAV[locale] })

/** Collect console errors + uncaught page errors for the test. */
export function trackErrors(page) {
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
  })
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  return errors
}

/** URL path matcher for /<locale><href> (no trailing slash, optional query/hash). */
export const pathRe = (locale, href) => new RegExp(`/${locale}${esc(href)}/?(?:[?#].*)?$`)

/** The page shows the module: sr-only h1 (v1.1 compact page top) = label, breadcrumb's current page = label. */
export async function expectModulePage(page, item, locale, { breadcrumb = true } = {}) {
  await expect(page.getByRole('heading', { level: 1, name: item.label[locale], exact: true })).toBeVisible()
  if (breadcrumb) {
    const crumbs = page.getByRole('navigation', { name: 'breadcrumb' })
    // Settings ends on its section (Home › Settings › Company): the module crumb is the one before it
    if (item.module === 'settings') await expect(crumbs.getByRole('link', { name: item.label[locale], exact: true })).toBeVisible()
    else await expect(crumbs.locator('[aria-current="page"]')).toHaveText(item.label[locale])
  }
}

/** The hrefs of the items rendered in a nav, in DOM order, locale prefix stripped. */
export async function renderedHrefs(nav, locale) {
  const hrefs = await nav.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
  return hrefs.map((h) => h.replace(new RegExp(`^/${locale}`), ''))
}
