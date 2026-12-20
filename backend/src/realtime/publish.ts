import type { Env } from '../types.js';

/** Every pushed event carries a unique id so clients can de-duplicate. */
export interface RealtimeEvent {
  id: string;
  type: string;
  at: number;
  [key: string]: unknown;
}

export interface RealtimePublisher {
  publish(userIds: string[], event: RealtimeEvent): Promise<void> | void;
}

export function realtimeEvent(type: string, data: Record<string, unknown> = {}): RealtimeEvent {
  return { id: crypto.randomUUID(), type, at: Date.now(), ...data };
}

function unique(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}

/**
 * Fan an event out to every active device of every listed user.
 *
 * Production uses one `RealtimeHub` Durable Object per user, so multiple tabs
 * and devices receive the same event without creating a DO per message.
 */
export async function publishToUsers(env: Env, userIds: string[], event: RealtimeEvent): Promise<void> {
  const recipients = unique(userIds);
  if (recipients.length === 0) return;

  if (env.REALTIME_LOCAL) {
    await env.REALTIME_LOCAL.publish(recipients, event);
    return;
  }

  if (!env.PRESENCE) return;

  await Promise.all(
    recipients.map(async (userId) => {
      try {
        const stub = env.PRESENCE!.get(env.PRESENCE!.idFromName(userId));
        await stub.fetch('https://realtime.internal/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event }),
        });
      } catch (err) {
        // A single unavailable recipient must never fail the API request.
        console.error('Realtime publish failed', userId, (err as Error).message);
      }
    })
  );
}

/** Members of a conversation, optionally excluding one user (the actor). */
export async function conversationMemberIds(
  db: D1Database,
  conversationId: string,
  excludeUserId?: string
): Promise<string[]> {
  const rows = await db
    .prepare('SELECT user_id FROM conversation_members WHERE conversation_id = ?')
    .bind(conversationId)
    .all<{ user_id: string }>();
  return rows.results.map((row) => row.user_id).filter((id) => id !== excludeUserId);
}

export async function isConversationMember(db: D1Database, conversationId: string, userId: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT 1 AS ok FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .bind(conversationId, userId)
    .first<{ ok: number }>();
  return Boolean(row);
}

export async function publishToConversation(
  env: Env,
  conversationId: string,
  event: RealtimeEvent,
  excludeUserId?: string
): Promise<void> {
  const members = await conversationMemberIds(env.DB, conversationId, excludeUserId);
  await publishToUsers(env, members, event);
}

/** Persist an event for offline/reconnect delivery and duplicate suppression. */
export async function recordEvent(
  env: Env,
  userId: string,
  event: RealtimeEvent,
  dedupeKey: string,
  status: 'pending' | 'delivered' = 'pending'
): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO notification_events (id, user_id, event_type, payload_json, dedupe_key, status, created_at, delivered_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)`
    )
      .bind(
        event.id,
        userId,
        event.type,
        JSON.stringify(event),
        dedupeKey,
        status,
        status === 'delivered' ? new Date().toISOString() : null
      )
      .run();
  } catch (err) {
    console.error('Failed to record realtime event', (err as Error).message);
  }
}

export async function isUserOnline(env: Env, userId: string): Promise<boolean> {
  const row = await env.DB.prepare('SELECT status, last_seen_at FROM user_presence WHERE user_id = ?')
    .bind(userId)
    .first<{ status: string; last_seen_at: string }>();
  if (!row || row.status !== 'online') return false;
  // Guards against a crashed isolate that never sent its offline update.
  return Date.now() - new Date(row.last_seen_at).getTime() < 90_000;
}

/** Contacts whose online dot should react to this user's connection changes. */
export async function presencePeerIds(db: D1Database, userId: string): Promise<string[]> {
  const rows = await db
    .prepare(
      `SELECT DISTINCT other.user_id
       FROM conversation_members mine
       JOIN conversation_members other ON other.conversation_id = mine.conversation_id
       WHERE mine.user_id = ? AND other.user_id != ?`
    )
    .bind(userId, userId)
    .all<{ user_id: string }>();
  return rows.results.map((row) => row.user_id);
}

export async function setPresence(db: D1Database, userId: string, online: boolean): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO user_presence (user_id, status, last_seen_at, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET status = excluded.status,
         last_seen_at = excluded.last_seen_at, updated_at = excluded.updated_at`
    )
    .bind(userId, online ? 'online' : 'offline', now, now)
    .run();
}
