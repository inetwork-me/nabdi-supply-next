import { isIncomingOpen } from '@/lib/domain/rfq'
import { unreadCount } from '@/lib/domain/notifications'

/**
 * Sidebar count badges (Badge primary soft). Each count comes from its collection; hidden modules get none.
 * readCollection is injected so this stays testable.
 */
export async function shellCounts({ readCollection, hiddenModules = [], today, branchId, user = null, role }) {
  const hidden = new Set(hiddenModules)
  const safe = async (name) => {
    try { const r = await readCollection(name); return Array.isArray(r) ? r : [] } catch { return [] }
  }
  const [recs, rfqs, sos, notes] = await Promise.all([safe('recommendations'), safe('rfqs'), safe('salesOrders'), safe('notifications')])
  const counts = {
    // "+6 new today": open recommendations created on the app's today
    assistant: recs.filter((r) => r.status === 'open' && (!today || String(r.createdAt ?? '').slice(0, 10) === today)).length,
    rfq: rfqs.filter((r) => r.direction === 'incoming' && isIncomingOpen(r, today)).length,
    // new sales orders of the branch in view (no branchId → all, e.g. in tests)
    'sales-orders': sos.filter((s) => s.status === 'new' && (!branchId || s.branchId === branchId)).length,
    // unread for this user, among the rows their role and branches may see (decision 63)
    notifications: unreadCount(notes, { user, role }),
  }
  for (const k of Object.keys(counts)) if (hidden.has(k) || !counts[k]) delete counts[k]
  return counts
}
