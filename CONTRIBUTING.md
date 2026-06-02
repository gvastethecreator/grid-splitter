# Contributing

Thanks for your interest in Grid Splitter Studio. The project is small and focused, so the contribution flow stays lightweight.

## Before you start

- Open an issue if you want to discuss a non-trivial change before coding.
- For typos, broken links, or small UX fixes, a direct pull request is fine.
- The app processes images entirely in the browser. Please keep it that way: no server-side rendering, no network calls for image data.

## Development setup

Requirements:

- [Bun](https://bun.sh/) `>= 1.3`
- Node.js `>= 20.19` (only needed for ecosystem compatibility with Vite/Vitest internals)

Install dependencies:

```bash
bun install
```

Run the dev server:

```bash
bun run dev
```

## Quality gates

Before sending a PR, please make sure these pass locally:

```bash
bun run check     # format + lint + typecheck
bun run test      # unit + regression tests
bun run build     # production build
```

If you change image-processing logic, also run:

```bash
bun run coverage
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
- Lint and format are enforced by Oxlint and Oxfmt. Run `bun run format` to auto-fix style issues.

## Reporting bugs

Open an issue with:

- Steps to reproduce.
- Expected vs. actual behaviour.
- Browser and OS.
- A small sample image if the bug is image-specific (and the image is yours to share).

## License

By contributing you agree that your contribution will be licensed under the MIT License (see [LICENSE](./LICENSE)).
