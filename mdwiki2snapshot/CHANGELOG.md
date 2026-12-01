# Changelog

## [Unreleased]

### Added

- Recursive Markdown (`.md`) file discovery (`collectMarkdownFiles`) that skips ignored directories and excludes the resolved output file path
- POSIX path normalization (`toPosixPath`) and deterministic path sorting (`deterministicSort`)
- Wiki directory existence check, empty-result error reporting, found file count output, and initial `CLIError` / error handling in `src/cli.ts`

### Changed

- Expanded ignored directories in `src/cli.ts` to also exclude `_agents` and `_images`
- Styled status and file-count CLI output with dimmed text

## [0.1.0] - 2026-11-30

### Added

- CLI project scaffold for `mdwiki2snapshot` with some utility npm scripts
- Initial version management idea (`scripts/sync-version.mjs`) that generates `src/version.ts` from `package.json`, integrated into lifecycle hooks.
- Initial CLI entry point (`src/cli.ts`) that recognizes two arguments - wiki directory (default `.`) and output file (default `wiki-snapshot.md`)
- High-resolution execution time telemetry
- Some CLI helpers in `src/cli.ts`:
  - Helpers using `git` to get branch and short commit SHA to be put in generated file
  - Helpers to format execution time and memory consumption
- Project documentation (`README.md`).
