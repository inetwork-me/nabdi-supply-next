// Guided tours (v1.2) e2e helpers: reset the demo data, sign in as a seeded user, start a tour, read the tour card.
import { expect } from '@playwright/test'

export const ROLE_USER = {
  'role-admin': 'u-reem',
  'role-purchasing': 'u-fahad-d',
  'role-stock': 'u-saad',
  'role-sales': 'u-majed',
  'role-accountant': 'u-nouf',
}

const H = { 'x-dev-reset': '1' }
export async function resetData(request) {
  expect((await request.post('/api/dev/reset', { headers: H })).ok()).toBe(true)
}
export async function asUser(request, userId) {
  expect((await request.post('/api/dev/as', { headers: H, data: { userId } })).ok()).toBe(true)
}

/** The visible tour card (not the pill). */
export const card = (page) => page.locator('[data-tour-host] [data-tour-card]')
export const visibleTarget = (page, id) => page.locator(`[data-tour="${id}"]:visible`).first()

/** Start a tour from Help › Guided tours. */
export async function startFromHelp(page, locale, id) {
  await page.goto(`/${locale}/help`)
  const row = page.locator(`[data-tour-row="${id}"]`)
  await expect(row).toBeVisible()
  await row.getByRole('button').click()
  await expect(card(page)).toBeVisible()
}

export async function expectStep(page, key) {
  await expect(card(page)).toHaveAttribute('data-tour-step', key, { timeout: 15000 })
}

/** Press the card's primary button (Next / Finish), by name: Arabic puts it first in the DOM (rightmost). */
export async function next(page) {
  await card(page).getByRole('button', { name: /^(التالي|خلّصت|Next|Finish)$/ }).click()
}

/** Pick the first enabled option of a Select / Drawer list that is open. */
export async function pickFirstOption(page) {
  const opt = page.locator('[role=option]:not([aria-disabled=true]):not([disabled]):visible').first()
  await opt.click()
}

export async function shot(page, name) {
  const w = page.viewportSize()?.width
  await page.waitForTimeout(400)
  await page.screenshot({ path: `screenshots/tours/${name}__${w}.png` })
}
