'use strict';
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const SCRATCH = 'C:/Users/subha/.gemini/antigravity/brain/c71b7fe0-22d6-41b8-afdf-8d2165974e93/scratch/gameplay_build';
fs.mkdirSync(SCRATCH, { recursive: true });

const GAMES = [
  { id: 'sunset-sprint', title: 'Sunset Sprint', wing: 'RACING', col: '#ffb86b' },
  { id: 'starfall',      title: 'Starfall',      wing: 'ACTION', col: '#c3a3ff' },
  { id: 'orbit-guard',   title: 'Orbit Guard',   wing: 'STRATEGY', col: '#b2a0ff' },
  { id: 'merge-lab',     title: 'Merge Lab',     wing: 'PUZZLE', col: '#ffd27b' },
  { id: 'neon-dojo',     title: 'Neon Dojo',     wing: 'ACTION', col: '#fb719f' },
  { id: 'boomerang-bay', title: 'Boomerang Bay', wing: 'TIMING', col: '#c084fc' }
];

const FRAMES = 48; // 48 frames @ 12fps = 4.0s crisp loop (<700 KB)

async function captureGameFrames(browser, baseUrl, game) {
  const dir = path.join(SCRATCH, game.id);
  fs.mkdirSync(dir, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  await page.goto(`${baseUrl}/games/${game.id}/index.html?test=1`, { waitUntil: 'load' });
  await page.evaluate(() => window.__arcade.start('classic'));

  const canvas = page.locator('#game');

  // Pre-warm each game so action & combat are immediately alive on Frame 1!
  if (game.id === 'sunset-sprint') {
    await page.keyboard.down('ArrowUp');
    await page.evaluate(() => window.__arcade.step(0.6));
  } else if (game.id === 'starfall') {
    await page.evaluate(() => window.__arcade.step(2.8));
  } else if (game.id === 'orbit-guard') {
    await page.keyboard.press('Space'); // Pad 1 Pulse
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('KeyT');  // Frost
    await page.keyboard.press('Space'); // Pad 2 Frost
    await page.keyboard.press('KeyN');  // Launch Wave 1
    await page.evaluate(() => window.__arcade.step(4.2));
  } else if (game.id === 'merge-lab') {
    await page.keyboard.press('ArrowLeft');
    await page.evaluate(() => window.__arcade.step(0.15));
    await page.keyboard.press('ArrowDown');
    await page.evaluate(() => window.__arcade.step(0.15));
  } else if (game.id === 'neon-dojo') {
    await page.keyboard.down('ArrowRight');
    await page.evaluate(() => window.__arcade.step(0.55));
    await page.keyboard.up('ArrowRight');
  } else if (game.id === 'boomerang-bay') {
    // Compute exact clockwise throw angle from targets[0] so boomerang hits 1 -> 2 -> 3 & returns!
    const { delta } = await page.evaluate(() => {
      const s = window.__arcade.inspect();
      const t0 = s.targets[0];
      const exactBase = Math.atan2(t0.y - 478, t0.x - 220) - 0.1575;
      return { delta: exactBase - s.angle };
    });
    const key = delta >= 0 ? 'ArrowRight' : 'ArrowLeft';
    const dur = Math.abs(delta) / 1.3;
    if (dur > 0.02) {
      await page.keyboard.down(key);
      await page.evaluate(d => window.__arcade.step(d), dur);
      await page.keyboard.up(key);
    }
    await page.keyboard.press('Space');
  }

  const moves = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'];

  for (let i = 0; i < FRAMES; i++) {
    if (game.id === 'sunset-sprint') {
      if (i === 10) await page.keyboard.down('ArrowLeft');
      if (i === 13) { await page.keyboard.up('ArrowLeft'); await page.keyboard.down('Space'); }
      if (i === 26) { await page.keyboard.up('Space'); await page.keyboard.down('ArrowRight'); }
      if (i === 30) await page.keyboard.up('ArrowRight');
      await page.evaluate(() => window.__arcade.step(1 / 16));
    } else if (game.id === 'starfall') {
      if (i === 4) await page.keyboard.down('ArrowRight');
      if (i === 18) { await page.keyboard.up('ArrowRight'); await page.keyboard.press('Space'); await page.keyboard.down('ArrowLeft'); }
      if (i === 34) await page.keyboard.up('ArrowLeft');
      await page.evaluate(() => window.__arcade.step(1 / 16));
    } else if (game.id === 'orbit-guard') {
      if (i === 14) { await page.keyboard.press('ArrowRight'); await page.keyboard.press('KeyT'); await page.keyboard.press('Space'); }
      await page.evaluate(() => window.__arcade.step(1 / 12));
    } else if (game.id === 'merge-lab') {
      if (i % 8 === 3) await page.keyboard.press(moves[Math.floor(i / 8) % moves.length]);
      await page.evaluate(() => window.__arcade.step(1 / 16));
    } else if (game.id === 'neon-dojo') {
      if (i === 6) await page.keyboard.press('KeyJ');
      if (i === 14) await page.keyboard.press('KeyK');
      if (i === 22) await page.keyboard.down('KeyL');
      if (i === 30) { await page.keyboard.up('KeyL'); await page.keyboard.press('Space'); }
      if (i === 38) await page.keyboard.press('KeyK');
      await page.evaluate(() => window.__arcade.step(1 / 20));
    } else if (game.id === 'boomerang-bay') {
      if (i === 22) await page.keyboard.press('Space'); // catch return
      if (i === 28) await page.keyboard.press('Space'); // launch arrangement 2!
      await page.evaluate(() => window.__arcade.step(1 / 18));
    }

    await canvas.screenshot({ path: path.join(dir, `f_${String(i).padStart(3, '0')}.png`) });
  }
  await page.close();
}

async function main() {
  const port = 34678;
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.cjs')], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore'
  });
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/arcade.html`);
      if (res.ok) break;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 150));
  }

  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });

  for (const g of GAMES) {
    console.log(`Capturing real gameplay: ${g.id}...`);
    await captureGameFrames(browser, `http://127.0.0.1:${port}`, g);
  }
  await browser.close();
  server.kill();

  // Composite 3x2 studio cinema wall (960x456) using Python PIL with crisp bezels & corner tags
  const compDir = path.join(SCRATCH, 'composite');
  fs.mkdirSync(compDir, { recursive: true });
  const pyScript = `
import os, json
from PIL import Image, ImageDraw, ImageFont

SCRATCH = "${SCRATCH.replaceAll('\\', '/')}"
GAMES = ${JSON.stringify(GAMES)}
FRAMES = ${FRAMES}
W, H = 960, 484
CW, CH = 304, 190
GAP_X, GAP_Y = 12, 14

try:
    font_b = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 12)
    font_m = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 10)
except:
    font_b = ImageFont.load_default()
    font_m = font_b

def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

for i in range(FRAMES):
    frame = Image.new('RGB', (W, H), (16, 18, 25))
    draw = ImageDraw.Draw(frame)
    # Top exhibition header bar
    draw.text((16, 10), "AUTHENTIC 960x600 GAMEPLAY CAPTURE  //  6 LIVE ENGINES", fill=(192, 247, 145), font=font_m)
    draw.text((W - 16, 10), f"FRAME {i+1:02d}/{FRAMES} · 0 KB DEPS", fill=(160, 166, 184), font=font_m, anchor="ra")

    for idx, g in enumerate(GAMES):
        c, r = idx % 3, idx // 3
        x = 12 + c * (CW + GAP_X)
        y = 32 + r * (CH + 22 + GAP_Y)
        # Bezel frame
        draw.rounded_rectangle([x, y, x + CW, y + CH + 22], radius=10, fill=(21, 25, 35), outline=(42, 48, 66), width=1)
        # Crop 4px browser focus border from canvas edge cleanly
        raw = Image.open(f"{SCRATCH}/{g['id']}/f_{i:03d}.png")
        rw, rh = raw.size
        im = raw.crop((4, 4, rw - 4, rh - 4)).resize((CW - 4, CH - 2), Image.LANCZOS)
        frame.paste(im, (x + 2, y + 2))
        # Caption bar below screen
        col = hex_rgb(g['col'])
        draw.ellipse([x + 10, y + CH + 8, x + 16, y + CH + 14], fill=col)
        draw.text((x + 22, y + CH + 4), g['title'], fill=(244, 244, 246), font=font_b)
        draw.text((x + CW - 10, y + CH + 5), g['wing'], fill=col, font=font_m, anchor="ra")
    frame.save(f"{SCRATCH}/composite/c_{i:03d}.png")

# Save 6-frame contact sheet
sheet = Image.new('RGB', (480 * 3, 242 * 2), (16, 18, 25))
for k, idx in enumerate([0, 10, 20, 30, 40, 50]):
    rr, cc = divmod(k, 3)
    im = Image.open(f"{SCRATCH}/composite/c_{idx:03d}.png").resize((480, 242), Image.LANCZOS)
    sheet.paste(im, (cc * 480, rr * 242))
sheet.save(f"{SCRATCH}/gameplay_sheet.png")
`;
  const pyPath = path.join(SCRATCH, 'compose.py');
  fs.writeFileSync(pyPath, pyScript);
  execFileSync('python', [pyPath]);

  const outGif = path.join(ROOT, 'assets/brand/gameplay-reel.gif');
  execFileSync('ffmpeg', [
    '-y', '-framerate', '12', '-i', path.join(compDir, 'c_%03d.png'),
    '-vf', 'scale=840:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=none',
    outGif
  ], { stdio: 'ignore' });
  console.log(`Generated gameplay-reel.gif (${(fs.statSync(outGif).size / 1024).toFixed(1)} KB)`);
}

main().catch(err => { console.error(err); process.exit(1); });
