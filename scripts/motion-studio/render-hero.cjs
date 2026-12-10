'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SCRATCH = 'C:/Users/subha/.gemini/antigravity/brain/c71b7fe0-22d6-41b8-afdf-8d2165974e93/scratch/hero_build';
fs.mkdirSync(SCRATCH, { recursive: true });

const HTML = String.raw`<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>body{margin:0;background:#101219;overflow:hidden;}canvas{display:block;}</style></head>
<body>
<canvas id="c" width="960" height="360"></canvas>
<script>
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 360;

const clamp01 = v => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t-1,3) + c1 * Math.pow(t-1,2); };
const easeInOutQuart = t => t < 0.5 ? 8*t*t*t*t : 1 - Math.pow(-2*t+2, 4)/2;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpColor(h1, h2, t) {
  const a = hexToRgb(h1), b = hexToRgb(h2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}

// 8 conserved triangles that start as the 2x2 grid of 4 squares inside the approved logo!
// Local space centered at (0,0), logo tile size = 24 each, gap = 8 -> centers at (-16,-16), (16,-16), (-16,16), (16,16)
function squareTris(cx, cy, half) {
  const x0 = cx - half, x1 = cx + half, y0 = cy - half, y1 = cy + half;
  return [
    [[x0, y0], [x1, y0], [x0, y1]],
    [[x1, y0], [x1, y1], [x0, y1]]
  ];
}

// Pose 0: Approved 2x2 mark tiles (tilted -8 deg applied in transform)
const POSE_MARK = [
  ...squareTris(-19, -19, 13.5), // 0,1: Top-Left
  ...squareTris( 19, -19, 13.5), // 2,3: Top-Right
  ...squareTris(-19,  19, 13.5), // 4,5: Bottom-Left
  ...squareTris( 19,  19, 13.5)  // 6,7: Bottom-Right
];
const COL_MARK = ['#172019','#172019','#172019','#172019','#172019','#172019','#172019','#172019'];

// Pose 1: Geometric Origami Fox Head (exact 8 conserved triangles, spatially ordered to prevent crossing!)
const POSE_FOX = [
  [[-66, -86], [-24, -40], [-74, -22]], // 0: Left ear outer (top-left)
  [[-24, -40], [  0, -40], [-20, -14]], // 1: Left brow (top-center-left)
  [[ 66, -86], [ 74, -22], [ 24, -40]], // 2: Right ear outer (top-right)
  [[ 24, -40], [ 20, -14], [  0, -40]], // 3: Right brow (top-center-right)
  [[-74, -22], [-20, -14], [-42,  36]], // 4: Left cheek (bottom-left)
  [[-20, -14], [  0,  16], [-42,  36]], // 5: Left muzzle (bottom-center-left)
  [[ 74, -22], [ 42,  36], [ 20, -14]], // 6: Right cheek (bottom-right)
  [[ 20, -14], [ 42,  36], [  0,  16]]  // 7: Right muzzle (bottom-center-right)
];
const COL_FOX = ['#c0f791','#e5ffd0','#a4e87b','#d4ffb3','#fb719f','#f4f4f6','#ffb86b','#79e2c1'];

// Pose 2: Isometric Hexagon / Penrose Cube (all 8 triangles luminous, no muddy dark overlaps!)
const R = 76;
const sx = R * 0.866, sy = R * 0.5;
const POSE_CUBE = [
  [[-sx, -sy], [0, -R], [0, 0]],      // 0: Top-left half
  [[0, -R], [sx, -sy], [0, 0]],       // 1: Top-right half
  [[0, -R*0.48], [sx*0.48, -sy*0.48], [0, 0]], // 2: Top-right inner facet
  [[0, -R*0.48], [0, 0], [-sx*0.48, -sy*0.48]], // 3: Top-left inner facet
  [[-sx, -sy], [0, 0], [-sx, sy]],    // 4: Left face upper
  [[0, 0], [0, R], [-sx, sy]],        // 5: Left face lower
  [[sx, -sy], [sx, sy], [0, 0]],      // 6: Right face upper
  [[0, 0], [sx, sy], [0, R]]          // 7: Right face lower
];
const COL_CUBE = ['#c0f791','#a8eb76','#e5ffd0','#d4ffb3','#fb719f','#e45584','#79e2c1','#57c9a6'];

// Pose 3: Leaping Kinetic Fox in full profile (spatially aligned!)
const POSE_LEAP = [
  [[-34, -16], [-74, -34], [-96, -12]], // 0: Tail upper (left-top)
  [[-34, -16], [ 34, -22], [-18,  10]], // 1: Back (center-top)
  [[ 42, -52], [ 62, -26], [ 34, -22]], // 2: Ear (right-top)
  [[ 34, -22], [ 84, -14], [ 46,   2]], // 3: Snout (far-right)
  [[-34, -16], [-96, -12], [-58,   4]], // 4: Tail lower (left-mid)
  [[-34, -16], [-18,  10], [-74,  28]], // 5: Hind leg (left-bot)
  [[ 34, -22], [ 46,   2], [-18,  10]], // 6: Chest / Neck (right-mid)
  [[ 18,   2], [ 62,  34], [  4,  18]]  // 7: Front leg (right-bot)
];
const COL_LEAP = ['#f4f4f6','#c0f791','#c0f791','#f4f4f6','#ffb86b','#79e2c1','#ffb86b','#fb719f'];

function lerpPose(pA, pB, cA, cB, t, stagger = 0.03) {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const lt = easeInOutCubic(clamp01((t - i * stagger) / (1 - 7 * stagger)));
    const tri = [0,1,2].map(v => [
      lerp(pA[i][v][0], pB[i][v][0], lt),
      lerp(pA[i][v][1], pB[i][v][1], lt)
    ]);
    out.push({ tri, col: lerpColor(cA[i], cB[i], lt), lt });
  }
  return out;
}

function drawWorldGlyphsOnCube(p) {
  // Clean geometric world schematics on the 3 isometric cube faces (no winking-face dots!)
  ctx.save();
  ctx.globalAlpha = Math.sin(p * Math.PI);
  // Top face: Racing apex dashed curve
  ctx.strokeStyle = '#101219';
  ctx.lineWidth = 2.8;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(-28, -32);
  ctx.quadraticCurveTo(0, -52, 28, -32);
  ctx.stroke();
  ctx.setLineDash([]);
  // Left face: Clean 2x2 sliding puzzle grid
  ctx.strokeStyle = '#101219';
  ctx.lineWidth = 2;
  ctx.strokeRect(-42, -2, 16, 16);
  ctx.fillStyle = '#101219';
  ctx.fillRect(-24, 14, 16, 16);
  // Right face: Orbital concentric arc + trajectory arrow
  ctx.strokeStyle = '#101219';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(30, 14, 14, -0.8, 2.1);
  ctx.stroke();
  ctx.restore();
}

window.renderHeroFrame = function(t) {
  ctx.fillStyle = '#101219';
  ctx.fillRect(0, 0, W, H);

  // Architectural drafting grid + subtle edge coordinate ticks
  ctx.strokeStyle = 'rgba(255,255,255,0.038)';
  ctx.lineWidth = 1;
  for (let x = 48; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 36; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Outer studio frame
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.strokeRect(16.5, 16.5, W - 33, H - 33);

  // Choreography timeline [0..1] over 5.0s:
  // 0.00 - 0.12: Quiet stillness on approved mark -> anticipation squash
  // 0.12 - 0.26: 4 tiles unlock -> 8 conserved triangles morph into Origami Fox Head
  // 0.26 - 0.38: Fox head holds cleanly with subtle ear twitch
  // 0.38 - 0.54: Origami Fox folds into Impossible Penrose Isometric Cube
  // 0.54 - 0.66: Cube unfolds into Leaping Kinetic Fox
  // 0.66 - 0.75: Leaping Fox holds cleanly at peak velocity
  // 0.75 - 0.89: Leaping Fox converges & snaps back into approved -8deg mint mark
  // 0.89 - 1.00: Intentional stillness & lock

  const stageX = 220;
  const stageY = 182;

  // Compute dynamic horizontal stage offset during the leap
  let offsetX = 0;
  if (t >= 0.54 && t <= 0.89) {
    const lp = seg(t, 0.54, 0.89);
    offsetX = Math.sin(lp * Math.PI) * 34;
  }

  // Draw the mint outer badge shell during Mark entry & exit (synced cleanly after leap collapses)
  const mintEntryAlpha = t < 0.16 ? 1 - easeInOutCubic(seg(t, 0.11, 0.16)) : 0;
  const mintExitAlpha  = t > 0.83 ? easeOutCubic(seg(t, 0.83, 0.89)) : 0;
  const mintAlpha = Math.max(mintEntryAlpha, mintExitAlpha);

  if (mintAlpha > 0.01) {
    let squashX = 1, squashY = 1, rotDeg = -8, scale = 1;
    if (t < 0.16) {
      const p = seg(t, 0.06, 0.13);
      const sq = Math.sin(p * Math.PI) * 0.14;
      squashX = 1 + sq; squashY = 1 - sq;
      rotDeg = lerp(-8, 0, easeInOutCubic(seg(t, 0.08, 0.15)));
      scale = lerp(1, 1.22, easeInOutCubic(seg(t, 0.11, 0.16)));
    } else {
      const p = seg(t, 0.83, 0.92);
      scale = lerp(1.18, 1, easeOutBack(p));
      rotDeg = lerp(8, -8, easeOutBack(p));
    }
    ctx.save();
    ctx.globalAlpha = mintAlpha;
    ctx.translate(stageX, stageY);
    ctx.rotate(rotDeg * Math.PI / 180);
    ctx.scale(squashX * scale, squashY * scale);
    ctx.fillStyle = '#c0f791';
    ctx.beginPath();
    ctx.roundRect(-48, -48, 96, 96, 27);
    ctx.fill();
    ctx.restore();
  }

  // Determine active pose interpolation
  let facets;
  let globalRot = 0;
  if (t < 0.12) {
    globalRot = lerp(-8, 0, easeInOutCubic(seg(t, 0.08, 0.12))) * Math.PI / 180;
    facets = lerpPose(POSE_MARK, POSE_MARK, COL_MARK, COL_MARK, 0);
  } else if (t < 0.26) {
    const p = seg(t, 0.12, 0.26);
    globalRot = lerp(-8 * (1 - p), 0, p) * Math.PI / 180;
    const cp = clamp01(p * 1.9);
    facets = lerpPose(POSE_MARK, POSE_FOX, COL_MARK, COL_FOX, p, 0.018);
    for (let i = 0; i < 8; i++) facets[i].col = lerpColor(COL_MARK[i], COL_FOX[i], easeOutCubic(cp));
  } else if (t < 0.38) {
    const h = seg(t, 0.26, 0.38);
    const earTwitch = Math.sin(h * Math.PI * 2) * 5;
    const foxCopy = POSE_FOX.map((tri, idx) => tri.map(([x, y], vIdx) => {
      if ((idx === 0 || idx === 2) && vIdx === 0) return [x + (idx === 0 ? -earTwitch : earTwitch), y - Math.abs(earTwitch) * 0.5];
      return [x, y];
    }));
    facets = lerpPose(foxCopy, foxCopy, COL_FOX, COL_FOX, 0);
  } else if (t < 0.54) {
    const p = seg(t, 0.38, 0.54);
    facets = lerpPose(POSE_FOX, POSE_CUBE, COL_FOX, COL_CUBE, p, 0.015);
  } else if (t < 0.66) {
    const p = seg(t, 0.54, 0.66);
    facets = lerpPose(POSE_CUBE, POSE_LEAP, COL_CUBE, COL_LEAP, p, 0.015);
  } else if (t < 0.75) {
    // Clean dwell on leaping fox!
    facets = lerpPose(POSE_LEAP, POSE_LEAP, COL_LEAP, COL_LEAP, 0);
  } else if (t < 0.89) {
    const p = seg(t, 0.75, 0.89);
    globalRot = lerp(0, -8, easeOutCubic(p)) * Math.PI / 180;
    facets = lerpPose(POSE_LEAP, POSE_MARK, COL_LEAP, COL_MARK, p, 0.018);
    const cp = clamp01((p - 0.60) / 0.35);
    for (let i = 0; i < 8; i++) facets[i].col = lerpColor(COL_LEAP[i], COL_MARK[i], easeInOutCubic(cp));
  } else {
    globalRot = -8 * Math.PI / 180;
    facets = lerpPose(POSE_MARK, POSE_MARK, COL_MARK, COL_MARK, 0);
  }

  // Draw motion ribbon trail during leap
  if (t >= 0.56 && t <= 0.80) {
    const trailP = seg(t, 0.56, 0.80);
    ctx.save();
    ctx.strokeStyle = 'rgba(192,247,145,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stageX - 110, stageY + 26);
    ctx.quadraticCurveTo(stageX, stageY - 76 * Math.sin(trailP * Math.PI), stageX + offsetX + 40, stageY - 10);
    ctx.stroke();
    ctx.restore();
  }

  // Render the 8 conserved geometric facets
  ctx.save();
  ctx.translate(stageX + offsetX, stageY);
  ctx.rotate(globalRot);

  // Subtle squash on mark idle
  if (t < 0.12) {
    const p = seg(t, 0.06, 0.12);
    const sq = Math.sin(p * Math.PI) * 0.15;
    ctx.scale(1 + sq, 1 - sq);
  } else if (t > 0.86) {
    const p = seg(t, 0.86, 0.94);
    const overshoot = Math.sin(p * Math.PI) * 0.08;
    ctx.scale(1 - overshoot, 1 + overshoot);
  }

  for (const f of facets) {
    ctx.fillStyle = f.col;
    ctx.beginPath();
    ctx.moveTo(f.tri[0][0], f.tri[0][1]);
    ctx.lineTo(f.tri[1][0], f.tri[1][1]);
    ctx.lineTo(f.tri[2][0], f.tri[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = f.col;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Fox head inner chin/nose diamond during Fox Head act (crisp solid white muzzle, no gray fade!)
  if (t >= 0.22 && t <= 0.40) {
    const sc = clamp01(Math.min(seg(t, 0.22, 0.25), 1 - seg(t, 0.37, 0.40)));
    ctx.save();
    ctx.scale(sc, sc);
    ctx.fillStyle = '#e5ffd0';
    ctx.beginPath(); ctx.moveTo(-20,-14); ctx.lineTo(0,-40); ctx.lineTo(20,-14); ctx.lineTo(0,16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f4f6';
    ctx.beginPath(); ctx.moveTo(-42,36); ctx.lineTo(0,16); ctx.lineTo(42,36); ctx.lineTo(0,72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#101219';
    ctx.beginPath(); ctx.moveTo(-11,55); ctx.lineTo(11,55); ctx.lineTo(0,73); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Cube micro-mechanics overlay
  if (t >= 0.48 && t <= 0.60) {
    drawWorldGlyphsOnCube(seg(t, 0.48, 0.60));
  }
  ctx.restore();

  // ================= RIGHT EDITORIAL TYPOGRAPHY & INSTRUMENT TELEMETRY =================
  const tx = 416;

  // Eyebrow metadata strip
  ctx.fillStyle = '#c0f791';
  ctx.font = '700 11px ui-monospace, Consolas, monospace';
  ctx.fillText('100 ORIGINAL GAMES  ·  0 KB DEPENDENCIES  ·  60 FPS CANVAS', tx, 82);

  // Locked, crisp display title (no loop-seam twitch!)
  ctx.font = '800 66px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4f4f6';
  ctx.fillText('ARCADE', tx, 158);
  ctx.fillStyle = '#c0f791';
  ctx.fillText('FOX.', tx, 220);

  // Subtitle
  ctx.fillStyle = '#a0a6b8';
  ctx.font = '500 15px Inter, "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Small games. Great little escapes. Instant in browser & offline Android.', tx, 256);

  // Phase telemetry bar (synced accurately to pose states!)
  const states = [
    [0.00, 0.14, '01 // 2×2 ATOM'],
    [0.14, 0.38, '02 // ORIGAMI FOX'],
    [0.38, 0.56, '03 // PENROSE WORLDS'],
    [0.56, 0.82, '04 // KINETIC LEAP'],
    [0.82, 1.01, '05 // IDENTITY LOCK']
  ];
  const activeState = states.find(([a, b]) => t >= a && t < b) || states[0];

  // Progress bar hairline (clean two-zone capsule + thin progress underline so text never collides!)
  ctx.fillStyle = '#191d27';
  ctx.beginPath(); ctx.roundRect(tx, 280, 480, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Subtle bottom hairline progress meter
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(tx + 18, 309, 444, 2);
  ctx.fillStyle = '#c0f791';
  ctx.fillRect(tx + 18, 309, 444 * t, 2);

  ctx.fillStyle = '#c0f791';
  ctx.font = '700 11px ui-monospace, Consolas, monospace';
  ctx.fillText(activeState[2], tx + 18, 300);

  ctx.fillStyle = '#a0a6b8';
  ctx.textAlign = 'right';
  ctx.fillText('960×600 · MULBERRY32 · WEB AUDIO', tx + 462, 300);
  ctx.textAlign = 'left';
};
</script>
</body>
</html>`;

