'use client'

// Help centre blocks (map §4.1–§4.4, §4.7): page top, search card, topic cards, FAQ, contact, my tickets, results and
// no results. DS parts only (Card, Input Group, Filter Chip, Accordion, ListRow, Badge, Empty, Button).
import * as React from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { FilterChip } from '@/components/nabdi/filter-chip'
import { PageHeader } from '@/components/nabdi/page-header'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { TICKET_STATUS, paragraphs, telNumber, waNumber } from '@/lib/domain/help-view'
import { useHelpFormat, useTicketOverlay } from './use-help'

export const articleHref = (id) => `/help/articles/${encodeURIComponent(id)}`
export const topicHref = (id) => `/help/topics/${encodeURIComponent(id)}`

/** Compact page top: sr-only «المساعدة», actions-only row with one Primary `ticket` «افتح تذكرة» → ?ticket=1. */
export function HelpPageTop({ title, topic }) {
  const { t } = useHelpFormat()
  const overlay = useTicketOverlay()
  const open = () => overlay.open({ topic })
  return (
    <PageHeader
      title={title ?? t('title')}
      primary={{ label: t('actions.openTicket'), icon: 'ticket', onClick: open, tour: 'help-open-ticket' }}
    />
  )
}

/** Markdown-lite text → <p> with <strong>. */
export function RichText({ text, className }) {
  return paragraphs(text).map((segs, i) => (
    <p key={i} className={className}>
      {segs.map((s, j) => (s.bold ? <strong key={j} className="font-semibold text-foreground">{s.text}</strong> : <React.Fragment key={j}>{s.text}</React.Fragment>))}
    </p>
  ))
}

/** «وش تبي تعرف؟» card: search (GET → /help?q=) + popular chips → their articles. */
export function SearchCard({ q, popular = [] }) {
  const f = useHelpFormat()
  const { t } = f
  const router = useRouter()
  const [text, setText] = React.useState(q ?? '')
  const [seen, setSeen] = React.useState(q ?? '')
  if ((q ?? '') !== seen) {
    setSeen(q ?? '')
    setText(q ?? '')
  }
  const submit = (e) => {
    e.preventDefault()
    const v = text.trim()
    router.push(v ? `/help?q=${encodeURIComponent(v)}` : '/help')
  }
  const clear = () => {
    setText('')
    router.push('/help')
  }
  return (
    <Card className="gap-4">
      <h2 className="type-h4 text-foreground">{t('search.title')}</h2>
      <form role="search" onSubmit={submit} action="/help">
        <InputGroup>
          <InputGroupInput
            type="search" name="q" data-tour="help-search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('search.placeholder')}
            aria-label={t('search.label_proposed')} enterKeyHint="search" className="[&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label={t('actions.clearSearch_proposed')} onClick={clear} data-tour="help-search-clear" className="max-md:size-11">
                <Icon name="nabdi-x" size={14} />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </form>
      {popular.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" data-tour="help-popular">
          <span className="type-caption text-muted-foreground">{t('search.popular')}</span>
          {popular.map((a) => (
            <FilterChip key={a.id} onSelectedChange={() => router.push(articleHref(a.id))} aria-pressed={undefined}>
              {f.pick(a.title)}
            </FilterChip>
          ))}
        </div>
      )}
    </Card>
  )
}

