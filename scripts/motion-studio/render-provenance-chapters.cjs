'use strict';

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
  optimizePng,
  reportAsset
} = require('./browser.cjs');

function buildProvenanceHtml(p) {
  const isDark = p.theme === 'dark';
  const cardBg = isDark ? '#0d1016' : '#f1efe7';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 920px;
    height: 544px;
    background: ${p.bg};
    color: ${p.fg};
    font-family: ${FONTS.mono};
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    width: 920px;
    height: 544px;
    padding: 22px 34px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${p.outerBorder};
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    padding-bottom: 10px;
    border-bottom: 1px solid ${p.rule};
    font-size: 9px;
    letter-spacing: 0.16em;
    color: ${p.muted};
  }
  .topbar .mid { color: ${p.accent}; font-weight: 700; }

  .headline-band {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 16px 0 14px;
    border-bottom: 1px solid ${p.ruleStrong};
  }
  h1 {
    font-family: ${FONTS.display};
    font-weight: 700;
    font-stretch: condensed;
    font-size: 46px;
    line-height: 0.92;
    letter-spacing: -0.01em;
    text-transform: uppercase;
  }
  .lead {
    width: 390px;
    font-family: ${FONTS.serif};
    font-style: italic;
    font-size: 13px;
    line-height: 1.48;
    color: ${p.muted};
    text-align: right;
  }

  .columns {
    display: grid;
    grid-template-columns: 1fr 34px 1fr;
    align-items: stretch;
    flex: 1;
    padding: 16px 0 12px;
  }
  .col {
    border: 1px solid ${p.rule};
    background: ${cardBg};
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
  }
  .col-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-bottom: 10px;
    border-bottom: 1px solid ${p.rule};
  }
  .col-eyebrow {
    font-size: 8.5px;
    letter-spacing: 0.16em;
    color: ${p.accent};
    font-weight: 700;
  }
  .col-num {
    font-family: ${FONTS.display};
    font-size: 30px;
    font-weight: 700;
    line-height: 1;
    color: ${p.fg};
  }
  .col-title {
    font-family: ${FONTS.display};
    font-size: 24px;
    font-weight: 700;
    letter-spacing: 0.01em;
    margin-top: 8px;
    text-transform: uppercase;
  }
  .col-prose {
    font-family: ${FONTS.serif};
    font-size: 12px;
    line-height: 1.5;
    color: ${p.muted};
    margin: 6px 0 10px;
  }

  .spec-list {
    border-top: 1px solid ${p.rule};
  }
  .spec-row {
    display: flex;
    justify-content: space-between;
    padding: 5.5px 0;
    border-bottom: 1px solid ${p.rule};
    font-size: 8.5px;
    letter-spacing: 0.08em;
  }
  .spec-row .k { color: ${p.dim}; }
  .spec-row .v { color: ${p.fg}; font-weight: 700; font-variant-numeric: tabular-nums; }

  .bridge {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .bridge-line {
    width: 1px;
    flex: 1;
    background: ${p.rule};
  }
  .bridge-arrow {
    font-size: 14px;
    color: ${p.accent};
    font-weight: 700;
  }

  .diagram-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    border: 1px solid ${p.rule};
    margin-bottom: 8px;
    background: ${p.bg};
  }

  .bottombar {
    display: flex;
    justify-content: space-between;
    padding-top: 10px;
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
      <span>PLATE II · PROVENANCE ARCHIVE</span>
      <span class="mid">CANDY DROP (2024) → ONE HUNDRED WORLDS</span>
      <span>01 STANDALONE + 99 MODULAR</span>
    </div>

    <div class="headline-band">
      <h1>CANDY DROP TO 100 WORLDS</h1>
      <div class="lead">
        “A single 2024 browser canvas loop remained untouched at the root while ninety-nine new cabinets grew beside it on one shared aperture.”
      </div>
    </div>

    <div class="columns">
      <div class="col">
        <div>
          <div class="col-head">
            <span class="col-eyebrow">ORIGIN PLATE · 2024 STANDALONE</span>
            <span class="col-num">01</span>
          </div>
          <div class="col-title">Candy Drop · Root Entry</div>
          <div class="col-prose">
            Lives directly in <strong>index.html</strong> with its own full-viewport Canvas2D loop, starfield, and combo catch physics—never wrapped inside the modular runtime.
          </div>
        </div>

        <div class="diagram-strip">
          <svg width="108" height="38" viewBox="0 0 108 38" aria-hidden="true">
            <line x1="14" y1="6" x2="94" y2="6" stroke="${p.ruleStrong}" stroke-width="1"/>
            <circle cx="26" cy="14" r="4.5" fill="${p.accent}"/>
            <circle cx="54" cy="20" r="3.5" fill="${p.fg}" opacity="0.75"/>
            <polygon points="82,11 87,19 77,19" fill="none" stroke="${p.muted}" stroke-width="1.3"/>
            <rect x="34" y="30" width="40" height="5" rx="2.5" fill="${p.fg}"/>
          </svg>
          <div style="text-align:right;font-size:8px;line-height:1.55;color:${p.muted};letter-spacing:0.1em;">
            MEDALS [1,000 · 3,000 · 6,000]<br>
            4-WAVE LEGACY SYNTH · #LEGACY-NAV
          </div>
        </div>

        <div class="spec-list">
          <div class="spec-row"><span class="k">SOURCE FILE</span><span class="v">INDEX.HTML (FULL-VIEWPORT)</span></div>
          <div class="spec-row"><span class="k">AUDIO SYNTH</span><span class="v">SINE · TRIANGLE · SAWTOOTH · SQUARE</span></div>
          <div class="spec-row"><span class="k">PERSISTENCE</span><span class="v">CANDYDROP_BEST + ARCADECORE</span></div>
          <div class="spec-row"><span class="k">LIMITATION</span><span class="v">NO SHARED THUMB-PAD OVERLAY</span></div>
        </div>
      </div>

      <div class="bridge">
        <div class="bridge-line"></div>
        <div class="bridge-arrow">→</div>
        <div class="bridge-line"></div>
      </div>

      <div class="col">
        <div>
          <div class="col-head">
            <span class="col-eyebrow">MODULAR RUNTIME · ASSETS/ARCADE.JS</span>
            <span class="col-num" style="color:${p.accent};">99</span>
          </div>
          <div class="col-title">Ninety-Nine Mounted Worlds</div>
          <div class="col-prose">
            Each cabinet mounts into a shared <strong>960×600</strong> optical plane via <strong>Arcade.mount</strong>, sharing fixed 1/60s test stepping, daily seeds, and touch haptics.
          </div>
        </div>

        <div class="diagram-strip">
          <svg width="108" height="38" viewBox="0 0 108 38" aria-hidden="true">
            <rect x="4" y="4" width="54" height="30" fill="none" stroke="${p.ruleStrong}" stroke-width="1"/>
            <rect x="15" y="9" width="32" height="20" fill="none" stroke="${p.accent}" stroke-width="1.4"/>
            <text x="68" y="16" font-family="Consolas, monospace" font-size="8" fill="${p.fg}">960×600</text>
            <text x="68" y="28" font-family="Consolas, monospace" font-size="8" fill="${p.accent}">35 CROPS</text>
          </svg>
          <div style="text-align:right;font-size:8px;line-height:1.55;color:${p.muted};letter-spacing:0.1em;">
            FNV-1A + MULBERRY32 · 00:00 UTC<br>
            100 SVG CARDS · 600×380 ART
          </div>
        </div>

        <div class="spec-list">
          <div class="spec-row"><span class="k">MODULE ENTRY</span><span class="v">GAMES/&lt;SLUG&gt;/GAME.JS (99)</span></div>
          <div class="spec-row"><span class="k">AUDIO PROFILES</span><span class="v">6 DYNAMIC PITCH OSCILLATORS</span></div>
          <div class="spec-row"><span class="k">PHONE PLAY</span><span class="v">THUMB STICK · 12 TILT · 2 SWIPE</span></div>
          <div class="spec-row"><span class="k">LOCAL SAVE</span><span class="v">ARCADE-FOX-V1 (CLASSIC + DAILY)</span></div>
        </div>
      </div>
    </div>

    <div class="bottombar">
      <span>CATALOGUE TOTAL: 01 FOUNDING CLASSIC + 99 MODULAR CABINETS = 100</span>
      <span>ARCADE.HTML DISCOVERY HUB · PORTAL.HTML DIAGNOSTICS</span>
    </div>
  </div>
</body>
</html>`;
}

const CHAPTERS = [
  { roman: 'I.', title: 'QUIET LOGIC', wing: 'PUZZLE', count: '30', desc: 'Spatial deduction, logic symmetry, number lattices', examples: 'Merge Lab · Nonogram Nook · Queens Court' },
  { roman: 'II.', title: 'KINETIC REFLEX', wing: 'ACTION', count: '19', desc: 'Reflex geometry, rebound arcs, kinetic survival', examples: 'Prism Breaker · Neon Dojo · Starfall' },
  { roman: 'III.', title: 'RULES OF THE PITCH', wing: 'SPORTS', count: '13', desc: 'Ballistic touch, court rhythm, micro-physics', examples: 'Pocket Striker · Mini Golf Club · Curling Cove' },
  { roman: 'IV.', title: 'SYSTEMS UNDER PRESSURE', wing: 'STRATEGY', count: '12', desc: 'Resource equilibrium, grid foresight, perimeter hold', examples: 'Orbit Guard · Power Grid · Harbor Master' },
  { roman: 'V.', title: 'THE SINGLE BEAT', wing: 'TIMING', count: '12', desc: 'Beat windows, pendulum precision, steady nerve', examples: 'Boomerang Bay · Rhythm Rail · Perfect Pour' },
  { roman: 'VI.', title: 'FELT & WOOD', wing: 'TABLETOP', count: '08', desc: 'Turn-based parlour classics & tactile boards', examples: 'Mahjong Meadow · Reversi Room · Ultimate Grid' },
  { roman: 'VII.', title: 'HORIZON & LINE', wing: 'RACING', count: '05', desc: 'Apex commitment, drift vectors, horizon chase', examples: 'Sunset Sprint · Drift Circuit · Rally Courier' },
  { roman: 'VIII.', title: 'ORIGIN', wing: 'CANDY DROP', count: '01', desc: 'Founding 2024 standalone HTML5 canvas loop', examples: 'Candy Drop (Root Entry · index.html)' }
];

function buildChaptersHtml(p) {
  const rowsHtml = CHAPTERS.map(ch => `
    <div class="row">
      <div class="roman">${ch.roman}</div>
      <div class="title-col">
        <div class="chap-line">
          <span class="chap-title">${ch.title}</span>
          <span class="wing-tag">${ch.wing}</span>
        </div>
        <div class="chap-desc">${ch.desc}</div>
      </div>
      <div class="examples">${ch.examples}</div>
      <div class="count-col">
        <span class="count-num">${ch.count}</span>
        <span class="count-unit">${ch.count === '01' ? 'CABINET' : 'CABINETS'}</span>
      </div>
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
    height: 580px;
    background: ${p.bg};
    color: ${p.fg};
    font-family: ${FONTS.mono};
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  .frame {
    width: 920px;
    height: 580px;
    padding: 22px 34px 18px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid ${p.outerBorder};
  }
  .topbar {
    display: flex;
    justify-content: space-between;
    padding-bottom: 10px;
    border-bottom: 1px solid ${p.rule};
    font-size: 9px;
    letter-spacing: 0.16em;
    color: ${p.muted};
  }
  .topbar .mid { color: ${p.accent}; font-weight: 700; }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding: 14px 0 14px;
    border-bottom: 1px solid ${p.ruleStrong};
  }
  h1 {
    font-family: ${FONTS.display};
    font-weight: 700;
    font-stretch: condensed;
    font-size: 48px;
    line-height: 0.90;
    letter-spacing: -0.01em;
    text-transform: uppercase;
  }
  .sub {
    width: 380px;
    font-family: ${FONTS.serif};
    font-style: italic;
    font-size: 13px;
    line-height: 1.46;
    color: ${p.muted};
    text-align: right;
  }

  .ledger {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 4px 0;
  }
  .row {
    display: grid;
    grid-template-columns: 38px 368px 1fr 116px;
    align-items: center;
    padding: 6.5px 0;
    border-bottom: 1px solid ${p.rule};
  }
  .row:last-child { border-bottom: none; }

  .roman {
    font-size: 10px;
    letter-spacing: 0.14em;
    color: ${p.accent};
    font-weight: 700;
  }
  .title-col {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .chap-line {
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
  .chap-title {
    font-family: ${FONTS.display};
    font-weight: 700;
    font-size: 18.5px;
    letter-spacing: 0.01em;
    line-height: 1.05;
    white-space: nowrap;
    color: ${p.fg};
  }
  .wing-tag {
    font-size: 8.5px;
    letter-spacing: 0.14em;
    color: ${p.accent};
    font-weight: 700;
  }
  .chap-desc {
    font-family: ${FONTS.serif};
    font-size: 11px;
    color: ${p.muted};
  }
  .examples {
    font-family: ${FONTS.mono};
    font-size: 9px;
    color: ${p.dim};
    letter-spacing: 0.04em;
    text-align: right;
    padding-right: 22px;
  }
  .count-col {
    display: flex;
    align-items: baseline;
    justify-content: flex-end;
    gap: 7px;
    border-left: 1px solid ${p.rule};
    padding-left: 14px;
    font-variant-numeric: tabular-nums;
  }
  .count-num {
    font-family: ${FONTS.display};
    font-size: 23px;
    font-weight: 700;
    line-height: 1;
    color: ${p.fg};
  }
  .count-unit {
    font-size: 8px;
    letter-spacing: 0.14em;
    color: ${p.muted};
  }

  .bottombar {
    display: flex;
    justify-content: space-between;
    padding-top: 10px;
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
      <span>PLATE III · CULTURAL CHAPTERS</span>
      <span class="mid">EIGHT DISCIPLINES OF PLAY</span>
      <span>INVENTORY 30 · 19 · 13 · 12 · 12 · 08 · 05 · 01</span>
    </div>

    <div class="header">
      <h1>EIGHT CULTURAL CHAPTERS</h1>
      <div class="sub">
        “One hundred titles organized not as a storefront grid, but as eight disciplined chapters of tempo, calculation, and physical poise.”
      </div>
    </div>

    <div class="ledger">
      ${rowsHtml}
    </div>

    <div class="bottombar">
      <span>VERIFIED INVENTORY: 100 / 100 CABINETS</span>
      <span>99 MODULAR WORLDS + 01 FOUNDING CLASSIC</span>
    </div>
  </div>
</body>
</html>`;
}

async function run() {
  ensureDirs();
  assertFfmpeg();
  const tmp = makeTempDir('af-prov-chap-');
  const browser = await launchBrowser();

  try {
    for (const theme of ['dark', 'light']) {
      const p = PALETTES[theme];

      const page1 = await browser.newPage({ viewport: { width: 920, height: 544 }, deviceScaleFactor: 2 });
      await page1.setContent(buildProvenanceHtml(p), { waitUntil: 'load' });
      const rawProv = path.join(tmp, `provenance-plate-${theme}.raw.png`);
      const outProv = path.join(BRAND_DIR, `provenance-plate-${theme}.png`);
      await page1.screenshot({ path: rawProv });
      await page1.close();
      optimizePng(rawProv, outProv);
      reportAsset(`provenance-plate-${theme}.png`, outProv);

      const page2 = await browser.newPage({ viewport: { width: 920, height: 580 }, deviceScaleFactor: 2 });
      await page2.setContent(buildChaptersHtml(p), { waitUntil: 'load' });
      const rawChap = path.join(tmp, `chapters-plate-${theme}.raw.png`);
      const outChap = path.join(BRAND_DIR, `chapters-plate-${theme}.png`);
      await page2.screenshot({ path: rawChap });
      await page2.close();
      optimizePng(rawChap, outChap);
      reportAsset(`chapters-plate-${theme}.png`, outChap);
    }
  } finally {
    await browser.close();
    removeDirSafe(tmp);
  }
}

if (require.main === module) {
  run().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { run };
