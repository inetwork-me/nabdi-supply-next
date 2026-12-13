import { setRequestLocale } from 'next-intl/server'
import { AppShell } from '@/components/supply/app-shell'
import { DEMO_COUNTS } from '@/components/supply/nav-config'

const T = {
  ar: {
    meta: 'هيكل التطبيق',
    home: 'الرئيسية',
    page: 'لوحة التحكم',
    title: 'لوحة التحكم',
    desc: 'مساحة المحتوى: هنا تنبني كل صفحة (رأس الصفحة، التبويبات، البطاقات والجداول).',
  },
  en: {
    meta: 'App shell',
    home: 'Home',
    page: 'Dashboard',
    title: 'Dashboard',
    desc: 'Content area: every page is built here (page header, tabs, cards and tables).',
  },
}

export async function generateMetadata({ params }) {
  const { locale } = await params
  return { title: (T[locale] ?? T.ar).meta }
}

/** Full Supply app shell at real size: Sidebar 256 (≥1024) / Rail 64 (<1024) + Dashboard Header + content. */
export default async function ShellDemoPage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = T[locale] ?? T.ar
  return (
    <AppShell counts={DEMO_COUNTS} activeHref="/dashboard" crumbs={[{ label: t.home, href: '/dashboard' }, { label: t.page }]}>
      <div className="flex flex-col gap-2">
        <h1 className="type-h2 text-foreground">{t.title}</h1>
        <p className="type-body text-muted-foreground">{t.desc}</p>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[166px] rounded-xl border border-dashed border-border bg-card" />
        ))}
      </div>
      <div className="min-h-[384px] flex-1 rounded-xl border border-dashed border-border bg-card" />
    </AppShell>
  )
}