/** «تصفّح حسب الموضوع»: 3 per row at 1440, 2 at 768; each card is a link; equal heights, count pinned to the bottom. */
export function TopicGrid({ topics = [] }) {
  const f = useHelpFormat()
  const { t } = f
  return (
    <section aria-labelledby="help-topics" className="flex flex-col gap-4" data-tour="help-topics">
      <h2 id="help-topics" className="type-h4 text-foreground">{t('topics.title')}</h2>
      <ul className="grid items-stretch gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-3">
        {topics.map((tp) => (
          <li key={tp.id} className="flex">
            <Link
              href={topicHref(tp.id)}
              className="group/topic flex w-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Card className="h-full w-full gap-3 transition-colors group-hover/topic:border-primary/40">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
                  <Icon name={tp.icon} size={20} />
                </span>
                <h3 className="type-title text-foreground">{f.pick(tp.title)}</h3>
                {tp.description && <p className="type-body-sm text-muted-foreground">{f.pick(tp.description)}</p>}
                <span className="mt-auto pt-2 type-caption text-primary">{t('topics.count', { count: tp.count })}</span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** «أكثر الأسئلة»: Accordion (first open), each answer = the article lead + «اقرأ المقالة كاملة»; «شوف كل الأسئلة» pinned. */
export function FaqCard({ faq = [] }) {
  const f = useHelpFormat()
  const { t } = f
  return (
    <Card className="h-full gap-4" data-tour="help-faq">
      <CardHeader>
        <CardTitle as="h2">{t('faq.title')}</CardTitle>
        <CardDescription>{t('faq.description')}</CardDescription>
      </CardHeader>
      {faq.length > 0 && (
        <Accordion type="single" collapsible defaultValue={faq[0].id}>
          {faq.map((a) => (
            <AccordionItem key={a.id} value={a.id}>
              <AccordionTrigger>{f.pick(a.title)}</AccordionTrigger>
              <AccordionContent className="flex flex-col items-start gap-2">
                <RichText text={f.pick(a.answer)} />
                <Button variant="link" size="sm" asChild className="max-md:min-h-11" data-tour="help-faq-read">
                  <Link href={articleHref(a.id)}>{t('actions.readArticle_proposed')}</Link>
                </Button>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
      <div className="mt-auto pt-2">
        <Button variant="outline" asChild data-tour="help-all-questions">
          <Link href="/help/topics/all">{t('actions.seeAllQuestions')}</Link>
        </Button>
      </div>
    </Card>
  )
}

/** «كلّم فريق نبضي»: hours, WhatsApp / Phone / Email rows (Outline sm at the end), Primary «افتح تذكرة دعم». */
export function ContactCard({ contact }) {
  const f = useHelpFormat()
  const { t } = f
  const overlay = useTicketOverlay()
  if (!contact) return null
  const rowBtn = (href, label, aria) => (
    <Button variant="outline" size="sm" asChild className="max-md:h-11">
      <a href={href} aria-label={aria} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>
    </Button>
  )
  return (
    <Card className="gap-4" data-tour="help-contact">
      <CardHeader>
        <CardTitle as="h2">{t('contact.title')}</CardTitle>
        <CardDescription>{f.hours(contact.hours)}</CardDescription>
      </CardHeader>
      <ListRows>
        <ListRow
          key="wa" icon="whatsapp" title={t('contact.whatsapp')}
          meta={t('contact.whatsappDetail', { number: f.ltr(contact.whatsapp), min: contact.repliesWithinMin })}
          trailing={rowBtn(`https://wa.me/${waNumber(contact.whatsapp)}`, t('contact.messageUs'), `${t('contact.messageUs')} · ${t('contact.whatsapp')}`)}
        />
        <ListRow
          key="call" icon="call" title={t('contact.phone')} meta={<bdi dir="ltr">{contact.phone}</bdi>}
          trailing={rowBtn(`tel:${telNumber(contact.phone)}`, t('contact.call'), `${t('contact.call')} · ${contact.phone}`)}
        />
        <ListRow
          key="mail" icon="sms" title={t('contact.email')} meta={<bdi dir="ltr" className="break-all">{contact.email}</bdi>}
          trailing={rowBtn(`mailto:${contact.email}`, t('contact.send'), `${t('contact.send')} · ${t('contact.email')}`)}
        />
      </ListRows>
      <Button className="w-full max-md:h-11" onClick={() => overlay.open()} data-tour="help-contact-ticket">
        <Icon name="ticket" size={16} />
        {t('actions.openSupportTicket')}
      </Button>
    </Card>
  )
}

/** «تذاكري»: open count, up to 3 rows (ticket icon · subject · «TCK-… · آخر رد …» · status badge). Rows aren't links (Q20). */
export function TicketsCard({ tickets }) {
  const f = useHelpFormat()
  const { t } = f
  if (!tickets) return null
  return (
    <Card className="gap-4" data-tour="help-tickets">
      <CardHeader>
        <CardTitle as="h2">{t('tickets.title')}</CardTitle>
        <CardDescription>{t('tickets.open', { count: tickets.open })}</CardDescription>
      </CardHeader>
      {tickets.rows.length === 0 ? (
        <p className="type-body-sm text-muted-foreground">{t('tickets.empty_proposed')}</p>
      ) : (
        <ListRows>
          {tickets.rows.map((r) => {
            const s = TICKET_STATUS[r.status] ?? TICKET_STATUS.open
            return (
              <ListRow
                key={r.id} icon="ticket" title={f.pick(r.subject)} meta={f.ticketLine(r)} data-ticket={r.id}
                trailing={<Badge variant={s.variant} tone="solid">{t(`tickets.status.${s.key}`)}</Badge>}
              />
            )
          })}
        </ListRows>
      )}
    </Card>
  )
}

/** Search hits `_proposed`: «{count} نتيجة لـ «q»» + ListRows (document-text · title · topic) → the article. q '' = all. */
export function ResultsCard({ q, results = [] }) {
  const f = useHelpFormat()
  const { t } = f
  return (
    <Card className="gap-4" data-tour="help-results">
      <h2 className="type-title text-foreground">{q ? t('search.resultsTitle_proposed', { count: results.length, q }) : t('search.allTitle_proposed')}</h2>
      <ListRows>
        {results.map((a) => (
          <ArticleRow key={a.id} article={a} meta={a.topicTitle ? f.pick(a.topicTitle) : null} />
        ))}
      </ListRows>
    </Card>
  )
}

/** A ListRow that is a link to the article (document-text icon). */
export function ArticleRow({ article, meta }) {
  const f = useHelpFormat()
  return (
    <Link href={articleHref(article.id)} className="block rounded-lg outline-none transition-colors hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <ListRow icon="document-text" title={f.pick(article.title)} meta={meta} className={cn('px-1')} />
    </Link>
  )
}

/** No results (159:7686): Empty `message-question` + Primary «افتح تذكرة دعم». */
export function NoResultsCard({ q }) {
  const { t } = useHelpFormat()
  const overlay = useTicketOverlay()
  return (
    <Card className="min-h-[346px] items-center justify-center" data-tour="help-results">
      <Empty
        icon="message-question"
        title={t('search.noResultsTitle', { q })}
        description={t('search.noResultsBody')}
        className="max-w-[560px]"
        action={<Button onClick={() => overlay.open()} data-tour="help-no-results-ticket">{t('actions.openSupportTicket')}</Button>}
      />
    </Card>
  )
}
