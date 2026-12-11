'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {
  ROOT,
  BRAND_DIR,
  FONTS,
  PALETTES,
  ensureDirs,
  assertFfmpeg,
  launchBrowser,
  makeTempDir,
  removeDirSafe,
  encodeGif,
  optimizePng,
  markHtml,
  reportAsset
} = require('./browser.cjs');

const FIXED_EPOCH_MS = 1735689600000; // 2025-01-01T00:00:00.000Z

const EXHIBITS = [
  {
    id: 'prism-breaker',
    plateRoman: 'PLATE I',
    wingLabel: 'ACTION WING · BRICK BREAKER',
    eyebrow: 'EXHIBIT I · CAT. 066 · ACTION',
    gifFigPrefix: 'FIG. 01A',
    staticFigPrefix: 'FIG. 01B',
    titleLines: ['PRISM', 'BREAKER'],
    quote: '“One paddle, four formations, and a quiet study in rebound geometry. Edge contact trades predictable center returns for sharp diagonal incisions across two-hit prisms.”',
    specs: [
      ['CATEGORY', 'Brick breaker'],
      ['SESSION', '1–3 min · 4 Formations'],
      ['MEDALS', '1,500 / 4,000 / 7,500'],
      ['CONTROLS', '← / → / Space · Drag'],
      ['SUBSTEPS', '3× collision / 1/60s'],
      ['CAPTURE', 'window.__arcade.step()']
    ],
    slugPath: 'GAMES/PRISM-BREAKER/',
    gifName: 'exhibit-prism-breaker.gif',
    gifBudget: 450 * 1024
  },
  {
    id: 'sunset-sprint',
    plateRoman: 'PLATE II',
    wingLabel: 'RACING WING · HORIZON CHASE',
    eyebrow: 'EXHIBIT II · CAT. 002 · RACING',
    gifFigPrefix: 'FIG. 02A',
    staticFigPrefix: 'FIG. 02B',
    titleLines: ['SUNSET', 'SPRINT'],
    quote: '“Six kilometres of projected coastal highway, three checkpoint gates, and slipstream boost harvested directly from the wake of oncoming traffic.”',
    specs: [
      ['CATEGORY', 'Racing'],
      ['SESSION', '1–2 min · 6.0 km'],
      ['MEDALS', '1,000 / 2,400 / 3,500'],
      ['CONTROLS', '← / → / ↑ Gas / Space'],
      ['TOUCH', 'Tilt steer · Right gas'],
      ['CAPTURE', 'window.__arcade.step()']
    ],
    slugPath: 'GAMES/SUNSET-SPRINT/',
    gifName: 'exhibit-sunset-sprint.gif',
    gifBudget: 430 * 1024
  },
  {
    id: 'orbit-guard',
    plateRoman: 'PLATE III',
    wingLabel: 'STRATEGY WING · TOWER DEFENSE',
    eyebrow: 'EXHIBIT III · CAT. 004 · STRATEGY',
    gifFigPrefix: 'FIG. 03',
    staticFigPrefix: 'FIG. 03',
    titleLines: ['ORBIT', 'GUARD'],
    quote: '“Eight tactical build pads overlooking one serpentine choke. Pulse deals focused damage, Frost slows the cluster, and Nova clears the bend.”',
    specs: [
      ['CATEGORY', 'Strategy'],
      ['SESSION', '3–5 min · 8 Waves'],
      ['MEDALS', '2,500 / 6,500 / 10,000'],
      ['CONTROLS', '← / → / T Type / B Build / N'],
      ['TURRETS', 'Pulse 90 · Frost 125 · Nova 155'],
      ['CAPTURE', 'window.__arcade.step()']
    ],
    slugPath: 'GAMES/ORBIT-GUARD/'
  }
];

