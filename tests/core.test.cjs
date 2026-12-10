'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../assets/core.js');

function memoryAdapter(initial = null) {
  let value = initial;
  return {
    getItem(key) { if (key === 'candy-arcade-v1') return null; assert.equal(key, Core.STORAGE_KEY); return value; },
    setItem(key, next) { assert.equal(key, Core.STORAGE_KEY); value = next; },
    raw() { return value; }
  };
}

test('catalog exposes the expanded collection and preserves the original route', () => {
  assert.ok(Core.CATALOG.length >= 100);
  assert.equal(new Set(Core.CATALOG.map(game => game.id)).size, Core.CATALOG.length);
  assert.equal(Core.href(Core.CATALOG.find(game => game.id === 'candy-drop')), 'index.html');
  assert.equal(Core.href(Core.CATALOG[0], '../../'), '../../games/neon-dojo/index.html');
});

test('seeded random streams reproduce and remain in [0, 1)', () => {
  for (const seed of [0, 1, 4294967295, 'starfall:2026-11-15']) {
    const a = Core.random(seed), b = Core.random(seed);
    for (let i = 0; i < 10000; i++) {
      const value = a();
      assert.equal(value, b());
      assert.ok(value >= 0 && value < 1 && Number.isFinite(value));
    }
  }
  assert.notDeepEqual(Array.from({ length: 8 }, Core.random('today')), Array.from({ length: 8 }, Core.random('tomorrow')));
});

test('daily rotation is stable and dates use UTC boundaries', () => {
  assert.equal(Core.dayKey(new Date('2026-11-16T01:00:00+05:30')), '2026-11-15');
  assert.equal(Core.dayKey(new Date('2026-11-16T00:00:00Z')), '2026-11-16');
  assert.equal(Core.dailyGame('2026-11-15').id, Core.dailyGame('2026-11-15').id);
  assert.ok(Core.CATALOG.filter(g => g.id !== 'candy-drop').includes(Core.dailyGame('2026-11-15')));
  const picks = new Set(Array.from({ length: 730 }, (_, i) => Core.dailyGame(Core.dayKey(new Date(Date.UTC(2026, 0, i + 1)))).id));
  assert.ok(picks.size > 40, 'the daily pick rotates throughout the expanded collection');
  assert.ok(!picks.has('candy-drop'));
});

test('scores and medals handle invalid data and exact boundaries', () => {
  for (const [value, expected] of [[-20, 0], [NaN, 0], [Infinity, 0], ['broken', 0], [12.8, 13], ['42', 42], [undefined, 0]]) {
    assert.equal(Core.score(value), expected);
  }
  const thresholds = [100, 200, 300];
  for (const [value, rank] of [[0, 0], [99, 0], [100, 1], [199, 1], [200, 2], [299, 2], [300, 3], [999, 3]]) {
    assert.equal(Core.medal(value, thresholds), rank);
  }
});

test('sanitization rejects foreign IDs and malformed favorites and records', () => {
  const data = Core.sanitize({
    version: 99, sound: false, last: 'unknown',
    favorites: ['starfall', 'unknown', null, '__proto__', 'starfall', 'candy-drop'],
    games: {
      starfall: { best: -40, medals: 99, plays: 1e15, completed: 'bad', daily: { day: 'yesterday', best: 10 } },
      'merge-lab': { best: '750', medals: 2, plays: 2, completed: 1, daily: { day: '2026-11-15', best: '100', medals: 2 } },
      unknown: { best: 900000 }
    }
  });
  assert.equal(data.version, 1);
  assert.equal(data.sound, false);
  assert.equal(data.last, null);
  assert.deepEqual(data.favorites, ['starfall', 'candy-drop']);
  assert.equal(data.games.unknown, undefined);
  assert.deepEqual(data.games.starfall, { best: 0, medals: 3, plays: 1e9, completed: 0, daily: null });
  assert.equal(data.games['merge-lab'].best, 750);
  assert.equal(data.games['merge-lab'].daily.best, 100);
  assert.deepEqual(Core.sanitize(null), Core.blank());
  assert.deepEqual(Core.sanitize({ favorites: 'starfall', last: 'starfall' }).favorites, []);
});

