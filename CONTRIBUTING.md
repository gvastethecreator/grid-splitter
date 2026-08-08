# Contributing

Thanks for your interest in Grid Splitter Studio. The project is small and focused, so the contribution flow stays lightweight.

## Before you start

- Open an issue if you want to discuss a non-trivial change before coding.
- For typos, broken links, or small UX fixes, a direct pull request is fine.
- The app processes images entirely in the browser. Please keep it that way: no server-side rendering, no network calls for image data.

## Development setup

Requirements:

- pnpm `>= 11.20`
- Node.js `>= 20.19`

Install dependencies:

```bash
pnpm install
```

Run the dev server:

```bash
pnpm run dev
```

## Quality gates

Before sending a PR, please make sure these pass locally:

```bash
pnpm run check     # format + lint + typecheck
pnpm run test      # unit + regression tests
pnpm run build     # production build
```

If you change image-processing logic, also run:

```bash
pnpm run coverage
```

and verify the regression tests in `src/test/regression/visual.test.ts` still cover the new behaviour.

## Commit style

- One topic per commit.
- Imperative mood (`add`, `fix`, `refactor`).
- Conventional-Commits style is welcome (`feat:`, `fix:`, `chore:`, `docs:`) but not required.

## Code conventions

- TypeScript strict mode is on. Add types, do not suppress.
- React components are function components with hooks.
- Styling uses Tailwind CSS v4 utility classes and the design tokens declared in `src/styles/index.css`.
- Lint and format are enforced by Oxlint and Oxfmt. Run `pnpm run format` to auto-fix style issues.

## Reporting bugs

Open an issue with:

- Steps to reproduce.
- Expected vs. actual behaviour.
- Browser and OS.
- A small sample image if the bug is image-specific (and the image is yours to share).

## License

By contributing you agree that your contribution will be licensed under the MIT License (see [LICENSE](./LICENSE)).
