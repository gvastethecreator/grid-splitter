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

The interface is one screen with a near-black palette.

1. Drop an image anywhere on the window, paste it with Ctrl+V / Cmd+V, or choose a file. PNG, JPG, and WEBP are accepted, up to 10 MB and 33.5 MP (8192 × 4096). The size is read from the file header before decoding, so an oversized image is rejected with its dimensions instead of freezing the tab. Pasting while an image is open replaces it and resets its settings; pasting into a field keeps normal text editing.
2. The first pass detects the grid automatically. Use the **Grid | Dynamic** switch in the top bar to change mode.
3. **Grid**: set rows and columns, or press **Detect grid**. **Auto crop** trims each cell.
4. **Dynamic**: leave the sprite count on **Auto** to find every solid shape, or choose **Manual** and set a count.
5. Open **Advanced** for the rest: padding (Grid), detection thresholds (Dynamic), **Remove background** (chroma key, with a picker that samples the preview), and **Pixel snapping**.
6. The numbered boxes on the preview are the cuts. Hover a cut in the strip below to highlight it. Click one to download that PNG.
7. **Download ZIP** (or Ctrl+E / Cmd+E) packs every cut as `slice_01.png`, `slice_02.png`, and so on.
8. If processing fails, press **Retry processing**. Esc closes the image.

## Dynamic cuts

Dynamic cuts follow the alpha channel instead of equal cells. They use the alpha-first hysteresis of [spritesheet-expert](https://github.com/gvastethecreator/spritesheet-expert-skill), without its Python runtime or background-removal models:

- **Solid alpha** (default 64): pixels at or above it form 8-connected seed components.
- **Soft alpha** (default 2): weaker pixels join a sprite only within the **Halo** (default 6 px), which recovers antialiasing. Where two halos meet, the lower sprite number wins.
- **Min solid px** (default 12): smaller solid components are not sprites. They merge into the nearest sprite within twice the halo, as does any visible pixel the halo does not reach; farther ones become strays. No visible pixel is dropped from the data. Raise it to ignore specks, lower it to keep tiny sprites.
- **Count**: **Auto** treats every solid component as a sprite. **Manual** keeps the largest N and merges the rest into them.
- **Strays**: a pending fragment farther than twice the halo (12 px by default) from every sprite is not merged, so it cannot stretch a sprite box. It is flagged, kept in the detection data, and left out of the cuts and the ZIP. The preview marks it with a dashed box and the count ("3 strays excluded"). Turn on **Include strays as separate cuts** under Advanced to export them.

Use a transparent sheet, or turn on **Remove background** under Advanced to key out a flat color first. Sprites are numbered in reading order. Padding adds transparent space; Auto crop does not run in this mode. Touching sprites cannot be separated by alpha, and distant accessories can join the wrong body, so review the numbered boxes before exporting. The tool does not infer animation timing or alignment.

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
