import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.js';
import { verifyToken } from '../utils/crypto.js';
import { publishToUsers, realtimeEvent } from '../realtime/publish.js';
import { revokeSubscription, saveSubscription } from '../services/push.js';
import type { Env, HonoVariables } from '../types.js';

export const realtimeRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

async function resolveWsUser(c: any): Promise<{ id: string; username: string; role: string } | null> {
  const bearer = c.req.header('Authorization');
  const token =
    c.req.query('token') ||
    (bearer && bearer.startsWith('Bearer ') ? bearer.slice(7) : undefined) ||
    c.req.header('Cookie')?.match(/alix_token=([^;]+)/)?.[1];
  if (!token) return null;

  const payload = await verifyToken(token, c.env.JWT_SECRET);
  if (!payload?.id) return null;

  const user = (await c.env.DB.prepare(
    'SELECT id, username, role FROM users WHERE id = ? AND is_active = 1'
  )
    .bind(payload.id)
    .first()) as { id: string; username: string; role: string } | null;
  return user ?? null;
}

/**
 * Authenticated WebSocket entry point. The identity is verified here from the
 * session token, then passed to the per-user Durable Object over an internal
 * header. Browsers can never choose which user's hub they connect to.
 */
realtimeRoutes.get('/', async (c) => {
  const user = await resolveWsUser(c);
  if (!user) return c.json({ success: false, error: 'Authentication required' }, 401);
  if (c.req.header('Upgrade')?.toLowerCase() !== 'websocket') {
    return c.json({ success: false, error: 'Expected WebSocket upgrade' }, 426);
  }
  if (!c.env.PRESENCE) {
    return c.json({ success: false, error: 'Realtime hub is not configured' }, 503);
  }

  const stub = c.env.PRESENCE.get(c.env.PRESENCE.idFromName(user.id));
  const device = (c.req.query('device') || 'web').slice(0, 40).replace(/[^a-zA-Z0-9_-]/g, '');
  const upstream = new Request(`https://realtime.internal/ws?device=${encodeURIComponent(device)}`, {
    headers: {
      Upgrade: 'websocket',
      'x-alix-user-id': user.id,
    },
  });

  return stub.fetch(upstream);
});

/**
 * Events missed while offline. This is the reconnect-sync path; every event
 * is scoped to the authenticated user by the query itself.
 */
realtimeRoutes.get('/events', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const after = c.req.query('after') || '1970-01-01';
  const limit = Math.min(Math.max(parseInt(c.req.query('limit') || '50', 10) || 50, 1), 100);

  const rows = await c.env.DB.prepare(
    `SELECT id, event_type, payload_json, status, created_at
     FROM notification_events
     WHERE user_id = ? AND created_at > ? AND status != 'read'
     ORDER BY created_at ASC LIMIT ?`
  )
    .bind(user.id, after, limit)
    .all<{ id: string; event_type: string; payload_json: string; status: string; created_at: string }>();

  return c.json({
    success: true,
    data: rows.results.map((row) => {
      let payload: any = {};
      try {
        payload = JSON.parse(row.payload_json);
      } catch {
        payload = { type: row.event_type };
      }
      return { ...payload, status: row.status, created_at: row.created_at };
    }),
  });
});

/** Acknowledge delivered/read events so sync does not replay them. */
realtimeRoutes.post('/events/ack', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(body.ids) ? body.ids.filter((id: unknown) => typeof id === 'string').slice(0, 200) : [];
  const status = body.status === 'read' ? 'read' : 'delivered';
  if (ids.length === 0) return c.json({ success: true, updated: 0 });

  await c.env.DB.batch(
    ids.map((id) =>
      c.env.DB.prepare(
        `UPDATE notification_events SET status = ?, delivered_at = COALESCE(delivered_at, ?)
         WHERE id = ? AND user_id = ?`
      ).bind(status, new Date().toISOString(), id, user.id)
    )
  );

  return c.json({ success: true, updated: ids.length });
});

