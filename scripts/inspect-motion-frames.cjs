'use strict';

/**
 * Motion frame-extraction & 3x2 contact-sheet QA harness for Arcade Fox.
 * Extracts 6 semantic keyframes (opening, early transition, midpoint,
 * peak composition, hold, final loop) for every .gif in assets/brand/.
 *
 * Usage:
 *   node scripts/inspect-motion-frames.cjs
 *   node scripts/inspect-motion-frames.cjs --out test-results/motion-frames
 *   node scripts/inspect-motion-frames.cjs --gif hero-exhibition.gif
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const brandDir = path.join(rootDir, 'assets', 'brand');

const KEYFRAME_SPECS = [
  { slug: '01-opening', label: '01 OPENING', ratio: 0.0 },
  { slug: '02-early-transition', label: '02 EARLY TRANSITION', ratio: 0.18 },
  { slug: '03-midpoint', label: '03 MIDPOINT', ratio: 0.42 },
  { slug: '04-peak-composition', label: '04 PEAK COMPOSITION', ratio: 0.65 },
  { slug: '05-hold', label: '05 HOLD', ratio: 0.85 },
  { slug: '06-final-loop', label: '06 FINAL LOOP', ratio: 1.0 }
];

function parseArgs(argv) {
  let outDir = path.join(rootDir, 'test-results', 'motion-frames');
  let gifFilter = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) {
      outDir = path.resolve(process.cwd(), argv[++i]);
    } else if (argv[i] === '--gif' && argv[i + 1]) {
      gifFilter = argv[++i];
    }
  }
  return { outDir, gifFilter };
}

function assertFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch (err) {
    throw new Error(
      'ffmpeg is required to extract motion keyframes. Install ffmpeg and ensure it is on PATH. ' +
      `Original error: ${err.message}`
    );
  }
}

function hasPillow() {
  for (const py of ['python', 'python3']) {
    try {
      execFileSync(py, ['-c', 'import PIL'], { stdio: 'ignore' });
      return py;
    } catch (_) {}
  }
  return null;
}

function buildContactSheetWithPillow(pythonCmd, frameEntries, outSheetPath, gifName, totalFrames) {
  const payload = JSON.stringify({
    frameEntries,
    outSheetPath,
    gifName,
    totalFrames
  });
  const pyScript = `
import json, sys
from PIL import Image, ImageDraw, ImageFont

cfg = json.loads(sys.argv[1])
entries = cfg["frameEntries"]
imgs = [Image.open(e["path"]).convert("RGB") for e in entries]
w, h = imgs[0].size

cols, rows = 3, 2
pad = 16
hdr_h = 34
cell_hdr = 24
sheet_w = cols * w + (cols + 1) * pad
sheet_h = hdr_h + rows * (h + cell_hdr) + (rows + 1) * pad

sheet = Image.new("RGB", (sheet_w, sheet_h), (11, 13, 17))
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default()

draw.text((pad, 10), f"{cfg['gifName']}  |  {cfg['totalFrames']} frames  |  6 semantic keyframes", fill=(192, 247, 145), font=font)

for idx, (entry, im) in enumerate(zip(entries, imgs)):
    r, c = divmod(idx, cols)
    x = pad + c * (w + pad)
    y = hdr_h + pad + r * (h + cell_hdr + pad)
    draw.rectangle([x - 1, y - 1, x + w, y + cell_hdr + h], outline=(55, 60, 70), width=1)
    draw.rectangle([x, y, x + w - 1, y + cell_hdr - 1], fill=(20, 23, 30))
    draw.text((x + 8, y + 6), f"{entry['label']}  [frame {entry['frameNum']}/{cfg['totalFrames']}]", fill=(246, 245, 240), font=font)
    sheet.paste(im, (x, y + cell_hdr))

sheet.save(cfg["outSheetPath"], optimize=True)
`;
  execFileSync(pythonCmd, ['-c', pyScript, payload], { stdio: 'inherit' });
}

function buildContactSheetWithFfmpeg(framesDir, outSheetPath) {
  execFileSync('ffmpeg', [
    '-y',
    '-framerate', '1',
    '-i', path.join(framesDir, 'kf_%02d.png'),
    '-vf', 'tile=3x2:padding=12:margin=12:color=0x0b0d11',
    '-frames:v', '1',
    outSheetPath
  ], { stdio: 'ignore' });
}

function inspectMotionFrames({ outDir, gifFilter } = {}) {
  assertFfmpeg();
  const targetOut = outDir || path.join(rootDir, 'test-results', 'motion-frames');
  fs.mkdirSync(targetOut, { recursive: true });

  const allGifs = fs.readdirSync(brandDir)
    .filter(f => f.toLowerCase().endsWith('.gif'))
    .sort();

  const gifs = gifFilter
    ? allGifs.filter(f => f === gifFilter || path.basename(f, '.gif') === gifFilter)
    : allGifs;

  if (gifs.length === 0) {
    throw new Error(`No matching .gif files found in ${brandDir}${gifFilter ? ` for "${gifFilter}"` : ''}`);
  }

  const pillowPython = hasPillow();
  const results = [];

  for (const gifFile of gifs) {
    const gifPath = path.join(brandDir, gifFile);
    const baseName = path.basename(gifFile, '.gif');
    const gifOutDir = path.join(targetOut, baseName);
    fs.mkdirSync(gifOutDir, { recursive: true });

    const tmpDumpDir = fs.mkdtempSync(path.join(os.tmpdir(), `af-frames-${baseName}-`));
    try {
      execFileSync('ffmpeg', [
        '-y',
        '-i', gifPath,
        '-fps_mode', 'passthrough',
        path.join(tmpDumpDir, 'frame_%04d.png')
      ], { stdio: 'ignore' });

      const dumped = fs.readdirSync(tmpDumpDir)
        .filter(f => /^frame_\d+\.png$/.test(f))
        .sort();

      const totalFrames = dumped.length;
      if (totalFrames === 0) {
        throw new Error(`ffmpeg extracted 0 frames from ${gifFile}`);
      }

      const frameEntries = [];
      for (let i = 0; i < KEYFRAME_SPECS.length; i++) {
        const spec = KEYFRAME_SPECS[i];
        const idx0 = Math.min(totalFrames - 1, Math.max(0, Math.round((totalFrames - 1) * spec.ratio)));
        const srcFrame = path.join(tmpDumpDir, dumped[idx0]);
        const dstFrame = path.join(gifOutDir, `${spec.slug}.png`);
        const tileAlias = path.join(tmpDumpDir, `kf_${String(i + 1).padStart(2, '0')}.png`);
        fs.copyFileSync(srcFrame, dstFrame);
        fs.copyFileSync(srcFrame, tileAlias);
        frameEntries.push({
          slug: spec.slug,
          label: spec.label,
          frameNum: idx0 + 1,
          path: dstFrame
        });
      }

      const contactSheetPath = path.join(targetOut, `${baseName}-contact-sheet.png`);
      if (pillowPython) {
        buildContactSheetWithPillow(pillowPython, frameEntries, contactSheetPath, gifFile, totalFrames);
      } else {
        buildContactSheetWithFfmpeg(tmpDumpDir, contactSheetPath);
      }

      results.push({
        gif: gifFile,
        totalFrames,
        framesDir: gifOutDir,
        contactSheetPath,
        keyframes: frameEntries
      });

      const relSheet = path.relative(rootDir, contactSheetPath);
      const pickedNums = frameEntries.map(e => `${e.slug.slice(0, 2)}:#${e.frameNum}`).join(' ');
      console.log(`✔ ${gifFile.padEnd(28)} ${String(totalFrames).padStart(2)} frames -> ${relSheet} (${pickedNums})`);
    } finally {
      fs.rmSync(tmpDumpDir, { recursive: true, force: true });
    }
  }

  return results;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  inspectMotionFrames(args);
}

module.exports = { inspectMotionFrames, KEYFRAME_SPECS };
