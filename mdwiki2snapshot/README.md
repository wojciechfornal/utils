# mdwiki2snapshot

CLI utility to snapshot markdown wikis.

## Prerequisites

- Node.js `>= 22`
- npm

Install project dependencies:

```bash
npm install
```

## Build and Verify Locally

### 1. Run in development mode

Run the TypeScript entry point directly via `tsx`:

```bash
npm run dev
```

To forward CLI arguments past `npm` to the script, add `--`:

```bash
npm run dev -- --help
```

### 2. Typecheck and compile to `dist/`

```bash
npm run typecheck
npm run build
```

**Expected result:** TypeScript compiles `src/` into `dist/` without errors and sets executable permissions (`chmod +x`) on `dist/cli.js`.

### 3. Run the compiled output

```bash
node dist/cli.js
```

### 4. Reset build artifacts

If build output becomes stale, remove `dist/` and rebuild:

```bash
npm run clean && npm run build
```

## Versioning

`package.json` is the single source of truth for the version, and `src/version.ts` is auto-generated from it (do not edit `src/version.ts` manually).

Ensure your Git working tree is clean, then bump the version with `npm version`:

```bash
npm version patch   # 0.0.1 -> 0.0.2
npm version minor   # 0.0.1 -> 0.1.0
npm version major   # 0.0.1 -> 1.0.0
```

Running `npm version` automatically executes the lifecycle hooks configured in [`package.json`](package.json):

1. `preversion` runs `npm run typecheck` (aborts the bump if typechecking fails).
2. `npm` updates `version` in `package.json` and `package-lock.json`.
3. `version` runs `npm run sync-version` ([`scripts/sync-version.mjs`](scripts/sync-version.mjs)) to regenerate `src/version.ts` and stages it (`git add src/version.ts`).
4. `npm` commits the updated files and creates a `vX.Y.Z` Git tag.
5. `postversion` runs `npm run build` so `dist/` reflects the new version.

Push the release commit and tag:

```bash
git push --follow-tags
```

`npm run build` also runs `sync-version` automatically via `prebuild` (and you can run `npm run sync-version` directly if `package.json` is ever edited manually).

## Where to Look

- [`package.json`](package.json) — package metadata, `bin` mapping (`mdwiki2snapshot` -> `./dist/cli.js`), and npm scripts.
- [`tsconfig.json`](tsconfig.json) — TypeScript compiler configuration (`NodeNext` ESM, `src/` -> `dist/`).
- [`src/cli.ts`](src/cli.ts) — CLI entry point.
- [`src/version.ts`](src/version.ts) — auto-generated `VERSION` constant (do not edit manually).
- [`scripts/sync-version.mjs`](scripts/sync-version.mjs) — generates `src/version.ts` from `package.json`.

## References

TBA