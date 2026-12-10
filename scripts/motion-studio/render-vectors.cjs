'use strict';
/**
 * Generates crisp, infinite-DPI, reduced-motion-aware SVG brand & typographic assets
 * matching the true Arcade Fox obsidian + electric mint (#c0f791) visual DNA.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');
const BRAND = path.join(ROOT, 'assets', 'brand');
const DOCS_ASSETS = path.join(ROOT, 'docs', 'assets');
fs.mkdirSync(BRAND, { recursive: true });
fs.mkdirSync(DOCS_ASSETS, { recursive: true });

function saveBoth(name, content) {
  fs.writeFileSync(path.join(BRAND, name), content);
  fs.writeFileSync(path.join(DOCS_ASSETS, name), content);
  console.log(`Generated ${name} (${(Buffer.byteLength(content) / 1024).toFixed(1)} KB)`);
}

// 1. KINETIC TYPOGRAPHY AS GAMEPLAY ("PLAY / IN / 0 MS" assembling like puzzle tiles + trajectory bounce)
function buildKineticManifestoSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 220" width="100%" height="100%" role="img" aria-label="Arcade Fox Kinetic Manifesto: Play in 0 ms, 100 Worlds, Zero Dependencies">
  <style>
    @keyframes tileA { 0%,12% { transform: translate(-18px, -10px) rotate(-10deg); } 35%,78% { transform: translate(0, 0) rotate(0deg); } 92%,100% { transform: translate(-18px, -10px) rotate(-10deg); } }
    @keyframes tileB { 0%,12% { transform: translate(16px, -10px) rotate(10deg); } 38%,78% { transform: translate(0, 0) rotate(0deg); } 92%,100% { transform: translate(16px, -10px) rotate(10deg); } }
    @keyframes tileC { 0%,12% { transform: translate(-14px, 14px) rotate(8deg); } 41%,78% { transform: translate(0, 0) rotate(0deg); } 92%,100% { transform: translate(-14px, 14px) rotate(8deg); } }
    @keyframes tileD { 0%,12% { transform: translate(18px, 12px) rotate(-8deg); } 44%,78% { transform: translate(0, 0) rotate(0deg); } 92%,100% { transform: translate(18px, 12px) rotate(-8deg); } }
    @keyframes ballArc {
      0%   { transform: translate(685px, 152px); }
      25%  { transform: translate(785px, 48px); }
      50%  { transform: translate(892px, 124px); }
      75%  { transform: translate(790px, 176px); }
      100% { transform: translate(685px, 152px); }
    }
    @keyframes railPulse { 0%,100% { stroke-dashoffset: 0; } 50% { stroke-dashoffset: -48; } }
    .ta { animation: tileA 6s cubic-bezier(.22,1,.36,1) infinite; transform-box: fill-box; transform-origin: center; }
    .tb { animation: tileB 6s cubic-bezier(.22,1,.36,1) infinite; transform-box: fill-box; transform-origin: center; }
    .tc { animation: tileC 6s cubic-bezier(.22,1,.36,1) infinite; transform-box: fill-box; transform-origin: center; }
    .td { animation: tileD 6s cubic-bezier(.22,1,.36,1) infinite; transform-box: fill-box; transform-origin: center; }
    .ball { animation: ballArc 4.2s cubic-bezier(.45,.05,.55,.95) infinite; }
    .rail { stroke-dasharray: 10 14; animation: railPulse 3s linear infinite; }
    @media (prefers-reduced-motion: reduce) {
      .ta,.tb,.tc,.td,.ball,.rail { animation: none !important; transform: none !important; }
    }
  </style>

  <rect width="960" height="220" rx="16" fill="#101219"/>
  <rect x="1" y="1" width="958" height="218" rx="15" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>

  <!-- Left 2x2 Interactive Puzzle Word-Tiles (clear vertical margin below eyebrow) -->
  <text x="46" y="26" font-family="ui-monospace, Consolas, monospace" font-size="10" font-weight="700" fill="#a0a6b8" letter-spacing="1.5">KINETIC TYPE AS PUZZLE MECHANIC</text>
  <g transform="translate(46, 62)">
    <g class="ta">
      <rect x="0" y="0" width="114" height="58" rx="12" fill="#c0f791"/>
      <text x="57" y="39" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="25" font-weight="900" fill="#172019" letter-spacing="-1">PLAY</text>
    </g>
    <g class="tb">
      <rect x="124" y="0" width="80" height="58" rx="12" fill="#191d27" stroke="#ffffff" stroke-opacity="0.16"/>
      <text x="164" y="39" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="25" font-weight="900" fill="#f4f4f6" letter-spacing="-1">IN</text>
    </g>
    <g class="tc">
      <rect x="0" y="68" width="98" height="58" rx="12" fill="#191d27" stroke="#fb719f" stroke-opacity="0.5"/>
      <text x="49" y="107" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="25" font-weight="900" fill="#fb719f" letter-spacing="-1">0 MS</text>
    </g>
    <g class="td">
      <rect x="108" y="68" width="96" height="58" rx="12" fill="#79e2c1"/>
      <text x="156" y="107" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="900" fill="#101219" letter-spacing="-1">0 KB</text>
    </g>
  </g>

  <!-- Center Editorial Column -->
  <g transform="translate(296, 56)">
    <text x="0" y="18" font-family="Inter, system-ui, sans-serif" font-size="25" font-weight="800" fill="#f4f4f6" letter-spacing="-0.8">Pure HTML5 Canvas. Zero Bundlers.</text>
    <text x="0" y="48" font-family="Inter, system-ui, sans-serif" font-size="13.5" fill="#a0a6b8">Double-click arcade.html offline, open on GitHub Pages,</text>
    <text x="0" y="68" font-family="Inter, system-ui, sans-serif" font-size="13.5" fill="#a0a6b8">or install the signed Android APK (305 bundled game assets).</text>

    <g transform="translate(0, 96)">
      <rect x="0" y="0" width="106" height="28" rx="14" fill="#191d27" stroke="#c0f791" stroke-opacity="0.4"/>
      <text x="53" y="18" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="700" fill="#c0f791">100 GAMES</text>
      <rect x="116" y="0" width="104" height="28" rx="14" fill="#191d27" stroke="#79e2c1" stroke-opacity="0.4"/>
      <text x="168" y="18" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="700" fill="#79e2c1">8 WINGS</text>
      <rect x="230" y="0" width="112" height="28" rx="14" fill="#191d27" stroke="#ffb86b" stroke-opacity="0.4"/>
      <text x="286" y="18" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="700" fill="#ffb86b">00:00 UTC</text>
    </g>
  </g>

  <!-- Right Ballistic Ricochet Obstacle Arena (shifted cleanly right so zero overlap with pills!) -->
  <g>
    <path class="rail" d="M 685 152 Q 785 48 892 124 Q 790 176 685 152" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/>
    <rect x="772" y="34" width="28" height="6" rx="3" fill="#ffb86b"/>
    <rect x="896" y="110" width="6" height="28" rx="3" fill="#79e2c1"/>
    <circle cx="685" cy="152" r="5" fill="#fb719f"/>
    <circle class="ball" cx="0" cy="0" r="8" fill="#c0f791"/>
  </g>
</svg>`;
}

// 2. STATIC VECTOR HERO FALLBACK & LIGHT/DARK BANNER (arcade-fox-banner.svg)
function buildStaticBannerSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 280" width="100%" height="100%" role="img" aria-label="Arcade Fox — 100 Zero-Dependency Browser &amp; Android Games">
  <rect width="960" height="280" rx="16" fill="#101219"/>
  <rect x="1" y="1" width="958" height="278" rx="15" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>
  <!-- Origami Fox + Approved 2x2 Mark -->
  <g transform="translate(132, 140) rotate(-8)">
    <rect x="-54" y="-54" width="108" height="108" rx="30" fill="#c0f791"/>
    <rect x="-32" y="-32" width="26" height="26" rx="7" fill="#172019"/>
    <rect x="6" y="-32" width="26" height="26" rx="7" fill="#172019"/>
    <rect x="-32" y="6" width="26" height="26" rx="7" fill="#172019"/>
    <rect x="6" y="6" width="26" height="26" rx="7" fill="#172019"/>
  </g>
  <!-- Right Origami Fox Facet Seal -->
  <g transform="translate(835, 140) scale(0.9)">
    <polygon points="-66,-86 -24,-40 -74,-22" fill="#c0f791"/>
    <polygon points="66,-86 74,-22 24,-40" fill="#a4e87b"/>
    <polygon points="-24,-40 24,-40 0,-12" fill="#e5ffd0"/>
    <polygon points="-74,-22 -24,-40 0,-12 -42,36" fill="#fb719f"/>
    <polygon points="74,-22 24,-40 0,-12 42,36" fill="#ffb86b"/>
    <polygon points="-42,36 0,-12 42,36 0,72" fill="#f4f4f6"/>
    <polygon points="-11,55 11,55 0,73" fill="#101219"/>
  </g>
  <g transform="translate(238, 92)">
    <text x="0" y="0" font-family="ui-monospace, Consolas, monospace" font-size="11" font-weight="700" fill="#c0f791" letter-spacing="1.6">100 ORIGINAL GAMES · 0 KB DEPENDENCIES · 60 FPS</text>
    <text x="0" y="56" font-family="Inter, system-ui, sans-serif" font-size="54" font-weight="900" fill="#f4f4f6" letter-spacing="-2">ARCADE <tspan fill="#c0f791">FOX.</tspan></text>
    <text x="0" y="92" font-family="Inter, system-ui, sans-serif" font-size="16" fill="#a0a6b8">Small games. Great little escapes. Browser &amp; offline Android.</text>
  </g>
</svg>`;
}

// 3. CLOSING SIGNATURES (Dark & Light Adaptive via <picture>)
function buildClosingSignatureSvg(theme) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#101219' : '#f6f5f0';
  const border = isDark ? '#ffffff' : '#101219';
  const borderOp = isDark ? '0.1' : '0.14';
  const fg = isDark ? '#f4f4f6' : '#101219';
  const muted = isDark ? '#a0a6b8' : '#4a5060';
  const accent = isDark ? '#c0f791' : '#265c1b';
  const badgeBg = '#c0f791';
  const badgeStroke = isDark ? '' : ' stroke="#172019" stroke-opacity="0.24" stroke-width="1.5"';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 156" width="100%" height="100%" role="img" aria-label="Arcade Fox Closing Signature">
  <style>
    @keyframes gentleTilt { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }
    .mark { animation: gentleTilt 8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: reduce) { .mark { animation: none !important; } }
  </style>
  <rect width="960" height="156" rx="16" fill="${bg}" stroke="${border}" stroke-opacity="${borderOp}"/>
  <g transform="translate(88, 78)">
    <g class="mark">
      <rect x="-28" y="-28" width="56" height="56" rx="16" fill="${badgeBg}"${badgeStroke}/>
      <rect x="-17" y="-17" width="13" height="13" rx="3.5" fill="#172019"/>
      <rect x="4" y="-17" width="13" height="13" rx="3.5" fill="#172019"/>
      <rect x="-17" y="4" width="13" height="13" rx="3.5" fill="#172019"/>
      <rect x="4" y="4" width="13" height="13" rx="3.5" fill="#172019"/>
    </g>
  </g>
  <text x="150" y="68" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="800" fill="${fg}" letter-spacing="-0.5">One hundred worlds. Zero dependencies. Always one more try.</text>
  <text x="150" y="98" font-family="ui-monospace, Consolas, monospace" font-size="11" font-weight="700" fill="${accent}" letter-spacing="1.4">PURE WEB STANDARDS · NO COOKIES · NO TELEMETRY · 2024–2026</text>
  <text x="920" y="98" text-anchor="end" font-family="ui-monospace, Consolas, monospace" font-size="11" font-weight="700" fill="${muted}">960×600 // FIN</text>
</svg>`;
}

// 4. SOCIAL PREVIEW (1280x640)
function buildSocialPreviewSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640">
  <rect width="1280" height="640" fill="#101219"/>
  <rect x="28" y="28" width="1224" height="584" rx="24" fill="none" stroke="#ffffff" stroke-opacity="0.1"/>
  <g transform="translate(230, 320) scale(2.2)">
    <polygon points="-66,-86 -24,-40 -74,-22" fill="#c0f791"/>
    <polygon points="66,-86 74,-22 24,-40" fill="#a4e87b"/>
    <polygon points="-24,-40 24,-40 0,-12" fill="#e5ffd0"/>
    <polygon points="-74,-22 -24,-40 0,-12 -42,36" fill="#fb719f"/>
    <polygon points="74,-22 24,-40 0,-12 42,36" fill="#ffb86b"/>
    <polygon points="-42,36 0,-12 42,36 0,72" fill="#f4f4f6"/>
    <polygon points="-11,55 11,55 0,73" fill="#101219"/>
  </g>
  <g transform="translate(470, 210)">
    <g transform="translate(44, -44) rotate(-8)">
      <rect x="-32" y="-32" width="64" height="64" rx="18" fill="#c0f791"/>
      <rect x="-19" y="-19" width="15" height="15" rx="4" fill="#172019"/>
      <rect x="4" y="-19" width="15" height="15" rx="4" fill="#172019"/>
      <rect x="-19" y="4" width="15" height="15" rx="4" fill="#172019"/>
      <rect x="4" y="4" width="15" height="15" rx="4" fill="#172019"/>
    </g>
    <text x="100" y="-34" font-family="ui-monospace, Consolas, monospace" font-size="16" font-weight="700" fill="#c0f791" letter-spacing="2">100 ORIGINAL GAMES · 0 KB DEPS</text>
    <text x="0" y="76" font-family="Inter, system-ui, sans-serif" font-size="96" font-weight="900" fill="#f4f4f6" letter-spacing="-3">ARCADE <tspan fill="#c0f791">FOX.</tspan></text>
    <text x="0" y="136" font-family="Inter, system-ui, sans-serif" font-size="26" fill="#a0a6b8">Pure Canvas2D &amp; Web Audio · Browser &amp; Offline Android</text>
  </g>
</svg>`;
}

saveBoth('kinetic-manifesto.svg', buildKineticManifestoSvg());
saveBoth('arcade-fox-banner.svg', buildStaticBannerSvg());
saveBoth('closing-signature-dark.svg', buildClosingSignatureSvg('dark'));
saveBoth('closing-signature-light.svg', buildClosingSignatureSvg('light'));
saveBoth('social-preview.svg', buildSocialPreviewSvg());