test('storage preserves high scores and separates classic from each daily record', () => {
  const adapter = memoryAdapter(), store = Core.storage(adapter), targets = [100, 200, 300];
  store.begin('starfall');
  store.finish('starfall', 260, targets);
  store.finish('starfall', 80, targets);
  store.finish('starfall', 180, targets, 'daily', '2026-11-15');
  store.finish('starfall', 90, targets, 'daily', '2026-11-15');
  let record = store.read().games.starfall;
  assert.equal(record.best, 260);
  assert.equal(record.medals, 2);
  assert.equal(record.plays, 1);
  assert.equal(record.completed, 4);
  assert.deepEqual(record.daily, { day: '2026-11-15', best: 180, medals: 1 });
  store.finish('starfall', 50, targets, 'daily', '2026-11-16');
  record = store.read().games.starfall;
  assert.equal(record.best, 260);
  assert.deepEqual(record.daily, { day: '2026-11-16', best: 50, medals: 0 });
  assert.equal(Core.storage(adapter).read().games.starfall.best, 260, 'a new session must read the saved result');
  assert.equal(JSON.parse(adapter.raw()).last, 'starfall');
});

test('saves made under the old Candy Arcade name carry over to Arcade Fox', () => {
  const saved = {}, adapter = { getItem(key) { return saved[key] || null; }, setItem(key, next) { saved[key] = next; } };
  saved['candy-arcade-v1'] = JSON.stringify({ games: { starfall: { best: 410, medals: 2, plays: 3, completed: 1, daily: null } } });
  const store = Core.storage(adapter);
  assert.equal(store.read().games.starfall.best, 410, 'the old save must be read');
  store.change(() => {});
  assert.equal(JSON.parse(saved[Core.STORAGE_KEY]).games.starfall.best, 410, 'the next write goes to the new key');
});

test('denied browser storage falls back to useful in-memory records', () => {
  const store = Core.storage({ getItem() { throw new Error('Storage denied'); }, setItem() { throw new Error('Storage denied'); } });
  assert.doesNotThrow(() => store.read());
  store.begin('skybound');
  store.finish('skybound', 500, [100, 300, 900]);
  assert.equal(store.available(), false);
  assert.equal(store.read().games.skybound.best, 500);
  assert.equal(store.read().games.skybound.plays, 1);
  assert.equal(store.read().games.skybound.medals, 2);
});

test('finishing yesterday’s run cannot overwrite a newer daily record', () => {
  const store = Core.storage(memoryAdapter()), medals = [100, 300, 900];
  store.finish('starfall', 600, medals, 'classic');
  store.finish('starfall', 400, medals, 'daily', '2026-11-16');
  store.finish('starfall', 5000, medals, 'daily', '2026-11-15');
  const saved = store.read().games.starfall;
  assert.deepEqual(saved.daily, { day: '2026-11-16', best: 400, medals: 2 });
  assert.equal(saved.best, 600);
  assert.equal(saved.completed, 3, 'the older completed run still counts as a completed session');
});

test('malformed saved JSON can recover and be replaced without a crash', () => {
  const adapter = memoryAdapter('{ definitely not JSON'), store = Core.storage(adapter);
  assert.deepEqual(store.read(), Core.blank());
  store.finish('merge-lab', 1024, [500, 1000, 2000]);
  assert.equal(store.read().games['merge-lab'].best, 1024);
  assert.doesNotThrow(() => JSON.parse(adapter.raw()));
});

test('a failed write cannot replace a newer memory record with stale disk data', () => {
  const old = Core.blank();
  old.games.starfall = { best: 100, medals: 1, plays: 1, completed: 1, daily: null };
  const stale = JSON.stringify(old);
  const store = Core.storage({ getItem() { return stale; }, setItem() { throw new Error('Quota exceeded'); } });
  store.finish('starfall', 500, [100, 300, 900]);
  assert.equal(store.available(), false);
  assert.equal(store.read().games.starfall.best, 500);
  store.finish('starfall', 400, [100, 300, 900]);
  assert.equal(store.read().games.starfall.best, 500);
  assert.equal(store.read().games.starfall.completed, 3);
});

test('storage reads return isolated sanitized snapshots', () => {
  const store = Core.storage(memoryAdapter());
  store.finish('starfall', 500, [100, 300, 900]);
  const snapshot = store.read();
  snapshot.games.starfall.best = 999999;
  snapshot.favorites.push('unknown');
  assert.equal(store.read().games.starfall.best, 500);
  assert.deepEqual(store.read().favorites, []);
});

test('shared links point to the public site, also from the Android app origin', () => {
  assert.equal(Core.publicUrl('https://appassets.androidplatform.net/games/skybound/index.html?test=1#x'), 'https://decoyindia.github.io/candy-drop/games/skybound/index.html');
  assert.equal(Core.publicUrl('https://appassets.androidplatform.net/arcade/games/skybound/index.html'), 'https://decoyindia.github.io/candy-drop/games/skybound/index.html');
  assert.equal(Core.publicUrl('https://decoyindia.github.io/candy-drop/index.html?mode=daily'), 'https://decoyindia.github.io/candy-drop/index.html');
  assert.equal(Core.publicUrl('http://localhost:8321/arcade.html'), 'http://localhost:8321/arcade.html');
});

