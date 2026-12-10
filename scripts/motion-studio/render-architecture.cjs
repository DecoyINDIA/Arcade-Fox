'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SCRATCH = 'C:/Users/subha/.gemini/antigravity/brain/c71b7fe0-22d6-41b8-afdf-8d2165974e93/scratch/arch_build';
fs.mkdirSync(SCRATCH, { recursive: true });

const HTML = String.raw`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>body{margin:0;background:#101219;overflow:hidden;}canvas{display:block;}</style></head>
<body>
<canvas id="c" width="960" height="320"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 320;
const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;

// Real Mulberry32 PRNG matching assets/core.js!
function mulberry32(seed) {
  let value = seed >>> 0;
  return function() {
    value += 0x6D2B79F5;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = [0x9e3779b9, 0x243f6a88, 0xb7e15162];

function drawPanelFrame(x, y, w, h, tag, title, col) {
  ctx.fillStyle = '#151923';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = col;
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.fillText(tag, x + 16, y + 24);
  ctx.fillStyle = '#f4f4f6';
  ctx.font = '800 14px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, x + 16, y + 44);
}

window.renderArch = function(t) {
  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);

  // 1. MULBERRY32 DETERMINISTIC SYNC
  drawPanelFrame(14, 14, 298, 292, '01 // DETERMINISM', 'Mulberry32 · 00:00 UTC', '#c0f791');
  const seedIdx = Math.floor(t * 3) % 3;
  const rngA = mulberry32(SEEDS[seedIdx]);
  const rngB = mulberry32(SEEDS[seedIdx]);

  const drawGrid = (ox, oy, rng, label) => {
    ctx.fillStyle = '#8e96aa';
    ctx.font = '700 9px ui-monospace, Consolas, monospace';
    ctx.fillText(label, ox, oy - 8);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const v = rng();
        ctx.fillStyle = v > 0.65 ? '#c0f791' : v > 0.35 ? '#79e2c1' : '#232938';
        ctx.beginPath(); ctx.roundRect(ox + c * 20, oy + r * 20, 17, 17, 3); ctx.fill();
      }
    }
  };
  drawGrid(36, 98, rngA, 'TOKYO · 09:00');
  drawGrid(182, 98, rngB, 'LONDON · 00:00');

  // Shared seed pulse link between both nodes
  const pulseX = lerp(138, 178, (t * 3) % 1);
  ctx.strokeStyle = 'rgba(192,247,145,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(138, 148); ctx.lineTo(178, 148); ctx.stroke();
  ctx.fillStyle = '#c0f791';
  ctx.beginPath(); ctx.arc(pulseX, 148, 3.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#8e96aa';
  ctx.font = '600 10px ui-monospace, Consolas, monospace';
  ctx.fillText('SEED: 0x' + SEEDS[seedIdx].toString(16).toUpperCase(), 36, 232);
  ctx.fillStyle = '#a0a6b8';
  ctx.font = '500 11.5px Inter, sans-serif';
  ctx.fillText('Identical daily puzzle layouts', 36, 260);
  ctx.fillText('without servers or accounts.', 36, 276);

  // 2. 960x600 FOCUS CROP + CANCELINPUT SAFETY
  drawPanelFrame(331, 14, 298, 292, '02 // CANVAS & INPUT', '960×600 · Focus · cancelInput', '#79e2c1');
  const sx = 358, sy = 76, sw = 244, sh = 152;
  ctx.fillStyle = '#0c0f15';
  ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();

  // Animated focus crop zooming in/out
  const z = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const fx = lerp(sx + 16, sx + 64, z), fy = lerp(sy + 14, sy + 24, z);
  const fw = lerp(sw - 32, 116, z), fh = lerp(sh - 28, 104, z);
  ctx.strokeStyle = '#79e2c1';
  ctx.lineWidth = 2;
  ctx.strokeRect(fx, fy, fw, fh);

  // Grid inside focus crop
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#242c3e' : '#1b2230';
      ctx.fillRect(fx + 8 + i * (fw - 16)/4, fy + 8 + j * (fh - 16)/4, (fw - 16)/4 - 3, (fh - 16)/4 - 3);
    }
  }

  // cancelInput gesture bar: periodic 2-cycle charge-and-cancel over t in [0, 1]!
  const dragP = (t * 2) % 1;
  const aborted = dragP > 0.65;
  ctx.fillStyle = '#1d2230';
  ctx.beginPath(); ctx.roundRect(358, 242, 244, 14, 7); ctx.fill();
  ctx.fillStyle = aborted ? '#fb719f' : '#c0f791';
  const fillW = aborted ? 0 : (dragP / 0.65) * 220;
  if (fillW > 2) {
    ctx.beginPath(); ctx.roundRect(360, 244, fillW, 10, 5); ctx.fill();
  }
  ctx.fillStyle = aborted ? '#fb719f' : '#a0a6b8';
  ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
  ctx.fillText(aborted ? 'OFF-EDGE -> cancelInput() DISCARDED' : 'CHARGING SHOT · DPR ≤ 2.0', 358, 276);

  // 3. WEB AUDIO SYNTH + OFFLINE ANDROID ASSET LOADER
  drawPanelFrame(648, 14, 298, 292, '03 // AUDIO & ANDROID', '0-Byte Synth · Offline APK', '#ffb86b');

  // 4 Oscillator Waveforms (Sine, Triangle, Sawtooth runtime + Square in Candy Drop)
  const waves = [
    { name: 'SINE', col: '#c0f791', y: 92, fn: a => Math.sin(a) },
    { name: 'TRI',  col: '#79e2c1', y: 122, fn: a => 2/Math.PI * Math.asin(Math.sin(a)) },
    { name: 'SAW',  col: '#ffb86b', y: 152, fn: a => ((a / Math.PI) % 2 + 2) % 2 - 1 },
    { name: 'SQR*', col: '#fb719f', y: 182, fn: a => Math.sin(a) >= 0 ? 1 : -1 }
  ];
  waves.forEach((w, idx) => {
    ctx.fillStyle = w.col;
    ctx.font = '700 9.5px ui-monospace, Consolas, monospace';
    ctx.fillText(w.name, 668, w.y + 3);
    ctx.strokeStyle = w.col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= 212; x += 2) {
      const env = Math.sin((x / 212) * Math.PI);
      const val = w.fn((x * 0.12) - t * Math.PI * 6 + idx);
      const py = w.y + val * 9 * env;
      x === 0 ? ctx.moveTo(706 + x, py) : ctx.lineTo(706 + x, py);
    }
    ctx.stroke();
  });

  // Offline Android WebViewAssetLoader firewall pill
  ctx.fillStyle = '#0e131b';
  ctx.beginPath(); ctx.roundRect(668, 212, 256, 72, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,184,107,0.35)'; ctx.stroke();

  ctx.fillStyle = '#ffb86b';
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.fillText('ANDROID // com.decoyindia.arcadefox', 680, 232);
  ctx.fillStyle = '#f4f4f6';
  ctx.font = '600 11.5px Inter, sans-serif';
  ctx.fillText('305 local assets · WebViewAssetLoader', 680, 252);
  ctx.fillStyle = '#fb719f';
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.fillText('403 NON-BUNDLED · NO NET PERM', 680, 270);
};
</script>
</body>
</html>`;

