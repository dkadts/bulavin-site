const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { createClient } = require('@supabase/supabase-js');
const { TITLES, isFreeWallpaper, r2Path } = require('./catalog');

const s3 = new S3Client({
  region: 'auto',
  endpoint: 'https://' + process.env.R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

let supabase;

async function recordFreeDownload(id) {
  try {
    supabase ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.from('free_wallpaper_downloads')
      .insert({ wallpaper_id: id })
      .abortSignal(AbortSignal.timeout(1500));
    if (error) console.warn('[download-wallpaper] tracking failed', error.code || 'request_failed');
  } catch (error) {
    console.warn('[download-wallpaper] tracking failed', error.name);
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const id = req.query?.id;
  if (typeof id !== 'string' || !isFreeWallpaper(id)) return res.status(404).end();

  try {
    const url = await getSignedUrl(s3, new GetObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME || 'bulavin-wallpapers',
      Key: r2Path(id),
      ResponseContentDisposition: 'attachment; filename="' + TITLES[id] + '.mp4"',
    }), { expiresIn: 300 });
    await recordFreeDownload(id);
    return res.redirect(302, url);
  } catch (error) {
    console.error('[download-wallpaper]', error.name);
    return res.status(500).send('Download unavailable. Please try again.');
  }
};