test('thumb stick: dead zone, eight directions and single-axis sticks', () => {
  assert.deepEqual(Core.stickDirections(5, 5, 60), [], 'A resting thumb holds nothing');
  assert.deepEqual(Core.stickDirections(40, 0, 60), ['right']);
  assert.deepEqual(Core.stickDirections(-40, 2, 60), ['left']);
  assert.deepEqual(Core.stickDirections(0, -40, 60), ['up']);
  assert.deepEqual(Core.stickDirections(30, 30, 60), ['right', 'down'], 'A diagonal holds both');
  assert.deepEqual(Core.stickDirections(40, 10, 60), ['right'], 'A slightly off-axis push stays a single direction');
  assert.deepEqual(Core.stickDirections(0, 40, 60, { x: true, y: false }), [], 'A left-right stick ignores vertical motion');
  assert.deepEqual(Core.stickDirections(40, 40, 60, { x: true, y: false }), ['right']);
});

test('tilt follows the screen as the phone rotates, measured from the starting pose', () => {
  assert.deepEqual(Core.screenTilt(10, 20, 0), { x: 20, y: 10 });
  assert.deepEqual(Core.screenTilt(10, 20, 90), { x: 10, y: 20 });
  assert.deepEqual(Core.screenTilt(10, 20, 270), { x: -10, y: -20 });
  assert.deepEqual(Core.screenTilt(10, 20, -90), { x: -10, y: -20 }, 'Negative angles are normalised');
  const rest = { x: 3, y: 40 };
  assert.deepEqual(Core.tiltAmounts({ x: 5, y: 40 }, rest), {}, 'Small wobbles do nothing');
  assert.deepEqual(Core.tiltAmounts({ x: 40, y: 40 }, rest), { right: 1 });
  const half = Core.tiltAmounts({ x: 3 - 13, y: 40 }, rest).left;
  assert.ok(half > 0.4 && half < 0.6, 'A gentle tilt steers gently');
  assert.deepEqual(Core.tiltAmounts({ x: 3, y: 70 }, rest), {}, 'Steering ignores forward tilt');
  assert.deepEqual(Core.tiltAmounts({ x: 3, y: 70 }, rest, 'roll'), { down: 1 });
  assert.deepEqual(Core.tiltAmounts({ x: 179, y: 0 }, { x: -179, y: 0 }), {}, 'Crossing ±180° is a 2° tilt, not 358°');
});

test('swipes: one clear direction or nothing', () => {
  assert.equal(Core.swipeDirection(5, 3), null);
  assert.equal(Core.swipeDirection(60, 5), 'right');
  assert.equal(Core.swipeDirection(-4, -50), 'up');
  assert.equal(Core.swipeDirection(40, 38), null, 'A diagonal is ambiguous');
});

test('touch profiles only name real controls, and phone settings are sanitised', () => {
  const fs = require('node:fs'), path = require('node:path');
  for (const game of Core.CATALOG) {
    const profile = Core.touchProfile(game.id);
    if (!Object.keys(profile).length) continue;
    const source = fs.readFileSync(path.join(__dirname, '..', 'games', game.id, 'game.js'), 'utf8');
    const has = id => source.includes(`'${id}'`); // Some games build their controls list, so look for the quoted id.
    if (profile.tilt) {
      assert.ok(['steer', 'roll'].includes(profile.tilt), game.id);
      assert.ok(has('left') && has('right'), `${game.id} tilt needs left and right controls`);
      if (profile.tilt === 'roll') assert.ok(has('up') && has('down'), `${game.id} roll needs up and down controls`);
    }
    if (profile.swipe) assert.ok(['left', 'right', 'up', 'down'].every(has), `${game.id} swipe needs four directions`);
    if (profile.primary) assert.ok(has(profile.primary), `${game.id} primary control ${profile.primary}`);
    for (const id of profile.leftThumb || []) assert.ok(has(id), `${game.id} left-thumb control ${id}`);
  }
  assert.deepEqual(Core.touchProfile('no-such-game'), {});
  const clean = Core.sanitize({ haptics: false, tilt: ['sunset-sprint', 'sunset-sprint', 'mine-garden', 7] });
  assert.equal(clean.haptics, false);
  assert.deepEqual(clean.tilt, ['sunset-sprint'], 'Only tilt-capable games are kept, once');
  assert.equal(Core.sanitize({}).haptics, true, 'Vibration is on unless turned off');
});
