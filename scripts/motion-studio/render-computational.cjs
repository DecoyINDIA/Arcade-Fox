'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SCRATCH = 'C:/Users/subha/.gemini/antigravity/brain/c71b7fe0-22d6-41b8-afdf-8d2165974e93/scratch/comp_build';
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

// =========================================================================
// PIECE 1: MOIRE OPTICAL INTERFERENCE + REAL DFT FOURIER EPICYCLES
// =========================================================================

// Closed geometric leaping fox contour (26 vertices -> resampled to N=120 uniform arc points -> real DFT!)
const FOX_POLY = [
  [-112, 18], [-74, -8], [-38, -18], [-20, -24],
  [-8, -58], [4, -30], [22, -62], [32, -26],
  [76, -12], [58, 6], [28, 12], [46, 38],
  [26, 42], [10, 18], [-22, 22], [-44, 44],
  [-64, 42], [-46, 16], [-78, 36], [-116, 42],
  [-92, 24]
];

function resamplePolygon(poly, N) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len });
    total += len;
  }
  const pts = [];
  for (let k = 0; k < N; k++) {
    let target = (k / N) * total;
    for (const s of segs) {
      if (target <= s.len || s === segs[segs.length - 1]) {
        const u = s.len ? Math.min(1, target / s.len) : 0;
        pts.push([s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u]);
        break;
      }
      target -= s.len;
    }
  }
  return pts;
}

function computeDFT(pts) {
  const N = pts.length;
  const X = [];
  for (let k = -Math.floor(N / 2); k < Math.ceil(N / 2); k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const phi = (2 * Math.PI * k * n) / N;
      const [x, y] = pts[n];
      re += x * Math.cos(phi) + y * Math.sin(phi);
      im += y * Math.cos(phi) - x * Math.sin(phi);
    }
    re /= N; im /= N;
    X.push({ freq: k, amp: Math.hypot(re, im), phase: Math.atan2(im, re), re, im });
  }
  X.sort((a, b) => b.amp - a.amp);
  return X;
}

const SAMPLED_FOX = resamplePolygon(FOX_POLY, 128);
const FOURIER = computeDFT(SAMPLED_FOX).slice(0, 36);

