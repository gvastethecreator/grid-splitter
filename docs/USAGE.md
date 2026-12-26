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

## Cut a picture

1. Drop a PNG, JPG or WebP, paste it, or choose a file. The limit is 10 MB, 33.5 MP and 16,384 pixels per side. Drop or paste another picture to start over. Fields still accept pasted text.
2. Look at the numbered pieces. The first pass compares the grid with the shapes it finds. If neither works, it starts with a 3 by 3 grid. For a solid background, try **Remove it** to detect shapes again without that color.
3. Choose **In a grid** to adjust rows or columns. **Around each thing** follows transparent edges. **Find the cuts** runs automatic detection again.
4. Point at the picture. The yellow line shows the next cut in source pixels and snaps to a nearby empty gap. Right-click or press R to turn it. On a phone, tap **Knife** to change direction, then touch the picture and release to cut.
5. Choose **one piece** to limit the cut. Loose shapes always cut individually. Drag an existing cut to move both edges, or point at it and press **Join**. The edges must match along the whole boundary.
6. Select a thumbnail for a closer look. Check or uncheck pieces to include or exclude them. Blank cells and distant specks start out of the export. Use **Bring them** to include the specks.
7. Press **Play them** and adjust the speed. **Same size for all** pads the selected frames to the widest and tallest dimensions. Choose how they line up. **Space around** adds a margin. **Pixel art** sets the longest side and lets you choose a palette or limit the color count.

## Save

Edit **Names start with** or a name under a thumbnail. **Save this one** downloads the selected PNG. **Separate files** downloads `<picture>-slices.zip` with `slice_01.png`, `slice_02.png` and so on in reading order, skipping unchecked pieces. **One strip** creates `<picture>-strip.png` with equal frames in a single row. If the strip exceeds 32,767 pixels across or 33.5 MP, use smaller frames or a ZIP.

## Keyboard

- On the mat, use the arrow keys to move one pixel or Shift and an arrow for ten. Change axis with the other pair of arrows or R. Enter cuts and Delete joins the nearest cut.
- In the tray, move with Left and Right. Press X or Delete to toggle inclusion.
- Space plays or stops on the mat or a thumbnail. Ctrl+E saves. Ctrl+Z undoes and Ctrl+Shift+Z redoes. Use Command on macOS.
- Escape cancels the color picker, stops playback, then closes the picture. Closing clears the session.

## Fine-tune the shapes

**Solid from alpha** starts a shape at opacity 64 by default. **Soft from alpha** includes pixels down to 2 within a 6 px **Halo**. **Smallest shape** requires 12 solid pixels by default. Smaller fragments near a shape join it. More distant fragments become specks. Setting a count keeps the largest shapes. Touching shapes may need a manual cut.

For finer control over a plain background, turn on **Remove the background** and choose a swatch, enter a hex color or use **Pick it** on the original. Adjust **Reach**, **Soft edge** and **Color left on edges** while checking the preview.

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

### Open the coverage report

Open `coverage/index.html` in a browser.
