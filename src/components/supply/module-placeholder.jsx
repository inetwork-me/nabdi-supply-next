import { useLocale } from 'next-intl'
import { NAV_GROUPS } from '@/components/supply/nav-config'
import { PageHeader } from '@/components/nabdi/page-header'
import { Empty } from '@/components/ui/empty'

const ITEMS = Object.fromEntries(NAV_GROUPS.flatMap((g) => g.items.map((i) => [i.module, i])))
const T = {
  title: { ar: 'نجهّز هالصفحة', en: 'This page is on its way' },
  desc: { ar: 'هالقسم ينبني في الموجات الجاية حسب التصميم.', en: 'This module is built in the next waves, from the approved design.' },
}

/** Wave 1 placeholder for a module route: page title from the nav config + an Empty state. */
export function ModulePlaceholder({ module, children }) {
  const locale = useLocale()
  const item = ITEMS[module]
  return (
    <>
      <PageHeader title={item?.label[locale] ?? module} />
      <div className="flex flex-1 items-center justify-center rounded-xl border border-border bg-card p-6">
        <Empty icon={item?.icon ?? 'box'} title={T.title[locale]} description={T.desc[locale]} />
      </div>
      {children}
    </>
  )
}
