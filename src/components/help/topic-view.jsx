'use client'

// Topic page and "See all questions" `_proposed` (not designed, map §4.2 / Q18). Crumb «الرئيسية › المساعدة › {topic}»
// (or «كل المقالات»). One card per topic: title + description, then a ListRow per article → the article. Side: Help Bar.
// Reuses the article page parts (no new DS).
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { HelpBar } from '@/components/nabdi/help-bar'
import { PageHeader } from '@/components/nabdi/page-header'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { ListRows } from '@/components/supply/list-row'
import { Icon } from '@/components/icons'
import { ArticleRow } from './help-parts'
import { TicketSheet } from './ticket-sheet'
import { useHelpFormat, useTicketOverlay } from './use-help'

export function TopicView({ data }) {
  const f = useHelpFormat()
  const { t } = f
  const overlay = useTicketOverlay()
  const single = !data.all ? data.groups[0] : null
  const title = single ? f.pick(single.title) : t('search.allTitle_proposed')
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageCrumbs items={[{ label: t('crumbs.home'), href: '/dashboard' }, { label: t('crumbs.help'), href: '/help' }, { label: title }]} />
      <PageHeader title={title} description={single?.description ? f.pick(single.description) : t('subtitle')} />
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          {data.groups.map((g) => (
            <Card key={g.id} className="gap-2" data-topic={g.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
                    <Icon name={g.icon} size={20} />
                  </span>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <CardTitle as="h2">{f.pick(g.title)}</CardTitle>
                    <CardDescription>{t('topics.count', { count: g.articles.length })}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <ListRows>
                {g.articles.map((a) => (
                  <ArticleRow key={a.id} article={a} />
                ))}
              </ListRows>
            </Card>
          ))}
        </div>
        <aside className="flex min-w-0 flex-col">
          <HelpBar
            title={t('article.helpBarTitle')} subtitle={t('article.helpBarBody')} className="max-w-none"
            onClick={() => overlay.open({ topic: single?.id })}
          />
        </aside>
      </div>
      <TicketSheet form={data.ticketForm} />
    </div>
  )
}
