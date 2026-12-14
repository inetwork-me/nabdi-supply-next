import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { vat } from '@/lib/money'
import { shellCounts } from '@/lib/domain/counts'
import { poTotalWithVat } from '@/lib/domain/po-status'
import { recommend } from '@/lib/domain/assistant'

const ROOT = path.resolve(import.meta.dirname, '../..')
const SEED = path.join(ROOT, 'data/seed')
const HEADER = '// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.'

const names = readdirSync(SEED).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))
const db = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(path.join(SEED, `${n}.json`), 'utf8'))]))
const arrays = Object.entries(db).filter(([, v]) => Array.isArray(v))
const ids = Object.fromEntries(arrays.map(([n, rows]) => [n, new Set(rows.map((r) => r.id))]))
const branches = new Set(db.org.branches.map((b) => b.id))
const today = db.settings.today
const now = `${today}T${db.settings.now}:00+03:00`
const batchById = new Map(db.batches.map((b) => [b.id, b]))
const daysTo = (iso) => Math.round((Date.parse(iso) - Date.parse(today)) / 86400000)
const HOLDING = ['active', 'paused']

/** Walk every value: fn(key, value, pathParts, collection). */
function walk(fn) {
  for (const [name, data] of Object.entries(db)) {
    const visit = (v, keys) => {
      if (Array.isArray(v)) v.forEach((x, i) => visit(x, [...keys, i]))
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { fn(k, x, [...keys, k], name); visit(x, [...keys, k]) }
    }
    visit(data, [])
  }
}

const REF = {
  purchaseOrder: 'purchaseOrders', salesOrder: 'salesOrders', batch: 'batches', payment: 'payments', recommendation: 'recommendations',
  rfqOffer: 'rfqOffers', invoice: 'invoices', product: 'products', receipt: 'receipts', return: 'returns', stockDoc: 'stockDocs', rfq: 'rfqs',
}
const FIELD = {
  productId: 'products', batchId: 'batches', batchIds: 'batches', providerId: 'providers', buyerProviderId: 'providers', counterpartyId: 'providers',
  partyId: 'providers', invitedProviderIds: 'providers', userId: 'users', byUserId: 'users', decidedBy: 'users', managerId: 'users', currentUserId: 'users',
  roleId: 'roles', poId: 'purchaseOrders', rfqId: 'rfqs', soId: 'salesOrders', invoiceId: 'invoices', grnId: 'receipts', receiptIds: 'receipts',
  awardedOfferId: 'rfqOffers', myOfferId: 'rfqOffers', offerId: 'marketOffers', topicId: 'helpTopics', articleIds: 'articles',
  recommendationId: 'recommendations', relatedIds: 'articles', invitedBy: 'users',
}
const BRANCH_FIELDS = ['branchId', 'fromBranchId', 'deliveryBranchId', 'currentBranchId']

describe('seed: identity and references', () => {
  it('ids are unique in every collection', () => {
    for (const [name, rows] of arrays) {
      const seen = new Set()
      const key = name === 'marketStats' ? 'productId' : 'id' // marketStats: one row per product
      for (const r of rows) {
        expect(r[key], `${name} row without ${key}`).toBeTruthy()
        expect(seen.has(r[key]), `${name} duplicate ${r[key]}`).toBe(false)
        seen.add(r[key])
      }
    }
  })

  it('every reference resolves', () => {
    const bad = []
    walk((k, v, keys, name) => {
      if (v == null) return
      if ((k === 'ref' || k === 'orderRef') && typeof v === 'object' && v.type) {
        if (!ids[REF[v.type]]?.has(v.id)) bad.push(`${name}.${keys.join('.')} → ${v.type} ${v.id}`)
        return
      }
      if (BRANCH_FIELDS.includes(k)) { if (!branches.has(v)) bad.push(`${name}.${keys.join('.')} → branch ${v}`); return }
      if (k === 'branchIds' && v !== 'all') { for (const b of v) if (!branches.has(b)) bad.push(`${name}.${keys.join('.')} → branch ${b}`); return }
      if (k === 'createdBy') { if (!['user', 'assistant'].includes(v) && !ids.users.has(v)) bad.push(`${name}.${keys.join('.')} → user ${v}`); return }
      const target = FIELD[k]
      if (!target) return
      for (const x of Array.isArray(v) ? v : [v]) {
        if (name === 'rfqOffers' && k === 'providerId' && x === 'org') continue
        if (!ids[target]?.has(x)) bad.push(`${name}.${keys.join('.')} → ${target} ${x}`)
      }
    })
    expect(bad).toEqual([])
  })

  it('ISO dates are valid', () => {
    const bad = []
    walk((k, v, keys, name) => {
      if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(v)) return
      const ok = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}\+03:00)?$/.test(v) && !Number.isNaN(Date.parse(v))
        && new Date(`${v.slice(0, 10)}T12:00:00Z`).toISOString().slice(0, 10) === v.slice(0, 10)
      if (!ok) bad.push(`${name}.${keys.join('.')} = ${v}`)
    })
    expect(bad).toEqual([])
  })

  it('money fields are integer halalas', () => {
    const bad = []
    walk((k, v, keys, name) => {
      if (!(k.endsWith('Halalas') || ['cost', 'price', 'total', 'amount', 'subtotal', 'vat'].includes(k))) return
      if (v != null && !Number.isInteger(v)) bad.push(`${name}.${keys.join('.')} = ${v}`)
    })
    expect(bad).toEqual([])
  })
})

