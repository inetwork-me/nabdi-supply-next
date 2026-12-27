import { describe, it, expect } from 'vitest'
import {
  addQty, boughtBeforeRows, cartView, cheapestOffer, compareToLast, coverDays, dealRows, discountPct, earliestDate, filterCards, hijriMonthYear,
  lastBuyPrice, marketAdvice, marketApproverId, methodOfTerms, monthsLeft, offerHighlights, parseCategories, parsePoIds, productCards, sortCards,
  topReorder, validateBuyQty,
} from '@/lib/domain/market-view'

const today = '2026-12-10'
const gloves = { id: 'p-gl', code: 'NS-GLV-M100', aliases: ['NG-M-100'], name: { ar: 'قفازات نيتريل M', en: 'Nitrile gloves M' }, category: { ar: 'مستهلكات', en: 'Consumables' }, unit: { ar: 'علبة', en: 'box' }, avgDaily30: 42 }
const bp = { id: 'p-bp', code: 'NS-BP', aliases: [], name: { ar: 'جهاز ضغط', en: 'BP monitor' }, category: { ar: 'أجهزة', en: 'Devices' }, unit: { ar: 'جهاز', en: 'unit' }, avgDaily30: 1 }
const productsById = { [gloves.id]: gloves, [bp.id]: bp }
const providersById = { gulf: { id: 'gulf', name: { ar: 'مستودع الخليج', en: 'Gulf Medical Depot' }, rating: 4.6 }, waha: { id: 'waha', name: { ar: 'الواحة', en: 'Al Waha' }, rating: 4.7 } }
const offers = [
  { id: 'o1', providerId: 'gulf', productId: 'p-gl', priceHalalas: 2240, minQty: 50, available: 1200, deliveryDays: 2, expiry: '2028-04-10' },
  { id: 'o2', providerId: 'waha', productId: 'p-gl', priceHalalas: 2300, minQty: 10, available: 800, deliveryDays: 1, expiry: '2028-09-01' },
  { id: 'o3', providerId: 'waha', productId: 'p-gl', priceHalalas: 2100, minQty: 10, available: 5, deliveryDays: 3, expiry: '2027-01-01' }, // sold out (below min)
  { id: 'o4', providerId: 'gulf', productId: 'p-bp', priceHalalas: 14500, wasPriceHalalas: 18000, isDeal: true, minQty: 1, available: 60, deliveryDays: 4, expiry: '2027-04-10' },
]

describe('product cards', () => {
  const cards = productCards({ products: [gloves, bp], offers, providersById, statsById: { 'p-gl': { sold30d: 12400 } } })
  it('one card per product from live offers only', () => {
    const g = cards.find((c) => c.id === 'p-gl')
    expect(g).toMatchObject({ providerCount: 2, topRating: 4.7, minDeliveryDays: 1, available: 2000, minPriceHalalas: 2240, cheapestOfferId: 'o1', cheapestMinQty: 50, sold30d: 12400 })
  })
  it('filters by search (code alias, provider name), provider, category chips and delivery', () => {
    expect(filterCards(cards, { q: 'ng-m-100' }).map((c) => c.id)).toEqual(['p-gl'])
    expect(filterCards(cards, { q: 'gulf' })).toHaveLength(2)
    expect(filterCards(cards, { provider: 'waha' }).map((c) => c.id)).toEqual(['p-gl'])
    expect(filterCards(cards, { categories: ['Devices'] }).map((c) => c.id)).toEqual(['p-bp'])
    expect(filterCards(cards, { delivery: '2' }).map((c) => c.id)).toEqual(['p-gl'])
  })
  it('sorts short products first, then sold30d', () => {
    expect(sortCards(cards).map((c) => c.id)).toEqual(['p-gl', 'p-bp'])
    expect(sortCards(cards, { shortIds: ['p-bp'] }).map((c) => c.id)).toEqual(['p-bp', 'p-gl'])
  })
  it('parses the category list', () => {
    expect(parseCategories('Consumables, Devices')).toEqual(['Consumables', 'Devices'])
    expect(parseCategories('all')).toEqual([])
  })
})

