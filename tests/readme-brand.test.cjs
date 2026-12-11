'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { CATALOG, touchProfile } = require('../assets/core.js');
const { buildReadme } = require('../scripts/generate-epic-readme.cjs');
const { BRAND_FILES, BUDGETS, TOTAL_BUDGET } = require('../scripts/generate-brand-assets.cjs');
const { verifyAll, countGifFrames, stripMarkdownCode } = require('../scripts/verify-all.cjs');

const root = path.resolve(__dirname, '..');
const brandDir = path.join(root, 'assets', 'brand');
const docsAssetsDir = path.join(root, 'docs', 'assets');
const readmePath = path.join(root, 'README.md');

function extractReadmeCatalogIds(markdown) {
  const stripped = stripMarkdownCode(markdown);
  const ids = new Set();
  const patterns = [
    /(?<!!)\[[^\]]*\]\(([^)]+)\)/g,
    /<a\s+[^>]*href=["']([^"']+)["'][^>]*>/gi
  ];

  for (const re of patterns) {
    let m;
    while ((m = re.exec(stripped)) !== null) {
      const href = m[1].trim().split('#')[0].split('?')[0];
      const gameMatch = href.match(/(?:^|\/)games\/([a-z0-9-]+)\/index\.html$/);
      if (gameMatch) {
        ids.add(gameMatch[1]);
      } else if (
        href === 'https://decoyindia.github.io/Arcade-Fox/index.html' ||
        href === 'index.html'
      ) {
        ids.add('candy-drop');
      }
    }
  }
  return ids;
}

test('README.md matches buildReadme() byte-for-byte with LF line endings', () => {
  const generated = buildReadme();
  const actual = fs.readFileSync(readmePath, 'utf8');

  assert.equal(/\r\n/.test(generated), false, 'buildReadme() must emit LF line endings only');
  assert.equal(/\r\n/.test(actual), false, 'README.md must use LF line endings only');
  assert.equal(actual, generated, 'README.md must match buildReadme() byte-for-byte');
});

