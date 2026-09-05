# Usage guide

## Requirements

- pnpm `11.21.0` (`packageManager`; engines `>= 11.21.0`)
- Node `24.15.0` through `.node-version`

## Install

```bash
pnpm install --frozen-lockfile
```

## Develop

The dev server listens on port 13234.

```bash
pnpm run dev
```

## Validate

```bash
pnpm run check
pnpm run test
pnpm run coverage
pnpm run build
pnpm run check:deadcode
```

## Product flow

1. Load a PNG, JPG, or WEBP image.
2. Wait for the first automatic grid detection.
3. If the heuristic misses, set rows and columns manually, or press **Detect grid**.
4. Use `Auto Crop` and `Padding` to trim slice edges.
5. Enable `Chroma Key` to remove a flat background.
6. Enable `Pixel Snapping` for retro reduction or quantization.
7. Download individual slices or export the complete batch.
8. If processing fails, press **Retry processing**. Esc closes the image. Ctrl+E or Cmd+E exports the batch.

## Logs

Important scripts write the latest log under `logs/`:

- `build.latest.log`
- `check.latest.log`
- `test.latest.log`
- `coverage.latest.log`

## Coverage

- JSON summary: `coverage/coverage-summary.json`
- HTML report: `coverage/index.html`

## VS Code tasks

`.vscode/tasks.json` includes, in daily-use order:

- `▶️ Dev`
- `🧪 Test`
- `🧹 Lint`
- `✨ Format`
- `🧠 Typecheck`
- `✅ Check`
- `🏗️ Build`
- `📊 Coverage`
- `🧹 Dead code`
- `🖼️ Fixtures`
- `🚦 CI`
- `📦 Install`

## Quick troubleshooting

### `vp` is not in `PATH`

No global install is required. Project scripts use the local binary from `node_modules/.bin`.

### `pnpm run check` reports formatting errors

Generated `docs/codemap/codemap.html` and `codemap.json` must be formatted after a map refresh.

```bash
pnpm run format
pnpm run check
```

### Open the coverage report

Open `coverage/index.html` in a browser.
