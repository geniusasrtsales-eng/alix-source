#!/usr/bin/env node
/**
 * ALIX Platform Packaging Script
 * --------------------------------
 * Bundles the full monorepo (source, configuration, database schema and
 * prebuilt frontend/backend artifacts) into a single distributable ZIP.
 *
 * Usage:
 *   npm run package          # builds all workspaces, then runs this script
 *   node scripts/create-zip.mjs
 *
 * Output:
 *   release/alix-platform-v<version>.zip
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
const VERSION = pkg.version || '1.0.0';

const STAGE_NAME = `alix-platform-v${VERSION}`;
// Stage outside the repository (Node refuses to copy a directory into a
// subdirectory of itself, so the staging area cannot live inside ROOT).
const STAGING_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'alix-package-'));
const STAGING_DIR = path.join(STAGING_ROOT, STAGE_NAME);
const RELEASE_DIR = path.join(ROOT, 'release');
const OUTPUT_FILE = path.join(RELEASE_DIR, `${STAGE_NAME}.zip`);

/** Patterns (regex, tested against repo-relative POSIX paths) to exclude from the archive. */
const EXCLUDE_PATTERNS = [
  /(^|\/)node_modules(\/|$)/,     // dependencies (restored with npm install)
  /^\.git(\/|$)/,                 // repository metadata
  /^\.package-staging(\/|$)/,     // leftover packaging working directory
  /^release(\/|$)/,               // previous release artifacts
  /^backend\/dist(\/|$)/,         // intermediate backend build output
  /^shared\/dist(\/|$)/,          // intermediate shared build output
  /^backend\/uploads(\/|$)/,      // user-uploaded media from local dev runs
  /^database\/alix\.db(-wal|-shm)?$/, // live SQLite database from local dev runs
  /\.DS_Store$/,
  /^Thumbs\.db$/,
];

/**
 * Returns true when the given repo-relative path should be copied into the archive.
 */
function shouldInclude(relPath) {
  return !EXCLUDE_PATTERNS.some((pattern) => pattern.test(relPath));
}

function log(message) {
  console.log(`📦 [package] ${message}`);
}

function assertZipAvailable() {
  try {
    execFileSync('zip', ['-v'], { stdio: 'pipe' });
  } catch {
    console.error(
      '\n❌ The "zip" command was not found on this system.\n' +
      '   Install it (e.g. "apt-get install zip" / "brew install zip") and re-run:\n' +
      '   npm run package\n'
    );
    process.exit(1);
  }
}

function clean(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(full);
    else total++;
  }
  return total;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function main() {
  assertZipAvailable();

  log(`Packaging ALIX Platform v${VERSION}...`);

  // 1. Reset the release directory (staging lives in a fresh temp dir)
  clean(RELEASE_DIR);
  fs.mkdirSync(STAGING_DIR, { recursive: true });
  fs.mkdirSync(RELEASE_DIR, { recursive: true });

  // 2. Copy project files (source, config, schema, docs + built frontend)
  fs.cpSync(ROOT, STAGING_DIR, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(ROOT, src).split(path.sep).join('/');
      if (rel === '') return true; // the root itself
      return shouldInclude(rel);
    },
  });

  // backend/dist and shared/dist are excluded above because @alix/backend and
  // @alix/shared rebuild them with `npm run build` inside the workspace.
  // frontend/dist (production bundle) IS included so the archive can be
  // served statically without an extra build step.

  const fileCount = countFiles(STAGING_DIR);

  // 3. Create the archive
  log(`Zipping ${fileCount} files...`);
  execFileSync('zip', ['-r', '-q', '-9', OUTPUT_FILE, STAGE_NAME], {
    cwd: STAGING_ROOT,
    stdio: 'pipe',
  });

  // 4. Clean up staging
  clean(STAGING_ROOT);

  const size = fs.statSync(OUTPUT_FILE).size;
  console.log('');
  console.log('========================================================');
  console.log(`✅ ALIX Platform v${VERSION} packaged successfully!`);
  console.log(`   Archive : ${path.relative(ROOT, OUTPUT_FILE)}`);
  console.log(`   Size    : ${formatBytes(size)}`);
  console.log(`   Files   : ${fileCount}`);
  console.log('========================================================');
  console.log('');
  console.log('To run from the archive:');
  console.log('  1. unzip ' + path.relative(ROOT, OUTPUT_FILE));
  console.log(`  2. cd ${STAGE_NAME}`);
  console.log('  3. npm install');
  console.log('  4. npm run dev            # local backend + frontend');
  console.log('  5. npm run package        # rebuild + repackage if you modified it');
  console.log('');
}

main();
