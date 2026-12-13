'use client'

// Compare prices page top (map §3.0): Page Header (no actions) + Segmented tabs (routes) + Export at the logical end,
// the shared formatters, and the module states (§3.6: Loading 68:5866, Empty 68:6010, Error 68:6152).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { dateTwin, formatNumber, pick } from '@/lib/format'
import { formatHijriNumeric } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

export const COMPARE_TABS = [
  { key: 'awaiting', href: '/compare' },
  { key: 'awarded', href: '/compare/awarded' },
]

export function useCompareFormat() {
  const locale = useLocale()
  const t = useTranslations('compare')
  return React.useMemo(
    () => ({
      locale,
      t,
      n: (v) => formatNumber(v),
      pick: (v) => pick(v, locale),
      money: (h) => formatMoney(h, locale, { decimals: false }),
      money2: (h) => formatMoney(h, locale, { decimals: true }),
      hijri: (iso) => (iso ? dateTwin(iso, locale).hijri : '—'),
      twin: (iso) => dateTwin(iso, locale),
      hijriMonth: (iso) => (iso ? formatHijriNumeric(iso).slice(3) : '—'),
      payment: (v) => (v && t.has(`paymentTerms.${v}`) ? t(`paymentTerms.${v}`) : v && t.has(`paymentTerms.${v}_proposed`) ? t(`paymentTerms.${v}_proposed`) : '—'),
    }),
    [locale, t],
  )
}

/** Error key → message (compare.errors.<key>_proposed, then common.errors). */
export function useCompareError() {
  const t = useTranslations('compare')
  const tc = useTranslations('common')
  return (code) => {
    if (t.has(`errors.${code}_proposed`)) return t(`errors.${code}_proposed`)
    if (tc.has(`errors.${code}`)) return tc(`errors.${code}`)
    return tc('errors.server')
  }
}

export function ComparePageTop({ tab, onExport, showExport = true }) {
  const t = useTranslations('compare')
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
    for (const s of COMPARE_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = COMPARE_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    setPending(key)
    router.push(s.href)
  }
  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={active} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('title')}>
            {COMPARE_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {showExport && (
          <Button variant="outline" size="sm" onClick={onExport} disabled={!onExport}>
            <Icon name="export" size={16} />
            {t('actions.exportList')}
          </Button>
        )}
      </div>
    </>
  )
}

export function TableCard({ className, children }) {
  return <Card className={cn('min-w-0 gap-4', className)}>{children}</Card>
}

export function RowMenu({ title, items }) {
  const t = useTranslations('compare')
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${t('table.rowMenu')} · ${title}`}>
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}

function StatSkeletons() {
  return (
    <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[150px] rounded-xl" />
      ))}
    </div>
  )
}

export function CompareLoading({ tab = 'awaiting' }) {
  const t = useTranslations('compare')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">{t('title')}</span>
      <ComparePageTop tab={tab} />
      <StatSkeletons />
      <Skeleton className="h-12 rounded-lg" />
      <Skeleton className="h-[560px] rounded-xl" />
    </div>
  )
}

export function CompareEmpty({ tab = 'awaiting', awardedOnly = false }) {
  const t = useTranslations('compare')
  return (
    <>
      <ComparePageTop tab={tab} showExport={false} />
      <Card className="min-h-[416px] items-center justify-center">
        <Empty
          icon="arrow-swap-horizontal"
          className="max-w-[640px]"
          title={awardedOnly ? t('states.awardedEmptyTitle_proposed') : t('states.emptyTitle')}
          description={awardedOnly ? t('states.awardedEmptyDesc_proposed') : t('states.emptyDesc')}
          action={
            !awardedOnly && (
              <Button asChild>
                <Link href="/rfq">{t('actions.openRfqs')}</Link>
              </Button>
            )
          }
        />
      </Card>
    </>
  )
}

export function CompareError({ tab = 'awaiting', top = true }) {
  const t = useTranslations('compare')
  const router = useRouter()
  return (
    <>
      {top && <ComparePageTop tab={tab} />}
      <div className="flex items-center gap-4 max-md:flex-col max-md:items-stretch">
        <Alert variant="destructive" icon="info-circle" live className="flex-1">
          <AlertTitle>{t('states.errorTitle')}</AlertTitle>
          <AlertDescription>{t('states.errorDesc')}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('actions.tryAgain')}
        </Button>
      </div>
      <StatSkeletons />
      <Skeleton className="h-[560px] rounded-xl" />
    </>
  )
}

/** Comparison loading (proposed, map §3.6). */
export function ComparisonLoading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <Skeleton className="h-9 w-96 max-w-full" />
      <Skeleton className="h-5 w-[480px] max-w-full" />
      <Skeleton className="h-[78px] rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[733px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[284px] rounded-xl" />
    </div>
  )
}

/** Comparison for an unknown id (proposed). */
export function ComparisonNotFound() {
  const t = useTranslations('compare')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="arrow-swap-horizontal"
        title={t('detail.notFound_proposed')}
        action={
          <Button variant="outline" asChild>
            <Link href="/compare">{t('title')}</Link>
          </Button>
        }
      />
    </Card>
  )
}
