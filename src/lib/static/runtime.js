/**
 * GitHub Pages build only: scripts/build-pages.mjs points the server-only calls of pages, routes and src/lib/server
 * here (`connection` from next/server, `cookies` from next/headers, `setRequestLocale` / `getTranslations` from
 * next-intl/server). In the browser there is no request: connection() and setRequestLocale() do nothing (the locale
 * comes from the URL); getTranslations() translates with the messages the page already has (NextIntlClientProvider,
 * handed over by StaticPage via setIntl); cookies() reads document.cookie.
 */
import { createTranslator } from 'next-intl'

let intl = { locale: 'ar', messages: {} }
/** Called by StaticPage / StaticLayout with useLocale() and useMessages() before the server parts run. */
export function setIntl(next) {
  intl = next
}

export async function getTranslations(arg) {
  const namespace = typeof arg === 'string' ? arg : arg?.namespace
  const locale = (typeof arg === 'object' && arg?.locale) || intl.locale
  return createTranslator({ locale, messages: intl.messages, namespace, timeZone: 'Asia/Riyadh' })
}

export async function getLocale() {
  return intl.locale
}

export async function connection() {}

export function setRequestLocale() {}

export async function cookies() {
  const jar = new Map()
  if (typeof document !== 'undefined') {
    for (const part of document.cookie.split(';')) {
      const i = part.indexOf('=')
      if (i > 0) jar.set(part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim()))
    }
  }
  return {
    get: (name) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    has: (name) => jar.has(name),
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
  }
}
