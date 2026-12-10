'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { inventory, prepare } = require('../scripts/prepare-android-assets.cjs');
const catalog = Array.from({ length: 100 }, (_, i) => ({ id: i === 0 ? 'candy-drop' : `game-${i}`, title: `Game ${i}`, group: 'Puzzle', category: 'Logic', color: '#abcdef', hook: 'Play', duration: '1 min' }));
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'candy-assets-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const file of inventory(catalog).files) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, file);
  }
  return { root, output: path.join(root, 'android/app/build/generated/arcadeAssets') };
}
test('100 unique games, original entry and exact payload', () => {
  const result = inventory(catalog);
  assert.equal(result.games.length, 100);
  assert.equal(result.files.length, 305);
  assert.equal(result.games[0].entry, 'index.html');
  assert.equal(result.games[1].entry, 'games/game-1/index.html');
  assert.ok(!result.files.some(f => f.includes('README') || f.includes('node_modules')));
});
test('rejects duplicate, invalid, incomplete and missing original catalogs', () => {
  assert.throws(() => inventory(catalog.slice(1)), /100 games/);
  assert.throws(() => inventory([...catalog.slice(0, 99), catalog[0]]), /Duplicate/);
  assert.throws(() => inventory([{ ...catalog[0], id: '../escape' }, ...catalog.slice(1)]));
  assert.throws(() => inventory([{ ...catalog[0], id: 'replacement' }, ...catalog.slice(1)]), /Missing original/);
});
test('copies all assets, hashes each, removes stale files and is reproducible', t => {
  const { root, output } = fixture(t);
  const first = prepare(root, output, catalog);
  for (const item of first.files) {
    const bytes = fs.readFileSync(path.join(output, item.path));
    assert.equal(item.size, bytes.length);
    assert.equal(item.sha256, crypto.createHash('sha256').update(bytes).digest('hex'));
  }
  const manifest = fs.readFileSync(path.join(output, 'catalog.json'), 'utf8');
  fs.writeFileSync(path.join(output, 'stale.txt'), 'old');
  assert.deepEqual(prepare(root, output, catalog), first);
  assert.equal(fs.readFileSync(path.join(output, 'catalog.json'), 'utf8'), manifest);
  assert.ok(!fs.existsSync(path.join(output, 'stale.txt')));
});
test('fails without deleting previous output when an input is missing or empty', t => {
  const { root, output } = fixture(t);
  prepare(root, output, catalog);
  fs.unlinkSync(path.join(root, 'games/game-1/game.js'));
  assert.throws(() => prepare(root, output, catalog));
  assert.ok(fs.existsSync(path.join(output, 'games/game-1/game.js')));
  fs.writeFileSync(path.join(root, 'games/game-1/game.js'), '');
  assert.throws(() => prepare(root, output, catalog), /Empty asset/);
});
test('refuses unsafe output and symlinked sources', t => {
  const { root, output } = fixture(t);
  assert.throws(() => prepare(root, root, catalog), /Output must/);
  fs.unlinkSync(path.join(root, 'assets/art/game-1.svg'));
  try { fs.symlinkSync('game-2.svg', path.join(root, 'assets/art/game-1.svg')); }
  catch (err) {
    // Windows without Developer Mode cannot create symlinks; the output check above still ran.
    if (err.code === 'EPERM') { t.skip('symlinks need elevated rights on this platform'); return; }
    throw err;
  }
  assert.throws(() => prepare(root, output, catalog), /Symlink/);
});