describe('deals', () => {
  it('discount, months left and Hijri month/year', () => {
    expect(discountPct(1200, 960)).toBe(20)
    expect(discountPct(0, 960)).toBe(0)
    expect(monthsLeft('2027-03-23', today)).toBe(3)
    expect(hijriMonthYear('2026-12-14')).toBe('07/1448')
  })
  it('one row per live deal offer, expiry filter', () => {
    const rows = dealRows({ offers, productsById, providersById, today })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ offerId: 'o4', pct: 19, monthsLeft: 4 })
    expect(dealRows({ offers, productsById, providersById, today }, { expiry: '180' })).toHaveLength(0)
  })
})

describe('last buy price and bought before', () => {
  const pos = [
    { id: 'PO-1448-100', branchId: 'b1', providerId: 'gulf', status: 'delivered', createdAt: '2026-11-01T09:00:00+03:00', lines: [{ productId: 'p-gl', qty: 200, priceHalalas: 2400 }] },
    { id: 'PO-1448-110', branchId: 'b2', providerId: 'waha', status: 'approved', createdAt: '2026-12-01T09:00:00+03:00', lines: [{ productId: 'p-gl', qty: 100, priceHalalas: 2200 }] },
    { id: 'PO-1448-111', branchId: 'b1', providerId: 'waha', status: 'cancelled', createdAt: '2026-12-05T09:00:00+03:00', lines: [{ productId: 'p-gl', qty: 100, priceHalalas: 1000 }] },
  ]
  it("prefers the branch's own latest PO, skips cancelled", () => {
    expect(lastBuyPrice('p-gl', pos, { branchId: 'b1' })).toMatchObject({ priceHalalas: 2400, poId: 'PO-1448-100' })
    expect(lastBuyPrice('p-gl', pos, { branchId: 'b3' })).toMatchObject({ priceHalalas: 2200 })
    expect(lastBuyPrice('p-gl', pos, { before: '2026-11-01' })).toBeNull()
  })
  it('rows per product in the period with the price comparison', () => {
    const rows = boughtBeforeRows({ pos, offers, productsById, providersById, today }, { period: '90' })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ lastPoId: 'PO-1448-110', lastPriceHalalas: 2200, bestNowHalalas: 2240, compare: 'pricier' })
    expect(boughtBeforeRows({ pos, offers, productsById, providersById, today }, { period: '30' })[0].lastPoId).toBe('PO-1448-110')
    expect(compareToLast(2000, 2200)).toBe('cheaper')
    expect(compareToLast(2200, 2200)).toBe('same')
    expect(compareToLast(null, 2200)).toBe('unavailable')
  })
})

describe('offer highlights', () => {
  it('cheapest, longest shelf life, fastest, else in stock', () => {
    const live = offers.filter((o) => o.productId === 'p-gl' && o.id !== 'o3')
    const extra = { id: 'o5', providerId: 'x', productId: 'p-gl', priceHalalas: 2500, minQty: 1, available: 10, deliveryDays: 5, expiry: '2027-02-01' }
    expect(offerHighlights([...live, extra])).toEqual({ o1: 'cheapest', o2: 'longestShelfLife', o5: 'inStock' })
    expect(cheapestOffer(offers).id).toBe('o1')
  })
})

describe('cart view', () => {
  const cart = { lines: [{ offerId: 'o1', qty: 200 }, { offerId: 'o2', qty: 50 }, { offerId: 'o4', qty: 2 }] }
  const v = cartView({ cart, offers, productsById, providersById, today })
  it('groups by provider, bigger subtotal first, VAT per provider', () => {
    expect(v.groups.map((g) => g.providerId)).toEqual(['gulf', 'waha'])
    expect(v.groups[0]).toMatchObject({ netHalalas: 448000 + 29000, maxDeliveryDays: 4, minDeliveryDays: 2, deliverDate: '2026-12-14' })
    expect(v.netHalalas).toBe(477000 + 115000)
    expect(v.vatHalalas).toBe(71550 + 17250)
    expect(v.totalHalalas).toBe(v.netHalalas + v.vatHalalas)
    expect(v).toMatchObject({ lineCount: 3, productCount: 2, providerCount: 2, hasGone: false })
    expect(earliestDate(v.groups, today)).toBe('2026-12-12')
  })
  it('flags lines whose offer sold out', () => {
    const gone = cartView({ cart: { lines: [{ offerId: 'o3', qty: 10 }] }, offers, productsById, providersById, today })
    expect(gone.hasGone).toBe(true)
    expect(gone.groups[0].lines[0].gone).toBe(true)
  })
  it('add-to-cart qty adds the minimum to what is there, capped at available', () => {
    expect(addQty(cart, offers[0])).toBe(250)
    expect(addQty({ lines: [] }, offers[0])).toBe(50)
    expect(addQty({ lines: [{ offerId: 'o1', qty: 1190 }] }, offers[0])).toBe(1200)
  })
})

