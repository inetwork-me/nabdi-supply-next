// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Stock documents that movements point at: write-offs (WO), transfers (TR) and count adjustments (ADJ).
// Movement rows themselves are derived in the build from receipts, orders, returns and these documents.
import { t, HT, DT, TODAY } from '../lib.mjs'

const N = 'br-nakheel'
const O = 'br-olaya'

// write-offs carry reasonKey (the Stock dialog's key) so Reports can tell expiry from other losses (decision 58)
const doc = (id, type, branchId, at, byUserId, reason, lines, f = {}) => ({ id, type, branchId, at, byUserId, reason, ...(type === 'write-off' ? { reasonKey: 'expired' } : {}), lines, ...f })
const EXPIRED = t('Expired', 'منتهية')

// frame: Stock › Movements 43:20038 / 36:2163 · Write-off 43:27926 · Reports › Expiry losses 134:27935
export const stockDocs = [
  // decision 6.3: WO-1448-012 writes off its own gauze batch B-2605-0109; B-2605-0117 stays expired (still to write off)
  doc('WO-1448-012', 'write-off', N, DT(TODAY, '09:15'), 'u-saad', EXPIRED, [{ productId: 'prd-gauze', batchId: 'B-2605-0109', qty: 40 }]),
  doc('WO-1448-010', 'write-off', N, HT(18, 6, '09:00'), 'u-saad', EXPIRED, [{ productId: 'prd-latex-s', batchId: 'B-2605-0112', qty: 30 }]),
  doc('WO-1448-008', 'write-off', N, HT(9, 5, '09:00'), 'u-noura', EXPIRED, [{ productId: 'prd-steri-bags', batchId: 'B-2512-0130', qty: 20 }]),
  doc('WO-1448-006', 'write-off', N, HT(28, 4, '09:00'), 'u-saad', EXPIRED, [{ productId: 'prd-saline-500', batchId: 'B-2511-0090', qty: 40 }]),
  doc('WO-1448-003', 'write-off', O, HT(14, 2, '09:00'), 'u-hessa', EXPIRED, [{ productId: 'prd-latex-m', batchId: 'B-2510-0412', qty: 30 }]),
  doc('TR-1448-006', 'transfer', O, HT(28, 6, '11:30'), 'u-hessa', t('Transfer from Al Nakheel', 'تحويل من فرع النخيل'), [{ productId: 'prd-saline-500', batchId: 'B-2610-0402', qty: 60 }], { fromBranchId: N }),
  doc('ADJ-1448-021', 'adjust', N, HT(28, 6, '08:45'), 'u-saad', t('Monthly count', 'الجرد الشهري'), [{ productId: 'prd-syringes-5', batchId: 'B-2612-0115', qty: -2 }]),
]
