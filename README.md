# AgentWatch

A desktop shopping experiment for comparing human and automated browsing.
Milestone 01 runs two local React apps. The shell embeds a one-chair fixture.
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

## Verify milestone 01

```sh
pnpm typecheck
pnpm test
pnpm build
```

In AgentWatch, add the chair twice. The embedded cart should read **Cart (2)**.
Click **Open store**. The new tab should start at **Cart (0)**. Adding there
should leave the original tab at **Cart (2)**.

## Layout

- `apps/web` owns the surrounding interface and shopping viewport.
- `apps/store` owns the independent shopping experience.
- `tests` checks local Vite origins and application entry points.
- [Development milestones](docs/Development%20Milestones.md) tracks the planned sequence.
  The six Markdown files in `docs/` are snapshots from Obsidian.

Add shared packages and the automation runner when their milestones require them.
