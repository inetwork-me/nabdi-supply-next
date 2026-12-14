// FICTIONAL DEMO DATA for the Nabdi Supply prototype. Not real businesses, people, invoices or tax numbers.
// Org, branches, roles, users, settings.
import { t, TODAY, DT, addDays, vatNo, crNo, iban, account, phone } from '../lib.mjs'

// frame: Settings › Company 151:6349 / 147:60 · Payment 151:11895 · Branches 151:8501 / 147:2030
export const org = {
  id: 'org-rayhan',
  demo: true, // DATA_MODEL §3.17: fictional demo data
  name: t('Al Rayhan Medical Pharmacy', 'صيدلية الريحان الطبية'),
  shortName: t('Al Rayhan', 'صيدلية الريحان'),
  type: t('Pharmacy', 'صيدلية'),
  initials: t('AR', 'صر'), // Company avatar (Settings › Company, decision 69)
  logo: null, // data URL once uploaded (≤ 1 MB)
  cr: crNo(1), // placeholder (§3.17)
  vatNo: vatNo(1), // placeholder (§3.17)
  vatRatePct: 15,
  city: t('Riyadh', 'الرياض'),
  nationalAddress: 'RHNA3251',
  address: t('Al Nakheel, Riyadh 12382', 'حي النخيل، الرياض 12382'),
  mobile: phone(5, 7721),
  whatsapp: phone(5, 7721),
  purchasingEmail: 'purchasing@alrayhan-pharma.example',
  onNabdiSince: 1446,
  documents: { printLogo: true, hijriFirst: true },
  bank: {
    iban: iban(1),
    holder: t('Al Rayhan Medical Pharmacy', 'صيدلية الريحان الطبية'),
    account: account(1),
    payoutLabel: t(`Current account ${account(1)}`, `الحساب الجاري ${account(1)}`), // frame: Pay 123:21886
  },
  invoicePrefix: 'INV-1448-',
  nextInvoiceNo: '0319',
  paymentMethods: {
    bankTransfer: true,
    card: true,
    cardSettlementDays: 2,
    terms: true, // "Pay on terms" switch (decision 69); termsDays + termsLimit apply when on
    termsDays: 30,
    termsLimitHalalas: 2000000,
    pricesIncludeVat: false, // state not readable in the frame; all frame prices are before VAT
    eInvoiceQr: true,
  },
  creditAvailableHalalas: 4200000, // frame: Checkout 95:17162
  // Own delivery drivers for the Ship sheet (decision 51; fictional, placeholder phones).
  drivers: [
    { id: 'drv-fahad-a', name: { ar: 'فهد العنزي', en: 'Fahad Al Anazi' }, phone: '055 000 7781' },
    { id: 'drv-majed', name: { ar: 'ماجد الحربي', en: 'Majed Al Harbi' }, phone: '055 000 7782' },
    { id: 'drv-sultan', name: { ar: 'سلطان القرني', en: 'Sultan Al Qarni' }, phone: '055 000 7783' },
  ],
  branches: [
    {
      id: 'br-nakheel', name: t('Al Nakheel branch', 'فرع النخيل'), shortName: t('Al Nakheel', 'فرع النخيل'),
      area: t('Riyadh · Al Nakheel', 'الرياض · حي النخيل'), managerId: 'u-reem', isMain: true, status: 'main',
      buy: true, sell: true, modules: {},
    },
    {
      id: 'br-olaya', name: t('Al Olaya branch', 'فرع العليا'), shortName: t('Al Olaya', 'فرع العليا'),
      area: t('Riyadh · Al Olaya', 'الرياض · حي العليا'), managerId: 'u-majed', isMain: false, status: 'active',
      buy: true, sell: true, modules: {},
    },
    {
      id: 'br-malaz', name: t('Al Malaz branch', 'فرع الملز'), shortName: t('Al Malaz', 'فرع الملز'),
      area: t('Riyadh · Al Malaz', 'الرياض · حي الملز'), managerId: 'u-saad', isMain: false, status: 'buying-only',
      buy: true, sell: false, modules: { listings: false, 'sales-orders': false }, // 9 of 11 modules
    },
  ],
}

