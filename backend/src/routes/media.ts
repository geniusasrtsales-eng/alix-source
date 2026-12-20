import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const mediaRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/opus',
  'audio/3gpp',
  'audio/amr',
]);

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

/**
 * Upload media file to R2 (MEDIA_BUCKET).
 * Local development supplies a filesystem-backed MEDIA_BUCKET shim from local-server.ts,
 * so this route has no Node-only imports and can run unchanged on Workers.
 */
mediaRoutes.post('/upload', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.parseBody();
  const file = body['file'];

  if (!file || typeof file === 'string') {
    return c.json({ success: false, error: 'No valid file provided' }, 400);
  }

  const uploadFile = file as File;
  if (!ALLOWED_MIME_TYPES.has(uploadFile.type)) {
    return c.json({ success: false, error: `Unsupported media format: ${uploadFile.type}` }, 400);
  }

  if (uploadFile.size > MAX_FILE_SIZE) {
    return c.json({ success: false, error: {
      code: 'FILE_TOO_LARGE',
      message: 'File size exceeds maximum 100MB limit',
      help: 'Use the video trimmer to select a shorter clip'
    } }, 400);
  }

  const arrayBuffer = await uploadFile.arrayBuffer();
  const kind = uploadFile.type.startsWith('video')
    ? 'videos'
    : uploadFile.type.startsWith('audio')
      ? 'audio'
      : 'images';
  const fallbackExt = kind === 'videos' ? 'mp4' : kind === 'audio' ? 'webm' : 'jpg';
  const ext = uploadFile.name.split('.').pop() || fallbackExt;
  const filename = `${crypto.randomUUID().replace(/-/g, '')}.${ext}`;
  const key = `users/${currentUser.id}/${kind}/${filename}`;

  const db = c.env.DB;
  const now = new Date().toISOString();

  await c.env.MEDIA_BUCKET.put(key, arrayBuffer, {
    httpMetadata: { contentType: uploadFile.type },
  });

  // Record asset in D1
  const assetId = `ast_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await db
    .prepare('INSERT INTO media_assets (id, user_id, r2_key, file_name, mime_type, file_size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(assetId, currentUser.id, key, uploadFile.name, uploadFile.type, uploadFile.size, now)
    .run();

  return c.json({
    success: true,
    data: {
      url: `/api/media/${key}`,
      key,
      file_name: uploadFile.name,
      mime_type: uploadFile.type,
      size_bytes: uploadFile.size,
    },
    message: 'Media uploaded successfully',
  });
});

/**
 * Serve media from R2 with HTTP Range support (audio seeking / video streaming).
 */
mediaRoutes.get('/:type/:subpath/*', async (c) => {
  const fullPath = c.req.path.replace(/^\/api\/media\//, '');
  const rangeHeader = c.req.header('range');

  const object = await c.env.MEDIA_BUCKET.get(fullPath, {
    range: rangeHeader ? parseRange(rangeHeader) : undefined,
  });

  if (!object) {
    return c.text('Media not found', 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('accept-ranges', 'bytes');

  if (rangeHeader && object.range && 'offset' in object.range) {
    const r = object.range as { offset: number; length?: number };
    const len = r.length || object.size - r.offset;
    headers.set('content-range', `bytes ${r.offset}-${r.offset + len - 1}/${object.size}`);
    return new Response(object.body as any, { status: 206, headers });
  }

  return new Response(object.body as any, { headers });
});

function parseRange(rangeHeader: string): { offset: number; length: number } | undefined {
  const match = rangeHeader.match(/bytes=(\d+)-(\d+)?/);
  if (!match) return undefined;

  const offset = parseInt(match[1], 10);
  if (Number.isNaN(offset)) return undefined;

  if (match[2]) {
    const end = parseInt(match[2], 10);
    return { offset, length: Math.max(0, end - offset + 1) };
  }

  return { offset, length: 1024 * 1024 };
}
