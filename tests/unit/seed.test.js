import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { vat } from '@/lib/money'
import { shellCounts } from '@/lib/domain/counts'
import { poTotalWithVat } from '@/lib/domain/po-status'

const ROOT = path.resolve(import.meta.dirname, '../..')
const SEED = path.join(ROOT, 'data/seed')
const HEADER = '// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.'

const names = readdirSync(SEED).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))
const db = Object.fromEntries(names.map((n) => [n, JSON.parse(readFileSync(path.join(SEED, `${n}.json`), 'utf8'))]))
const arrays = Object.entries(db).filter(([, v]) => Array.isArray(v))
const ids = Object.fromEntries(arrays.map(([n, rows]) => [n, new Set(rows.map((r) => r.id))]))
const branches = new Set(db.org.branches.map((b) => b.id))
const today = db.settings.today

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
  it('no provider keeps a renamed real-company name', () => {
    const text = JSON.stringify(db.providers)
    for (const name of ['Al Dawaa', 'الدواء الأول', 'Hayat Pharma', 'حياة لتوزيع', 'Dar Al Shifa', 'دار الشفاء', 'Al Rayyan', 'الريان']) expect(text).not.toContain(name)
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
