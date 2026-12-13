/**
 * Every Dashboard target in one place (cross-page links are "not wired" in Figma; map §2 proposals + lead decisions).
 * Modules not built yet get a query the module can honour later; the route itself exists today.
 */
export const LINKS = {
  newRfq: '/rfq?new=1',
  uploadShortage: '/rfq?new=1&from=upload',
  repeatOrder: '/purchase-orders?tab=completed',
  listProduct: '/listings?sheet=new',
  assistant: '/assistant',
  rec: (id, action = 'math') => `/assistant?rec=${encodeURIComponent(id)}&action=${action}`,
  stock: '/stock',
  nearExpiry: '/stock/near-expiry',
  batch: (id) => `/stock/batches?q=${encodeURIComponent(id)}`,
  product: (id) => `/stock/products/${encodeURIComponent(id)}`,
  addStock: '/stock?sheet=add-batch',
  uploadExcel: '/stock?upload=1',
  listings: '/listings',
  reports: '/reports',
  rfq: '/rfq',
  rfqFromReorder: '/rfq?new=1&from=reorder',
  incoming: '/rfq?tab=incoming',
  sendOffer: (id) => `/rfq?tab=incoming&rfq=${encodeURIComponent(id)}&sheet=offer`,
  compare: (id) => `/compare?rfq=${encodeURIComponent(id)}`,
  purchaseOrders: '/purchase-orders',
  po: (id) => `/purchase-orders?po=${encodeURIComponent(id)}`,
  receive: (id) => `/receiving?po=${encodeURIComponent(id)}`,
  ret: (id) => `/receiving?tab=returns&ret=${encodeURIComponent(id)}`,
  salesOrders: '/sales-orders',
  so: (id) => `/sales-orders?so=${encodeURIComponent(id)}`,
  soInProgress: '/sales-orders?tab=in-progress',
}
