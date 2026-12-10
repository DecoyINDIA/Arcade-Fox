/* Phone-play audit: does tapping the board do anything, and does phone play show board + thumb pad at once (landscape)?
   Usage: node scripts/audit-touch.cjs [slug ...]   (writes test-results/touch-audit.json) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
const { CATALOG } = require('../assets/core.js');

const ROOT = path.resolve(__dirname, '..');
const PORT = 33000 + process.pid % 20000;
const BASE = `http://127.0.0.1:${PORT}`;
const PHONE_LANDSCAPE = { width: 844, height: 390 };

async function probe(page, slug, tap) {
  // Freeze the page clock so only explicit steps advance the game; idle and tapped runs then differ only by the taps.
  await page.clock.install({ time: new Date('2026-11-15T11:59:00Z') });
  await page.goto(`${BASE}/games/${slug}/index.html?test=1&mode=daily`, { waitUntil: 'load' });
  await page.clock.pauseAt(new Date('2026-11-15T12:00:00Z'));
  await page.evaluate(() => { window.__arcade.start('daily'); window.__arcade.step(0.2); });
  await page.locator('#game').scrollIntoViewIfNeeded();
  const box = await page.locator('#game').boundingBox();
  for (let i = 0; i < 25; i++) {
    if (tap) await page.touchscreen.tap(box.x + box.width * (0.1 + 0.8 * (i % 5) / 4), box.y + box.height * (0.1 + 0.8 * Math.floor(i / 5) / 4));
    await page.evaluate(() => window.__arcade.step(0.1));
  }
  return JSON.stringify([await page.evaluate(() => window.__arcade.inspect()), await page.evaluate(() => window.__arcade.state().score)]);
}

async function layout(page, slug) {
  // A finger on "Let's play" starts full-screen phone play; board and thumb pad must share the screen.
  await page.goto(`${BASE}/games/${slug}/index.html?test=1`, { waitUntil: 'load' });
  await page.locator('#overlay-panel .button.primary').tap();
  return page.evaluate(() => {
    const visible = r => r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1;
    const canvas = document.getElementById('game').getBoundingClientRect();
    const pad = [...document.querySelectorAll('.pad-button:not(.sr-only), .pad-stick')].map(b => b.getBoundingClientRect()).filter(r => r.height);
    return { canvasVisible: visible(canvas), controlsVisible: pad.length > 0 && pad.every(visible), canvasHeight: Math.round(canvas.height), buttons: pad.length };
  });
}

(async () => {
  const slugs = process.argv.slice(2).length ? process.argv.slice(2) : CATALOG.filter(g => g.id !== 'candy-drop').map(g => g.id);
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.cjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 600));
  const browser = await chromium.launch();
  const phone = await browser.newContext({ viewport: PHONE_LANDSCAPE, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await phone.newPage();
  // Taps are probed upright, where the whole board fits on screen; layout is checked sideways.
  const upright = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  const report = [];
  try {
    for (const slug of slugs) {
      const idle = await probe(upright, slug, false), tapped = await probe(upright, slug, true);
      report.push({ id: slug, tapChangesGame: idle !== tapped, ...(await layout(page, slug)) });
      process.stdout.write('.');
    }
  } finally { await browser.close(); server.kill(); }
  fs.mkdirSync(path.join(ROOT, 'test-results'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'test-results/touch-audit.json'), JSON.stringify(report, null, 2));
  const noTap = report.filter(r => !r.tapChangesGame).map(r => r.id);
  const cramped = report.filter(r => !r.canvasVisible || !r.controlsVisible).map(r => r.id);
  console.log(`\n${report.length} games. Tapping the board does nothing in ${noTap.length}: ${noTap.join(' ')}`);
  console.log(`Board and controls not on one landscape phone screen in ${cramped.length}: ${cramped.join(' ')}`);
})();
