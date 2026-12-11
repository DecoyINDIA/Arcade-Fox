'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { CATALOG } = require('../assets/core.js');
const { BRAND_FILES: expectedBrandFiles, BUDGETS, TOTAL_BUDGET } = require('./generate-brand-assets.cjs');

const rootDir = path.resolve(__dirname, '..');

/**
 * Strip fenced code blocks and inline backtick spans while preserving newlines
 * so line-number reporting stays accurate and code examples never trigger false
 * HTML tag-balance or Markdown table warnings.
 */
function stripMarkdownCode(markdown) {
  const lines = markdown.split('\n');
  const out = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (!inFence && fenceMatch) {
      inFence = true;
      fenceChar = fenceMatch[1][0];
      fenceLen = fenceMatch[1].length;
      out.push('');
      continue;
    }
    if (inFence) {
      const closeMatch = trimmed.match(/^(`{3,}|~{3,})\s*$/);
      if (closeMatch && closeMatch[1][0] === fenceChar && closeMatch[1].length >= fenceLen) {
        inFence = false;
        fenceChar = '';
        fenceLen = 0;
      }
      out.push('');
      continue;
    }

    // Strip inline backtick spans (`...` or ``...``) on non-fenced lines
    const strippedLine = line.replace(/(`+)(.*?)\1/g, (_, ticks, inner) => {
      return ' '.repeat(ticks.length * 2 + inner.length);
    });
    out.push(strippedLine);
  }

  return out.join('\n');
}

function countGifFrames(buf) {
  if (buf.length < 14) return 0;
  let pos = 13;
  const packed = buf[10];
  if (packed & 0x80) {
    pos += 3 * (1 << ((packed & 0x07) + 1));
  }
  let frames = 0;
  while (pos < buf.length) {
    const blk = buf[pos++];
    if (blk === 0x3b) break; // GIF Trailer
    if (blk === 0x2c) {
      frames++;
      if (pos + 9 > buf.length) break;
      const lpacked = buf[pos + 8];
      pos += 9;
      if (lpacked & 0x80) {
        pos += 3 * (1 << ((lpacked & 0x07) + 1));
      }
      if (pos >= buf.length) break;
      pos++; // LZW minimum code size
      while (pos < buf.length && buf[pos] !== 0) {
        pos += buf[pos] + 1;
      }
      pos++; // Block terminator
    } else if (blk === 0x21) {
      if (pos >= buf.length) break;
      pos++; // Extension label
      while (pos < buf.length && buf[pos] !== 0) {
        pos += buf[pos] + 1;
      }
      pos++; // Block terminator
    } else {
      break;
    }
  }
  return frames;
}

