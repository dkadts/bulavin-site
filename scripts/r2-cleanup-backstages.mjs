#!/usr/bin/env node
/**
 * Удаляет старые оригинальные backstages из R2 bulavin-preview (префикс backstages/).
 * После оптимизации в WebP через scripts/optimize-backstages.mjs новые файлы деплоятся
 * через Vercel (site/data/backstages/*.webp). Оригинальные PNG/JPG в R2 больше не
 * используются продакшн-сайтом и занимают ~30 MB storage.
 *
 * Режимы:
 *   node scripts/r2-cleanup-backstages.mjs --dry-run    — печатает план удаления
 *   node scripts/r2-cleanup-backstages.mjs              — реально удаляет
 */

import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
const PREFIX = 'backstages/';

async function main() {
  console.log(`R2 cleanup — bucket ${BUCKET}, prefix "${PREFIX}"`);
  console.log(`Mode: ${DRY ? 'DRY-RUN' : 'DELETE'}\n`);

  const keys = [];
  let token;
  do {
    const r = await s3.send(new ListObjectsV2Command({
      Bucket: BUCKET,
      Prefix: PREFIX,
      ContinuationToken: token,
    }));
    for (const o of (r.Contents || [])) keys.push({ key: o.Key, size: o.Size });
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);

  if (!keys.length) {
    console.log('Nothing to delete.');
    return;
  }

  let total = 0;
  for (const { key, size } of keys) {
    total += size;
    console.log(`  ${DRY ? 'PLAN' : 'DEL '}   ${key.padEnd(45)} ${(size/1024/1024).toFixed(2).padStart(7)} MB`);
  }
  console.log(`\nTotal: ${keys.length} objects, ${(total/1024/1024).toFixed(2)} MB`);

  if (DRY) { console.log('(dry-run — nothing deleted)'); return; }

  /* DeleteObjects supports up to 1000 keys per call — chunk if needed */
  const chunkSize = 1000;
  let deleted = 0;
  for (let i = 0; i < keys.length; i += chunkSize) {
    const batch = keys.slice(i, i + chunkSize);
    const r = await s3.send(new DeleteObjectsCommand({
      Bucket: BUCKET,
      Delete: { Objects: batch.map(k => ({ Key: k.key })) },
    }));
    deleted += (r.Deleted || []).length;
    if (r.Errors && r.Errors.length) {
      for (const e of r.Errors) console.error(`  ERR ${e.Key}: ${e.Code} ${e.Message}`);
    }
  }
  console.log(`\nDeleted: ${deleted} / ${keys.length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
