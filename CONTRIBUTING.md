# Contributing

## Setup

```bash
pnpm install
```

## Validation

```bash
pnpm run typecheck
pnpm run lint
pnpm run format:check
pnpm run build
pnpm run test
pnpm run verify
```

Run the example against the project's own source:

```bash
pnpm run example
```

## Commit Message Guidelines

We follow the **Conventional Commits** specification. This is **enforced** by `commitlint` and is required for automated changelog generation.

**Format:** `type(scope): subject`

**Common Types:**

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `chore`: Changes to the build process or auxiliary tools and libraries

## Release Process

Releases are managed by `release-it` and require approval before pushing or publishing.

```bash
pnpm run release
```
