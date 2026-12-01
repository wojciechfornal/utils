#!/usr/bin/env node

/**
 * Exports a local Markdown wiki directory into a single read-only snapshot
 * suitable for uploading as context to Gemini Notebook.
 *
 * Notes:
 * - In Gemini Notebook, each single source is capped at 500,000 words and 200 MB for local file uploads
 *   (with no page limit).
 *
 * @author Wojciech Fornal
 */

// Imports

import { execFileSync } from "node:child_process";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { styleText } from "node:util";
import { VERSION } from "./version.js";

// Globals, consts etc.

// My current convention is that non-content stuff, metadata etc. created by me is kept in folders starting with underscore
const IGNORED_DIRS = new Set([
  ".git",
  ".obsidian",
  "node_modules",
  "_agents",
  "_images",
]);

const BYTES_PER_KIB = 1_024;
const BYTES_PER_MIB = 1_024 * BYTES_PER_KIB;
const BYTES_PER_GIB = 1_024 * BYTES_PER_MIB;

const NS_PER_US = 1_000n;
const NS_PER_MS = 1_000_000n;
const NS_PER_S = 1_000_000_000n;

const PROGRAM_NAME = "wikimd2snapshot";

// Types and Interfaces

class CLIError extends Error {}

interface GitMetadata {
  branch: string;
  commitSHA: string;
}

interface MemorySnapshot {
  peakRssBytes: number;
  peakHeapUsedBytes: number;
  endHeapUsedBytes: number;
  endHeapTotalBytes: number;
}

interface MemoryTracker {
  sample(): void;
  finish(): MemorySnapshot;
}

// Utility functions

function runGit(args: string[], cwd: string, fallback: string): string {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch (e) {
    return fallback;
  }
}

function getGitMetadata(wikiDir: string): GitMetadata {
  return {
    branch: runGit(["rev-parse", "--abbrev-ref", "HEAD"], wikiDir, "n/a"),
    commitSHA: runGit(["rev-parse", "--short", "HEAD"], wikiDir, "untracked"),
  };
}

function formatDuration(elapsedNs: bigint): string {
  if (elapsedNs < NS_PER_US) {
    return `${elapsedNs} ns`;
  }
  if (elapsedNs < NS_PER_MS) {
    return `${(Number(elapsedNs) / 1_000).toFixed(2)} µs`;
  }
  if (elapsedNs < NS_PER_S) {
    return `${(Number(elapsedNs) / 1_000_000).toFixed(2)} ms`;
  }
  return `${(Number(elapsedNs) / 1_000_000_000).toFixed(3)} s`;
}

function formatBytes(bytes: number): string {
  if (bytes < BYTES_PER_KIB) {
    return `${bytes} B`;
  }

  if (bytes < BYTES_PER_MIB) {
    return `${(bytes / BYTES_PER_KIB).toFixed(2)} KiB`;
  }

  if (bytes < BYTES_PER_GIB) {
    return `${(bytes / BYTES_PER_MIB).toFixed(2)} MiB`;
  }

  return `${(bytes / BYTES_PER_GIB).toFixed(2)} GiB`;
}

/**
 * Recursively collects Markdown files for further ingestion.
 * @param dir The directory with Wiki
 * @param excludedAbsolutePath Prevent reading the output file
 */
async function collectMarkdownFiles(
  dir: string,
  excludedAbsolutePath: string,
): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        const nested = await collectMarkdownFiles(
          fullPath,
          excludedAbsolutePath,
        );
        results.push(...nested);
      }
      continue;
    }

    if (!entry.isFile() || !entry.name.toLocaleLowerCase().endsWith(".md")) {
      continue;
    }

    if (path.resolve(fullPath) === excludedAbsolutePath) {
      continue;
    }

    results.push(fullPath);
  }

  return results;
}

/**
 * Raw lexicographical sorting for consistent results.
 * For now it is best to zero pad numbers (eg. file-002 instead of file-2).
 * @param paths Wiki files paths
 * @returns Wiki files paths sorted
 */
function deterministicSort(paths: string[]): string[] {
  return [...paths].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function toPosixPath(filePath: string): string {
  return filePath.split(path.sep).join("/");
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error && typeof error.code === 'string';
}

// main entry point

async function main(): Promise<void> {
  const startNs = process.hrtime.bigint();
  let succeeded = false;

  const wikiDir = process.argv[2] ?? ".";
  const projectName = path.basename(wikiDir);
  const outFile = process.argv[3] ?? `${projectName}.md`;

  console.log(`${PROGRAM_NAME} ${VERSION}`);
  console.log();
  console.log(styleText("dim", `Reading Wiki at ${wikiDir}`));

  try {
    const dirStat = await stat(wikiDir);
    const excludedOutPath = path.resolve(outFile);
    const rawFiles = await collectMarkdownFiles(wikiDir, excludedOutPath);

    if (rawFiles.length === 0) {
      console.error(
        styleText("red", `Error: No Markdown files found in ${wikiDir}`),
      );
    }

    // console.log(styleText("dim", `${rawFiles.length} files found`));

    const files = deterministicSort(
      rawFiles.map((file) => toPosixPath(path.relative(wikiDir, file))),
    );

    const { branch, commitSHA } = getGitMetadata(path.resolve(wikiDir));
    const generatedAt =
      new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";

    console.log(styleText('dim', `${projectName} -- Read-Only Wiki Snapshot`));
    console.log(styleText('dim', `Generated: ${generatedAt}`));
    console.log(styleText("dim", `Git branch: ${branch}`));
    console.log(styleText("dim", `Git commit: ${commitSHA}`));
    console.log();

    const sections: string[] = [
      `# ${projectName} -- Read-Only Wiki Snapshot`,
      "---",
      `Generated: ${generatedAt}`,
      `Git Branch: ${branch}`,
      `Git Commit: ${commitSHA}`,
      `Source Directory: ${toPosixPath(wikiDir)}`,
      "---",
      "",
      "## Include files:",
      ...files.map((file) => `- '${file}'`),
    ];

    const contents = await Promise.all(
      files.map((file) => readFile(path.join(wikiDir, file), "utf-8")),
    );

    if (contents && contents.length) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const body = contents[i]?.trimEnd() ?? 'n/a';
        sections.push(
          "---",
          "",
          `<!-- SOURCE_FILE: ${file} -->`,
          `## File: \`${file}\``,
          "",
          body,
          "",
        );
      }
    }

    const output = sections.join("\n") + "\n";
    await writeFile(outFile, output, "utf-8");

    const wordCount = output.trim().split(/\s+/).length;
    console.log(
      `Created ${outFile} (${files.length} files, ${wordCount.toLocaleString("en-US")} words).`,
    );

    succeeded = true;
  } catch (error: unknown) {
    if (error instanceof CLIError) {
      console.error(styleText('red', error.message));
    } else if (isErrnoException(error) && error.code === 'ENOENT') {
      const errorPath = error.path ?? wikiDir;
      console.error(styleText("red", `The path '${errorPath}' does not exist`));
    } else if (error instanceof Error) {
      console.error(styleText("red", error.message));
    } else {
      console.error(styleText("red", String(error)));
    }
    process.exitCode = 1;
  } finally {
    const elapsedNs = process.hrtime.bigint() - startNs;
    const label = succeeded ? "Completed" : "Failed";
    console.log(styleText("dim", `${label} in ${formatDuration(elapsedNs)}`));
  }
}

main().catch((error: unknown) => {
  console.error("Failed to export wiki snapshot:", error);
  process.exitCode = 1;
});
