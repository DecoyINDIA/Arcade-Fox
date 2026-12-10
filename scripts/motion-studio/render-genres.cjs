'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SCRATCH = 'C:/Users/subha/.gemini/antigravity/brain/c71b7fe0-22d6-41b8-afdf-8d2165974e93/scratch/genres_build';
fs.mkdirSync(SCRATCH, { recursive: true });

const HTML = String.raw`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>body{margin:0;background:#101219;overflow:hidden;}canvas{display:block;}</style></head>
<body>
<canvas id="c" width="960" height="440"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 440;

const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t-1,3) + c1 * Math.pow(t-1,2); };

const WINGS = [
  { name: 'ACTION', count: '19 CABINETS', col: '#fb719f', sub: 'Parry · Hit-stop · Recoil' },
  { name: 'RACING', count: '05 CABINETS', col: '#ffb86b', sub: 'Apex · Slip-angle · Wake' },
  { name: 'SPORTS', count: '13 CABINETS', col: '#a4e87b', sub: 'Ricochet · Drag · Drop' },
  { name: 'STRATEGY', count: '12 CABINETS', col: '#b2a0ff', sub: 'Hex pulse · Turret lock' },
  { name: 'PUZZLE', count: '30 CABINETS', col: '#79e2c1', sub: 'Tile merge · Optics' },
  { name: 'TABLETOP', count: '08 CABINETS', col: '#5eead4', sub: '3D flip · Domino chain' },
  { name: 'TIMING', count: '12 CABINETS', col: '#c084fc', sub: 'Boomerang · Beat sync' },
  { name: 'ORIGINAL', count: '01 CABINET', col: '#ff8dc5', sub: 'Candy Drop · Combo' }
];

function drawCardShell(colIdx, rowIdx, wing) {
  const cw = 224, ch = 198, gap = 12;
  const x = 14 + colIdx * (cw + gap);
  const y = 16 + rowIdx * (ch + gap);

  ctx.fillStyle = '#151923';
  ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Accent corner dot
  ctx.fillStyle = wing.col;
  ctx.beginPath(); ctx.arc(x + 18, y + 20, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#f4f4f6';
  ctx.font = '800 13px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(wing.name, x + 28, y + 24);

  ctx.fillStyle = '#8e96aa';
  ctx.font = '700 10px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(wing.count, x + cw - 14, y + 23);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#a0a6b8';
  ctx.font = '500 11.5px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText(wing.sub, x + 14, y + ch - 13);

  // Inner stage box
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 36, cw - 24, 128, 10);
  ctx.fillStyle = '#0e1118';
  ctx.fill();
  ctx.clip();
  return { x: x + 12, y: y + 36, w: cw - 24, h: 128, col: wing.col };
}

// 0. ACTION: Parry clash + 3-frame hit-stop + counter recoil
function drawAction(s, t) {
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  // Hit-stop freeze between 0.44 and 0.52!
  const mt = t < 0.44 ? t : t < 0.52 ? 0.44 : t - 0.08;
  const phase = mt / 0.92;

  // Incoming projectile from right
  const projX = phase < 0.48
    ? lerp(s.x + s.w + 10, cx + 10, easeOutCubic(seg(phase, 0, 0.48)))
    : lerp(cx + 10, s.x + s.w + 20, easeOutCubic(seg(phase, 0.48, 0.85)));
  const projY = phase < 0.48
    ? cy + Math.sin(phase * 10) * 6
    : lerp(cy, s.y - 14, seg(phase, 0.48, 0.85));

  // Defender dash + blade arc
  const lunge = Math.sin(seg(phase, 0.30, 0.60) * Math.PI) * 22;
  ctx.fillStyle = '#79e2c1';
  ctx.beginPath(); ctx.roundRect(cx - 56 + lunge, cy - 14, 24, 28, 6); ctx.fill();

  // Crescent slash
  if (phase > 0.36 && phase < 0.68) {
    const sp = seg(phase, 0.36, 0.68);
    ctx.strokeStyle = s.col;
    ctx.lineWidth = 4 * (1 - sp * 0.6);
    ctx.beginPath();
    ctx.arc(cx - 8 + lunge, cy, 32, -1.1 + sp * 0.8, 0.9 + sp * 0.8);
    ctx.stroke();
  }

  // Hit-stop impact diamond
  if (t >= 0.43 && t <= 0.57) {
    const ip = seg(t, 0.43, 0.57);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 10, cy, lerp(4, 28, easeOutCubic(ip)), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Deflected shard
  ctx.save();
  ctx.translate(projX, projY);
  ctx.rotate(phase * 12);
  ctx.fillStyle = s.col;
  ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(10,0); ctx.lineTo(0,7); ctx.lineTo(-10,0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// 1. RACING: Perspective S-curve track + drifting apex chassis
function drawRacing(s, t) {
  const cx = s.x + s.w / 2;
  // Horizon sun
  ctx.fillStyle = 'rgba(255,184,107,0.22)';
  ctx.beginPath(); ctx.arc(cx, s.y + 38, 22, 0, Math.PI * 2); ctx.fill();

  const curve = Math.sin(t * Math.PI * 2) * 34;
  // Road trapezoid curving to vanishing point
  ctx.fillStyle = '#1b202e';
  ctx.beginPath();
  ctx.moveTo(cx - 18 + curve * 0.4, s.y + 38);
  ctx.lineTo(cx + 18 + curve * 0.4, s.y + 38);
  ctx.lineTo(s.x + s.w - 14, s.y + s.h);
  ctx.lineTo(s.x + 14, s.y + s.h);
  ctx.closePath();
  ctx.fill();

  // Animated racing stripes scrolling toward viewer
  ctx.strokeStyle = s.col;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const z = ((i / 6) + t * 2) % 1;
    const pz = z * z;
    const y = lerp(s.y + 40, s.y + s.h, pz);
    const x = cx + curve * 0.4 * (1 - pz);
    ctx.globalAlpha = pz;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 6 + pz * 10); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Drift chassis with counter-steer slip angle
  const carX = cx - curve * 0.45;
  const slip = -curve * 0.012;
  ctx.save();
  ctx.translate(carX, s.y + s.h - 28);
  ctx.rotate(slip);
  ctx.fillStyle = s.col;
  ctx.beginPath(); ctx.roundRect(-16, -10, 32, 20, 5); ctx.fill();
  ctx.fillStyle = '#101219';
  ctx.fillRect(-10, -6, 20, 7);
  // Slipstream trails
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-11, 10); ctx.lineTo(-14 - slip*20, 26); ctx.moveTo(11, 10); ctx.lineTo(8 - slip*20, 26); ctx.stroke();
  ctx.restore();
}

// 2. SPORTS: Billiard / Mini-Golf 2-wall bank shot + cup drop
function drawSports(s, t) {
  const cupX = s.x + s.w - 34, cupY = s.y + s.h - 30;
  // Cup & barrier wall
  ctx.fillStyle = '#242b3b';
  ctx.fillRect(s.x + 16, s.y + 22, s.w - 32, 6);
  ctx.fillRect(s.x + s.w - 22, s.y + 22, 6, s.h - 44);
  ctx.strokeStyle = 'rgba(164,232,123,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cupX, cupY, 11, 0, Math.PI * 2); ctx.stroke();

  // Piecewise ballistic path: Start (x0,y0) -> Top wall bounce -> Right wall bounce -> Cup
  const p0 = [s.x + 28, s.y + s.h - 26];
  const p1 = [s.x + s.w * 0.56, s.y + 32];
  const p2 = [s.x + s.w - 28, s.y + 70];
  const p3 = [cupX, cupY];

  // Faint planned trajectory line
  ctx.save();
  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.stroke();
  ctx.restore();

  let bx, by, scale = 1;
  if (t < 0.30) {
    const u = easeOutCubic(seg(t, 0, 0.30));
    bx = lerp(p0[0], p1[0], u); by = lerp(p0[1], p1[1], u);
  } else if (t < 0.55) {
    const u = seg(t, 0.30, 0.55);
    bx = lerp(p1[0], p2[0], u); by = lerp(p1[1], p2[1], u);
  } else if (t < 0.85) {
    const u = easeOutCubic(seg(t, 0.55, 0.85));
    bx = lerp(p2[0], p3[0], u); by = lerp(p2[1], p3[1], u);
  } else {
    bx = cupX; by = cupY;
    scale = 1 - easeInOutCubic(seg(t, 0.85, 1.0));
  }

  ctx.fillStyle = s.col;
  ctx.beginPath(); ctx.arc(bx, by, 7 * scale, 0, Math.PI * 2); ctx.fill();
}

// 3. STRATEGY: Hexagonal grid pulse + Orbit Guard turret lock
function drawStrategy(s, t) {
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  // Hex grid rings
  for (let r = 1; r <= 3; r++) {
    const rad = r * 20;
    const pulse = Math.sin(t * Math.PI * 4 - r * 1.1) * 0.5 + 0.5;
    ctx.strokeStyle = 'rgba(178,160,255,' + (0.14 + pulse * 0.35).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.stroke();
  }

  // Orbiting drone target
  const da = t * Math.PI * 2;
  const dx = cx + Math.cos(da) * 48, dy = cy + Math.sin(da) * 36;
  ctx.fillStyle = '#fb719f';
  ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();

  // Central turret rotating to track drone + firing pulse beam
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.atan2(dy - cy, dx - cx));
  ctx.fillStyle = s.col;
  ctx.beginPath(); ctx.roundRect(-8, -8, 16, 16, 4); ctx.fill();
  ctx.fillRect(4, -3, 14, 6);
  ctx.restore();

  if (Math.sin(t * Math.PI * 8) > 0.2) {
    ctx.strokeStyle = '#c0f791';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(dx, dy); ctx.stroke();
  }
}

// 4. PUZZLE: 2048 Tile Merge (2+2 -> 4) & clean optical beam divider
function drawPuzzle(s, t) {
  const cy = s.y + s.h / 2;
  // Left lane: 2 + 2 -> 4 merge
  const mx = s.x + 48, my = cy;
  const mergeP = easeInOutCubic(seg(t, 0.15, 0.52));
  const popP = seg(t, 0.52, 0.72);
  if (t < 0.52) {
    const dist = lerp(22, 0, mergeP);
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#f4f4f6';
      ctx.beginPath(); ctx.roundRect(mx + dir * dist - 13, my - 13, 26, 26, 6); ctx.fill();
      ctx.fillStyle = '#101219';
      ctx.font = '800 13px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('2', mx + dir * dist, my + 5);
    }
  } else {
    const sc = 1 + Math.sin(popP * Math.PI) * 0.22;
    ctx.save(); ctx.translate(mx, my); ctx.scale(sc, sc);
    ctx.fillStyle = s.col;
    ctx.beginPath(); ctx.roundRect(-15, -15, 30, 30, 7); ctx.fill();
    ctx.fillStyle = '#101219';
    ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('4', 0, 5);
    ctx.restore();
  }
  ctx.textAlign = 'left';

  // Subtle vertical divider between puzzle mechanics
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(s.x + 96, s.y + 18); ctx.lineTo(s.x + 96, s.y + s.h - 18); ctx.stroke();

  // Right lane: Rotating mirror deflecting beam rightward only (never crosses divider!)
  const lx = s.x + 124, ly = s.y + 92;
  const ang = lerp(0.42, 0.785, 0.5 - 0.5 * Math.cos(t * Math.PI * 2));
  const aligned = Math.abs(ang - 0.785) < 0.08;
  ctx.strokeStyle = '#ffd27b'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(lx, s.y + 18); ctx.lineTo(lx, ly); ctx.stroke();
  const rAng = Math.PI / 2 - 2 * ang;
  ctx.strokeStyle = aligned ? '#c0f791' : 'rgba(255,210,123,0.45)';
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos(rAng) * 52, ly - Math.sin(rAng) * 52); ctx.stroke();
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(-ang);
  ctx.strokeStyle = '#e2f7e8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = aligned ? '#c0f791' : '#323a4f';
  ctx.beginPath(); ctx.arc(lx + 48, ly, 7, 0, Math.PI * 2); ctx.fill();
}

// 5. TABLETOP: 3D foreshortened Reversi Flip + Domino Wave
function drawTabletop(s, t) {
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  // 4 discs flipping sequentially in perspective
  for (let i = 0; i < 4; i++) {
    const x = s.x + 36 + i * 42;
    const localT = clamp01((t - i * 0.12) / 0.35);
    const flip = Math.cos(localT * Math.PI); // 1 -> -1
    const isMint = flip < 0;
    ctx.save();
    ctx.translate(x, cy);
    ctx.scale(Math.max(0.08, Math.abs(flip)), 1);
    ctx.fillStyle = isMint ? s.col : '#2a3142';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f4f4f6'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
}

// 6. TIMING: Boomerang Bay clockwise Bezier return through 1->2->3
function drawTiming(s, t) {
  const p0 = [s.x + 28, s.y + s.h - 24];
  const targets = [
    [s.x + 62, s.y + 48, '1'],
    [s.x + 114, s.y + 28, '2'],
    [s.x + 162, s.y + 62, '3']
  ];
  // Faint orbital loop guide
  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(192,132,252,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.bezierCurveTo(s.x + 28, s.y + 16, s.x + 188, s.y + 16, s.x + 168, s.y + 84);
  ctx.bezierCurveTo(s.x + 148, s.y + 116, s.x + 62, s.y + 114, p0[0], p0[1]);
  ctx.stroke();
  ctx.restore();

  // Targets 1,2,3 lighting up on pass
  targets.forEach(([tx, ty, lbl], idx) => {
    const hit = t > 0.18 + idx * 0.16 && t < 0.85;
    ctx.strokeStyle = hit ? '#c0f791' : '#ffb86b';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = hit ? '#c0f791' : '#f4f4f6';
    ctx.font = '800 10px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(lbl, tx, ty + 3.5);
  });
  ctx.textAlign = 'left';

  // Boomerang position on parametric loop
  const a = t * Math.PI * 2 - Math.PI * 0.75;
  const bx = s.x + 98 + Math.cos(a) * 68;
  const by = s.y + 62 + Math.sin(a) * 38;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(t * Math.PI * 12);
  ctx.strokeStyle = s.col; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(0, -6); ctx.lineTo(9, 6); ctx.stroke();
  ctx.restore();
}

// 7. ORIGINAL (CANDY DROP): Phase-locked catcher smoothly intercepts ALL 3 falling candies!
function drawOriginal(s, t) {
  const by = s.y + s.h - 22;
  const xs = [s.x + 48, s.x + 100, s.x + 152];
  // Candies land at t = 0.00, 0.333, 0.667 respectively
  const drops = [
    { x: xs[0], ph: 0.0, col: '#ff8dc5' },
    { x: xs[1], ph: 2/3, col: '#c0f791' },
    { x: xs[2], ph: 1/3, col: '#ffd27b' }
  ];
  // Piecewise cosine-eased catcher trajectory visiting xs[0] -> xs[1] -> xs[2] -> xs[0] at exact impact times!
  const idx = Math.floor(t * 3) % 3;
  const sub = easeInOutCubic((t * 3) % 1);
  const bx = lerp(xs[idx], xs[(idx + 1) % 3], sub);
  const prevBx = lerp(xs[idx], xs[(idx + 1) % 3], easeInOutCubic(Math.max(0, ((t * 3) % 1) - 0.04)));

  for (const d of drops) {
    const u = (t + d.ph) % 1;
    const dy = lerp(s.y + 8, by - 4, u * u);
    ctx.save();
    ctx.translate(d.x, dy);
    ctx.rotate(u * Math.PI * 2);
    ctx.fillStyle = d.col;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.stroke();
    ctx.restore();
    // Catch combo ring flash right after impact!
    if (u < 0.16) {
      const rp = u / 0.16;
      ctx.strokeStyle = d.col;
      ctx.globalAlpha = 1 - rp;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x, by - 6, 8 + rp * 16, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Catcher basket leaning into velocity
  const lean = clamp01(Math.abs(bx - prevBx) * 0.08) * Math.sign(bx - prevBx) * 0.25;
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(lean);
  ctx.fillStyle = '#c0f791';
  ctx.beginPath(); ctx.roundRect(-22, -6, 44, 12, 6); ctx.fill();
  ctx.restore();
}

const DRAWERS = [drawAction, drawRacing, drawSports, drawStrategy, drawPuzzle, drawTabletop, drawTiming, drawOriginal];

window.renderGenres = function(t) {
  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    const c = i % 4, r = Math.floor(i / 4);
    const stage = drawCardShell(c, r, WINGS[i]);
    DRAWERS[i](stage, t);
    ctx.restore();
  }
};
</script>
</body>
</html>`;

