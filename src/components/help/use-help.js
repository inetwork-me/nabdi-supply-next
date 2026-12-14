'use client'

// Help client helpers: the ticket overlay in the URL (?ticket=1[&topic=…][&order=…]), formatters bound to the locale
// + help messages, the error text lookup and the writes (POST → designed toast → refresh).
import { useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { dateTwin, pick } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { contactHours } from '@/lib/domain/help-view'
import { notify } from '@/components/nabdi/notify'

const TICKET_KEYS = ['ticket', 'topic', 'order']

/** The ticket sheet state in the URL. open({topic, order}) adds ?ticket=1; close() removes ticket, topic and order. */
export function useTicketOverlay() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const isOpen = sp.get('ticket') === '1'
  const build = useCallback(
    (patch) => {
      const next = new URLSearchParams(sp.toString())
      for (const k of TICKET_KEYS) next.delete(k)
      for (const [k, v] of Object.entries(patch)) if (v) next.set(k, String(v))
      const qs = next.toString()
      return qs ? `${pathname}?${qs}` : pathname
    },
    [sp, pathname],
  )
  const open = useCallback(({ topic, order } = {}) => router.replace(build({ ticket: '1', topic, order }), { scroll: false }), [router, build])
  const close = useCallback(() => router.replace(build({}), { scroll: false }), [router, build])
  return { isOpen, topic: sp.get('topic'), order: sp.get('order'), open, close }
}

/** Formatters for the help views. */
export function useHelpFormat() {
  const locale = useLocale()
  const t = useTranslations('help')
  const tc = useTranslations('common')
  return useMemo(() => {
    const hijri = (iso) => (iso ? dateTwin(iso.slice(0, 10), locale).hijri : '')
    const when = (w) => (w.key === 'date_proposed' ? t('tickets.when.date_proposed', { date: hijri(w.values.at) }) : t(`tickets.when.${w.key}`, w.values))
    return {
      locale, t, tc, hijri,
      pick: (v) => pick(v, locale),
      ltr: (s) => ltr(s ?? ''),
      /** «TCK-0142 · آخر رد قبل ساعتين» */
      ticketLine: (row) => t(`tickets.${row.line.key}`, { id: ltr(row.id), when: when(row.line.when) }),
      /** «من الأحد إلى الخميس، من 8 الصبح إلى 10 الليل» (structured hours; a legacy text value is shown as is) */
      hours: (h) => {
        const v = contactHours(h, locale)
        if (!v) return h ? pick(h, locale) : ''
        return t('contact.hours', { ...v, fromDay: t(`contact.days.${v.fromDay}`), toDay: t(`contact.days.${v.toDay}`) })
      },
      /** «واتساب والإيميل» from channel keys. */
      channelList: (keys) => new Intl.ListFormat(locale, { type: 'conjunction' }).format(keys.map((k) => tc(`channelWords.${k}`))),
    }
  }, [locale, t, tc])
}

/** Error text: help.errors (if any), then common.errors, then the generic one. */
export function useErrorText() {
  const t = useTranslations('help')
  const tc = useTranslations('common')
  return useCallback(
    (code) => {
      if (t.has(`errors.${code}`)) return t(`errors.${code}`)
      return tc.has(`errors.${code}`) ? tc(`errors.${code}`) : tc('errors.server')
    },
    [t, tc],
  )
}

/**
 * Writes. ticket(body, onFieldError) → the response or null; onFieldError(err) may claim the error (return true) so it
 * shows on the field instead of a toast. feedback({articleId, helpful}) → true / false.
 */
export function useHelpActions() {
  const f = useHelpFormat()
  const { t } = f
  const router = useRouter()
  const errorText = useErrorText()
  const ticket = useCallback(
    async (body, onFieldError) => {
      try {
        const res = await postAction('/api/actions/help/ticket', body)
        const sent = ['whatsapp', 'sms', 'email'].filter((k) => res.sentVia?.[k])
        notify.success(t('toast.ticketSentTitle', { id: f.ltr(res.ticket.id) }), {
          description: t('toast.ticketSentBody', { channels: f.channelList(sent) }),
          action: { label: t('toast.ok'), onClick: () => {} },
        })
        router.refresh()
        return res
      } catch (err) {
        if (!onFieldError?.(err)) notify.error(errorText(err.code))
        return null
      }
    },
    [t, f, router, errorText],
  )
  const feedback = useCallback(
    async ({ articleId, helpful }) => {
      try {
        await postAction('/api/actions/help/feedback', { articleId, helpful })
        return true
      } catch (err) {
        notify.error(errorText(err.code))
        return false
      }
    },
    [errorText],
  )
  return { ticket, feedback }
}
