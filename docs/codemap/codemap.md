# Code map · grid-splitter

generated: 2026-09-05T05:08:00Z
commit: 9b92ff755373
scope: .

counts: 12 nodes · 21 edges · 0 flows · 0 unknown

## Modules

- `external-dependencies` · `src/App.tsx` · external · External
  callers: src (imports), src-components (imports), src-hooks (imports), src-lib (imports), src-services (imports), vite-config (imports)
  callees: (none)
  tests: (none)
  entry: src/App.tsx:lucide-react

- `repository` · `package.json` · module · Repository
  callers: (none)
  callees: scripts (calls)
  tests: (none)
  entry: package.json:{

- `scripts` · `scripts` · service · Scripts
  callers: repository (calls)
  callees: (none)
  tests: (none)
  entry: scripts/generate-fixtures.mjs:createMinimalPng

- `src` · `src` · module · Src
  callers: (none)
  callees: external-dependencies (imports), src-components (imports), src-config (imports), src-hooks (imports), src-lib (imports), src-services (imports), src-types (imports)
  tests: src/App.test.tsx
  entry: src/App.tsx:ChangeEvent

- `src-components` · `src/components` · interface · Src
  callers: src (imports)
  callees: external-dependencies (imports), src-lib (imports), src-types (imports)
  tests: src/components/ErrorBoundary.test.tsx, src/components/ImageUploader.test.tsx, src/components/ui/ui.test.tsx
  entry: src/components/ErrorBoundary.tsx:ErrorBoundary

- `src-config` · `src/config` · module · Src
  callers: src (imports)
  callees: src-types (imports)
  tests: (none)
  entry: src/config/palettePresets.ts:PALETTE_PRESETS

- `src-hooks` · `src/hooks` · module · Src
  callers: src (imports)
  callees: external-dependencies (imports), src-types (imports)
  tests: src/hooks/useToasts.test.ts
  entry: src/hooks/useToasts.ts:TOAST_DURATION

- `src-lib` · `src/lib` · module · Src
  callers: src (imports), src-components (imports), src-workers (imports)
  callees: external-dependencies (imports), src-types (imports)
  tests: src/lib/colors.test.ts, src/lib/download.test.ts, src/lib/files.test.ts, src/lib/grid.test.ts, src/test/regression/visual.test.ts
  entry: src/lib/colors.ts:SHORT_HEX_PATTERN

- `src-services` · `src/services` · service · Src
  callers: src (imports)
  callees: external-dependencies (imports), src-types (imports)
  tests: src/App.test.tsx, src/services/gridSplitterService.test.ts
  entry: src/services/gridSplitterService.ts:pendingRequests

- `src-types` · `src/types` · module · Src
  callers: src (imports), src-components (imports), src-config (imports), src-hooks (imports), src-lib (imports), src-services (imports), src-workers (imports)
  callees: (none)
  tests: src/components/ui/ui.test.tsx, src/services/gridSplitterService.test.ts
  entry: src/types/index.ts:ProcessedImage

- `src-workers` · `src/workers` · queue · Src
  callers: (none)
  callees: src-lib (imports), src-types (imports)
  tests: (none)
  entry: src/workers/gridSplitter.worker.ts:workerScope

- `vite-config` · `vite.config.ts` · module · Vite.Config
  callers: (none)
  callees: external-dependencies (imports)
  tests: (none)
  entry: vite.config.ts:rootDir

## Edges

- repository -> scripts · calls
- src -> external-dependencies · imports
- src -> src-components · imports
- src -> src-config · imports
- src -> src-hooks · imports
- src -> src-lib · imports
- src -> src-services · imports
- src -> src-types · imports
- src-components -> external-dependencies · imports
- src-components -> src-lib · imports
- src-components -> src-types · imports
- src-config -> src-types · imports
- src-hooks -> external-dependencies · imports
- src-hooks -> src-types · imports
- src-lib -> external-dependencies · imports
- src-lib -> src-types · imports
- src-services -> external-dependencies · imports
- src-services -> src-types · imports
- src-workers -> src-lib · imports
- src-workers -> src-types · imports
- vite-config -> external-dependencies · imports

## Unknown

- none

## Flows

- none
