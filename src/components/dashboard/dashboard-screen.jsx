import { Suspense } from 'react'
import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { getDashboardTop, getOverview, getPurchasing, getSales } from '@/lib/server/dashboard'
import { riyadhHour } from '@/lib/domain/dashboard'
import { DashboardTop } from './dashboard-top'
import { IntroAlert } from '@/components/tours/entry-points'
import { DashboardLoading, DashboardEmpty, KpiSkeleton } from './states'
import { DashboardError, LastLoadMark } from './dashboard-error'
import { OverviewView } from './overview-view'
import { PurchasingView } from './purchasing-view'
import { SalesView } from './sales-view'

const READ = { overview: getOverview, purchasing: getPurchasing, sales: getSales }
const VIEW = { overview: OverviewView, purchasing: PurchasingView, sales: SalesView }
const STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error) so the Figma state frames can be checked and screenshotted. */
async function previewState(searchParams) {
  if (process.env.NODE_ENV === 'production') return null
  const sp = (await searchParams) ?? {}
  return STATES.has(sp.state) ? sp.state : null
}

/**
 * One Dashboard tab (tabs are routes: /dashboard, /dashboard/purchasing, /dashboard/sales).
 * The page top and the body stream separately; each reads under <Suspense> after connection() (conventions).
 */
export function DashboardScreen({ tab, locale, searchParams }) {
  return (
    <>
      <Suspense fallback={<DashboardTop tab={tab} locale={locale} top={null} hour={8} />}>
        <TopData tab={tab} locale={locale} searchParams={searchParams} />
      </Suspense>
      {/* v1.2: first sign-in, until the user starts any tour or dismisses it */}
      <IntroAlert />
      <Suspense fallback={<DashboardLoading tab={tab} />}>
        <BodyData tab={tab} locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function TopData({ tab, locale, searchParams }) {
  await connection()
  const state = await previewState(searchParams)
  let top = null
  try {
    top = await getDashboardTop()
  } catch {
    top = null
  }
  const short = Boolean(state) || !top || top.empty
  return <DashboardTop tab={tab} locale={locale} top={top} hour={riyadhHour(new Date())} short={short} />
}

async function BodyData({ tab, locale, searchParams }) {
  await connection()
  const state = await previewState(searchParams)
  const t = await getTranslations('dashboard')
  if (state === 'loading') return <DashboardLoading tab={tab} />
  if (state === 'error') return <ErrorState tab={tab} label={t('common.loading')} />

  let data
  let empty = state === 'empty'
  try {
    if (!empty) empty = (await getDashboardTop()).empty
    if (!empty) data = await READ[tab]()
  } catch (e) {
    console.error('[dashboard]', e)
    return <ErrorState tab={tab} label={t('common.loading')} />
  }
  if (empty) return <DashboardEmpty />
  const View = VIEW[tab]
  return (
    <>
      <View data={data} locale={locale} />
      <LastLoadMark at={new Date().toISOString()} />
    </>
  )
}

function ErrorState({ tab, label }) {
  return (
    <DashboardError>
      <KpiSkeleton tab={tab} label={label} />
    </DashboardError>
  )
}