async function main() {
  const htmlPath = path.join(SCRATCH, 'arch.html');
  fs.writeFileSync(htmlPath, HTML);
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 320 } });
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'));

  const frames = 72;
  const fdir = path.join(SCRATCH, 'frames');
  fs.mkdirSync(fdir, { recursive: true });
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.renderArch(t), i / frames);
    await page.screenshot({ path: path.join(fdir, `f_${String(i).padStart(3, '0')}.png`) });
  }
  await browser.close();

  const outGif = path.join(ROOT, 'assets/brand/architecture-machine.gif');
  execFileSync('ffmpeg', [
    '-y', '-framerate', '24', '-i', path.join(fdir, 'f_%03d.png'),
    '-vf', 'split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=none',
    outGif
  ], { stdio: 'ignore' });

  execFileSync('python', ['-c', `
from PIL import Image
indices = [0, 12, 24, 36, 48, 60]
W, H = 480, 160
sheet = Image.new('RGB', (W * 3, H * 2), (16, 18, 25))
for k, idx in enumerate(indices):
    r, c = divmod(k, 3)
    im = Image.open(f'${fdir.replaceAll('\\', '/')}/f_{idx:03d}.png').resize((W, H), Image.LANCZOS)
    sheet.paste(im, (c * W, r * H))
sheet.save('${SCRATCH.replaceAll('\\', '/')}/arch_sheet.png')
`]);
  console.log(`Generated architecture-machine.gif (${(fs.statSync(outGif).size / 1024).toFixed(1)} KB)`);
}

main().catch(err => { console.error(err); process.exit(1); });