describe('seed: stock', () => {
  const live = db.batches.filter((b) => b.qtyOnHand > 0 && b.status !== 'written-off')
  it('48 products and 126 batches in stock across 3 branches', () => {
    expect(db.products).toHaveLength(48)
    expect(live).toHaveLength(126)
    expect(new Set(live.map((b) => b.branchId))).toEqual(branches)
  })
  it('branch stock value at cost hits 612,000 / 438,000 / 234,000 within ±0.5%', () => {
    const targets = { 'br-nakheel': 61200000, 'br-olaya': 43800000, 'br-malaz': 23400000 }
    for (const [br, target] of Object.entries(targets)) {
      const v = live.filter((b) => b.branchId === br).reduce((s, b) => s + b.qtyOnHand * b.costHalalas, 0)
      expect(Math.abs(v - target) / target, br).toBeLessThanOrEqual(0.005)
    }
  })
  it('reservations never exceed what is on hand', () => {
    for (const b of db.batches) expect(b.qtyReserved, b.id).toBeLessThanOrEqual(b.qtyOnHand)
  })
})

describe('seed: sidebar counts (DATA_MODEL §4)', () => {
  it('assistant 6, rfq 3, sales-orders 2, notifications 5', async () => {
    const counts = await shellCounts({ readCollection: async (n) => db[n], today })
    expect(counts).toEqual({ assistant: 6, rfq: 3, 'sales-orders': 2, notifications: 5 })
  })
  it('18 open recommendations, each notification points at a real record', () => {
    expect(db.recommendations.filter((r) => r.status === 'open')).toHaveLength(18)
    expect(db.notifications).toHaveLength(9)
    for (const n of db.notifications) expect(ids[REF[n.ref.type]].has(n.ref.id), n.id).toBe(true)
  })
})

describe('seed: totals', () => {
  const inv = new Map(db.invoices.map((i) => [i.id, i]))
  it('PO-1448-125 = 8,452.50 = purchase invoice WH-INV-20931', () => {
    const po = db.purchaseOrders.find((p) => p.id === 'PO-1448-125')
    expect(poTotalWithVat(po)).toBe(845250)
    expect(inv.get('WH-INV-20931').total).toBe(845250)
    expect(po.invoiceId).toBe('WH-INV-20931')
  })
  it('every invoice: subtotal + vat = total, VAT via money.js (VAT-inclusive invoices: total × 15/115)', () => {
    for (const i of db.invoices) {
      expect(i.subtotal + i.vat, i.id).toBe(i.total)
      if (i.pricesIncludeVat) expect(i.vat, i.id).toBe(Math.round((i.total * 15) / 115))
      else expect(i.vat, i.id).toBe(vat(i.subtotal))
      expect(i.subtotal + (i.pricesIncludeVat ? i.vat : 0), i.id).toBe(i.lines.reduce((s, l) => s + l.qty * l.priceHalalas, 0))
    }
  })
  it('every payment matches its invoice total', () => {
    for (const p of db.payments) expect(p.amount, p.id).toBe(inv.get(p.invoiceId).total)
  })
})