window.renderMoireEpicycle = function(t) {
  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12.5, 12.5, 456, 295);
  ctx.strokeRect(491.5, 12.5, 456, 295);

  // --- LEFT PANEL: TRUE OPTICAL MOIRE INTERFERENCE FIELD ---
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(22, 22, 436, 276, 8);
  ctx.clip();

  // Base grating: crisp 4px dark lines every 8px (phase 0)
  const pitch = 8;
  ctx.fillStyle = '#1d2432';
  for (let x = 22; x < 458; x += pitch) {
    ctx.fillRect(x, 22, 4, 276);
  }

  // Sliding secondary grating masked INSIDE the leaping fox silhouette!
  // Because the fox grating translates continuously at a different phase,
  // constructive/destructive moire shimmer makes the fox appear and breathe out of pure interference!
  const bob = Math.sin(t * Math.PI * 2) * 8;
  const shift = Math.sin(t * Math.PI * 2) * 18;
  ctx.save();
  ctx.translate(248 + shift, 168 + bob);
  ctx.scale(1.18, 1.18);
  ctx.beginPath();
  FOX_POLY.forEach(([px, py], i) => i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
  ctx.closePath();
  ctx.clip();

  // Phase-shifted bright mint grating inside the clipped fox region
  const barShift = (t * pitch * 4) % pitch;
  ctx.fillStyle = '#c0f791';
  for (let x = -220 + barShift; x < 220; x += pitch) {
    ctx.fillRect(x, -160, 3.6, 320);
  }
  // Secondary diagonal interference lines for subtle wave shimmer
  ctx.strokeStyle = 'rgba(121, 226, 193, 0.35)';
  ctx.lineWidth = 1.4;
  const waveOffset = t * 40;
  for (let y = -120; y < 120; y += 12) {
    ctx.beginPath();
    ctx.moveTo(-160, y + (waveOffset % 12));
    ctx.lineTo(160, y - 28 + (waveOffset % 12));
    ctx.stroke();
  }
  ctx.restore();

  // Label header
  ctx.fillStyle = '#a0a6b8';
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.fillText('01 // OPTICAL MOIRÉ INTERFERENCE', 34, 42);
  ctx.fillStyle = '#c0f791';
  ctx.fillText('NEGATIVE-SPACE GRATING', 34, 282);
  ctx.restore();

  // --- RIGHT PANEL: REAL DFT FOURIER EPICYCLES ---
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(501, 22, 436, 276, 8);
  ctx.clip();

  const cx = 728, cy = 166;
  const scale = 1.15;

  // Faint full reference ghost
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  SAMPLED_FOX.forEach(([px, py], i) => {
    const x = cx + px * scale, y = cy + py * scale;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();

  // Draw progressive glowing trace up to current phase t
  const traceSteps = 128;
  const currentSteps = Math.max(2, Math.floor(t * traceSteps));
  const evalFourier = (u) => {
    let x = 0, y = 0;
    const angleBase = u * Math.PI * 2;
    for (const c of FOURIER) {
      const a = c.freq * angleBase + c.phase;
      x += c.amp * Math.cos(a);
      y += c.amp * Math.sin(a);
    }
    return [cx + x * scale, cy + y * scale];
  };

  // Tapered trail with smooth fade down to 0.03
  for (let s = 1; s <= traceSteps; s++) {
    const age = (t - s / traceSteps + 1) % 1;
    const alpha = Math.max(0.03, 1 - age * 0.96);
    const p0 = evalFourier((s - 1) / traceSteps);
    const p1 = evalFourier(s / traceSteps);
    ctx.strokeStyle = 'rgba(192, 247, 145, ' + alpha.toFixed(2) + ')';
    ctx.lineWidth = age < 0.08 ? 2.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.stroke();
  }

  // Draw top 12 epicycle circles + vector arm
  let ex = 0, ey = 0;
  const angleBase = t * Math.PI * 2;
  for (let i = 0; i < FOURIER.length; i++) {
    const c = FOURIER[i];
    const prevX = cx + ex * scale, prevY = cy + ey * scale;
    const a = c.freq * angleBase + c.phase;
    ex += c.amp * Math.cos(a);
    ey += c.amp * Math.sin(a);
    const nextX = cx + ex * scale, nextY = cy + ey * scale;

    if (i < 12 && c.amp > 1.5) {
      ctx.strokeStyle = i < 3 ? 'rgba(121,226,193,0.28)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(prevX, prevY, c.amp * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (i < 16) {
      ctx.strokeStyle = 'rgba(251,113,159,0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(nextX, nextY);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#c0f791';
  ctx.beginPath();
  ctx.arc(cx + ex * scale, cy + ey * scale, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a0a6b8';
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.fillText('02 // FOURIER EPICYCLES (N=36 HARMONICS)', 514, 42);
  ctx.fillStyle = '#79e2c1';
  ctx.fillText('Σ c_k · e^(i·2πkt)  →  PURE TRIGONOMETRY', 514, 282);
  ctx.restore();
};

// =========================================================================
// PIECE 2: EXPLODED MECHANICAL ARCADE SCULPTURE + VORONOI DISPLAY
// =========================================================================
const WING_COLORS = ['#fb719f','#ffb86b','#a4e87b','#b2a0ff','#79e2c1','#5eead4','#c084fc','#c0f791'];
const BASE_SEEDS = [
  [0.20, 0.28], [0.46, 0.22], [0.76, 0.26], [0.82, 0.56],
  [0.62, 0.78], [0.34, 0.74], [0.16, 0.62], [0.50, 0.50]
];

function isoPt(x, y, z) {
  return [420 + (x - y) * 0.866, 176 + (x + y) * 0.44 - z];
}

function drawIsoSlab(w, d, h, z, topCol, leftCol, rightCol, strokeCol, ox = 0, oy = 0) {
  const hw = w/2, hd = d/2;
  const p = [
    isoPt(ox-hw, oy-hd, z), isoPt(ox+hw, oy-hd, z), isoPt(ox+hw, oy+hd, z), isoPt(ox-hw, oy+hd, z),
    isoPt(ox-hw, oy-hd, z-h), isoPt(ox+hw, oy-hd, z-h), isoPt(ox+hw, oy+hd, z-h), isoPt(ox-hw, oy+hd, z-h)
  ];
  // Left face (3->2->6->7)
  ctx.fillStyle = leftCol;
  ctx.beginPath();
  ctx.moveTo(...p[3]); ctx.lineTo(...p[2]); ctx.lineTo(...p[6]); ctx.lineTo(...p[7]); ctx.closePath();
  ctx.fill(); if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 1; ctx.stroke(); }
  // Right face (2->1->5->6)
  ctx.fillStyle = rightCol;
  ctx.beginPath();
  ctx.moveTo(...p[2]); ctx.lineTo(...p[1]); ctx.lineTo(...p[5]); ctx.lineTo(...p[6]); ctx.closePath();
  ctx.fill(); if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.stroke(); }
  // Top face (0->1->2->3)
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]); ctx.lineTo(...p[3]); ctx.closePath();
  ctx.fill(); if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.stroke(); }
}

