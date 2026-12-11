'use strict';

/**
 * Reproducible brand & motion generator for Arcade Fox — Black Label Art Edition.
 * Pure Node.js + Playwright + HTML/CSS/Canvas2D + ffmpeg (zero Python/Pillow dependency).
 *
 * Usage:
 *   node scripts/generate-brand-assets.cjs          # regenerate SVGs & sync assets/brand -> docs/assets
 *   node scripts/generate-brand-assets.cjs --all    # full Chromium + ffmpeg render of all GIFs, @2x PNG plates & SVGs + sync
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const brandDir = path.join(rootDir, 'assets', 'brand');
const docsAssetsDir = path.join(rootDir, 'docs', 'assets');

const BRAND_FILES = [
  // 4 Animated GIFs
  'hero-exhibition.gif',
  'exhibit-prism-breaker.gif',
  'exhibit-sunset-sprint.gif',
  'systems-aperture.gif',
  // 7 Static <picture> Light/Dark @2x PNG Pairs (14 files)
  'hero-poster-dark.png',
  'hero-poster-light.png',
  'provenance-plate-dark.png',
  'provenance-plate-light.png',
  'chapters-plate-dark.png',
  'chapters-plate-light.png',
  'exhibit-prism-breaker-dark.png',
  'exhibit-prism-breaker-light.png',
  'exhibit-sunset-sprint-dark.png',
  'exhibit-sunset-sprint-light.png',
  'exhibit-orbit-guard-dark.png',
  'exhibit-orbit-guard-light.png',
  'systems-plate-dark.png',
  'systems-plate-light.png',
  // 3 Pure SVGs
  'closing-signature-dark.svg',
  'closing-signature-light.svg',
  'social-preview.svg'
];

const BUDGETS = {
  '.gif': 600 * 1024,
  '.png': 250 * 1024,
  '.svg': 40 * 1024
};
const TOTAL_BUDGET = 3 * 1024 * 1024; // 3.0 MiB (3,145,728 bytes)

function pruneSuperseded(dir) {
  if (!fs.existsSync(dir)) return;
  const keep = new Set(BRAND_FILES);
  for (const entry of fs.readdirSync(dir)) {
    if (!keep.has(entry)) {
      fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
      console.log(`  ✕ Removed superseded ${path.relative(rootDir, path.join(dir, entry))}`);
    }
  }
}

async function main() {
  fs.mkdirSync(brandDir, { recursive: true });
  fs.mkdirSync(docsAssetsDir, { recursive: true });

  if (process.argv.includes('--all')) {
    for (const script of [
      'render-hero.cjs',
      'render-provenance-chapters.cjs',
      'render-exhibits.cjs',
      'render-systems.cjs'
    ]) {
      console.log(`▶ Running motion-studio/${script}...`);
      execFileSync(process.execPath, [path.join(__dirname, 'motion-studio', script)], { stdio: 'inherit' });
    }
  }

  console.log('▶ Generating pure vector SVGs...');
  execFileSync(process.execPath, [path.join(__dirname, 'motion-studio', 'render-vectors.cjs')], { stdio: 'inherit' });

  pruneSuperseded(brandDir);
  pruneSuperseded(docsAssetsDir);

  let totalBytes = 0;
  for (const file of BRAND_FILES) {
    const src = path.join(brandDir, file);
    const dst = path.join(docsAssetsDir, file);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing brand asset ${src}. Run with --all to render all motion GIFs and static plates.`);
    }
    const size = fs.statSync(src).size;
    totalBytes += size;
    const ext = path.extname(file).toLowerCase();
    const limit = BUDGETS[ext];
    if (limit && size > limit) {
      throw new Error(`Budget exceeded for ${file}: ${size} bytes > ${limit} bytes`);
    }
    fs.copyFileSync(src, dst);
  }

  if (totalBytes > TOTAL_BUDGET) {
    throw new Error(`Total assets/brand/ payload exceeded 3.0 MB: ${totalBytes} bytes > ${TOTAL_BUDGET} bytes`);
  }

  console.log(`\n✔ Synced ${BRAND_FILES.length} Black Label brand assets to assets/brand/ and docs/assets/ (${(totalBytes / (1024 * 1024)).toFixed(2)} MB / ${totalBytes} B).`);
}

if (require.main === module) {
  main().catch(err => {
    console.error(err.message || err);
    process.exit(1);
  });
}

module.exports = { BRAND_FILES, BUDGETS, TOTAL_BUDGET };
