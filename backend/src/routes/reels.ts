import { Hono } from 'hono';
import { CreateReelSchema, CreateCommentSchema } from '@alix/shared';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const reelRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Get Reels feed (Vertical short-video feed with pagination)
 */
reelRoutes.get('/', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user');
  const db = c.env.DB;
  const cursor = c.req.query('cursor');
  const limit = Math.min(parseInt(c.req.query('limit') || '10', 10), 20);

  let query = `
    SELECT r.id, r.user_id, r.video_url, r.thumbnail_url, r.caption, r.audio_track_id,
           r.views_count, r.likes_count, r.comments_count, r.saves_count, r.created_at,
           u.username, u.full_name, u.avatar_url, u.is_verified,
           a.title as audio_title, a.artist as audio_artist
    FROM reels r
    JOIN users u ON r.user_id = u.id
    LEFT JOIN audio_tracks a ON r.audio_track_id = a.id
    WHERE u.is_active = 1
  `;
  const params: any[] = [];

  if (cursor) {
    query += ` AND r.created_at < ?`;
    params.push(cursor);
  }

  query += ` ORDER BY r.created_at DESC LIMIT ?`;
  params.push(limit + 1);

  const raw = await db.prepare(query).bind(...params).all<any>();
  const hasMore = raw.results.length > limit;
  const items = hasMore ? raw.results.slice(0, limit) : raw.results;
  const nextCursor = items.length > 0 ? items[items.length - 1].created_at : null;

  const populated = await Promise.all(
    items.map(async (row) => {
      let isLiked = false;
      let isSaved = false;

      if (currentUser) {
        const likeCheck = await db.prepare('SELECT 1 FROM reel_likes WHERE reel_id = ? AND user_id = ?').bind(row.id, currentUser.id).first();
        isLiked = Boolean(likeCheck);

        const saveCheck = await db.prepare('SELECT 1 FROM reel_saves WHERE reel_id = ? AND user_id = ?').bind(row.id, currentUser.id).first();
        isSaved = Boolean(saveCheck);
      }

      return {
        id: row.id,
        user_id: row.user_id,
        video_url: row.video_url,
        thumbnail_url: row.thumbnail_url,
        caption: row.caption,
        views_count: row.views_count,
        likes_count: row.likes_count,
        comments_count: row.comments_count,
        saves_count: row.saves_count,
        created_at: row.created_at,
        is_liked: isLiked,
        is_saved: isSaved,
        user: {
          id: row.user_id,
          username: row.username,
          full_name: row.full_name,
          avatar_url: row.avatar_url,
          is_verified: Boolean(row.is_verified),
        },
        audio_track: row.audio_title ? { id: row.audio_track_id, title: row.audio_title, artist: row.audio_artist } : null,
      };
    })
  );

  return c.json({
    success: true,
    data: populated,
    next_cursor: hasMore ? nextCursor : null,
    has_more: hasMore,
  });
});

/**
 * Create a new Reel
 */
reelRoutes.post('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateReelSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid reel payload' }, 400);
  }

  const { video_url, thumbnail_url, caption, audio_track_id, hashtags } = parseResult.data;
  const db = c.env.DB;
  const reelId = `rel_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO reels (id, user_id, video_url, thumbnail_url, caption, audio_track_id, views_count, likes_count, comments_count, saves_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?)`
    )
    .bind(reelId, currentUser.id, video_url, thumbnail_url, caption || null, audio_track_id || null, now, now)
    .run();

  return c.json({
    success: true,
    data: { id: reelId },
    message: 'Reel published successfully',
  });
});

/**
 * Toggle like Reel
 */
