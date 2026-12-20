import { Hono } from 'hono';
import { authMiddleware, requireAdminMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Platform Overview Stats
 */
adminRoutes.get('/stats', authMiddleware, requireAdminMiddleware, async (c) => {
  const db = c.env.DB;

  const totalUsersRes = await db.prepare('SELECT COUNT(*) as count FROM users').first<any>();
  const activeUsersRes = await db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 1').first<any>();
  const newUsersRes = await db.prepare("SELECT COUNT(*) as count FROM users WHERE created_at > datetime('now', '-24 hours')").first<any>();
  const postsRes = await db.prepare('SELECT COUNT(*) as count FROM posts WHERE is_deleted = 0').first<any>();
  const reelsRes = await db.prepare('SELECT COUNT(*) as count FROM reels').first<any>();
  const storiesRes = await db.prepare("SELECT COUNT(*) as count FROM stories WHERE expires_at > datetime('now')").first<any>();
  const messagesRes = await db.prepare("SELECT COUNT(*) as count FROM messages WHERE created_at > datetime('now', '-24 hours')").first<any>();
  const pendingReportsRes = await db.prepare("SELECT COUNT(*) as count FROM reports WHERE status = 'pending'").first<any>();
  const suspendedAccountsRes = await db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 0').first<any>();

  return c.json({
    success: true,
    data: {
      total_users: totalUsersRes?.count || 0,
      active_users: activeUsersRes?.count || 0,
      new_registrations_today: newUsersRes?.count || 0,
      total_posts: postsRes?.count || 0,
      total_reels: reelsRes?.count || 0,
      total_stories: storiesRes?.count || 0,
      messages_sent_today: messagesRes?.count || 0,
      pending_reports: pendingReportsRes?.count || 0,
      suspended_accounts: suspendedAccountsRes?.count || 0,
    },
  });
});

/**
 * Manage Users
 */
adminRoutes.get('/users', authMiddleware, requireAdminMiddleware, async (c) => {
  const db = c.env.DB;
  const search = c.req.query('q');

  let query = `
    SELECT u.id, u.username, u.email, u.full_name, u.avatar_url, u.is_verified, u.is_active, u.role, u.created_at,
           p.followers_count, p.following_count, p.posts_count
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
  `;
  const params: any[] = [];

  if (search) {
    query += ` WHERE LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.full_name) LIKE ?`;
    params.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
  }

  query += ` ORDER BY u.created_at DESC LIMIT 50`;

  const users = await db.prepare(query).bind(...params).all<any>();

  return c.json({
    success: true,
    data: users.results.map((u) => ({
      ...u,
      is_verified: Boolean(u.is_verified),
      is_active: Boolean(u.is_active),
    })),
  });
});

/**
 * Toggle user verified status
 */
adminRoutes.patch('/users/:id/verify', authMiddleware, requireAdminMiddleware, async (c) => {
  const targetId = c.req.param('id');
  const db = c.env.DB;

  const user = await db.prepare('SELECT is_verified FROM users WHERE id = ?').bind(targetId).first<any>();
  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  const newVerified = user.is_verified ? 0 : 1;
  await db.prepare('UPDATE users SET is_verified = ? WHERE id = ?').bind(newVerified, targetId).run();

  return c.json({ success: true, is_verified: Boolean(newVerified) });
});

/**
 * Toggle user active/suspend status
 */
adminRoutes.patch('/users/:id/status', authMiddleware, requireAdminMiddleware, async (c) => {
  const targetId = c.req.param('id');
  const db = c.env.DB;

  const user = await db.prepare('SELECT is_active, role FROM users WHERE id = ?').bind(targetId).first<any>();
  if (!user) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  if (user.role === 'admin') {
    return c.json({ success: false, error: 'Cannot deactivate an admin user' }, 400);
  }

  const newActive = user.is_active ? 0 : 1;
  await db.prepare('UPDATE users SET is_active = ? WHERE id = ?').bind(newActive, targetId).run();

  return c.json({ success: true, is_active: Boolean(newActive) });
});

/**
 * Get application settings
 */
adminRoutes.get('/settings', authMiddleware, requireAdminMiddleware, async (c) => {
  const db = c.env.DB;
  const settings = await db.prepare('SELECT key, value, description, updated_at FROM application_settings').all<any>();

  return c.json({ success: true, data: settings.results });
});

/**
 * Update application settings
 */
adminRoutes.patch('/settings', authMiddleware, requireAdminMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const { key, value } = body;
  const db = c.env.DB;

  if (!key || value === undefined) {
    return c.json({ success: false, error: 'Key and value are required' }, 400);
  }

  await db
    .prepare('INSERT INTO application_settings (key, value, updated_at) VALUES (?, ?, datetime("now")) ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = datetime("now")')
    .bind(key, String(value), String(value))
    .run();

  return c.json({ success: true, message: `Setting "${key}" updated.` });
});
