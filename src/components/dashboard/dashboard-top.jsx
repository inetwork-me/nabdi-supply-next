import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/nabdi/page-header'
import { formatHijri } from '@/lib/dates'
import { pick } from '@/lib/format'
import { greetingKind } from '@/lib/domain/dashboard'
import { DashboardTabs } from './dashboard-tabs'
import { LINKS } from './links'

/** Tab-row action, first in the «Page actions» group (Purchasing: repeat a past order; Sales: list a product). */
const TAB_ACTION = {
  purchasing: { key: 'repeatOrder', icon: 'refresh', href: LINKS.repeatOrder },
  sales: { key: 'listProduct', icon: 'tag', href: LINKS.listProduct },
}

/**
 * Page top shared by the three tabs and the states (v1.1 compact page top): sr-only title, one greeting line
 * (sentence + Hijri date) and the tabs row with the «Page actions» group (tab action · Upload shortage list · New RFQ;
 * below lg the round + only). `top` = { user, today, decisions } or null while loading.
 * `short` drops the decisions clause (Loading / Empty / Error). `hour` = current Riyadh hour.
 */
export async function DashboardTop({ tab, locale, top, hour, short = false }) {
  const t = await getTranslations('dashboard')
  const kind = greetingKind(hour)
  const greeting = top
    ? {
        text: t(`greeting.${short || !top.decisions ? `${kind}None` : kind}`, {
          name: firstName(pick(top.user?.name, locale)),
          count: top.decisions,
        }),
        date: t('greeting.date', { date: formatHijri(top.today, locale) }),
      }
    : { loading: true }
  const action = TAB_ACTION[tab]
  return (
    <PageHeader
      title={t('title')}
      greeting={greeting}
      tabs={<DashboardTabs tab={tab} />}
      extra={action ? [{ label: t(`actions.${action.key}`), icon: action.icon, href: action.href, tour: 'dash-tab-action' }] : undefined}
      primary={{ label: t('actions.newRfq'), icon: 'add', href: LINKS.newRfq, tour: 'dash-new-rfq' }}
      secondary={{ label: t('actions.uploadShortage'), icon: 'document-upload', href: LINKS.uploadShortage, tour: 'dash-upload-shortage' }}
    />
  )
}

const firstName = (full = '') => full.split(' ')[0] ?? full
