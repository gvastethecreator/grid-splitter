# Agent instructions

Client-only React workbench. Images stay in the browser.
No backend, upload service, or network calls for image data.

## Stack

- pnpm 11.21.0 (`packageManager`). Keep this manager. Engines: pnpm >=11.21.0.
- Node 24.15.0 from `.node-version`. Engines: node ^22.22.2 or ^24.15.0 or >=26.0.0.
- Vite+ 0.2.9, React 19, Tailwind v4, TypeScript 7, Vitest 5.0.0, Oxlint, Oxfmt.
- Align catalog pins in `pnpm-workspace.yaml` with `package.json` before changing the lockfile.
- Catalog `vitest` / `@vitest/coverage-v8` are 5.0.0. `vite-plus` still vendors Vitest 4 for `vp`. Tests use `vitest.config.ts` (not the `test` block inside `vite.config.ts`) so coverage-v8 5.0.0 is not mixed with the Vite+ 4.1.10 pin. Run `pnpm run test` / `pnpm run coverage`.

## Commands

Use pnpm. Logged scripts write under `logs/`.

- `pnpm run dev` starts Vite+ on port 13234.
- `pnpm run check` runs format, lint, and types.
- `pnpm run test` runs Vitest 5 (`vitest run`).
- `pnpm run build` writes the production app.
- `pnpm run ci` runs check, coverage, and build.
- `pnpm run fixtures` regenerates `src/test/fixtures/*.png`.

After regenerating `docs/codemap/`, run `pnpm run format` so generated html/json pass `vp check`.

Done when a documented command exists in `package.json` and uses pnpm.

## Logs

`logs/` is the only log sink. Do not write logs into `src/`, `docs/`, or `scripts/`.

## Boundaries

- Preserve unrelated dirty work. Do not stash, reset, or discard it.
- TypeScript strict mode is on. Add types. Do not suppress them.
- Do not delete a public API or product path without asking.
- Never print or commit secrets. Report path and type only.
