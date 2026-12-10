'use strict';

/**
 * Reproducible brand & motion generator for Arcade Fox.
 * Runs the vector SVG studio and optionally re-renders the headless motion GIFs,
 * syncing every asset cleanly between assets/brand/ and docs/assets/.
 *
 * Usage:
 *   node scripts/generate-brand-assets.cjs          # regenerate SVGs & sync assets/brand -> docs/assets
 *   node scripts/generate-brand-assets.cjs --all    # full Chromium + FFmpeg motion render + sync
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const brandDir = path.join(rootDir, 'assets', 'brand');
const docsAssetsDir = path.join(rootDir, 'docs', 'assets');

fs.mkdirSync(brandDir, { recursive: true });
fs.mkdirSync(docsAssetsDir, { recursive: true });

if (process.argv.includes('--all')) {
  for (const script of [
    'render-hero.cjs',
    'render-computational.cjs',
    'render-genres.cjs',
    'render-gameplay.cjs',
    'render-architecture.cjs'
  ]) {
    console.log(`▶ Running motion-studio/${script}...`);
    execFileSync(process.execPath, [path.join(__dirname, 'motion-studio', script)], { stdio: 'inherit' });
  }
}

console.log('▶ Generating pure vector SVGs...');
execFileSync(process.execPath, [path.join(__dirname, 'motion-studio', 'render-vectors.cjs')], { stdio: 'inherit' });

const BRAND_FILES = [
  'hero-title-sequence.gif',
  'arcade-fox-banner.svg',
  'kinetic-manifesto.svg',
  'gameplay-reel.gif',
  'moire-epicycle-fox.gif',
  'cabinet-sculpture.gif',
  'genre-choreography.gif',
  'architecture-machine.gif',
  'closing-signature-dark.svg',
  'closing-signature-light.svg',
  'social-preview.svg'
];

for (const file of BRAND_FILES) {
  const src = path.join(brandDir, file);
  const dst = path.join(docsAssetsDir, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing brand asset ${src}. Run with --all to render motion GIFs.`);
  }
  fs.copyFileSync(src, dst);
}

console.log(`✔ Synced ${BRAND_FILES.length} Arcade Fox brand & motion assets to assets/brand/ and docs/assets/.`);
