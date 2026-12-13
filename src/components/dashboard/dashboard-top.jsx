import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/nabdi/page-header'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'
import { greetingKind } from '@/lib/domain/dashboard'
import { DashboardTabs } from './dashboard-tabs'
import { LINKS } from './links'

/** Tab-row action at the logical end (Purchasing: repeat a past order; Sales: list a product). */
const TAB_ACTION = {
  purchasing: { key: 'repeatOrder', icon: 'refresh', href: LINKS.repeatOrder },
  sales: { key: 'listProduct', icon: 'tag', href: LINKS.listProduct },
}

/**
 * Page top shared by the three tabs and the states (map §2.0): Page Header (title, greeting, Upload shortage list +
 * New RFQ; Mobile = round + only) and the Tabs row. `top` = { user, today, decisions } or null while loading.
 * `short` drops the decisions clause (Loading / Empty / Error). `hour` = current Riyadh hour.
 */
export async function DashboardTop({ tab, locale, top, hour, short = false }) {
  const t = await getTranslations('dashboard')
  const kind = greetingKind(hour)
  const description = top ? (
    t(`greeting.${short || !top.decisions ? `${kind}None` : kind}`, {
      name: firstName(pick(top.user?.name, locale)),
      count: top.decisions,
      date: formatHijri(top.today, locale),
    })
  ) : null
  const action = TAB_ACTION[tab]
  return (
    <>
      <PageHeader
        title={t('title')}
        description={description}
        primary={{ label: t('actions.newRfq'), icon: 'add', href: LINKS.newRfq }}
        secondary={{ label: t('actions.uploadShortage'), icon: 'document-upload', href: LINKS.uploadShortage }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DashboardTabs tab={tab} />
        {action && (
          <Button variant="outline" size="sm" asChild>
            <Link href={action.href}>
              <Icon name={action.icon} size={16} />
              {t(`actions.${action.key}`)}
            </Link>
          </Button>
        )}
      </div>
    </>
  )
}

const firstName = (full = '') => full.split(' ')[0] ?? full
