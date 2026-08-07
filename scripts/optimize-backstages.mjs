#!/usr/bin/env node
/**
 * Оптимизирует фото в site/data/backstages/ — конвертит в WebP + ресайз до
 * MAX_SIDE по большей стороне. Оригиналы 6-16 MB PNG/JPG превращаются в ~200-500 KB
 * WebP без визуальной потери качества. Ускоряет открытие поп-апа wallpapers в 20-30 раз.
 *
 * Режимы:
 *   node scripts/optimize-backstages.mjs --dry-run     — измеряет и печатает план
 *   node scripts/optimize-backstages.mjs               — создаёт .webp рядом с оригиналом
 *   node scripts/optimize-backstages.mjs --replace     — создаёт .webp И удаляет оригинал
 *
 * После --replace нужно обновить BACKSTAGES в site/js/product-modal.js
 * (заменить `.png` / `.jpg` / `.jpeg` на `.webp`) — сделаем отдельным шагом.
 */

import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, resolve, join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIR  = join(ROOT, 'site/data/backstages');
const DRY  = process.argv.includes('--dry-run');
const REPLACE = process.argv.includes('--replace');

const MAX_SIDE = 1600;   // px — достаточно для popup, retina-friendly
const QUALITY  = 82;     // WebP quality — визуально идентично 90+ на фото

const EXTS = ['.png', '.jpg', '.jpeg'];

function fmtMB(bytes) { return (bytes / 1024 / 1024).toFixed(2) + ' MB'; }
function fmtKB(bytes) { return Math.round(bytes / 1024) + ' KB'; }

async function processFile(fullPath) {
  const stat = statSync(fullPath);
  const stem = basename(fullPath, extname(fullPath));
  const outPath = join(DIR, stem + '.webp');

  const img = sharp(fullPath);
  const meta = await img.metadata();
  const maxDim = Math.max(meta.width, meta.height);
  const resize = maxDim > MAX_SIDE;

  let pipeline = img.rotate();  // respect EXIF orientation
  if (resize) {
    pipeline = pipeline.resize({
      width:  meta.width  >= meta.height ? MAX_SIDE : null,
      height: meta.height >  meta.width  ? MAX_SIDE : null,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  pipeline = pipeline.webp({ quality: QUALITY });

  if (DRY) {
    const buf = await pipeline.toBuffer();
    return {
      src: basename(fullPath),
      dst: basename(outPath),
      oldBytes: stat.size,
      newBytes: buf.length,
      oldDim: `${meta.width}×${meta.height}`,
      newDim: resize ? `${meta.width >= meta.height ? MAX_SIDE : Math.round(meta.width * MAX_SIDE / meta.height)}×${meta.height > meta.width ? MAX_SIDE : Math.round(meta.height * MAX_SIDE / meta.width)}` : `${meta.width}×${meta.height}`,
      wrote: false,
    };
  }

  const info = await pipeline.toFile(outPath);
  return {
    src: basename(fullPath),
    dst: basename(outPath),
    oldBytes: stat.size,
    newBytes: info.size,
    oldDim: `${meta.width}×${meta.height}`,
    newDim: `${info.width}×${info.height}`,
    wrote: true,
  };
}

async function main() {
  console.log(`Backstages optimize — DIR: ${DIR}`);
  console.log(`Mode: ${DRY ? 'DRY-RUN (no writes)' : REPLACE ? 'WRITE + DELETE originals' : 'WRITE only (keep originals)'}`);
  console.log(`Params: max side ${MAX_SIDE}px, WebP quality ${QUALITY}\n`);

  const files = readdirSync(DIR)
    .filter(f => EXTS.includes(extname(f).toLowerCase()))
    .map(f => join(DIR, f));

  if (!files.length) {
    console.log('No source files found. Nothing to do.');
    return;
  }

  let sumOld = 0, sumNew = 0, deleted = 0;
  for (const f of files) {
    try {
      const r = await processFile(f);
      sumOld += r.oldBytes;
      sumNew += r.newBytes;
      const savePct = Math.round((1 - r.newBytes / r.oldBytes) * 100);
      console.log(`${r.src.padEnd(28)} ${r.oldDim.padEnd(12)} ${fmtMB(r.oldBytes).padStart(9)}  →  ${r.dst.padEnd(28)} ${r.newDim.padEnd(12)} ${fmtKB(r.newBytes).padStart(8)}  (-${savePct}%)`);

      if (!DRY && REPLACE) {
        unlinkSync(f);
        deleted++;
      }
    } catch (e) {
      console.error(`ERR ${basename(f)}: ${e.message}`);
    }
  }

  console.log('\n─── SUMMARY ───');
  console.log(`Files:  ${files.length}`);
  console.log(`Total:  ${fmtMB(sumOld)}  →  ${fmtMB(sumNew)}  (saved ${fmtMB(sumOld - sumNew)}, -${Math.round((1 - sumNew / sumOld) * 100)}%)`);
  if (!DRY) console.log(`Wrote:  ${files.length} .webp file(s)${REPLACE ? `, deleted ${deleted} original(s)` : ''}`);
  if (DRY)  console.log(`(dry-run — nothing written)`);
}

main().catch(e => { console.error(e); process.exit(1); });
