#!/usr/bin/env node
/**
 * Шаг 0 из DEPLOY-PLAN.md — переименование 33 wallpaper-видео по артикулу.
 *
 * Исходная структура: 7 разных базовых директорий с кириллицей/пробелами
 * в путях и именах файлов.
 *
 * Целевая структура (зеркало R2):
 *   visual/wallpapers/preview/{id}-prv.mp4    (33 файла)
 *   visual/wallpapers/full/{id}.mp4           (33 файла)
 *
 * Режимы:
 *   node scripts/rename-wallpapers.mjs --dry-run    — печатает план, ничего не двигает
 *   node scripts/rename-wallpapers.mjs              — реальное перемещение (fs.rename)
 *
 * Идемпотентно: если target уже существует — пропускает.
 * При отсутствии source — печатает MISSING и продолжает.
 */

import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');   // c:/Users/danil/Bulavin
const DRY  = process.argv.includes('--dry-run');

// Базовые директории (относительно ROOT)
const BASE_WAVES   = 'visual/video wallpapers/video wallpapers-20260626T090514Z-3-001/video wallpapers/sunrise reflections';
const BASE_SPHERES = 'visual/video wallpapers/video wallpapers-20260626T090514Z-3-001/video wallpapers/spheres';
const BASE_ASTRO   = 'visual/video wallpapers/astro-20260701T113602Z-3-001/astro';
const BASE_SOLARIS = 'visual/video wallpapers/solaris-20260701T113530Z-3-001/solaris';
const BASE_URBAN   = 'visual/video wallpapers/urban-20260701T113544Z-3-001/urban';
const BASE_ALIEN   = 'visual/video wallpapers/alien puddle-20260703T152010Z-3-001/alien puddle';
const BASE_BUBBLES = 'visual/video wallpapers/bubbles-20260703T151953Z-3-001/bubbles';

/** @type {Array<{ id: string, prv: string, full: string }>} */
const MAP = [
  // Waves — sunrise reflections. Preview в подпапке preview/, full в корне.
  { id: 'wr01', prv: `${BASE_WAVES}/preview/ЛУП блики1 prv.mp4`,          full: `${BASE_WAVES}/ЛУП блики1.mp4` },
  { id: 'wr02', prv: `${BASE_WAVES}/preview/ЛУП блики2 prv.mp4`,          full: `${BASE_WAVES}/ЛУП блики2.mp4` },
  // ⚠ wr03 preview — без пробела перед prv (в исходнике так)
  { id: 'wr03', prv: `${BASE_WAVES}/preview/ЛУП блики3prv.mp4`,           full: `${BASE_WAVES}/ЛУП блики3.mp4` },
  { id: 'wr04', prv: `${BASE_WAVES}/preview/ЛУП блики4 prv.mp4`,          full: `${BASE_WAVES}/ЛУП блики4.mp4` },
  { id: 'wr05', prv: `${BASE_WAVES}/preview/ЛУП блики5 prv.mp4`,          full: `${BASE_WAVES}/ЛУП блики5.mp4` },
  { id: 'wr06', prv: `${BASE_WAVES}/preview/ЛУП блики6 prv.mp4`,          full: `${BASE_WAVES}/ЛУП блики6.mp4` },

  // Spheres. sp05 full = «-1» (в исходнике две версии, используется -1).
  { id: 'sp01', prv: `${BASE_SPHERES}/preview/ЛУП сфера1 prv.mp4`,        full: `${BASE_SPHERES}/ЛУП сфера1.mp4` },
  { id: 'sp03', prv: `${BASE_SPHERES}/preview/ЛУП сфера3 prv.mp4`,        full: `${BASE_SPHERES}/ЛУП сфера3.mp4` },
  { id: 'sp04', prv: `${BASE_SPHERES}/preview/ЛУП сфера4 prv.mp4`,        full: `${BASE_SPHERES}/ЛУП сфера4.mp4` },
  { id: 'sp05', prv: `${BASE_SPHERES}/preview/ЛУП сфера 5 prv.mp4`,       full: `${BASE_SPHERES}/ЛУП сфера 5-1.mp4` },
  { id: 'sp07', prv: `${BASE_SPHERES}/preview/ЛУП сфера7 prv.mp4`,        full: `${BASE_SPHERES}/ЛУП сфера7.mp4` },
  { id: 'sp08', prv: `${BASE_SPHERES}/preview/ЛУП сфера8 prv.mp4`,        full: `${BASE_SPHERES}/ЛУП сфера8.mp4` },
  { id: 'sp09', prv: `${BASE_SPHERES}/preview/ЛУП сфера 8 черная prv.mp4`, full: `${BASE_SPHERES}/ЛУП сфера 8 черная.mp4` },

  // Astro
  { id: 'at01', prv: `${BASE_ASTRO}/Aurora I prv.mp4`,     full: `${BASE_ASTRO}/Aurora I.mp4` },
  { id: 'at02', prv: `${BASE_ASTRO}/Aurora II prv.mp4`,    full: `${BASE_ASTRO}/Aurora II.mp4` },
  { id: 'at03', prv: `${BASE_ASTRO}/Moon prv.mp4`,         full: `${BASE_ASTRO}/Moon.mp4` },

  // Solaris
  { id: 'sl01', prv: `${BASE_SOLARIS}/lava I prv.mp4`,     full: `${BASE_SOLARIS}/lava I.mp4` },
  { id: 'sl02', prv: `${BASE_SOLARIS}/lava II prv.mp4`,    full: `${BASE_SOLARIS}/lava II.mp4` },
  { id: 'sl03', prv: `${BASE_SOLARIS}/solaris I prv.mp4`,  full: `${BASE_SOLARIS}/solaris I.mp4` },
  { id: 'sl04', prv: `${BASE_SOLARIS}/solaris II prv.mp4`, full: `${BASE_SOLARIS}/solaris II.mp4` },

  // Urban
  { id: 'ur01', prv: `${BASE_URBAN}/City17 prv.mp4`,       full: `${BASE_URBAN}/City17.mp4` },
  { id: 'ur02', prv: `${BASE_URBAN}/Firework prv.mp4`,     full: `${BASE_URBAN}/Firework.mp4` },
  { id: 'ur03', prv: `${BASE_URBAN}/Neon I prv.mp4`,       full: `${BASE_URBAN}/Neon I.mp4` },
  { id: 'ur04', prv: `${BASE_URBAN}/Neon II prv.mp4`,      full: `${BASE_URBAN}/Neon II.mp4` },
  { id: 'ur05', prv: `${BASE_URBAN}/Neon III prv.mp4`,     full: `${BASE_URBAN}/Neon III.mp4` },

  // Alien Puddle
  { id: 'ap01', prv: `${BASE_ALIEN}/Forest prv.mp4`,       full: `${BASE_ALIEN}/Forest.mp4` },
  { id: 'ap02', prv: `${BASE_ALIEN}/Globe prv.mp4`,        full: `${BASE_ALIEN}/Globe.mp4` },
  { id: 'ap03', prv: `${BASE_ALIEN}/Green Globe prv.mp4`,  full: `${BASE_ALIEN}/Green Globe.mp4` },
  { id: 'ap04', prv: `${BASE_ALIEN}/Pearls prv.mp4`,       full: `${BASE_ALIEN}/Pearls.mp4` },

  // Bubbles
  { id: 'bb01', prv: `${BASE_BUBBLES}/Air & Light prv.mp4`, full: `${BASE_BUBBLES}/Air & Light.mp4` },
  { id: 'bb02', prv: `${BASE_BUBBLES}/Bubble I prv.mp4`,    full: `${BASE_BUBBLES}/Bubble I.mp4` },
  { id: 'bb03', prv: `${BASE_BUBBLES}/Bubble II prv.mp4`,   full: `${BASE_BUBBLES}/Bubble II.mp4` },
  { id: 'bb04', prv: `${BASE_BUBBLES}/Gloss prv.mp4`,       full: `${BASE_BUBBLES}/Gloss.mp4` },
];