async function main() {
  const htmlPath = path.join(SCRATCH, 'genres.html');
  fs.writeFileSync(htmlPath, HTML);
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 440 } });
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'));

  const frames = 96;
  const fdir = path.join(SCRATCH, 'frames');
  fs.mkdirSync(fdir, { recursive: true });
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.renderGenres(t), i / frames);
    await page.screenshot({ path: path.join(fdir, `f_${String(i).padStart(3, '0')}.png`) });
  }
  await browser.close();

  const outGif = path.join(ROOT, 'assets/brand/genre-choreography.gif');
  execFileSync('ffmpeg', [
    '-y', '-framerate', '24', '-i', path.join(fdir, 'f_%03d.png'),
    '-vf', 'split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=sierra2_4a',
    outGif
  ], { stdio: 'ignore' });

  execFileSync('python', ['-c', `
from PIL import Image
indices = [0, 16, 32, 48, 64, 80]
W, H = 480, 220
sheet = Image.new('RGB', (W * 3, H * 2), (16, 18, 25))
for k, idx in enumerate(indices):
    r, c = divmod(k, 3)
    im = Image.open(f'${fdir.replaceAll('\\', '/')}/f_{idx:03d}.png').resize((W, H), Image.LANCZOS)
    sheet.paste(im, (c * W, r * H))
sheet.save('${SCRATCH.replaceAll('\\', '/')}/genres_sheet.png')
`]);

  console.log(`Generated genre-choreography.gif (${(fs.statSync(outGif).size / 1024).toFixed(1)} KB)`);
}

main().catch(err => { console.error(err); process.exit(1); });
