#!/usr/bin/env node
/**
 * Собирает все 70 print-shop фотографий из
 * `visual/photo collections web/<COL>/<ID>.webp` в плоскую папку
 * `visual/prints/<ID>.webp` — готово к drag-drop загрузке
 * в Cloudflare R2 (bulavin-preview/prints/).
 *
 * Источник ID — site/data/photos.js (парсим строки `src:` regex'ом,
 * извлекаем последний сегмент имени файла).
 *
 * Режимы:
 *   node scripts/flatten-prints.mjs --dry-run    — план, без копий
 *   node scripts/flatten-prints.mjs              — реальное копирование
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DRY  = process.argv.includes('--dry-run');

// Читаем photos.js и достаём все URL-encoded пути к webp
const photosJs = readFileSync(join(ROOT, 'site/data/photos.js'), 'utf8');
const SRC_RE = /'\.\.\/visual\/photo%20collections%20web\/([^']+)'/g;

const items = [];
let m;
while ((m = SRC_RE.exec(photosJs))) {
  // m[1] = "03_NORTHERN_LIGHTS/nor_01_ring.webp" (без URL-encoding — %20 только в родительской части пути, внутри относительно чистые имена)
  const relPathEncoded = m[1];
  const relPathDecoded = decodeURIComponent(relPathEncoded);
  const filename = basename(relPathDecoded);
  items.push({
    srcRel: 'visual/photo collections web/' + relPathDecoded,
    id:     filename.replace(/\.webp$/, ''),
    filename,
  });
}

console.log(`\n${DRY ? '[DRY RUN]' : '[LIVE]'}  Root: ${ROOT}`);
console.log(`         Found ${items.length} photo refs in photos.js`);
console.log(`         Target: visual/prints/\n`);

const DEST = 'visual/prints';
if (!DRY && !existsSync(join(ROOT, DEST))) {
  mkdirSync(join(ROOT, DEST), { recursive: true });
}

const stats = { copied: 0, skipped: 0, missing: 0 };

for (const { srcRel, filename } of items) {
  const src = join(ROOT, srcRel);
  const dst = join(ROOT, DEST, filename);

  if (existsSync(dst)) {
    console.log(`SKIP  target exists: ${DEST}/${filename}`);
    stats.skipped++;
    continue;
  }
  if (!existsSync(src)) {
    console.log(`MISS  source not found: ${srcRel}`);
    stats.missing++;
    continue;
  }

  const size = statSync(src).size;
  console.log(`COPY  ${srcRel}  →  ${DEST}/${filename}  (${(size / 1024).toFixed(0)} KB)`);
  if (!DRY) copyFileSync(src, dst);
  stats.copied++;
}

console.log(`\n─── Summary ───`);
console.log(`  ${DRY ? 'Would copy' : 'Copied'}: ${stats.copied}`);
console.log(`  Skipped (target exists): ${stats.skipped}`);
console.log(`  Missing (source not found): ${stats.missing}`);
console.log(`  Total refs in photos.js: ${items.length}\n`);

process.exit(stats.missing > 0 ? 1 : 0);
