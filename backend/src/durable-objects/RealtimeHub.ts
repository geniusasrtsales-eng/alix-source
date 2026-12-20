import type { Env } from '../types.js';
import {
  isConversationMember,
  presencePeerIds,
  publishToUsers,
  realtimeEvent,
  setPresence,
  type RealtimeEvent,
} from '../realtime/publish.js';

interface SocketAttachment {
  userId: string;
  connectionId: string;
  deviceId: string;
  lastPing: number;
  lastTypingAt?: number;
  lastTypingState?: boolean;
}

const STALE_AFTER_MS = 75_000;
const HEARTBEAT_ALARM_MS = 45_000;
const TYPING_THROTTLE_MS = 1_200;

/**
 * One Durable Object per **user**, not per message or conversation.
 *
 * It owns every live socket for that user (all tabs/devices), the user's
 * authoritative online presence, and routes private conversation events only
 * to the participants of that conversation. Messages are always persisted in
 * D1 before reaching this layer, so an evicted DO can never lose a message.
 */
export class RealtimeHub {
  constructor(private readonly ctx: DurableObjectState, private readonly env: Env) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const userId = request.headers.get('x-alix-user-id') ?? '';

    if (url.pathname === '/publish' && request.method === 'POST') {
      const body = (await request.json()) as { event?: RealtimeEvent };
      if (!body.event || typeof body.event.type !== 'string') {
        return Response.json({ ok: false, error: 'invalid event' }, { status: 400 });
      }
      this.broadcast(body.event);
      return Response.json({ ok: true, sockets: this.activeSockets().length });
    }

    if (url.pathname === '/snapshot') {
      return Response.json({
        online: this.activeSockets().length > 0,
        sockets: this.activeSockets().length,
      });
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }
    if (!userId) return new Response('Missing identity', { status: 401 });

