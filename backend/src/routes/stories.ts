import { Hono } from 'hono';
import { CreateStorySchema } from '@alix/shared';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const storyRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Get active stories grouped by user (feed stories tray)
 */
storyRoutes.get('/', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user');
  const db = c.env.DB;

  // Active stories within 24 hours
  const activeStories = await db
    .prepare(
      `SELECT s.id, s.user_id, s.media_url, s.media_type, s.caption, s.text_content, s.background_color,
              s.stickers_json, s.audio_track_id, s.views_count, s.expires_at, s.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified,
              a.title as audio_title, a.artist as audio_artist
       FROM stories s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN audio_tracks a ON s.audio_track_id = a.id
       WHERE s.expires_at > datetime('now') AND u.is_active = 1
       ORDER BY s.created_at ASC`
    )
    .all<any>();

  // Group stories by user
  const groupedByUser = new Map<string, any>();

  for (const s of activeStories.results) {
    let isViewed = false;
    if (currentUser) {
      const viewCheck = await db
        .prepare('SELECT 1 FROM story_views WHERE story_id = ? AND viewer_id = ?')
        .bind(s.id, currentUser.id)
        .first();
      isViewed = Boolean(viewCheck);
    }

    const storyItem = {
      id: s.id,
      user_id: s.user_id,
      media_url: s.media_url,
      media_type: s.media_type,
      caption: s.caption,
      text_content: s.text_content,
      background_color: s.background_color,
      stickers_json: s.stickers_json,
      audio_track_id: s.audio_track_id,
      audio_track: s.audio_title ? { title: s.audio_title, artist: s.audio_artist } : null,
      views_count: s.views_count,
      expires_at: s.expires_at,
      created_at: s.created_at,
      is_viewed: isViewed,
    };

    if (!groupedByUser.has(s.user_id)) {
      groupedByUser.set(s.user_id, {
        user: {
          id: s.user_id,
          username: s.username,
          full_name: s.full_name,
          avatar_url: s.avatar_url,
          is_verified: Boolean(s.is_verified),
        },
        has_unseen: !isViewed,
        stories: [storyItem],
      });
    } else {
      const group = groupedByUser.get(s.user_id);
      group.stories.push(storyItem);
      if (!isViewed) {
        group.has_unseen = true;
      }
    }
  }

  // Sort groups: current user first if any, then unseen stories, then seen
  const groupsList = Array.from(groupedByUser.values()).sort((a, b) => {
    if (currentUser && a.user.id === currentUser.id) return -1;
    if (currentUser && b.user.id === currentUser.id) return 1;
    if (a.has_unseen && !b.has_unseen) return -1;
    if (!a.has_unseen && b.has_unseen) return 1;
    return 0;
  });

  return c.json({ success: true, data: groupsList });
});

/**
 * Create a new story (24-hour expiration)
 */
storyRoutes.post('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateStorySchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid story payload' }, 400);
  }

  const { media_url, media_type, caption, text_content, background_color, stickers_json, audio_track_id } = parseResult.data;
  const db = c.env.DB;
  const storyId = `str_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO stories (id, user_id, media_url, media_type, caption, text_content, background_color, stickers_json, audio_track_id, views_count, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .bind(
      storyId,
      currentUser.id,
      media_url,
      media_type,
      caption || null,
      text_content || null,
      background_color || null,
      stickers_json || null,
      audio_track_id || null,
      expiresAt,
      now.toISOString()
    )
    .run();

  return c.json({
    success: true,
    data: { id: storyId, expires_at: expiresAt },
    message: 'Story published successfully',
  });
});

/**
 * Mark story as viewed
 */
storyRoutes.post('/:storyId/view', authMiddleware, async (c) => {
  const storyId = c.req.param('storyId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const existing = await db.prepare('SELECT 1 FROM story_views WHERE story_id = ? AND viewer_id = ?').bind(storyId, currentUser.id).first();

  if (!existing) {
    await db.prepare('INSERT INTO story_views (story_id, viewer_id) VALUES (?, ?)').bind(storyId, currentUser.id).run();
    await db.prepare('UPDATE stories SET views_count = views_count + 1 WHERE id = ?').bind(storyId).run();
  }

  return c.json({ success: true });
});

/**
 * Send reaction to a story
 */
storyRoutes.post('/:storyId/react', authMiddleware, async (c) => {
  const storyId = c.req.param('storyId');
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const reactionType = body.reaction_type || '🔥';
  const db = c.env.DB;

  const story = await db.prepare('SELECT user_id FROM stories WHERE id = ?').bind(storyId).first<any>();
  if (!story) {
    return c.json({ success: false, error: 'Story not found' }, 404);
  }

  const reactionId = `sr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await db.prepare('INSERT INTO story_reactions (id, story_id, user_id, reaction_type) VALUES (?, ?, ?, ?)').bind(reactionId, storyId, currentUser.id, reactionType).run();

  if (story.user_id !== currentUser.id) {
    await db
      .prepare('INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, "story_reaction", ?, "story", ?)')
      .bind(crypto.randomUUID(), story.user_id, currentUser.id, storyId, `reacted ${reactionType} to your story.`)
      .run();
  }

  return c.json({ success: true, message: 'Story reaction sent' });
});

/**
 * Delete story
 */
storyRoutes.delete('/:storyId', authMiddleware, async (c) => {
  const storyId = c.req.param('storyId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const story = await db.prepare('SELECT user_id FROM stories WHERE id = ?').bind(storyId).first<any>();
  if (!story) {
    return c.json({ success: false, error: 'Story not found' }, 404);
  }

  if (story.user_id !== currentUser.id && currentUser.role !== 'admin' && currentUser.role !== 'moderator') {
    return c.json({ success: false, error: 'Unauthorized to delete this story' }, 403);
  }

  await db.prepare('DELETE FROM stories WHERE id = ?').bind(storyId).run();

  return c.json({ success: true, message: 'Story deleted' });
});
