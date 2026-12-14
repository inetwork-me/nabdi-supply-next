'use client'

// Providers client helpers: URL state (filters, search, page and the overlays live in the URL), formatters bound to
// the locale + providers messages, and the writes (rate, invite, preferred: POST → toast → refresh).
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { formatHijri, formatHijriNumeric } from '@/lib/dates'
import { formatNumber, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { ltr } from '@/lib/domain/ids'
import { notify } from '@/components/nabdi/notify'

const OVERLAYS = ['invite', 'rate']

/** Query-string state. set(patch): null/''/default removes a key; a filter change resets the page. */
export function useProvidersQuery(defaults = {}) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const get = useCallback((k) => sp.get(k) ?? defaults[k] ?? 'all', [sp, defaults])
  const build = useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '' || String(v) === String(defaults[k] ?? 'all') || (k === 'page' && Number(v) <= 1)) next.delete(k)
        else next.set(k, String(v))
      }
      if (!('page' in patch) && !OVERLAYS.some((k) => k in patch)) next.delete('page')
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname, defaults],
  )
  const set = useCallback((patch) => router.replace(build(patch), { scroll: false }), [router, build])
  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname])
  return { get, set, clear, hrefFor: build, sp }
}

/** Formatters for cells, stats and the detail. */
export function useProvidersFormat() {
  const locale = useLocale()
  const t = useTranslations('providers')
  return useMemo(() => {
    const n = (v) => formatNumber(v)
    return {
      locale, t, n,
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      pct: (v) => `${formatNumber(v)}%`,
      /** «29 رجب 1448» (detail, toasts) and «29/06/1448» (list cells). */
      hijri: (iso) => (iso ? formatHijri(String(iso).slice(0, 10), locale) : '—'),
      short: (iso) => (iso ? formatHijriNumeric(String(iso).slice(0, 10)) : '—'),
      /** Rating value: «5» when whole (Figma «★ 5»), else one decimal. */
      rating: (v) => (v == null ? '—' : Number.isInteger(Number(v)) ? String(v) : Number(v).toFixed(1)),
      cityCategory: (r) => {
        const city = pick(r.city, locale)
        const category = pick(r.type, locale)
        return city && category ? t('cells.cityCategory', { city, category }) : city || category || ''
      },
      /** Invoice display status text ({key, days?}). */
      invoiceStatus: (d) => {
        if (!d) return ''
        if (d.key === 'overdue') return t('invoiceStatus.overdue', { days: d.days })
        if (d.key === 'dueSoon') return d.days <= 0 ? t('invoiceStatus.dueToday_proposed') : t('invoiceStatus.dueIn', { days: d.days })
        if (d.key === 'partlyPaid' || d.key === 'notSent') return t(`invoiceStatus.${d.key}_proposed`)
        return t(`invoiceStatus.${d.key}`)
      },
      /** «واتساب والإيميل» / "WhatsApp and email". */
      channels: (keys) => {
        const names = keys.map((k) => t(`channels.${k}`))
        if (names.length <= 1) return names[0] ?? ''
        const last = names.at(-1)
        const head = names.slice(0, -1).join(locale === 'ar' ? '، ' : ', ')
        return locale === 'ar' ? `${head} و${last}` : `${head} and ${last}`
      },
    }
  }, [locale, t])
}

/** Error text for an action failure: the module's own key, then common, then the generic one. */
export function useErrorText() {
  const t = useTranslations('providers')
  const tc = useTranslations('common')
  return useCallback(
    (code) => {
      if (t.has(`errors.${code}`)) return t(`errors.${code}`)
      return tc.has(`errors.${code}`) ? tc(`errors.${code}`) : t('toasts.failed_proposed')
    },
    [t, tc],
  )
}

/** Writes. Each POSTs, shows the designed (or _proposed) toast and refreshes; returns the response or null on failure. */
export function useProviderActions() {
  const t = useTranslations('providers')
  const f = useProvidersFormat()
  const router = useRouter()
  const errorText = useErrorText()
  const ok = useMemo(() => ({ label: t('actions.ok'), onClick: () => {} }), [t])
  const run = useCallback(
    async (path, body, onOk, onFail) => {
      try {
        const res = await postAction(`/api/actions/providers/${path}`, body)
        onOk(res)
        router.refresh()
        return res
      } catch (err) {
        if (!onFail?.(err)) notify.error(errorText(err.code))
        router.refresh()
        return null
      }
    },
    [router, errorText],
  )
  return useMemo(
    () => ({
      rate: (body) =>
        run('rate', body, () => notify.success(t('toasts.ratedTitle'), { description: t('toasts.ratedBody', { po: ltr(body.poId) }), action: ok })),
      /** onFail(err) → true when the caller showed the error itself (field errors). */
      invite: (body, onFail) =>
        run(
          'invite', body,
          () => notify.success(t('toasts.invitedTitle'), { description: t('toasts.invitedBody', { name: body.name.trim(), channels: f.channels(body.channels) }), action: ok }),
          onFail,
        ),
      preferred: ({ providerId, name, preferred }) =>
        run('preferred', { providerId, preferred }, () => notify.success(t(preferred ? 'toasts.preferredAdded_proposed' : 'toasts.preferredRemoved_proposed', { name }))),
    }),
    [run, t, f, ok],
  )
}

/** Download a CSV string as a file (Export list). */
export function downloadCsv(csv, filename) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
