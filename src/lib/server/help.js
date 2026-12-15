import 'server-only'
import { readCollection, updateCollection } from './store'
import { getSession } from './session'
import { ActionError } from './http'
import { sendToAddressLocked } from './outbound'
import { businessNow } from './procurement'
import { nextTicketId } from '@/lib/domain/ids'
import { clockNow } from '@/lib/domain/clock'
import {
  ORDER_REF_COLLECTION, TICKET_CHANNELS, ticketSubject, validateTicket,
  faqAnswer, faqArticles, openTicketCount, popularChips, relatedFor, searchArticles, ticketLine, ticketRows, topicsWithCounts,
} from '@/lib/domain/help-view'

/**
 * Help reads (WAVE6_SCREEN_MAP §4). Plain serialisable data; copy and formatting happen in the components.
 * Topics and tickets are org-level (decision 66): every user sees all of them.
 */

async function base() {
  const [session, topics, articles, tickets, contact] = await Promise.all([
    getSession(),
    readCollection('helpTopics'),
    readCollection('articles'),
    readCollection('tickets'),
    readCollection('helpContact'),
  ])
  return { session, topics, articles, tickets, contact }
}

/** Display "now": the business day at settings.now (10:40), never before the newest ticket event (a ticket just sent). */
function displayNow(settings, tickets) {
  const now = clockNow(settings ?? {})
  const latest = tickets.flatMap((t) => [t.createdAt, t.lastReplyAt, t.closedAt]).filter((x) => x && x.slice(0, 10) === settings?.today)
  return latest.reduce((m, x) => (Date.parse(x) > Date.parse(m) ? x : m), now)
}

const topicLite = (tp) => ({ id: tp.id, title: tp.title })
const articleLite = (a) => ({ id: a.id, title: a.title, topicId: a.topicId })

/** What the ticket sheet needs anywhere it opens: the topics and the user's reply addresses (fallback org). */
function ticketForm({ session, topics }) {
  const { user, org } = session
  const mobile = user?.mobile ?? org?.mobile ?? null
  const email = user?.email ?? org?.purchasingEmail ?? null
  return { topics: topics.map(topicLite), details: { whatsapp: mobile, sms: mobile, email } }
}

function ticketsCard({ session, tickets }) {
  const now = displayNow(session.settings, tickets)
  return {
    open: openTicketCount(tickets),
    rows: ticketRows(tickets).map((t) => ({ id: t.id, subject: t.subject, status: t.status, line: ticketLine(t, now) })),
  }
}

/**
 * The help centre: topics (+count), popular chips, FAQ, contact, my tickets, and — when q is given — search results
 * (q '' = every article: the "See all questions" fallback). results: null | [{id, title, topicId}].
 */
export async function helpHome({ q = null, locale = 'ar' } = {}) {
  const b = await base()
  const query = typeof q === 'string' ? q.trim() : null
  const topicsById = Object.fromEntries(b.topics.map((tp) => [tp.id, tp]))
  return {
    q: query,
    topics: topicsWithCounts(b.topics, b.articles).map(({ id, title, description, icon, count }) => ({ id, title, description, icon, count })),
    popular: popularChips(b.articles).map(articleLite),
    faq: faqArticles(b.articles).map((a) => ({ ...articleLite(a), answer: faqAnswer(a) })),
    contact: b.contact,
    tickets: ticketsCard(b),
    results: query == null ? null : searchArticles(b.articles, query, locale).map((a) => ({ ...articleLite(a), topicTitle: topicsById[a.topicId]?.title ?? null })),
    ticketForm: ticketForm(b),
  }
}

