'use client'

// Settings page top + body (map §2.0): Page Header (same title / subtitle on every section; Branches «أضف فرع», Users
// «ادعُ مستخدم»; 768: one round primary), then the nav card 264 at the logical start (≥1024) or the "Section" Select
// (below), and the panel. The nav card hugs its content.
import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/nabdi/page-header'
import { SectionNav } from '@/components/supply/section-nav'
import { SECTIONS } from '@/lib/domain/settings-view'

/** primary = { label, icon, onClick } or null. nav=false hides the section nav (no-access state). */
export function SettingsFrame({ section, primary, nav = true, children }) {
  const t = useTranslations('settings')
  const items = SECTIONS.map((s) => ({ key: s.key, icon: s.icon, href: s.href, label: t(`nav.${s.key}`) }))
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageHeader title={t('title')} description={t('subtitle')} primary={primary ?? undefined} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        {nav && <SectionNav items={items} value={section} label={t('nav.section')} className="shrink-0 lg:w-66" />}
        <div data-slot="settings-panel" className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-6">
          {children}
        </div>
      </div>
    </div>
  )
}