window.renderCabinetSculpture = function(t) {
  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  for (let x = 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 40; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Exact Sutherland-Hodgman analytical Voronoi polygon clipping for razor-sharp vector cells!
  function clipHalfPlane(poly, ax, ay, bx, by) {
    const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
    const nx = bx - ax, ny = by - ay;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const dp = (p[0] - mx) * nx + (p[1] - my) * ny;
      const dq = (q[0] - mx) * nx + (q[1] - my) * ny;
      if (dp <= 0) out.push(p);
      if ((dp <= 0 && dq > 0) || (dp > 0 && dq <= 0)) {
        const u = dp / (dp - dq);
        out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
      }
    }
    return out;
  }

  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12.5, 12.5, W - 25, H - 25);

  // Exploded breathing curve: generous base spread so all 3 layers remain cleanly separated
  const explode = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
  const spread = 32 + explode * 36;

  // Vertical assembly guide axis
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(192,247,145,0.28)';
  ctx.lineWidth = 1.2;
  for (const [gx, gy] of [[-70,-50],[70,-50],[70,50],[-70,50]]) {
    const top = isoPt(gx, gy, 70 + spread);
    const bot = isoPt(gx, gy, -50 - spread * 0.6);
    ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(...bot); ctx.stroke();
  }
  ctx.restore();

  // Layer 1 (Bottom): Logic PCB & Mulberry32 Die
  const zPCB = -42 - spread * 0.65;
  drawIsoSlab(168, 128, 10, zPCB, '#172822', '#0d1915', '#11211b', '#468c6c');
  ctx.strokeStyle = '#c0f791';
  ctx.lineWidth = 1.4;
  for (let k = -45; k <= 45; k += 22) {
    const a = isoPt(-62, k, zPCB + 0.5), b = isoPt(62, k, zPCB + 0.5);
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }
  drawIsoSlab(44, 44, 6, zPCB + 6, '#c0f791', '#7ab54e', '#99d46a', '#172019');

  // Layer 2 (Middle): Milled Aluminum Control Deck + Tactile 2x2 Keyswitches & Joystick
  const zDeck = 0;
  drawIsoSlab(176, 136, 14, zDeck, '#222836', '#141822', '#1a202c', 'rgba(255,255,255,0.18)');
  const pressIdx = Math.floor(t * 4) % 4;
  const pads = [[22,12],[48,12],[22,38],[48,38]];
  pads.forEach(([px, py], idx) => {
    const depressed = idx === pressIdx ? 3 : 0;
    drawIsoSlab(18, 18, 8 - depressed, zDeck + 8 - depressed, idx === pressIdx ? '#c0f791' : '#f4f4f6', '#7b8294', '#b0b7c6', '#101219', px, py);
  });
  const stickA = t * Math.PI * 2;
  const sx = -36 + Math.cos(stickA) * 6, sy = 28 + Math.sin(stickA) * 6;
  const baseP = isoPt(-36, 28, zDeck + 1);
  const topP = isoPt(sx, sy, zDeck + 19);
  ctx.strokeStyle = '#a0a6b8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(...baseP); ctx.lineTo(...topP); ctx.stroke();
  ctx.fillStyle = '#fb719f';
  ctx.beginPath(); ctx.arc(topP[0], topP[1], 7.5, 0, Math.PI * 2); ctx.fill();

  // Layer 3 (Top): 960x600 Glass Display Plane with ANALYTICAL VECTOR VORONOI TESSELLATION
  const zScreen = 44 + spread * 0.85;
  drawIsoSlab(176, 136, 8, zScreen, '#141923', '#0d1017', '#111621', 'rgba(192,247,145,0.45)');

  const scrCorners = [isoPt(-76, -54, zScreen + 0.6), isoPt(76, -54, zScreen + 0.6), isoPt(76, 54, zScreen + 0.6), isoPt(-76, 54, zScreen + 0.6)];
  ctx.save();
  ctx.beginPath();
  scrCorners.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.closePath();
  ctx.clip();

  const seeds = BASE_SEEDS.map(([bx, by], i) => [
    bx + Math.sin(t * Math.PI * 2 + i * 1.3) * 0.09,
    by + Math.cos(t * Math.PI * 2 + i * 0.9) * 0.09
  ]);
  for (let i = 0; i < seeds.length; i++) {
    let cell = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let j = 0; j < seeds.length; j++) {
      if (i !== j) cell = clipHalfPlane(cell, seeds[i][0], seeds[i][1], seeds[j][0], seeds[j][1]);
    }
    if (cell.length >= 3) {
      ctx.fillStyle = WING_COLORS[i];
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      cell.forEach(([u, v], idx) => {
        const p = isoPt(-76 + u * 152, -54 + v * 108, zScreen + 0.6);
        idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#101219';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  seeds.forEach(([sx0, sy0]) => {
    const p = isoPt(-76 + sx0 * 152, -54 + sy0 * 108, zScreen + 0.8);
    ctx.fillStyle = '#101219';
    ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  // Right Callout Specs — leader-line signs fixed so callouts track their hardware layers!
  const rx = 620;
  ctx.fillStyle = '#c0f791';
  ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
  ctx.fillText('MECHANICAL CABINET SCULPTURE // EXPLODED ASSEMBLY', rx, 52);

  const specs = [
    ['01 / STAGE', '960×600 Canvas2D · 8-Wing Voronoi Field', 114 - spread * 0.35, '#c0f791'],
    ['02 / INPUT', 'Universal Duality · Stick, Cross, Tilt & Keys', 166, '#f4f4f6'],
    ['03 / CORE',  'Zero-Byte Web Audio · Mulberry32 · Offline APK', 216 + spread * 0.35, '#79e2c1']
  ];
  specs.forEach(([title, sub, sy, col], idx) => {
    ctx.fillStyle = col;
    ctx.font = '700 12px ui-monospace, Consolas, monospace';
    ctx.fillText(title, rx, sy);
    ctx.fillStyle = '#a0a6b8';
    ctx.font = '500 13px Inter, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(sub, rx, sy + 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    const targetZ = idx === 0 ? zScreen : idx === 1 ? zDeck : zPCB;
    const anchor = isoPt(88, 0, targetZ);
    ctx.beginPath();
    ctx.moveTo(rx - 14, sy - 4);
    ctx.lineTo(anchor[0] + 20, anchor[1]);
    ctx.lineTo(anchor[0], anchor[1]);
    ctx.stroke();
  });
};
</script>
</body>
</html>`;

async function renderSequence(page, fnName, outGif, sheetName, frames = 96) {
  const fdir = path.join(SCRATCH, fnName);
  fs.mkdirSync(fdir, { recursive: true });
  for (let i = 0; i < frames; i++) {
    const t = i / frames;
    await page.evaluate(([fn, time]) => window[fn](time), [fnName, t]);
    await page.screenshot({ path: path.join(fdir, `f_${String(i).padStart(3, '0')}.png`) });
  }
  execFileSync('ffmpeg', [
    '-y', '-framerate', '16', '-i', path.join(fdir, 'f_%03d.png'),
    '-vf', 'fps=16,split[s0][s1];[s0]palettegen=max_colors=32:stats_mode=full[p];[s1][p]paletteuse=dither=none',
    outGif
  ], { stdio: 'ignore' });
  execFileSync('python', ['-c', `
from PIL import Image
indices = [0, 8, 16, 24, 32, 40, 48, 56]
W, H = 480, 160
sheet = Image.new('RGB', (W * 4, H * 2), (16, 18, 25))
for k, idx in enumerate(indices):
    r, c = divmod(k, 4)
    im = Image.open(f'${fdir.replaceAll('\\', '/')}/f_{idx:03d}.png').resize((W, H), Image.LANCZOS)
    sheet.paste(im, (c * W, r * H))
sheet.save('${path.join(SCRATCH, sheetName).replaceAll('\\', '/')}')
`]);
  console.log(`Generated ${path.basename(outGif)} (${(fs.statSync(outGif).size / 1024).toFixed(1)} KB)`);
}

async function main() {
  const htmlPath = path.join(SCRATCH, 'comp.html');
  fs.writeFileSync(htmlPath, HTML);
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 320 } });
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'));

  await renderSequence(page, 'renderMoireEpicycle', path.join(ROOT, 'assets/brand/moire-epicycle-fox.gif'), 'moire_sheet.png', 64);
  await renderSequence(page, 'renderCabinetSculpture', path.join(ROOT, 'assets/brand/cabinet-sculpture.gif'), 'cabinet_sheet.png', 64);

  await browser.close();
}

main().catch(err => { console.error(err); process.exit(1); });
