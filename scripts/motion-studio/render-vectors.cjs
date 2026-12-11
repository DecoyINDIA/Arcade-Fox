'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { BRAND_DIR, ensureDirs, reportAsset } = require('./browser.cjs');

function buildClosingSignatureSvg(theme) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#08090b' : '#f6f5f0';
  const border = isDark ? '#f6f5f0' : '#08090b';
  const borderOp = isDark ? '0.18' : '0.22';
  const ruleOp = isDark ? '0.14' : '0.16';
  const fg = isDark ? '#f6f5f0' : '#08090b';
  const muted = isDark ? '#9c9fa6' : '#484b52';
  const accent = isDark ? '#c0f791' : '#1b6334';
  const badgeStroke = isDark ? '' : ' stroke="#172019" stroke-opacity="0.30" stroke-width="1.4"';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 152" width="100%" height="100%" role="img" aria-label="Arcade Fox Black Label Closing Colophon">
  <rect width="920" height="152" fill="${bg}"/>
  <rect x="0.5" y="0.5" width="919" height="151" fill="none" stroke="${border}" stroke-opacity="${borderOp}"/>
  <path d="M18 30 L18 18 L30 18 M890 18 L902 18 L902 30 M18 122 L18 134 L30 134 M890 134 L902 134 L902 122" fill="none" stroke="${accent}" stroke-width="1.6"/>
  <line x1="32" y1="36" x2="888" y2="36" stroke="${border}" stroke-opacity="${ruleOp}"/>
  <line x1="32" y1="116" x2="888" y2="116" stroke="${border}" stroke-opacity="${ruleOp}"/>

  <!-- Open registration crosshairs around the -8 deg 2x2 mark -->
  <g transform="translate(86, 76)">
    <line x1="-42" y1="0" x2="-30" y2="0" stroke="${border}" stroke-opacity="0.24"/>
    <line x1="30" y1="0" x2="42" y2="0" stroke="${border}" stroke-opacity="0.24"/>
    <line x1="0" y1="-34" x2="0" y2="-26" stroke="${border}" stroke-opacity="0.24"/>
    <line x1="0" y1="26" x2="0" y2="34" stroke="${border}" stroke-opacity="0.24"/>
    <g transform="rotate(-8)">
      <rect x="-24" y="-24" width="48" height="48" rx="13.5" fill="#c0f791"${badgeStroke}/>
      <rect x="-14" y="-14" width="11" height="11" rx="3" fill="#172019"/>
      <rect x="3" y="-14" width="11" height="11" rx="3" fill="#172019"/>
      <rect x="-14" y="3" width="11" height="11" rx="3" fill="#172019"/>
      <rect x="3" y="3" width="11" height="11" rx="3" fill="#172019"/>
    </g>
  </g>

  <text x="150" y="70" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="21" fill="${fg}">“One hundred worlds. Zero dependencies. Always one more try.”</text>
  <text x="150" y="96" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="10.5" font-weight="700" fill="${accent}" letter-spacing="1.5">PURE WEB STANDARDS · NO COOKIES · NO TELEMETRY · 2024–2026</text>

  <text x="888" y="27" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="9" fill="${muted}" letter-spacing="1.4">BLACK LABEL EDITION · EPILOGUE</text>
  <text x="888" y="96" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="10" font-weight="700" fill="${muted}" letter-spacing="1.4">STAGE 960×600 · FIN</text>
