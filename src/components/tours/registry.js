/*
 * Every guided tour, in nav order (v1.2). Each module owns its list in `src/components/tours/flows/<module>.js` (one file
 * per module, so builders work in parallel). See docs/tours.md.
 */
import { DASHBOARD_TOURS } from './flows/dashboard'
import { STOCK_TOURS } from './flows/stock'
import { ASSISTANT_TOURS } from './flows/assistant'
import { RFQ_TOURS } from './flows/rfq'
import { COMPARE_TOURS } from './flows/compare'
import { PURCHASE_ORDERS_TOURS } from './flows/purchase-orders'
import { RECEIVING_TOURS } from './flows/receiving'
import { MARKETPLACE_TOURS } from './flows/marketplace'
import { LISTINGS_TOURS } from './flows/listings'
import { SALES_ORDERS_TOURS } from './flows/sales-orders'
import { INVOICES_TOURS } from './flows/invoices'
import { REPORTS_TOURS } from './flows/reports'
import { PROVIDERS_TOURS } from './flows/providers'
import { SETTINGS_TOURS } from './flows/settings'
import { NOTIFICATIONS_TOURS } from './flows/notifications'
import { HELP_TOURS } from './flows/help'

export const TOURS = [
  ...DASHBOARD_TOURS,
  ...STOCK_TOURS,
  ...ASSISTANT_TOURS,
  ...RFQ_TOURS,
  ...COMPARE_TOURS,
  ...PURCHASE_ORDERS_TOURS,
  ...RECEIVING_TOURS,
  ...MARKETPLACE_TOURS,
  ...LISTINGS_TOURS,
  ...SALES_ORDERS_TOURS,
  ...INVOICES_TOURS,
  ...REPORTS_TOURS,
  ...PROVIDERS_TOURS,
  ...SETTINGS_TOURS,
  ...NOTIFICATIONS_TOURS,
  ...HELP_TOURS,
]

export const tourById = (id) => TOURS.find((t) => t.id === id)
