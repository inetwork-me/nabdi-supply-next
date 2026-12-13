'use client'

// RFQ page top (map §2.0): Page Header (From assistant tips Outline + New RFQ primary) and the tabs row with Export at
// the logical end. Tabs are routes: Segmented Tabs (manual activation) push the locale-aware route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

export const RFQ_TABS = [
  { key: 'mine', href: '/rfq' },
  { key: 'incoming', href: '/rfq/incoming' },
]

export function RfqPageTop({ tab, onExport, showExport = true }) {
  const t = useTranslations('rfq')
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
    for (const s of RFQ_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = RFQ_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        secondary={{ label: t('actions.fromAssistant'), href: '/assistant?type=reorder' }}
        primary={{ label: t('actions.newRfq'), icon: 'add', href: '/rfq/new' }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('title')}>
            {RFQ_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {showExport && (
          <Button variant="outline" size="sm" onClick={onExport} disabled={!onExport}>
            <Icon name="document-download" size={16} />
            {t('actions.exportList')}
          </Button>
        )}
      </div>
    </>
  )
}

/** Card frame for the tables (DS Card, gap-4). */
export function TableCard({ className, children }) {
  return <Card className={cn('min-w-0 gap-4', className)}>{children}</Card>
}

/** Ghost sm `more` icon button opening the row menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items, label }) {
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${label} · ${title}`}>
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}
