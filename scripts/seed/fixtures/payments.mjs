// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Payments in (from buyers) and out (to providers). Amount = the invoice total unless stated (filled in by the build).
// Every other paid invoice gets a generated payment, numbered around these (build/history.mjs).
import { HT, DT, TODAY } from '../lib.mjs'

const pay = (id, invoiceId, direction, method, at, ref) => ({ id, invoiceId, direction, method, at, ref })

// frame: Invoices › Payments 123:12112
export const payments = [
  // decision 6.41: Al Nukhba's transfer for INV-1448-0312 lands today 05:35 (notification ntf-006 at 05:40), so INV-0312 is paid today
  pay('PAY-1448-0141', 'INV-1448-0312', 'in', 'bank-transfer', DT(TODAY, '05:35'), 'TRX-55017'),
  pay('PAY-1448-0138', 'INV-1448-0305', 'in', 'mada', HT(22, 6, '13:40'), 'MADA-88310'),
  pay('PAY-1448-0136', 'RM-3318', 'out', 'bank-transfer', HT(20, 6, '11:05'), 'TRX-54980'),
  pay('PAY-1448-0131', 'INV-1448-0288', 'in', 'bank-transfer', HT(16, 6, '09:30'), 'TRX-54902'),
]