// frame: Settings › Users 151:10111 / 147:3136 (roles table)
export const roles = [
  { id: 'role-admin', name: t('Admin', 'مدير النظام'), permissions: t('Everything, incl. branches and users', 'كل الصلاحيات، ومعها الفروع والمستخدمين'), modules: '*', poLimitHalalas: 2000000 }, // Reem: «حدّك 20,000 ر.س للأمر» (Wave 3 map §4)
  {
    id: 'role-purchasing', name: t('Purchasing officer', 'مسؤول مشتريات'),
    permissions: t('RFQs and purchase orders up to SAR 20,000', 'طلبات التسعير وأوامر الشراء لحد 20,000 ر.س'),
    modules: ['dashboard', 'assistant', 'marketplace', 'rfq', 'compare', 'purchase-orders', 'receiving', 'stock', 'providers', 'notifications', 'help'],
    poLimitHalalas: 2000000,
  },
  {
    id: 'role-stock', name: t('Stock officer', 'مسؤول مخزون'),
    permissions: t('Receiving, returns and batches', 'الاستلام والمرتجعات والتشغيلات'),
    modules: ['dashboard', 'assistant', 'receiving', 'stock', 'purchase-orders', 'notifications', 'help'],
  },
  {
    id: 'role-sales', name: t('Sales officer', 'مسؤول مبيعات'),
    permissions: t('Listings and sales orders', 'العروض وطلبات البيع'),
    modules: ['dashboard', 'assistant', 'listings', 'sales-orders', 'stock', 'providers', 'notifications', 'help'],
  },
  {
    id: 'role-accountant', name: t('Accountant', 'محاسب'),
    permissions: t('Invoices, payments and reports', 'الفواتير والمدفوعات والتقارير'),
    modules: ['dashboard', 'invoices', 'reports', 'providers', 'purchase-orders', 'sales-orders', 'notifications', 'help'],
  },
]

