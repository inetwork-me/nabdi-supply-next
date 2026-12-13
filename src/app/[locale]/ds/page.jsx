import { setRequestLocale, getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'

export default async function DsPage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('ds')
  return (
    <main className="mx-auto max-w-6xl p-8">
      <h1 className="text-3xl font-semibold">{t('title')}</h1>
      <p className="text-muted-foreground">{t('description')}</p>
      <Button className="mt-4"><Icon name="add" /> 1,234.50 <Icon name="arrow-right-2" /></Button>
    </main>
  )
}
