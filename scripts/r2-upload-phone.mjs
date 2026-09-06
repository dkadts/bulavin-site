#!/usr/bin/env node
/**
 * Заливает файлы из visual/-phone/ в публичный bucket bulavin-preview.
 * Ключ = имя файла (например, wr01-phone.mp4).
 * Cache-Control: public, immutable, 1 год — как у preview.
 */
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function loadDotEnv() {
  const p = join(ROOT, '.env.local');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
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

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Missing R2 env vars');
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

const BUCKET = 'bulavin-preview';
const SRC_DIR = join(ROOT, 'visual', '-phone');
const CACHE = 'public, max-age=31536000, immutable';

async function exists(key) {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch (e) {
    if (e.$metadata?.httpStatusCode === 404 || e.name === 'NotFound') return false;
    throw e;
  }
}

async function main() {
  if (!existsSync(SRC_DIR)) { console.error(`No source dir: ${SRC_DIR}`); process.exit(1); }
  const files = readdirSync(SRC_DIR).filter(f => f.endsWith('.mp4')).sort();
  console.log(`Found ${files.length} .mp4 files in ${SRC_DIR}`);
  console.log(`Target: s3://${BUCKET}/<file>\n`);

  let uploaded = 0, skipped = 0, errored = 0;
  for (const f of files) {
    const key = f;
    const path = join(SRC_DIR, f);
    const size = statSync(path).size;
    const sizeMB = (size / 1024 / 1024).toFixed(2);
    try {
      if (await exists(key)) {
        console.log(`  SKIP  ${key} (${sizeMB} MB) — already exists`);
        skipped++;
        continue;
      }
      const body = readFileSync(path);
      await s3.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: body,
        ContentType: 'video/mp4',
        CacheControl: CACHE,
      }));
      console.log(`  UP    ${key} (${sizeMB} MB)`);
      uploaded++;
    } catch (e) {
      console.error(`  ERR   ${key}: ${e.message}`);
      errored++;
    }
  }
  console.log(`\nDone. uploaded=${uploaded} skipped=${skipped} errored=${errored}`);
}

main().catch(e => { console.error(e); process.exit(1); });