function startEphemeralServer() {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json'
  };
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch (_) {
      res.writeHead(400).end();
      return;
    }
    if (pathname.includes('\0')) { res.writeHead(400).end(); return; }
    let filename = path.resolve(ROOT, '.' + pathname);
    if (!filename.startsWith(ROOT + path.sep) && filename !== ROOT) { res.writeHead(403).end(); return; }
    if (pathname.endsWith('/')) filename = path.join(filename, pathname === '/' ? 'arcade.html' : 'index.html');
    fs.readFile(filename, (error, bytes) => {
      if (error) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
      res.writeHead(200, {
        'Content-Type': types[path.extname(filename)] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(bytes);
    });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function openDeterministicTestPage(browser) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  // Freeze Date.now and suppress background rAF so window.__arcade.step() is the sole deterministic clock
  await page.addInitScript(epoch => {
    Date.now = () => epoch;
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};
  }, FIXED_EPOCH_MS);
  return page;
}

async function capturePrismBreaker(browser, baseUrl, outDir, totalFrames, exhibit) {
  const page = await openDeterministicTestPage(browser);
  await page.goto(`${baseUrl}/games/prism-breaker/index.html?test=1`, { waitUntil: 'load' });
  await page.evaluate(() => window.__arcade.start('classic'));
  await page.keyboard.press('Space');

  async function stepTracking(dt, offset) {
    const subSteps = 2;
    for (let s = 0; s < subSteps; s++) {
      const state = await page.evaluate(() => window.__arcade.inspect());
      if (state.ball.waiting > 0) await page.keyboard.press('Space');
      const targetX = state.ball.x + offset;
      if (state.paddle.x < targetX - 8) {
        await page.keyboard.down('ArrowRight');
        await page.evaluate(d => window.__arcade.step(d), dt / subSteps);
        await page.keyboard.up('ArrowRight');
      } else if (state.paddle.x > targetX + 8) {
        await page.keyboard.down('ArrowLeft');
        await page.evaluate(d => window.__arcade.step(d), dt / subSteps);
        await page.keyboard.up('ArrowLeft');
      } else {
        await page.evaluate(d => window.__arcade.step(d), dt / subSteps);
      }
    }
  }

  // Pre-warm into active brick-breaking action (~3.0s so multiple prisms shatter and drops spawn)
  for (let w = 0; w < 54; w++) {
    await stepTracking(1 / 18, w % 2 === 0 ? 16 : -16);
  }

  const canvas = page.locator('#game');
  const framePaths = [];
  let peakInfo = null;

  for (let i = 0; i < totalFrames; i++) {
    await stepTracking(1 / 12, i % 6 < 3 ? 14 : -14);

    const p = path.join(outDir, `raw_${String(i).padStart(3, '0')}.png`);
    await canvas.screenshot({ path: p });
    const after = await page.evaluate(() => window.__arcade.inspect());
    const scStr = String(after.score).padStart(5, '0');
    const remStr = String(after.bricks.length).padStart(2, '0');
    const body = `FORMATION 0${after.level}/04 · ${after.hits} HITS · ${after.drops.length} DROPS ACTIVE`;
    const telemetry = `SCORE ${scStr} · ${remStr} PRISMS REMAINING`;
    framePaths.push({
      path: p,
      fig: `${exhibit.gifFigPrefix} — ${body}`,
      staticFig: `${exhibit.staticFigPrefix} — ${body}`,
      telemetry
    });
    if (i === Math.floor(totalFrames * 0.55)) {
      peakInfo = framePaths[i];
    }
  }
  await page.close();
  return { framePaths, peakInfo };
}

