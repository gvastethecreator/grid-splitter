# Contributing

Thanks for your interest in Grid Splitter. The project is small, so the contribution flow stays light.

## Before you start

- Open an issue if you want to discuss a non-trivial change before coding.
- For typos, broken links, or small UX fixes, a direct pull request is fine.
- The app processes images entirely in the browser. Keep it that way: no server-side rendering, and no network calls for image data.

## Development setup

Requirements:

- pnpm `11.21.0` (see `packageManager`). Engines accept `>=11.21.0`.
- Node.js `24.15.0` (see `.node-version`). Engines also accept `^22.22.2` and `>=26.0.0`.

Grid and sprite detection, with their tests, live in [`sprite-detect`](https://github.com/gvastethecreator/sprite-detect). `package.json` pins a tag of it. Change detection there, tag a release, and update the tag here.

Install dependencies:

```bash
pnpm install --frozen-lockfile
```

Start the dev server (port 13234):

```bash
pnpm run dev
```

## Quality gates

Before you send a pull request, run these locally:

```bash
pnpm run check     # format + lint + typecheck
pnpm run test      # unit + regression tests
pnpm run build     # production build
```

If you change image-processing logic, also run:

```bash
pnpm run coverage
```

Then make sure the regression tests in `src/test/regression/visual.test.ts` still cover the new behavior.

## Commit style

- One topic per commit.
- Imperative mood (`add`, `fix`, `refactor`).
- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`) are welcome but not required.

## Code conventions

- TypeScript strict mode is on. Add types. Do not suppress them.
- React components are function components with hooks.
- Styling uses Tailwind CSS v4 utility classes and the design tokens in `src/styles/index.css`.
- Lint and format are enforced by Oxlint and Oxfmt. Run `pnpm run format` to fix style issues.

## Reporting bugs

Open an issue with:

- Steps to reproduce.
- Expected vs. actual behavior.
- Browser and OS.
- A small sample image if the bug is image-specific (and the image is yours to share).

## License

By contributing you agree that your contribution will be licensed under the MIT License (see [LICENSE](./LICENSE)).
