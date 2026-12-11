'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const BRAND_DIR = path.join(ROOT, 'assets', 'brand');
const DOCS_ASSETS_DIR = path.join(ROOT, 'docs', 'assets');

const FONTS = {
  display: "'Bahnschrift', 'DIN Condensed', 'Arial Narrow', 'Liberation Sans Narrow', sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "'Cascadia Mono', Consolas, 'Liberation Mono', monospace"
};

const PALETTES = {
  dark: {
    theme: 'dark',
    bg: '#08090b',
    panel: '#0e1015',
    surface: '#1b1e24',
    fg: '#f6f5f0',
    muted: '#9c9fa6',
    dim: '#6c7078',
    accent: '#c0f791',
    accentSoft: 'rgba(192, 247, 145, 0.16)',
    accentInk: '#172019',
    badgeBg: '#c0f791',
    badgeStroke: 'none',
    rule: 'rgba(246, 245, 240, 0.14)',
    ruleStrong: 'rgba(246, 245, 240, 0.28)',
    outerBorder: 'rgba(246, 245, 240, 0.18)',
    wavePrimary: '#f6f5f0',
    waveSecondary: '#c0f791',
    waveTertiary: '#9c9fa6'
  },
  light: {
    theme: 'light',
    bg: '#f6f5f0',
    panel: '#eceae1',
    surface: '#e4e1d8',
    fg: '#08090b',
    muted: '#484b52',
    dim: '#6c7078',
    accent: '#1b6334',
    accentSoft: 'rgba(27, 99, 52, 0.12)',
    accentInk: '#f6f5f0',
    badgeBg: '#c0f791',
    badgeStroke: 'rgba(23, 32, 25, 0.28)',
    rule: 'rgba(8, 9, 11, 0.14)',
    ruleStrong: 'rgba(8, 9, 11, 0.28)',
    outerBorder: 'rgba(8, 9, 11, 0.20)',
    wavePrimary: '#08090b',
    waveSecondary: '#1b6334',
    waveTertiary: '#484b52'
  }
};

function ensureDirs() {
  fs.mkdirSync(BRAND_DIR, { recursive: true });
  fs.mkdirSync(DOCS_ASSETS_DIR, { recursive: true });
}

function assertFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch (err) {
    throw new Error(
      'ffmpeg is required to build Arcade Fox brand assets (PNG compression & GIF89a palette encoding). ' +
      'Install ffmpeg and ensure it is available on PATH. Original error: ' + err.message
    );
  }
}

function browserCandidates() {
  const list = [];
  if (process.env.CHROME_PATH) list.push(process.env.CHROME_PATH);
  if (process.platform === 'win32') {
    list.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    );
  } else if (process.platform === 'darwin') {
    list.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    list.push(
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  }
  return [...new Set(list)].filter(p => fs.existsSync(p));
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch (defaultErr) {
    const candidates = browserCandidates();
    const errors = [`default Playwright launch: ${defaultErr.message}`];
    for (const executablePath of candidates) {
      try {
        return await chromium.launch({ headless: true, executablePath });
      } catch (err) {
        errors.push(`${executablePath}: ${err.message}`);
      }
    }
    throw new Error(
      'Unable to launch Chromium/Chrome for Arcade Fox brand asset rendering.\n' +
      'Run `npx playwright install chromium` or set CHROME_PATH to a Chrome/Chromium executable.\n' +
      'Attempts:\n  - ' + errors.join('\n  - ')
    );
  }
}

function makeTempDir(prefix = 'arcade-fox-brand-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function removeDirSafe(dirPath) {
  if (!dirPath) return;
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch (_) {}
}

function encodeGif({ inputPattern, fps, outPath, maxColors = 96, dither = 'none', scale = null }) {
  assertFfmpeg();
  const scalePrefix = scale ? `scale=${scale}:flags=lanczos,` : '';
  const vf = `${scalePrefix}split[s0][s1];[s0]palettegen=max_colors=${maxColors}:stats_mode=diff[p];[s1][p]paletteuse=dither=${dither}`;
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', String(fps),
    '-i', inputPattern,
    '-vf', vf,
    outPath
  ], { stdio: 'ignore' });
}

