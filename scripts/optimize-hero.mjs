#!/usr/bin/env node
/**
 * Готовит уменьшенные версии hero-фото для главной страницы. Print-shop
 * использует полноразмерные оригиналы (2560px) с prefix `prints/` — их не трогаем.
 * Hero-carousel на index.html использует те же файлы, но там достаточно 1920px
 * (viewport 1920×1080 desktop, 1080×… mobile). Уменьшенные версии кладём в
 * тот же bucket под prefix `hero/`.
 *
 * Список hero-файлов hardcoded — синхронизирован с index.html:64-82.
 *
 * Пайплайн: R2 GET → sharp resize (1920 max side, quality 78 WebP) → R2 PUT под hero/
 *
 * Ускорение: hero total 7.5 MB → ~1.5 MB (-80%). Первый слайд 1.85 MB → ~250 KB.
 *
 * Режимы:
 *   node scripts/optimize-hero.mjs --dry-run    — только измерит и покажет план
 *   node scripts/optimize-hero.mjs              — реально ресайзит и заливает в R2
 *
 * После апплая — обновить URLs в site/index.html с prints/ на hero/.
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function loadDotEnv() {
  const p = join(ROOT, '.env.local');
  if (!existsSync(p)) return;
  const raw = readFileSync(p, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
  }
}
loadDotEnv();

const DRY = process.argv.includes('--dry-run');
const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
} = process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Missing R2 env vars.');
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = 'bulavin-preview';
const R2_PUBLIC = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/';

/* Список hero-файлов из index.html (по одному на слайд). */
const HERO_FILES = [
  'swamp_01_guardian.webp',
  'puddle_08_alien_world.webp',
  'com_01_grandad_s_kitchen.webp',
  'mn_01_wildfire.webp',
  'portrait_02_white_night.webp',
  'north_01_visitor.webp',
  'nor_01_ring.webp',
];

const MAX_SIDE = 1920;
const QUALITY  = 78;

async function processOne(filename) {
  const srcUrl = R2_PUBLIC + 'prints/' + filename;
  const dstKey = 'hero/' + filename;

  /* Download original */
  const r = await fetch(srcUrl);
  if (!r.ok) throw new Error(`GET ${srcUrl} → ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());

  /* Resize */
  const meta = await sharp(buf).metadata();
  const maxDim = Math.max(meta.width, meta.height);
  let pipeline = sharp(buf).rotate();
  if (maxDim > MAX_SIDE) {
    pipeline = pipeline.resize({
      width:  meta.width >= meta.height ? MAX_SIDE : null,
      height: meta.height >  meta.width ? MAX_SIDE : null,
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  const outBuf = await pipeline.webp({ quality: QUALITY }).toBuffer();

  const result = {
    file: filename,
    oldSize: buf.length,
    newSize: outBuf.length,
    oldDim: `${meta.width}×${meta.height}`,
    wrote: false,
  };

  if (DRY) return result;

  await s3.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: dstKey,
    Body: outBuf,
    ContentType: 'image/webp',
    CacheControl: 'public, max-age=31536000, immutable',
  }));
  result.wrote = true;
  return result;
}

async function main() {
  console.log(`Hero optimize — bucket ${BUCKET}, target prefix hero/`);
  console.log(`Params: max side ${MAX_SIDE}px, WebP quality ${QUALITY}`);
  console.log(`Mode: ${DRY ? 'DRY-RUN' : 'APPLY (upload)'}\n`);

  let sumOld = 0, sumNew = 0;
  for (const f of HERO_FILES) {
    try {
      const r = await processOne(f);
      sumOld += r.oldSize;
      sumNew += r.newSize;
      const pct = Math.round((1 - r.newSize / r.oldSize) * 100);
      console.log(`  ${f.padEnd(35)} ${r.oldDim.padEnd(11)} ${(r.oldSize/1024).toFixed(0).padStart(5)} KB  →  hero/${f.padEnd(30)} ${(r.newSize/1024).toFixed(0).padStart(5)} KB  (-${pct}%) ${r.wrote ? '✓' : ''}`);
    } catch (e) {
      console.error(`  ERR ${f}: ${e.message}`);
    }
  }
  console.log(`\n─── SUMMARY ───`);
  console.log(`Total: ${(sumOld/1024/1024).toFixed(2)} MB → ${(sumOld ? (sumNew/1024/1024).toFixed(2) : 0)} MB (saved ${((sumOld-sumNew)/1024/1024).toFixed(2)} MB, -${Math.round((1-sumNew/sumOld)*100)}%)`);
  if (DRY) console.log(`(dry-run — nothing uploaded)`);
}

main().catch(e => { console.error(e); process.exit(1); });