/** One article with its topic, related articles and the user's vote. null when unknown. */
export async function helpArticle(id) {
  const b = await base()
  const article = b.articles.find((a) => a.id === id)
  if (!article) return null
  const feedback = await readCollection('articleFeedback')
  const vote = feedback.find((f) => f.articleId === id && f.userId === b.session.user?.id)
  return {
    article,
    topic: b.topics.find((tp) => tp.id === article.topicId) ?? null,
    related: relatedFor(article, b.articles).map(articleLite),
    vote: vote ? vote.helpful : null,
    ticketForm: ticketForm(b),
  }
}

/**
 * A topic page `_proposed` (Q18): the topic and its articles. 'all' → every topic with its articles ("See all questions").
 * null when unknown.
 */
export async function helpTopic(id) {
  const b = await base()
  const group = (tp) => ({ ...topicLite(tp), description: tp.description ?? null, icon: tp.icon, articles: b.articles.filter((a) => a.topicId === tp.id).map(articleLite) })
  if (id === 'all') return { all: true, groups: b.topics.map(group), ticketForm: ticketForm(b) }
  const topic = b.topics.find((tp) => tp.id === id)
  if (!topic) return null
  return { all: false, groups: [group(topic)], ticketForm: ticketForm(b) }
}

// ── writes (inside withStoreLock) ───────────────────────────────────────────────

/**
 * Open a support ticket (map §4.6, decision 66). body = {topicId|'other', orderRef?, description, attachments?, channels}.
 * Sends the confirmation first (never app-only: sendToAddressLocked on the chosen channels, template 'ticket-received');
 * when every channel is skipped → 409 ticketNotSent and nothing is written. Returns {ticket, sentVia, skipped}.
 */
export async function createTicketLocked(body, { user, org, branchId }) {
  const [topics, tickets] = await Promise.all([readCollection('helpTopics'), readCollection('tickets')])
  const res = validateTicket(body, { topicIds: topics.map((tp) => tp.id) })
  if (res.error) throw new ActionError(res.error)
  const v = res.value
  if (v.orderRef) {
    const rows = await readCollection(ORDER_REF_COLLECTION[v.orderRef.type])
    if (!rows.some((r) => String(r.id).toUpperCase() === v.orderRef.id)) throw new ActionError('orderRefInvalid', 404)
  }
  const id = nextTicketId(tickets)
  const { at } = await businessNow()
  const mobile = user?.mobile ?? org?.mobile ?? null
  const email = user?.email ?? org?.purchasingEmail ?? null
  const { sentVia, skipped } = await sendToAddressLocked({
    to: { whatsapp: mobile, sms: mobile, email }, channels: v.channels, template: 'ticket-received', params: { id }, ref: { type: 'ticket', id }, at,
  })
  if (!TICKET_CHANNELS.some((c) => sentVia[c])) throw new ActionError('ticketNotSent', 409)
  const subject = ticketSubject(v.description)
  const ticket = {
    id, subject: { ar: subject, en: subject }, topicId: v.topicId, orderRef: v.orderRef, description: v.description, attachments: v.attachments,
    channels: v.channels, sentVia, status: 'open', createdAt: at, lastReplyAt: null, byUserId: user?.id ?? null, branchId: branchId ?? null,
    channel: { whatsapp: v.channels.includes('whatsapp') || v.channels.includes('sms') ? mobile : null, email: v.channels.includes('email') ? email : null },
  }
  await updateCollection('tickets', (rows) => [...rows, ticket])
  return { ticket, sentVia, skipped }
}

/** One vote per user and article (decision 70): upsert {articleId, userId, helpful, at}. */
export async function voteArticleLocked({ articleId, helpful, userId }) {
  if (typeof helpful !== 'boolean') throw new ActionError('invalidBody')
  const articles = await readCollection('articles')
  if (typeof articleId !== 'string' || !articles.some((a) => a.id === articleId)) throw new ActionError('articleNotFound', 404)
  const { at } = await businessNow()
  const row = { articleId, userId, helpful, at }
  await updateCollection('articleFeedback', (rows) => [...rows.filter((f) => !(f.articleId === articleId && f.userId === userId)), row])
  return row
}
