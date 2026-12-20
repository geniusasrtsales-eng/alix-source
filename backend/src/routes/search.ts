import { Hono } from 'hono';
import { optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const searchRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Unified Search across users, posts, hashtags, and reels
 */
searchRoutes.get('/', optionalAuthMiddleware, async (c) => {
  const query = (c.req.query('q') || '').trim();
  const db = c.env.DB;

  if (!query) {
    return c.json({
      success: true,
      data: { users: [], posts: [], hashtags: [], reels: [] },
    });
  }

  const likePattern = `%${query.toLowerCase()}%`;

  // Search Users
  const users = await db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio, u.is_verified, p.followers_count
       FROM users u
       JOIN user_profiles p ON u.id = p.user_id
       WHERE (LOWER(u.username) LIKE ? OR LOWER(u.full_name) LIKE ?) AND u.is_active = 1
       ORDER BY p.followers_count DESC LIMIT 10`
    )
    .bind(likePattern, likePattern)
    .all<any>();

  // Search Posts
  const posts = await db
    .prepare(
      `SELECT p.id, p.user_id, p.caption, p.likes_count, p.comments_count, p.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE LOWER(p.caption) LIKE ? AND p.is_deleted = 0
       ORDER BY p.likes_count DESC LIMIT 10`
    )
    .bind(likePattern)
    .all<any>();

  const postsPopulated = await Promise.all(
    posts.results.map(async (p) => {
      const media = await db
        .prepare('SELECT id, media_url, media_type FROM post_media WHERE post_id = ? ORDER BY order_index ASC LIMIT 1')
        .bind(p.id)
        .first<any>();
      return {
        ...p,
        user: {
          id: p.user_id,
          username: p.username,
          full_name: p.full_name,
          avatar_url: p.avatar_url,
          is_verified: Boolean(p.is_verified),
        },
        first_media: media,
      };
    })
  );

  // Search Hashtags
  const cleanTag = query.replace('#', '').toLowerCase();
  const hashtags = await db
    .prepare('SELECT id, tag, posts_count FROM hashtags WHERE LOWER(tag) LIKE ? ORDER BY posts_count DESC LIMIT 8')
    .bind(`%${cleanTag}%`)
    .all<any>();

  // Search Reels
  const reels = await db
    .prepare(
      `SELECT r.id, r.user_id, r.video_url, r.thumbnail_url, r.caption, r.views_count, r.likes_count,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM reels r
       JOIN users u ON r.user_id = u.id
       WHERE LOWER(r.caption) LIKE ?
       ORDER BY r.views_count DESC LIMIT 8`
    )
    .bind(likePattern)
    .all<any>();

  return c.json({
    success: true,
    data: {
      users: users.results.map((u) => ({ ...u, is_verified: Boolean(u.is_verified) })),
      posts: postsPopulated,
      hashtags: hashtags.results,
      reels: reels.results.map((r) => ({
        ...r,
        user: {
          id: r.user_id,
          username: r.username,
          full_name: r.full_name,
          avatar_url: r.avatar_url,
          is_verified: Boolean(r.is_verified),
        },
      })),
    },
  });
});

/**
 * Explore page grid (Curated trending posts, top reels, suggested creators)
 */
searchRoutes.get('/explore', optionalAuthMiddleware, async (c) => {
  const db = c.env.DB;

  // Trending Posts
  const trendingPosts = await db
    .prepare(
      `SELECT p.id, p.user_id, p.caption, p.likes_count, p.comments_count, p.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.is_deleted = 0
       ORDER BY (p.likes_count + p.comments_count * 2) DESC, p.created_at DESC
       LIMIT 18`
    )
    .all<any>();

  const postsPopulated = await Promise.all(
    trendingPosts.results.map(async (p) => {
      const media = await db
        .prepare('SELECT id, media_url, thumbnail_url, media_type, aspect_ratio FROM post_media WHERE post_id = ? ORDER BY order_index ASC LIMIT 1')
        .bind(p.id)
        .first<any>();
      return {
        ...p,
        user: {
          id: p.user_id,
          username: p.username,
          full_name: p.full_name,
          avatar_url: p.avatar_url,
          is_verified: Boolean(p.is_verified),
        },
        first_media: media,
      };
    })
  );

  // Trending Reels
  const topReels = await db
    .prepare(
      `SELECT r.id, r.user_id, r.video_url, r.thumbnail_url, r.caption, r.views_count, r.likes_count,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM reels r
       JOIN users u ON r.user_id = u.id
       ORDER BY r.views_count DESC LIMIT 6`
    )
    .all<any>();

  return c.json({
    success: true,
    data: {
      posts: postsPopulated,
      reels: topReels.results.map((r) => ({
        ...r,
        user: {
          id: r.user_id,
          username: r.username,
          full_name: r.full_name,
          avatar_url: r.avatar_url,
          is_verified: Boolean(r.is_verified),
        },
      })),
    },
  });
});
