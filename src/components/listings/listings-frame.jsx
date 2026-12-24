'use client'

// My listings page top (map §3.0): Page Header (only action «اعرض منتج» → New sheet `?sheet=new`; 768: round primary)
// and the Segmented Tabs row. Tabs are routes (router.push, locale kept).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { TABS } from '@/lib/domain/listings-view'

export const NEW_HREF = '/listings?sheet=new'

/** onNew: open the New sheet in place (keeps the tab); without it the button links to the Active tab's sheet. */
export function ListingsPageTop({ tab, onNew }) {
  const t = useTranslations('listings')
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
    for (const s of TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  const primary = onNew ? { label: t('actions.listProduct'), icon: 'add', onClick: onNew, tour: 'lst-new' } : { label: t('actions.listProduct'), icon: 'add', href: NEW_HREF, tour: 'lst-new' }
  return (
    <PageHeader
      title={t('title')}
      primary={primary}
      tabs={
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key} data-tour={s.key === 'ended' ? 'lst-tab-ended' : s.key === 'pausedDrafts' ? 'lst-tab-paused' : 'lst-tab-active'}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      }
    />
  )
}
