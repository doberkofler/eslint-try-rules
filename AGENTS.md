# AGENTS.md

## Project Overview

`eslint-try-rules` is a CLI that tests candidate ESLint rules against a codebase and reports their impact without changing the existing ESLint configuration.

This repository reconstructs the published npm `0.3.0` release as its baseline. Preserve compatibility with that release while reconstructing it.

## Validation

```bash
pnpm run lint
pnpm run build
pnpm run test
pnpm run ci
pnpm run example
```

## Conventions

- ESM only with strict TypeScript.
- Named exports only, except tool configuration required to use default exports.
- Tests live in `tests/` and mirror the source module names.
- Coverage thresholds are enforced at 100% for statements, branches, functions and lines.
- Dependency versions are pinned exactly with no caret or tilde ranges.
- Use the original `0.3.0` tooling stack during reconstruction; keep modernization separate from baseline reconstruction.

## Releases

Never manually modify the package version or release changelog without approval. Follow Conventional Commits for release-worthy changes.

Pushing, publishing, and creating releases require explicit approval.