function optimizePng(rawPath, outPath, maxBytes = 250 * 1024, { dither = 'none', targetBytes = 155 * 1024 } = {}) {
  assertFfmpeg();
  fs.copyFileSync(rawPath, outPath);
  const tmpLossless = outPath + '.opt.png';
  try {
    execFileSync('ffmpeg', ['-y', '-i', rawPath, '-compression_level', '9', tmpLossless], { stdio: 'ignore' });
    if (fs.existsSync(tmpLossless) && fs.statSync(tmpLossless).size < fs.statSync(outPath).size) {
      fs.renameSync(tmpLossless, outPath);
    } else if (fs.existsSync(tmpLossless)) {
      fs.unlinkSync(tmpLossless);
    }
  } catch (_) {
    if (fs.existsSync(tmpLossless)) fs.unlinkSync(tmpLossless);
  }

  if (fs.statSync(outPath).size <= targetBytes) {
    return fs.statSync(outPath).size;
  }

  // Palette quantization keeps @2x typographic & screenshot plates crisp while minimizing GitHub payload
  let bestPath = null;
  let bestSize = fs.statSync(outPath).size;
  for (const colors of [256, 192, 144, 112, 96, 64]) {
    const tmp = outPath + `.q${colors}.png`;
    try {
      execFileSync('ffmpeg', [
        '-y',
        '-i', rawPath,
        '-vf', `split[s0][s1];[s0]palettegen=max_colors=${colors}:stats_mode=single[p];[s1][p]paletteuse=dither=${dither}`,
        '-compression_level', '9',
        tmp
      ], { stdio: 'ignore' });
      if (fs.existsSync(tmp)) {
        const qSize = fs.statSync(tmp).size;
        if (qSize < bestSize) {
          if (bestPath && fs.existsSync(bestPath)) fs.unlinkSync(bestPath);
          bestPath = tmp;
          bestSize = qSize;
        } else {
          fs.unlinkSync(tmp);
        }
        if (bestSize <= targetBytes) break;
      }
    } catch (_) {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
  }
  if (bestPath && fs.existsSync(bestPath)) {
    fs.renameSync(bestPath, outPath);
  }

  return fs.statSync(outPath).size;
}

function markHtml({ size = 64, showBorder = false, borderColor = 'rgba(246,245,240,0.22)' } = {}) {
  const rOuter = Math.round(size * 0.28125);
  const tile = Math.round(size * 0.21875);
  const gap = Math.round(size * 0.09375);
  const pad = Math.round((size - (tile * 2 + gap)) / 2);
  const rTile = Math.max(2, Math.round(tile * 0.285));
  return `
    <div style="width:${size}px;height:${size}px;transform:rotate(-8deg);background:#c0f791;border-radius:${rOuter}px;${showBorder ? `box-shadow:inset 0 0 0 1.5px ${borderColor};` : ''}position:relative;flex:none;">
      <div style="position:absolute;left:${pad}px;top:${pad}px;width:${tile}px;height:${tile}px;border-radius:${rTile}px;background:#172019;"></div>
      <div style="position:absolute;left:${pad + tile + gap}px;top:${pad}px;width:${tile}px;height:${tile}px;border-radius:${rTile}px;background:#172019;"></div>
      <div style="position:absolute;left:${pad}px;top:${pad + tile + gap}px;width:${tile}px;height:${tile}px;border-radius:${rTile}px;background:#172019;"></div>
      <div style="position:absolute;left:${pad + tile + gap}px;top:${pad + tile + gap}px;width:${tile}px;height:${tile}px;border-radius:${rTile}px;background:#172019;"></div>
    </div>
  `;
}

function reportAsset(name, filePath) {
  const bytes = fs.statSync(filePath).size;
  console.log(`  ✔ ${name.padEnd(34)} ${(bytes / 1024).toFixed(1).padStart(6)} KB  (${bytes} B)`);
  return bytes;
}

module.exports = {
  ROOT,
  BRAND_DIR,
  DOCS_ASSETS_DIR,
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
};
