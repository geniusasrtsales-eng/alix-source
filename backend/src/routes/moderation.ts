import { Hono } from 'hono';
import { CreateReportSchema } from '@alix/shared';
import { authMiddleware, requireAdminMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const moderationRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Submit a report against content or a user
 */
moderationRoutes.post('/reports', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateReportSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid report' }, 400);
  }

  const { target_type, target_id, reason, details } = parseResult.data;
  const db = c.env.DB;
  const reportId = `rep_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare("INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)")
    .bind(reportId, currentUser.id, target_type, target_id, reason, details || null, now)
    .run();

  return c.json({
    success: true,
    data: { id: reportId },
    message: 'Thank you for helping keep ALIX safe. Our moderation team has received your report.',
  });
});

/**
 * Moderation Queue (Moderators & Admins only)
 */
moderationRoutes.get('/reports', authMiddleware, requireAdminMiddleware, async (c) => {
  const db = c.env.DB;
  const status = c.req.query('status') || 'pending';

  const reports = await db
    .prepare(
      `SELECT r.id, r.reporter_id, r.target_type, r.target_id, r.reason, r.details, r.status, r.created_at, r.resolved_at,
              u.username as reporter_username
       FROM reports r
       JOIN users u ON r.reporter_id = u.id
       WHERE r.status = ?
       ORDER BY r.created_at DESC LIMIT 50`
    )
    .bind(status)
    .all<any>();

  return c.json({ success: true, data: reports.results });
});

/**
 * Resolve report and take moderation action
 */
moderationRoutes.post('/reports/:id/resolve', authMiddleware, requireAdminMiddleware, async (c) => {
  const reportId = c.req.param('id');
  const moderator = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const { action, resolution_notes } = body;
  const db = c.env.DB;

  const report = await db.prepare('SELECT id, target_type, target_id FROM reports WHERE id = ?').bind(reportId).first<any>();
  if (!report) {
    return c.json({ success: false, error: 'Report not found' }, 404);
  }

  const now = new Date().toISOString();

  // Execute moderation action
  if (action === 'remove_content') {
    if (report.target_type === 'post') {
      await db.prepare('UPDATE posts SET is_deleted = 1 WHERE id = ?').bind(report.target_id).run();
    } else if (report.target_type === 'comment') {
      await db.prepare('UPDATE comments SET is_deleted = 1 WHERE id = ?').bind(report.target_id).run();
    } else if (report.target_type === 'story') {
      await db.prepare('DELETE FROM stories WHERE id = ?').bind(report.target_id).run();
    }
  } else if (action === 'suspend_user') {
    await db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').bind(report.target_id).run();
  }

  // Update report status
  await db
    .prepare("UPDATE reports SET status = 'action_taken', reviewer_id = ?, resolution_notes = ?, resolved_at = ? WHERE id = ?")
    .bind(moderator.id, resolution_notes || `Action: ${action}`, now, reportId)
    .run();

  // Log action
  const actionId = `act_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await db
    .prepare('INSERT INTO moderation_actions (id, report_id, moderator_id, action_type, target_type, target_id, reason, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(actionId, reportId, moderator.id, action, report.target_type, report.target_id, 'Policy enforcement', resolution_notes || null, now)
    .run();

  // Audit log
  await db
    .prepare('INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), moderator.id, `MODERATION_${action.toUpperCase()}`, report.target_type, report.target_id, resolution_notes || '', now)
    .run();

  return c.json({ success: true, message: `Report resolved with action: ${action}` });
});

/**
 * View audit logs
 */
moderationRoutes.get('/audit-logs', authMiddleware, requireAdminMiddleware, async (c) => {
  const db = c.env.DB;
  const logs = await db
    .prepare(
      `SELECT al.id, al.user_id, al.action, al.resource_type, al.resource_id, al.details, al.created_at,
              u.username
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC LIMIT 50`
    )
    .all<any>();

  return c.json({ success: true, data: logs.results });
});
