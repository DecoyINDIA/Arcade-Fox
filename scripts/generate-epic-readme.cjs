'use strict';

/**
 * Art-directed README generator for Arcade Fox.
 * Builds README.md from the canonical CATALOG in assets/core.js and live game configs,
 * preserving 100/100 cabinet coverage, factual product specs, and motion exhibition layout.
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { CATALOG } = require('../assets/core.js');

const rootDir = path.resolve(__dirname, '..');
const base = 'https://decoyindia.github.io/candy-drop/';

// 1. Load configs for all 100 games directly from source
const gameConfigs = {};
for (const g of CATALOG) {
  if (g.id === 'candy-drop') {
    gameConfigs[g.id] = {
      title: 'Candy Drop',
      howTo: [
        'Catch falling candies to score points and build escalating combos.',
        'Dodge falling bombs and hazardous spikes to preserve your lives.',
        'Collect sparkling star power-ups to trigger frenzy multipliers.'
      ],
      controls: [
        { id: 'move', label: 'Mouse / Touch / Arrows', keys: ['ArrowLeft', 'ArrowRight'] }
      ],
      medals: [1000, 3000, 6000]
    };
    continue;
  }
  const code = fs.readFileSync(path.join(rootDir, 'games', g.id, 'game.js'), 'utf8');
  let cfg;
  vm.runInNewContext(code, { Arcade: { mount(c) { cfg = c; } } });
  gameConfigs[g.id] = cfg;
}

function formatControls(controls) {
  if (!controls || !controls.length) return 'Touch / Pointer / Keyboard';
  return controls.map(c => {
    const keysFormatted = (c.keys || []).map(k => {
      if (k.startsWith('Key')) return '`' + k.slice(3) + '`';
      if (k.startsWith('Arrow')) return '`' + ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[k] || k) + '`';
      if (k === 'Space') return '`Space`';
      if (k.startsWith('Digit')) return '`' + k.slice(5) + '`';
      return '`' + k + '`';
    }).join(' or ');
    return `**${c.label}** (${keysFormatted})`;
  }).join(' · ');
}

function formatMedals(medals) {
  if (!medals || medals.length < 3) return 'Bronze · Silver · Gold';
  return `Bronze **${medals[0].toLocaleString()}** · Silver **${medals[1].toLocaleString()}** · Gold **${medals[2].toLocaleString()}**`;
}

const WING_ORDER = [
  { key: 'Action',   anchor: 'wing-action',   title: 'Action Sector',    motion: 'Parry arcs, 3-frame hit-stop freeze, directional dashes, and momentum recoil.' },
  { key: 'Racing',   anchor: 'wing-racing',   title: 'Velocity Raceway', motion: 'Perspective apex lines, counter-steer slip angles, and slipstream acceleration.' },
  { key: 'Sports',   anchor: 'wing-sports',   title: 'Champions Arena',  motion: 'Parabolic ballistics, two-wall bank reflections, and surface-friction deceleration.' },
  { key: 'Strategy', anchor: 'wing-strategy', title: 'Tactical Command', motion: 'Hexagonal pulse propagation, turret tracking sweeps, and grid resource flow.' },
  { key: 'Puzzle',   anchor: 'wing-puzzle',   title: 'Logic Sanctum',    motion: 'Sliding tile merges, rotating laser reflections, and provable topological paths.' },
  { key: 'Tabletop', anchor: 'wing-tabletop', title: 'Parlor & Tabletop',motion: '3D foreshortened disc flips, domino cascades, and edge-freedom matching.' },
  { key: 'Timing',   anchor: 'wing-timing',   title: 'Rhythm & Reflex',  motion: 'Clockwise boomerang return curves, pendulum momentum, and four-rail beat sync.' },
  { key: 'Original', anchor: 'wing-original', title: 'The Genesis Vault',motion: 'The 2024 founding classic: falling sweets, ticking bombs, and combo streaks.' }
];

const byWing = Object.fromEntries(WING_ORDER.map(w => [w.key, []]));
for (const g of CATALOG) {
  if (byWing[g.group]) byWing[g.group].push(g);
}

const SIGNATURE_GAMES = [
  { id: 'sunset-sprint', wing: 'Racing',   summary: '6 km horizon racer with traffic drafting, emergency braking, and 1.5 km checkpoint gates.' },
  { id: 'starfall',      wing: 'Action',   summary: 'Four escalating alien formations culminating in a sector-five mothership with EMP pulses.' },
  { id: 'neon-dojo',     wing: 'Action',   summary: 'Three-bout rooftop duel against rivals like Red Fox, balancing stamina, parry windows, and sweeps.' },
  { id: 'orbit-guard',   wing: 'Strategy', summary: 'Eight-wave reactor defense across Pulse, Frost, and Nova turret pads with upgrade economy.' },
  { id: 'merge-lab',     wing: 'Puzzle',   summary: 'Warm-paper 2048 synthesis with exact single-move undo and score banking.' },
  { id: 'boomerang-bay', wing: 'Timing',   summary: 'Clockwise curved throws threading numbered targets 1 → 2 → 3 before catching on return.' },
  { id: 'mini-golf-club',wing: 'Sports',   summary: 'Six-hole physics course with bank-wall rebounds, sand drag, water penalties, and green friction.' },
  { id: 'candy-drop',    wing: 'Original', summary: 'The original 2024 confection run that launched the entire 100-game collection.' }
];

let doc = '';

// ============================================================================
// 01. SIGNATURE TITLE SEQUENCE & NAVIGATION LEDGER
// ============================================================================
doc += `<p align="center">
  <a href="${base}arcade.html">
    <img src="assets/brand/hero-title-sequence.gif" alt="Arcade Fox — Metamorphic Title Sequence (2x2 Atom to Origami Fox to Penrose Multiverse)" width="920">
  </a>
</p>

<p align="center">
  <a href="${base}arcade.html"><strong>Arcade Hub (100) ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="${base}index.html"><strong>Candy Drop ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/DecoyINDIA/candy-drop/releases"><strong>Android APK ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="https://xolver.in/products/arcade-fox/"><strong>Xolver ↗</strong></a>
  &nbsp;·&nbsp;
  <a href="${base}portal.html"><strong>Sound &amp; PRNG Portal ↗</strong></a>
</p>

<p align="center">
  <a href="${base}arcade.html">
    <img src="assets/brand/kinetic-manifesto.svg" alt="Play in 0 ms, 0 KB dependencies, 100 games, 8 wings, 00:00 UTC daily seeds" width="920">
  </a>
</p>

<p align="center">
  <sub>Static identity fallback: <a href="assets/brand/arcade-fox-banner.svg">Vector Banner (SVG)</a> · All game artwork runs natively on HTML5 Canvas2D with zero external dependencies.</sub>
</p>

---

## I · One Hundred Micro-Worlds, Zero Bloat

**Arcade Fox** is a collection of **100 handcrafted, dependency-free games** built directly on open web standards—HTML5 Canvas2D, ECMAScript, and the Web Audio API. There is no bundler, no React or Phaser runtime, no telemetry, and no network requirement once cached or installed on Android.

Open [arcade.html](${base}arcade.html) in any browser, double-click it locally over \`file://\`, or install the **signed offline Android app** (\`com.decoyindia.arcadefox\`) with 305 bundled game assets (plus its generated \`catalog.json\` manifest) embedded inside the APK.

<p align="center">
  <img src="assets/brand/gameplay-reel.gif" alt="Authentic 960x600 Gameplay Reel: Sunset Sprint, Starfall, Orbit Guard, Merge Lab, Neon Dojo, and Boomerang Bay" width="920">
</p>

<p align="center">
  <sub><em>Six live <code>960×600</code> game engines captured directly from headless Chromium using deterministic <code>window.__arcade.step()</code> inputs—zero mockups.</em></sub>
</p>

---

## II · Computational Identity & Mechanical Sculpture

The approved Arcade Fox mark—a tilted (\`-8°\`) electric-mint square holding four rounded obsidian tiles—acts as the geometric atom of the brand. Its four tiles unfold into an eight-facet origami fox, resolve through impossible Penrose projections, and re-emerge through pure mathematical systems:

<p align="center">
  <img src="assets/brand/moire-epicycle-fox.gif" alt="Left: Optical Moire Negative-Space Fox Grating. Right: 36-Harmonic DFT Fourier Epicycle Drawing Machine" width="920">
</p>

| Left Study · Optical Moiré Interference | Right Study · DFT Fourier Epicycles |
| :--- | :--- |
| A static background slit grating interferes with a phase-shifted electric-mint grating masked inside a leaping fox silhouette—rendering form purely out of negative-space motion. | A 36-harmonic Discrete Fourier Transform (\`Σ c_k · e^(i·2πkt)\`) decomposed from a 128-point closed fox contour, traced live by rotating complex phasor circles. |

<p align="center">
  <img src="assets/brand/cabinet-sculpture.gif" alt="Exploded Isometric Arcade Cabinet Sculpture with Live 8-Wing Voronoi Display, Tactile 2x2 Keyswitches, and Logic PCB" width="920">
</p>

---

## III · Eight Wings, Eight Motion Languages

Rather than reskinning one template a hundred times, each wing of Arcade Fox obeys its own mechanical physics—parry hit-stops, drift slip angles, billiard reflections, orbital pulses, tile merges, 3D disc flips, aerodynamic boomerang loops, and combo drops:

<p align="center">
  <img src="assets/brand/genre-choreography.gif" alt="Eight Distinct Motion Languages Across Action, Racing, Sports, Strategy, Puzzle, Tabletop, Timing, and Original Wings" width="920">
</p>

| Wing | Cabinets | Signature Motion Language | Directory |
| :--- | :---: | :--- | :--- |
`;

for (const w of WING_ORDER) {
  doc += `| **${w.title}** | **${byWing[w.key].length}** | ${w.motion} | [${w.key} ↓](#${w.anchor}) |\n`;
}

doc += `
---

## IV · Curated Standout Cabinets

Eight signature titles spanning every mechanical wing. Every illustration below is drawn directly from \`assets/art/\`:

| Artwork | Title & Specification |
| :---: | :--- |
`;

for (const item of SIGNATURE_GAMES) {
  const cfg = gameConfigs[item.id];
  const entry = CATALOG.find(g => g.id === item.id);
  const url = item.id === 'candy-drop' ? `${base}index.html` : `${base}games/${item.id}/index.html`;
  doc += `| <a href="${url}"><img src="assets/art/${item.id}.svg" alt="${cfg.title} procedural card art" width="190"></a> | [**${cfg.title}**](${url}) · *${entry.category}* (${item.wing}, ${entry.duration})<br>*${entry.hook}* — ${item.summary}<br>**Controls:** ${formatControls(cfg.controls)}<br>**Medals:** ${formatMedals(cfg.medals)} |
`;
}

doc += `
---

## V · Engineering as Moving Art

Arcade Fox keeps its entire runtime inside two small, dependency-free files—\`assets/core.js\` and \`assets/arcade.js\`—paired with standalone \`games/<slug>/game.js\` modules and a Kotlin WebView shell for offline Android:

<p align="center">
  <img src="assets/brand/architecture-machine.gif" alt="Runtime Apparatus: Mulberry32 00:00 UTC Sync, 960x600 Focus Crop and cancelInput Safety, Web Audio Oscillators, and Offline Android WebViewAssetLoader" width="920">
</p>

| System Layer | Implementation Fact | Why It Matters |
| :--- | :--- | :--- |
| **Canonical Stage** | \`960 × 600\` logical Canvas2D (\`DPR ≤ 2\`) with \`focus: [x, y, w, h]\` board zoom | Zero layout drift from \`390px\` mobile viewports up to 4K monitors; crisp zoomed puzzle boards. |
| **Deterministic PRNG** | \`Mulberry32\` seeded via 32-bit \`FNV-1a\` hash (\`dailyGame\` rolls at \`00:00 UTC\`) | Everyone shares the exact same daily challenge seed worldwide without a backend server. |
| **Procedural Audio** | Web Audio oscillators (\`sine\`, \`triangle\`, \`sawtooth\` across 6 runtime profiles; \`square\` in Candy Drop) | Zero audio asset downloads; frequency scales dynamically with combo streaks. |
| **Input & Phone Play** | Enters full-screen phone play when starting a run on touch; dynamic stick/cross/action pad; **tilt** (12 games) & **swipe** (2 games); \`cancelInput()\` | Off-edge drags and tab switches cleanly discard charged shots; desktop clicks preserve page layout. |
| **Local Persistence** | \`localStorage\` key \`arcade-fox-v1\` (migrates \`candy-arcade-v1\`) with in-memory fallback | Tracks best scores, 3-tier Bronze/Silver/Gold medals, plays, favorites, and tilt/haptic toggles privately. |
| **Offline Android APK** | \`com.decoyindia.arcadefox\` using \`WebViewAssetLoader\` (\`305\` bundled assets + \`catalog.json\`, no \`INTERNET\` permission) | \`MainActivity.shouldInterceptRequest()\` returns \`403\` to non-bundled requests while \`LinkPolicy\` routes external links out; hardware Back pauses phone play cleanly. |

### Progression, Daily Seed & Interactive Portal

* **Three-Tier Medals:** Every game defines \`medals: [bronze, silver, gold]\` thresholds recorded locally alongside runs played and explored counts (\`0/100\`).
* **UTC Midnight Daily Pick:** \`dailyGame(dayKey())\` deterministically selects one game per UTC day with a shared seeded run (\`?mode=daily\`).
* **Companion Sound & PRNG Portal:** Open the live [Sound & PRNG Portal](${base}portal.html) ([source](portal.html)) to audition the Web Audio synthesizer profiles, inspect FNV-1a/Mulberry32 hashes, draw a random cabinet, or enter the Konami sequence (\`↑ ↑ ↓ ↓ ← → ← → B A\`).
* **Headless Test Harness:** Append \`?test=1\` to any game URL to expose \`window.__arcade\` (\`start\`, \`step\`, \`inspect\`, \`state\`, \`held\`) for deterministic frame-stepping and CI verification.

---

## VI · Complete 100-Cabinet Floor Directory

Every single one of the **${CATALOG.length} games** is listed below by wing. Expand any wing below to inspect categories, hooks, session lengths, and direct launch links:

`;

for (const w of WING_ORDER) {
  const list = byWing[w.key];
  doc += `<a id="${w.anchor}"></a>

<details${w.key === 'Original' ? ' open' : ''}>
<summary><strong>${w.title} — ${list.length} ${list.length === 1 ? 'Cabinet' : 'Cabinets'}</strong> · <sub>${w.motion}</sub></summary>

| Title | Category | Hook | Session | Play |
| :--- | :--- | :--- | :---: | :--- |
`;
  for (const g of list) {
    const url = g.id === 'candy-drop' ? `${base}index.html` : `${base}games/${g.id}/index.html`;
    doc += `| **${g.title}** | \`${g.category}\` | ${g.hook} | ${g.duration} | [Launch ↗](${url}) |\n`;
  }
  doc += `\n</details>\n\n`;
}

doc += `---

## VII · Quickstart & Verification

Arcade Fox requires zero build steps to play locally—open \`arcade.html\` directly in a browser, or run the built-in Node 22+ dev server and test suites:

\`\`\`bash
# Serve locally at http://127.0.0.1:8321/arcade.html (zero runtime dependencies)
npm start

# Run Node unit, determinism, and game-contract tests
npm test

# Verify README, docs, catalog coverage (100/100), HTML tags, and brand assets
node scripts/verify-all.cjs

# Run Playwright browser smoke & touch-ergonomics tests (optional)
npm run test:browser
\`\`\`

To regenerate the README and brand/motion assets from source:

\`\`\`bash
node scripts/generate-brand-assets.cjs       # Rebuild pure vector SVGs & sync docs/assets
node scripts/generate-brand-assets.cjs --all # Full Chromium + FFmpeg motion render
node scripts/generate-epic-readme.cjs        # Rebuild README.md from assets/core.js
\`\`\`

---

## Documentation & License

* [docs/ABOUT.md](docs/ABOUT.md) — Origin story, zero-dependency design philosophy, and 30-year web artifact architecture.
* [docs/game-api.md](docs/game-api.md) — Developer contract for \`Arcade.mount\`, \`focus\` crops, phone play profiles, and \`?test=1\` automation.
* [docs/REPO_METADATA.md](docs/REPO_METADATA.md) — Brand pillars, design rules, and wing color tokens.
* [portal.html](${base}portal.html) ([source](portal.html)) — Interactive Web Audio soundboard, PRNG explorer, and lucky cabinet launcher.
* Released under the [MIT License](LICENSE).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/closing-signature-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/brand/closing-signature-light.svg">
    <img src="assets/brand/closing-signature-dark.svg" alt="Arcade Fox — One hundred worlds. Zero dependencies. Always one more try." width="920">
  </picture>
</p>
`;

const outPath = path.join(rootDir, 'README.md');
fs.writeFileSync(outPath, doc);
console.log(`✔ Generated art-directed README.md (${(Buffer.byteLength(doc) / 1024).toFixed(1)} KB, ${CATALOG.length} games).`);
