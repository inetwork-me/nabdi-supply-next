'use client'

// Guided tours (v1.2) · entry points (brief §5b). DS parts only.
//   QuickTourItems   «جولة سريعة» in the header's account menu (where Help lives). v1.4: every flow of this page's module,
//                    no trip to Help: 1 tour → an item that starts it; 2+ → a sub-menu (the page's own tour first, ✓ when
//                    done) + «كل الجولات», which opens the Help tours list in a Sheet in place. Below md: a second Bottom Sheet.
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
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { NAV_GROUPS } from '@/components/supply/nav-config'
import { useTours, useTourText } from './tour-host'
import { SHELL_GROUP, sectionOf } from './logic'
import { TOURS } from './registry'

const NAV = NAV_GROUPS.flatMap((g) => g.items)
const moduleLabel = (m, locale) => NAV.find((i) => i.module === m)?.label?.[locale] ?? m
const moduleIcon = (m) => (m === SHELL_GROUP ? 'global' : NAV.find((i) => i.module === m)?.icon ?? 'routing-2')

/** The intro tour (flow 1, Dashboard). Until it exists, the first tour the role can run. */
export const INTRO_TOUR = 'dashboard.read'

/** A tour's title from its module namespace (menu labels are nodes, so each row reads its own copy). */
function TourTitle({ tour }) {
  return useTourText(tour).title
}

/**
 * Render prop: children(menuItems) with «جولة سريعة» when this page's module has tours for the user (v1.4).
 * One tour → a plain item. Several → a sub-menu of the module's flows + «كل الجولات» (AllToursSheet, in place).
 */
export function QuickTourItems({ children }) {
  const tours = useTours()
  const t = useTranslations('common.tours')
  const locale = useLocale()
  const pathname = usePathname()
  const [allOpen, setAllOpen] = React.useState(false)
  // v1.5: a tour for every flow, so the list is grouped: this page · the rest of the module · app-wide.
  const groups = tours?.ready ? tours.quickGroups(pathname) : { here: [], module: [], shell: [] }
  const list = [...groups.here, ...groups.module, ...groups.shell]
  const row = (tour) => {
    const done = tours.state(tour.id) === 'done'
    return {
      key: tour.id,
      tour: `quick-tour-${tour.id}`,
      label: <TourTitle tour={tour} />,
      icon: done ? 'tick-circle' : 'routing-2',
      iconClassName: done ? 'text-success' : 'text-primary',
      onSelect: () => tours.start(tour.id),
    }
  }
  let items = []
  if (list.length === 1) {
    items = [{ key: 'quick-tour', label: t('quickTour'), icon: 'routing-2', tour: 'quick-tour', onSelect: () => tours.start(list[0].id) }]
  } else if (list.length > 1) {
    const section = sectionOf(pathname)
    const parts = [
      { key: 'here', heading: t('quickTourHere'), tours: groups.here },
      { key: 'module', heading: groups.here.length ? t('quickTourModule', { module: moduleLabel(section, locale) }) : null, tours: groups.module },
      { key: 'shell', heading: t('quickTourShell'), tours: groups.shell },
    ].filter((g) => g.tours.length)
    // One group only: no heading needed.
    const headed = parts.length > 1
    const rows = parts.flatMap((g, i) => [
      ...(headed && g.heading ? [{ key: `h-${g.key}`, heading: g.heading, separatorBefore: i > 0 }] : []),
      ...g.tours.map((tour, j) => ({ ...row(tour), separatorBefore: headed && !g.heading && i > 0 && j === 0 })),
    ])
    items = [
      {
        key: 'quick-tour',
        label: t('quickTour'),
        icon: 'routing-2',
        tour: 'quick-tour',
        sub: {
          title: t('quickTour'),
          description: t('quickTourDesc'),
          items: [...rows, { key: 'all', label: t('allTours'), icon: 'book', tour: 'quick-tour-all', separatorBefore: true, onSelect: () => setAllOpen(true) }],
        },
      },
    ]
  }
  return (
    <>
      {children(items)}
      {tours?.ready && <AllToursSheet open={allOpen} onOpenChange={setAllOpen} />}
    </>
  )
}

