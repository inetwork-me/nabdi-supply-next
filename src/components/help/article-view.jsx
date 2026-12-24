'use client'

// Help article (Figma 156:4303 · 768 156:4824 · EN 161:16155; map §4.5). Crumb «الرئيسية › المساعدة › {topic}»,
// sr-only title (no actions row, as Figma). Article card (736): lead, steps, formula (Alert Info), example,
// feedback; side (360): «مقالات قريبة» + Help Bar → ticket sheet with the article's topic. Unstructured articles render
// their body. The ticket sheet opens from ?ticket=1.
import * as React from 'react'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { HelpBar } from '@/components/nabdi/help-bar'
import { PageHeader } from '@/components/nabdi/page-header'
import { PageCrumbs } from '@/components/supply/page-crumbs'
import { ListRows } from '@/components/supply/list-row'
import { ArticleRow, RichText, topicHref } from './help-parts'
import { TicketSheet } from './ticket-sheet'
import { useShowMe } from '@/components/tours/entry-points'
import { useHelpActions, useHelpFormat, useTicketOverlay } from './use-help'

export function ArticleView({ data }) {
  const f = useHelpFormat()
  const { t } = f
  const overlay = useTicketOverlay()
  const { article: a, topic, related } = data
  // v1.2: «وريني في النظام» when a guided tour matches this article (actions-only page-top row).
  const showMe = useShowMe(a.id)
  const openTicket = () => overlay.open({ topic: a.topicId })
  const crumbs = [
    { label: t('crumbs.home'), href: '/dashboard' },
    { label: t('crumbs.help'), href: '/help' },
    topic ? { label: f.pick(topic.title), href: topicHref(topic.id) } : { label: f.pick(a.title) },
  ]
  const structured = !!(a.steps?.length || a.formula || a.example)
  const bodyText = f.pick(a.body)
  const showBody = !structured && bodyText && bodyText !== f.pick(a.lead)
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageCrumbs items={crumbs} />
      <PageHeader title={f.pick(a.title)} primary={showMe ?? undefined} />
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0 gap-4 md:p-8" data-article={a.id} data-tour="help-article">
          <article className="flex flex-col gap-4 type-body text-foreground">
            {a.lead && <RichText text={f.pick(a.lead)} />}
            {showBody && <RichText text={bodyText} />}
            {a.steps?.length > 0 && (
              <section className="flex flex-col gap-3">
                {a.stepsTitle && <h2 className="type-title text-foreground">{f.pick(a.stepsTitle)}</h2>}
                <ol className="flex flex-col gap-3">
                  {a.steps.map((s, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Badge variant="secondary" tone="solid" className="mt-0.5 min-w-6 tabular-nums" aria-hidden="true">
                        {i + 1}
                      </Badge>
                      <span className="sr-only">{i + 1}.</span>
                      <span className="min-w-0 flex-1">{f.pick(s)}</span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {a.formula && (
              <Alert variant="info">
                <AlertTitle>{f.pick(a.formula.title)}</AlertTitle>
                <AlertDescription>{f.pick(a.formula.body)}</AlertDescription>
              </Alert>
            )}
            {a.example && (
              <section className="flex flex-col gap-3">
                <h2 className="type-title text-foreground">{t('article.example')}</h2>
                <RichText text={f.pick(a.example)} />
              </section>
            )}
          </article>
          <Separator />
          <Feedback articleId={a.id} onTicket={openTicket} />
        </Card>
        <aside className="flex min-w-0 flex-col gap-4 lg:gap-6">
          {related.length > 0 && (
            <Card className="gap-2" data-tour="help-related">
              <CardTitle as="h2">{t('article.related')}</CardTitle>
              <ListRows>
                {related.map((r) => (
                  <ArticleRow key={r.id} article={r} />
                ))}
              </ListRows>
            </Card>
          )}
          <HelpBar title={t('article.helpBarTitle')} subtitle={t('article.helpBarBody')} onClick={openTicket} className="max-w-none" data-tour="help-bar" />
        </aside>
      </div>
      <TicketSheet form={data.ticketForm} />
    </div>
  )
}

/** «أفادتك المقالة؟» + Outline sm «إيه، أفادتني» / «لا» → thanks caption (+ «افتح تذكرة» after No). One vote per user. */
function Feedback({ articleId, onTicket }) {
  const { t } = useHelpFormat()
  const { feedback } = useHelpActions()
  const [voted, setVoted] = React.useState(null)
  const [pending, setPending] = React.useState(false)
  const vote = async (helpful) => {
    setPending(true)
    const ok = await feedback({ articleId, helpful })
    setPending(false)
    if (ok) setVoted(helpful)
  }
  if (voted != null) {
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1" role="status" data-tour="help-feedback">
        <Icon name="tick-circle" size={16} className="text-success" />
        <span className="type-caption text-muted-foreground">{t('article.feedbackThanks_proposed')}</span>
        {voted === false && (
          <Button variant="link" size="sm" onClick={onTicket} className="max-md:min-h-11" data-tour="help-feedback-ticket">
            {t('article.feedbackNoTicket_proposed')}
          </Button>
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-3" data-tour="help-feedback">
      <span className="type-label text-foreground">{t('article.feedbackQuestion')}</span>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => vote(true)}>
        {t('article.feedbackYes')}
      </Button>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => vote(false)} data-tour="help-feedback-no">
        {t('article.feedbackNo')}
      </Button>
    </div>
  )
}
