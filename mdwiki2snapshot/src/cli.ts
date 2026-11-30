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

const IGNORED_DIRS = new Set([".git", ".obsidian", "node_modules"]);

const BYTES_PER_KIB = 1_024;
const BYTES_PER_MIB = 1_024 * BYTES_PER_KIB;
const BYTES_PER_GIB = 1_024 * BYTES_PER_MIB;

const NS_PER_US = 1_000n;
const NS_PER_MS = 1_000_000n;
const NS_PER_S = 1_000_000_000n;

const PROGRAM_NAME = "wikimd2snapshot";

// Types and Interfaces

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

function runGit(args: string[], fallback: string): string {
  try {
    return execFileSync("git", args, {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch (e) {
    return fallback;
  }
}

function getGitMetadata(): GitMetadata {
  return {
    branch: runGit(["rev-parse", "--abbrev-ref", "HEAD"], "n/a"),
    commitSHA: runGit(["rev-parse", "--short", "HEAD"], "untracked"),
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

// main entry point

async function main(): Promise<void> {
  
  const startNs = process.hrtime.bigint();
  let succeeded = false;

  try {

    const wikiDir = process.argv[2] ?? ".";
    const outFile = process.argv[3] ?? "wiki-snapshot.md";

    console.log(`${PROGRAM_NAME} ${VERSION}`);
    console.log(`Reading Wiki at ${wikiDir}`);

    succeeded = true;

  } finally {

    const elapsedNs = process.hrtime.bigint() - startNs;
    const label = succeeded ? 'Completed' : 'Failed';
    console.log(styleText('dim', `${label} in ${formatDuration(elapsedNs)}`));

  }  

}

main().catch((error: unknown) => {
  console.error("Failed to export wiki snapshot:", error);
  process.exitCode = 1;
});
