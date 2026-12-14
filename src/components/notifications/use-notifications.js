'use client'

// Notifications client helpers: message resolver for the server's { key, values } text, error text, and the writes
// (read one · mark all as read · save settings): POST → designed toast → router.refresh() (the sidebar badge follows).
import { useCallback, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'

/** tx({ key, values }) → string; values shaped { $t, values } are resolved first (nested messages). */
export function useNtfText() {
  const t = useTranslations('notifications')
  return useCallback(
    function tx(m) {
      if (!m) return ''
      const values = {}
      for (const [k, v] of Object.entries(m.values ?? {})) values[k] = v && typeof v === 'object' && v.$t ? tx({ key: v.$t, values: v.values }) : v
      return t(m.key, values)
    },
    [t],
  )
}

/** Error text: notifications.errors (none designed today), then common.errors, then the generic one. */
export function useErrorText() {
  const t = useTranslations('notifications')
  const tc = useTranslations('common')
  return useCallback(
    (code) => {
      if (t.has(`errors.${code}`)) return t(`errors.${code}`)
      return tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')
    },
    [t, tc],
  )
}

export function useNtfActions() {
  const t = useTranslations('notifications')
  const router = useRouter()
  const errorText = useErrorText()
  const okAction = useMemo(() => ({ label: t('actions.ok'), onClick: () => {} }), [t])
  return useMemo(
    () => ({
      /**
       * Fire-and-forget (the row navigates at once). keepalive: the request outlives the page if the target is a full
       * load; refresh afterwards so the sidebar badge drops.
       */
      read: (id) => {
        // either way the page re-reads the server's state, so a refused read (403 / 404) doesn't stay shown as read
        postAction('/api/actions/notifications/read', { id }, { keepalive: true }).then(
          () => router.refresh(),
          () => router.refresh(),
        )
      },
      markAll: async (tab) => {
        try {
          const res = await postAction('/api/actions/notifications/mark-all-read', tab === 'all' ? {} : { tab })
          notify.success(t('toast.allReadTitle'), { description: t('toast.allReadBody', { count: res.total }), action: okAction })
          router.refresh()
          return res
        } catch (err) {
          notify.error(errorText(err.code))
          router.refresh()
          return null
        }
      },
      saveSettings: async (body) => {
        try {
          const res = await postAction('/api/actions/notifications/settings', body)
          notify.success(t('toast.savedTitle'), { description: t('toast.savedBody'), action: okAction })
          router.refresh()
          return res
        } catch (err) {
          notify.error(errorText(err.code))
          return null
        }
      },
    }),
    [router, t, errorText, okAction],
  )
}
