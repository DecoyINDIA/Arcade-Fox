'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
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

function buildPosterHtml(p) {
  const isDark = p.theme === 'dark';
  const sealCaption = isDark
    ? 'TILT -8.0°<br>2×2 GRID<br>#C0F791'
    : 'TILT -8.0°<br>2×2 GRID<br>#C0F791 · #1B6334';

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
    position: relative;
    width: 920px;
    height: 520px;
    padding: 26px 34px 22px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${p.outerBorder};
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 11px;
    border-bottom: 1px solid ${p.rule};
    font-size: 9.5px;
    letter-spacing: 0.16em;
    color: ${p.muted};
  }
  .topbar .mid {
    color: ${p.accent};
    font-weight: 700;
  }
  .main {
    display: grid;
    grid-template-columns: 540px 1fr;
    gap: 34px;
    align-items: stretch;
    flex: 1;
    padding: 22px 0 18px;
  }
  .aperture {
    position: relative;
    border: 1px solid ${p.rule};
    padding: 24px 26px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: ${isDark ? '#0b0d11' : '#f2f0e8'};
  }
  /* Corner registration brackets */
  .brk { position: absolute; width: 14px; height: 14px; pointer-events: none; }
  .brk.tl { top: -1px; left: -1px; border-top: 2px solid ${p.accent}; border-left: 2px solid ${p.accent}; }
  .brk.tr { top: -1px; right: -1px; border-top: 2px solid ${p.accent}; border-right: 2px solid ${p.accent}; }
  .brk.bl { bottom: -1px; left: -1px; border-bottom: 2px solid ${p.accent}; border-left: 2px solid ${p.accent}; }
  .brk.br { bottom: -1px; right: -1px; border-bottom: 2px solid ${p.accent}; border-right: 2px solid ${p.accent}; }
  /* Midpoint aperture hairlines */
  .tick-t { position: absolute; top: -5px; left: 50%; width: 1px; height: 9px; background: ${p.ruleStrong}; }
  .tick-b { position: absolute; bottom: -5px; left: 50%; width: 1px; height: 9px; background: ${p.ruleStrong}; }
  .tick-l { position: absolute; left: -5px; top: 50%; width: 9px; height: 1px; background: ${p.ruleStrong}; }
  .tick-r { position: absolute; right: -5px; top: 50%; width: 9px; height: 1px; background: ${p.ruleStrong}; }

  .ap-head {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    letter-spacing: 0.16em;
    color: ${p.muted};
  }
  .ap-head .cat { color: ${p.accent}; font-weight: 700; }

  .wordmark {
    font-family: ${FONTS.display};
    font-weight: 700;
    font-stretch: condensed;
    font-size: 132px;
    line-height: 0.85;
    letter-spacing: -0.025em;
    color: ${p.fg};
    margin: 6px 0 4px;
    text-transform: uppercase;
  }
  .wordmark .period {
    display: inline-block;
    width: 17px;
    height: 17px;
    background: ${p.accent};
    margin-left: 6px;
    vertical-align: baseline;
  }

  .ap-foot {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .tagline-row {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.22em;
    color: ${p.fg};
  }
  .tagline-rule {
    width: 34px;
    height: 2px;
    background: ${p.accent};
  }
  .ap-meta {
    display: flex;
    justify-content: space-between;
    font-size: 8px;
    letter-spacing: 0.10em;
    white-space: nowrap;
    color: ${p.dim};
  }

  .right-col {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .seal-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 18px;
    border-bottom: 1px solid ${p.rule};
  }
  /* Open registration crosshairs around the -8 deg mark (zero enclosing rectangular box) */
  .crosshair-stage {
    position: relative;
    width: 112px;
    height: 92px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ch-h-l, .ch-h-r {
    position: absolute;
    top: 50%;
    height: 1px;
    width: 16px;
    background: ${p.ruleStrong};
  }
  .ch-h-l { left: 0; }
  .ch-h-r { right: 0; }
  .ch-v-t, .ch-v-b {
    position: absolute;
    left: 50%;
    width: 1px;
    height: 12px;
    background: ${p.ruleStrong};
  }
  .ch-v-t { top: 0; }
  .ch-v-b { bottom: 0; }

  .seal-meta {
    text-align: right;
    font-size: 8.5px;
    line-height: 1.75;
    letter-spacing: 0.15em;
    color: ${p.muted};
  }
  .seal-meta .label {
    color: ${p.accent};
    font-weight: 700;
  }

  .quote {
    font-family: ${FONTS.serif};
    font-style: italic;
    font-size: 13.5px;
    line-height: 1.56;
    color: ${p.fg};
    padding: 14px 0;
  }

  .ledger {
    border-top: 1px solid ${p.rule};
  }
  .ledger-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 7px 0;
    border-bottom: 1px solid ${p.rule};
    font-size: 8.5px;
    letter-spacing: 0.14em;
  }
  .ledger-row .k { color: ${p.muted}; }
  .ledger-row .v { color: ${p.fg}; font-weight: 700; font-variant-numeric: tabular-nums; }

  .bottombar {
    display: flex;
    justify-content: space-between;
    padding-top: 11px;
    border-top: 1px solid ${p.rule};
    font-size: 8.5px;
    letter-spacing: 0.15em;
    color: ${p.dim};
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="topbar">
      <span>2024–2026 · MONOGRAPH NO. 01</span>
      <span class="mid">BLACK LABEL ART EDITION</span>
      <span>STAGE 960×600 · 60HZ · ZERO DEPENDENCIES</span>
    </div>

    <div class="main">
      <div class="aperture">
        <div class="brk tl"></div><div class="brk tr"></div>
        <div class="brk bl"></div><div class="brk br"></div>
        <div class="tick-t"></div><div class="tick-b"></div>
        <div class="tick-l"></div><div class="tick-r"></div>

        <div class="ap-head">
          <span>APERTURE 16:10 · 960 × 600 LOGICAL PLANE</span>
          <span class="cat">CAT. 001 – 100</span>
        </div>

        <div class="wordmark">ARCADE<br>FOX<span class="period"></span></div>

        <div class="ap-foot">
          <div class="tagline-row">
            <span class="tagline-rule"></span>
            <span>ONE HUNDRED PLAYABLE WORLDS</span>
          </div>
          <div class="ap-meta">
            <span>HTML5 CANVAS2D · WEB AUDIO · MULBERRY32 PRNG</span>
            <span>BLACK LABEL EDITION · ARCHIVAL RELEASE</span>
          </div>
        </div>
      </div>

      <div class="right-col">
        <div class="seal-row">
          <div class="crosshair-stage">
            <span class="ch-h-l"></span><span class="ch-h-r"></span>
            <span class="ch-v-t"></span><span class="ch-v-b"></span>
            ${markHtml({
              size: 56,
              showBorder: !isDark,
              borderColor: 'rgba(23,32,25,0.30)'
            })}
          </div>
          <div class="seal-meta">
            <div class="label">LACQUER SEAL</div>
            ${sealCaption}
          </div>
        </div>

        <div class="quote">
          “From one 2024 Candy Drop loop to ninety-nine modular Canvas2D cabinets—authored on a single 960×600 optical stage without frameworks or external assets.”
        </div>

        <div class="ledger">
          <div class="ledger-row"><span class="k">CATALOGUE</span><span class="v">100 GAMES (99 + 1)</span></div>
          <div class="ledger-row"><span class="k">CULTURAL WINGS</span><span class="v">08 CHAPTERS</span></div>
          <div class="ledger-row"><span class="k">FOCUS CROPS</span><span class="v">35 ENLARGED BOARDS</span></div>
          <div class="ledger-row"><span class="k">TOUCH TUNING</span><span class="v">12 TILT · 02 SWIPE</span></div>
          <div class="ledger-row"><span class="k">ANDROID OFFLINE</span><span class="v">305 BUNDLED ASSETS</span></div>
        </div>
      </div>
    </div>

    <div class="bottombar">
      <span>PROVENANCE: CANDY DROP (2024) → ARCADE FOX</span>
      <span>OPEN WEB · GITHUB PAGES · ANDROID WEBVIEW (MIN SDK 26 / TARGET SDK 36)</span>
    </div>
  </div>
</body>
</html>`;
}

const MOTION_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; }
  html, body { width: 960px; height: 540px; background: #08090b; overflow: hidden; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas id="c" width="960" height="540"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 540;

const FONTS = {
  display: "'Bahnschrift', 'DIN Condensed', 'Arial Narrow', 'Liberation Sans Narrow', sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "'Cascadia Mono', Consolas, 'Liberation Mono', monospace"
};

const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;

const CHAPTER_WEIGHTS = [30, 19, 13, 12, 12, 8, 5, 1];

function drawSeal(cx, cy, size, deg) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(deg * Math.PI / 180);
  const r = size * 0.28125;
  ctx.fillStyle = '#c0f791';
  ctx.beginPath();
  ctx.roundRect(-size/2, -size/2, size, size, r);
  ctx.fill();

  const tile = size * 0.21875;
  const gap = size * 0.09375;
  const off = gap / 2 + tile / 2;
  const rt = Math.max(2, tile * 0.28);
  ctx.fillStyle = '#172019';
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(sx * off - tile/2, sy * off - tile/2, tile, tile, rt);
      ctx.fill();
    }
  }
  ctx.restore();
}

window.renderFrame = function(t) {
  // Obsidian ground + dual-polarity gallery mat edge
  ctx.fillStyle = '#08090b';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#2d3139';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  // Subtle architectural datum cross-axes
  ctx.strokeStyle = 'rgba(246,245,240,0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, H/2); ctx.lineTo(W, H/2);
  ctx.moveTo(W/2, 0); ctx.lineTo(W/2, H);
  ctx.stroke();

  // Top monograph rule
  ctx.strokeStyle = 'rgba(246,245,240,0.14)';
  ctx.beginPath(); ctx.moveTo(36, 44); ctx.lineTo(W - 36, 44); ctx.stroke();

  let phaseLabel = '01 · CANDY DROP ORIGIN';
  if (t >= 0.22 && t < 0.48) phaseLabel = '02 · APERTURE CALIBRATION';
  else if (t >= 0.48 && t < 0.78) phaseLabel = '03 · 100 WORLDS LOCKED';
  else if (t >= 0.78) phaseLabel = '04 · EXHIBITION CYCLE';

  ctx.font = '700 10px ' + FONTS.mono;
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('2024–2026 · BLACK LABEL EDITION', 36, 30);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c0f791';
  ctx.fillText(phaseLabel, W / 2, 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('STAGE 960×600 · 60HZ', W - 36, 30);
  ctx.textAlign = 'left';

  // Aperture calibration inset (smooth, always visible & authoritative)
  let inset = 0;
  if (t < 0.22) {
    inset = lerp(0, 12, easeInOutCubic(seg(t, 0.04, 0.22)));
  } else if (t < 0.48) {
    inset = lerp(12, 22, easeOutCubic(seg(t, 0.22, 0.48)));
  } else if (t < 0.78) {
    inset = 22;
  } else {
    inset = lerp(22, 0, easeInOutCubic(seg(t, 0.78, 0.96)));
  }

  const ax = 44 + inset;
  const ay = 64 + inset * 0.45;
  const aw = W - 88 - inset * 2;
  const ah = 426 - inset * 0.9;

  // Inner aperture lacquer plate
  ctx.fillStyle = '#0c0e13';
  ctx.fillRect(ax, ay, aw, ah);
  ctx.strokeStyle = 'rgba(246,245,240,0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ax, ay, aw, ah);

  // Mint corner brackets
  const bl = 18;
  ctx.strokeStyle = '#c0f791';
  ctx.lineWidth = 2;
  const corners = [
    [ax, ay + bl, ax, ay, ax + bl, ay],
    [ax + aw - bl, ay, ax + aw, ay, ax + aw, ay + bl],
    [ax, ay + ah - bl, ax, ay + ah, ax + bl, ay + ah],
    [ax + aw - bl, ay + ah, ax + aw, ay + ah, ax + aw, ay + ah - bl]
  ];
  for (const [x1,y1,x2,y2,x3,y3] of corners) {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.stroke();
  }

  // Left Monumental Display Lockup (100% crisp & stationary in every frame)
  const titleX = ax + 38;
  ctx.fillStyle = '#f6f5f0';
  ctx.font = '700 118px ' + FONTS.display;
  ctx.fillText('ARCADE', titleX, ay + 150);
  ctx.fillText('FOX', titleX, ay + 258);

  // Mint period square
  const foxWidth = ctx.measureText('FOX').width;
  ctx.fillStyle = '#c0f791';
  ctx.fillRect(titleX + foxWidth + 8, ay + 240, 17, 17);

  // Editorial subtitle + hairline
  const subY = ay + ah - 42;
  ctx.fillStyle = '#c0f791';
  ctx.fillRect(titleX, subY - 5, 32, 2);
  ctx.fillStyle = '#f6f5f0';
  ctx.font = '700 10.5px ' + FONTS.mono;
  ctx.fillText('ONE HUNDRED PLAYABLE WORLDS', titleX + 44, subY);

  // Right vertical divider inside aperture
  const splitX = ax + aw - 290;
  ctx.strokeStyle = 'rgba(246,245,240,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(splitX, ay + 26); ctx.lineTo(splitX, ay + ah - 26); ctx.stroke();

  // Top-right open registration crosshairs + -8 deg mark
  const sealCx = splitX + 145;
  const sealCy = ay + 76;
  ctx.strokeStyle = 'rgba(246,245,240,0.22)';
  ctx.beginPath();
  ctx.moveTo(sealCx - 54, sealCy); ctx.lineTo(sealCx - 36, sealCy);
  ctx.moveTo(sealCx + 36, sealCy); ctx.lineTo(sealCx + 54, sealCy);
  ctx.moveTo(sealCx, sealCy - 44); ctx.lineTo(sealCx, sealCy - 30);
  ctx.moveTo(sealCx, sealCy + 30); ctx.lineTo(sealCx, sealCy + 44);
  ctx.stroke();

  const sealRot = -8 + Math.sin(t * Math.PI * 2) * 1.8;
  drawSeal(sealCx, sealCy, 52, sealRot);

  // Candy Drop Single Trajectory Channel -> Receptor Paddle -> 100 Lock
  const laneX = splitX + 54;
  const dropTopY = ay + 144;
  const paddleY = ay + 278;

  // Vertical datum rail
  ctx.strokeStyle = 'rgba(246,245,240,0.14)';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(laneX, dropTopY);
  ctx.lineTo(laneX, paddleY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Calculate orb progress & impact ripple
  let orbY = dropTopY;
  let orbAlpha = 1;
  let rippleP = 0;
  let paddleBoost = 0;
  if (t < 0.36) {
    const p = easeInOutCubic(seg(t, 0.02, 0.36));
    orbY = lerp(dropTopY, paddleY - 10, p);
  } else if (t < 0.52) {
    orbY = paddleY - 10;
    rippleP = seg(t, 0.36, 0.52);
    paddleBoost = Math.sin(rippleP * Math.PI) * 4;
  } else if (t < 0.78) {
    orbY = paddleY - 10;
    orbAlpha = 0.92;
  } else {
    const p = easeInOutCubic(seg(t, 0.78, 0.96));
    orbY = lerp(paddleY - 10, dropTopY, p);
  }

  // Receptor paddle (Candy Drop catcher)
  ctx.fillStyle = t >= 0.36 && t < 0.78 ? '#c0f791' : '#f6f5f0';
  ctx.beginPath();
  ctx.roundRect(laneX - 24, paddleY + paddleBoost, 48, 7, 3.5);
  ctx.fill();

  // Impact ripple ring
  if (rippleP > 0 && rippleP < 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(192,247,145,' + (1 - rippleP).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(laneX, paddleY - 6, lerp(6, 28, easeOutCubic(rippleP)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Falling Candy orb + clean trail dots
  ctx.save();
  ctx.globalAlpha = orbAlpha;
  if (t < 0.36) {
    for (let k = 1; k <= 3; k++) {
      const ty = Math.max(dropTopY, orbY - k * 14);
      ctx.fillStyle = 'rgba(192,247,145,' + (0.38 - k * 0.09) + ')';
      ctx.beginPath(); ctx.arc(laneX, ty, 3 - k * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#c0f791';
  ctx.beginPath(); ctx.arc(laneX, orbY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#08090b';
  ctx.beginPath(); ctx.arc(laneX, orbY, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Trajectory micro-label
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillStyle = '#6c7078';
  ctx.fillText('ORIGIN', laneX - 18, dropTopY - 10);

  // Counter Roll (001 -> 100) right of lane
  let countVal = 1;
  if (t >= 0.24 && t < 0.48) {
    countVal = Math.round(lerp(1, 100, easeOutCubic(seg(t, 0.24, 0.48))));
  } else if (t >= 0.48 && t < 0.78) {
    countVal = 100;
  } else if (t >= 0.78) {
    countVal = Math.round(lerp(100, 1, easeInOutCubic(seg(t, 0.78, 0.96))));
  }
  const counterStr = String(countVal).padStart(3, '0');

  const countX = splitX + 248;
  ctx.textAlign = 'right';
  ctx.font = '700 56px ' + FONTS.display;
  ctx.fillStyle = countVal === 100 ? '#c0f791' : '#f6f5f0';
  ctx.fillText(counterStr, countX, ay + 244);

  ctx.font = '700 9px ' + FONTS.mono;
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText(countVal === 1 ? 'CANDY DROP (2024)' : 'CABINETS INDEXED', countX, ay + 266);

  // 8-Wing Ruled Index Ticks below counter (aligned, zero bars)
  const tickBaseX = splitX + 122;
  const tickY = ay + 292;
  ctx.textAlign = 'left';
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillStyle = '#8b8f97';
  ctx.fillText('8 WINGS · 30·19·13·12·12·08·05·01', tickBaseX - 24, tickY);

  const litWings = countVal === 1 ? 1 : Math.min(8, Math.ceil((countVal / 100) * 8));
  for (let w = 0; w < 8; w++) {
    const wx = tickBaseX + w * 14;
    const active = w < litWings;
    ctx.fillStyle = active ? '#c0f791' : 'rgba(246,245,240,0.18)';
    ctx.fillRect(wx, tickY + 12, 6, active ? 12 : 7);
  }

  // Right column bottom provenance note
  ctx.font = 'italic 12px ' + FONTS.serif;
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('Zero dependencies · Browser & Android', splitX + 26, ay + ah - 42);

  // Footer colophon bar
  ctx.strokeStyle = 'rgba(246,245,240,0.14)';
  ctx.beginPath(); ctx.moveTo(36, 504); ctx.lineTo(W - 36, 504); ctx.stroke();
  ctx.font = '700 9px ' + FONTS.mono;
  ctx.fillStyle = '#6c7078';
  ctx.fillText('PROVENANCE: CANDY DROP (2024) → 99 MODULAR WORLDS', 36, 522);
  ctx.textAlign = 'right';
  ctx.fillText('16:10 GATE · ' + (countVal === 100 ? 'LOCKED' : 'CALIBRATING'), W - 36, 522);
  ctx.textAlign = 'left';
};
</script>
</body>
</html>`;

async function run() {
  ensureDirs();
  assertFfmpeg();
  const tmp = makeTempDir('af-hero-');
  const browser = await launchBrowser();

  try {
    // 1. Render Dark & Light Static Posters (@2x -> 1840x1040)
    for (const theme of ['dark', 'light']) {
      const p = PALETTES[theme];
      const page = await browser.newPage({ viewport: { width: 920, height: 520 }, deviceScaleFactor: 2 });
      await page.setContent(buildPosterHtml(p), { waitUntil: 'load' });
      const rawPng = path.join(tmp, `hero-poster-${theme}.raw.png`);
      const outPng = path.join(BRAND_DIR, `hero-poster-${theme}.png`);
      await page.screenshot({ path: rawPng });
      await page.close();
      optimizePng(rawPng, outPng, 250 * 1024, { dither: 'none', targetBytes: 95 * 1024 });
      reportAsset(`hero-poster-${theme}.png`, outPng);
    }

    // 2. Render Hero Exhibition GIF (60 frames @ 16fps)
    const framesDir = path.join(tmp, 'frames');
    fs.mkdirSync(framesDir, { recursive: true });
    const htmlPath = path.join(tmp, 'hero-motion.html');
    fs.writeFileSync(htmlPath, MOTION_HTML);

    const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'load' });

    const totalFrames = 48;
    for (let i = 0; i < totalFrames; i++) {
      await page.evaluate(t => window.renderFrame(t), i / totalFrames);
      await page.screenshot({ path: path.join(framesDir, `f_${String(i).padStart(3, '0')}.png`) });
    }
    await page.close();

    const outGif = path.join(BRAND_DIR, 'hero-exhibition.gif');
    encodeGif({
      inputPattern: path.join(framesDir, 'f_%03d.png'),
      fps: 15,
      outPath: outGif,
      maxColors: 32,
      dither: 'none'
    });
    reportAsset('hero-exhibition.gif', outGif);
  } finally {
    await browser.close();
    removeDirSafe(tmp);
  }
}

if (require.main === module) {
  run().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { run };