function verifyAll() {
  const issues = [];
  const warnings = [];
  const stats = {
    linksChecked: 0,
    imagesChecked: 0,
    filesChecked: 0,
    catalogCoverage: 0,
    brandTotalBytes: 0
  };

  console.log('=== ARCADE FOX COMPREHENSIVE QA & VERIFICATION ===\n');

  // 1. Files to verify
  const targetFiles = [
    'README.md',
    'docs/ABOUT.md',
    'docs/REPO_METADATA.md',
    'docs/game-api.md',
    'portal.html'
  ];

  const presentFiles = [];
  for (const relPath of targetFiles) {
    const fullPath = path.join(rootDir, relPath);
    if (fs.existsSync(fullPath)) {
      presentFiles.push(relPath);
      stats.filesChecked++;
    } else if (relPath === 'README.md') {
      issues.push('CRITICAL: README.md does not exist!');
    } else {
      warnings.push(`File ${relPath} not found yet.`);
    }
  }

  // 2. Map of catalog games
  const catalogGameIds = new Set(CATALOG.map(g => g.id));
  const seenCatalogIdsInReadme = new Set();

  function mapGithubIoToLocal(url) {
    const base = 'https://decoyindia.github.io/Arcade-Fox/';
    if (url === base || url === base + 'index.html') return 'index.html';
    if (url === base + 'arcade.html') return 'arcade.html';
    if (url.startsWith(base)) return url.substring(base.length);
    return null;
  }

  function recordCatalogLink(href, relPath, sourceKind) {
    const cleanHref = href.split('#')[0].split('?')[0];
    const gameMatch = cleanHref.match(/(?:^|\/)games\/([a-z0-9-]+)\/index\.html$/);
    if (gameMatch) {
      const id = gameMatch[1];
      if (!catalogGameIds.has(id)) {
        issues.push(`${sourceKind} link in ${relPath} references non-catalog game ID: ${id}`);
      } else if (relPath === 'README.md') {
        seenCatalogIdsInReadme.add(id);
      }
      return;
    }
    if (
      relPath === 'README.md' &&
      (cleanHref === 'https://decoyindia.github.io/Arcade-Fox/index.html' || cleanHref === 'index.html')
    ) {
      seenCatalogIdsInReadme.add('candy-drop');
    }
  }

  function checkImageFile(imageRelPath, sourceFile) {
    stats.imagesChecked++;
    const cleanPath = imageRelPath.split('?')[0].split('#')[0];
    const fullPath = path.resolve(rootDir, cleanPath);

    if (!fs.existsSync(fullPath)) {
      issues.push(`Missing image asset: "${imageRelPath}" referenced in ${sourceFile} does not exist at ${fullPath}`);
      return false;
    }

    const stat = fs.statSync(fullPath);
    if (stat.size === 0) {
      issues.push(`Empty image asset: "${imageRelPath}" referenced in ${sourceFile} is 0 bytes`);
      return false;
    }

    const ext = path.extname(cleanPath).toLowerCase();
    if (ext === '.svg') {
      const svgText = fs.readFileSync(fullPath, 'utf8');
      if (!svgText.includes('<svg')) {
        issues.push(`Invalid SVG: "${imageRelPath}" has no <svg opening tag`);
      }
      if (!svgText.includes('</svg>')) {
        issues.push(`Invalid SVG: "${imageRelPath}" is missing </svg> closing tag`);
      }
      if (!svgText.includes('viewBox') && (!svgText.includes('width=') || !svgText.includes('height='))) {
        warnings.push(`SVG without viewBox or explicit dimensions: "${imageRelPath}"`);
      }
    } else if (ext === '.gif') {
      const buf = fs.readFileSync(fullPath);
      const header = buf.subarray(0, 6).toString('ascii');
      if (header !== 'GIF87a' && header !== 'GIF89a') {
        issues.push(`Invalid GIF header: "${imageRelPath}" has header "${header}", expected GIF87a or GIF89a`);
      }
    } else if (ext === '.png') {
      const buf = fs.readFileSync(fullPath);
      const isPng =
        buf.length >= 24 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a &&
        buf.subarray(12, 16).toString('ascii') === 'IHDR';
      if (!isPng) {
        issues.push(`Invalid PNG signature/IHDR: "${imageRelPath}"`);
      }
    }

    return true;
  }

  // 3. Inspect each file
  for (const relPath of presentFiles) {
    const fullPath = path.join(rootDir, relPath);
    const content = fs.readFileSync(fullPath, 'utf8');

    // Strip code before scanning HTML tags, links in markup, or Markdown tables
    let markupContent = content;
    if (relPath.endsWith('.html')) {
      markupContent = content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    } else if (relPath.endsWith('.md')) {
      markupContent = stripMarkdownCode(content);
    }

    // Check Markdown link references [text](url) (outside code blocks/inline code)
    const mdLinkRegex = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    while ((match = mdLinkRegex.exec(markupContent)) !== null) {
      stats.linksChecked++;
      const [, linkText, hrefRaw] = match;
      const href = hrefRaw.trim();

      if (href.startsWith('#') || href.startsWith('mailto:')) continue;

      if (href.startsWith('https://decoyindia.github.io/Arcade-Fox/')) {
        const localRel = mapGithubIoToLocal(href);
        if (localRel) {
          const localFull = path.join(rootDir, localRel);
          if (!fs.existsSync(localFull)) {
            issues.push(`Broken GitHub Pages link in ${relPath}: [${linkText}](${href}) -> local ${localRel} not found!`);
          } else {
            recordCatalogLink(href, relPath, 'Markdown');
          }
        }
      } else if (!href.startsWith('http://') && !href.startsWith('https://')) {
        const cleanHref = href.split('#')[0].split('?')[0];
        if (cleanHref) {
          const targetPath = path.resolve(path.dirname(fullPath), cleanHref);
          if (!fs.existsSync(targetPath)) {
            issues.push(`Broken relative link in ${relPath}: [${linkText}](${href}) -> ${cleanHref} does not exist`);
          } else {
            recordCatalogLink(href, relPath, 'Markdown');
          }
        }
      }
    }

    // Check HTML <a href="..."> in markup (outside code blocks/inline code)
    const htmlLinkRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>/gi;
    while ((match = htmlLinkRegex.exec(markupContent)) !== null) {
      stats.linksChecked++;
      const href = match[1].trim();
      if (href.startsWith('#') || href.startsWith('mailto:')) continue;

      if (href.startsWith('https://decoyindia.github.io/Arcade-Fox/')) {
        const localRel = mapGithubIoToLocal(href);
        if (localRel && !fs.existsSync(path.join(rootDir, localRel))) {
          issues.push(`Broken GitHub Pages link in HTML tag in ${relPath}: href="${href}" -> ${localRel} not found`);
        } else {
          recordCatalogLink(href, relPath, 'HTML');
        }
      } else if (!href.startsWith('http://') && !href.startsWith('https://')) {
        const cleanHref = href.split('#')[0].split('?')[0];
        if (cleanHref) {
          const targetPath = path.resolve(path.dirname(fullPath), cleanHref);
          if (!fs.existsSync(targetPath)) {
            issues.push(`Broken relative HTML link in ${relPath}: href="${href}" -> ${cleanHref} does not exist`);
          } else {
            recordCatalogLink(href, relPath, 'HTML');
          }
        }
      }
    }

    // Check Markdown images ![alt](src)
    const mdImgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    while ((match = mdImgRegex.exec(markupContent)) !== null) {
      const src = match[2].trim();
      if (!src.startsWith('http://') && !src.startsWith('https://')) {
        checkImageFile(src, relPath);
      }
    }

    // Check HTML <img src="..."> and <source srcset="..."> in markup
    const htmlImgRegex = /<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi;
    while ((match = htmlImgRegex.exec(markupContent)) !== null) {
      const src = match[1].trim();
      if (!src.startsWith('http://') && !src.startsWith('https://')) {
        checkImageFile(src, relPath);
      }
    }
    const htmlSrcsetRegex = /<source\s+[^>]*srcset=["']([^"']+)["'][^>]*>/gi;
    while ((match = htmlSrcsetRegex.exec(markupContent)) !== null) {
      const src = match[1].trim();
      if (!src.startsWith('http://') && !src.startsWith('https://')) {
        checkImageFile(src, relPath);
      }
    }

    // Check HTML tag balance on stripped markupContent (excluding void tags)
    const voidTags = new Set(['img', 'source', 'br', 'hr', 'input', 'meta', 'link']);
    const tagMatches = markupContent.match(/<(\/?[a-zA-Z1-6]+)(?:\s+[^>]*?)?(\/?)>/g) || [];
    const openTags = [];
    for (const tagStr of tagMatches) {
      const parsed = tagStr.match(/<(\/?)([a-zA-Z1-6]+)(?:\s+[^>]*?)?(\/?)>/);
      if (!parsed) continue;
      const isClosing = parsed[1] === '/';
      const tagName = parsed[2].toLowerCase();
      const isSelfClosing = parsed[3] === '/' || voidTags.has(tagName);

      if (isSelfClosing) continue;
      if (!isClosing) {
        openTags.push({ tag: tagName, str: tagStr });
      } else {
        const lastIdx = openTags.findLastIndex(t => t.tag === tagName);
        if (lastIdx === -1) {
          warnings.push(`Closing tag </${tagName}> without matching open tag in ${relPath}`);
        } else {
          openTags.splice(lastIdx, 1);
        }
      }
    }
    if (openTags.length > 0) {
      for (const unclosed of openTags) {
        if (['p', 'div', 'table', 'tr', 'td', 'th', 'details', 'summary', 'picture', 'span', 'b', 'strong', 'i', 'em', 'kbd', 'a', 'sub'].includes(unclosed.tag)) {
          warnings.push(`Potentially unclosed tag <${unclosed.tag}> in ${relPath}`);
        }
      }
    }

    // Check tables in Markdown files (after stripping fenced code blocks and inline code)
    if (relPath.endsWith('.md')) {
      const lines = markupContent.split('\n');
      let inTable = false;
      let colCount = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('|') && line.endsWith('|')) {
          const cells = line.split('|').slice(1, -1);
          if (!inTable) {
            inTable = true;
            colCount = cells.length;
          } else if (cells.length !== colCount) {
            const kind = line.includes('---') ? 'separator' : 'row';
            issues.push(`Table ${kind} column mismatch at line ${i + 1} of ${relPath}: got ${cells.length}, expected ${colCount}`);
          }
        } else {
          inTable = false;
        }
      }
    }

    // README-specific GitHub compatibility, accessibility & catalog enforcement
    if (relPath === 'README.md') {
      // A. Validate <picture> blocks have distinct dark & light <source> + existing files + fallback <img> with alt
      const pictureRegex = /<picture>([\s\S]*?)<\/picture>/gi;
      const pictureBlocks = [];
      while ((match = pictureRegex.exec(markupContent)) !== null) {
        const inner = match[1];
        pictureBlocks.push({
          start: match.index,
          end: match.index + match[0].length,
          inner
        });
        const darkMatch = inner.match(/<source\b[^>]*media=["']\(prefers-color-scheme:\s*dark\)["'][^>]*srcset=["']([^"']+)["']/i);
        const lightMatch = inner.match(/<source\b[^>]*media=["']\(prefers-color-scheme:\s*light\)["'][^>]*srcset=["']([^"']+)["']/i);
        const fallbackImg = inner.match(/<img\b([^>]*)>/i);
        if (!darkMatch || !lightMatch) {
          issues.push('A <picture> plate in README.md is missing dark and/or light (prefers-color-scheme) <source> tags.');
        } else {
          const darkSrc = darkMatch[1].trim();
          const lightSrc = lightMatch[1].trim();
          if (darkSrc === lightSrc) {
            issues.push(`A <picture> plate in README.md reuses identical dark and light srcset "${darkSrc}".`);
          }
          if (!fs.existsSync(path.resolve(rootDir, darkSrc.split('?')[0].split('#')[0]))) {
            issues.push(`Missing dark <source> asset in <picture>: "${darkSrc}"`);
          }
          if (!fs.existsSync(path.resolve(rootDir, lightSrc.split('?')[0].split('#')[0]))) {
            issues.push(`Missing light <source> asset in <picture>: "${lightSrc}"`);
          }
        }
        if (!fallbackImg) {
          issues.push('A <picture> plate in README.md is missing its fallback <img> element.');
        } else {
          const altMatch = fallbackImg[1].match(/\balt=["']([^"']*)["']/i);
          if (!altMatch || altMatch[1].trim().length < 10) {
            issues.push('A <picture> fallback <img> in README.md is missing descriptive alt text.');
          }
        }
      }

      // A2. Validate internal #anchor links resolve to matching <a id="..."> / id="..." or heading slugs
      const validAnchors = new Set();
      const idAttrRegex = /\bid=["']([^"']+)["']/gi;
      while ((match = idAttrRegex.exec(markupContent)) !== null) {
        validAnchors.add(match[1].trim());
      }
      const slugCounts = new Map();
      const headingRegex = /^#{1,6}\s+(.+)$/gm;
      while ((match = headingRegex.exec(markupContent)) !== null) {
        const headingText = match[1]
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/[*_`~]/g, '')
          .trim()
          .toLowerCase();
        const baseSlug = headingText
          .replace(/[^\p{L}\p{N}\s-]/gu, '')
          .replace(/\s+/g, '-');
        if (!baseSlug) continue;
        const count = slugCounts.get(baseSlug) || 0;
        slugCounts.set(baseSlug, count + 1);
        validAnchors.add(count === 0 ? baseSlug : `${baseSlug}-${count}`);
      }
      const internalAnchorPatterns = [
        /(?<!!)\[[^\]]*\]\((#[^)\s]+)\)/g,
        /<a\s+[^>]*href=["'](#[^"'\s]+)["'][^>]*>/gi
      ];
      for (const re of internalAnchorPatterns) {
        while ((match = re.exec(markupContent)) !== null) {
          const anchor = match[1].slice(1);
          if (!validAnchors.has(anchor)) {
            issues.push(`Broken internal anchor link in README.md: #${anchor} has no matching heading or id="${anchor}"`);
          }
        }
      }

      const insidePicture = pos => pictureBlocks.some(b => pos >= b.start && pos <= b.end);

      // B. Ensure no bare Markdown static brand plates or bare <img> static brand plates outside <picture>
      const mdBrandImgRegex = /!\[([^\]]*)\]\((assets\/brand\/[^)]+)\)/gi;
      while ((match = mdBrandImgRegex.exec(markupContent)) !== null) {
        const src = match[2].trim();
        if (!src.toLowerCase().endsWith('.gif')) {
          issues.push(`Static brand plate "${src}" in README.md must use <picture> with light/dark <source> tags, not bare Markdown image syntax.`);
        }
      }

      const htmlBrandImgRegex = /<img\b([^>]*)\bsrc=["'](assets\/brand\/[^"']+)["']([^>]*)>/gi;
      while ((match = htmlBrandImgRegex.exec(markupContent)) !== null) {
        const attrs = `${match[1]} ${match[3]}`;
        const src = match[2].trim();
        const ext = path.extname(src).toLowerCase();
        const altMatch = attrs.match(/\balt=["']([^"']*)["']/i);
        const altText = altMatch ? altMatch[1].trim() : '';

        if (ext === '.gif') {
          if (altText.length < 20) {
            issues.push(`Animated GIF "${src}" in README.md must have rich descriptive alt text (>= 20 chars).`);
          }
          // Verify paired <details> static <picture> fallback directly following the GIF
          const afterGif = markupContent.slice(match.index + match[0].length, match.index + match[0].length + 1800);
          const detailsMatch = afterGif.match(/<details\b[^>]*>([\s\S]*?)<\/details>/i);
          if (!detailsMatch || !/<picture>[\s\S]*?<source\b[^>]*prefers-color-scheme:\s*dark[\s\S]*?<source\b[^>]*prefers-color-scheme:\s*light[\s\S]*?<\/picture>/i.test(detailsMatch[1])) {
            issues.push(`Animated GIF "${src}" in README.md must be paired with an accessible <details> static <picture> fallback.`);
          }
        } else if (!insidePicture(match.index)) {
          issues.push(`Standalone static brand plate "${src}" in README.md must be wrapped in a <picture> with dark & light <source> tags.`);
        }
      }
    }
  }

  // 4. Validate All Brand & Motion Assets in assets/brand/ and docs/assets/
  const expectedSet = new Set(expectedBrandFiles);
  const brandDirPath = path.join(rootDir, 'assets/brand');
  const docsAssetsDirPath = path.join(rootDir, 'docs/assets');

  for (const [label, fullDirPath] of [['assets/brand', brandDirPath], ['docs/assets', docsAssetsDirPath]]) {
    if (!fs.existsSync(fullDirPath)) {
      issues.push(`Brand directory ${label} does not exist`);
      continue;
    }

    // Fail if any superseded legacy or unexpected files exist
    for (const entry of fs.readdirSync(fullDirPath)) {
      if (!expectedSet.has(entry)) {
        issues.push(`Superseded or unexpected file in ${label}/: ${entry}`);
      }
    }

    for (const file of expectedBrandFiles) {
      const fp = path.join(fullDirPath, file);
      if (!fs.existsSync(fp)) {
        issues.push(`Expected brand asset missing: ${label}/${file}`);
        continue;
      }
      const stat = fs.statSync(fp);
      if (stat.size === 0) {
        issues.push(`Brand asset ${label}/${file} is empty (0 bytes)`);
        continue;
      }

      const ext = path.extname(file).toLowerCase();
      if (label === 'assets/brand') {
        stats.brandTotalBytes += stat.size;
        const limit = BUDGETS[ext];
        if (limit && stat.size > limit) {
          issues.push(
            `Budget exceeded for ${label}/${file}: ${(stat.size / 1024).toFixed(1)} KB (${stat.size} B) > ${(limit / 1024).toFixed(0)} KB (${limit} B)`
          );
        }
      }

      // Header & structure checks on every brand asset
      if (ext === '.gif') {
        const buf = fs.readFileSync(fp);
        const header = buf.subarray(0, 6).toString('ascii');
        if (header !== 'GIF89a' && header !== 'GIF87a') {
          issues.push(`Invalid GIF header in ${label}/${file}: "${header}"`);
        } else if (countGifFrames(buf) < 2) {
          issues.push(`Animated GIF ${label}/${file} has fewer than 2 frames`);
        }
      } else if (ext === '.png') {
        const buf = fs.readFileSync(fp);
        const isPng =
          buf.length >= 24 &&
          buf[0] === 0x89 &&
          buf[1] === 0x50 &&
          buf[2] === 0x4e &&
          buf[3] === 0x47 &&
          buf.subarray(12, 16).toString('ascii') === 'IHDR';
        if (!isPng) {
          issues.push(`Invalid PNG signature/IHDR in ${label}/${file}`);
        }
      } else if (ext === '.svg') {
        const svgText = fs.readFileSync(fp, 'utf8');
        if (!svgText.includes('<svg') || !svgText.includes('</svg>')) {
          issues.push(`Invalid SVG markup in ${label}/${file}`);
        }
      }
    }
  }

  if (stats.brandTotalBytes > TOTAL_BUDGET) {
    issues.push(
      `Total assets/brand/ payload exceeded 3.0 MB: ${(stats.brandTotalBytes / (1024 * 1024)).toFixed(2)} MB (${stats.brandTotalBytes} B) > ${TOTAL_BUDGET} B`
    );
  }

  // Byte-for-byte parity between assets/brand/ and docs/assets/
  if (fs.existsSync(brandDirPath) && fs.existsSync(docsAssetsDirPath)) {
    for (const file of expectedBrandFiles) {
      const aPath = path.join(brandDirPath, file);
      const bPath = path.join(docsAssetsDirPath, file);
      if (fs.existsSync(aPath) && fs.existsSync(bPath)) {
        const aBuf = fs.readFileSync(aPath);
        const bBuf = fs.readFileSync(bPath);
        if (Buffer.compare(aBuf, bBuf) !== 0) {
          issues.push(`Parity mismatch between assets/brand/${file} and docs/assets/${file}`);
        }
      }
    }
  }

  // 5. Validate All 100 Art SVGs
  const artDir = path.join(rootDir, 'assets/art');
  for (const g of CATALOG) {
    const artPath = path.join(artDir, g.id + '.svg');
    if (!fs.existsSync(artPath)) {
      issues.push(`Missing catalog art SVG for game ${g.id} at assets/art/${g.id}.svg`);
    } else {
      const stat = fs.statSync(artPath);
      if (stat.size === 0) {
        issues.push(`Catalog art SVG for game ${g.id} is empty (0 bytes)`);
      }
    }
  }

  // 6. Enforce 100/100 catalog coverage in README.md
  stats.catalogCoverage = seenCatalogIdsInReadme.size;
  if (seenCatalogIdsInReadme.size !== CATALOG.length) {
    const missingIds = CATALOG.map(g => g.id).filter(id => !seenCatalogIdsInReadme.has(id));
    issues.push(
      `README.md catalog coverage incomplete: ${seenCatalogIdsInReadme.size}/${CATALOG.length} (missing: ${missingIds.join(', ')})`
    );
  }

  console.log('--- VERIFICATION SUMMARY ---');
  console.log(`Files inspected: ${stats.filesChecked}`);
  console.log(`Links checked: ${stats.linksChecked}`);
  console.log(`Images checked: ${stats.imagesChecked}`);
  console.log(`Brand assets verified: ${expectedBrandFiles.length} (${(stats.brandTotalBytes / (1024 * 1024)).toFixed(2)} MB / ${stats.brandTotalBytes} B)`);
  console.log(`Catalog games referenced: ${stats.catalogCoverage} / ${CATALOG.length}`);
  console.log(`Warnings: ${warnings.length}`);
  console.log(`Issues / Errors: ${issues.length}\n`);

  if (warnings.length > 0) {
    console.log('--- WARNINGS ---');
    warnings.forEach(w => console.log('  [WARN] ' + w));
    console.log();
  }

  if (issues.length > 0) {
    console.log('--- CRITICAL ISSUES ---');
    issues.forEach(err => console.log('  [FAIL] ' + err));
    console.log();
    return { success: false, issues, warnings, stats };
  }

  console.log('✔ All checks passed cleanly with 0 errors and 0 warnings.');
  return { success: true, issues, warnings, stats };
}

if (require.main === module) {
  const result = verifyAll();
  process.exit(result.success && result.warnings.length === 0 ? 0 : 1);
}

module.exports = { verifyAll, stripMarkdownCode, countGifFrames };
