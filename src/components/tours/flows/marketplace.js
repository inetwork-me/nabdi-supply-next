/*
 * Marketplace tours (v1.2; map flow 13). Copy: messages/<loc>/marketplace.json › tours.<key>. Roles from the code:
 * actionSession('marketplace') → roles with the marketplace module (Admin, Purchasing). The cart is the store's cart,
 * shared by everyone who can buy (user decision 2026-12-15, lib/server/market-core.js), so it may already hold lines.
 * Checkout creates one purchase order per provider, waiting for approval (decisions 44/47/50).
 * The search box sits inside FilterBar (no prop passthrough): it is targeted with a raw selector.
 */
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
]
