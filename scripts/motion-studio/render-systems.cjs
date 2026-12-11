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
  reportAsset
} = require('./browser.cjs');

function waveSvg(type, stroke, w = 114, h = 24) {
  const mid = h / 2;
  let d = '';
  const pts = 56;
  for (let i = 0; i <= pts; i++) {
    const u = i / pts;
    const x = (u * w).toFixed(1);
    const amp = (1 - u * 0.68) * (h * 0.38);
    const phase = u * Math.PI * (type === 'win' ? 12 : type === 'good' ? 10 : type === 'bad' ? 6 : 8);
    let yVal = 0;
    if (type === 'sine') yVal = Math.sin(phase);
    else if (type === 'sawtooth') yVal = 2 * ((phase / (Math.PI * 2)) % 1) - 1;
    else yVal = 2 * Math.abs(2 * ((phase / (Math.PI * 2)) % 1) - 1) - 1; // triangle
    const y = (mid - yVal * amp).toFixed(1);
    d += (i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><line x1="0" y1="${mid}" x2="${w}" y2="${mid}" stroke="${stroke}" stroke-opacity="0.16" stroke-width="1"/><path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}

function buildSystemsPlateHtml(p) {
  const isDark = p.theme === 'dark';
  const cardBg = isDark ? '#0d1016' : '#f1efe7';
  const innerBg = isDark ? '#08090b' : '#f6f5f0';

  const waves = [
    { label: 'HIT · TRIANGLE', meta: '170→65Hz · 0.10s', type: 'triangle', col: p.wavePrimary },
    { label: 'GOOD · SINE', meta: '540→900Hz · 0.14s', type: 'good', col: p.waveSecondary },
    { label: 'BAD · SAWTOOTH', meta: '150→45Hz · 0.22s', type: 'sawtooth', col: p.waveTertiary },
    { label: 'WIN · TRIANGLE', meta: '523→1046Hz · 0.35s', type: 'win', col: p.waveSecondary },
    { label: 'CLICK · SINE', meta: '390→520Hz · 0.07s', type: 'sine', col: p.wavePrimary },
    { label: 'SHOOT · TRIANGLE', meta: '680→120Hz · 0.065s', type: 'triangle', col: p.waveTertiary }
  ];

  const waveCells = waves.map(w => `
    <div class="wave-cell">
      <div class="wave-title">${w.label}</div>
      ${waveSvg(w.type, w.col)}
      <div class="wave-meta">${w.meta}</div>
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
    height: 576px;
    background: ${p.bg};
    color: ${p.fg};
    font-family: ${FONTS.mono};
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    width: 920px;
    height: 576px;
    padding: 20px 30px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${p.outerBorder};
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 9px;
    border-bottom: 1px solid ${p.ruleStrong};
    font-size: 9px;
    letter-spacing: 0.15em;
    color: ${p.muted};
  }
  .topbar .mid { color: ${p.accent}; font-weight: 700; }

  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 14px;
    flex: 1;
    padding: 14px 0;
  }
  .quad {
    border: 1px solid ${p.rule};
    background: ${cardBg};
    padding: 14px 16px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .q-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: 8px;
    border-bottom: 1px solid ${p.rule};
  }
  .q-title {
    font-family: ${FONTS.display};
    font-size: 16.5px;
    font-weight: 700;
    letter-spacing: 0.015em;
    white-space: nowrap;
    color: ${p.fg};
  }
  .q-mod {
    font-size: 8.5px;
    letter-spacing: 0.14em;
    color: ${p.accent};
    font-weight: 700;
    white-space: nowrap;
  }
  .q-foot {
    display: flex;
    justify-content: space-between;
    padding-top: 7px;
    border-top: 1px solid ${p.rule};
    font-size: 7.8px;
    letter-spacing: 0.10em;
    white-space: nowrap;
    color: ${p.dim};
  }

  /* Quadrant I */
  .q1-body {
    display: grid;
    grid-template-columns: 196px 1fr;
    gap: 14px;
    align-items: center;
    padding: 6px 0;
  }
  .stage-box {
    border: 1px solid ${p.ruleStrong};
    background: ${innerBg};
    height: 118px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .crop-box {
    width: 108px;
    height: 84px;
    border: 1.5px dashed ${p.accent};
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8px;
    letter-spacing: 0.1em;
    color: ${p.accent};
    font-weight: 700;
  }
  .q1-specs {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .q1-item {
    border-bottom: 1px solid ${p.rule};
    padding-bottom: 4px;
  }
  .q1-item:last-child { border-bottom: none; padding-bottom: 0; }
  .q1-k { font-size: 8px; font-weight: 700; letter-spacing: 0.12em; color: ${p.fg}; }
  .q1-v { font-size: 8.5px; color: ${p.muted}; margin-top: 1px; }

  /* Quadrant II */
  .pipe {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    padding: 8px 0 6px;
  }
  .pipe-node {
    border: 1px solid ${p.ruleStrong};
    padding: 8px 6px;
    text-align: center;
    background: ${innerBg};
  }
  .pipe-node.accent {
    background: ${isDark ? '#c0f791' : '#1b6334'};
    color: ${isDark ? '#08090b' : '#f6f5f0'};
    border-color: ${p.accent};
  }
  .pipe-node .pn-k { font-size: 8.5px; font-weight: 700; letter-spacing: 0.08em; }
  .pipe-node .pn-v { font-size: 7.5px; opacity: 0.8; margin-top: 3px; }
  .kv-list { border-top: 1px solid ${p.rule}; }
  .kv {
    display: flex;
    justify-content: space-between;
    padding: 4.5px 0;
    border-bottom: 1px solid ${p.rule};
    font-size: 8px;
  }
  .kv:last-child { border-bottom: none; }
  .kv .k { color: ${p.dim}; letter-spacing: 0.1em; }
  .kv .v { color: ${p.fg}; font-weight: 700; }

  /* Quadrant III */
  .waves-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px 12px;
    padding: 6px 0;
  }
  .wave-cell {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .wave-title { font-size: 7.8px; font-weight: 700; letter-spacing: 0.08em; color: ${p.fg}; }
  .wave-meta { font-size: 7.5px; color: ${p.dim}; }

  /* Quadrant IV */
  .android-top {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    padding: 8px 0 6px;
  }
  .a-box {
    border: 1px solid ${p.ruleStrong};
    background: ${innerBg};
    padding: 9px 10px;
  }
  .a-box.solid {
    background: ${isDark ? '#151922' : '#08090b'};
    color: #f6f5f0;
  }
  .a-box .ak { font-size: 8.2px; font-weight: 700; letter-spacing: 0.08em; color: ${p.accent}; }
  .a-box.solid .ak { color: #c0f791; }
  .a-box .av { font-size: 8px; line-height: 1.5; margin-top: 3px; }

  .bottombar {
    display: flex;
    justify-content: space-between;
    padding-top: 9px;
    border-top: 1px solid ${p.ruleStrong};
    font-size: 8.5px;
    letter-spacing: 0.14em;
    color: ${p.dim};
  }
</style>
</head>
<body>
  <div class="frame">
    <div class="topbar">
      <span>PLATE IV · SYSTEMS OF PLAY &amp; ENGINE CARTOGRAPHY</span>
      <span class="mid">DETERMINISM · SYNTHESIS · OFFLINE SHELL</span>
      <span>ZERO RUNTIME DEPENDENCIES</span>
    </div>

    <div class="grid">
      <!-- I. CANONICAL STAGE -->
      <div class="quad">
        <div class="q-head">
          <span class="q-title">I. CANONICAL STAGE &amp; FOCUS CROPS</span>
          <span class="q-mod">ARCADE.JS</span>
        </div>
        <div class="q1-body">
          <div class="stage-box">
            <span style="position:absolute;top:4px;left:6px;font-size:7.5px;color:${p.dim};">960×600 (DPR ≤ 2)</span>
            <div class="crop-box">35 FOCUS CROPS</div>
          </div>
          <div class="q1-specs">
            <div class="q1-item">
              <div class="q1-k">FIXED TIMESTEP</div>
              <div class="q1-v">dt = 1/60s (0.0167s) in ?test=1</div>
            </div>
            <div class="q1-item">
              <div class="q1-k">PURE DRAW(CTX)</div>
              <div class="q1-v">cancelInput() on blur / pause / zoom</div>
            </div>
            <div class="q1-item">
              <div class="q1-k">HEADLESS HARNESS</div>
              <div class="q1-v">window.__arcade.step() &amp; inspect()</div>
            </div>
          </div>
        </div>
        <div class="q-foot">
          <span>VIEWPORT: 16:10 OPTICAL PLANE</span>
          <span>99 MOUNTED + 1 LEGACY</span>
        </div>
      </div>

      <!-- II. DETERMINISTIC PRNG -->
      <div class="quad">
        <div class="q-head">
          <span class="q-title">II. DAILY SEED &amp; DETERMINISTIC PRNG</span>
          <span class="q-mod">CORE.JS</span>
        </div>
        <div class="pipe">
          <div class="pipe-node">
            <div class="pn-k">UTC 00:00</div>
            <div class="pn-v">dayKey()</div>
          </div>
          <div class="pipe-node">
            <div class="pn-k">FNV-1A</div>
            <div class="pn-v">0x811C9DC5</div>
          </div>
          <div class="pipe-node">
            <div class="pn-k">MULBERRY32</div>
            <div class="pn-v">32-bit PRNG</div>
          </div>
          <div class="pipe-node accent">
            <div class="pn-k">DAILY PICK</div>
            <div class="pn-v">1 / 99</div>
          </div>
        </div>
        <div class="kv-list">
          <div class="kv"><span class="k">STORAGE KEY</span><span class="v">arcade-fox-v1 (migrates candy-arcade-v1)</span></div>
          <div class="kv"><span class="k">TRACKS</span><span class="v">Classic + Daily Bests · In-memory fallback</span></div>
          <div class="kv"><span class="k">ORIGIN</span><span class="v">Candy Drop (2024) standalone at index.html</span></div>
        </div>
        <div class="q-foot">
          <span>MODE: ?MODE=DAILY</span>
          <span>IDENTICAL SEEDS ACROSS DEVICES</span>
        </div>
      </div>

      <!-- III. PROCEDURAL AUDIO -->
      <div class="quad">
        <div class="q-head">
          <span class="q-title">III. 6-OSCILLATOR SYNTHESIS</span>
          <span class="q-mod">AUDIOCONTEXT</span>
        </div>
        <div class="waves-grid">
          ${waveCells}
        </div>
        <div class="q-foot">
          <span>0 AUDIO FILES DOWNLOADED</span>
          <span>PITCH-SCALED DYNAMICALLY</span>
        </div>
      </div>

      <!-- IV. OFFLINE ANDROID & TOUCH -->
      <div class="quad">
        <div class="q-head">
          <span class="q-title">IV. OFFLINE SHELL &amp; PHONE PLAY</span>
          <span class="q-mod">ANDROID + WEB</span>
        </div>
        <div class="android-top">
          <div class="a-box">
            <div class="ak">ANDROID SHELL (KOTLIN)</div>
            <div class="av">com.decoyindia.arcadefox<br>minSdk 26 · targetSdk 36</div>
          </div>
          <div class="a-box solid">
            <div class="ak">WEBVIEWASSETLOADER</div>
            <div class="av">305 bundled assets + catalog.json<br>0 INTERNET perm · 403 external</div>
          </div>
        </div>
        <div class="kv-list">
          <div class="kv"><span class="k">TOUCH</span><span class="v">12 tilt (8 steer, 4 roll) · 2 swipe · haptics</span></div>
          <div class="kv"><span class="k">EMULATOR QA</span><span class="v">105/105 API 36 tests passed (AllGames + Shell)</span></div>
          <div class="kv"><span class="k">CAVEAT</span><span class="v">Physical phone playthroughs &amp; new APK pending</span></div>
        </div>
        <div class="q-foot">
          <span>LINKPOLICY: EXTERNAL → SYSTEM INTENT</span>
          <span>PORTAL.HTML: CONSOLE &amp; KONAMI</span>
        </div>
      </div>
    </div>

    <div class="bottombar">
      <span>FIG. 04 — ENGINE CARTOGRAPHY · VERIFIED AGAINST ASSETS/CORE.JS, ARCADE.JS &amp; ANDROID/APP</span>
      <span>100% LOCAL EXECUTION · NO TELEMETRY</span>
    </div>
  </div>
</body>
</html>`;
}

const SYSTEMS_MOTION_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; }
  html, body { width: 880px; height: 500px; background: #08090b; overflow: hidden; }
  canvas { display: block; }
</style>
</head>
<body>
<canvas id="c" width="880" height="500"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 880, H = 500;

const FONTS = {
  display: "'Bahnschrift', 'DIN Condensed', 'Arial Narrow', 'Liberation Sans Narrow', sans-serif",
  mono: "'Cascadia Mono', Consolas, 'Liberation Mono', monospace"
};

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

function mulberry32(seed) {
  let value = seed >>> 0;
  return function() {
    value += 0x6D2B79F5;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
const SEEDS = [0x811C9DC5, 0x9E3779B9, 0x243F6A88];

const PROFILES = [
  ['HIT', 'TRIANGLE', '170→65Hz'],
  ['GOOD', 'SINE', '540→900Hz'],
  ['BAD', 'SAWTOOTH', '150→45Hz'],
  ['WIN', 'TRIANGLE', '523→1046Hz'],
  ['CLICK', 'SINE', '390→520Hz'],
  ['SHOOT', 'TRIANGLE', '680→120Hz']
];

function drawPanel(x, y, w, h, num, title, mod) {
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(246,245,240,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(246,245,240,0.12)';
  ctx.beginPath(); ctx.moveTo(x + 14, y + 32); ctx.lineTo(x + w - 14, y + 32); ctx.stroke();

  ctx.font = '700 13px ' + FONTS.display;
  ctx.fillStyle = '#f6f5f0';
  ctx.fillText(num + ' ' + title, x + 14, y + 23);

  ctx.textAlign = 'right';
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillStyle = '#c0f791';
  ctx.fillText(mod, x + w - 14, y + 22);
  ctx.textAlign = 'left';
}

window.renderSysFrame = function(t) {
  ctx.fillStyle = '#08090b';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#2d3139';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  // Header
  ctx.font = '700 9px ' + FONTS.mono;
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('PLATE IV · SYSTEMS OF PLAY · KINETIC ENGINE SCHEMATIC', 26, 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c0f791';
  ctx.fillText('0 KB RUNTIME DEPS · 60HZ', W - 26, 26);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(246,245,240,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(26, 36); ctx.lineTo(W - 26, 36); ctx.stroke();

  // 1. TOP-LEFT: 960x600 + 35 FOCUS CROPS
  drawPanel(26, 48, 408, 200, 'I.', 'CANONICAL STAGE & 35 FOCUS CROPS', 'ARCADE.JS');
  const sx = 46, sy = 96, sw = 210, sh = 131;
  ctx.fillStyle = '#08090b';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = 'rgba(246,245,240,0.22)';
  ctx.strokeRect(sx, sy, sw, sh);

  // Subtle 4x4 board grid inside stage
  ctx.strokeStyle = 'rgba(246,245,240,0.06)';
  for (let gx = 1; gx < 6; gx++) {
    ctx.beginPath(); ctx.moveTo(sx + gx * (sw / 6), sy); ctx.lineTo(sx + gx * (sw / 6), sy + sh); ctx.stroke();
  }
  for (let gy = 1; gy < 4; gy++) {
    ctx.beginPath(); ctx.moveTo(sx, sy + gy * (sh / 4)); ctx.lineTo(sx + sw, sy + gy * (sh / 4)); ctx.stroke();
  }

  // Smooth Focus Crop zoom rectangle
  const zoom = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const fx = lerp(sx + 10, sx + 48, zoom);
  const fy = lerp(sy + 8, sy + 20, zoom);
  const fw = lerp(sw - 20, 114, zoom);
  const fh = lerp(sh - 16, 90, zoom);
  ctx.strokeStyle = '#c0f791';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(fx, fy, fw, fh);
  ctx.setLineDash([]);

  ctx.font = '700 8px ' + FONTS.mono;
  ctx.fillStyle = '#c0f791';
  ctx.fillText('FOCUS [' + Math.round((fw / sw) * 960) + '×' + Math.round((fh / sh) * 600) + ']', fx + 6, fy + 14);

  ctx.fillStyle = '#f6f5f0';
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillText('960×600 (DPR ≤ 2)', 272, 116);
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('dt = 1/60s fixed', 272, 136);
  ctx.fillText('35 focus crops', 272, 156);
  ctx.fillText('cancelInput() blur', 272, 176);
  ctx.fillStyle = '#c0f791';
  ctx.fillText('?test=1 __arcade', 272, 198);

  // 2. TOP-RIGHT: UTC 00:00 -> FNV-1A -> MULBERRY32 -> 1/99
  drawPanel(446, 48, 408, 200, 'II.', 'DETERMINISTIC SEED PIPELINE', 'CORE.JS');
  const nodes = ['UTC 00:00', 'FNV-1A', 'MULBERRY32', '1 / 99'];
  const activeNode = Math.floor(t * 4) % 4;
  for (let i = 0; i < 4; i++) {
    const nx = 462 + i * 96;
    const ny = 94;
    const isHit = i === activeNode;
    ctx.fillStyle = isHit ? '#c0f791' : '#08090b';
    ctx.fillRect(nx, ny, 84, 38);
    ctx.strokeStyle = isHit ? '#c0f791' : 'rgba(246,245,240,0.22)';
    ctx.strokeRect(nx, ny, 84, 38);

    ctx.textAlign = 'center';
    ctx.font = '700 8.5px ' + FONTS.mono;
    ctx.fillStyle = isHit ? '#08090b' : '#f6f5f0';
    ctx.fillText(nodes[i], nx + 42, ny + 23);
    ctx.textAlign = 'left';

    if (i < 3) {
      ctx.strokeStyle = 'rgba(246,245,240,0.25)';
      ctx.beginPath(); ctx.moveTo(nx + 84, ny + 19); ctx.lineTo(nx + 96, ny + 19); ctx.stroke();
    }
  }

  // Synchronized 4x4 twin seed grid (Device A & Device B)
  const seedIdx = Math.floor(t * 3) % 3;
  const rngA = mulberry32(SEEDS[seedIdx]);
  const rngB = mulberry32(SEEDS[seedIdx]);
  const drawSeedGrid = (ox, oy, rng, label) => {
    ctx.font = '700 8px ' + FONTS.mono;
    ctx.fillStyle = '#9c9fa6';
    ctx.fillText(label, ox, oy - 6);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const v = rng();
        ctx.fillStyle = v > 0.62 ? '#c0f791' : v > 0.30 ? '#3a4248' : '#161a22';
        ctx.fillRect(ox + c * 15, oy + r * 15, 12, 12);
      }
    }
  };
  drawSeedGrid(464, 166, rngA, 'DEVICE A · 00:00 UTC');
  drawSeedGrid(662, 166, rngB, 'DEVICE B · 00:00 UTC');

  const dotX = lerp(562, 652, (t * 3) % 1);
  ctx.strokeStyle = 'rgba(192,247,145,0.35)';
  ctx.beginPath(); ctx.moveTo(562, 188); ctx.lineTo(652, 188); ctx.stroke();
  ctx.fillStyle = '#c0f791';
  ctx.beginPath(); ctx.arc(dotX, 188, 3.5, 0, Math.PI * 2); ctx.fill();

  ctx.font = '700 8px ' + FONTS.mono;
  ctx.fillStyle = '#6c7078';
  ctx.fillText('SEED 0x' + SEEDS[seedIdx].toString(16).toUpperCase() + ' · IDENTICAL LAYOUT WITHOUT SERVERS', 464, 232);

  // 3. BOTTOM-LEFT: 6 WEB AUDIO OSCILLATORS
  drawPanel(26, 260, 408, 200, 'III.', '6 WEB AUDIO OSCILLATORS', 'AUDIOCONTEXT');
  const activeProf = Math.floor(t * 6) % 6;
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const px = 42 + col * 128;
    const py = 298 + row * 74;
    const active = i === activeProf;
    const [name, wave, freq] = PROFILES[i];

    ctx.fillStyle = active ? 'rgba(192,247,145,0.08)' : '#08090b';
    ctx.fillRect(px, py, 118, 62);
    ctx.strokeStyle = active ? '#c0f791' : 'rgba(246,245,240,0.12)';
    ctx.strokeRect(px, py, 118, 62);

    ctx.font = '700 8px ' + FONTS.mono;
    ctx.fillStyle = active ? '#c0f791' : '#f6f5f0';
    ctx.fillText(name + ' · ' + wave, px + 8, py + 15);

    // Animated waveform trace
    ctx.strokeStyle = active ? '#c0f791' : '#9c9fa6';
    ctx.lineWidth = active ? 1.6 : 1.1;
    ctx.beginPath();
    const wy = py + 34;
    for (let s = 0; s <= 40; s++) {
      const u = s / 40;
      const x = px + 8 + u * 102;
      const amp = (1 - u * 0.55) * 9;
      const ph = u * Math.PI * 6 - t * Math.PI * 8;
      let yv = Math.sin(ph);
      if (wave === 'SAWTOOTH') yv = 2 * (((ph / (Math.PI * 2)) % 1 + 1) % 1) - 1;
      else if (wave === 'TRIANGLE') yv = 2 * Math.abs(2 * (((ph / (Math.PI * 2)) % 1 + 1) % 1) - 1) - 1;
      const y = wy - yv * amp;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.font = '700 7.5px ' + FONTS.mono;
    ctx.fillStyle = '#6c7078';
    ctx.fillText(freq, px + 8, py + 55);
  }

  // 4. BOTTOM-RIGHT: ANDROID WEBVIEWASSETLOADER + PHONE PLAY
  drawPanel(446, 260, 408, 200, 'IV.', 'ANDROID SHELL & PHONE PLAY', 'WEBVIEWASSETLOADER');
  ctx.fillStyle = '#08090b';
  ctx.fillRect(464, 300, 180, 74);
  ctx.strokeStyle = 'rgba(246,245,240,0.18)';
  ctx.strokeRect(464, 300, 180, 74);
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillStyle = '#c0f791';
  ctx.fillText('COM.DECOYINDIA.ARCADEFOX', 474, 320);
  ctx.fillStyle = '#f6f5f0';
  ctx.fillText('minSdk 26 · targetSdk 36', 474, 339);
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('0 INTERNET · 403 external', 474, 358);

  ctx.fillStyle = '#151922';
  ctx.fillRect(656, 300, 180, 74);
  ctx.strokeStyle = '#c0f791';
  ctx.strokeRect(656, 300, 180, 74);
  ctx.fillStyle = '#c0f791';
  ctx.fillText('305 BUNDLED ASSETS', 666, 320);
  ctx.fillStyle = '#f6f5f0';
  ctx.fillText('+ generated catalog.json', 666, 339);
  ctx.fillStyle = '#9c9fa6';
  ctx.fillText('105/105 API 36 emulator', 666, 358);

  // Touch & Caveat ledger lines
  const rows = [
    ['TOUCH TUNING', '12 TILT (8 STEER, 4 ROLL) · 2 SWIPE'],
    ['LOCAL SAVE', 'ARCADE-FOX-V1 · CLASSIC + DAILY'],
    ['HONEST CAVEAT', 'PHYSICAL PHONE & NEW APK PENDING']
  ];
  for (let r = 0; r < rows.length; r++) {
    const ry = 396 + r * 20;
    ctx.strokeStyle = 'rgba(246,245,240,0.10)';
    ctx.beginPath(); ctx.moveTo(464, ry + 5); ctx.lineTo(836, ry + 5); ctx.stroke();
    ctx.font = '700 8px ' + FONTS.mono;
    ctx.fillStyle = '#6c7078';
    ctx.fillText(rows[r][0], 464, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = r === 2 ? '#9c9fa6' : '#f6f5f0';
    ctx.fillText(rows[r][1], 836, ry);
    ctx.textAlign = 'left';
  }

  // Footer
  ctx.strokeStyle = 'rgba(246,245,240,0.16)';
  ctx.beginPath(); ctx.moveTo(26, 472); ctx.lineTo(W - 26, 472); ctx.stroke();
  ctx.font = '700 8.5px ' + FONTS.mono;
  ctx.fillStyle = '#6c7078';
  ctx.fillText('ARCADE FOX · ZERO TELEMETRY · OFFLINE FILE://, PAGES & ANDROID', 26, 488);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c0f791';
  ctx.fillText('FRAME ' + String(Math.round(t * 45) + 1).padStart(2, '0') + '/45', W - 26, 488);
  ctx.textAlign = 'left';
};
</script>
</body>
</html>`;

async function run() {
  ensureDirs();
  assertFfmpeg();
  const tmp = makeTempDir('af-systems-');
  const browser = await launchBrowser();

  try {
    // 1. Static Dark & Light @2x Systems Plates
    for (const theme of ['dark', 'light']) {
      const p = PALETTES[theme];
      const page = await browser.newPage({ viewport: { width: 920, height: 576 }, deviceScaleFactor: 2 });
      await page.setContent(buildSystemsPlateHtml(p), { waitUntil: 'load' });
      const rawPng = path.join(tmp, `systems-plate-${theme}.raw.png`);
      const outPng = path.join(BRAND_DIR, `systems-plate-${theme}.png`);
      await page.screenshot({ path: rawPng });
      await page.close();
      optimizePng(rawPng, outPng);
      reportAsset(`systems-plate-${theme}.png`, outPng);
    }

    // 2. Kinetic Systems Aperture GIF (54 frames @ 15fps)
    const framesDir = path.join(tmp, 'frames');
    fs.mkdirSync(framesDir, { recursive: true });
    const htmlPath = path.join(tmp, 'systems-motion.html');
    fs.writeFileSync(htmlPath, SYSTEMS_MOTION_HTML);

    const page = await browser.newPage({ viewport: { width: 880, height: 500 }, deviceScaleFactor: 1 });
    await page.goto('file:///' + htmlPath.replace(/\\/g, '/'), { waitUntil: 'load' });
    const totalFrames = 45;
    for (let i = 0; i < totalFrames; i++) {
      await page.evaluate(t => window.renderSysFrame(t), i / totalFrames);
      await page.screenshot({ path: path.join(framesDir, `f_${String(i).padStart(3, '0')}.png`) });
    }
    await page.close();

    const outGif = path.join(BRAND_DIR, 'systems-aperture.gif');
    encodeGif({
      inputPattern: path.join(framesDir, 'f_%03d.png'),
      fps: 14,
      outPath: outGif,
      maxColors: 32,
      dither: 'none'
    });
    reportAsset('systems-aperture.gif', outGif);
  } finally {
    await browser.close();
    removeDirSafe(tmp);
  }
}

if (require.main === module) {
  run().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { run };
