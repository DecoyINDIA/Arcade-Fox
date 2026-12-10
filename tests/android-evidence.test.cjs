'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseResults, record } = require('../scripts/record-android-evidence.cjs');

const xml = `<?xml version='1.0' encoding='UTF-8' ?>
<testsuite name="com.decoyindia.candyarcade.AllGamesTest" tests="4">
  <properties><property name="device" value="Pixel(AVD) - 16" /></properties>
  <testcase name="launchesPlaysPausesAndRecords[skybound]" classname="x" time="2.1" />
  <testcase name="launchesPlaysPausesAndRecords[starfall]" classname="x" time="2.4">
    <failure message="boom">AssertionError</failure>
  </testcase>
  <testcase name="launchesPlaysPausesAndRecords[candy-drop]" classname="x" time="1.0" />
  <testcase name="scoresSurviveClosingTheApp" classname="y" time="1.0" />
</testsuite>`;

const pending = id => ({ id, android_launch: 'pending', touch: 'pending', lifecycle: 'pending', persistence: 'pending', playthrough: 'pending', quality_review: 'pending' });

test('parses per-game passes and failures, ignoring other suites', () => {
  const { device, results } = parseResults(xml);
  assert.equal(device, 'Pixel(AVD) - 16');
  assert.deepEqual([...results], [['skybound', true], ['starfall', false], ['candy-drop', true]]);
});

test('records only what the suite proved, and never marks playthroughs', () => {
  const ledger = { schema: 1, evidence: { catalog_entries: 100 }, games: ['skybound', 'starfall', 'candy-drop', 'merge-lab'].map(pending) };
  const out = record(ledger, parseResults(xml), '2026-12-10');
  const byId = Object.fromEntries(out.games.map(g => [g.id, g]));
  assert.equal(byId.skybound.android_launch, 'verified');
  assert.equal(byId.skybound.lifecycle, 'pause-on-leave verified');
  assert.equal(byId.skybound.playthrough, 'pending');
  assert.equal(byId.starfall.android_launch, 'failed');
  assert.equal(byId['candy-drop'].android_launch, 'verified');
  assert.equal(byId['candy-drop'].touch, 'pending');
  assert.deepEqual(byId['merge-lab'], pending('merge-lab'));
  assert.equal(out.evidence.catalog_entries, 100);
  assert.deepEqual([out.evidence.emulator_suite.passed, out.evidence.emulator_suite.failed], [2, 1]);
  assert.deepEqual(ledger.games[0], pending('skybound'), 'input ledger is not mutated');
});
