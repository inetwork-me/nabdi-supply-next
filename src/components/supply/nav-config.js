// Supply navigation: 7 groups × 16 modules (Supply Sidebar 5:2757 / Rail 5:3821; WAVE0 map §3.1).
// The Sidebar and the Rail are built ONLY from this list. Each item has a `module` key so a branch or role can
// hide it (hiddenModules) — a hidden module simply isn't rendered; an empty group disappears with it.
// Labels word-for-word from the Supply file (EN sidebar shows "RFQs").

export const NAV_GROUPS = [
  {
    key: 'overview',
    label: { en: 'Overview', ar: 'الرئيسية' },
    items: [
      { module: 'dashboard', href: '/dashboard', icon: 'element-3', label: { en: 'Dashboard', ar: 'لوحة التحكم' } },
      { module: 'assistant', href: '/assistant', icon: 'magic-star', label: { en: 'Smart assistant', ar: 'المساعد الذكي' } },
    ],
  },
  {
    key: 'buying',
    label: { en: 'Buying', ar: 'الشراء' },
    items: [
      { module: 'marketplace', href: '/marketplace', icon: 'shop', label: { en: 'Marketplace', ar: 'السوق' } },
      { module: 'rfq', href: '/rfq', icon: 'clipboard-text', label: { en: 'RFQs', ar: 'طلبات التسعير' } },
      { module: 'compare', href: '/compare', icon: 'arrow-swap-horizontal', label: { en: 'Compare prices', ar: 'مقارنة الأسعار' } },
      { module: 'purchase-orders', href: '/purchase-orders', icon: 'task', label: { en: 'Purchase orders', ar: 'أوامر الشراء' } },
      { module: 'receiving', href: '/receiving', icon: 'truck', label: { en: 'Receiving & returns', ar: 'الاستلام والمرتجعات' } },
    ],
  },
  {
    key: 'selling',
    label: { en: 'Selling', ar: 'البيع' },
    items: [
      { module: 'listings', href: '/listings', icon: 'tag', label: { en: 'My listings', ar: 'منتجاتي المعروضة' } },
      { module: 'sales-orders', href: '/sales-orders', icon: 'bag-2', label: { en: 'Sales orders', ar: 'طلبات البيع' } },
    ],
  },
  {
    key: 'stock',
    label: { en: 'Stock', ar: 'المخزون' },
    items: [{ module: 'stock', href: '/stock', icon: 'box', label: { en: 'Stock', ar: 'المخزون' } }],
  },
  {
    key: 'finance',
    label: { en: 'Finance', ar: 'المالية' },
    items: [
      { module: 'invoices', href: '/invoices', icon: 'receipt-2', label: { en: 'Invoices & payments', ar: 'الفواتير والمدفوعات' } },
      { module: 'reports', href: '/reports', icon: 'chart', label: { en: 'Reports', ar: 'التقارير' } },
    ],
  },
  {
    key: 'network',
    label: { en: 'Network', ar: 'الشبكة' },
    items: [{ module: 'providers', href: '/providers', icon: 'building-3', label: { en: 'Providers', ar: 'المزوّدون' } }],
  },
  {
    key: 'system',
    label: { en: 'System', ar: 'النظام' },
    items: [
      { module: 'notifications', href: '/notifications', icon: 'notification', label: { en: 'Notifications', ar: 'الإشعارات' } },
      { module: 'settings', href: '/settings', icon: 'setting-2', label: { en: 'Settings', ar: 'الإعدادات' } },
      { module: 'help', href: '/help', icon: 'message-question', label: { en: 'Help', ar: 'المساعدة' } },
    ],
  },
]

/** Counts shown in the Figma mocks (Badge primary soft). Real counts come from the API. */
export const DEMO_COUNTS = { assistant: 6, rfq: 3, 'sales-orders': 2, notifications: 5 }

/** The signed-in user and provider shown in the shell (Figma copy). */
export const DEMO_PROVIDER = {
  name: { ar: 'صيدلية الريحان', en: 'Al Rayhan' },
  branch: { ar: 'فرع النخيل', en: 'Al Nakheel' },
}
export const DEMO_USER = {
  initials: { ar: 'رع', en: 'RO' },
  name: { ar: 'ريم العتيبي', en: 'Reem Al Otaibi' },
  role: { ar: 'مديرة المشتريات', en: 'Procurement manager' },
}

/** Groups with hidden modules removed (and empty groups dropped). */
export function visibleGroups(hiddenModules = []) {
  const hidden = new Set(hiddenModules)
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.module)) })).filter((g) => g.items.length > 0)
}

/** Active when the pathname (locale stripped by next-intl usePathname) is the href or below it. */
export function isActive(pathname, href) {
  if (!pathname) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Find the nav item for a pathname (for breadcrumbs). */
export function findNavItem(pathname) {
  for (const g of NAV_GROUPS) for (const i of g.items) if (isActive(pathname, i.href)) return i
  return null
}

/**
 * Sub-route crumbs (a tab that is its own route adds one level: «الرئيسية › المخزون › التشغيلات»).
 * Detail pages with a record name set their own crumbs with <PageCrumbs> (src/components/supply/page-crumbs.jsx).
 */
export const SUB_CRUMBS = {
  '/dashboard/purchasing': { ar: 'المشتريات', en: 'Purchasing' },
  '/dashboard/sales': { ar: 'المبيعات', en: 'Sales' },
  '/stock/batches': { ar: 'التشغيلات', en: 'Batches' },
  '/stock/near-expiry': { ar: 'قرب الانتهاء', en: 'Near expiry' },
  '/stock/movements': { ar: 'الحركات', en: 'Movements' },
  '/assistant/analysis': { ar: 'تحليل المنتجات', en: 'Product analysis' },
  '/assistant/history': { ar: 'السجل', en: 'History' },
  '/settings/company': { ar: 'بيانات المنشأة', en: 'Company' },
  '/settings/branches': { ar: 'الفروع', en: 'Branches' },
  '/settings/users': { ar: 'المستخدمون والصلاحيات', en: 'Users & roles' },
  '/settings/payment': { ar: 'الدفع والضريبة', en: 'Payment & VAT' },
  '/settings/assistant': { ar: 'حدود المساعد الذكي', en: 'Assistant thresholds' },
}