test('README.md includes 100/100 catalog games, truthful metrics, <picture> pairs, and GIF fallbacks', () => {
  const readme = fs.readFileSync(readmePath, 'utf8');
  const seenIds = extractReadmeCatalogIds(readme);

  assert.equal(seenIds.size, CATALOG.length, `Expected ${CATALOG.length} catalog games in README.md, got ${seenIds.size}`);
  for (const g of CATALOG) {
    assert.ok(seenIds.has(g.id), `Missing catalog game link in README.md: ${g.id}`);
  }

  // Truthful wing & architecture counts derived directly from assets/core.js
  const modularCount = CATALOG.filter(g => g.id !== 'candy-drop').length;
  const focusCount = CATALOG.filter(g => Array.isArray(g.focus) && g.focus.length === 4).length;
  const tiltCount = CATALOG.filter(g => Boolean(touchProfile(g.id).tilt)).length;
  const swipeCount = CATALOG.filter(g => Boolean(touchProfile(g.id).swipe)).length;

  assert.ok(readme.includes(`${CATALOG.length} zero-dependency`), 'README.md must state 100 games');
  assert.ok(readme.includes(`${modularCount} modular`), 'README.md must state 99 modular cabinets');
  assert.ok(readme.includes(`**${focusCount}**`), 'README.md must state 35 focus crops');
  assert.ok(readme.includes(`**${tiltCount} tilt games**`), 'README.md must state 12 tilt games');
  assert.ok(readme.includes(`**${swipeCount} swipe games**`), 'README.md must state 2 swipe games');
  assert.ok(readme.includes('**305 source assets**'), 'README.md must state 305 bundled Android source assets');

  // Verify all 4 animated GIFs have rich alt text and paired <details> static <picture> fallback
  const expectedGifs = BRAND_FILES.filter(f => f.endsWith('.gif'));
  assert.equal(expectedGifs.length, 4);
  for (const gifFile of expectedGifs) {
    const imgRe = new RegExp(`<img\\b[^>]*\\bsrc=["']assets/brand/${gifFile.replace('.', '\\.')}["'][^>]*>`, 'i');
    const imgMatch = readme.match(imgRe);
    assert.ok(imgMatch, `README.md must embed ${gifFile}`);

    const altMatch = imgMatch[0].match(/\balt=["']([^"']*)["']/i);
    assert.ok(altMatch && altMatch[1].trim().length >= 20, `${gifFile} must have descriptive alt text`);

    const after = readme.slice(imgMatch.index + imgMatch[0].length, imgMatch.index + imgMatch[0].length + 1800);
    const detailsMatch = after.match(/<details\b[^>]*>([\s\S]*?)<\/details>/i);
    assert.ok(detailsMatch, `${gifFile} must be followed by an accessible <details> static fallback`);
    assert.match(detailsMatch[1], /<picture>[\s\S]*prefers-color-scheme:\s*dark[\s\S]*prefers-color-scheme:\s*light[\s\S]*<\/picture>/i);
  }

  // Verify exact wing counts & per-wing focus crop counts from CATALOG
  const wingCounts = new Map();
  const focusByWing = new Map();
  for (const g of CATALOG) {
    wingCounts.set(g.group, (wingCounts.get(g.group) || 0) + 1);
    if (Array.isArray(g.focus) && g.focus.length === 4) {
      focusByWing.set(g.group, (focusByWing.get(g.group) || 0) + 1);
    }
  }
  for (const [wing, count] of wingCounts) {
    const unit = count === 1 ? 'Cabinet' : 'Cabinets';
    assert.ok(readme.includes(`(${count} ${unit})`), `README.md must state ${wing} count (${count} ${unit})`);
  }

  const puzzleFocusCount = focusByWing.get('Puzzle') || 0;
  const puzzleTotal = wingCounts.get('Puzzle') || 0;
  assert.equal(puzzleFocusCount, 27, 'Puzzle wing must have 27 focus crops in CATALOG');
  assert.equal(focusCount, 35, 'Total CATALOG focus crops must equal 35');
  assert.ok(
    readme.includes(`${puzzleFocusCount} of these ${puzzleTotal} boards include enlarged \`focus\` crop coordinates`),
    `README.md Quiet Logic essay must state ${puzzleFocusCount} of these ${puzzleTotal} boards have focus crops`
  );

  // Verify Exhibit catalog numbering aligns with 1-based CATALOG positions
  const exhibitExpectations = [
    { id: 'prism-breaker', roman: 'Exhibit I', title: 'Prism Breaker', expectedCat: 'Cat. 066' },
    { id: 'sunset-sprint', roman: 'Exhibit II', title: 'Sunset Sprint', expectedCat: 'Cat. 002' },
    { id: 'orbit-guard', roman: 'Exhibit III', title: 'Orbit Guard', expectedCat: 'Cat. 004' }
  ];
  for (const ex of exhibitExpectations) {
    const idx = CATALOG.findIndex(g => g.id === ex.id);
    assert.ok(idx !== -1, `Missing ${ex.id} in CATALOG`);
    const actualCat = `Cat. ${String(idx + 1).padStart(3, '0')}`;
    assert.equal(actualCat, ex.expectedCat);
    assert.ok(
      readme.includes(`### ${ex.roman} · [${ex.title}]`) && readme.includes(`*(${actualCat} ·`),
      `README.md ${ex.roman} heading must match ${actualCat}`
    );
  }
  assert.ok(readme.includes('**Exhibit I · Cat. 066 · Action.**'));
  assert.ok(readme.includes('**Exhibit II · Cat. 002 · Racing.**'));

  // Verify every <picture> block (7 PNG dark/light pairs + 1 closing SVG pair = 8) defines both dark and light <source> tags
  const pictures = [...readme.matchAll(/<picture>([\s\S]*?)<\/picture>/gi)];
  assert.equal(pictures.length, 8, `Expected 8 <picture> plates (4 standalone + 4 GIF fallbacks), found ${pictures.length}`);
  for (const [, inner] of pictures) {
    assert.match(inner, /<source\b[^>]*media=["']\(prefers-color-scheme:\s*dark\)["'][^>]*srcset=/i);
    assert.match(inner, /<source\b[^>]*media=["']\(prefers-color-scheme:\s*light\)["'][^>]*srcset=/i);
    assert.match(inner, /<img\b[^>]*alt=["'][^"']{10,}["']/i);
  }
});

test('assets/brand and docs/assets match 21-file Black Label manifest, byte parity, and size budgets', () => {
  const brandEntries = fs.readdirSync(brandDir).sort();
  const docsEntries = fs.readdirSync(docsAssetsDir).sort();
  const expectedSorted = [...BRAND_FILES].sort();

  assert.equal(BRAND_FILES.length, 21, 'Black Label manifest must define exactly 21 brand assets');
  assert.deepEqual(brandEntries, expectedSorted, 'assets/brand/ must contain exact 21 files with zero legacy leftovers');
  assert.deepEqual(docsEntries, expectedSorted, 'docs/assets/ must contain exact 21 files with zero legacy leftovers');

  let totalBytes = 0;
  for (const file of BRAND_FILES) {
    const a = fs.readFileSync(path.join(brandDir, file));
    const b = fs.readFileSync(path.join(docsAssetsDir, file));
    assert.equal(Buffer.compare(a, b), 0, `Byte-for-byte parity mismatch for ${file}`);

    totalBytes += a.length;
    const ext = path.extname(file).toLowerCase();
    const limit = BUDGETS[ext];
    assert.ok(limit, `Unexpected extension in BRAND_FILES: ${file}`);
    assert.ok(a.length > 0 && a.length <= limit, `${file} size ${a.length} B exceeds budget ${limit} B`);
  }

  assert.ok(totalBytes <= TOTAL_BUDGET, `Total assets/brand/ size ${totalBytes} B exceeds 3.0 MB (${TOTAL_BUDGET} B)`);
});

test('Pure-JS binary validation of GIF89a frames, @2x PNG IHDR dimensions, and SVG structure', () => {
  const pngDims = new Map();

  for (const file of BRAND_FILES) {
    for (const dir of [brandDir, docsAssetsDir]) {
      const fp = path.join(dir, file);
      const ext = path.extname(file).toLowerCase();

      if (ext === '.gif') {
        const buf = fs.readFileSync(fp);
        assert.equal(buf.subarray(0, 6).toString('ascii'), 'GIF89a', `${file} must have GIF89a header`);
        const w = buf.readUInt16LE(6);
        const h = buf.readUInt16LE(8);
        assert.ok(w > 0 && h > 0, `${file} must have non-zero GIF dimensions`);
        const frames = countGifFrames(buf);
        assert.ok(frames >= 10, `${file} must contain >= 10 animation frames (got ${frames})`);
      } else if (ext === '.png') {
        const buf = fs.readFileSync(fp);
        assert.ok(buf.length >= 24, `${file} truncated`);
        assert.deepEqual(
          [...buf.subarray(0, 8)],
          [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
          `${file} must have valid PNG signature`
        );
        assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${file} must start with IHDR chunk`);
        const w = buf.readUInt32BE(16);
        const h = buf.readUInt32BE(20);
        assert.equal(w, 1840, `${file} must be @2x width 1840px (got ${w})`);
        assert.ok(h > 0, `${file} height must be > 0`);
        if (dir === brandDir) pngDims.set(file, { w, h });
      } else if (ext === '.svg') {
        const svg = fs.readFileSync(fp, 'utf8');
        assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `${file} must contain valid <svg>...</svg>`);
        assert.ok(svg.includes('viewBox='), `${file} must define viewBox`);
      }
    }
  }

  // Every -dark.png / -light.png pair must share identical @2x dimensions
  for (const [file, dims] of pngDims) {
    if (file.endsWith('-dark.png')) {
      const lightFile = file.replace(/-dark\.png$/, '-light.png');
      assert.deepEqual(dims, pngDims.get(lightFile), `${file} and ${lightFile} dimensions must match`);
    }
  }
});

test('scripts/verify-all.cjs passes cleanly with 0 errors and 0 warnings without mutating files', () => {
  const readmeBefore = fs.readFileSync(readmePath);
  const brandBefore = new Map(BRAND_FILES.map(f => [f, fs.readFileSync(path.join(brandDir, f))]));

  const result = verifyAll();
  assert.equal(result.success, true);
  assert.equal(result.issues.length, 0, `Unexpected issues: ${result.issues.join('; ')}`);
  assert.equal(result.warnings.length, 0, `Unexpected warnings: ${result.warnings.join('; ')}`);
  assert.equal(result.stats.catalogCoverage, CATALOG.length);

  const stdout = execFileSync(process.execPath, [path.join(root, 'scripts', 'verify-all.cjs')], {
    cwd: root,
    encoding: 'utf8'
  });
  assert.match(stdout, /0 errors and 0 warnings/);

  assert.equal(Buffer.compare(readmeBefore, fs.readFileSync(readmePath)), 0, 'verify-all.cjs must not mutate README.md');
  for (const file of BRAND_FILES) {
    assert.equal(
      Buffer.compare(brandBefore.get(file), fs.readFileSync(path.join(brandDir, file))),
      0,
      `verify-all.cjs must not mutate ${file}`
    );
  }
});
