# Agent instructions

Client-only React workbench. Images stay in the browser.
No backend, upload service, or network calls for image data.

## Stack

- pnpm 12.0.0. Keep this manager.
- Node 24.15.0 from `.node-version`. Engines: node ^22.22.2 or ^24.15.0 or >=26.0.0.
- Vite+, React 19, Tailwind v4, TypeScript 7, Vitest, Oxlint, Oxfmt.
- Align catalog pins in `pnpm-workspace.yaml` with `package.json` before changing the lockfile.

## Commands

Use pnpm. Logged scripts write under `logs/`.

- `pnpm run dev` starts Vite+ on port 13234.
- `pnpm run check` runs format, lint, and types.
- `pnpm run test` runs Vitest.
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