describe('seed: fictional demo data (DATA_MODEL §3.17)', () => {
  it('org is flagged as demo', () => {
    expect(db.org.demo).toBe(true)
  })
  it('VAT, CR, IBAN and account numbers are placeholders', () => {
    const bad = []
    walk((k, v, keys, name) => {
      if (typeof v !== 'string') return
      const at = `${name}.${keys.join('.')} = ${v}`
      if (k === 'vatNo' && !/^3000000000000\d{2}$/.test(v)) bad.push(at)
      if (k === 'cr' && !/^10000000\d{2}$/.test(v)) bad.push(at)
      if (k === 'iban' && !/^SA00 0000 0000 0000 0000 00\d{2}$/.test(v)) bad.push(at)
      // anywhere in any text: no other 15-digit VAT-like, 10-digit CR-like or IBAN-like number
      for (const m of v.match(/\b3\d{14}\b/g) ?? []) if (!/^3000000000000\d{2}$/.test(m)) bad.push(at)
      for (const m of v.match(/\b10\d{8}\b/g) ?? []) if (!/^10000000\d{2}$/.test(m)) bad.push(at)
      for (const m of v.match(/SA\d{2}[\d ]{18,}/g) ?? []) if (!/^SA00 0000 0000 0000 0000 00\d{2}/.test(m)) bad.push(at)
      for (const m of v.match(/····\d{4}/g) ?? []) if (!/^····00\d{2}$/.test(m)) bad.push(at)
    })
    expect(bad).toEqual([])
  })
  it('phones use the 05x 000 xxxx range and emails .example domains', () => {
    const bad = []
    walk((k, v, keys, name) => {
      if (typeof v !== 'string') return
      if ((['phone', 'mobile', 'whatsapp'].includes(k) || (k === 'number' && keys.includes('whatsapp'))) && !/^05\d 000 \d{4}$/.test(v) && v !== '920 000 000') bad.push(`${name}.${keys.join('.')} = ${v}`)
      if (/email/i.test(k) && !/@[\w.-]+\.example$/.test(v)) bad.push(`${name}.${keys.join('.')} = ${v}`)
    })
    expect(bad).toEqual([])
  })
  it('no collection keeps a renamed real-company name (DATA_MODEL §6 rename mapping)', () => {
    const old = [
      'Al Dawaa', 'الدواء الأول', 'Hayat Pharma', 'حياة لتوزيع', 'Dar Al Shifa', 'دار الشفاء', 'Al Rayyan', 'الريان',
      'Al Salama General Hospital', 'مستشفى السلامة', 'First Care', 'الرعاية الأولى', 'Al Faisaliah', 'الفيصلية',
      'prv-al-salama', 'prv-first-care', 'prv-al-faisaliah',
    ]
    for (const [name, data] of Object.entries(db)) {
      const text = JSON.stringify(data)
      for (const o of old) expect(text.includes(o), `${name} contains "${o}"`).toBe(false)
    }
  })
  it('every seed script starts with the demo header', () => {
    const files = []
    const scan = (dir) => {
      for (const f of readdirSync(dir)) {
        const p = path.join(dir, f)
        if (statSync(p).isDirectory()) scan(p)
        else if (f.endsWith('.mjs')) files.push(p)
      }
    }
    scan(path.join(ROOT, 'scripts/seed'))
    expect(files.length).toBeGreaterThan(10)
    for (const f of files) expect(readFileSync(f, 'utf8').split(/\r?\n/)[0], f).toBe(HEADER)
  })
})

describe('seed: listings agree with stock', () => {
  const free = new Map(db.batches.map((b) => [b.id, Math.max(0, b.qtyOnHand - b.qtyReserved)]))
  const fefo = (a, b) => (a.expiry ?? '9999').localeCompare(b.expiry ?? '9999') || a.id.localeCompare(b.id)
  it('Σ qtyListed of active and paused listings fits in the free qty of their batches (FEFO)', () => {
    const room = new Map(free)
    for (const l of db.listings.filter((x) => HOLDING.includes(x.status))) {
      let left = l.qtyListed
      for (const b of l.batchIds.map((id) => batchById.get(id)).sort(fefo)) {
        const take = Math.min(left, room.get(b.id))
        room.set(b.id, room.get(b.id) - take)
        left -= take
      }
      expect(left, `${l.id} lists ${l.qtyListed}`).toBe(0)
    }
  })
  it("each listing's batches belong to its product and branch", () => {
    for (const l of db.listings) {
      for (const id of l.batchIds) {
        const b = batchById.get(id)
        expect([b.productId, b.branchId], `${l.id} → ${id}`).toEqual([l.productId, l.branchId])
      }
    }
  })
  it('assistant drafts point at their open recommendation (same product, qty and price)', () => {
    const recs = new Map(db.recommendations.map((r) => [r.id, r]))
    for (const l of db.listings.filter((x) => x.recommendationId)) {
      const r = recs.get(l.recommendationId)
      expect([l.status, l.createdBy, r.status, r.productId, r.action.qty, r.action.priceHalalas], l.id)
        .toEqual(['draft', 'assistant', 'open', l.productId, l.qtyListed, l.priceHalalas])
    }
  })
})

