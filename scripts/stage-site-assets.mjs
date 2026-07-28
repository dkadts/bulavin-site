#!/usr/bin/env node
/**
 * Собирает недостающие site-assets в `visual/site-assets/` для drag-drop
 * загрузки в Cloudflare R2 (bulavin-preview).
 *
 * Что копирует:
 *   - `visual/incipience-trailer.mp4`         → root
 *   - `visual/photo_2026-06-26_18-11-44.jpg`  → root (rename: portrait-yaroslav.jpg)
 *   - `visual/video wallpapers/frames/*.jpg`  → frames/
 *
 * Целевая структура в R2 после загрузки:
 *   bulavin-preview/incipience-trailer.mp4
 *   bulavin-preview/portrait-yaroslav.jpg
 *   bulavin-preview/frames/{name}.jpg × 12
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DRY  = process.argv.includes('--dry-run');

const DEST_ROOT   = 'visual/site-assets';
const DEST_FRAMES = 'visual/site-assets/frames';

console.log(`\n${DRY ? '[DRY RUN]' : '[LIVE]'}  Root: ${ROOT}\n`);

if (!DRY) {
  mkdirSync(join(ROOT, DEST_ROOT),   { recursive: true });
  mkdirSync(join(ROOT, DEST_FRAMES), { recursive: true });
}

const stats = { copied: 0, missing: 0 };

function copy(srcRel, dstRel, label) {
  const src = join(ROOT, srcRel);
  const dst = join(ROOT, dstRel);
  if (!existsSync(src)) {
    console.log(`MISS  [${label}]  ${srcRel}`);
    stats.missing++;
    return;
  }
  const size = statSync(src).size;
  console.log(`COPY  [${label}]  ${srcRel}  →  ${dstRel}  (${(size / 1024).toFixed(0)} KB)`);
  if (!DRY) copyFileSync(src, dst);
  stats.copied++;
}

// 1. Incipience trailer
copy('visual/incipience-trailer.mp4',
     `${DEST_ROOT}/incipience-trailer.mp4`,
     'incipience');

// 2. Author portrait — переименовываем для семантики
copy('visual/photo_2026-06-26_18-11-44.jpg',
     `${DEST_ROOT}/portrait-yaroslav.jpg`,
     'portrait');

// 3. Wallpaper poster frames — все JPG из папки
const framesDir = 'visual/video wallpapers/frames';
const framesAbs = join(ROOT, framesDir);
if (existsSync(framesAbs)) {
  const files = readdirSync(framesAbs).filter(f => f.toLowerCase().endsWith('.jpg'));
  for (const f of files) {
    copy(`${framesDir}/${f}`, `${DEST_FRAMES}/${f}`, `frame:${f.replace('.jpg','')}`);
  }
} else {
  console.log(`MISS  [frames]  directory not found: ${framesDir}`);
  stats.missing++;
}

console.log(`\n─── Summary ───`);
console.log(`  ${DRY ? 'Would copy' : 'Copied'}: ${stats.copied}`);
console.log(`  Missing: ${stats.missing}`);

process.exit(stats.missing > 0 ? 1 : 0);
