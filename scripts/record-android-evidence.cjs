'use strict';
// Copies per-game results of the emulator suite (AllGamesTest JUnit XML) into production/android-ledger.json.
// Only what the suite actually checked is marked; playthroughs and quality reviews stay as they were.
const fs = require('node:fs');
const path = require('node:path');

const LEDGER = path.resolve(__dirname, '../production/android-ledger.json');
// What a passing AllGamesTest case proves for a game on the shared arcade runtime.
const RUNTIME_EVIDENCE = { android_launch: 'verified', touch: 'finger start + thumb pad on screen verified', lifecycle: 'pause-on-leave verified', persistence: 'run recorded' };
// Candy Drop has its own legacy runtime; the suite only proves it loads without errors.
const LEGACY_EVIDENCE = { android_launch: 'verified' };

function parseResults(xml) {
  const device = (xml.match(/<property name="device" value="([^"]*)"/) || [])[1] || 'unknown device';
  const results = new Map();
  for (const match of xml.matchAll(/<testcase name="launchesPlaysPausesAndRecords\[([a-z0-9-]+)\]"[^>]*?(\/>|>([\s\S]*?)<\/testcase>)/g)) {
    const body = match[3] || '';
    results.set(match[1], !/<(failure|error|skipped)\b/.test(body));
  }
  return { device, results };
}

function record(ledger, { device, results }, date) {
  const games = ledger.games.map(game => {
    if (!results.has(game.id)) return game;
    if (!results.get(game.id)) return { ...game, android_launch: 'failed' };
    return { ...game, ...(game.id === 'candy-drop' ? LEGACY_EVIDENCE : RUNTIME_EVIDENCE) };
  });
  const passed = [...results.values()].filter(Boolean).length;
  return {
    ...ledger,
    evidence: { ...ledger.evidence, emulator_suite: { device, date, passed, failed: results.size - passed, scope: 'AllGamesTest: load, real start tap, half a second of play, pause on leaving the app, run saved in storage' } },
    games,
  };
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/record-android-evidence.cjs <AllGamesTest JUnit XML>'); process.exit(2); }
  const parsed = parseResults(fs.readFileSync(file, 'utf8'));
  if (!parsed.results.size) { console.error('No AllGamesTest cases found in ' + file); process.exit(1); }
  const ledger = record(JSON.parse(fs.readFileSync(LEDGER, 'utf8')), parsed, new Date().toISOString().slice(0, 10));
  fs.writeFileSync(LEDGER, JSON.stringify(ledger, null, 2) + '\n');
  const { passed, failed } = ledger.evidence.emulator_suite;
  console.log(`Recorded ${passed} passing and ${failed} failing games from ${parsed.device}`);
  if (failed) process.exitCode = 1;
}

module.exports = { parseResults, record };
