'use client'

// Guided tours (v1.2) · entry points (brief §5b). DS parts only.
//   QuickTourItems   «جولة سريعة» in the header's account menu (where Help lives), for the current page's tour.
//   useShowMe        «وريني في النظام» on a Help article that has a matching tour.
//   ToursCard        Help › «جولات تعريفية»: my role's tours, grouped by module, with a module filter.
//   IntroAlert       Dashboard, first sign-in: «ابدأ الجولة», until the user starts any tour or dismisses it.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FilterChip } from '@/components/nabdi/filter-chip'
import { ActionGroup } from '@/components/nabdi/page-header'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { NAV_GROUPS } from '@/components/supply/nav-config'
import { useTours, useTourText } from './tour-host'
import { TOURS } from './registry'

const NAV = NAV_GROUPS.flatMap((g) => g.items)
const moduleLabel = (m, locale) => NAV.find((i) => i.module === m)?.label?.[locale] ?? m
const moduleIcon = (m) => NAV.find((i) => i.module === m)?.icon ?? 'routing-2'

/** The intro tour (flow 1, Dashboard). Until it exists, the first tour the role can run. */
export const INTRO_TOUR = 'dashboard.read'

/** Render prop: children(menuItems) with «جولة سريعة» when this page has a tour for the user. */
export function QuickTourItems({ children }) {
  const tours = useTours()
  const t = useTranslations('common.tours')
  const pathname = usePathname()
  const tour = tours?.ready ? tours.forPage(pathname) : null
  const items = tour ? [{ key: 'quick-tour', label: t('quickTour'), icon: 'routing-2', onSelect: () => tours.start(tour.id) }] : []
  return children(items)
}

/** «وريني في النظام» for a Help article: a PageHeader action, or null when no tour matches it. */
export function useShowMe(slug) {
  const tours = useTours()
  const t = useTranslations('common.tours')
  const tour = tours?.ready ? tours.forArticle(slug) : null
  if (!tour) return null
  return { label: t('showMe'), icon: 'routing-2', onClick: () => tours.start(tour.id) }
}

function RoleBadges({ tour }) {
  const tours = useTours()
  const locale = useLocale()
  const t = useTranslations('common.tours')
  return (
    <span className="flex flex-wrap gap-1.5" aria-label={t('roles')}>
      {tour.roles.map((id) => (
        <Badge key={id} variant="secondary" tone="soft">
          {tours?.roleNames?.[id]?.[locale] ?? id}
        </Badge>
      ))}
    </span>
  )
}

function TourRow({ tour }) {
  const tours = useTours()
  const t = useTranslations('common.tours')
  const text = useTourText(tour)
  const state = tours.state(tour.id)
  return (
    <ListRow
      data-tour-row={tour.id}
      icon={state === 'done' ? 'tick-circle' : 'routing-2'}
      tone={state === 'done' ? 'success' : 'primary'}
      title={
        <span className="flex flex-wrap items-center gap-2">
          {text.title}
          {state === 'done' && (
            <Badge variant="success" tone="soft">
              {t('card.done')}
            </Badge>
          )}
          {state === 'started' && (
            <Badge variant="info" tone="soft">
              {t('card.started')}
            </Badge>
          )}
        </span>
      }
      meta={
        <>
          {text.summary} <span className="tabular-nums">· {t('card.minutes', { count: tour.minutes })} · {t('card.steps', { count: tour.steps.length })}</span>
        </>
      }
      below={
        <span className="pt-1.5">
          <RoleBadges tour={tour} />
        </span>
      }
      trailing={
        <Button variant="outline" size="sm" className="max-md:min-h-11" onClick={() => tours.start(tour.id)} aria-label={`${state === 'new' ? t('card.start') : t('card.again')} · ${text.title}`}>
          <Icon name={state === 'new' ? 'play' : 'refresh'} size={16} />
          {state === 'new' ? t('card.start') : t('card.again')}
        </Button>
      }
    />
  )
}

/** Help › «جولات تعريفية» (id="tours"): my role's tours by module, filter chips per module. */
export function ToursCard() {
  const tours = useTours()
  const locale = useLocale()
  const t = useTranslations('common.tours')
  const [only, setOnly] = React.useState('all')
  if (!tours?.ready) return null
  const groups = tours.byModule()
  if (!groups.length) return null
  const shown = only === 'all' ? groups : groups.filter((g) => g.module === only)
  return (
    <Card id="tours" className="scroll-mt-24 gap-4" data-tour="help-tours-card">
      <CardHeader>
        <CardTitle as="h2">{t('card.title')}</CardTitle>
        <CardDescription>{t('card.description')}</CardDescription>
      </CardHeader>
      {groups.length > 1 && (
        <div role="group" aria-label={t('card.filter')} className="flex flex-wrap items-center gap-2">
          <FilterChip selected={only === 'all'} aria-pressed={only === 'all'} onSelectedChange={() => setOnly('all')}>
            {t('card.all')}
          </FilterChip>
          {groups.map((g) => (
            <FilterChip key={g.module} selected={only === g.module} aria-pressed={only === g.module} onSelectedChange={() => setOnly(g.module)}>
              {moduleLabel(g.module, locale)}
            </FilterChip>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-4">
        {shown.map((g) => (
          <section key={g.module} aria-labelledby={`tours-${g.module}`} className="flex flex-col gap-1">
            <h3 id={`tours-${g.module}`} className="flex items-center gap-2 type-label text-muted-foreground">
              <Icon name={moduleIcon(g.module)} size={16} />
              {moduleLabel(g.module, locale)}
            </h3>
            <ListRows>
              {g.tours.map((tour) => (
                <TourRow key={tour.id} tour={tour} />
              ))}
            </ListRows>
          </section>
        ))}
      </div>
    </Card>
  )
}

/** Dashboard, first sign-in: «أول مرة هنا؟» with «ابدأ الجولة» / «مو الحين», until any tour is started or it's dismissed. */
export function IntroAlert() {
  const tours = useTours()
  const t = useTranslations('common.tours')
  if (!tours?.ready || !tours.intro) return null
  const first = tours.access(INTRO_TOUR) === 'ok' ? INTRO_TOUR : tours.byModule()[0]?.tours[0]?.id
  if (!first) return null
  return (
    <Alert
      variant="info"
      icon="routing-2"
      data-tour="dashboard-intro"
      action={
        <ActionGroup>
          <Button variant="outline" size="sm" className="max-md:min-h-11" onClick={() => tours.dismissIntro()}>
            {t('intro.dismiss')}
          </Button>
          <Button size="sm" className="max-md:min-h-11" onClick={() => tours.start(first)}>
            {t('intro.start')}
          </Button>
        </ActionGroup>
      }
    >
      <AlertTitle>{t('intro.title')}</AlertTitle>
      <AlertDescription>{t('intro.text')}</AlertDescription>
    </Alert>
  )
}

export { TOURS }