const yesterday = addDays(TODAY, -1)
// frame: Users 151:10111 / 147:3136 (4 visible rows); the other 8 per DATA_MODEL §3.14
export const users = [
  { id: 'u-reem', name: t('Reem Al Otaibi', 'ريم العتيبي'), initials: t('RO', 'رع'), title: t('Purchasing lead', 'مديرة المشتريات'), roleId: 'role-admin', branchId: 'br-nakheel', branchIds: 'all', status: 'active', mobile: phone(5, 101), email: 'reem@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '09:12') },
  { id: 'u-saad', name: t('Saad Al Dosari', 'سعد الدوسري'), initials: t('SD', 'سد'), title: t('Storekeeper', 'أمين المستودع'), roleId: 'role-stock', branchId: 'br-nakheel', branchIds: ['br-nakheel', 'br-malaz'], status: 'active', mobile: phone(5, 102), email: 'saad@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '08:40') },
  { id: 'u-nouf', name: t('Nouf Al Qahtani', 'نوف القحطاني'), initials: t('NQ', 'نق'), title: t('Accountant', 'محاسبة'), roleId: 'role-accountant', branchId: 'br-nakheel', branchIds: 'all', status: 'active', mobile: phone(5, 103), email: 'nouf@alrayhan-pharma.example', lastSignInAt: DT(yesterday, '16:15') },
  { id: 'u-majed', name: t('Majed Al Harbi', 'ماجد الحربي'), initials: t('MH', 'مح'), title: t('Pharmacist', 'صيدلي'), roleId: 'role-sales', branchId: 'br-olaya', branchIds: ['br-olaya'], status: 'invited', mobile: phone(5, 104), email: 'majed@alrayhan-pharma.example', lastSignInAt: null, invitedAt: DT(addDays(TODAY, -2), '11:00'), inviteExpiresAt: DT(addDays(TODAY, 5), '11:00'), invitedBy: 'u-reem', inviteSentVia: { whatsapp: { at: DT(addDays(TODAY, -2), '11:00') }, sms: null, email: { at: DT(addDays(TODAY, -2), '11:00') }, printed: false } }, // decision 62: link valid 7 days
  { id: 'u-fahad-q', name: t('Fahad Al Qahtani', 'فهد القحطاني'), initials: t('FQ', 'فق'), title: t('Finance manager', 'مدير المالية'), roleId: 'role-accountant', branchId: 'br-nakheel', branchIds: 'all', status: 'active', mobile: phone(5, 105), email: 'fahad.q@alrayhan-pharma.example', lastSignInAt: DT(yesterday, '13:02') },
  { id: 'u-fahad-d', name: t('Fahad Al Dosari', 'فهد الدوسري'), initials: t('FD', 'فد'), title: t('Purchasing officer', 'مسؤول مشتريات'), roleId: 'role-purchasing', branchId: 'br-nakheel', branchIds: ['br-nakheel'], status: 'active', mobile: phone(5, 106), email: 'fahad.d@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '08:05') },
  { id: 'u-noura', name: t('Noura Al Harbi', 'نورة الحربي'), initials: t('NH', 'نح'), title: t('Stock officer', 'مسؤولة مخزون'), roleId: 'role-stock', branchId: 'br-nakheel', branchIds: ['br-nakheel'], status: 'active', mobile: phone(5, 107), email: 'noura@alrayhan-pharma.example', lastSignInAt: DT(yesterday, '17:48') },
  { id: 'u-turki', name: t('Turki Al Mutairi', 'تركي المطيري'), initials: t('TM', 'تم'), title: t('Purchasing officer', 'مسؤول مشتريات'), roleId: 'role-purchasing', branchId: 'br-olaya', branchIds: ['br-olaya'], status: 'active', mobile: phone(5, 108), email: 'turki@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '07:55') },
  { id: 'u-abdullah', name: t('Abdullah Al Ghamdi', 'عبدالله الغامدي'), initials: t('AG', 'عغ'), title: t('Purchasing officer', 'مسؤول مشتريات'), roleId: 'role-purchasing', branchId: 'br-malaz', branchIds: ['br-malaz'], status: 'active', mobile: phone(5, 109), email: 'abdullah@alrayhan-pharma.example', lastSignInAt: DT(addDays(TODAY, -2), '10:30') },
  { id: 'u-hessa', name: t('Hessa Al Zahrani', 'حصة الزهراني'), initials: t('HZ', 'حز'), title: t('Stock officer', 'مسؤولة مخزون'), roleId: 'role-stock', branchId: 'br-olaya', branchIds: ['br-olaya'], status: 'active', mobile: phone(5, 110), email: 'hessa@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '08:20') },
  { id: 'u-khalid', name: t('Khalid Al Subaie', 'خالد السبيعي'), initials: t('KS', 'خس'), title: t('Stock officer', 'مسؤول مخزون'), roleId: 'role-stock', branchId: 'br-olaya', branchIds: ['br-olaya'], status: 'active', mobile: phone(5, 111), email: 'khalid@alrayhan-pharma.example', lastSignInAt: DT(yesterday, '15:10') },
  { id: 'u-sara', name: t('Sara Al Rashid', 'سارة الراشد'), initials: t('SR', 'سر'), title: t('Sales officer', 'مسؤولة مبيعات'), roleId: 'role-sales', branchId: 'br-nakheel', branchIds: ['br-nakheel'], status: 'active', mobile: phone(5, 112), email: 'sara@alrayhan-pharma.example', lastSignInAt: DT(TODAY, '09:30') },
]

// frame: Thresholds 151:13463 · Notifications channels 161:7935
export const settings = {
  currentUserId: 'u-reem',
  currentBranchId: 'br-nakheel',
  today: TODAY,
  now: '10:40',
  thresholds: {
    targetCoverDays: 30,
    leadTimeDays: 3,
    safetyStockDays: 7,
    nearExpiryWindowDays: 90,
    minMarginPct: 8,
    maxNearExpiryDiscountPct: 25,
    autoApprovePoUnderHalalas: 2000000,
    approverUserId: 'u-reem', // step-1 approver for POs that are not auto-approved
    secondApproverUserId: 'u-fahad-q', // finance manager: second approval over the approver's limit
    soReplyHours: 4, // a new sales order waits this long for a reply (decision 49; no auto-cancel in v1)
    assistantDraftsListings: true,
    nearExpiryAlerts: { inApp: true, email: true, whatsapp: true },
  },
  // Org-level notification preferences (decision 65): types gate the outbound channels only; in-app shows everything.
  notifications: {
    types: { orders: true, stock: true, payments: true, assistant: true },
    inApp: true,
    whatsapp: { on: true, number: phone(5, 7721), urgentOnly: true },
    sms: { on: false, number: phone(5, 7721) },
    email: { on: true, address: 'purchasing@alrayhan-pharma.example', summary: 'daily', dailyAt: '08:00' },
    quietHours: { on: true, from: '22:00', to: '07:00' },
  },
  notificationsSweptOn: TODAY, // the daily sweep of derived notifications ran for the seed's today (decision 64)
}

