'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { notify } from '@/components/nabdi/notify'
import { postAction } from '@/lib/client/api'

/**
 * Row ⋯ menu (map 2.D #12: content not designed). items = [{ key, label, icon, href }] or the recommendation preset
 * (`rec`: Accept → POST /api/actions/assistant/accept { id }, toast + refresh; Edit · Dismiss · See the math → Assistant).
 */
export function RowMenu({ label, title, items = [], rec }) {
  const t = useTranslations('dashboard')
  const tc = useTranslations('common')
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const accept = async () => {
    setBusy(true)
    try {
      await postAction('/api/actions/assistant/accept', { id: rec.id })
      notify.success(t('overview.recs.acceptedTitle'), { description: rec.title })
      router.refresh()
    } catch (e) {
      notify.error(tc.has(`errors.${e.code}`) ? tc(`errors.${e.code}`) : tc('errors.server'))
    } finally {
      setBusy(false)
    }
  }

  const list = rec
    ? [
        { key: 'accept', label: t('overview.recs.accept'), icon: 'tick-circle', onSelect: accept, disabled: busy, tour: 'dash-rec-accept' },
        { key: 'edit', label: t('overview.recs.edit'), icon: 'edit-2', onSelect: () => router.push(rec.links.edit), tour: 'dash-rec-edit' },
        { key: 'dismiss', label: t('overview.recs.dismiss'), icon: 'close-circle', onSelect: () => router.push(rec.links.dismiss), tour: 'dash-rec-dismiss' },
        { key: 'math', label: t('overview.recs.seeMath'), icon: 'document-text', onSelect: () => router.push(rec.links.math), separatorBefore: true },
      ]
    : items.map((it) => ({ ...it, onSelect: () => router.push(it.href) }))

  return (
    <ResponsiveMenu
      title={title}
      items={list}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${t('common.rowMenu')} · ${label}`} data-row-menu>
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}
