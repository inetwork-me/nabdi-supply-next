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
    pages: ['/marketplace', '/marketplace/*'],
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
]
