'use strict';

/**
 * Museum-grade README generator for Arcade Fox — Black Label Art Edition.
 * Pure, deterministic export (`buildReadme()`) sourced from assets/core.js and games/<slug>/game.js.
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { CATALOG, touchProfile } = require('../assets/core.js');

const rootDir = path.resolve(__dirname, '..');
const base = 'https://decoyindia.github.io/Arcade-Fox/';
const repoBase = 'https://github.com/DecoyINDIA/Arcade-Fox';

function loadGameConfigs() {
  const configs = {};
  for (const g of CATALOG) {
    if (g.id === 'candy-drop') {
      configs[g.id] = {
        title: 'Candy Drop',
        howTo: [
          'Catch falling candies to score points and build escalating combos.',
          'Dodge falling bombs and hazardous spikes to preserve your lives.',
          'Collect sparkling star power-ups to trigger frenzy multipliers.'
        ],
        controls: [
          { id: 'move', label: 'Mouse / Touch / Arrows', keys: ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'] }
        ],
        medals: [1000, 3000, 6000]
      };
      continue;
    }
    const code = fs.readFileSync(path.join(rootDir, 'games', g.id, 'game.js'), 'utf8');
    let cfg;
    vm.runInNewContext(code, { Arcade: { mount(c) { cfg = c; } } });
    configs[g.id] = cfg;
  }
  return configs;
}

function formatControls(controls) {
  if (!controls || !controls.length) return 'Touch · Pointer · Keyboard';
  return controls.map(c => {
    const keysFormatted = (c.keys || []).map(k => {
      if (k.startsWith('Key')) return '`' + k.slice(3) + '`';
      if (k.startsWith('Arrow')) return '`' + ({ ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[k] || k) + '`';
      if (k === 'Space') return '`Space`';
      if (k === 'ShiftLeft' || k === 'ShiftRight') return '`Shift`';
      if (k.startsWith('Digit')) return '`' + k.slice(5) + '`';
      return '`' + k + '`';
    }).join(' / ');
    return `**${c.label}** (${keysFormatted})`;
  }).join(' · ');
}

function formatMedals(medals) {
  if (!medals || medals.length < 3) return 'Bronze · Silver · Gold';
  return `Bronze **${medals[0].toLocaleString('en-US')}** · Silver **${medals[1].toLocaleString('en-US')}** · Gold **${medals[2].toLocaleString('en-US')}**`;
}

function catalogNumber(id) {
  const idx = CATALOG.findIndex(g => g.id === id);
  return String(idx + 1).padStart(3, '0');
}

function gameUrl(id) {
  return id === 'candy-drop' ? `${base}index.html` : `${base}games/${id}/index.html`;
}

function renderPicture(darkSrc, lightSrc, alt, width = 920) {
  return [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${darkSrc}">`,
    `  <source media="(prefers-color-scheme: light)" srcset="${lightSrc}">`,
    `  <img src="${darkSrc}" alt="${alt}" width="${width}">`,
    '</picture>'
  ].join('\n');
}

function renderMotionWithFallback({ gifSrc, darkSrc, lightSrc, alt, href, summaryLabel, fallbackAlt, fallbackNotes }) {
  const imgTag = `<img src="${gifSrc}" alt="${alt}" width="920">`;
  const mediaBlock = href
    ? `<p align="center">\n  <a href="${href}">\n    ${imgTag}\n  </a>\n</p>`
    : `<p align="center">\n  ${imgTag}\n</p>`;

  const fallbackBlock = [
    '<details>',
    `<summary>${summaryLabel}</summary>`,
    '',
    '<p align="center">',
    renderPicture(darkSrc, lightSrc, fallbackAlt, 920),
    '</p>',
    '',
    fallbackNotes,
    '',
    '</details>'
  ].join('\n');

  return `${mediaBlock}\n\n${fallbackBlock}`;
}

const CHAPTER_ORDER = [
  {
    key: 'Puzzle',
    numeral: 'I',
    anchor: 'chapter-quiet-logic',
    title: 'Quiet Logic',
    discipline: 'Puzzle Wing',
    essay: list => {
      const puzzleFocusCount = list.filter(g => Array.isArray(g.focus) && g.focus.length === 4).length;
      return `Spatial deduction, symmetry constraints, number lattices, and single-undo experiments. ${puzzleFocusCount.toLocaleString('en-US')} of these ${list.length.toLocaleString('en-US')} boards include enlarged \`focus\` crop coordinates so dense grids fill mobile screens cleanly.`;
    }
  },
  {
    key: 'Action',
    numeral: 'II',
    anchor: 'chapter-kinetic-reflex',
    title: 'Kinetic Reflex',
    discipline: 'Action Wing',
    essay: 'Rebound geometry, rooftop counter-parries, radial shields, and cosmic formations where frame-tight input windows reward composure under velocity.'
  },
  {
    key: 'Sports',
    numeral: 'III',
    anchor: 'chapter-rules-of-the-pitch',
    title: 'Rules of the Pitch',
    discipline: 'Sports Wing',
    essay: 'Ballistic touch, cue friction, surface-aware putting greens, and seventy-five-second fixtures governed by clean restitution and wind drift.'
  },
  {
    key: 'Strategy',
    numeral: 'IV',
    anchor: 'chapter-systems-under-pressure',
    title: 'Systems Under Pressure',
    discipline: 'Strategy Wing',
    essay: 'Chokepoint turret economies, sea-lane routing, grid balancing, and multi-turn foresight where every early allocation echoes across later waves.'
  },
  {
    key: 'Timing',
    numeral: 'V',
    anchor: 'chapter-the-single-beat',
    title: 'The Single Beat',
    discipline: 'Timing Wing',
    essay: 'Clockwise boomerang returns, pendulum cargo releases, four-rail rhythms, and calm single-gesture windows measured in tenths of a second.'
  },
  {
    key: 'Tabletop',
    numeral: 'VI',
    anchor: 'chapter-felt-and-wood',
    title: 'Felt & Wood',
    discipline: 'Tabletop Wing',
    essay: 'Parlor classics, linked grids, edge-free mahjong tiles, and turn-based duels translated into crisp vector geometry with enlarged tabletop crops.'
  },
  {
    key: 'Racing',
    numeral: 'VII',
    anchor: 'chapter-horizon-and-line',
    title: 'Horizon & Line',
    discipline: 'Racing Wing',
    essay: 'Projected coastal highways, apex drift lines, alpine slaloms, and wind-driven buoys supporting opt-in tilt steering and thumb-pad throttle.'
  },
  {
    key: 'Original',
    numeral: 'VIII',
    anchor: 'chapter-origin',
    title: 'Origin',
    discipline: 'Candy Drop (2024)',
    essay: 'The standalone full-viewport HTML5 Canvas2D confection run at `index.html`—where a single basket, combo multipliers, and a four-waveform synth launched the entire hundred-cabinet collection.'
  }
];

function buildReadme() {
  const gameConfigs = loadGameConfigs();
  const byWing = Object.fromEntries(CHAPTER_ORDER.map(ch => [ch.key, []]));
  for (const g of CATALOG) {
    if (byWing[g.group]) byWing[g.group].push(g);
  }

  const totalCount = CATALOG.length;
  const modularCount = CATALOG.filter(g => g.id !== 'candy-drop').length;
  const focusCount = CATALOG.filter(g => Array.isArray(g.focus) && g.focus.length === 4).length;
  const tiltSteerIds = CATALOG.filter(g => touchProfile(g.id).tilt === 'steer').map(g => g.id);
  const tiltRollIds = CATALOG.filter(g => touchProfile(g.id).tilt === 'roll').map(g => g.id);
  const swipeIds = CATALOG.filter(g => touchProfile(g.id).swipe).map(g => g.id);
  const tiltTotal = tiltSteerIds.length + tiltRollIds.length;

  const prismCfg = gameConfigs['prism-breaker'];
  const prismEntry = CATALOG.find(g => g.id === 'prism-breaker');
  const sunsetCfg = gameConfigs['sunset-sprint'];
  const sunsetEntry = CATALOG.find(g => g.id === 'sunset-sprint');
  const orbitCfg = gameConfigs['orbit-guard'];
  const orbitEntry = CATALOG.find(g => g.id === 'orbit-guard');

  const mergeCfg = gameConfigs['merge-lab'];
  const neonCfg = gameConfigs['neon-dojo'];
  const boomerangCfg = gameConfigs['boomerang-bay'];

  const lines = [];

  // ==========================================================================
  // PROLOGUE & HERO COMPOSITION
  // ==========================================================================
  lines.push(
    renderMotionWithFallback({
      gifSrc: 'assets/brand/hero-exhibition.gif',
      darkSrc: 'assets/brand/hero-poster-dark.png',
      lightSrc: 'assets/brand/hero-poster-light.png',
      alt: 'Arcade Fox Black Label Art Edition — Monumental 16:10 optical aperture framing the tilted -8 degree 2x2 mint seal and 100 playable Canvas2D worlds',
      href: `${base}arcade.html`,
      summaryLabel: 'Static exhibition plate &amp; frame notes — Hero Poster',
      fallbackAlt: 'Arcade Fox Black Label Art Edition static exhibition poster showing 100 games, 8 cultural chapters, 35 focus crops, 12 tilt and 2 swipe profiles, and 305 bundled Android assets',
      fallbackNotes: `**Monograph No. 01 · Black Label Art Edition.** ${totalCount.toLocaleString('en-US')} zero-dependency HTML5 Canvas2D games (${modularCount.toLocaleString('en-US')} modular cabinets + 1 standalone 2024 founding classic) unified on a \`960×600\` optical stage with \`FNV-1a\` + \`Mulberry32\` daily seeds, synthesized Web Audio, and offline Android packaging.`
    })
  );

  lines.push('');
  lines.push(`<p align="center">
  <strong><a href="${base}arcade.html">Arcade Hub (${totalCount.toLocaleString('en-US')})</a></strong>
  &nbsp;&middot;&nbsp;
  <strong><a href="${base}index.html">Candy Drop (2024)</a></strong>
  &nbsp;&middot;&nbsp;
  <strong><a href="${base}portal.html">Sound &amp; PRNG Portal</a></strong>
  &nbsp;&middot;&nbsp;
  <strong><a href="${repoBase}/releases">Releases</a></strong>
  &nbsp;&middot;&nbsp;
  <a href="docs/ABOUT.md">Design Chronicle</a>
</p>`);

  lines.push('');
  lines.push('> *From one 2024 Candy Drop loop to ninety-nine modular Canvas2D cabinets—authored on a single `960×600` optical stage without frameworks, bundlers, trackers, or external media downloads.*');
  lines.push('');
  lines.push('---');
  lines.push('');

  // ==========================================================================
  // I. IDENTITY & PROVENANCE
  // ==========================================================================
  lines.push('## I. Identity & Provenance — *From Candy Drop to 100 Worlds*');
  lines.push('');
  lines.push('<p align="center">');
  lines.push(
    renderPicture(
      'assets/brand/provenance-plate-dark.png',
      'assets/brand/provenance-plate-light.png',
      'Provenance Archive Plate II contrasting 01 standalone Candy Drop (2024, index.html) with 99 modular Arcade.mount cabinets (assets/arcade.js)',
      920
    )
  );
  lines.push('</p>');
  lines.push('');
  lines.push(
    `Arcade Fox began in late 2024 with a single HTML document: [**Candy Drop**](${base}index.html) (\`index.html\`). Rather than folding that founding game into an abstraction layer, \`index.html\` remains untouched as a standalone full-viewport HTML5 Canvas2D loop—complete with its own starfield, combo multiplier physics, four-waveform Web Audio synth (\`sine\`, \`triangle\`, \`sawtooth\`, \`square\`), legacy \`candydrop_best\` key bridged into \`ArcadeCore.browserStorage()\` (medals \`1,000\` · \`3,000\` · \`6,000\`), and a top \`#legacy-nav\` bar linking directly into \`arcade.html\`.`
  );
  lines.push('');
  lines.push(
    `Around that origin grew **${modularCount.toLocaleString('en-US')} modular worlds** inside \`games/<slug>/game.js\`, each mounted through \`assets/arcade.js\` into a canonical \`960×600\` stage and paired with **${totalCount.toLocaleString('en-US')}** procedural \`600×380\` vector cabinet cards under \`assets/art/\`. The approved brand mark—a tilted (\`-8°\`) electric-mint (\`#c0f791\`) square enclosing four dark-ink (\`#172019\`) rounded tiles—anchors both the web hub and the Android launcher icon.`
  );
  lines.push('');
  lines.push('---');
  lines.push('');

  // ==========================================================================
  // II. SELECTED WORKS — CURATED EXHIBITS
  // ==========================================================================
  lines.push('## II. Selected Works — *Curated Exhibits*');
  lines.push('');
  lines.push('Three primary works captured directly from live headless Chromium (`?test=1` via `window.__arcade.step()`) without post-processing filters, followed by three curatorial notes illustrating the collection’s mechanical breadth.');
  lines.push('');

  // Exhibit I: Prism Breaker
  const prismCat = catalogNumber('prism-breaker');
  lines.push(`### Exhibit I · [Prism Breaker](${gameUrl('prism-breaker')}) *(Cat. ${prismCat} · ${prismEntry.group} · ${prismEntry.category})*`);
  lines.push('');
  lines.push(
    renderMotionWithFallback({
      gifSrc: 'assets/brand/exhibit-prism-breaker.gif',
      darkSrc: 'assets/brand/exhibit-prism-breaker-dark.png',
      lightSrc: 'assets/brand/exhibit-prism-breaker-light.png',
      alt: 'Exhibit I: Prism Breaker live 960x600 Canvas2D capture showing paddle rebound angles, two-hit striped prisms, and falling capsule drops',
      href: gameUrl('prism-breaker'),
      summaryLabel: 'Static exhibition plate &amp; technical placard — Prism Breaker',
      fallbackAlt: 'Prism Breaker static museum placard alongside unedited 960x600 Canvas2D stage capture',
      fallbackNotes: `**Exhibit I · Cat. ${prismCat} · ${prismEntry.group}.** \`games/prism-breaker/game.js\` · Four prism formations, 3-substep collision per \`1/60s\` frame, wide-paddle and floor-shield drops, ${formatMedals(prismCfg.medals)}.`
    })
  );
  lines.push('');
  lines.push(
    `> *“One paddle, four formations, and a quiet study in rebound geometry. Edge contact trades predictable center returns for sharp diagonal incisions across two-hit prisms.”*`
  );
  lines.push('');
  lines.push(
    `- **Cabinet & Hook:** [${prismEntry.title}](${gameUrl('prism-breaker')}) — *${prismEntry.hook}* (${prismEntry.duration})`
  );
  lines.push(
    `- **Simulation Specs:** Four prism formations under a 3-ball / 180-second limit; three continuous collision substeps per \`1/60s\` step; wide-paddle (\`12s\`) and single-use floor-shield drops; opt-in tilt-to-steer on mobile.`
  );
  lines.push(`- **Controls & Medals:** ${formatControls(prismCfg.controls)} · ${formatMedals(prismCfg.medals)}`);
  lines.push('');

  // Exhibit II: Sunset Sprint
  const sunsetCat = catalogNumber('sunset-sprint');
  lines.push(`### Exhibit II · [Sunset Sprint](${gameUrl('sunset-sprint')}) *(Cat. ${sunsetCat} · ${sunsetEntry.group} · ${sunsetEntry.category})*`);
  lines.push('');
  lines.push(
    renderMotionWithFallback({
      gifSrc: 'assets/brand/exhibit-sunset-sprint.gif',
      darkSrc: 'assets/brand/exhibit-sunset-sprint-dark.png',
      lightSrc: 'assets/brand/exhibit-sunset-sprint-light.png',
      alt: 'Exhibit II: Sunset Sprint live 960x600 Canvas2D capture showing projected coastal highway, traffic slipstream drafting, and 1.5 km checkpoint gates',
      href: gameUrl('sunset-sprint'),
      summaryLabel: 'Static exhibition plate &amp; technical placard — Sunset Sprint',
      fallbackAlt: 'Sunset Sprint static museum placard alongside unedited 960x600 Canvas2D coastal highway capture',
      fallbackNotes: `**Exhibit II · Cat. ${sunsetCat} · ${sunsetEntry.group}.** \`games/sunset-sprint/game.js\` · \`6.0 km\` coastal course, \`1.5 km\` checkpoint gates (\`+26s\`, \`+10%\` integrity, \`+20\` boost), slipstream drafting, tilt-to-steer + thumb pad, ${formatMedals(sunsetCfg.medals)}.`
    })
  );
  lines.push('');
  lines.push(
    `> *“Six kilometres of projected coastal highway, three checkpoint gates, and slipstream boost harvested directly from the wake of oncoming traffic.”*`
  );
  lines.push('');
  lines.push(
    `- **Cabinet & Hook:** [${sunsetEntry.title}](${gameUrl('sunset-sprint')}) — *${sunsetEntry.hook}* (${sunsetEntry.duration})`
  );
  lines.push(
    `- **Simulation Specs:** \`6.0 km\` horizon run with \`1.5 km\` checkpoint gates restoring \`+26s\` clock, \`+10%\` car integrity, and \`+20\` boost; close-pass bonuses (\`+170\`); opt-in **tilt-to-steer** paired with right-thumb throttle & boost pad on phones.`
  );
  lines.push(`- **Controls & Medals:** ${formatControls(sunsetCfg.controls)} · ${formatMedals(sunsetCfg.medals)}`);
  lines.push('');

  // Exhibit III: Orbit Guard
  const orbitCat = catalogNumber('orbit-guard');
  lines.push(`### Exhibit III · [Orbit Guard](${gameUrl('orbit-guard')}) *(Cat. ${orbitCat} · ${orbitEntry.group} · ${orbitEntry.category})*`);
  lines.push('');
  lines.push('<p align="center">');
  lines.push(`  <a href="${gameUrl('orbit-guard')}">`);
  lines.push(
    renderPicture(
      'assets/brand/exhibit-orbit-guard-dark.png',
      'assets/brand/exhibit-orbit-guard-light.png',
      'Exhibit III: Orbit Guard live 960x600 Canvas2D capture showing eight hexagonal build pads, Pulse Frost and Nova turrets, and serpentine reactor defense path',
      920
    )
  );
  lines.push('  </a>');
  lines.push('</p>');
  lines.push('');
  lines.push(
    `> *“Eight tactical build pads overlooking one serpentine choke. Pulse delivers focused fire, Frost slows the cluster, and Nova clears the bend.”*`
  );
  lines.push('');
  lines.push(
    `- **Cabinet & Hook:** [${orbitEntry.title}](${gameUrl('orbit-guard')}) — *${orbitEntry.hook}* (${orbitEntry.duration})`
  );
  lines.push(
    `- **Simulation Specs:** Eight escalating waves culminating in a wave-8 carrier boss; \`Pulse\` (\`90\`), \`Frost\` (\`125\`), and \`Nova\` (\`155\`) turrets across eight hex pads with 3-tier upgrades (\`75 × level\`) and \`70%\` credit recycling.`
  );
  lines.push(`- **Controls & Medals:** ${formatControls(orbitCfg.controls)} · ${formatMedals(orbitCfg.medals)}`);
  lines.push('');

  // Curatorial Notes
  lines.push('### Curatorial Notes — *Three Companion Disciplines*');
  lines.push('');
  lines.push(
    `- **[Merge Lab](${gameUrl('merge-lab')})** *(Puzzle · Focus Crop \`[220, 44, 520, 520]\`)* — Warm archival-paper \`2048\` synthesis featuring a cached random spawn tape so one bounded undo (\`U\` / \`Z\`) replays deterministically (${formatMedals(mergeCfg.medals)}).`
  );
  lines.push(
    `- **[Neon Dojo](${gameUrl('neon-dojo')})** *(Action · Fighting)* — Three-bout rooftop ladder (\`Red Fox\`, \`Iron Moth\`, \`Violet Ghost\`) built around stamina economy, \`0.19s\` perfect-parry windows, guard-breaking kicks, and sweep jumps (${formatMedals(neonCfg.medals)}).`
  );
  lines.push(
    `- **[Boomerang Bay](${gameUrl('boomerang-bay')})** *(Timing · Returning Throws)* — Five three-target arrangements where clockwise aerodynamic throws must thread targets \`1 → 2 → 3\` before snapping back into the \`76 px\` hand-catch ring (${formatMedals(boomerangCfg.medals)}).`
  );
  lines.push('');
  lines.push('---');
  lines.push('');

  // ==========================================================================
  // III. CULTURAL CHAPTERS & COMPLETE CATALOGUE
  // ==========================================================================
  lines.push('## III. Cultural Chapters — *Eight Disciplines of Play & Complete Catalogue*');
  lines.push('');
  lines.push('<p align="center">');
  lines.push(
    renderPicture(
      'assets/brand/chapters-plate-dark.png',
      'assets/brand/chapters-plate-light.png',
      'Plate III: Eight Cultural Chapters indexing all 100 Arcade Fox cabinets across Quiet Logic (30), Kinetic Reflex (19), Rules of the Pitch (13), Systems Under Pressure (12), The Single Beat (12), Felt and Wood (8), Horizon and Line (5), and Origin (1)',
      920
    )
  );
  lines.push('</p>');
  lines.push('');
  lines.push(
    `Rather than sorting **${totalCount.toLocaleString('en-US')} titles** as a generic genre grid, Arcade Fox organizes its floor into eight disciplines of tempo, calculation, and physical poise. Expand any chapter ledger below to launch any individual cabinet directly.`
  );
  lines.push('');

  for (const ch of CHAPTER_ORDER) {
    const list = byWing[ch.key];
    const unit = list.length === 1 ? 'Cabinet' : 'Cabinets';
    lines.push(`<a id="${ch.anchor}"></a>`);
    lines.push('');
    lines.push(`### ${ch.numeral}. ${ch.title} — *${ch.discipline} · ${list.length.toLocaleString('en-US')} ${unit}*`);
    lines.push('');
    lines.push(typeof ch.essay === 'function' ? ch.essay(list) : ch.essay);
    lines.push('');
    lines.push(`<details${ch.key === 'Original' ? ' open' : ''}>`);
    lines.push(`<summary><strong>Catalogue Ledger · ${ch.title} (${list.length.toLocaleString('en-US')} ${unit})</strong></summary>`);
    lines.push('');
    lines.push('| Cabinet | Discipline | Curatorial Note | Session | Play |');
    lines.push('| :--- | :--- | :--- | :---: | :--- |');
    for (const g of list) {
      lines.push(`| **${g.title}** | \`${g.category}\` | ${g.hook} | ${g.duration} | [Launch ↗](${gameUrl(g.id)}) |`);
    }
    lines.push('');
    lines.push('</details>');
    lines.push('');
  }

  lines.push('---');
  lines.push('');

  // ==========================================================================
  // IV. SYSTEMS OF PLAY & ENGINE
  // ==========================================================================
  lines.push('## IV. Systems of Play & Engine');
  lines.push('');
  lines.push(
    renderMotionWithFallback({
      gifSrc: 'assets/brand/systems-aperture.gif',
      darkSrc: 'assets/brand/systems-plate-dark.png',
      lightSrc: 'assets/brand/systems-plate-light.png',
      alt: 'Plate IV: Systems of Play and Engine Cartography showing 960x600 canonical stage, 35 focus crops, FNV-1a and Mulberry32 daily seed pipeline, 6 Web Audio oscillators, and offline Android WebViewAssetLoader',
      summaryLabel: 'Static exhibition plate &amp; frame notes — Engine Cartography',
      fallbackAlt: 'Systems of Play and Engine Cartography static schematic plate covering canonical 960x600 stage, deterministic PRNG, Web Audio oscillators, and Android shell',
      fallbackNotes: `**Plate IV · Engine Cartography.** Canonical \`960×600\` stage (\`DPR ≤ 2\`) with \`${focusCount}\` focus crops, \`FNV-1a\` + \`Mulberry32\` \`00:00 UTC\` daily seed rotation, \`6\` Web Audio oscillator profiles, \`${tiltTotal}\` tilt + \`${swipeIds.length}\` swipe profiles, \`arcade-fox-v1\` local persistence, and \`com.decoyindia.arcadefox\` offline Android shell.`
    })
  );
  lines.push('');
  lines.push(
    `The shared browser engine lives inside two dependency-free files—\`assets/core.js\` and \`assets/arcade.js\`—so every modular cabinet shares deterministic timing, audio synthesis, touch ergonomics, and testability without bundling a third-party runtime.`
  );
  lines.push('');
  lines.push(
    `- **Canonical \`960×600\` Stage & Focus Crops:** Every mounted cabinet renders into a logical \`960×600\` Canvas2D plane (\`DPR ≤ 2\`) with pure \`draw(ctx)\` separation and \`cancelInput()\` safety on pause, window blur, or zoom toggle. **${focusCount.toLocaleString('en-US')}** dense board games declare \`focus: [x, y, w, h]\` viewport crops for small screens. Appending \`?test=1\` exposes \`window.__arcade\` (\`start\`, \`state\`, \`inspect\`, \`step\` in fixed \`1/60s\` substeps, \`pause\`, \`resume\`, \`held\`).`
  );
  lines.push(
    `- **Deterministic \`FNV-1a\` + \`Mulberry32\` Daily Pick:** \`hash(text)\` (32-bit FNV-1a) seeds \`random(seed)\` (Mulberry32) using \`Math.imul\` and unsigned shifts so runs remain identical across V8, SpiderMonkey, JavaScriptCore, and Node.js. At \`00:00 UTC\`, \`dailyGame(dayKey())\` rotates deterministically across the **${modularCount.toLocaleString('en-US')}** modular cabinets (\`?mode=daily\`).`
  );
  lines.push(
    `- **Zero-Byte Web Audio Oscillators:** \`assets/arcade.js\` synthesizes **6** pitch-scaled acoustic profiles directly through \`AudioContext\` (\`hit\`, \`good\`, \`bad\`, \`win\`, \`click\`, \`shoot\` across \`triangle\`, \`sine\`, and \`sawtooth\` waves), while *Candy Drop* runs its own 4-waveform synth adding \`square\` on missed candies.`
  );
  lines.push(
    `- **Phone Play, Tilt & Swipe Ergonomics:** Starting a run via touch (\`pointer: coarse\`) opens full-screen phone play with an 8-way thumb stick or cross, right-thumb action buttons, and Vibration API haptics; mouse starts keep the standard page layout. \`TOUCH\` in \`assets/core.js\` tunes **${tiltTotal.toLocaleString('en-US')} tilt games** (**${tiltSteerIds.length}** \`steer\`, **${tiltRollIds.length}** \`roll\`) and **${swipeIds.length} swipe games** (\`${swipeIds.join('`, `')}\`).`
  );
  lines.push(
    `- **Local Persistence & Companion Portal:** Progress saves privately under \`localStorage\` key \`arcade-fox-v1\` (performing a one-way read migration from \`candy-arcade-v1\` with an in-memory fallback when storage is blocked), separating classic and daily medals. The [Sound & PRNG Portal](${base}portal.html) (\`portal.html\`) provides live oscillator auditioning, an \`FNV-1a\` / \`Mulberry32\` inspector, Lucky Cabinet draws, a CRT scanline toggle, and the classic Konami sequence (\`↑ ↑ ↓ ↓ ← → ← → B A\`).`
  );
  lines.push('');
  lines.push('---');
  lines.push('');

  // ==========================================================================
  // V. AVAILABILITY, ANDROID EDITION & VERIFICATION
  // ==========================================================================
  lines.push('## V. Availability, Android Edition & Verification');
  lines.push('');
  lines.push(
    `- **Open Web & Local \`file://\` Play:** Requires zero build steps or server dependencies. Open \`arcade.html\` or \`index.html\` directly from disk over \`file://\`, or launch the hosted collection on [GitHub Pages](${base}arcade.html).`
  );
  lines.push(
    `- **Offline Android Shell (\`com.decoyindia.arcadefox\`):** \`android/\` wraps the web hub in Kotlin (\`MainActivity.kt\` + \`LinkPolicy.kt\`, \`minSdk 26 / targetSdk 36\`, \`versionCode 1\`, \`versionName 1.0.0\`) with **zero \`INTERNET\` permission** (\`VIBRATE\` only). Gradle’s \`prepareArcadeAssets\` task bundles **305 source assets** (\`arcade.html\`, \`index.html\`, \`5\` shared files under \`assets/\`, \`99\` \`games/*/index.html\`, \`99\` \`games/*/game.js\`, and \`100\` \`assets/art/*.svg\`) plus a generated \`catalog.json\` integrity manifest served via \`WebViewAssetLoader\`. Non-bundled requests receive \`403\` from \`shouldInterceptRequest()\`, external links route to system intents via \`LinkPolicy\`, hardware Back pauses phone play cleanly, and \`onRenderProcessGone\` recreates the WebView.`
  );
  lines.push(
    `- **Android Verification & Truthful Caveats:** The instrumented suite (\`AllGamesTest\` + \`AppShellTest\`) passed **105/105** checks on an API 36 emulator (\`PROGRESS.md\`, \`production/android-ledger.json\`). Three honest caveats remain open: real physical-device playthroughs (\`playthrough\` and \`quality_review\` fields in \`production/android-ledger.json\`) are still pending; the published [v1.0.0 Release APK](${repoBase}/releases) (\`CandyArcade-1.0.0-android-universal-signed.apk\`) predates the \`com.decoyindia.arcadefox\` package rename; and *Candy Drop* (\`index.html\`) does not yet share the \`assets/arcade.js\` phone-play thumb-pad overlay.`
  );
  lines.push('');
  lines.push('### Local Reproduction & Verification Commands');
  lines.push('');
  lines.push('- `npm start` — Serve locally at `http://127.0.0.1:8321/arcade.html` with zero runtime dependencies.');
  lines.push('- `npm test` — Run the pure Node.js unit, determinism, storage, and game-contract suites.');
  lines.push('- `node scripts/verify-all.cjs` — Audit links, 100/100 catalog coverage, balanced HTML tags, and brand assets.');
  lines.push('- `node scripts/generate-brand-assets.cjs --all` — Re-render all Chromium + FFmpeg motion GIFs, `@2x` light/dark PNG plates, and SVGs, and sync `docs/assets/`.');
  lines.push('- `node scripts/generate-epic-readme.cjs` — Deterministically rebuild `README.md` from `assets/core.js` and `games/*/game.js`.');
  lines.push('- `npm run test:browser` — Optional Playwright browser & touch-ergonomics smoke suite.');
  lines.push('');
  lines.push('### Further Documentation');
  lines.push('');
  lines.push(`- [docs/ABOUT.md](docs/ABOUT.md) — Origin narrative, zero-dependency design manifesto, and 30-year web artifact architecture.`);
  lines.push(`- [docs/game-api.md](docs/game-api.md) — Runtime contract for \`Arcade.mount\`, \`focus\` crops, phone-play profiles, and \`?test=1\` automation.`);
  lines.push(`- [docs/REPO_METADATA.md](docs/REPO_METADATA.md) — Brand pillars, wing color tokens, and repository discovery metadata.`);
  lines.push(`- [portal.html](${base}portal.html) ([local source](portal.html)) — Interactive Web Audio synthesizer, PRNG inspector, and cabinet randomizer.`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // ==========================================================================
  // VI. EPILOGUE
  // ==========================================================================
  lines.push('## VI. Epilogue');
  lines.push('');
  lines.push('<p align="center">');
  lines.push(
    renderPicture(
      'assets/brand/closing-signature-dark.svg',
      'assets/brand/closing-signature-light.svg',
      'Arcade Fox Black Label Closing Colophon — One hundred worlds. Zero dependencies. Always one more try.',
      920
    )
  );
  lines.push('</p>');
  lines.push('');
  lines.push(`<p align="center"><sub>Black Label Art Edition · Released under the <a href="LICENSE">MIT License</a> · ${totalCount.toLocaleString('en-US')} playable cabinets on pure HTML5 Canvas2D &amp; Web Audio.</sub></p>`);
  lines.push('');

  return lines.join('\n').replace(/\r\n/g, '\n');
}

if (require.main === module) {
  const doc = buildReadme();
  const outPath = path.join(rootDir, 'README.md');
  fs.writeFileSync(outPath, doc, 'utf8');
  console.log(`✔ Generated Black Label README.md (${(Buffer.byteLength(doc, 'utf8') / 1024).toFixed(1)} KB, ${CATALOG.length} games).`);
}

module.exports = { buildReadme };
