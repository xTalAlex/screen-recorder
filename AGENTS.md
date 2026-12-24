# Agent guidelines

This repository is a dedicated package: readability is the priority.

## Code rules

- Keep every source and test file **under 100 lines**. When a file approaches the limit, extract cohesive responsibilities into dedicated modules.
- Separate code (`src/`) and tests (`test/`) into subfolders grouped by topic (`capture/`, `recording/`, `session/`, `settings/`, ...).
- Keep tests mirroring the source structure and split them by behavior when they grow too long.
- Use concise, clear docblocks to explain non-obvious functions, helpers, and types. Avoid obvious comments.
- Keep comments and documentation in English.
- Keep the public API in `src/index.ts`; internal modules may be grouped through topic-level `index.ts` files.
- Prefer small functions, explicit names, and single responsibilities.
- Do not use early returns: each function must have at most one `return`, at the end. Use structured conditionals or small helpers instead of guard returns.

## Test conventions

- Test files (`*.test.ts`) mirror the `src/` topic structure and stay under 100 lines; split them by behavior when they grow.
- Non-test support files live only inside `helpers/` folders, never loose next to `*.test.ts`.
- Scope helpers to the lowest common directory: topic `helpers/`, area-level `test/<area>/helpers/` when shared across topics, and `test/helpers/` only for cross-area utilities.
- Import helper files directly; do not add barrel `helpers/index.ts` files.
- Name helpers by responsibility: `fake<Subject>.ts`, `<subject>Mocks.ts`, `<subject>Stubs.ts`, `<subject>Harness.ts`, `<subject>Fixture.ts`, or purpose-specific utility names. Avoid generic `helpers.ts`, `stubs.ts`, `fixture.ts` and `*TestHelpers.ts`.
- Keep helpers under 100 lines with named exports; install global stubs through `install*` helpers and clean them up in tests.

## Source conventions

- Group `src/` by domain/topic (`capture/`, `recording/`, `session/`, `controller/`, ...); a topic exposes its boundary through `index.ts`, while internal subfolders are imported directly.
- Put topic-shared types in `types.ts`. State machines keep their status union, transition map and transition helpers in a dedicated `status.ts`; never assign `state.status` directly outside that module.
- Pass mutable state explicitly as the first parameter of lifecycle functions; use factory names (`createX`, `startX`, `pickX`, `resolveX`) and predicate names (`isX`).
- Use subfolders for cohesive sub-domains (`session/lifecycle/...`, `recording/webcodecs/output/...`) and keep shared error modeling in `errors/`.

## Project conventions

- Strict TypeScript, ESM modules.
- No UI dependencies; the package must remain safe to import in SSR contexts.
- `dist/` is generated and ignored: do not edit it by hand.

## Documentation

- Keep `README.md` in sync with the code. When a change affects the public API, options, defaults, lifecycle, limits, error handling, usage examples, browser support, or compatibility requirements, update the relevant README sections in the same change.
- Make targeted, accurate README edits; do not rewrite unrelated documentation.
- When adding browser or JavaScript APIs, verify that they do not increase the minimum browser versions required. Prefer feature detection with a fallback; otherwise align `browserslist`, `engines`, and the README browser support and requirements sections explicitly.
- Keep `browserslist`, `engines`, and the README browser support and requirements sections aligned whenever capability checks, browser APIs, or the build target change.

## Checks

Run the following before considering a change complete:

```bash
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build
```
