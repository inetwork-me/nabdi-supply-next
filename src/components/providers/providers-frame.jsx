'use client'

// Providers page top (map §4.0): Page Header (Outline «صدّر القائمة» + Default «ادعُ مزوّد» at 1440; round primary
// `user-add` at 768) and the Segmented Tabs row. Tabs are routes (router.push, locale kept).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { PROVIDER_TABS } from '@/lib/domain/providers-view'

export function ProvidersPageTop({ tab, onExport, onInvite }) {
  const t = useTranslations('providers')
  const router = useRouter()
  // Optimistic tab while the next route loads. Next keeps a left route alive in a hidden <Activity>; the effect
  // cleanup runs when it is hidden, so a route shown again starts from its own tab, not the one clicked last time.
  const [pending, setPending] = React.useState(null)
  const [seen, setSeen] = React.useState(tab)
  if (seen !== tab) {
    setSeen(tab)
    setPending(null)
  }
  React.useEffect(() => () => setPending(null), [])
  const active = pending ?? tab
  React.useEffect(() => {
    for (const s of PROVIDER_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = PROVIDER_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  const invite = { label: t('actions.invite'), icon: 'user-add', onClick: onInvite, disabled: !onInvite, tour: 'prov-invite' }
  return (
    <PageHeader
      title={t('title')}
      actions={[
        <Button key="e" variant="outline" onClick={onExport} disabled={!onExport} data-tour="prov-export">
          <Icon name="document-download" size={16} />
          {t('actions.exportList')}
        </Button>,
        <Button key="i" onClick={onInvite} disabled={!onInvite} data-tour="prov-invite">
          <Icon name="user-add" size={16} />
          {t('actions.invite')}
        </Button>,
      ]}
      primary={invite}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {PROVIDER_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={s.key === 'directory' ? 'prov-tab-directory' : s.key === 'buyers' ? 'prov-tab-buyers' : undefined}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
