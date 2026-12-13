'use client'

import { useEffect, useSyncExternalStore, useTransition } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { formatTime } from '@/lib/format'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'

const KEY = 'nabdi:dashboard:lastLoad'
const noop = () => () => {}
const readLast = () => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Marks a successful Dashboard load (the Error state shows its time as «آخر تحديث …»). Renders nothing. */
export function LastLoadMark({ at }) {
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, at)
    } catch {}
  }, [at])
  return null
}

/**
 * Error row (map §2.4): Destructive Alert (fills) + Outline sm «أعد المحاولة» at the logical end; retry = router.refresh().
 * The KPI skeleton is passed as children (server-rendered).
 */
export function DashboardError({ children }) {
  const t = useTranslations('dashboard.states')
  const locale = useLocale()
  const router = useRouter()
  const [pending, start] = useTransition()
  const last = useSyncExternalStore(noop, readLast, () => null)
  return (
    <div className="flex flex-col gap-4 lg:gap-6" data-state="error">
      <div className="flex flex-wrap items-center gap-4">
        <Alert variant="destructive" live className="min-w-0 flex-1 basis-80">
          <AlertTitle>{t('errorTitle')}</AlertTitle>
          <AlertDescription>{last ? t('errorText', { time: formatTime(last, locale) }) : t('errorTextNoTime')}</AlertDescription>
        </Alert>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => start(() => router.refresh())}>
          <Icon name="refresh" size={16} />
          {t('retry')}
        </Button>
      </div>
      {children}
    </div>
  )
}
