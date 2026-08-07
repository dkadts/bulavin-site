#!/usr/bin/env node
/**
 * Проставляет Cache-Control на все объекты в R2 buckets. Без этого CloudFlare
 * edge не кэширует файлы — каждый юзер идёт cold в origin (100-500 ms latency).
 * После этого скрипта первый хит в регионе кэширует preview на edge на год,
 * все последующие пользователи получают файл за 10-30 ms.
 *
 * Обрабатывает 2 bucket'а:
 *   - bulavin-preview     (public: preview-видео + фото/backstages в перспективе)
 *   - bulavin-wallpapers  (private: full-видео, всё равно кэшируется на edge Cloudflare
 *                          при доступе через presigned URL — latency матчится с preview)
 *
 * Механика: HeadObject → CopyObject с MetadataDirective=REPLACE + новым Cache-Control.
 * ContentType сохраняем из оригинала (иначе R2 сбросит на application/octet-stream).
 *
 * Требует env vars (положить в .env.local или экспортировать в shell):
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY
 *
 * Режимы:
 *   node scripts/r2-set-cache-headers.mjs --dry-run    — печатает план, не трогает
 *   node scripts/r2-set-cache-headers.mjs              — реально копирует с новыми метаданными
 *   node scripts/r2-set-cache-headers.mjs --bucket=bulavin-preview   — только один bucket
 */

import { S3Client, ListObjectsV2Command, HeadObjectCommand, CopyObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

/* Простой .env.local loader без dotenv-зависимости.
   Если файл есть — парсит KEY=VALUE строки, кладёт в process.env (не перезаписывает). */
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
const ONE_BUCKET = process.argv.find(a => a.startsWith('--bucket='))?.split('=')[1];

const {
  R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY,
} = process.env;

if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Missing R2 env vars. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY');
  console.error('(either export in shell OR put in .env.local at repo root)');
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

const BUCKETS = ONE_BUCKET ? [ONE_BUCKET] : ['bulavin-preview', 'bulavin-wallpapers'];
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

async function listAll(bucket) {
  const keys = [];
  let token;
  do {
    const r = await s3.send(new ListObjectsV2Command({
      Bucket: bucket,
      ContinuationToken: token,
      MaxKeys: 1000,
    }));
    for (const o of (r.Contents || [])) keys.push({ key: o.Key, size: o.Size });
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
  return keys;
}

async function updateOne(bucket, key) {
  /* HeadObject → сохранить ContentType, чтобы CopyObject с MetadataDirective=REPLACE
     не сбросил его на application/octet-stream. */
  const head = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  const contentType = head.ContentType || 'application/octet-stream';
  const oldCache = head.CacheControl || '(none)';

  if (DRY) return { key, oldCache, newCache: CACHE_CONTROL, contentType, wrote: false };

  await s3.send(new CopyObjectCommand({
    Bucket: bucket,
    Key: key,
    CopySource: `${bucket}/${encodeURIComponent(key)}`,
    MetadataDirective: 'REPLACE',
    CacheControl: CACHE_CONTROL,
    ContentType: contentType,
  }));
  return { key, oldCache, newCache: CACHE_CONTROL, contentType, wrote: true };
}

async function main() {
  console.log(`R2 Cache-Control patch — target: "${CACHE_CONTROL}"`);
  console.log(`Mode: ${DRY ? 'DRY-RUN' : 'APPLY'}`);
  console.log(`Buckets: ${BUCKETS.join(', ')}\n`);

  for (const bucket of BUCKETS) {
    console.log(`── ${bucket} ─────────────────────────────────`);
    let objs;
    try {
      objs = await listAll(bucket);
    } catch (e) {
      console.error(`  LIST ERR: ${e.message}\n`);
      continue;
    }
    console.log(`  ${objs.length} objects`);

    let updated = 0, skipped = 0, errored = 0;
    for (const { key, size } of objs) {
      try {
        const r = await updateOne(bucket, key);
        if (r.oldCache === CACHE_CONTROL) {
          skipped++;
          if (DRY) console.log(`  SKIP   ${key.padEnd(40)} (already set)`);
        } else {
          updated++;
          console.log(`  ${DRY ? 'PLAN' : 'DONE'}   ${key.padEnd(40)} ${(size/1024).toFixed(0)} KB  ct=${r.contentType.padEnd(12)}  was: ${r.oldCache}`);
        }
      } catch (e) {
        errored++;
        console.error(`  ERR    ${key}: ${e.message}`);
      }
    }
    console.log(`  Summary: ${updated} updated / ${skipped} already-set / ${errored} errors\n`);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
