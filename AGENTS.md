# Agent instructions

Client-only React workbench. Images stay in the browser.
No backend, upload service, or network calls for image data.

## Stack

- pnpm 12.31.0 (`packageManager`). Keep this manager. Engines: pnpm >=11.21.0.
- Node 26.15.1 from `.node-version`. Engines: node ^22.22.2 or ^24.15.0 or >=26.0.0.
- Vite+ 1.12.0, React 19, Tailwind v4, TypeScript 7, Vitest 5.1.2, Oxlint, Oxfmt.
- Align catalog pins in `pnpm-workspace.yaml` with `package.json` before changing the lockfile.
- Use the same Vitest version as Vite+ for both the test runner and coverage provider. Run `pnpm run test` or `pnpm run coverage` with `vitest.config.ts`.

## Commands

Use pnpm. Logged scripts write under `logs/`.

- `pnpm run dev` starts Vite+ on port 13234.
- `pnpm run check` runs format, lint, and types.
- `pnpm run test` runs Vitest 5 (`vitest run`).
- `pnpm run build` writes the production app.
- `pnpm run ci` runs check, coverage, and build.
- `pnpm run fixtures` regenerates `src/test/fixtures/*.png`.

Done when a documented command exists in `package.json` and uses pnpm.

## Logs

`logs/` is the only log sink. Do not write logs into `src/`, `docs/`, or `scripts/`.

## Boundaries

- Preserve unrelated dirty work. Do not stash, reset, or discard it.
- TypeScript strict mode is on. Add types. Do not suppress them.
- Do not delete a public API or product path without asking.
- Never print or commit secrets. Report path and type only.
