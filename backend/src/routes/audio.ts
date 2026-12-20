import { Hono } from 'hono';
import crypto from 'node:crypto';
import { optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const audioRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * List licensed audio tracks available for Stories and Reels
 */
audioRoutes.get('/', optionalAuthMiddleware, async (c) => {
  const db = c.env.DB;
  const search = c.req.query('q');

  let query = `
    SELECT id, title, artist, album, cover_url, audio_url, duration_seconds, license_type, permitted_usage, is_verified_license
    FROM audio_tracks
    WHERE is_verified_license = 1
  `;
  const params: any[] = [];

  if (search) {
    query += ` AND (LOWER(title) LIKE ? OR LOWER(artist) LIKE ?)`;
    params.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
  }

  query += ` ORDER BY title ASC LIMIT 30`;

  const tracks = await db.prepare(query).bind(...params).all<any>();

  return c.json({
    success: true,
    data: tracks.results.map((t) => ({ ...t, is_verified_license: Boolean(t.is_verified_license) })),
  });
});

/** Get track details */
audioRoutes.get('/:id', optionalAuthMiddleware, async (c) => {
  const id = c.req.param('id');
  const db = c.env.DB;

  const track = await db
    .prepare('SELECT id, title, artist, album, cover_url, audio_url, duration_seconds, license_type, permitted_usage, is_verified_license FROM audio_tracks WHERE id = ?')
    .bind(id)
    .first<any>();

  if (!track) {
    return c.json({ success: false, error: 'Audio track not found' }, 404);
  }

  return c.json({
    success: true,
    data: { ...track, is_verified_license: Boolean(track.is_verified_license) },
  });
});

/**
 * Audio upload (voice messages, shared audio files, chat wallpapers)
 * Returns a presigned PUT contract; the browser PUTs the bytes directly.
 */
audioRoutes.post('/upload', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const { purpose, fileName, contentType, conversationId, caption } = await c.req.json().catch(() => ({}));

  const validPurposes = ['voice', 'audio', 'wallpaper', 'chat_wallpaper', 'post', 'reel', 'story'];
  if (!purpose || !validPurposes.includes(purpose)) {
    return c.json({ success: false, error: 'Invalid or missing purpose' }, 400);
  }

  const ACCEPTED_AUDIO_TYPES = [
    'audio/mpeg', 'audio/mp3', 'audio/m4a', 'audio/aac', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/x-wav',
    'audio/mp4', 'audio/opus', 'audio/x-m4a', 'audio/amr', 'audio/3gpp',
  ];
  const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic'];
  const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

  const isAudio = Boolean(contentType) && ACCEPTED_AUDIO_TYPES.includes(contentType);
  const isImage = Boolean(contentType) && ACCEPTED_IMAGE_TYPES.includes(contentType);
  const isVideo = Boolean(contentType) && ACCEPTED_VIDEO_TYPES.includes(contentType);
  const isWallpaper = purpose === 'wallpaper' || purpose === 'chat_wallpaper';

  if (!isAudio && !isImage && !isVideo && !isWallpaper) {
    return c.json({ success: false, error: 'Unsupported file type' }, 400);
  }

  const safeName = (fileName || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext = safeName.split('.').pop()?.toLowerCase() || '';
  const bucket = purpose === 'wallpaper' || purpose === 'chat_wallpaper' ? 'alix-chat-wallpapers' : 'alix-audio';
  const key = `${purpose}/${crypto.randomUUID()}${ext ? '.' + ext : ''}`;

  const expiresIn = 15 * 60;
  const mime = isAudio
    ? 'audio/mpeg'
    : isImage
      ? 'image/jpeg'
      : isVideo
        ? 'video/mp4'
        : 'application/octet-stream';

  return c.json({
    success: true,
    data: {
      key,
      bucket,
      url: '/api/audio/upload/complete',
      method: 'PUT',
      expiresIn,
      headers: { 'Content-Type': mime },
      file: { name: safeName, type: mime },
    },
  });
});

/** Complete an S3/R2 PUT upload and record the file metadata */
audioRoutes.post('/upload/complete', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const { key, bucket, mimeType, size: fileSize, purpose } = await c.req.json().catch(() => ({}));

  if (!key || !bucket) {
    return c.json({ success: false, error: 'Missing key or bucket' }, 400);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.prepare(
    `INSERT INTO audio_attachments (id, user_id, key, bucket, mime_type, size_bytes, purpose, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, currentUser.id, key, bucket, mimeType, fileSize, purpose, now, now).run();

  return c.json({
    success: true,
    data: {
      id,
      key,
      bucket,
      mimeType,
      size: fileSize,
      url: `https://${bucket}.r2.cloudflarestorage.com/${key}`,
      createdAt: now,
    },
  });
});
