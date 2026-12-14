'use client'

// Settings client helpers: URL state (overlays, page, branch), formatters bound to the locale + settings messages,
// error text (settings → common), and the writes (POST → designed toast with the dismiss-only «تمام» → refresh).
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { dateTwin, formatNumber, formatTime, pick } from '@/lib/format'
import { formatMoney, formatPercent } from '@/lib/money'
import { riyadhDate } from '@/lib/domain/settings-view'
import { notify } from '@/components/nabdi/notify'

/** Query-string state: set(patch) — null / '' removes a key. */
export function useSettingsQuery() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const hrefFor = useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '' || (k === 'page' && Number(v) <= 1)) next.delete(k)
        else next.set(k, String(v))
      }
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname],
  )
  const set = useCallback((patch) => router.replace(hrefFor(patch), { scroll: false }), [router, hrefFor])
  return { sp, set, hrefFor }
}

export function useSettingsFormat() {
  const locale = useLocale()
  const t = useTranslations('settings')
  const tc = useTranslations('common')
  return useMemo(
    () => ({
      locale, t,
      n: (v) => formatNumber(v),
      pick: (v) => pick(v, locale),
      /** whole riyals: «20,000 ر.س» / "SAR 20,000" */
      money: (h) => formatMoney(h, locale, { decimals: false }),
      pct: (v) => formatPercent(v, { decimals: 0, locale }),
      time: (iso) => formatTime(iso, locale),
      hijri: (iso) => (iso ? dateTwin(riyadhDate(iso), locale).hijri : '—'),
      /** «واتساب والإيميل» / "WhatsApp and email" (in-sentence channel words). */
      channelList: (keys) => new Intl.ListFormat(locale, { type: 'conjunction' }).format(keys.map((k) => t(`channels.${k}`))),
      tc,
    }),
    [locale, t, tc],
  )
}

/** Error text: settings.errors (none today) → common.errors → the generic one. */
export function useErrorText() {
  const tc = useTranslations('common')
  return useCallback((code) => (tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')), [tc])
}

/**
 * run(action, body, { onOk(res), onError(err) → true when handled inline }) → the response or null.
 * Shows notify.error for unhandled failures and refreshes the page either way.
 */
export function useSettingsAction() {
  const router = useRouter()
  const errorText = useErrorText()
  return useCallback(
    async (name, body, { onOk, onError } = {}) => {
      try {
        const res = await postAction(`/api/actions/settings/${name}`, body)
        onOk?.(res)
        router.refresh()
        return res
      } catch (err) {
        if (!onError?.(err)) notify.error(errorText(err.code))
        router.refresh()
        return null
      }
    },
    [router, errorText],
  )
}

/** The designed success toast (Tone=Success, Action Outline sm «تمام» = dismiss). */
export function useToast() {
  const t = useTranslations('settings')
  return useCallback((title, description) => notify.success(title, { description, action: { label: t('actions.ok'), onClick: () => {} } }), [t])
}
