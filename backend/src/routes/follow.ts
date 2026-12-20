import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const followRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Follow a user (or send follow request if target account is private)
 */
followRoutes.post('/follow/:userId', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const targetUserId = c.req.param('userId');
  const db = c.env.DB;

  if (currentUserId === targetUserId) {
    return c.json({ success: false, error: 'You cannot follow yourself' }, 400);
  }

  const target = await db.prepare('SELECT id, is_private, username FROM users WHERE id = ?').bind(targetUserId).first<any>();
  if (!target) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  // Check if already following
  const existingFollow = await db
    .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
    .bind(currentUserId, targetUserId)
    .first();

  if (existingFollow) {
    return c.json({ success: true, message: 'Already following user', is_following: true });
  }

  // If target account is private, send follow request
  if (target.is_private) {
    const existingReq = await db
      .prepare('SELECT id FROM follow_requests WHERE requester_id = ? AND target_id = ?')
      .bind(currentUserId, targetUserId)
      .first();

    if (!existingReq) {
      await db
        .prepare("INSERT INTO follow_requests (id, requester_id, target_id, status) VALUES (?, ?, ?, 'pending')")
        .bind(crypto.randomUUID(), currentUserId, targetUserId)
        .run();

      // Create notification
      await db
        .prepare("INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, 'follow_request', ?, 'user', 'requested to follow you.')")
        .bind(crypto.randomUUID(), targetUserId, currentUserId, currentUserId)
        .run();
    }

    return c.json({
      success: true,
      message: 'Follow request sent to private account',
      is_following: false,
      has_pending_follow_request: true,
    });
  }

  // Directly follow
  const now = new Date().toISOString();
  await db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)').bind(currentUserId, targetUserId, now).run();

  // Update profile counters
  await db.prepare('UPDATE user_profiles SET following_count = following_count + 1 WHERE user_id = ?').bind(currentUserId).run();
  await db.prepare('UPDATE user_profiles SET followers_count = followers_count + 1 WHERE user_id = ?').bind(targetUserId).run();

  // Create notification
  await db
    .prepare("INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, 'follow', ?, 'user', 'started following you.')")
    .bind(crypto.randomUUID(), targetUserId, currentUserId, currentUserId)
    .run();

  return c.json({
    success: true,
    message: `You are now following @${target.username}`,
    is_following: true,
  });
});

/**
 * Unfollow a user
 */
followRoutes.delete('/follow/:userId', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const targetUserId = c.req.param('userId');
  const db = c.env.DB;

  const result = await db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').bind(currentUserId, targetUserId).run();

  // Also remove any pending follow request
  await db.prepare('DELETE FROM follow_requests WHERE requester_id = ? AND target_id = ?').bind(currentUserId, targetUserId).run();

  if (result.meta?.changes && result.meta.changes > 0) {
    await db.prepare('UPDATE user_profiles SET following_count = MAX(0, following_count - 1) WHERE user_id = ?').bind(currentUserId).run();
    await db.prepare('UPDATE user_profiles SET followers_count = MAX(0, followers_count - 1) WHERE user_id = ?').bind(targetUserId).run();
  }

  return c.json({
    success: true,
    message: 'Unfollowed successfully',
    is_following: false,
    has_pending_follow_request: false,
  });
});

/**
 * Approve follow request
 */
followRoutes.post('/follow-requests/:userId/approve', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const requesterId = c.req.param('userId');
  const db = c.env.DB;

  await db.prepare('DELETE FROM follow_requests WHERE requester_id = ? AND target_id = ?').bind(requesterId, currentUserId).run();
  await db.prepare('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)').bind(requesterId, currentUserId).run();

  await db.prepare('UPDATE user_profiles SET following_count = following_count + 1 WHERE user_id = ?').bind(requesterId).run();
  await db.prepare('UPDATE user_profiles SET followers_count = followers_count + 1 WHERE user_id = ?').bind(currentUserId).run();

  // Notify requester
  await db
    .prepare("INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content) VALUES (?, ?, ?, 'follow_accept', ?, 'user', 'accepted your follow request.')")
    .bind(crypto.randomUUID(), requesterId, currentUserId, currentUserId)
    .run();

  return c.json({ success: true, message: 'Follow request approved' });
});

/**
 * Reject follow request
 */
followRoutes.post('/follow-requests/:userId/reject', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const requesterId = c.req.param('userId');
  const db = c.env.DB;

  await db.prepare('DELETE FROM follow_requests WHERE requester_id = ? AND target_id = ?').bind(requesterId, currentUserId).run();

  return c.json({ success: true, message: 'Follow request rejected' });
});

/**
 * Block user
 */
followRoutes.post('/users/:userId/block', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const targetUserId = c.req.param('userId');
  const db = c.env.DB;

  if (currentUserId === targetUserId) {
    return c.json({ success: false, error: 'Cannot block yourself' }, 400);
  }

  await db.prepare('INSERT OR IGNORE INTO blocked_users (blocker_id, blocked_id) VALUES (?, ?)').bind(currentUserId, targetUserId).run();

  // Automatically remove following relationships both ways
  await db.prepare('DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)').bind(currentUserId, targetUserId, targetUserId, currentUserId).run();

  return c.json({ success: true, message: 'User blocked' });
});

/**
 * Mute user
 */
followRoutes.post('/users/:userId/mute', authMiddleware, async (c) => {
  const currentUserId = c.get('user')!.id;
  const targetUserId = c.req.param('userId');
  const db = c.env.DB;

  await db.prepare('INSERT OR IGNORE INTO muted_users (muter_id, muted_id) VALUES (?, ?)').bind(currentUserId, targetUserId).run();

  return c.json({ success: true, message: 'User muted' });
});
