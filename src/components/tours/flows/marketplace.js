/*
 * Marketplace tours (v1.2; map flow 13). Copy: messages/<loc>/marketplace.json › tours.<key>. Roles from the code:
 * actionSession('marketplace') → roles with the marketplace module (Admin, Purchasing). The cart is the store's cart,
 * shared by everyone who can buy (user decision 2026-12-15, lib/server/market-core.js), so it may already hold lines.
 * Checkout creates one purchase order per provider, waiting for approval (decisions 44/47/50).
 * The search box sits inside FilterBar (no prop passthrough): it is targeted with a raw selector.
 */
const MKT_ROLES = ['role-purchasing', 'role-admin']
const FILTER_BAR = '[data-slot=filter-bar]'
const FILTER_RESET = '[data-slot=filter-bar] > div:first-child > div:first-child > button:last-child'
const FILTER_CHIP = '[data-slot=filter-bar] [data-slot=filter-chip]'
const SEARCH = '[data-slot=filter-bar] input[type=search]'
const CART_BIN = '[data-tour="mkt-cart-line"] [data-slot=cart-item] > div:last-child button'

export const MARKETPLACE_TOURS = [
  {
    id: 'marketplace.buy',
    ns: 'marketplace',
    key: 'buy',
    module: 'marketplace',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 3,
    pages: ['/marketplace', '/marketplace/checkout', '/marketplace/placed'],
    articles: ['art-010', 'art-014'],
    steps: [
      { key: 'search', route: '/marketplace', target: '[data-slot=filter-bar] input[type=search]', advanceOn: 'input' },
      { key: 'add', target: 'mkt-add-to-cart', advanceOn: 'click' },
      { key: 'cart', target: 'mkt-cart', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'split', target: 'mkt-cart-split', advanceOn: 'manual' },
      { key: 'checkout', target: 'mkt-checkout', advanceOn: 'route', path: '/marketplace/checkout' },
      { key: 'delivery', target: 'mkt-delivery', advanceOn: 'manual' },
      { key: 'payment', target: 'mkt-payment', advanceOn: 'manual' },
      { key: 'place', target: 'mkt-place', advanceOn: 'route', path: '/marketplace/placed' },
      { key: 'placed', target: 'mkt-placed', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: Near-expiry deals tab. The first deal card gets the hooks; its «أضف للسلة» adds that batch's offer at its
    // minimum quantity to the shared cart.
    id: 'marketplace.deals',
    ns: 'marketplace',
    key: 'deals',
    module: 'marketplace',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 2,
    pages: ['/marketplace/deals'],
    articles: [],
    steps: [
      { key: 'tab', route: '/marketplace', target: 'mkt-tab-deals', advanceOn: 'route', path: '/marketplace/deals' },
      { key: 'why', target: 'mkt-deal', advanceOn: 'manual' },
      { key: 'add', target: 'mkt-deal-add', advanceOn: 'click' },
      { key: 'cart', target: 'mkt-cart', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'next', target: 'mkt-checkout', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: Bought before tab. Row ⋯ › «اطلبه مرة ثانية» adds the cheapest live offer at the last quantity (at least
    // its minimum). The hooked row is the first one that still has an offer.
    id: 'marketplace.buyAgain',
    ns: 'marketplace',
    key: 'buyAgain',
    module: 'marketplace',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 2,
    pages: ['/marketplace/bought-before'],
    articles: [],
    steps: [
      { key: 'tab', route: '/marketplace', target: 'mkt-tab-bought', advanceOn: 'route', path: '/marketplace/bought-before' },
      { key: 'compare', target: 'mkt-bought-row', advanceOn: 'manual' },
      { key: 'menu', target: '[data-tour="mkt-bought-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="mkt-buy-again"]' },
      { key: 'again', target: 'mkt-buy-again', advanceOn: 'click' },
      { key: 'cart', target: 'mkt-cart', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'next', target: 'mkt-checkout', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: product page: compare the providers' offers, choose one, set the quantity and add it to the cart
    // (BuyCard posts the quantity and opens the cart). The offers row hook is the first offer that isn't chosen.
    id: 'marketplace.product',
    ns: 'marketplace',
    key: 'product',
    module: 'marketplace',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 3,
    pages: ['/marketplace/products/:id'],
    articles: [],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-product', advanceOn: 'open', selector: '[data-tour="mkt-offers"]' },
      { key: 'offers', target: 'mkt-offers', advanceOn: 'manual' },
      // v1.6: the product card (image, packing, offers count, cheapest price, fastest delivery).
      { key: 'card', target: 'mkt-product-card', advanceOn: 'manual' },
      { key: 'choose', target: 'mkt-offer-row', advanceOn: 'click', optional: true },
      { key: 'market', target: 'mkt-market', advanceOn: 'manual' },
      { key: 'qty', target: 'mkt-buy-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'larger', target: 'mkt-buy-rfq', advanceOn: 'manual' },
      { key: 'add', target: 'mkt-buy-add', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'cart', target: 'mkt-cart-split', advanceOn: 'manual' },
    ],
  },
  {
    // v1.4: edit the shared cart: steppers post 400 ms after the last press (the server clamps to min / available),
    // the bin removes the line. Checkout itself is marketplace.buy.
    id: 'marketplace.cart',
    ns: 'marketplace',
    key: 'cart',
    module: 'marketplace',
    roles: ['role-purchasing', 'role-admin'],
    minutes: 1,
    pages: ['/marketplace/cart'],
    articles: [],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-cart', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'split', target: 'mkt-cart-split', advanceOn: 'manual' },
      { key: 'qty', target: 'mkt-cart-line', advanceOn: 'click' },
      { key: 'remove', target: 'mkt-cart-line', advanceOn: 'manual' },
      { key: 'next', target: 'mkt-checkout', advanceOn: 'manual' },
    ],
  },
  // ─── v1.5: a tour for every marketplace flow (docs/tours-inventory/marketplace.md) ──────────────────────────────────
  // Filters live in the URL. Inline Selects at 1024+, behind the Filters sheet below: the filter steps target the visible
  // Filter Bar and advance on the URL they write, so both layouts work. The desktop «مسح الفلاتر» is the last button of
  // the desktop bar's first row (FilterBar drops data-tour): a raw selector, optional (it's inside the sheet below 1024).
  {
    id: 'marketplace.browse',
    ns: 'marketplace',
    key: 'browse',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace'],
    steps: [
      { key: 'tabs', route: '/marketplace', target: 'mkt-tabs', advanceOn: 'manual' },
      { key: 'card', target: 'mkt-product', advanceOn: 'manual' },
      { key: 'tip', target: 'mkt-tip', advanceOn: 'manual', waitFor: 3000 },
      { key: 'pager', target: 'mkt-pager', advanceOn: 'manual', optional: true },
    ],
  },
  {
    id: 'marketplace.filter',
    ns: 'marketplace',
    key: 'filter',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace'],
    steps: [
      { key: 'delivery', route: '/marketplace', target: FILTER_BAR, advanceOn: 'route', path: '/marketplace?delivery=2' },
      { key: 'provider', target: FILTER_BAR, advanceOn: 'route', path: '/marketplace?delivery=2&provider=prv-gulf' },
      { key: 'results', target: 'mkt-product', advanceOn: 'manual', waitFor: 10000 },
      { key: 'reset', target: FILTER_RESET, advanceOn: 'click', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 'marketplace.categories',
    ns: 'marketplace',
    key: 'categories',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace'],
    steps: [
      { key: 'add', route: '/marketplace', target: FILTER_BAR, advanceOn: 'route', path: '/marketplace?category=Protection' },
      { key: 'chip', target: FILTER_CHIP, advanceOn: 'manual', waitFor: 10000 },
      { key: 'remove', target: FILTER_CHIP, advanceOn: 'gone' },
      { key: 'all', target: 'mkt-product', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Nothing found → the empty state's «اطلب تسعير» opens a new RFQ that carries the search (rfq module).
    id: 'marketplace.notFound',
    ns: 'marketplace',
    key: 'notFound',
    module: 'marketplace',
    alsoModules: ['rfq'],
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace'],
    steps: [
      { key: 'search', route: '/marketplace', target: SEARCH, advanceOn: 'input', match: '\\S' },
      { key: 'empty', target: 'mkt-empty', advanceOn: 'manual', waitFor: 10000 },
      { key: 'rfq', target: 'mkt-empty-rfq', advanceOn: 'route', path: '/rfq/new' },
      { key: 'next', advanceOn: 'manual' },
    ],
  },
  {
    // The assistant tip (the branch's top open reorder card) opens the product with the cheapest offer chosen and the
    // suggested quantity filled. No tip when nothing is running low: the steps say so.
    id: 'marketplace.tip',
    ns: 'marketplace',
    key: 'tip',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace'],
    steps: [
      { key: 'tip', route: '/marketplace', target: 'mkt-tip', advanceOn: 'manual' },
      { key: 'open', target: 'mkt-tip', advanceOn: 'open', selector: '[data-tour="mkt-offers"]' },
      { key: 'qty', target: 'mkt-buy-qty', advanceOn: 'manual', waitFor: 10000 },
      { key: 'add', target: 'mkt-buy-add', advanceOn: 'route', path: '/marketplace/cart' },
    ],
  },
  {
    // Page top «اطلب تسعير» (1024+; below, the step's Next opens the page). Same button on the three tabs.
    id: 'marketplace.requestPrices',
    ns: 'marketplace',
    key: 'requestPrices',
    module: 'marketplace',
    alsoModules: ['rfq'],
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/deals', '/marketplace/bought-before'],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-request-prices', advanceOn: 'route', path: '/rfq/new' },
      { key: 'next', advanceOn: 'manual' },
    ],
  },
  {
    id: 'marketplace.rfqLarger',
    ns: 'marketplace',
    key: 'rfqLarger',
    module: 'marketplace',
    alsoModules: ['rfq'],
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace/products/:id'],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-product', advanceOn: 'open', selector: '[data-tour="mkt-offers"]' },
      { key: 'qty', target: 'mkt-buy-qty', advanceOn: 'input', match: '^[1-9]\\d*$' },
      { key: 'larger', target: 'mkt-buy-rfq', advanceOn: 'route', path: '/rfq/new' },
      { key: 'next', advanceOn: 'manual' },
    ],
  },
  {
    // Offer row ⋯ › «شوف المزوّد» (providers module). The hooked row is the first offer that isn't chosen.
    id: 'marketplace.viewProvider',
    ns: 'marketplace',
    key: 'viewProvider',
    module: 'marketplace',
    alsoModules: ['providers'],
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/products/:id'],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-product', advanceOn: 'open', selector: '[data-tour="mkt-offers"]' },
      { key: 'menu', target: '[data-tour="mkt-offer-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="mkt-view-provider"]' },
      { key: 'provider', target: 'mkt-view-provider', advanceOn: 'click' },
    ],
  },
  {
    id: 'marketplace.dealsFilter',
    ns: 'marketplace',
    key: 'dealsFilter',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/deals'],
    steps: [
      { key: 'tab', route: '/marketplace', target: 'mkt-tab-deals', advanceOn: 'route', path: '/marketplace/deals' },
      { key: 'expiry', target: FILTER_BAR, advanceOn: 'route', path: '/marketplace/deals?expiry=60' },
      { key: 'results', target: 'mkt-deal', advanceOn: 'manual', waitFor: 10000 },
      { key: 'reset', target: FILTER_RESET, advanceOn: 'click', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 'marketplace.boughtFilter',
    ns: 'marketplace',
    key: 'boughtFilter',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/bought-before'],
    steps: [
      { key: 'tab', route: '/marketplace', target: 'mkt-tab-bought', advanceOn: 'route', path: '/marketplace/bought-before' },
      { key: 'period', target: FILTER_BAR, advanceOn: 'route', path: '/marketplace/bought-before?period=365' },
      { key: 'table', target: 'mkt-bought-row', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // Bought before row ⋯ › «شوف العروض» opens the product page (a row tap does the same).
    id: 'marketplace.viewOffers',
    ns: 'marketplace',
    key: 'viewOffers',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/bought-before'],
    steps: [
      { key: 'tab', route: '/marketplace', target: 'mkt-tab-bought', advanceOn: 'route', path: '/marketplace/bought-before' },
      { key: 'menu', target: '[data-tour="mkt-bought-row"] button[aria-haspopup]', advanceOn: 'open', selector: '[data-tour="mkt-view-offers"]' },
      { key: 'offers', target: 'mkt-view-offers', advanceOn: 'click' },
      { key: 'read', target: 'mkt-offers', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    // The bin on a cart line (CartItem drops data-tour: raw selector on the first line's bin), then Continue shopping.
    id: 'marketplace.cartRemove',
    ns: 'marketplace',
    key: 'cartRemove',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 1,
    pages: ['/marketplace/cart'],
    steps: [
      { key: 'open', route: '/marketplace', target: 'mkt-cart', advanceOn: 'route', path: '/marketplace/cart' },
      { key: 'remove', target: CART_BIN, advanceOn: 'click' },
      { key: 'result', target: 'mkt-checkout', advanceOn: 'manual', waitFor: 10000 },
      { key: 'shop', target: 'mkt-continue', advanceOn: 'route', path: '/marketplace' },
    ],
  },
  {
    // Delivery details save between visits (cart-details); no order is placed.
    id: 'marketplace.checkoutDetails',
    ns: 'marketplace',
    key: 'checkoutDetails',
    module: 'marketplace',
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace/checkout'],
    steps: [
      { key: 'open', route: '/marketplace/cart', target: 'mkt-checkout', advanceOn: 'route', path: '/marketplace/checkout' },
      { key: 'branch', target: 'mkt-co-branch', advanceOn: 'manual' }, // users of one branch have one option
      { key: 'date', target: 'mkt-co-date', advanceOn: 'manual' },
      { key: 'note', target: 'mkt-co-note', advanceOn: 'input' },
      { key: 'saved', target: 'mkt-delivery', advanceOn: 'manual' },
    ],
  },
  {
    id: 'marketplace.payCard',
    ns: 'marketplace',
    key: 'payCard',
    module: 'marketplace',
    alsoModules: ['purchase-orders'],
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace/checkout'],
    steps: [
      { key: 'open', route: '/marketplace/cart', target: 'mkt-checkout', advanceOn: 'route', path: '/marketplace/checkout' },
      { key: 'card', target: 'mkt-pay-card', advanceOn: 'click' },
      { key: 'place', target: 'mkt-place', advanceOn: 'route', path: '/marketplace/placed' },
      { key: 'placed', target: 'mkt-placed', advanceOn: 'manual' },
      { key: 'po', target: 'mkt-placed-po', advanceOn: 'click' },
    ],
  },
  {
    id: 'marketplace.payBank',
    ns: 'marketplace',
    key: 'payBank',
    module: 'marketplace',
    alsoModules: ['purchase-orders'],
    roles: MKT_ROLES,
    minutes: 2,
    pages: ['/marketplace/checkout', '/marketplace/placed'],
    steps: [
      { key: 'open', route: '/marketplace/cart', target: 'mkt-checkout', advanceOn: 'route', path: '/marketplace/checkout' },
      { key: 'bank', target: 'mkt-pay-bank', advanceOn: 'click' },
      { key: 'place', target: 'mkt-place', advanceOn: 'route', path: '/marketplace/placed' },
      { key: 'placed', target: 'mkt-placed', advanceOn: 'manual' },
      { key: 'track', target: 'mkt-track', advanceOn: 'click' },
    ],
  },
]