describe('seed: batch status (DATA_MODEL §6 status precedence)', () => {
  const onActive = new Set(db.listings.filter((l) => l.status === 'active').flatMap((l) => l.batchIds))
  const live = db.batches.filter((b) => b.qtyOnHand > 0 && b.status !== 'written-off')
  it('expired exactly when the expiry has passed', () => {
    for (const b of live) expect(b.status === 'expired', b.id).toBe(b.expiry != null && b.expiry < today)
  })
  it('near-expiry batches expire within the near-expiry window', () => {
    for (const b of live.filter((x) => x.status === 'near-expiry')) expect(daysTo(b.expiry), b.id).toBeLessThanOrEqual(db.settings.thresholds.nearExpiryWindowDays)
  })
  it('listed exactly when on an active listing (near-expiry within 45 days and expired take priority)', () => {
    for (const b of live) {
      if (b.status === 'listed') expect(onActive.has(b.id), b.id).toBe(true)
      if (onActive.has(b.id) && b.status !== 'expired') expect(b.status, b.id).toBe(b.expiry && daysTo(b.expiry) <= 45 ? 'near-expiry' : 'listed')
    }
  })
  it('qty-0 batches are sold out or written off', () => {
    for (const b of db.batches.filter((x) => x.qtyOnHand === 0)) expect(['sold-out', 'written-off'], b.id).toContain(b.status)
  })
})

