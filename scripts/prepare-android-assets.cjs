'use strict';
// Copy only the offline game payload; never bundle the repository or its dev tools.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
function inventory(catalog) {
  assert.equal(catalog.length, 100, 'Expected exactly 100 games');
  const ids = new Set();
  const files = ['arcade.html', 'index.html', 'assets/arcade.css', 'assets/arcade.js', 'assets/core.js', 'assets/hub.js', 'assets/favicon.svg'];
  const games = catalog.map(g => {
    assert.match(g.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!ids.has(g.id), `Duplicate game: ${g.id}`);
    ids.add(g.id);
    for (const key of ['title', 'group', 'category', 'color', 'hook', 'duration']) assert.equal(typeof g[key], 'string', `${g.id}: ${key}`);
    assert.match(g.color, /^#[0-9a-f]{6}$/i);
    const entry = g.id === 'candy-drop' ? 'index.html' : `games/${g.id}/index.html`;
    if (g.id !== 'candy-drop') files.push(entry, `games/${g.id}/game.js`);
    files.push(`assets/art/${g.id}.svg`);
    return { id: g.id, title: g.title, group: g.group, category: g.category, color: g.color, hook: g.hook, duration: g.duration, entry };
  });
  assert.ok(ids.has('candy-drop'), 'Missing original Candy Drop');
  return { games, files: [...new Set(files)].sort() };
}
function prepare(root, output, catalog) {
  root = fs.realpathSync(root);
  output = path.resolve(output);
  assert.ok(output.startsWith(root + path.sep + 'android' + path.sep + 'app' + path.sep + 'build' + path.sep), 'Output must be inside android/app/build');
  const { games, files } = inventory(catalog);
  const payload = files.map(file => {
    const source = path.join(root, file);
    assert.equal(fs.realpathSync(source), source, `Symlink not allowed: ${file}`);
    const bytes = fs.readFileSync(source);
    assert.ok(bytes.length > 0, `Empty asset: ${file}`);
    return { file, bytes, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
  });
  // Refuse symlinked output ancestors before recursively removing generated files.
  for (let p = output; p !== root; p = path.dirname(p)) {
    try { assert.ok(!fs.lstatSync(p).isSymbolicLink(), `Symlink not allowed: ${p}`); }
    catch (err) { if (err.code !== 'ENOENT') throw err; }
  }
  fs.rmSync(output, { recursive: true, force: true });
  for (const item of payload) {
    const target = path.join(output, item.file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, item.bytes);
  }
  const manifest = { schema: 1, games, files: payload.map(({ file, bytes, sha256 }) => ({ path: file, size: bytes.length, sha256 })) };
  fs.writeFileSync(path.join(output, 'catalog.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}
if (require.main === module) {
  const output = path.join(ROOT, 'android/app/build/generated/arcadeAssets');
  const result = prepare(ROOT, output, require('../assets/core.js').CATALOG);
  console.log(`Bundled ${result.games.length} games, ${result.files.length} source assets, ${result.files.reduce((sum, f) => sum + f.size, 0)} bytes`);
}
module.exports = { inventory, prepare };
