import { Hono } from 'hono';
import { CreatePostSchema, CreateCommentSchema } from '@alix/shared';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const postRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Get personalized feed (Hybrid feed with cursor-based pagination)
 */
postRoutes.get('/feed', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user');
  const db = c.env.DB;
  const cursor = c.req.query('cursor');
  const limit = Math.min(parseInt(c.req.query('limit') || '15', 10), 30);

  let query = `
    SELECT p.id, p.user_id, p.caption, p.location, p.visibility, p.likes_count, p.comments_count, p.created_at, p.updated_at,
           u.username, u.full_name, u.avatar_url, u.is_verified
    FROM posts p
    JOIN users u ON p.user_id = u.id
    WHERE p.is_deleted = 0 AND u.is_active = 1
  `;
  const params: any[] = [];

  // Exclude blocked or muted users if user is authenticated
  if (currentUser) {
    query += ` AND p.user_id NOT IN (SELECT blocked_id FROM blocked_users WHERE blocker_id = ?)`;
    query += ` AND p.user_id NOT IN (SELECT muted_id FROM muted_users WHERE muter_id = ?)`;
    params.push(currentUser.id, currentUser.id);
  }

  if (cursor) {
    query += ` AND p.created_at < ?`;
    params.push(cursor);
  }

  // Hybrid ordering: if user follows accounts, show recent posts from them and general high-engagement posts
  query += ` ORDER BY p.created_at DESC LIMIT ?`;
  params.push(limit + 1);

  const rawPosts = await db.prepare(query).bind(...params).all<any>();
  const hasMore = rawPosts.results.length > limit;
  const items = hasMore ? rawPosts.results.slice(0, limit) : rawPosts.results;
  const nextCursor = items.length > 0 ? items[items.length - 1].created_at : null;

  // Hydrate each post with media, is_liked, is_saved
  const populated = await Promise.all(
    items.map(async (row) => {
      // Get media
      const mediaList = await db
        .prepare('SELECT id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, order_index FROM post_media WHERE post_id = ? ORDER BY order_index ASC')
        .bind(row.id)
        .all<any>();

      let isLiked = false;
      let isSaved = false;

      if (currentUser) {
        const likeCheck = await db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').bind(row.id, currentUser.id).first();
        isLiked = Boolean(likeCheck);

        const saveCheck = await db.prepare('SELECT 1 FROM saved_posts WHERE post_id = ? AND user_id = ?').bind(row.id, currentUser.id).first();
        isSaved = Boolean(saveCheck);
      }

      return {
        id: row.id,
        user_id: row.user_id,
        caption: row.caption,
        location: row.location,
        visibility: row.visibility,
        likes_count: row.likes_count,
        comments_count: row.comments_count,
        created_at: row.created_at,
        updated_at: row.updated_at,
        is_liked: isLiked,
        is_saved: isSaved,
        user: {
          id: row.user_id,
          username: row.username,
          full_name: row.full_name,
          avatar_url: row.avatar_url,
          is_verified: Boolean(row.is_verified),
        },
        media: mediaList.results,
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
 * Create a new post
 */
postRoutes.post('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreatePostSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid post payload' }, 400);
  }

  const { caption, location, visibility, media, hashtags } = parseResult.data;
  const db = c.env.DB;
  const postId = `pst_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  // Insert post
  await db
    .prepare('INSERT INTO posts (id, user_id, caption, location, visibility, likes_count, comments_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)')
    .bind(postId, currentUser.id, caption || null, location || null, visibility, now, now)
    .run();

  // Insert media items
  for (let i = 0; i < media.length; i++) {
    const item = media[i];
    const mediaId = `pm_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await db
      .prepare(
        `INSERT INTO post_media (id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, order_index, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(mediaId, postId, item.media_url, item.thumbnail_url || null, item.media_type, item.width || null, item.height || null, item.aspect_ratio || null, i, now)
      .run();
  }

  // Handle hashtags if any
  const extractedHashtags = (caption ? caption.match(/#[a-zA-Z0-9_]+/g) : []) || [];
  const allTags = Array.from(new Set([...(hashtags || []), ...extractedHashtags.map((h) => h.replace('#', ''))]));

  for (const tag of allTags) {
    const cleanTag = tag.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!cleanTag) continue;

    const hashId = `ht_${cleanTag}`;
    await db.prepare('INSERT OR IGNORE INTO hashtags (id, tag, posts_count) VALUES (?, ?, 0)').bind(hashId, cleanTag).run();
    await db.prepare('UPDATE hashtags SET posts_count = posts_count + 1 WHERE id = ?').bind(hashId).run();
    await db.prepare('INSERT OR IGNORE INTO post_hashtags (post_id, hashtag_id) VALUES (?, ?)').bind(postId, hashId).run();
  }

  // Increment user profile posts count
  await db.prepare('UPDATE user_profiles SET posts_count = posts_count + 1 WHERE user_id = ?').bind(currentUser.id).run();

  return c.json({
    success: true,
    data: { id: postId },
    message: 'Post published successfully',
  });
});

/**
 * Get single post details
 */
postRoutes.get('/:postId', optionalAuthMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user');
  const db = c.env.DB;

  const post = await db
    .prepare(
      `SELECT p.id, p.user_id, p.caption, p.location, p.visibility, p.likes_count, p.comments_count, p.created_at, p.updated_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ? AND p.is_deleted = 0`
    )
    .bind(postId)
    .first<any>();

  if (!post) {
    return c.json({ success: false, error: 'Post not found' }, 404);
  }

  const mediaList = await db
    .prepare('SELECT id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, order_index FROM post_media WHERE post_id = ? ORDER BY order_index ASC')
    .bind(postId)
    .all<any>();

  let isLiked = false;
  let isSaved = false;

  if (currentUser) {
    const likeCheck = await db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).first();
    isLiked = Boolean(likeCheck);

    const saveCheck = await db.prepare('SELECT 1 FROM saved_posts WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).first();
    isSaved = Boolean(saveCheck);
  }

  return c.json({
    success: true,
    data: {
      ...post,
      is_liked: isLiked,
      is_saved: isSaved,
      user: {
        id: post.user_id,
        username: post.username,
        full_name: post.full_name,
        avatar_url: post.avatar_url,
        is_verified: Boolean(post.is_verified),
      },
      media: mediaList.results,
    },
  });
});

/**
 * Delete post
 */
postRoutes.delete('/:postId', authMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const post = await db.prepare('SELECT user_id FROM posts WHERE id = ?').bind(postId).first<any>();
  if (!post) {
    return c.json({ success: false, error: 'Post not found' }, 404);
  }

  if (post.user_id !== currentUser.id && currentUser.role !== 'admin' && currentUser.role !== 'moderator') {
    return c.json({ success: false, error: 'Unauthorized to delete this post' }, 403);
  }

  await db.prepare('UPDATE posts SET is_deleted = 1 WHERE id = ?').bind(postId).run();
  await db.prepare('UPDATE user_profiles SET posts_count = MAX(0, posts_count - 1) WHERE user_id = ?').bind(post.user_id).run();

  return c.json({ success: true, message: 'Post deleted successfully' });
});

/**
 * Like a post
 */
postRoutes.post('/:postId/like', authMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const post = await db.prepare('SELECT id, user_id FROM posts WHERE id = ? AND is_deleted = 0').bind(postId).first<any>();
  if (!post) {
    return c.json({ success: false, error: 'Post not found' }, 404);
  }

  const existing = await db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).first();
  if (!existing) {
    await db.prepare('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)').bind(postId, currentUser.id).run();
    await db.prepare('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?').bind(postId).run();

    // Create notification if liking another person's post
    if (post.user_id !== currentUser.id) {
      await db
        .prepare('INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, "post_like", ?, "post", "liked your post.")')
        .bind(crypto.randomUUID(), post.user_id, currentUser.id, postId)
        .run();
    }
  }

  return c.json({ success: true, is_liked: true });
});

/**
 * Unlike a post
 */
postRoutes.delete('/:postId/like', authMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const result = await db.prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).run();
  if (result.meta?.changes && result.meta.changes > 0) {
    await db.prepare('UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').bind(postId).run();
  }

  return c.json({ success: true, is_liked: false });
});

/**
 * Get comments for a post
 */
postRoutes.get('/:postId/comments', optionalAuthMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user');
  const db = c.env.DB;

  const comments = await db
    .prepare(
      `SELECT c.id, c.post_id, c.user_id, c.parent_id, c.content, c.likes_count, c.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ? AND c.is_deleted = 0
       ORDER BY c.created_at ASC`
    )
    .bind(postId)
    .all<any>();

  const formatted = await Promise.all(
    comments.results.map(async (row) => {
      let isLiked = false;
      if (currentUser) {
        const check = await db.prepare('SELECT 1 FROM comment_likes WHERE comment_id = ? AND user_id = ?').bind(row.id, currentUser.id).first();
        isLiked = Boolean(check);
      }
      return {
        id: row.id,
        post_id: row.post_id,
        user_id: row.user_id,
        parent_id: row.parent_id,
        content: row.content,
        likes_count: row.likes_count,
        created_at: row.created_at,
        is_liked: isLiked,
        user: {
          id: row.user_id,
          username: row.username,
          full_name: row.full_name,
          avatar_url: row.avatar_url,
          is_verified: Boolean(row.is_verified),
        },
      };
    })
  );

  return c.json({ success: true, data: formatted });
});

/**
 * Add a comment to a post
 */
postRoutes.post('/:postId/comments', authMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateCommentSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid comment' }, 400);
  }

  const { content, parent_id } = parseResult.data;
  const db = c.env.DB;

  const post = await db.prepare('SELECT id, user_id FROM posts WHERE id = ? AND is_deleted = 0').bind(postId).first<any>();
  if (!post) {
    return c.json({ success: false, error: 'Post not found' }, 404);
  }

  const commentId = `cmt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare('INSERT INTO comments (id, post_id, user_id, parent_id, content, likes_count, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
    .bind(commentId, postId, currentUser.id, parent_id || null, content, now, now)
    .run();

  await db.prepare('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?').bind(postId).run();

  // Create notification for post owner or parent commenter
  if (post.user_id !== currentUser.id) {
    await db
      .prepare('INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, "post_comment", ?, "post", "commented on your post.")')
      .bind(crypto.randomUUID(), post.user_id, currentUser.id, postId)
      .run();
  }

  return c.json({
    success: true,
    data: {
      id: commentId,
      post_id: postId,
      user_id: currentUser.id,
      content,
      parent_id: parent_id || null,
      likes_count: 0,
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

/**
 * Toggle save post
 */
postRoutes.post('/:postId/save', authMiddleware, async (c) => {
  const postId = c.req.param('postId');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const existing = await db.prepare('SELECT 1 FROM saved_posts WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).first();

  if (existing) {
    await db.prepare('DELETE FROM saved_posts WHERE post_id = ? AND user_id = ?').bind(postId, currentUser.id).run();
    return c.json({ success: true, is_saved: false, message: 'Removed from saved posts' });
  } else {
    await db.prepare('INSERT INTO saved_posts (post_id, user_id) VALUES (?, ?)').bind(postId, currentUser.id).run();
    return c.json({ success: true, is_saved: true, message: 'Saved to your collection' });
  }
});

/**
 * Get current user's saved posts (private to owner)
 */
postRoutes.get('/collection/saved', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const saved = await db
    .prepare(
      `SELECT p.id, p.user_id, p.caption, p.location, p.likes_count, p.comments_count, p.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM saved_posts sp
       JOIN posts p ON sp.post_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE sp.user_id = ? AND p.is_deleted = 0
       ORDER BY sp.created_at DESC`
    )
    .bind(currentUser.id)
    .all<any>();

  const populated = await Promise.all(
    saved.results.map(async (row) => {
      const mediaList = await db
        .prepare('SELECT id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, order_index FROM post_media WHERE post_id = ? ORDER BY order_index ASC')
        .bind(row.id)
        .all<any>();

      return {
        ...row,
        is_saved: true,
        is_liked: false,
        user: {
          id: row.user_id,
          username: row.username,
          full_name: row.full_name,
          avatar_url: row.avatar_url,
          is_verified: Boolean(row.is_verified),
        },
        media: mediaList.results,
      };
    })
  );

  return c.json({ success: true, data: populated });
});
