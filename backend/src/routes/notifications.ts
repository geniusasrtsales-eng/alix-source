import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const notificationRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Get notifications for current user
 */
notificationRoutes.get('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;
  const limit = Math.min(parseInt(c.req.query('limit') || '30', 10), 50);

  const notifications = await db
    .prepare(
      `SELECT n.id, n.recipient_id, n.actor_id, n.notification_type, n.target_id, n.target_type, n.content, n.is_read, n.created_at,
              u.username, u.full_name, u.avatar_url, u.is_verified
       FROM notifications n
       JOIN users u ON n.actor_id = u.id
       WHERE n.recipient_id = ?
       ORDER BY n.created_at DESC
       LIMIT ?`
    )
    .bind(currentUser.id, limit)
    .all<any>();

  const formatted = notifications.results.map((n) => ({
    id: n.id,
    recipient_id: n.recipient_id,
    actor_id: n.actor_id,
    notification_type: n.notification_type,
    target_id: n.target_id,
    target_type: n.target_type,
    content: n.content,
    is_read: Boolean(n.is_read),
    created_at: n.created_at,
    actor: {
      id: n.actor_id,
      username: n.username,
      full_name: n.full_name,
      avatar_url: n.avatar_url,
      is_verified: Boolean(n.is_verified),
    },
  }));

  return c.json({ success: true, data: formatted });
});

/**
 * Get unread notifications count
 */
notificationRoutes.get('/unread-count', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const res = await db.prepare('SELECT COUNT(*) as count FROM notifications WHERE recipient_id = ? AND is_read = 0').bind(currentUser.id).first<any>();

  return c.json({ success: true, count: res?.count || 0 });
});

/**
 * Mark notification as read
 */
notificationRoutes.patch('/:id/read', authMiddleware, async (c) => {
  const notifId = c.req.param('id');
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  await db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?').bind(notifId, currentUser.id).run();

  return c.json({ success: true });
});

/**
 * Mark all notifications as read
 */
notificationRoutes.post('/read-all', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  await db.prepare('UPDATE notifications SET is_read = 1 WHERE recipient_id = ?').bind(currentUser.id).run();

  return c.json({ success: true, message: 'All notifications marked as read' });
});
