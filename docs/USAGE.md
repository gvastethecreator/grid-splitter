# Usage guide

## Requirements

- pnpm `>= 11.20`
- Node `24.15.0` recommended through `.node-version`

## Install

```bash
pnpm install
```

## Develop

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
2. Wait for the initial automatic grid detection.
3. Set rows and columns manually if the heuristic misses.
4. Use `Auto Crop` and `Padding` to trim slice edges.
5. Enable `Chroma Key` to remove a flat background.
6. Enable `Pixel Snapping` for deliberate retro reduction or quantization.
7. Download individual slices or export the complete batch.

## Logs

Important scripts write their latest log under `logs/`:

- `build.latest.log`
- `check.latest.log`
- `test.latest.log`
- `coverage.latest.log`

## Coverage

- JSON summary: `coverage/coverage-summary.json`
- HTML report: `coverage/index.html`

## VS Code tasks

`.vscode/tasks.json` includes:

- `🚀 dev`
- `🏗️ build`
- `🔎 check`
- `🧹 lint`
- `🎨 format`
- `🧠 typecheck`
- `🧪 test`
- `📊 coverage`
- `🧹 Dead code`
- `🚦 CI`

## Quick troubleshooting

### `vp` is not in `PATH`

No global install is required. Project scripts use the local binary from `node_modules/.bin`.

### `pnpm run check` reports formatting errors

```bash
pnpm run format
pnpm run check
```

### Open the coverage report

Open `coverage/index.html` in a browser.
