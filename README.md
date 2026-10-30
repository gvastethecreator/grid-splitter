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
  <a href="LICENSE"><img alt="MIT license" src="https://shieldcn.dev/github/license/gvastethecreator/grid-splitter.svg?variant=secondary&size=xs" /></a>
</p>

<p align="center">
  A private, client-only workbench for slicing image grids, cleaning backgrounds, applying pixel-art constraints, and exporting every asset.
  <br />
  <a href="https://gvastethecreator.github.io/grid-splitter/"><strong>Open the live app</strong></a>
</p>

## Product tour

These screenshots show the previous interface. The current workbench is one screen: a large source preview with numbered cut boundaries, a **Grid | Dynamic** switch, only the settings of the active mode (the rest under **Advanced**), and the finished cuts in a strip below.

| Automatic first pass                                                                                                                             | Manual 3×3 recovery                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/assets/screenshots/automatic-pass.webp" alt="Threaded architecture storyboard loaded as one automatically detected grid asset" /> | <img src="docs/assets/screenshots/manual-grid.webp" alt="Threaded architecture storyboard manually divided into nine connected panels" /> |
| **Chroma key output**                                                                                                                            | **Mobile workbench**                                                                                                                      |
| <img src="docs/assets/screenshots/chroma-key.webp" alt="Warm paper removed from nine sparse architectural panels" />                             | <img src="docs/assets/screenshots/mobile-workbench.webp" alt="Narrow Grid Splitter workbench with nine threaded storyboard outputs" />    |

## What it does

- Detects likely grid rows and columns, with explicit manual controls when detection needs correction.
- Separates uneven sprites with **Dynamic** cuts: alpha-first hysteresis (solid seeds, a soft halo for antialiasing), with small pieces near a sprite merged into it and far-away specks flagged as strays (excluded by default, optional as separate cuts). Every visible pixel stays in the detection data.
- Auto-crops solid borders and adds optional padding to each slice.
- Removes a chosen background color with tolerance, smoothing, and spill controls.
- Applies pixel snapping with K-means quantization or fixed palettes such as NES, Game Boy, and PICO-8.
- Processes images in a Web Worker so the main interface stays responsive.
- Exports one PNG at a time or every cut as a single ZIP.
- Rejects images over 33.5 MP (8192 × 4096) from the file header, before decoding, so a huge PNG cannot freeze the tab.
- Keeps every image in the browser. There is no upload service or backend.

## Quick start

Install Node.js 24.15 or newer and pnpm 11.21.0 or newer.

Detection comes from the [`sprite-detect`](../sprite-detect) package, linked from a sibling checkout. Clone it next to this repository first.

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

Tests use root `vitest.config.ts` with Vitest 5 and `@vitest/coverage-v8` 5.0.0. Do not put the `test` block back in `vite.config.ts`: Vite+ 0.2.9 still vendors Vitest 4.1.10 and rejects a mismatched coverage provider.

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

[MIT](LICENSE) © 2026 gvastethecreator.
