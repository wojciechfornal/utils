# Changelog

## [Unreleased]

### Added

- Recursive Markdown (`.md`) file discovery (`collectMarkdownFiles`) that skips ignored directories and excludes the resolved output file path
- POSIX path normalization (`toPosixPath`) and deterministic path sorting (`deterministicSort`)
- Wiki directory existence check, empty-result error reporting, found file count output, and initial `CLIError` / error handling in `src/cli.ts`
- Snapshot composition and file output in `src/cli.ts` with header metadata (UTC timestamp, Git branch, Git commit SHA, source directory), included-files list, and per-file `SOURCE_FILE` sections
- CLI output displaying snapshot metadata (title, generation timestamp, Git branch/commit) and final file and word counts
- `isErrnoException` helper in `src/cli.ts` for typed `NodeJS.ErrnoException` checks

### Changed

- Expanded ignored directories in `src/cli.ts` to also exclude `_agents` and `_images`
- Styled status and file-count CLI output with dimmed text
- Derived default output filename from the wiki directory basename (`<projectName>.md`) instead of `wiki-snapshot.md`
- Scoped `runGit` and `getGitMetadata` to execute against the resolved wiki directory (`cwd`) instead of the current working directory
- Computed normalized POSIX file paths relative to `wikiDir` instead of `process.cwd()`

### Fixed

- Error handling in `src/cli.ts` now logs `CLIError` messages, reports the specific missing `ENOENT` path (`error.path ?? wikiDir`), and displays general error messages instead of attributing all errors to a missing `wikiDir`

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