describe('seed: open recommendations agree with their own math', () => {
  const open = db.recommendations.filter((r) => r.status === 'open')
  const p = (r, key) => r.why.find((w) => w.key === key)?.params
  it('why params match action / effect (qty, price, profit)', () => {
    for (const r of open) {
      const at = (k) => p(r, k)
      const b = r.batchId ? batchById.get(r.batchId) : null
      const msg = (k) => `${r.id} ${k}`
      if (r.inputs.qty != null) expect(r.inputs.qty, msg('inputs.qty')).toBe(r.action.qty)
      if (at('roundedToCarton')) expect(at('roundedToCarton').qty, msg('roundedToCarton')).toBe(r.action.qty)
      if (at('lastBuyPrice')) expect(at('lastBuyPrice'), msg('lastBuyPrice')).toEqual({ priceHalalas: r.action.priceHalalas, costHalalas: r.action.costHalalas })
      if (r.type === 'reorder' && r.action.priceHalalas != null) {
        expect(r.action.costHalalas, msg('cost')).toBe(r.action.qty * r.action.priceHalalas)
        if (r.inputs.lastBuyPriceHalalas !== undefined) expect(r.inputs.lastBuyPriceHalalas, msg('inputs.lastBuyPrice')).toBe(r.action.priceHalalas)
      }
      if (at('fefoFirst')) expect(at('fefoFirst'), msg('fefoFirst')).toEqual({ batchId: r.batchId, expiry: b.expiry ?? null })
      if (at('expiresIn')) expect(at('expiresIn'), msg('expiresIn')).toEqual({ batchId: r.batchId, days: daysTo(b.expiry), expiry: b.expiry })
      if (r.type === 'list') {
        const picks = r.inputs.picks
        expect(picks.reduce((s, x) => s + x.qty, 0), msg('picks qty')).toBe(r.action.qty)
        for (const x of picks) expect(x.profitHalalas, msg(`pick ${x.batchId}`)).toBe(x.qty * (r.action.priceHalalas - batchById.get(x.batchId).costHalalas))
        expect(picks.reduce((s, x) => s + x.profitHalalas, 0), msg('profit')).toBe(r.effect.profitHalalas)
        expect([r.inputs.priceHalalas, r.inputs.profitHalalas, at('priceBand').priceHalalas], msg('price')).toEqual([r.action.priceHalalas, r.effect.profitHalalas, r.action.priceHalalas])
      }
      if (r.type === 'drop-price' || r.type === 'sell-first') {
        expect(r.effect.profitHalalas, msg('profit')).toBe(r.action.qty * (r.action.priceHalalas - b.costHalalas))
        const pace = at('paceBeforeExpiry')
        expect(pace.sellable + pace.leftover, msg('pace')).toBe(r.action.qty)
        if (r.effect.lossIfUnsoldHalalas != null) {
          expect(r.effect.lossIfUnsoldHalalas, msg('loss')).toBe((r.type === 'drop-price' ? r.action.qty : pace.leftover) * b.costHalalas)
        }
      }
      if (r.type === 'drop-price') {
        expect(at('discount'), msg('discount')).toMatchObject({ discountPct: r.action.discountPct, fromHalalas: b.priceHalalas, toHalalas: r.action.priceHalalas })
        expect(r.action.priceHalalas, msg('new price')).toBe(Math.round(b.priceHalalas * (1 - r.action.discountPct / 100)))
        expect(at('ifSoldVsNot'), msg('ifSoldVsNot')).toEqual({ ifSoldHalalas: r.effect.profitHalalas, ifNotSoldHalalas: -r.effect.lossIfUnsoldHalalas })
        const side = at('aboveCost') ?? at('underCost')
        expect(side.byHalalas, msg('cost gap')).toBe(Math.abs(r.action.priceHalalas - b.costHalalas))
        expect([r.inputs.discountPct, r.inputs.newPriceHalalas, r.inputs.ifSoldHalalas], msg('inputs')).toEqual([r.action.discountPct, r.action.priceHalalas, r.effect.profitHalalas])
      }
      if (r.type === 'write-off') expect(r.action.costHalalas, msg('write-off')).toBe(r.action.qty * b.costHalalas)
    }
  })
  it('generated drop-price history uses qty × (new price − cost)', () => {
    for (const r of db.recommendations.filter((x) => x.status !== 'open' && x.type === 'drop-price' && x.inputs && x.action.priceHalalas != null)) {
      const b = batchById.get(r.batchId)
      expect(r.effect.profitHalalas, r.id).toBe(r.action.qty * (r.action.priceHalalas - b.costHalalas))
    }
  })
  it('the engine on the seed state reproduces rec #1 exactly: list 380 swabs at 17.50, +2,090', () => {
    const market = Object.fromEntries(db.marketStats.map((m) => [m.productId, { sold: m.sold30d, available: m.available, medianHalalas: m.medianHalalas }]))
    const recs = recommend({
      products: db.products.filter((x) => x.id === 'prd-swabs'), batches: db.batches, market, thresholds: db.settings.thresholds, today,
      listings: db.listings, sellableBranchIds: ['br-nakheel', 'br-olaya'],
    })
    const list = recs.find((r) => r.type === 'list')
    expect(list.inputs).toMatchObject({ stock: 610, targetQty: 180, safetyQty: 42, surplus: 388 })
    expect([list.action.qty, list.action.priceHalalas, list.effect.profitHalalas, list.batchId, list.confidence]).toEqual([380, 1750, 209000, 'B-2611-0290', 'high'])
    expect(list.inputs.picks.map((x) => [x.batchId, x.qty])).toEqual([['B-2611-0290', 250], ['B-2611-0457', 130]])
    const stored = db.recommendations.find((r) => r.id === 'rec-065')
    expect([stored.action, stored.effect, stored.why, stored.inputs]).toEqual([list.action, list.effect, list.why, list.inputs])
  })
})

describe('seed: notifications follow their events', () => {
  const find = (type, id) => db[REF[type]].find((r) => r.id === id)
  const eventAt = (n) => {
    const r = find(n.ref.type, n.ref.id)
    switch (n.ref.type) {
      case 'purchaseOrder': return n.kind === 'po-shipped' ? r.shippedAt : r.createdAt
      case 'salesOrder': case 'recommendation': return r.createdAt
      case 'batch': return r.receivedAt
      case 'payment': return r.at
      case 'rfqOffer': return r.receivedAt
      case 'invoice': return n.kind === 'invoice-overdue' ? r.dueAt : r.issuedAt
      default: return null // product: no event date
    }
  }
  it("each notification's at is ≥ its event and ≤ now", () => {
    for (const n of db.notifications) {
      expect(n.at <= now, `${n.id} after now`).toBe(true)
      const at = eventAt(n)
      if (at) expect(Date.parse(n.at) >= Date.parse(at.length === 10 ? `${at}T00:00:00+03:00` : at), `${n.id} before ${n.ref.id} (${at})`).toBe(true)
    }
  })
  it('payment notifications carry the payment amount and its invoice', () => {
    for (const n of db.notifications.filter((x) => x.kind === 'payment-received')) {
      const pay = find('payment', n.ref.id)
      expect([n.params.invoiceId, n.params.amountHalalas], n.id).toEqual([pay.invoiceId, pay.amount])
    }
  })
})
