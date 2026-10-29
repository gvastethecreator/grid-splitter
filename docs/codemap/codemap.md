# Code map: grid-splitter

Generated: 2026-10-29T19:47:50Z | Commit: `0cc5997a2b77` | Schema: 2
Generation: `2f3ed7a9c98a49e78c40f0727e468933a90165060f0d2980a07d2ad0dbc16cd1`
Scope: . | Inventory: working-tree
Nodes: 76 | Edges: 255 | Flows: 0

## Coverage

- Analysis: **partial**; 60 analyzed of 63 included files.
- Configuration files: 1; omitted untracked files: 0.
- Unresolved references and analysis limits: 145.
- Static references and call paths do not prove runtime execution or test coverage.

## Modules

- `external:javascript:@tailwindcss/vite` | external | External | callers: vite.config.ts, vite.config.ts | callees: none | tests: 0 | entry: none
- `external:javascript:@testing-library/jest-dom` | external | External | callers: src/test/setup.ts | callees: none | tests: 1 | entry: none
- `external:javascript:@testing-library/react` | external | External | callers: src/App.test.tsx, src/App.test.tsx, src/components/ErrorBoundary.test.tsx, src/components/ErrorBoundary.test.tsx | callees: none | tests: 6 | entry: none
- `external:javascript:@testing-library/user-event` | external | External | callers: src/components/ErrorBoundary.test.tsx, src/components/ui/ui.test.tsx | callees: none | tests: 2 | entry: none
- `external:javascript:@vitejs/plugin-react` | external | External | callers: vite.config.ts, vite.config.ts, vitest.config.ts, vitest.config.ts | callees: none | tests: 0 | entry: none
- `external:javascript:fflate` | external | External | callers: src/lib/download.test.ts, src/lib/download.test.ts, src/lib/download.ts, src/lib/download.ts | callees: none | tests: 1 | entry: none
- `external:javascript:lucide-react` | external | External | callers: src/components/EmptyState.tsx, src/components/ErrorBoundary.tsx, src/components/ImageUploader.tsx, src/components/PreviewStage.tsx | callees: none | tests: 0 | entry: none
- `external:javascript:node:child_process` | external | External | callers: scripts/run-with-log.mjs, scripts/run-with-log.mjs | callees: none | tests: 0 | entry: none
- `external:javascript:node:fs` | external | External | callers: scripts/generate-fixtures.mjs, scripts/generate-fixtures.mjs, scripts/run-with-log.mjs, scripts/run-with-log.mjs | callees: none | tests: 1 | entry: none
- `external:javascript:node:path` | external | External | callers: scripts/generate-fixtures.mjs, scripts/generate-fixtures.mjs, scripts/run-with-log.mjs, src/test/regression/visual.test.ts | callees: none | tests: 1 | entry: none
- `external:javascript:node:url` | external | External | callers: scripts/generate-fixtures.mjs, scripts/generate-fixtures.mjs, vite.config.ts, vite.config.ts | callees: none | tests: 0 | entry: none
- `external:javascript:react` | external | External | callers: src/App.tsx, src/App.tsx, src/components/ErrorBoundary.tsx, src/components/ImageUploader.tsx | callees: none | tests: 0 | entry: none
- `external:javascript:react-dom` | external | External | callers: src/main.tsx, src/main.tsx | callees: none | tests: 0 | entry: none
- `external:javascript:vite-plus` | external | External | callers: vite.config.ts, vite.config.ts | callees: none | tests: 0 | entry: none
- `external:javascript:vitest` | external | External | callers: src/App.test.tsx, src/App.test.tsx, src/components/ErrorBoundary.test.tsx, src/components/ErrorBoundary.test.tsx | callees: none | tests: 20 | entry: none
- `package.json` | module | Repository | callers: none | callees: none | tests: 0 | entry: none
- `scripts/generate-fixtures.mjs` | module | Repository | callers: none | callees: external:javascript:node:fs, external:javascript:node:fs, external:javascript:node:path, external:javascript:node:path | tests: 0 | entry: none
- `scripts/run-with-log.mjs` | module | Repository | callers: none | callees: external:javascript:node:child_process, external:javascript:node:child_process, external:javascript:node:fs, external:javascript:node:fs | tests: 0 | entry: none
- `src/App.test.tsx` | module | Repository | callers: none | callees: external:javascript:@testing-library/react, external:javascript:@testing-library/react, external:javascript:vitest, external:javascript:vitest | tests: 0 | entry: none
- `src/App.tsx` | module | Repository | callers: src/App.test.tsx, src/main.tsx | callees: external:javascript:react, external:javascript:react, src/components/EmptyState.tsx, src/components/PreviewStage.tsx | tests: 1 | entry: none
- Showing 20 of 76 nodes. Query `impact --module <path>` or open the HTML hierarchy for the rest.

## Edges

