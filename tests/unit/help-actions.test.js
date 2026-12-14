// Help writes on a temp copy of the seed (tickets, feedback) and the route handlers' contracts (map §4.X).
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

vi.mock('server-only', () => ({}))
vi.mock('next/server', () => ({ connection: async () => {} }))

let store, help, ticketRoute, feedbackRoute
beforeEach(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-help-'))
  await fs.cp(path.join(process.cwd(), 'data', 'seed'), path.join(dir, 'data', 'seed'), { recursive: true })
  vi.resetModules()
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
  help = await import('@/lib/server/help')
  ticketRoute = await import('@/app/api/actions/help/ticket/route')
  feedbackRoute = await import('@/app/api/actions/help/feedback/route')
})
const read = (c) => store.readCollection(c)
const post = (route, body) => route.POST(new Request('http://x/api', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }))
const BODY = { topicId: 'topic-receiving', orderRef: 'po-1448-116', description: 'وصلتنا شحنة أمر الشراء ناقصة 2 كرتون شاش معقّم، وأبي أعرف كيف أسجّل النقص.', channels: ['whatsapp', 'email'] }

describe('POST help/ticket', () => {
  it('creates TCK-0143, sends on the chosen channels, stores the decision-66 fields', async () => {
    const res = await post(ticketRoute, { ...BODY, attachments: [{ name: 'box.jpg', size: 1200, type: 'image/jpeg' }] })
    const data = await res.json()
    expect(res.status).toBe(200)
    expect(data.ticket.id).toBe('TCK-0143')
    expect(data.sentVia.whatsapp).toBeTruthy()
    expect(data.sentVia.email).toBeTruthy()
    expect(data.sentVia.sms).toBeNull()
    const t = (await read('tickets')).find((x) => x.id === 'TCK-0143')
    expect(t).toMatchObject({
      status: 'open', topicId: 'topic-receiving', orderRef: { type: 'purchaseOrder', id: 'PO-1448-116' }, byUserId: 'u-reem', branchId: 'br-nakheel',
      channels: ['whatsapp', 'email'], attachments: [{ name: 'box.jpg', size: 1200, type: 'image/jpeg' }], lastReplyAt: null,
    })
    expect(t.subject.ar.endsWith('…')).toBe(true)
    expect(t.subject.ar).toBe(t.subject.en)
    // the next one is TCK-0144
    const again = await (await post(ticketRoute, { ...BODY, orderRef: null })).json()
    expect(again.ticket.id).toBe('TCK-0144')
  })
  it('rejects bad input with the contract codes and writes nothing', async () => {
    const cases = [
      [{ ...BODY, topicId: 'x' }, 400, 'topicNotFound'],
      [{ ...BODY, description: 'قصير' }, 400, 'descriptionInvalid'],
      [{ ...BODY, channels: [] }, 400, 'channelsInvalid'],
      [{ ...BODY, attachments: [1, 2, 3, 4].map((i) => ({ name: `${i}`, size: 1 })) }, 400, 'attachmentInvalid'],
      [{ ...BODY, orderRef: 'PO-1448-0212' }, 404, 'orderRefInvalid'],
    ]
    for (const [body, status, error] of cases) {
      const res = await post(ticketRoute, body)
      expect(res.status, error).toBe(status)
      expect((await res.json()).error).toBe(error)
    }
    expect((await read('tickets')).length).toBe(2)
  })
  it('invoices and RFQs resolve as order refs', async () => {
    const inv = (await read('invoices'))[0].id
    const a = await (await post(ticketRoute, { ...BODY, orderRef: inv.toLowerCase() })).json()
    expect(a.ticket.orderRef).toEqual({ type: 'invoice', id: inv })
    const b = await (await post(ticketRoute, { ...BODY, orderRef: 'RFQ-1448-058' })).json()
    expect(b.ticket.orderRef).toEqual({ type: 'rfq', id: 'RFQ-1448-058' })
  })
  it('409 ticketNotSent when no chosen channel has an address (never app-only)', async () => {
    await store.updateCollection('users', (rows) => rows.map((u) => (u.id === 'u-reem' ? { ...u, mobile: null, email: null } : u)))
    await store.updateCollection('org', (o) => ({ ...o, mobile: null, purchasingEmail: null }))
    const res = await post(ticketRoute, BODY)
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('ticketNotSent')
    expect((await read('tickets')).length).toBe(2)
  })
})

describe('POST help/feedback', () => {
  it('one vote per user and article (upsert)', async () => {
    expect((await (await post(feedbackRoute, { articleId: 'art-034', helpful: true })).json())).toMatchObject({ ok: true, helpful: true })
    await post(feedbackRoute, { articleId: 'art-034', helpful: false })
    const rows = await read('articleFeedback')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ articleId: 'art-034', userId: 'u-reem', helpful: false })
    const res = await post(feedbackRoute, { articleId: 'art-999', helpful: true })
    expect(res.status).toBe(404)
    expect((await res.json()).error).toBe('articleNotFound')
    expect((await post(feedbackRoute, { articleId: 'art-034', helpful: 'yes' })).status).toBe(400)
  })
})

describe('reads', () => {
  it('helpHome: search, chips, FAQ, tickets', async () => {
    const h = await help.helpHome({ locale: 'ar' })
    expect(h.results).toBeNull()
    expect(h.popular.map((a) => a.id)).toEqual(['art-017', 'art-031', 'art-043', 'art-002'])
    expect(h.tickets.open).toBe(1)
    expect(h.tickets.rows[0]).toMatchObject({ id: 'TCK-0142', line: { key: 'lastReply', when: { key: 'hours', values: { n: 2 } } } })
    expect(h.ticketForm.details).toEqual({ whatsapp: '055 000 0101', sms: '055 000 0101', email: 'reem@alrayhan-pharma.example' })
    expect((await help.helpHome({ q: 'تأمين طبي', locale: 'ar' })).results).toEqual([])
    expect((await help.helpHome({ q: '', locale: 'ar' })).results).toHaveLength(49)
  })
  it('helpArticle / helpTopic', async () => {
    const a = await help.helpArticle('art-034')
    expect(a.topic.id).toBe('topic-stock')
    expect(a.related.map((r) => r.id)).toEqual(['art-039', 'art-040', 'art-035', 'art-041'])
    expect(await help.helpArticle('nope')).toBeNull()
    expect((await help.helpTopic('topic-stock')).groups[0].articles).toHaveLength(11)
    expect((await help.helpTopic('all')).groups).toHaveLength(6)
    expect(await help.helpTopic('nope')).toBeNull()
  })
})
