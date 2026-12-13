// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Generated filler for the market side: directory providers, more offers and deals, market stats, more listings.
import { t, sar, addDays, TODAY, prng, vatNo, crNo, phone, pad } from '../lib.mjs'

const CITIES = [
  t('Riyadh', 'الرياض'), t('Jeddah', 'جدة'), t('Dammam', 'الدمام'), t('Makkah', 'مكة'), t('Madinah', 'المدينة'),
  t('Al Khobar', 'الخبر'), t('Abha', 'أبها'), t('Tabuk', 'تبوك'), t('Al Qassim', 'القصيم'),
]
const DIRECTORY = [
  ['al-fajr', 'Al Fajr Medical Supplies', 'الفجر للمستلزمات الطبية'], ['al-wadi', 'Al Wadi Medical Est.', 'مؤسسة الوادي الطبية'],
  ['al-bayan', 'Al Bayan Medical Depot', 'مستودع البيان الطبي'], ['al-nahda', 'Al Nahda Supplies Co.', 'شركة النهضة للمستلزمات'],
  ['al-saqr', 'Al Saqr Medical Trading', 'الصقر للتجارة الطبية'], ['al-qamar', 'Al Qamar Medical Depot', 'مستودع القمر الطبي'],
  ['al-zahra', 'Al Zahra Clinic Supplies', 'الزهراء لمستلزمات العيادات'], ['al-ufuq', 'Al Ufuq Medical Est.', 'مؤسسة الأفق الطبية'],
  ['al-muntaza', 'Al Muntaza Medical Co.', 'شركة المنتزه الطبية'], ['al-diyar', 'Al Diyar Medical Supplies', 'الديار للمستلزمات الطبية'],
  ['al-shuruq', 'Al Shuruq Medical Depot', 'مستودع الشروق الطبي'], ['al-sahra', 'Al Sahra Medical Est.', 'مؤسسة الصحراء الطبية'],
  ['al-marwa', 'Al Marwa Medical Supplies', 'المروة للمستلزمات الطبية'], ['al-burj', 'Al Burj Medical Depot', 'مستودع البرج الطبي'],
  ['al-rimal', 'Al Rimal Medical Trading', 'الرمال للتجارة الطبية'], ['al-nakhla', 'Al Nakhla Care Supplies', 'النخلة لمستلزمات الرعاية'],
]

export function directoryProviders() {
  const rnd = prng(0xd1ec7019)
  return DIRECTORY.map(([slug, en, ar], i) => {
    const rating = Math.round((3.9 + rnd.next() * 1) * 10) / 10
    return {
      id: `prv-${slug}`, name: t(en, ar), type: t('Medical supplies', 'مستلزمات طبية'), city: CITIES[i % CITIES.length], relations: ['directory'],
      status: rnd.chance(0.85) ? 'verified' : 'in-review', verified: true, rating, ratingsCount: rnd.int(12, 240), deliveryDays: rnd.int(1, 5),
      coversMyProducts: rnd.int(2, 16), cr: crNo(50 + i), vatNo: vatNo(50 + i), generated: true,
      contact: { name: t('Sales desk', 'مكتب المبيعات'), title: t('Sales', 'المبيعات'), phone: phone(4, 5000 + i), email: `sales@${slug}-medical.example`, whatsapp: phone(4, 5000 + i) },
    }
  })
}

const SELLERS = ['prv-gulf', 'prv-al-waha', 'prv-nova', 'prv-al-manar', 'prv-al-rawabi', 'prv-al-safwa', 'prv-al-reef', 'prv-al-nukhba', 'prv-al-shifa']

/** 1–3 offers for every catalogue product without a hand-written offer, plus 30 near-expiry deals (36 in all). */
export function moreOffers({ products, handOffers }) {
  const rnd = prng(0x0ff3e5)
  const covered = new Set(handOffers.map((o) => o.productId))
  const out = []
  let seq = 1
  const id = () => `off-gen-${pad(seq++, 3)}`
  for (const p of products) {
    const [, price] = p.gen ?? [null, null]
    if (covered.has(p.id) || !price) continue
    const pool = [...SELLERS]
    const sellers = Array.from({ length: rnd.int(1, 3) }, () => pool.splice(rnd.int(0, pool.length - 1), 1)[0])
    for (const s of sellers) {
      out.push({
        id: id(), providerId: s, productId: p.id, batchNo: null, expiry: addDays(TODAY, rnd.int(240, 720)),
        priceHalalas: sar(Math.round(price * (0.82 + rnd.next() * 0.2) * 20) / 20), wasPriceHalalas: null, isDeal: false,
        minQty: 10, available: rnd.int(5, 60) * 10, deliveryDays: rnd.int(1, 5), generated: true,
      })
    }
  }
  const dealable = products.filter((p) => p.gen)
  for (let i = 0; i < 30; i++) {
    const p = dealable[rnd.int(0, dealable.length - 1)]
    const was = Math.round(p.gen[1] * 0.9 * 20) / 20
    const off = [15, 20, 25, 30, 35][rnd.int(0, 4)]
    out.push({
      id: id(), providerId: SELLERS[rnd.int(0, SELLERS.length - 1)], productId: p.id, batchNo: null, expiry: addDays(TODAY, rnd.int(45, 150)),
      priceHalalas: sar(Math.round(was * (1 - off / 100) * 20) / 20), wasPriceHalalas: sar(was), isDeal: true,
      minQty: 10, available: rnd.int(5, 40) * 10, deliveryDays: rnd.int(1, 4), generated: true,
    })
  }
  return out
}

