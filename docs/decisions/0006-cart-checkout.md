# 0006 · Cart and fictional checkout
Accepted · 06

## Decision

The cart and placed orders live in one in-memory `Shop` object (`checkout/shop.ts`). React reads it through `useSyncExternalStore`. Every change is synchronous, so placing an order empties the cart before a second click can be handled. A doubly submitted Place order creates exactly one order. Pricing (`checkout/pricing.ts`) and order creation (`checkout/order.ts`) are pure functions over the catalog.

- **Pages.** `/cart` edits quantities with a 1–10 menu and Remove buttons named after the variant. `/checkout` shows prefilled fictional delivery details and one "Demo payment (no card required)" option. There are no text fields, so the whole purchase works without typing and the store never holds anything resembling real personal or card data. `/orders/CH-1001` confirms the order.
- **One confirmation.** Placing an order replaces the checkout history entry with the confirmation, so Back leads to the now-empty cart, never to a checkout that could purchase again. Orders are numbered from CH-1001 per page load. After a refresh the number is unknown and the page says so; it never re-places the order.
- **Prices.** Shipping is free from $100.00 and $9.99 below it. Fictional tax is 8.25% of the subtotal only, rounded half a cent up. Totals keep subtotal, shipping and tax separate, so 07 can judge unit prices before tax and shipping.
- **Order snapshot.** Each order line copies the product ID, slug, name, category, variant, color, unit price and quantity at purchase time. The 07 objective check judges what was actually bought, independent of later catalog edits.
- **Bridge.** The store now publishes every cart quantity change, including a return to zero after removal or purchase. Only the empty cart at load is skipped. The store and browser streams themselves are unchanged.
- **Module boundaries.** `useShop` replaces 05's `useCart` as the only React adapter for cart state. The Shop's public members are bound, so `App.tsx` passes its cart commands to pages directly and adapts only adding a variant and placing an order (which navigates). Placed orders are read-only, and the confirmation renders only from the order's snapshot (lines, totals, delivery details and payment). It uses the same `lineTotal` and `variantName` rules as checkout and never reads the catalog. The cart, checkout and confirmation pages share their presentation: `ShopNotice` for empty or unknown states, `SummaryLayout` for the content-plus-summary layout and `PurchaseDetails` for item rows and the address.
- **Accessibility.** The header's cart count is a link named "Cart (n)" wrapping the page's only status region, because a status region cannot name its parent link.

## Revisit

Whether placing an order should emit its own store-stream event (for 07 objective results and 12 store milestones) instead of only a cart update to zero.