async function captureSunsetSprint(browser, baseUrl, outDir, totalFrames, exhibit) {
  const page = await openDeterministicTestPage(browser);
  await page.goto(`${baseUrl}/games/sunset-sprint/index.html?test=1`, { waitUntil: 'load' });
  await page.evaluate(() => window.__arcade.start('classic'));
  await page.keyboard.down('ArrowUp');

  // Step past the 2.2s intro banner so the coastal highway horizon is unobstructed
  for (let w = 0; w < 44; w++) {
    const st = await page.evaluate(() => window.__arcade.inspect());
    const hazard = st.cars.concat(st.barriers).find(o => o.z > 0 && o.z < 95 && Math.abs(o.lane - st.x) < 0.34);
    const desired = hazard ? (hazard.lane <= 0 ? 0.55 : -0.55) : 0;
    if (st.x < desired - 0.08) {
      await page.keyboard.down('ArrowRight');
      await page.evaluate(() => window.__arcade.step(1 / 16));
      await page.keyboard.up('ArrowRight');
    } else if (st.x > desired + 0.08) {
      await page.keyboard.down('ArrowLeft');
      await page.evaluate(() => window.__arcade.step(1 / 16));
      await page.keyboard.up('ArrowLeft');
    } else {
      await page.evaluate(() => window.__arcade.step(1 / 16));
    }
  }

  const canvas = page.locator('#game');
  const framePaths = [];
  let peakInfo = null;

  for (let i = 0; i < totalFrames; i++) {
    const st = await page.evaluate(() => window.__arcade.inspect());
    const hazard = st.cars.concat(st.barriers).find(o => o.z > 0 && o.z < 110 && Math.abs(o.lane - st.x) < 0.34);
    const desired = hazard ? (hazard.lane <= 0 ? 0.58 : -0.58) : 0;
    const useBoost = !hazard && i >= 6 && i <= 18 && st.charge > 15;
    if (useBoost) await page.keyboard.down('Space');
    else await page.keyboard.up('Space');

    if (st.x < desired - 0.08) {
      await page.keyboard.down('ArrowRight');
      await page.evaluate(() => window.__arcade.step(1 / 16));
      await page.keyboard.up('ArrowRight');
    } else if (st.x > desired + 0.08) {
      await page.keyboard.down('ArrowLeft');
      await page.evaluate(() => window.__arcade.step(1 / 16));
      await page.keyboard.up('ArrowLeft');
    } else {
      await page.evaluate(() => window.__arcade.step(1 / 16));
    }

    const p = path.join(outDir, `raw_${String(i).padStart(3, '0')}.png`);
    await canvas.screenshot({ path: p });
    const after = await page.evaluate(() => window.__arcade.inspect());
    const body = `COASTAL HIGHWAY · ${Math.round(after.speed)} KM/H · GATE ${Math.min(after.checkpoint, 4)} / 4`;
    const telemetry = `${(after.distance / 1000).toFixed(2)} KM · SCORE ${String(after.score).padStart(4, '0')}`;
    framePaths.push({
      path: p,
      fig: `${exhibit.gifFigPrefix} — ${body}`,
      staticFig: `${exhibit.staticFigPrefix} — ${body}`,
      telemetry
    });
    if (i === Math.floor(totalFrames * 0.5)) {
      peakInfo = framePaths[i];
    }
  }
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowUp');
  await page.close();
  return { framePaths, peakInfo };
}

async function pressAndStep(page, key, dt = 1 / 60) {
  await page.keyboard.press(key);
  await page.evaluate(d => window.__arcade.step(d), dt);
}

async function captureOrbitGuardPeak(browser, baseUrl, outDir, exhibit) {
  const page = await openDeterministicTestPage(browser);
  await page.goto(`${baseUrl}/games/orbit-guard/index.html?test=1`, { waitUntil: 'load' });
  await page.evaluate(() => window.__arcade.start('classic'));

  // Pad 1 (choke entry): Pulse (90 credits -> 170 left)
  await pressAndStep(page, 'Space');
  // Pad 3 (center loop): Frost (125 credits -> 45 left)
  await pressAndStep(page, 'ArrowRight');
  await pressAndStep(page, 'ArrowRight');
  await pressAndStep(page, 'KeyT');
  await pressAndStep(page, 'Space');
  // Launch Wave 1 and step until turrets engage and earn credits for Nova on Pad 4
  await pressAndStep(page, 'KeyN');
  for (let s = 0; s < 190; s++) {
    await page.evaluate(() => window.__arcade.step(1 / 20));
    const st = await page.evaluate(() => window.__arcade.inspect());
    if (st.credits >= 155 && !st.towers[3]) {
      await pressAndStep(page, 'ArrowRight');
      await pressAndStep(page, 'KeyT');
      await pressAndStep(page, 'Space');
    }
    if (s >= 155 && st.kills >= 2 && st.enemies >= 2) break;
  }

  const after = await page.evaluate(() => window.__arcade.inspect());
  const rawPath = path.join(outDir, 'orbit_peak.png');
  await page.locator('#game').screenshot({ path: rawPath });
  await page.close();

  const fig = `${exhibit.staticFigPrefix} — WAVE 0${after.wave}/08 · ${after.kills} DEFEATED · ${after.enemies} ACTIVE`;
  return {
    path: rawPath,
    fig,
    staticFig: fig,
    telemetry: `REACTOR ${after.integrity}/15 · CREDITS ${after.credits}`
  };
}