/** «كل الجولات» from the account menu: Help › «جولات تعريفية» in a Sheet, so nobody leaves the page for it. */
export function AllToursSheet({ open, onOpenChange }) {
  const t = useTranslations('common.tours')
  const pathname = usePathname()
  const close = () => onOpenChange(false)
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="lg" data-slot="all-tours-sheet">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('card.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('card.description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>{open && <ToursCard bare onStart={close} initialModule={sectionOf(pathname) || 'all'} />}</ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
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

function TourRow({ tour, onStart }) {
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
        <Button variant="outline" size="sm" className="max-md:min-h-11" onClick={() => {
            if (!onStart) return tours.start(tour.id)
            onStart() // close the Sheet first, then start, so the first step isn't under it
            window.setTimeout(() => tours.start(tour.id), 0)
          }}
          aria-label={`${state === 'new' ? t('card.start') : t('card.again')} · ${text.title}`}>
          <Icon name={state === 'new' ? 'play' : 'refresh'} size={16} />
          {state === 'new' ? t('card.start') : t('card.again')}
        </Button>
      }
    />
  )
}

const TourCardShell = ({ children }) => (
  <Card id="tours" className="scroll-mt-24 gap-4" data-tour="help-tours-card">
    {children}
  </Card>
)
const BareList = ({ children }) => (
  <div className="flex flex-col gap-4" data-tour="all-tours-list">
    {children}
  </div>
)

/**
 * Help › «جولات تعريفية» (id="tours"): my role's tours by module, filter chips per module.
 * bare: the list without the Card (inside AllToursSheet); onStart: called before a tour starts (closes that Sheet).
 */
export function ToursCard({ bare = false, onStart, initialModule = 'all' }) {
  const tours = useTours()
  const locale = useLocale()
  const t = useTranslations('common.tours')
  const [picked, setOnly] = React.useState(initialModule)
  if (!tours?.ready) return null
  const groups = tours.byModule()
  if (!groups.length) return null
  const only = groups.some((g) => g.module === picked) ? picked : 'all' // that module has no tours for this role
  const shown = only === 'all' ? groups : groups.filter((g) => g.module === only)
  const Wrap = bare ? BareList : TourCardShell
  return (
    <Wrap>
      {!bare && (
        <CardHeader>
          <CardTitle as="h2">{t('card.title')}</CardTitle>
          <CardDescription>{t('card.description')}</CardDescription>
        </CardHeader>
      )}
      {groups.length > 1 && (
        <div role="group" aria-label={t('card.filter')} className="flex flex-wrap items-center gap-2">
          <FilterChip selected={only === 'all'} aria-pressed={only === 'all'} onSelectedChange={() => setOnly('all')}>
            {t('card.all')}
          </FilterChip>
          {groups.map((g) => (
            <FilterChip key={g.module} selected={only === g.module} aria-pressed={only === g.module} onSelectedChange={() => setOnly(g.module)}>
              {g.module === SHELL_GROUP ? t('quickTourShell') : moduleLabel(g.module, locale)}
            </FilterChip>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-4">
        {shown.map((g) => (
          <section key={g.module} aria-labelledby={`tours-${g.module}`} className="flex flex-col gap-1">
            <h3 id={`tours-${g.module}`} className="flex items-center gap-2 type-label text-muted-foreground">
              <Icon name={moduleIcon(g.module)} size={16} />
              {g.module === SHELL_GROUP ? t('quickTourShell') : moduleLabel(g.module, locale)}
            </h3>
            <ListRows>
              {g.tours.map((tour) => (
                <TourRow key={tour.id} tour={tour} onStart={onStart} />
              ))}
            </ListRows>
          </section>
        ))}
      </div>
    </Wrap>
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
