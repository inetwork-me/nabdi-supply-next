// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// periodStats: closed months Muharram … Jumada II 1448 per branch, for the 6-month charts and the P&L (Reports 134:25266).
// These months are stored complete (they include the seeded documents of those months); Rajab is always derived.
// Totals: sales 52,380 · cost 44,910 (gross profit 7,470) · purchases 68,940 · expiry losses 1,860 (3 batches).
import { sar } from '../lib.mjs'

const MONTHS = ['1448-01', '1448-02', '1448-03', '1448-04', '1448-05', '1448-06']
const SALES = [7600, 7900, 8300, 8900, 9700, 9980] // Σ 52,380
const PURCHASES = [10200, 10800, 11300, 11900, 12100, 12640] // Σ 68,940
const COGS_TOTAL = 44910
const EXPIRY = { // Reports › Expiry losses 134:27935 (written-off batches)
  '1448-02': { 'br-olaya': 420 }, // latex gloves M B-2510-0412, 30 × 14.00
  '1448-04': { 'br-nakheel': 980 }, // saline B-2511-0090, 40 × 24.50
  '1448-05': { 'br-nakheel': 460 }, // sterilisation bags B-2512-0130, 20 × 23.00
}
const SALES_SPLIT = { 'br-nakheel': 0.6, 'br-olaya': 0.4, 'br-malaz': 0 } // Al Malaz doesn't sell
const BUY_SPLIT = { 'br-nakheel': 0.5, 'br-olaya': 0.3, 'br-malaz': 0.2 }
const GROWTH = 0.042 // stock value +4.2% over the period

/** Split `total` halalas across keys by weights; the last key takes the rounding rest. */
function split(total, weights) {
  const keys = Object.keys(weights)
  let left = total
  return Object.fromEntries(keys.map((k, i) => {
    const v = i === keys.length - 1 ? left : Math.round(total * weights[k])
    left -= v
    return [k, v]
  }))
}

export function buildPeriodStats({ stockTargets }) {
  // cost of goods: same 85.7% ratio every month, rest on the last month so the 6 months tie to 44,910
  const salesTotal = SALES.reduce((s, v) => s + v, 0)
  let cogsLeft = sar(COGS_TOTAL)
  const cogs = SALES.map((s, i) => {
    const v = i === SALES.length - 1 ? cogsLeft : Math.round(sar(COGS_TOTAL) * (s / salesTotal))
    cogsLeft -= v
    return v
  })
  const rows = []
  MONTHS.forEach((month, i) => {
    const sales = split(sar(SALES[i]), SALES_SPLIT)
    const cost = split(cogs[i], SALES_SPLIT)
    const buys = split(sar(PURCHASES[i]), BUY_SPLIT)
    const factor = 1 / (1 + GROWTH * ((MONTHS.length - 1 - i) / (MONTHS.length - 1)))
    for (const branchId of Object.keys(SALES_SPLIT)) {
      rows.push({
        id: `${month}-${branchId}`, month, branchId,
        salesHalalas: sales[branchId], cogsHalalas: cost[branchId], purchasesHalalas: buys[branchId], feesHalalas: 0,
        expiryLossHalalas: sar(EXPIRY[month]?.[branchId] ?? 0),
        stockValueHalalas: Math.round(stockTargets[branchId] * factor),
      })
    }
  })
  return rows
}
