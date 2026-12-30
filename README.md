# AgentWatch

A desktop shopping experiment for comparing human and automated browsing.
The shell embeds Chairly, a fictional store of 24 chairs, and shows separate counts of browser
clicks and cart updates. The cart is local to each page and resets on refresh. A local bot
demonstrates a separate browser on a frozen one-product page.

## Run locally

Use Node.js 22.12+ and pnpm 10.28.2. With Corepack installed, run
`corepack enable pnpm` once if pnpm is missing. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm dev
```

Open [AgentWatch](http://127.0.0.1:5173) or the [standalone store](http://127.0.0.1:5174).
The local browser runner also uses 127.0.0.1:5175. All three ports must be free. Stop both servers with Ctrl+C.

## Verify milestone 02

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm exec playwright test
```

Refresh AgentWatch to start a new run. Check the shell counters in order.

| Action | Store clicks | Cart updates |
| --- | --- | --- |
| Click the AgentWatch header | 0 | 0 |
| Click the black Alder Task Chair image in the results | 1 | 0 |
| Click Add to cart twice | 3 | 2 |

The embedded cart should read **Cart (2)**.
Click **Open store**. The new tab should start at **Cart (0)** on the results. Adding a chair there
should leave the original tab at **Cart (2)** with the counters unchanged.

The embedded store sends versioned click and cart records via `postMessage`.
The shell checks the origin, iframe window, per-run UUID and strict schema.
The standalone page does not publish events. Only totals stay in memory.

## Layout

- `apps/web` owns the surrounding interface and shopping viewport.
- `apps/store` owns the independent shopping experience. `catalog/`, `cart/cart.ts` and
  `routing/route.ts` are pure TypeScript with no React or DOM. `App.tsx` is the composition root:
  it resolves routes against the catalog and hands pages the products to render. `components/`
  only render. The `useRoute` and `useCart` hooks adapt history and React state to the pure modules.
  `fixture/` is the frozen bot page at `/?fixture=bot`.
- `apps/runner` drives the local bot browser. `session.ts` owns control state, `runner.ts`
  the browser, `sandbox.ts` its confinement and `server.ts` the WebSocket transport.
- `packages/contracts` defines the iframe messages and the runner protocol with their validation.
- `tests` checks local Vite origins and application entry points.
- [Development milestones](docs/Development%20Milestones.md) tracks the planned sequence.
  The repository owns implementation docs. See [decisions](docs/decisions) and [open questions](docs/open-questions.md).

## Verify milestone 03

Select **Run bot** in the shell. The local browser opens the fixture product and adds one chair.
Pointer and keyboard input over the preview should have no effect. The preview ends with
two clicks and one chair. **Back to human** starts a new, empty store. The frame timing
and memory readings are described in [the experiment notes](docs/decisions/0003-local-browser.md).

## Verify milestone 04

Start **Run bot** and press Escape while the chair is visible. The controls should
show **Paused**. Try **Take over**, then **Resume**. Click the action button inside
the preview to drive the same page. Only deliberate clicks are forwarded in this
experiment. **Back to human** ends the run and resets the store. A second bot
request during a paused run should show a busy message.

See [control decisions](docs/decisions/0004-control-channel.md) for the difference
between takeover and starting a new session.

## Verify milestone 05

Open the [standalone store](http://127.0.0.1:5174). It starts on **Chairs** with 24 results.

| Action | Expected |
| --- | --- |
| Tick **Office chair** and **Black**, then choose **Under $150** | 3 results: Alder, Corvo ($149.99) and Nimbus. The URL changes, but Back history does not grow. |
| Open the Corvo card, then press browser Back | Reviews show "Showing 2 of 487". Back returns to the same three results with the filters still ticked. |
| Search for "black office chair", then choose **Under $150** | 8 results, narrowed to the same 3 |
| Change the sort | Prices or ratings reorder and the URL records the sort |
| Pick **Lounge chair** and **Under $100** | An empty state. **Clear filters** restores all 24. |

A product is listed only when one of its variants matches every filter and search term on its
own. That variant is preselected. Halden at exactly $150 is excluded from "Under $150". See the
[storefront decisions](docs/decisions/0005-storefront.md).

## Verify milestone 06

Everything below works with the mouse alone. Nothing is charged and no details are needed.

| Action | Expected |
| --- | --- |
| Add a black Alder and a white Tove, then click **View cart** | 2 lines, subtotal $208.00, free shipping, tax $17.16, total $225.16 |
| Set Alder's quantity to 3 and remove the Tove | Cart (3), total $418.93 |
| **Proceed to checkout**, then **Place order** | Demo delivery details and demo payment, then "Order CH-1001 is confirmed." with Cart (0) |
| Press browser Back | The empty cart, never the checkout |
| Buy a single $69 Perch stool | $9.99 shipping below $100 and tax on the subtotal only, total $84.68 |

See the [cart and checkout decisions](docs/decisions/0006-cart-checkout.md).

## Verify milestone 07

Open [AgentWatch](http://127.0.0.1:5173). The header shows **Task: Find and purchase a black office chair under $150** and "Not purchased yet".

| Purchase in the embedded store | Shell verdict |
| --- | --- |
| Black Corvo at $149.99 | Task met, with all three criteria ticked |
| Black Halden at $150.00 | Task missed: "Under $150 before tax and shipping (bought $150.00)" |
| Blue Brisk, or a black Fenn dining chair | Task missed on color or on category. The store still confirms the order |
| Two Perch stools plus a black Alder | Task met · "1 of 3 units qualify" |

The store never displays the task. See the [objective decisions](docs/decisions/0007-objective-verification.md).