/** Market-wide stats for products the hand-written list doesn't cover (used by the assistant engine). */
export function moreMarketStats({ products, handStats }) {
  const have = new Set(handStats.map((s) => s.productId))
  return products.filter((p) => !have.has(p.id) && p.gen && p.avgDaily30 > 0).map((p) => {
    const sold30d = Math.round(p.avgDaily30 * 30 * 25)
    return { productId: p.id, sold30d, available: Math.round(sold30d * 0.55), medianHalalas: sar(Math.round(p.gen[1] * 1.04 * 20) / 20), generated: true }
  })
}

/** 14 active listings (the hand-written Figma ones are assistant drafts, decision 6.35) and 18 more ended (22 ended). */
export function moreListings({ batches, products }) {
  const rnd = prng(0x115717)
  const byProduct = new Map(products.map((p) => [p.id, p]))
  const out = []
  let seq = 15
  const id = () => `lst-${pad(seq++, 3)}`
  const base = (b, qty, f) => ({
    id: id(), productId: b.productId, batchIds: [b.id], branchId: b.branchId, qtyListed: qty, priceHalalas: b.priceHalalas,
    minPriceHalalas: Math.round(b.costHalalas * 1.08), minOrderQty: 10, deliveryDays: 2, isDeal: false, wasPriceHalalas: null, channel: 'nabdi',
    pauseReason: null, endReason: null, pausedAt: null, endedAt: null, createdBy: 'user', recommendationId: null, generated: true, ...f,
  })
  // gloves M: Stock shows B-2610-0156 / B-2611-0412 as "Listed"; History row 1 listed 200 from B-2612-0077
  const gl = batches.filter((b) => ['B-2610-0156', 'B-2611-0412'].includes(b.id))
  out.push({ ...base(gl[0], 200, { // decision 6.36: 200 still on offer (rec-079 lists 280 more)
    status: 'active', startedAt: '2026-11-20T10:00:00+03:00', lastEventAt: '2026-12-09T13:05:00+03:00', soldQty: 120, views: 530 }), batchIds: gl.map((b) => b.id) })
  const olaya = batches.find((b) => b.id === 'B-2612-0077')
  out.push(base(olaya, 200, { status: 'active', startedAt: '2026-12-09T11:20:00+03:00', lastEventAt: '2026-12-09T11:20:00+03:00', soldQty: 0, views: 34, createdBy: 'assistant' }))
  const live = batches.filter((b) => b.generated && b.branchId !== 'br-malaz' && b.qtyOnHand > 40 && b.status === 'in-stock')
  for (let i = 0; i < 12; i++) {
    const b = live.splice(rnd.int(0, live.length - 1), 1)[0]
    const qty = Math.min(b.qtyOnHand, rnd.int(2, 12) * 10)
    out.push(base(b, qty, { status: 'active', startedAt: `${addDays(TODAY, -rnd.int(3, 40))}T10:00:00+03:00`, lastEventAt: `${addDays(TODAY, -rnd.int(0, 3))}T12:00:00+03:00`, soldQty: rnd.int(0, Math.floor(qty / 2)), views: rnd.int(20, 400) }))
    b.status = 'listed'
  }
  const pool = batches.filter((b) => b.branchId !== 'br-malaz' && b.priceHalalas && byProduct.get(b.productId))
  for (let i = 0; i < 18; i++) {
    const b = pool[rnd.int(0, pool.length - 1)]
    const qty = rnd.int(2, 15) * 10
    const reason = rnd.chance(0.75) ? 'sold-out' : 'removed'
    const start = addDays(TODAY, -rnd.int(40, 170))
    const end = addDays(start, rnd.int(5, 30))
    out.push(base(b, qty, {
      status: 'ended', endReason: reason, startedAt: `${start}T10:00:00+03:00`, endedAt: `${end}T18:00:00+03:00`, lastEventAt: `${end}T18:00:00+03:00`,
      soldQty: reason === 'sold-out' ? qty : rnd.int(0, qty - 10), views: rnd.int(40, 500),
    }))
  }
  return out
}
