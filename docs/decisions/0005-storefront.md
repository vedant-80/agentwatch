# 0005 · Chairly storefront
Accepted · 05

## Decision

Chairly is a client-only React app with 24 fictional chairs in a typed, in-memory catalog. Prices are integer cents so $149.99 and $150.00 can never round together. Catalog search, route decoding and the cart are pure TypeScript modules with no React or DOM dependency. Components only render them. That keeps the rules unit-testable, and the objective checker in 07 can reuse them.

**Variant matching (owner decision, 2026-12-29).** A product is listed only when one variant on its own satisfies every search term and filter. That variant is preselected on the product page, and when several match the cheapest wins. A blue $129 / black $159 chair is therefore hidden for "black under $150". Within one filter, any selected value is accepted (black or gray); across filters, every one must hold. Price limits are strict: "Under $150" admits $149.99 and rejects $150.00.

**Search.** Terms are matched as word prefixes against the name, category, materials, features and variant color. Descriptions are excluded so prose cannot make another color match. Stopwords and numbers are dropped and simple plurals are folded. Price narrowing uses the price filter, so typing stays optional.

**Imagery (owner decision, 2026-12-29).** Procedural SVG chairs: seven silhouettes upholstered in the variant color with a per-product frame finish. They are local and deterministic, with no licensing or hosting questions. Each image is labeled "<Color> <Product name>". Photos can replace the renderer later without touching the catalog.

**Routing.** A small History API router, no dependency. Pages are `/` (results, with filters in the query string) and `/products/:slug?variant=`. Changing pages pushes a history entry. Filters, sorting, search on the results page and variant choice replace the current one. "Results → product → Back" is therefore three entries, and filtering adds no page, which is the page-entry rule milestone 12 will measure. The location hash is preserved because it carries the shell's run ID. The in-page Back link calls `history.back()` when the previous entry is a store page, so it matches browser Back.

**Module boundaries.** `catalog/` holds the data, search and lookup rules, `cart/cart.ts` the cart rules and `routing/route.ts` URL encoding. None of them imports React, the DOM or presentation details. Screen colors live in `components/palette.ts`, so the catalog names colors but does not paint them. `App.tsx` is the composition root. It resolves each route against the catalog and passes pages the matches, product and variant to render. Components never import the catalog data. `useRoute` and `useCart` are thin adapters from the browser history and React state to the pure modules, and only `useRoute` touches `window.history`. Store links are anchors with real URLs. A plain click navigates in-page, and a modifier click is left to the browser.

**Bot fixture.** `/?fixture=bot` still renders the frozen one-product page, with its CSS scoped under `.fixture`. The runner, its sandbox allowlist and the 03/04 experiments are unchanged. The bot moves to the full catalog in 19.

## Consequences

- The cart is in memory and resets on refresh, matching the private-session default. Quantity editing and checkout arrive in 06.
- The store bridge still reports clicks and total cart quantity. Opening a product from results is now one browser click, so the 02 stream test opens a product before adding to the cart. Every original count assertion is preserved.
- Anything with `role="status"` is reserved for the cart count, because tests and the runner read it.

## Revisit

Replace the SVG renderer if the flat look undermines the "realistic store" goal in user testing. Reconsider whether a search from a product page should push a results entry, and whether the logo on the results page should replace rather than push, once page-entry metrics in 12 define what counts as a view.