async function main() {
  const htmlPath = path.join(SCRATCH, 'hero.html');
  fs.writeFileSync(htmlPath, HTML);

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 360 } });
  await page.goto('file:///' + htmlPath.replace(/\\/g, '/'));

  const totalFrames = 120; // 5.0s @ 24fps
  const framesDir = path.join(SCRATCH, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });
  for (let i = 0; i < totalFrames; i++) {
    const t = i / totalFrames;
    await page.evaluate(time => window.renderHeroFrame(time), t);
    await page.screenshot({ path: path.join(framesDir, `f_${String(i).padStart(3, '0')}.png`) });
  }
  await browser.close();

  const outGif = path.join(ROOT, 'assets/brand/hero-title-sequence.gif');
  execFileSync('ffmpeg', [
    '-y', '-framerate', '24', '-i', path.join(framesDir, 'f_%03d.png'),
    '-vf', 'split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=sierra2_4a',
    outGif
  ], { stdio: 'ignore' });

  // Contact sheet (12 keyframes: 4 cols x 3 rows)
  execFileSync('python', ['-c', `
from PIL import Image
indices = [0, 12, 20, 28, 36, 48, 58, 68, 78, 88, 98, 110]
W, H = 480, 180
sheet = Image.new('RGB', (W * 4, H * 3), (16, 18, 25))
for k, idx in enumerate(indices):
    r, c = divmod(k, 4)
    im = Image.open(f'${SCRATCH.replace(/\\\\/g, '/')}/frames/f_{idx:03d}.png').resize((W, H), Image.LANCZOS)
    sheet.paste(im, (c * W, r * H))
sheet.save('${SCRATCH.replace(/\\\\/g, '/')}/hero_contact_sheet.png')
`]);

  console.log(`Generated hero-title-sequence.gif (${(fs.statSync(outGif).size / 1024).toFixed(1)} KB)`);
}

main().catch(err => { console.error(err); process.exit(1); });