function buildStaticExhibitHtml(exhibit, p, dataUri, figCaption, telemetryCaption) {
  const isDark = p.theme === 'dark';
  const placardBg = isDark ? '#f6f5f0' : '#ebe8df';
  const placardFg = '#08090b';
  const placardMuted = '#484b52';
  const placardAccent = '#1b6334';
  const placardRule = 'rgba(8, 9, 11, 0.16)';

  const specRows = exhibit.specs.map(([k, v]) => `
    <div class="spec-row">
      <span class="k">${k}</span>
      <span class="v">${v}</span>
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 920px;
    height: 520px;
    background: ${p.bg};
    color: ${p.fg};
    font-family: ${FONTS.mono};
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    width: 920px;
    height: 520px;
    padding: 20px 28px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${p.outerBorder};
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    padding-bottom: 9px;
    border-bottom: 1px solid ${p.rule};
    font-size: 9px;
    letter-spacing: 0.16em;
    color: ${p.muted};
  }
  .topbar .mid { color: ${p.accent}; font-weight: 700; }

  .gallery {
    display: grid;
    grid-template-columns: 586px 1fr;
    gap: 24px;
    align-items: stretch;
    flex: 1;
    padding: 16px 0 14px;
  }

  .stage-col {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .aperture {
    position: relative;
    padding: 6px;
    border: 1px solid ${p.rule};
    background: #08090b;
  }
  .brk { position: absolute; width: 12px; height: 12px; pointer-events: none; }
  .brk.tl { top: -1px; left: -1px; border-top: 2px solid ${p.accent}; border-left: 2px solid ${p.accent}; }
  .brk.tr { top: -1px; right: -1px; border-top: 2px solid ${p.accent}; border-right: 2px solid ${p.accent}; }
  .brk.bl { bottom: -1px; left: -1px; border-bottom: 2px solid ${p.accent}; border-left: 2px solid ${p.accent}; }
  .brk.br { bottom: -1px; right: -1px; border-bottom: 2px solid ${p.accent}; border-right: 2px solid ${p.accent}; }

  .stage-img {
    display: block;
    width: 100%;
    height: 358px;
    object-fit: cover;
  }
  .stage-caption {
    display: flex;
    justify-content: space-between;
    padding-top: 8px;
    font-size: 8.2px;
    letter-spacing: 0.11em;
    color: ${p.muted};
  }
  .stage-caption .tel {
    color: ${p.accent};
    font-weight: 700;
  }

  .placard {
    background: ${placardBg};
    color: ${placardFg};
    padding: 18px 20px 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${placardRule};
  }
  .pl-eyebrow {
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.15em;
    color: ${placardAccent};
  }
  .pl-title {
    font-family: ${FONTS.display};
    font-weight: 700;
    font-stretch: condensed;
    font-size: 46px;
    line-height: 0.88;
    letter-spacing: -0.01em;
    margin: 10px 0 10px;
    color: ${placardFg};
  }
  .pl-quote {
    font-family: ${FONTS.serif};
    font-style: italic;
    font-size: 11.5px;
    line-height: 1.48;
    color: ${placardMuted};
  }
  .spec-table {
    border-top: 1px solid ${placardRule};
    margin-top: 10px;
  }
  .spec-row {
    display: flex;
    justify-content: space-between;
    padding: 5.5px 0;
    border-bottom: 1px solid ${placardRule};
    font-size: 8px;
    letter-spacing: 0.08em;
  }
  .spec-row .k { color: ${placardMuted}; }
  .spec-row .v { color: ${placardFg}; font-weight: 700; font-variant-numeric: tabular-nums; }

  .pl-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 8px;
  }
  .pl-slug {
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: ${placardAccent};
  }

  .bottombar {
    display: flex;
    justify-content: space-between;
    padding-top: 9px;
    border-top: 1px solid ${p.rule};
    font-size: 8.5px;
    letter-spacing: 0.14em;
    color: ${p.dim};
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="topbar">
      <span>CURATED EXHIBITS · ${exhibit.plateRoman}</span>
      <span class="mid">${exhibit.wingLabel}</span>
      <span>LIVE CHROMIUM CAPTURE · 960×600 CANVAS2D</span>
    </div>

    <div class="gallery">
      <div class="stage-col">
        <div class="aperture">
          <div class="brk tl"></div><div class="brk tr"></div>
          <div class="brk bl"></div><div class="brk br"></div>
          <img class="stage-img" src="${dataUri}" alt="${exhibit.titleLines.join(' ')}">
        </div>
        <div class="stage-caption">
          <span>${figCaption}</span>
          <span class="tel">${telemetryCaption}</span>
        </div>
      </div>

      <div class="placard">
        <div>
          <div class="pl-eyebrow">${exhibit.eyebrow}</div>
          <div class="pl-title">${exhibit.titleLines.join('<br>')}</div>
          <div class="pl-quote">${exhibit.quote}</div>
        </div>

        <div>
          <div class="spec-table">${specRows}</div>
          <div class="pl-foot">
            <span class="pl-slug">${exhibit.slugPath}</span>
            ${markHtml({ size: 22, showBorder: true, borderColor: 'rgba(23,32,25,0.28)' })}
          </div>
        </div>
      </div>
    </div>

    <div class="bottombar">
      <span>ARCADE FOX · SELECTED WORKS ARCHIVE</span>
      <span>AUTHENTIC UNEDITED CANVAS2D FRAME · ZERO POST-PROCESSING FILTERS</span>
    </div>
  </div>
</body>
</html>`;
}

function buildGifPlateHtml(exhibit, dataUri, figCaption, telemetryCaption, frameIdx, totalFrames, { width = 800, height = 522, imgW = 752, imgH = 450 } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${height}px;
    background: #08090b;
    color: #f6f5f0;
    font-family: ${FONTS.mono};
    overflow: hidden;
  }
  .plate {
    width: ${width}px;
    height: ${height}px;
    padding: 12px 18px 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 2px solid #2d3139;
  }
  .top {
    display: flex;
    justify-content: space-between;
    font-size: 8.5px;
    letter-spacing: 0.13em;
    color: #9c9fa6;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba(246,245,240,0.14);
  }
  .top .mid { color: #c0f791; font-weight: 700; }
  .ap {
    position: relative;
    padding: 4px;
    border: 1px solid rgba(246,245,240,0.14);
    background: #08090b;
  }
  .brk { position: absolute; width: 11px; height: 11px; }
  .brk.tl { top: -1px; left: -1px; border-top: 2px solid #c0f791; border-left: 2px solid #c0f791; }
  .brk.tr { top: -1px; right: -1px; border-top: 2px solid #c0f791; border-right: 2px solid #c0f791; }
  .brk.bl { bottom: -1px; left: -1px; border-bottom: 2px solid #c0f791; border-left: 2px solid #c0f791; }
  .brk.br { bottom: -1px; right: -1px; border-bottom: 2px solid #c0f791; border-right: 2px solid #c0f791; }
  img { display: block; width: ${imgW}px; height: ${imgH}px; object-fit: fill; }
  .foot {
    display: flex;
    justify-content: space-between;
    font-size: 8px;
    letter-spacing: 0.10em;
    color: #9c9fa6;
    padding-top: 5px;
    border-top: 1px solid rgba(246,245,240,0.14);
  }
  .foot .tel { color: #c0f791; font-weight: 700; }
</style>
</head>
<body>
  <div class="plate">
    <div class="top">
      <span>${exhibit.eyebrow}</span>
      <span class="mid">${exhibit.titleLines.join(' ')} · 960×600 ?TEST=1</span>
      <span>F${String(frameIdx + 1).padStart(2, '0')}/${totalFrames}</span>
    </div>
    <div class="ap">
      <div class="brk tl"></div><div class="brk tr"></div>
      <div class="brk bl"></div><div class="brk br"></div>
      <img src="${dataUri}" alt="">
    </div>
    <div class="foot">
      <span>${figCaption}</span>
      <span class="tel">${telemetryCaption}</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderExhibitGif(browser, exhibit, frameInfos, tmpDir, { width = 800, height = 522, imgW = 752, imgH = 450 } = {}) {
  const compDir = path.join(tmpDir, `${exhibit.id}-comp`);
  fs.mkdirSync(compDir, { recursive: true });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  for (let i = 0; i < frameInfos.length; i++) {
    const info = frameInfos[i];
    const dataUri = 'data:image/png;base64,' + fs.readFileSync(info.path).toString('base64');
    await page.setContent(buildGifPlateHtml(exhibit, dataUri, info.fig, info.telemetry, i, frameInfos.length, { width, height, imgW, imgH }), { waitUntil: 'load' });
    await page.screenshot({ path: path.join(compDir, `c_${String(i).padStart(3, '0')}.png`) });
  }
  await page.close();

  const outGif = path.join(BRAND_DIR, exhibit.gifName);
  for (const colors of [96, 72, 56, 48]) {
    encodeGif({
      inputPattern: path.join(compDir, 'c_%03d.png'),
      fps: 12,
      outPath: outGif,
      maxColors: colors,
      dither: 'none'
    });
    if (fs.statSync(outGif).size <= exhibit.gifBudget) break;
  }
  reportAsset(exhibit.gifName, outGif);
}

async function renderExhibitStaticPair(browser, exhibit, peakInfo, tmpDir) {
  const dataUri = 'data:image/png;base64,' + fs.readFileSync(peakInfo.path).toString('base64');
  for (const theme of ['dark', 'light']) {
    const p = PALETTES[theme];
    const page = await browser.newPage({ viewport: { width: 920, height: 520 }, deviceScaleFactor: 2 });
    await page.setContent(buildStaticExhibitHtml(exhibit, p, dataUri, peakInfo.staticFig, peakInfo.telemetry), { waitUntil: 'load' });
    const rawPng = path.join(tmpDir, `exhibit-${exhibit.id}-${theme}.raw.png`);
    const outPng = path.join(BRAND_DIR, `exhibit-${exhibit.id}-${theme}.png`);
    await page.screenshot({ path: rawPng });
    await page.close();
    optimizePng(rawPng, outPng, 165 * 1024, { dither: 'sierra2_4a', targetBytes: 125 * 1024 });
    reportAsset(`exhibit-${exhibit.id}-${theme}.png`, outPng);
  }
}

async function run() {
  ensureDirs();
  assertFfmpeg();
  const tmp = makeTempDir('af-exhibits-');
  const { server, baseUrl } = await startEphemeralServer();
  const browser = await launchBrowser();

  try {
    const prismDir = path.join(tmp, 'prism');
    const sunsetDir = path.join(tmp, 'sunset');
    const orbitDir = path.join(tmp, 'orbit');
    fs.mkdirSync(prismDir, { recursive: true });
    fs.mkdirSync(sunsetDir, { recursive: true });
    fs.mkdirSync(orbitDir, { recursive: true });

    const prismData = await capturePrismBreaker(browser, baseUrl, prismDir, 40, EXHIBITS[0]);
    await renderExhibitGif(browser, EXHIBITS[0], prismData.framePaths, tmp);
    await renderExhibitStaticPair(browser, EXHIBITS[0], prismData.peakInfo, tmp);

    const sunsetData = await captureSunsetSprint(browser, baseUrl, sunsetDir, 25, EXHIBITS[1]);
    await renderExhibitGif(browser, EXHIBITS[1], sunsetData.framePaths, tmp, { width: 680, height: 454, imgW: 632, imgH: 388 });
    await renderExhibitStaticPair(browser, EXHIBITS[1], sunsetData.peakInfo, tmp);

    const orbitPeak = await captureOrbitGuardPeak(browser, baseUrl, orbitDir, EXHIBITS[2]);
    await renderExhibitStaticPair(browser, EXHIBITS[2], orbitPeak, tmp);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
    removeDirSafe(tmp);
  }
}

if (require.main === module) {
  run().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { run };