</svg>`;
}

// Crisp geometric condensed vector path glyphs (font-independent across all OSes & browsers)
const VECTOR_WORDMARK_PATHS = [
  // Row 1: ARCADE (y: 0..108, stroke-free solid fills, x advance ~78-84)
  // A
  'M 0 108 L 22 0 L 48 0 L 70 108 L 51 108 L 46 82 L 24 82 L 19 108 Z M 27 65 L 43 65 L 35 22 Z',
  // R
  'M 86 0 L 130 0 Q 150 0 150 26 L 150 38 Q 150 58 134 62 L 152 108 L 132 108 L 116 64 L 105 64 L 105 108 L 86 108 Z M 105 17 L 105 47 L 125 47 Q 132 47 132 36 L 132 28 Q 132 17 125 17 Z',
  // C
  'M 168 22 Q 168 0 190 0 L 210 0 Q 230 0 230 22 L 230 34 L 211 34 L 211 22 Q 211 17 205 17 L 194 17 Q 187 17 187 24 L 187 84 Q 187 91 194 91 L 205 91 Q 211 91 211 84 L 211 72 L 230 72 L 230 86 Q 230 108 208 108 L 190 108 Q 168 108 168 86 Z',
  // A
  'M 244 108 L 266 0 L 292 0 L 314 108 L 295 108 L 290 82 L 268 82 L 263 108 Z M 271 65 L 287 65 L 279 22 Z',
  // D
  'M 330 0 L 372 0 Q 396 0 396 24 L 396 84 Q 396 108 372 108 L 330 108 Z M 349 17 L 349 91 L 368 91 Q 377 91 377 82 L 377 26 Q 377 17 368 17 Z',
  // E
  'M 414 0 L 474 0 L 474 17 L 433 17 L 433 45 L 468 45 L 468 62 L 433 62 L 433 91 L 476 91 L 476 108 L 414 108 Z',

  // Row 2: FOX (y: 128..236)
  // F
  'M 0 128 L 58 128 L 58 145 L 19 145 L 19 174 L 52 174 L 52 191 L 19 191 L 19 236 L 0 236 Z',
  // O
  'M 74 150 Q 74 128 96 128 L 118 128 Q 140 128 140 150 L 140 214 Q 140 236 118 236 L 96 236 Q 74 236 74 214 Z M 93 152 L 93 212 Q 93 219 100 219 L 114 219 Q 121 219 121 212 L 121 152 Q 121 145 114 145 L 100 145 Q 93 145 93 152 Z',
  // X
  'M 156 128 L 177 128 L 194 166 L 211 128 L 232 128 L 205 181 L 234 236 L 212 236 L 194 196 L 176 236 L 154 236 L 183 181 Z'
];

function buildSocialPreviewSvg() {
  const glyphPaths = VECTOR_WORDMARK_PATHS.map(d => `<path d="${d}" fill="#f6f5f0" fill-rule="evenodd"/>`).join('\n      ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640" role="img" aria-label="Arcade Fox — Black Label Art Edition">
  <rect width="1280" height="640" fill="#08090b"/>
  <rect x="24" y="24" width="1232" height="592" fill="none" stroke="#f6f5f0" stroke-opacity="0.14"/>

  <!-- Top Monograph Rule -->
  <text x="56" y="64" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="13" font-weight="700" fill="#9c9fa6" letter-spacing="2.2">2024–2026 · MONOGRAPH NO. 01</text>
  <text x="640" y="64" text-anchor="middle" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="13" font-weight="700" fill="#c0f791" letter-spacing="2.6">BLACK LABEL ART EDITION</text>
  <text x="1224" y="64" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="13" font-weight="700" fill="#9c9fa6" letter-spacing="2.2">STAGE 960×600 · 0 KB DEPS</text>
  <line x1="56" y1="84" x2="1224" y2="84" stroke="#f6f5f0" stroke-opacity="0.14"/>

  <!-- 16:10 Optical Aperture Frame (Left) -->
  <g transform="translate(56, 114)">
    <rect width="730" height="444" fill="#0c0e13" stroke="#f6f5f0" stroke-opacity="0.14"/>
    <path d="M0 20 L0 0 L20 0 M710 0 L730 0 L730 20 M0 424 L0 444 L20 444 M710 444 L730 444 L730 424" fill="none" stroke="#c0f791" stroke-width="2.5"/>
    <text x="28" y="34" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="12" fill="#9c9fa6" letter-spacing="2">APERTURE 16:10 · 960 × 600 LOGICAL PLANE</text>
    <text x="702" y="34" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="12" font-weight="700" fill="#c0f791" letter-spacing="2">CAT. 001 – 100</text>

    <!-- Pure vector condensed wordmark + mint period -->
    <g transform="translate(38, 86)">
      ${glyphPaths}
      <rect x="252" y="210" width="26" height="26" fill="#c0f791"/>
    </g>

    <line x1="38" y1="386" x2="86" y2="386" stroke="#c0f791" stroke-width="3"/>
    <text x="102" y="391" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="15" font-weight="700" fill="#f6f5f0" letter-spacing="3.2">ONE HUNDRED PLAYABLE WORLDS</text>
    <text x="38" y="422" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="11.5" fill="#6c7078" letter-spacing="1.8">HTML5 CANVAS2D · WEB AUDIO · MULBERRY32 PRNG</text>
  </g>

  <!-- Right Column: Open Crosshair Seal + Provenance + Ledger -->
  <g transform="translate(830, 114)">
    <!-- Open Registration Crosshairs + -8 deg 2x2 Mark -->
    <g transform="translate(68, 58)">
      <line x1="-68" y1="0" x2="-46" y2="0" stroke="#f6f5f0" stroke-opacity="0.24"/>
      <line x1="46" y1="0" x2="68" y2="0" stroke="#f6f5f0" stroke-opacity="0.24"/>
      <line x1="0" y1="-56" x2="0" y2="-42" stroke="#f6f5f0" stroke-opacity="0.24"/>
      <line x1="0" y1="42" x2="0" y2="56" stroke="#f6f5f0" stroke-opacity="0.24"/>
      <g transform="rotate(-8)">
        <rect x="-36" y="-36" width="72" height="72" rx="20" fill="#c0f791"/>
        <rect x="-21" y="-21" width="16.5" height="16.5" rx="4.5" fill="#172019"/>
        <rect x="4.5" y="-21" width="16.5" height="16.5" rx="4.5" fill="#172019"/>
        <rect x="-21" y="4.5" width="16.5" height="16.5" rx="4.5" fill="#172019"/>
        <rect x="4.5" y="4.5" width="16.5" height="16.5" rx="4.5" fill="#172019"/>
      </g>
    </g>
    <text x="394" y="34" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="12" font-weight="700" fill="#c0f791" letter-spacing="2">LACQUER SEAL</text>
    <text x="394" y="56" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="11.5" fill="#9c9fa6" letter-spacing="1.8">TILT -8.0° · 2×2 GRID</text>
    <text x="394" y="76" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="11.5" fill="#9c9fa6" letter-spacing="1.8">#C0F791 ON #08090B</text>

    <line x1="0" y1="132" x2="394" y2="132" stroke="#f6f5f0" stroke-opacity="0.14"/>

    <text x="0" y="172" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="19" fill="#f6f5f0">“From one 2024 Candy Drop loop to</text>
    <text x="0" y="200" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="19" fill="#f6f5f0">ninety-nine modular Canvas2D worlds—</text>
    <text x="0" y="228" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="19" fill="#f6f5f0">playable offline in browser &amp; Android.”</text>

    <!-- Tabular Spec Rows -->
    <g transform="translate(0, 266)" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="12" letter-spacing="1.5">
      <line x1="0" y1="0" x2="394" y2="0" stroke="#f6f5f0" stroke-opacity="0.14"/>
      <text x="0" y="25" fill="#9c9fa6">CATALOGUE</text><text x="394" y="25" text-anchor="end" font-weight="700" fill="#f6f5f0">100 GAMES (99 + 1)</text>
      <line x1="0" y1="38" x2="394" y2="38" stroke="#f6f5f0" stroke-opacity="0.14"/>
      <text x="0" y="63" fill="#9c9fa6">CHAPTERS</text><text x="394" y="63" text-anchor="end" font-weight="700" fill="#f6f5f0">08 CULTURAL WINGS</text>
      <line x1="0" y1="76" x2="394" y2="76" stroke="#f6f5f0" stroke-opacity="0.14"/>
      <text x="0" y="101" fill="#9c9fa6">FOCUS CROPS</text><text x="394" y="101" text-anchor="end" font-weight="700" fill="#f6f5f0">35 ENLARGED BOARDS</text>
      <line x1="0" y1="114" x2="394" y2="114" stroke="#f6f5f0" stroke-opacity="0.14"/>
      <text x="0" y="139" fill="#9c9fa6">ANDROID OFFLINE</text><text x="394" y="139" text-anchor="end" font-weight="700" fill="#c0f791">305 ASSETS · 0 INTERNET</text>
      <line x1="0" y1="152" x2="394" y2="152" stroke="#f6f5f0" stroke-opacity="0.14"/>
    </g>
  </g>

  <!-- Bottom Rule -->
  <line x1="56" y1="582" x2="1224" y2="582" stroke="#f6f5f0" stroke-opacity="0.14"/>
  <text x="56" y="602" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="11.5" fill="#6c7078" letter-spacing="1.8">PROVENANCE: CANDY DROP (2024) → ARCADE FOX</text>
  <text x="1224" y="602" text-anchor="end" font-family="'Cascadia Mono', Consolas, 'Liberation Mono', monospace" font-size="11.5" fill="#6c7078" letter-spacing="1.8">OPEN WEB · GITHUB PAGES · ANDROID MIN SDK 26 / TARGET SDK 36</text>
</svg>`;
}

function run() {
  ensureDirs();
  const files = [
    ['closing-signature-dark.svg', buildClosingSignatureSvg('dark')],
    ['closing-signature-light.svg', buildClosingSignatureSvg('light')],
    ['social-preview.svg', buildSocialPreviewSvg()]
  ];
  for (const [name, content] of files) {
    const out = path.join(BRAND_DIR, name);
    fs.writeFileSync(out, content);
    reportAsset(name, out);
  }
}

if (require.main === module) {
  run();
}

module.exports = { run };
