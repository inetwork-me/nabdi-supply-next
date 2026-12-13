import { setRequestLocale } from 'next-intl/server'
import { AssistantHeader } from '@/components/assistant/assistant-header'

/** Smart assistant: the page top (header + route tabs) stays while a tab loads (map 4.1). */
export default async function AssistantLayout({ children, params }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <AssistantHeader />
      {children}
    </div>
  )
}