    const wasOffline = this.activeSockets().length === 0;
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    const attachment: SocketAttachment = {
      userId,
      connectionId: crypto.randomUUID(),
      deviceId: url.searchParams.get('device') ?? 'web',
      lastPing: Date.now(),
    };
    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server);

    server.send(
      JSON.stringify(
        realtimeEvent('ready', {
          connectionId: attachment.connectionId,
          online: true,
          heartbeatMs: 25_000,
        })
      )
    );

    if (wasOffline) {
      await setPresence(this.env.DB, userId, true);
      await this.broadcastPresence(userId, true);
    }

    await this.ensureAlarm();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string') return;
    const attachment = ws.deserializeAttachment() as SocketAttachment | null;
    if (!attachment) return;

    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    attachment.lastPing = Date.now();
    const type = String(message.type ?? '');

    if (type === 'ping') {
      ws.serializeAttachment(attachment);
      ws.send(JSON.stringify({ type: 'pong', at: Date.now() }));
      return;
    }

    if (type === 'typing') {
      const conversationId = String(message.conversationId ?? '');
      const typing = Boolean(message.typing);
      if (!conversationId) return;
      const now = Date.now();
      // Coalesce keystrokes and duplicate stop events at the edge.
      if (
        attachment.lastTypingAt &&
        attachment.lastTypingState === typing &&
        now - attachment.lastTypingAt < TYPING_THROTTLE_MS
      ) {
        return;
      }
      attachment.lastTypingAt = now;
      attachment.lastTypingState = typing;
      ws.serializeAttachment(attachment);

      if (!(await isConversationMember(this.env.DB, conversationId, attachment.userId))) return;
      await this.publishToConversation(
        conversationId,
        attachment.userId,
        realtimeEvent('typing', { conversationId, userId: attachment.userId, typing })
      );
      return;
    }

    if (type === 'message:delivered') {
      const conversationId = String(message.conversationId ?? '');
      const messageId = String(message.messageId ?? '');
      if (!conversationId || !messageId) return;
      if (!(await isConversationMember(this.env.DB, conversationId, attachment.userId))) return;

      const now = new Date().toISOString();
      await this.env.DB.prepare(
        `INSERT INTO message_receipts (message_id, user_id, delivered_at)
         VALUES (?, ?, ?)
         ON CONFLICT(message_id, user_id) DO UPDATE SET delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at)`
      )
        .bind(messageId, attachment.userId, now)
        .run();

      await this.env.DB.prepare(
        `UPDATE notification_events SET status = 'delivered', delivered_at = ?
         WHERE user_id = ? AND dedupe_key = ? AND status = 'pending'`
      )
        .bind(now, attachment.userId, `msg:${messageId}`)
        .run();

      const sender = await this.env.DB.prepare('SELECT sender_id FROM messages WHERE id = ? AND conversation_id = ?')
        .bind(messageId, conversationId)
        .first<{ sender_id: string }>();
      if (sender && sender.sender_id !== attachment.userId) {
        await publishToUsers(
          this.env,
          [sender.sender_id],
          realtimeEvent('message:delivered', {
            conversationId,
            messageId,
            userId: attachment.userId,
            deliveredAt: now,
          })
        );
      }
      return;
    }

    if (type === 'conversation:read') {
      const conversationId = String(message.conversationId ?? '');
      if (!conversationId) return;
      if (!(await isConversationMember(this.env.DB, conversationId, attachment.userId))) return;
      await this.markConversationRead(conversationId, attachment.userId);
      return;
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      /* already closed */
    }
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.handleDisconnect(ws);
  }

  async alarm(): Promise<void> {
    const now = Date.now();
    for (const ws of this.activeSockets()) {
      const attachment = ws.deserializeAttachment() as SocketAttachment | null;
      if (!attachment) {
        try {
          ws.close(1000, 'stale');
        } catch {
          /* noop */
        }
        continue;
      }
      if (now - attachment.lastPing > STALE_AFTER_MS) {
        try {
          ws.close(1000, 'heartbeat timeout');
        } catch {
          /* noop */
        }
      }
    }
    if (this.activeSockets().length > 0) await this.ensureAlarm();
  }

  private activeSockets(): WebSocket[] {
    return this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.READY_STATE_OPEN);
  }

  private broadcast(event: RealtimeEvent): void {
    const data = JSON.stringify(event);
    for (const ws of this.activeSockets()) {
      try {
        ws.send(data);
      } catch {
        /* dead sockets are cleaned up by close/error handlers */
      }
    }
  }

  private async handleDisconnect(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as SocketAttachment | null;
    if (!attachment) return;
    if (this.activeSockets().length > 0) return;
    await setPresence(this.env.DB, attachment.userId, false);
    await this.broadcastPresence(attachment.userId, false);
  }

  private async broadcastPresence(userId: string, online: boolean): Promise<void> {
    const peers = await presencePeerIds(this.env.DB, userId);
    if (peers.length === 0) return;
    await publishToUsers(
      this.env,
      peers,
      realtimeEvent('presence', {
        userId,
        online,
        lastSeenAt: new Date().toISOString(),
      })
    );
  }

  private async publishToConversation(
    conversationId: string,
    excludeUserId: string,
    event: RealtimeEvent
  ): Promise<void> {
    const rows = await this.env.DB.prepare(
      'SELECT user_id FROM conversation_members WHERE conversation_id = ? AND user_id != ?'
    )
      .bind(conversationId, excludeUserId)
      .all<{ user_id: string }>();
    await publishToUsers(this.env, rows.results.map((row) => row.user_id), event);
  }

  private async markConversationRead(conversationId: string, userId: string): Promise<void> {
    const now = new Date().toISOString();
    await this.env.DB.prepare(
      'UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?'
    )
      .bind(now, conversationId, userId)
      .run();
    await this.env.DB.prepare(
      'UPDATE conversation_members SET last_read_message_id = (SELECT id FROM messages WHERE conversation_id = ? AND is_deleted = 0 ORDER BY created_at DESC LIMIT 1) WHERE conversation_id = ? AND user_id = ?'
    )
      .bind(conversationId, conversationId, userId)
      .run();

    const unread = await this.env.DB.prepare(
      `SELECT m.id, m.sender_id FROM messages m
       WHERE m.conversation_id = ? AND m.sender_id != ? AND m.is_deleted = 0
         AND m.created_at <= ?
         AND NOT EXISTS (SELECT 1 FROM message_receipts r WHERE r.message_id = m.id AND r.user_id = ? AND r.read_at IS NOT NULL)
       ORDER BY m.created_at DESC LIMIT 200`
    )
      .bind(conversationId, userId, now, userId)
      .all<{ id: string; sender_id: string }>();

    if (unread.results.length === 0) return;

    const statements = unread.results.map((row) =>
      this.env.DB.prepare(
        `INSERT INTO message_receipts (message_id, user_id, delivered_at, read_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(message_id, user_id) DO UPDATE SET
           delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at),
           read_at = COALESCE(message_receipts.read_at, excluded.read_at)`
      ).bind(row.id, userId, now, now)
    );
    await this.env.DB.batch(statements);

    await this.env.DB.prepare(
      'UPDATE conversation_members SET unread_count = 0 WHERE conversation_id = ? AND user_id = ?'
    )
      .bind(conversationId, userId)
      .run();

    await this.env.DB.prepare(
      `UPDATE notification_events SET status = 'read'
       WHERE user_id = ? AND event_type = 'message' AND status != 'read'
         AND json_extract(payload_json, '$.conversationId') = ?`
    )
      .bind(userId, conversationId)
      .run();

    const senders = [...new Set(unread.results.map((row) => row.sender_id))];
    await publishToUsers(
      this.env,
      senders,
      realtimeEvent('conversation:read', {
        conversationId,
        userId,
        readAt: now,
        messageIds: unread.results.map((row) => row.id),
      })
    );
  }

  private async ensureAlarm(): Promise<void> {
    const current = await this.ctx.storage.getAlarm();
    if (current === null) {
      await this.ctx.storage.setAlarm(Date.now() + HEARTBEAT_ALARM_MS);
    }
  }
}
