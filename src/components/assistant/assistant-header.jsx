'use client'

import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { PageHeader } from '@/components/nabdi/page-header'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { notify } from '@/components/nabdi/notify'

/** Tabs are routes (map 4.0): the Segmented tabs navigate (DS TabsTrigger can't slot onto a Link). Order: Recommendations · Product analysis · History. */
export const ASSISTANT_TABS = [
  { key: 'recommendations', href: '/assistant' },
  { key: 'analysis', href: '/assistant/analysis' },
  { key: 'history', href: '/assistant/history' },
]

export function activeTab(pathname) {
  const p = String(pathname ?? '').replace(/\/+$/, '')
  return ASSISTANT_TABS.slice().reverse().find((x) => p.endsWith(x.href))?.key ?? 'recommendations'
}

/**
 * Page top shared by the three tabs and the states (map 4.1): compact page top (sr-only title; Segmented tabs at the start,
 * «Page actions» Assistant settings Outline + Refresh primary at the end). Refresh re-reads the recommendations (the engine runs at seed time; see report) and confirms with a toast.
 */
export function AssistantHeader() {
  const t = useTranslations('assistant')
  const pathname = usePathname()
  const router = useRouter()
  const [pending, start] = useTransition()
  const tab = activeTab(pathname)
  const refresh = () => start(() => {
    router.refresh()
    notify.success(t('toast.refreshed'))
  })
  return (
    <PageHeader
      title={t('title')}
      primary={{ label: t('actions.refresh'), icon: 'refresh', onClick: refresh, disabled: pending, tour: 'assist-refresh' }}
      secondary={{ label: t('actions.settings'), icon: 'setting-2', href: '/settings/assistant', tour: 'assist-settings' }}
      tabs={
        <Tabs value={tab} onValueChange={(v) => router.push(ASSISTANT_TABS.find((x) => x.key === v).href)} activationMode="manual">
          <TabsList aria-label={t('tabs.label')}>
            {ASSISTANT_TABS.map((x) => (
              <TabsTrigger key={x.key} value={x.key} data-tour={x.key === 'history' ? 'assist-tab-history' : x.key === 'analysis' ? 'assist-tab-analysis' : undefined}>{t(`tabs.${x.key}`)}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