const DEST_PRV  = 'visual/wallpapers/preview';
const DEST_FULL = 'visual/wallpapers/full';

const stats = { moved: 0, skipped: 0, missing: 0 };

function ensureDir(rel) {
  const abs = join(ROOT, rel);
  if (!DRY && !existsSync(abs)) mkdirSync(abs, { recursive: true });
}

function move(oldRel, newRel, label) {
  const oldAbs = join(ROOT, oldRel);
  const newAbs = join(ROOT, newRel);

  // Target already exists → already renamed, skip
  if (existsSync(newAbs)) {
    console.log(`SKIP  [${label}]  target exists: ${newRel}`);
    stats.skipped++;
    return;
  }

  if (!existsSync(oldAbs)) {
    console.log(`MISS  [${label}]  source not found: ${oldRel}`);
    stats.missing++;
    return;
  }

  const size = statSync(oldAbs).size;
  const sizeMB = (size / 1024 / 1024).toFixed(1);
  console.log(`MOVE  [${label}]  ${oldRel}  →  ${newRel}  (${sizeMB} MB)`);

  if (!DRY) renameSync(oldAbs, newAbs);
  stats.moved++;
}

console.log(`\n${DRY ? '[DRY RUN]' : '[LIVE]'}  Root: ${ROOT}`);
console.log(`         Target: ${DEST_PRV} + ${DEST_FULL}\n`);

ensureDir(DEST_PRV);
ensureDir(DEST_FULL);

for (const { id, prv, full } of MAP) {
  move(prv,  `${DEST_PRV}/${id}-prv.mp4`, id);
  move(full, `${DEST_FULL}/${id}.mp4`,    id);
}

console.log(`\n─── Summary ───`);
console.log(`  ${DRY ? 'Would move' : 'Moved'}: ${stats.moved}`);
console.log(`  Skipped (target exists): ${stats.skipped}`);
console.log(`  Missing (source not found): ${stats.missing}`);
console.log(`  Total items: ${MAP.length} × 2 = ${MAP.length * 2} files`);

process.exit(stats.missing > 0 ? 1 : 0);
