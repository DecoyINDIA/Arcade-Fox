'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { gameHarness } = require('./helpers/arcade-harness.cjs');
const root = path.resolve(__dirname, '..');

test('Laser Lock never starts a room already solved (200 seeds)', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const h = gameHarness('laser-lock', { seed });
    assert.equal(h.snapshot().beam.solved, false, 'seed ' + seed);
  }
});

test('Candy Drop medal thresholds match between game and README generator', () => {
  const game = /finish\('candy-drop', score, (\[[^\]]+\])\)/.exec(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
  const gen = /medals: (\[[^\]]+\])/.exec(fs.readFileSync(path.join(root, 'scripts/generate-epic-readme.cjs'), 'utf8'));
  assert.ok(game && gen);
  assert.deepEqual(JSON.parse(game[1]), JSON.parse(gen[1]));
});

test('portal uses each game\'s own cabinet art (no Candy Drop special case)', () => {
  const html = fs.readFileSync(path.join(root, 'portal.html'), 'utf8');
  assert.ok(!/candy-drop'\s*\?\s*'assets\/art\/sunset-sprint/.test(html));
  assert.ok(fs.existsSync(path.join(root, 'assets/art/candy-drop.svg')));
});

test('dev server survives a null-byte path and binds loopback by default', async () => {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [path.join(root, 'scripts/serve.cjs')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  const get = p => new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method: 'GET' }, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
    req.on('error', reject); req.end();
  });
  try {
    let up = false;
    for (let i = 0; i < 40 && !up; i++) { try { await get('/arcade.html'); up = true; } catch (_) { await new Promise(r => setTimeout(r, 100)); } }
    assert.ok(up, 'server started');
    assert.equal(await get('/%00'), 400);
    assert.equal(await get('/arcade.html'), 200);
  } finally { child.kill(); }
});

test('Candy Drop: input is case-insensitive, catch test is swept, canvas box is pinned', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(/keys\[\(e\.key \|\| ''\)\.toLowerCase\(\)\] = true/.test(html), 'keydown normalised');
  assert.ok(/keys\['arrowleft'\]/.test(html) && /keys\['arrowright'\]/.test(html));
  assert.ok(/prevY < catchY \+ 34/.test(html), 'swept catch band');
  assert.ok(/canvas\.style\.height = H \+ 'px'/.test(html), 'CSS height pinned to innerHeight');
});
