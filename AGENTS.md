# AGENTS.md

## Project Overview

`eslint-try-rules` is a CLI that tests candidate ESLint rules against a codebase and reports their impact without changing the existing ESLint configuration.

## Validation

```bash
pnpm run verify
pnpm run test
pnpm run example
```

## Conventions

- ESM only with strict TypeScript.
- ESLint and Prettier remain the linting and formatting tools.
- Named exports only, except tool configuration required to use default exports.
- Tests live in `tests/` and mirror the source module names.
- Coverage thresholds are enforced at 100% for statements, branches, functions and lines.
- Dependency versions are pinned exactly with no caret or tilde ranges.
- Use the latest compatible dependency versions. TypeScript must remain within the range supported by `typescript-eslint`.

## Releases

Never manually modify the package version or release changelog. Both are managed by `release-it`. Use Conventional Commits to communicate release-worthy changes.

Pushing, publishing, and creating releases require explicit approval.
