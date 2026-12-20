import { Hono } from 'hono';
import { UpdateProfileSchema } from '@alix/shared';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const userRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Get profile by username
 */
userRoutes.get('/:username', optionalAuthMiddleware, async (c) => {
  const username = (c.req.param('username') || '').toLowerCase();
  const currentUser = c.get('user');
  const db = c.env.DB;

  const user = await db
    .prepare(
      `SELECT id, username, email, full_name, avatar_url, bio, website, location, is_verified, is_private, is_active, role, created_at
       FROM users WHERE username = ?`
    )
    .bind(username)
    .first<any>();

  if (!user || !user.is_active) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  // Get profile stats
  const stats = await db
    .prepare('SELECT followers_count, following_count, posts_count FROM user_profiles WHERE user_id = ?')
    .bind(user.id)
    .first<any>();

  let isFollowing = false;
  let isFollowedBy = false;
  let hasPendingFollowRequest = false;

  if (currentUser) {
    const followCheck = await db
      .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
      .bind(currentUser.id, user.id)
      .first();
    isFollowing = Boolean(followCheck);

    const followedByCheck = await db
      .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
      .bind(user.id, currentUser.id)
      .first();
    isFollowedBy = Boolean(followedByCheck);

    const pendingRequest = await db
      .prepare("SELECT 1 FROM follow_requests WHERE requester_id = ? AND target_id = ? AND status = 'pending'")
      .bind(currentUser.id, user.id)
      .first();
    hasPendingFollowRequest = Boolean(pendingRequest);
  }

  // Check active story
  const activeStory = await db
    .prepare("SELECT 1 FROM stories WHERE user_id = ? AND expires_at > datetime('now') LIMIT 1")
    .bind(user.id)
    .first();

  return c.json({
    success: true,
    data: {
      ...user,
      is_verified: Boolean(user.is_verified),
      is_private: Boolean(user.is_private),
      followers_count: stats?.followers_count || 0,
      following_count: stats?.following_count || 0,
      posts_count: stats?.posts_count || 0,
      is_following: isFollowing,
      is_followed_by: isFollowedBy,
      has_pending_follow_request: hasPendingFollowRequest,
      has_active_story: Boolean(activeStory),
    },
  });
});

/**
 * Update current user profile
 */
userRoutes.patch('/me', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = UpdateProfileSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid profile updates' }, 400);
  }

  const updates = parseResult.data;
  const db = c.env.DB;
  const now = new Date().toISOString();

  // If changing username, check availability
  if (updates.username && updates.username.toLowerCase() !== currentUser.username) {
    const existing = await db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').bind(updates.username.toLowerCase(), currentUser.id).first();
    if (existing) {
      return c.json({ success: false, error: 'Username is already taken' }, 409);
    }
  }

  const newUsername = updates.username ? updates.username.toLowerCase() : currentUser.username;
  const newFullName = updates.full_name !== undefined ? updates.full_name : currentUser.full_name;
  const newBio = updates.bio !== undefined ? updates.bio : currentUser.bio;
  const newWebsite = updates.website !== undefined ? updates.website : currentUser.website;
  const newLocation = updates.location !== undefined ? updates.location : currentUser.location;
  const newAvatarUrl = updates.avatar_url !== undefined ? updates.avatar_url : currentUser.avatar_url;
  const newIsPrivate = updates.is_private !== undefined ? (updates.is_private ? 1 : 0) : (currentUser.is_private ? 1 : 0);

  await db
    .prepare(
      `UPDATE users
       SET username = ?, full_name = ?, bio = ?, website = ?, location = ?, avatar_url = ?, is_private = ?, updated_at = ?
       WHERE id = ?`
    )
    .bind(newUsername, newFullName, newBio, newWebsite, newLocation, newAvatarUrl, newIsPrivate, now, currentUser.id)
    .run();

  const updatedUser = await db
    .prepare('SELECT id, username, email, full_name, avatar_url, bio, website, location, is_verified, is_private, is_active, role, created_at, updated_at FROM users WHERE id = ?')
    .bind(currentUser.id)
    .first<any>();

  return c.json({
    success: true,
    data: {
      ...updatedUser,
      is_verified: Boolean(updatedUser.is_verified),
      is_private: Boolean(updatedUser.is_private),
    },
    message: 'Profile updated successfully',
  });
});

/**
 * Get followers of a user
 */
userRoutes.get('/:username/followers', optionalAuthMiddleware, async (c) => {
  const username = (c.req.param('username') || '').toLowerCase();
  const currentUser = c.get('user');
  const db = c.env.DB;

  const target = await db.prepare('SELECT id, is_private FROM users WHERE username = ?').bind(username).first<any>();
  if (!target) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  const followers = await db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified, f.created_at as followed_at
       FROM follows f
       JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC
       LIMIT 100`
    )
    .bind(target.id)
    .all<any>();

  // Attach is_following status relative to current user
  const formatted = await Promise.all(
    followers.results.map(async (f) => {
      let isFollowing = false;
      if (currentUser) {
        const check = await db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').bind(currentUser.id, f.id).first();
        isFollowing = Boolean(check);
      }
      return {
        ...f,
        is_verified: Boolean(f.is_verified),
        is_following: isFollowing,
      };
    })
  );

  return c.json({ success: true, data: formatted });
});

/**
 * Get accounts followed by a user
 */
userRoutes.get('/:username/following', optionalAuthMiddleware, async (c) => {
  const username = (c.req.param('username') || '').toLowerCase();
  const currentUser = c.get('user');
  const db = c.env.DB;

  const target = await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first<any>();
  if (!target) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  const following = await db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified, f.created_at as followed_at
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC
       LIMIT 100`
    )
    .bind(target.id)
    .all<any>();

  const formatted = await Promise.all(
    following.results.map(async (f) => {
      let isFollowing = false;
      if (currentUser) {
        const check = await db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').bind(currentUser.id, f.id).first();
        isFollowing = Boolean(check);
      }
      return {
        ...f,
        is_verified: Boolean(f.is_verified),
        is_following: isFollowing,
      };
    })
  );

  return c.json({ success: true, data: formatted });
});

/**
 * Get suggested accounts to follow
 */
userRoutes.get('/suggestions/list', optionalAuthMiddleware, async (c) => {
  const currentUser = c.get('user');
  const db = c.env.DB;

  let query = `
    SELECT u.id, u.username, u.full_name, u.avatar_url, u.bio, u.is_verified, p.followers_count
    FROM users u
    JOIN user_profiles p ON u.id = p.user_id
    WHERE u.is_active = 1
  `;
  const params: any[] = [];

  if (currentUser) {
    query += ` AND u.id != ? AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)`;
    params.push(currentUser.id, currentUser.id);
  }

  query += ` ORDER BY p.followers_count DESC LIMIT 10`;

  const results = await db.prepare(query).bind(...params).all<any>();

  const suggestions = results.results.map((u) => ({
    ...u,
    is_verified: Boolean(u.is_verified),
    is_following: false,
  }));

  return c.json({ success: true, data: suggestions });
});