/** Presence for contacts, honouring each target's privacy setting. */
realtimeRoutes.get('/presence', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const requested = (c.req.query('user_ids') || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 100);

  if (requested.length === 0) return c.json({ success: true, data: {} });

  const placeholders = requested.map(() => '?').join(',');
  const rows = await c.env.DB.prepare(
    `SELECT u.id, COALESCE(s.show_activity_status, 1) AS show_status,
            p.status, p.last_seen_at
     FROM users u
     LEFT JOIN user_settings s ON s.user_id = u.id
     LEFT JOIN user_presence p ON p.user_id = u.id
     WHERE u.id IN (${placeholders})`
  )
    .bind(...requested)
    .all<{ id: string; show_status: number; status: string | null; last_seen_at: string | null }>();

  const data: Record<string, { online: boolean; last_seen_at: string | null }> = {};
  for (const row of rows.results) {
    const visible = Boolean(row.show_status);
    const online =
      visible &&
      row.status === 'online' &&
      Boolean(row.last_seen_at) &&
      Date.now() - new Date(row.last_seen_at!).getTime() < 90_000;
    data[row.id] = { online, last_seen_at: visible ? row.last_seen_at : null };
  }

  // Watching a contact's presence is what authorises their live updates.
  if (rows.results.length > 0) {
    await c.env.DB.batch(
      rows.results
        .filter((row) => row.id !== user.id)
        .map((row) =>
          c.env.DB.prepare(
            'INSERT OR IGNORE INTO presence_subscriptions (user_id, watcher_id) VALUES (?, ?)'
          ).bind(row.id, user.id)
        )
    );
  }

  return c.json({ success: true, data });
});

/** Keepalive for clients that are backgrounded (browsers still run timers). */
realtimeRoutes.post('/heartbeat', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO user_presence (user_id, status, last_seen_at, updated_at)
     VALUES (?, 'online', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET status = 'online', last_seen_at = excluded.last_seen_at,
       updated_at = excluded.updated_at`
  )
    .bind(user.id, now, now)
    .run();
  return c.json({ success: true });
});

/* ------------------------------------------------------------------ */
/* Web Push                                                            */
/* ------------------------------------------------------------------ */

realtimeRoutes.get('/push/public-key', (c) =>
  c.json({ success: true, data: { publicKey: c.env.VAPID_PUBLIC_KEY || null } })
);

realtimeRoutes.post('/push/subscribe', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const subscription = body.subscription;

  if (
    !subscription?.endpoint ||
    typeof subscription.endpoint !== 'string' ||
    !subscription.keys?.p256dh ||
    !subscription.keys?.auth
  ) {
    return c.json({ success: false, error: 'Invalid push subscription' }, 400);
  }
  try {
    const endpoint = new URL(subscription.endpoint);
    if (endpoint.protocol !== 'https:') throw new Error('https required');
  } catch {
    return c.json({ success: false, error: 'Invalid push endpoint' }, 400);
  }

  await saveSubscription(
    c.env,
    user.id,
    { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } },
    c.req.header('User-Agent') || ''
  );

  return c.json({ success: true });
});

realtimeRoutes.post('/push/unsubscribe', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  if (typeof body.endpoint === 'string') {
    await revokeSubscription(c.env, user.id, body.endpoint);
  }
  return c.json({ success: true });
});

/** Lets a client confirm a live socket without sending a message. */
realtimeRoutes.post('/ping-user', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const target = typeof body.user_id === 'string' ? body.user_id : '';
  if (target && target !== user.id) {
    const allowed = await c.env.DB.prepare(
      `SELECT 1 FROM conversation_members a
       JOIN conversation_members b ON a.conversation_id = b.conversation_id
       WHERE a.user_id = ? AND b.user_id = ? LIMIT 1`
    )
      .bind(user.id, target)
      .first();
    if (!allowed) return c.json({ success: false, error: 'Not a contact' }, 403);
  }
  return c.json({ success: true });
});

/**
 * Join a conversation typing room (internal hub ping)
 */
realtimeRoutes.post('/typing', authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const { conversationId, userId, typing } = body as { conversationId?: string; userId?: string; typing?: boolean };
  const db = c.env.DB;

  if (conversationId) {
    // Persist the typing cursor for the conversation
    const now = new Date().toISOString();
    const typingUntil = new Date(Date.now() + 4000).toISOString();
    await db
      .prepare(
        `INSERT INTO conversation_typing (conversation_id, user_id, typing, typing_until, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(conversation_id, user_id) DO UPDATE SET
           typing = excluded.typing,
           typing_until = excluded.typing_until,
           updated_at = excluded.updated_at`
      )
      .bind(conversationId, userId!, typing, typingUntil, now, now)
      .run();
  }

  return c.json({ success: true });
});

export { publishToUsers, realtimeEvent };
