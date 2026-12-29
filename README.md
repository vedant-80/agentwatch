# AgentWatch

A desktop shopping experiment for comparing human and automated browsing.
The shell embeds a one-chair store and shows separate counts of browser clicks and cart updates.
The cart counter is local to each page. Recording and automated shopping come later.

## Run locally

Use Node.js 22.12+ and pnpm 10.28.2. With Corepack installed, run
`corepack enable pnpm` once if pnpm is missing. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [AgentWatch](http://127.0.0.1:5173) or the [standalone store](http://127.0.0.1:5174).
Both ports must be free. Stop both servers with Ctrl+C.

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
| Click the chair image | 1 | 0 |
| Click Add to cart twice | 3 | 2 |

The embedded cart should read **Cart (2)**.
Click **Open store**. The new tab should start at **Cart (0)**. Adding there
should leave the original tab at **Cart (2)** with the counters unchanged.

The embedded store sends versioned click and cart records via `postMessage`.
The shell checks the origin, iframe window, per-run UUID and strict schema.
The standalone page does not publish events. Only totals stay in memory.

## Layout

- `apps/web` owns the surrounding interface and shopping viewport.
- `apps/store` owns the independent shopping experience.
- `packages/contracts` defines the two message formats and their validation tests.
- `tests` checks local Vite origins and application entry points.
- [Development milestones](docs/Development%20Milestones.md) tracks the planned sequence.
  The repository owns implementation docs. See [decisions](docs/decisions) and [open questions](docs/open-questions.md).
