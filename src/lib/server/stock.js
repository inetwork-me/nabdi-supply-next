import 'server-only'
import { cache } from 'react'
import { readCollection } from './store'
import { summarizeProducts, describeBatches } from '@/lib/domain/stock'

/**
 * Shared stock state (Dashboard, Stock, Smart assistant). One read per request (React cache).
 * Returns { today, thresholds, org, products: summarizeProducts rows, batches: describeBatches rows, listings, productsById }.
 */
export const getStockState = cache(async ({ branchId } = {}) => {
  const [products, batches, listings, settings, org] = await Promise.all([
    readCollection('products'), readCollection('batches'), readCollection('listings'), readCollection('settings'), readCollection('org'),
  ])
  const today = settings.today
  const thresholds = settings.thresholds ?? {}
  const scopedBatches = branchId ? batches.filter((b) => b.branchId === branchId) : batches
  const rows = summarizeProducts({ products, batches, listings, today, thresholds, branchId })
  return {
    today, thresholds, org, listings,
    products: rows,
    batches: describeBatches({ batches: scopedBatches, listings, today }),
    productsById: Object.fromEntries(products.map((p) => [p.id, p])),
    branchesById: Object.fromEntries((org.branches ?? []).map((b) => [b.id, b])),
  }
})
