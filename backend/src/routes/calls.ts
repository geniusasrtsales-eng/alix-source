import { Hono } from 'hono';
import { CreateCallSchema } from '@alix/shared';
import { authMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

function callNotificationType(action: 'joined' | 'left' | 'ended'): string {
  return action === 'ended' ? 'call_ended' : action === 'left' ? 'call_left' : 'call_joined';
}

async function emitCallNotification(
  db: any,
  callId: string,
  callType: 'voice' | 'video',
  participantIds: string[],
  actorId: string,
  action: 'joined' | 'left' | 'ended'
) {
  const now = new Date().toISOString();
  for (const pId of participantIds) {
    if (pId === actorId) continue;
    // notification_events row (used by realtime/events endpoint)
    await db
      .prepare(
        `INSERT INTO notification_events (id, user_id, event_type, payload_json, dedupe_key)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, dedupe_key) DO NOTHING`
      )
      .bind(
        crypto.randomUUID(),
        pId,
        'call',
        JSON.stringify({
          callId,
          callType,
          action,
          actorId,
          happenedAt: now,
        }),
        `call-${callId}-${pId}-${action}`
      )
      .run();
    // legacy notifications row
    await db
      .prepare(
        `INSERT INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        crypto.randomUUID(),
        pId,
        actorId,
        callNotificationType(action),
        callId,
        'call',
        `Your ${callType} call ${action === 'ended' ? 'ended' : action === 'left' ? 'ended' : 'was joined'}.`
      )
      .run();
  }
}

export const callRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/** * Initiate an audio or video call */
callRoutes.post('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = CreateCallSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid call request' }, 400);
  }

  const { conversation_id, participant_ids, call_type, is_group } = parseResult.data;
  const db = c.env.DB;
  const callId = `call_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  // Create call record
  await db
    .prepare("INSERT INTO calls (id, conversation_id, caller_id, call_type, is_group, status, started_at) VALUES (?, ?, ?, ?, ?, 'calling', ?)")
    .bind(callId, conversation_id || null, currentUser.id, call_type, is_group ? 1 : 0, now)
    .run();

  // Add caller as joined participant
  await db
    .prepare("INSERT INTO call_participants (id, call_id, user_id, status, joined_at) VALUES (?, ?, ?, 'joined', ?)")
    .bind(crypto.randomUUID(), callId, currentUser.id, now)
    .run();

  // Add invited participants
  const invitedIds: string[] = [];
  for (const pId of participant_ids) {
    if (pId === currentUser.id) continue;
    await db
      .prepare("INSERT INTO call_participants (id, call_id, user_id, status) VALUES (?, ?, ?, 'invited')")
      .bind(crypto.randomUUID(), callId, pId)
      .run();
    invitedIds.push(pId);
  }

  // Emit initial notification to invited participants
  await emitCallNotification(db, callId, callType, [currentUser.id, ...invitedIds], currentUser.id, 'joined');

  return c.json({
    success: true,
    data: {
      id: callId,
      call_type,
      is_group,
      status: 'calling',
      caller_id: currentUser.id,
      started_at: now,
    },
  });
});

/** * Get call details & participants */
callRoutes.get('/:id', authMiddleware, async (c) => {
  const callId = c.req.param('id');
  const db = c.env.DB;

  const call = await db
    .prepare(
      `SELECT c.id, c.conversation_id, c.caller_id, c.call_type, c.is_group, c.status, c.started_at, c.ended_at, c.duration_seconds,
              u.username as caller_username, u.full_name as caller_name, u.avatar_url as caller_avatar
       FROM calls c
       JOIN users u ON c.caller_id = u.id
       WHERE c.id = ?`
    )
    .bind(callId)
    .first<any>();

  if (!call) {
    return c.json({ success: false, error: 'Call not found' }, 404);
  }

  const participants = await db
    .prepare(
      `SELECT cp.id, cp.call_id, cp.user_id, cp.status, cp.joined_at, cp.left_at,
              u.username, u.full_name, u.avatar_url
       FROM call_participants cp
       JOIN users u ON cp.user_id = u.id
       WHERE cp.call_id = ?`
    )
    .bind(callId)
    .all<any>();

  return c.json({
    success: true,
    data: {
      ...call,
      is_group: Boolean(call.is_group),
      caller: {
        id: call.caller_id,
        username: call.caller_username,
        full_name: call.caller_name,
        avatar_url: call.caller_avatar,
      },
      participants: participants.results.map((p) => ({
        id: p.id,
        user_id: p.user_id,
        status: p.status,
        joined_at: p.joined_at,
        left_at: p.left_at,
        user: {
          id: p.user_id,
          username: p.username,
          full_name: p.full_name,
          avatar_url: p.avatar_url,
        },
      })),
    },
  });
});

/** * Join call */
callRoutes.post('/:id/join', authMiddleware, async (c) => {
  const callId = c.req.param('id');
  const currentUser = c.get('user')!;
  const db = c.env.DB;
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO call_participants (id, call_id, user_id, status, joined_at)
       VALUES (?, ?, ?, 'joined', ?)
       ON CONFLICT(call_id, user_id) DO UPDATE SET status = 'joined', joined_at = ?`
    )
    .bind(crypto.randomUUID(), callId, currentUser.id, now, now)
    .run();

  await db.prepare("UPDATE calls SET status = 'connected' WHERE id = ? AND status = 'calling'").bind(callId).run();

  // Emit notification to other participants
  const participants = await db
    .prepare('SELECT user_id FROM call_participants WHERE call_id = ?')
    .bind(callId)
    .all<{ user_id: string }>();

  const participantIds = Array.from(new Set(participants.results.map((p) => p.user_id)));
  const call = await db.prepare('SELECT call_type FROM calls WHERE id = ?').bind(callId).first<any>();
  await emitCallNotification(db, callId, call?.call_type || 'video', participantIds, currentUser.id, 'joined');

  return c.json({ success: true, message: 'Joined call' });
});

/** * Leave or decline call */
callRoutes.post('/:id/leave', authMiddleware, async (c) => {
  const callId = c.req.param('id');
  const currentUser = c.get('user')!;
  const db = c.env.DB;
  const now = new Date().toISOString();

  await db
    .prepare("UPDATE call_participants SET status = 'left', left_at = ? WHERE call_id = ? AND user_id = ?")
    .bind(now.toISOString(), callId, currentUser.id)
    .run();

  const participants = await db
    .prepare('SELECT user_id FROM call_participants WHERE call_id = ?')
    .bind(callId)
    .all<{ user_id: string }>();

  const participantIds = Array.from(new Set(participants.results.map((p) => p.user_id)));
  const call = await db.prepare('SELECT call_type FROM calls WHERE id = ?').bind(callId).first<any>();
  await emitCallNotification(db, callId, call?.call_type || 'video', participantIds, currentUser.id, 'left');

  return c.json({ success: true, message: 'Left call' });
});

/** * End call */
callRoutes.post('/:id/end', authMiddleware, async (c) => {
  const callId = c.req.param('id');
  const db = c.env.DB;
  const now = new Date();

  const call = await db.prepare('SELECT started_at, call_type FROM calls WHERE id = ?').bind(callId).first<any>();
  const callType = (call?.call_type || 'video') as 'voice' | 'video';
  let durationSeconds = 0;
  if (call && call.started_at) {
    durationSeconds = Math.max(0, Math.floor((now.getTime() - new Date(call.started_at).getTime()) / 1000));
  }

  await db
    .prepare("UPDATE calls SET status = 'ended', ended_at = ?, duration_seconds = ? WHERE id = ?")
    .bind(now.toISOString(), durationSeconds, callId)
    .run();

  const participants = await db
    .prepare('SELECT user_id FROM call_participants WHERE call_id = ?')
    .bind(callId)
    .all<{ user_id: string }>();

  const participantIds = Array.from(new Set(participants.results.map((p) => p.user_id)));
  await emitCallNotification(db, callId, callType, participantIds, c.get('user')!.id, 'ended');

  return c.json({ success: true, message: 'Call ended', duration_seconds: durationSeconds });
});