reelRoutes.post('/:reelId/like', authMiddleware, async (c) => {
  const reelId = c.req.param('reelId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const existing = await db.prepare('SELECT 1 FROM reel_likes WHERE reel_id = ? AND user_id = ?').bind(reelId, currentUser.id).first();

  if (existing) {
    await db.prepare('DELETE FROM reel_likes WHERE reel_id = ? AND user_id = ?').bind(reelId, currentUser.id).run();
    await db.prepare('UPDATE reels SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').bind(reelId).run();
    return c.json({ success: true, is_liked: false });
  } else {
    await db.prepare('INSERT INTO reel_likes (reel_id, user_id) VALUES (?, ?)').bind(reelId, currentUser.id).run();
    await db.prepare('UPDATE reels SET likes_count = likes_count + 1 WHERE id = ?').bind(reelId).run();

    const reel = await db.prepare('SELECT user_id FROM reels WHERE id = ?').bind(reelId).first<any>();
    if (reel && reel.user_id !== currentUser.id) {
      await db
        .prepare('INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, "post_like", ?, "reel", "liked your reel.")')
        .bind(crypto.randomUUID(), reel.user_id, currentUser.id, reelId)
        .run();
    }

    return c.json({ success: true, is_liked: true });
  }
});

/**
 * Toggle save Reel
 */
reelRoutes.post('/:reelId/save', authMiddleware, async (c) => {
  const reelId = c.req.param('reelId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const existing = await db.prepare('SELECT 1 FROM reel_saves WHERE reel_id = ? AND user_id = ?').bind(reelId, currentUser.id).first();

  if (existing) {
    await db.prepare('DELETE FROM reel_saves WHERE reel_id = ? AND user_id = ?').bind(reelId, currentUser.id).run();
    await db.prepare('UPDATE reels SET saves_count = MAX(0, saves_count - 1) WHERE id = ?').bind(reelId).run();
    return c.json({ success: true, is_saved: false });
  } else {
    await db.prepare('INSERT INTO reel_saves (reel_id, user_id) VALUES (?, ?)').bind(reelId, currentUser.id).run();
    await db.prepare('UPDATE reels SET saves_count = saves_count + 1 WHERE id = ?').bind(reelId).run();
    return c.json({ success: true, is_saved: true });
  }
});

/**
 * Get comments for a Reel
 */
reelRoutes.get('/:reelId/comments', optionalAuthMiddleware, async (c) => {
  const reelId = c.req.param('reelId');
  const db = c.env.DB;

  const comments = await db
    .prepare(
      `SELECT rc.id, rc.reel_id, rc.user_id, rc.content, rc.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM reel_comments rc
       JOIN users u ON rc.user_id = u.id
       WHERE rc.reel_id = ?
       ORDER BY rc.created_at ASC`
    )
    .bind(reelId)
    .all<any>();

  const formatted = comments.results.map((r) => ({
    id: r.id,
    reel_id: r.reel_id,
    user_id: r.user_id,
    content: r.content,
    created_at: r.created_at,
    user: {
      id: r.user_id,
      username: r.username,
      full_name: r.full_name,
      avatar_url: r.avatar_url,
      is_verified: Boolean(r.is_verified),
    },
  }));

  return c.json({ success: true, data: formatted });
});

/**
 * Post comment on Reel
 */
reelRoutes.post('/:reelId/comments', authMiddleware, async (c) => {
  const reelId = c.req.param('reelId');
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateCommentSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid comment' }, 400);
  }

  const db = c.env.DB;
  const commentId = `rc_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare('INSERT INTO reel_comments (id, reel_id, user_id, content, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(commentId, reelId, currentUser.id, parseResult.data.content, now)
    .run();

  await db.prepare('UPDATE reels SET comments_count = comments_count + 1 WHERE id = ?').bind(reelId).run();

  return c.json({
    success: true,
    data: {
      id: commentId,
      reel_id: reelId,
      user_id: currentUser.id,
      content: parseResult.data.content,
      created_at: now,
      user: {
        id: currentUser.id,
        username: currentUser.username,
        full_name: currentUser.full_name,
        avatar_url: currentUser.avatar_url,
        is_verified: currentUser.is_verified,
      },
    },
  });
});
