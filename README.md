<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/header/grid.svg?title=Grid+Splitter&subtitle=Slice+collages,+remove+backgrounds,+and+export+clean+assets+in+your+browser&logo=react&theme=green&align=center&mode=dark" />
    <img alt="Grid Splitter" src="https://shieldcn.dev/header/grid.svg?title=Grid+Splitter&subtitle=Slice+collages,+remove+backgrounds,+and+export+clean+assets+in+your+browser&logo=react&theme=green&align=center&mode=light" />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/gvastethecreator/grid-splitter/actions/workflows/ci.yml"><img alt="CI status" src="https://shieldcn.dev/github/ci/gvastethecreator/grid-splitter.svg?workflow=CI&branch=main&variant=secondary&size=xs" /></a>
  <a href="https://github.com/gvastethecreator/grid-splitter/stargazers"><img alt="GitHub stars" src="https://shieldcn.dev/github/stars/gvastethecreator/grid-splitter.svg?variant=secondary&size=xs" /></a>
  <a href="https://github.com/gvastethecreator/grid-splitter/commits/main"><img alt="Last commit" src="https://shieldcn.dev/github/last-commit/gvastethecreator/grid-splitter.svg?variant=secondary&size=xs" /></a>
  <a href="https://gvastethecreator.github.io/grid-splitter/"><img alt="Live app" src="https://shieldcn.dev/badge/demo-live-22c55e.svg?logo=githubpages&variant=branded&size=xs" /></a>
  <a href="LICENSE"><img alt="AGPL-3.0 license" src="https://shieldcn.dev/github/license/gvastethecreator/grid-splitter.svg?variant=secondary&size=xs" /></a>
</p>

<p align="center">
  A private, client-only workbench for slicing image grids, cleaning backgrounds, applying pixel-art constraints, and exporting every asset.
  <br />
  <a href="https://gvastethecreator.github.io/grid-splitter/"><strong>Open the live app</strong></a>
</p>

## Product tour

Drop a picture, paste it, or try a built-in example. Grid Splitter chooses between a grid and individual shapes. Review the numbered pieces, correct a boundary on the mat and save.

| A sheet with two empty spaces                                                        | Moving a cut                                                                  |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ![Ten boxing frames in two rows of six](docs/assets/screenshots/automatic-pass.webp) | ![A divider moves across the sheet](docs/assets/screenshots/manual-grid.webp) |

| Background removed                                                                        | Mobile                                                                                                                  |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| ![Ten gym items on the mat after removing green](docs/assets/screenshots/chroma-key.webp) | <img src="docs/assets/screenshots/mobile-workbench.webp" width="240" alt="The tray and fixed Save button on a phone" /> |

## What it does

- Finds rows, unequal columns and loose shapes. Empty cells and distant specks start unchecked.
- Cuts across the picture or through one piece. Drag a boundary to move it, join matching edges, or undo up to 60 edits.
- Trims edges, adds space and removes a background color. Pixel art mode resizes with sharp edges and optional palette limits.
- Plays selected pieces at 1–24 frames per second. Match frame sizes and align feet, centers or heads.
- Saves a single PNG, a ZIP of numbered PNGs or one horizontal PNG strip.
- Processes images locally in a Web Worker. The browser checks the 10 MB and 33.5 MP limits before decoding. No picture is uploaded or saved between sessions.

## Quick start

Use Node.js 24.15.0 and pnpm 11.21.0.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open `http://127.0.0.1:13234`.

## Commands

| Command                   | Purpose                                         |
| ------------------------- | ----------------------------------------------- |
| `pnpm run dev`            | Start the local Vite+ server on port 13234.     |
| `pnpm run check`          | Check format, lint, and types.                  |
| `pnpm run test`           | Run the Vitest suite.                           |
| `pnpm run coverage`       | Run tests with V8 coverage.                     |
| `pnpm run build`          | Build the production app.                       |
| `pnpm run check:deadcode` | Audit unused files, exports, and dependencies.  |
| `pnpm run ci`             | Run checks, coverage, and the production build. |

## Architecture

The main thread owns input and controls. Pixel algorithms live in `src/lib/` (chroma key, trim, detect, quantize). `gridSplitter.worker.ts` adapts those functions to `OffscreenCanvas`, receives an `ImageBitmap` plus the current options, and returns PNG blobs.

```text
src/
  components/   feature and UI components
  config/       palette presets
  hooks/        React state helpers
  lib/          pure image and file helpers
  services/     worker request bridge
  styles/       global tokens and styles
  test/         fixtures and regressions
  types/        shared contracts
  workers/      canvas adapter over lib algorithms
```

Tests use the root `vitest.config.ts`. Keep Vitest and `@vitest/coverage-v8` aligned with the Vitest version bundled by Vite+.

## Documentation

- [Usage](docs/USAGE.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

## Support

<p align="center">
  <a href="https://github.com/sponsors/gvastethecreator"><img src="https://shieldcn.dev/badge/%E2%9D%A4-sponsor+this+project-red.svg?animate=pulse" alt="Sponsor this project" /></a>
</p>

Support continued development through [GitHub Sponsors](https://github.com/sponsors/gvastethecreator) or [Ko-fi](https://ko-fi.com/gvaste).

## License

[AGPL-3.0](LICENSE) © 2026 gvastethecreator.
