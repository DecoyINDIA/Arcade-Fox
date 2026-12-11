'use strict';

/**
 * Standard README generator wrapper for Arcade Fox.
 * Delegates cleanly to generate-epic-readme.cjs while preserving pure module exports.
 */

const fs = require('node:fs');
const path = require('node:path');
const { buildReadme } = require('./generate-epic-readme.cjs');
const { CATALOG } = require('../assets/core.js');

if (require.main === module) {
  const doc = buildReadme();
  const outPath = path.resolve(__dirname, '..', 'README.md');
  fs.writeFileSync(outPath, doc, 'utf8');
  console.log(`✔ Generated Black Label README.md (${(Buffer.byteLength(doc, 'utf8') / 1024).toFixed(1)} KB, ${CATALOG.length} games).`);
}

module.exports = { buildReadme };