describe('buy card and advice', () => {
  it('validates the quantity', () => {
    expect(validateBuyQty('', offers[0]).error).toBe('required')
    expect(validateBuyQty('20', offers[0]).error).toBe('belowMin')
    expect(validateBuyQty('5000', offers[0]).error).toBe('aboveAvailable')
    expect(validateBuyQty('200', offers[0])).toEqual({ qty: 200 })
  })
  it('cover days and the advice date / saving', () => {
    expect(coverDays(380, 42)).toBe(9)
    expect(coverDays(10, 0)).toBeNull()
    expect(marketAdvice({ qty: 200, stock: 380, avgDaily: 42, safetyDays: 7, today, cheapestHalalas: 2240, lastHalalas: 2400 })).toEqual({ qty: 200, untilDate: '2026-12-16', savingHalalas: 32000 })
    expect(marketAdvice({ qty: 200, stock: 0, avgDaily: 42, today, cheapestHalalas: 2240, lastHalalas: 2000 }).savingHalalas).toBeNull()
  })
  it('top reorder card of the branch', () => {
    const recs = [
      { id: 'a', type: 'reorder', status: 'open', branchId: 'b1', effect: { profitHalalas: 100 } },
      { id: 'b', type: 'reorder', status: 'open', branchId: 'b1', effect: { profitHalalas: 500 } },
      { id: 'c', type: 'list', status: 'open', branchId: 'b1', effect: { profitHalalas: 900 } },
      { id: 'd', type: 'reorder', status: 'open', branchId: 'b2', effect: { profitHalalas: 900 } },
    ]
    expect(topReorder(recs, 'b1').id).toBe('b')
    expect(topReorder(recs, 'b9')).toBeNull()
  })
})

describe('approval and placed', () => {
  it('the creator never approves: step-1 approver ordering → second approver', () => {
    const th = { approverUserId: 'u-reem', secondApproverUserId: 'u-fahad-q' }
    expect(marketApproverId(th, 'u-reem')).toBe('u-fahad-q')
    expect(marketApproverId(th, 'u-turki')).toBe('u-reem')
  })
  it('payment terms and ?pos= parsing', () => {
    expect(methodOfTerms('net-30')).toBe('terms-30')
    expect(methodOfTerms('card')).toBe('card')
    expect(parsePoIds('PO-1448-128,PO-1448-129,PO-1448-128,<x>')).toEqual(['PO-1448-128', 'PO-1448-129'])
  })
})

describe('product image (v1.6)', () => {
  const img = { id: 'img-1', name: 'gloves-m.webp', type: 'image/webp', size: 48000, width: 600, height: 600 }
  const withImg = { ...gloves, image: img }
  const byId = { [withImg.id]: withImg, [bp.id]: bp }
  it('cards, deals and bought-before rows read the image from the product (null → placeholder)', () => {
    const cards = productCards({ products: [withImg, bp], offers, providersById })
    expect(cards.find((c) => c.id === 'p-gl').image).toEqual(img)
    expect(cards.find((c) => c.id === 'p-bp').image).toBeNull()
    expect(dealRows({ offers, productsById: byId, providersById, today })[0].image).toBeNull()
    expect(dealRows({ offers, productsById: { ...byId, [bp.id]: { ...bp, image: img } }, providersById, today })[0].image).toEqual(img)
    const pos = [{ id: 'PO-1', branchId: 'b1', providerId: 'gulf', status: 'delivered', createdAt: '2026-11-20T09:00:00+03:00', lines: [{ productId: 'p-gl', qty: 100, priceHalalas: 2400 }] }]
    const rows = boughtBeforeRows({ pos, offers, productsById: byId, providersById, today }, { period: '365' })
    expect(rows.find((r) => r.productId === 'p-gl').image).toEqual(img)
  })
  it('offers never carry their own copy of the image', () => {
    expect(offers.every((o) => !('image' in o))).toBe(true)
  })
})