- `scripts/generate-fixtures.mjs` -> `external:javascript:node:fs` | calls
- `scripts/generate-fixtures.mjs` -> `external:javascript:node:fs` | imports
- `scripts/generate-fixtures.mjs` -> `external:javascript:node:path` | calls
- `scripts/generate-fixtures.mjs` -> `external:javascript:node:path` | imports
- `scripts/generate-fixtures.mjs` -> `external:javascript:node:url` | calls
- `scripts/generate-fixtures.mjs` -> `external:javascript:node:url` | imports
- `scripts/run-with-log.mjs` -> `external:javascript:node:child_process` | calls
- `scripts/run-with-log.mjs` -> `external:javascript:node:child_process` | imports
- `scripts/run-with-log.mjs` -> `external:javascript:node:fs` | calls
- `scripts/run-with-log.mjs` -> `external:javascript:node:fs` | imports
- `scripts/run-with-log.mjs` -> `external:javascript:node:path` | imports
- `src/App.test.tsx` -> `external:javascript:@testing-library/react` | calls
- `src/App.test.tsx` -> `external:javascript:@testing-library/react` | imports
- `src/App.test.tsx` -> `external:javascript:vitest` | calls
- `src/App.test.tsx` -> `external:javascript:vitest` | imports
- `src/App.test.tsx` -> `src/App.tsx` | imports
- `src/App.test.tsx` -> `src/lib/splitOptions.ts` | calls
- `src/App.test.tsx` -> `src/lib/splitOptions.ts` | imports
- `src/App.test.tsx` -> `src/services/gridSplitterService.ts` | imports
- `src/App.test.tsx` -> `src/test/imageBytes.ts` | calls
- `src/App.test.tsx` -> `src/test/imageBytes.ts` | imports
- `src/App.tsx` -> `external:javascript:react` | calls
- `src/App.tsx` -> `external:javascript:react` | imports
- `src/App.tsx` -> `src/components/EmptyState.tsx` | imports
- `src/App.tsx` -> `src/components/PreviewStage.tsx` | imports
- `src/App.tsx` -> `src/components/SettingsPanel.tsx` | imports
- `src/App.tsx` -> `src/components/SourcePreview.tsx` | imports
- `src/App.tsx` -> `src/components/WorkbenchHeader.tsx` | imports
- `src/App.tsx` -> `src/components/ui/ToastViewport.tsx` | imports
- `src/App.tsx` -> `src/hooks/useImageIntake.ts` | calls
- `src/App.tsx` -> `src/hooks/useImageIntake.ts` | imports
- `src/App.tsx` -> `src/hooks/useKeyboardShortcuts.ts` | calls
- `src/App.tsx` -> `src/hooks/useKeyboardShortcuts.ts` | imports
- `src/App.tsx` -> `src/hooks/useToasts.ts` | calls
- `src/App.tsx` -> `src/hooks/useToasts.ts` | imports
- `src/App.tsx` -> `src/lib/download.ts` | calls
- `src/App.tsx` -> `src/lib/download.ts` | imports
- `src/App.tsx` -> `src/lib/files.ts` | calls
- `src/App.tsx` -> `src/lib/files.ts` | imports
- `src/App.tsx` -> `src/lib/grid.ts` | calls
- `src/App.tsx` -> `src/lib/grid.ts` | imports
- `src/App.tsx` -> `src/lib/palette.ts` | calls
- `src/App.tsx` -> `src/lib/palette.ts` | imports
- `src/App.tsx` -> `src/lib/splitOptions.ts` | calls
- `src/App.tsx` -> `src/lib/splitOptions.ts` | imports
- `src/App.tsx` -> `src/services/gridSplitterService.ts` | calls
- `src/App.tsx` -> `src/services/gridSplitterService.ts` | imports
- `src/App.tsx` -> `src/types/index.ts` | imports
- `src/components/EmptyState.tsx` -> `external:javascript:lucide-react` | imports
- `src/components/EmptyState.tsx` -> `src/components/ImageUploader.tsx` | imports
- Showing 50 of 255 edges; JSON contains every edge and its evidence.

## Unknown

- `scripts/run-with-log.mjs:18`: object-member-call-not-resolved (path)
- `scripts/run-with-log.mjs:21`: object-member-call-not-resolved (path)
- `scripts/run-with-log.mjs:22`: object-member-call-not-resolved (path)
- `scripts/run-with-log.mjs:23`: object-member-call-not-resolved (path)
- `src/App.test.tsx:11`: object-member-call-not-resolved (vi)
- `src/App.test.tsx:12`: object-member-call-not-resolved (vi)
- `src/App.test.tsx:15`: object-member-call-not-resolved (vi)
- `src/App.test.tsx:37`: object-member-call-not-resolved (fireEvent)
- `src/App.test.tsx:37`: object-member-call-not-resolved (screen)
- `src/App.test.tsx:42`: object-member-call-not-resolved (screen)
- `src/App.test.tsx:45`: object-member-call-not-resolved (vi)
- `src/App.test.tsx:46`: object-member-call-not-resolved (vi)

## Flows

- no source-backed call path from a recognized trigger

## Architecture changes

- Nodes: +0 / -0; edges: +0 / -0.
- Boundary changes: 0; new cycles: 0.

## Read next

- Use `status` before relying on this generation.
- Use `impact --changed` for possible impact and related test evidence.
- Use `diff --before <model> --after <model>` for architecture changes.
