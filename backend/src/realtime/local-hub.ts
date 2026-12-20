import type { WebSocket } from 'ws';
import type { D1DatabaseCompat } from '../utils/db.js';
import {
  isConversationMember,
  presencePeerIds,
  realtimeEvent,
  setPresence,
  type RealtimeEvent,
  type RealtimePublisher,
} from './publish.js';

interface LocalClient {
  ws: WebSocket;
  userId: string;
  connectionId: string;
  lastPing: number;
  lastTypingAt?: number;
  lastTypingState?: boolean;
}

const STALE_AFTER_MS = 75_000;
const TYPING_THROTTLE_MS = 1_200;

/**
 * In-process equivalent of the `RealtimeHub` Durable Object for local
 * development and the integration test suite. It implements the same wire
 * protocol so the React client behaves identically against either runtime.
 */
export class LocalRealtimeHub implements RealtimePublisher {
  private clients = new Map<WebSocket, LocalClient>();
  private byUser = new Map<string, Set<WebSocket>>();
  private heartbeat: ReturnType<typeof setInterval>;

  constructor(private readonly db: D1DatabaseCompat) {
    this.heartbeat = setInterval(() => this.sweepStale(), 30_000);
    this.heartbeat.unref?.();
  }

  async connect(userId: string, ws: WebSocket): Promise<void> {
    const wasOffline = !this.byUser.get(userId)?.size;
    const client: LocalClient = {
      ws,
      userId,
      connectionId: crypto.randomUUID(),
      lastPing: Date.now(),
    };
    this.clients.set(ws, client);
    const set = this.byUser.get(userId) ?? new Set<WebSocket>();
    set.add(ws);
    this.byUser.set(userId, set);

    this.send(ws, realtimeEvent('ready', { connectionId: client.connectionId, online: true }));

    if (wasOffline) {
      await setPresence(this.db as unknown as D1Database, userId, true);
      await this.broadcastPresence(userId, true);
    }

    ws.on('pong', () => {
      client.lastPing = Date.now();
    });
    ws.on('message', (data) => {
      void this.handleMessage(ws, data.toString());
    });
    ws.on('close', () => void this.disconnect(ws));
    ws.on('error', () => void this.disconnect(ws));
  }

  async disconnect(ws: WebSocket): Promise<void> {
    const client = this.clients.get(ws);
    if (!client) return;
    this.clients.delete(ws);
    const set = this.byUser.get(client.userId);
    set?.delete(ws);
    if (set && set.size === 0) {
      this.byUser.delete(client.userId);
      await setPresence(this.db as unknown as D1Database, client.userId, false);
      await this.broadcastPresence(client.userId, false);
    }
  }

  publish(userIds: string[], event: RealtimeEvent): void {
    const data = JSON.stringify(event);
    for (const userId of new Set(userIds)) {
      for (const ws of this.byUser.get(userId) ?? []) {
        if (ws.readyState === 1) {
          try {
            ws.send(data);
          } catch {
            /* closed between lookup and send */
          }
        }
      }
    }
  }

  private async handleMessage(ws: WebSocket, raw: string): Promise<void> {
    const client = this.clients.get(ws);
    if (!client) return;
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }
    client.lastPing = Date.now();
    const type = String(message.type ?? '');

    if (type === 'ping') {
      this.send(ws, { type: 'pong', at: Date.now() });
      return;
    }

    if (type === 'typing') {
      const conversationId = String(message.conversationId ?? '');
      if (!conversationId) return;
      const typing = Boolean(message.typing);
      const now = Date.now();
      if (
        client.lastTypingAt &&
        client.lastTypingState === typing &&
        now - client.lastTypingAt < TYPING_THROTTLE_MS
      ) {
        return;
      }
      client.lastTypingAt = now;
      client.lastTypingState = typing;
      if (!(await isConversationMember(this.db as unknown as D1Database, conversationId, client.userId))) return;
      const peers = await this.conversationPeers(conversationId, client.userId);
      this.publish(
        peers,
        realtimeEvent('typing', { conversationId, userId: client.userId, typing })
      );
      return;
    }

    if (type === 'message:delivered') {
      const conversationId = String(message.conversationId ?? '');
      const messageId = String(message.messageId ?? '');
      if (!conversationId || !messageId) return;
      if (!(await isConversationMember(this.db as unknown as D1Database, conversationId, client.userId))) return;

      const now = new Date().toISOString();
      await this.db
        .prepare(
          `INSERT INTO message_receipts (message_id, user_id, delivered_at)
           VALUES (?, ?, ?)
           ON CONFLICT(message_id, user_id) DO UPDATE SET delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at)`
        )
        .bind(messageId, client.userId, now)
        .run();

      const sender = await this.db
        .prepare('SELECT sender_id FROM messages WHERE id = ? AND conversation_id = ?')
        .bind(messageId, conversationId)
        .first<{ sender_id: string }>();
      if (sender && sender.sender_id !== client.userId) {
        this.publish(
          [sender.sender_id],
          realtimeEvent('message:delivered', {
            conversationId,
            messageId,
            userId: client.userId,
            deliveredAt: now,
          })
        );
      }
      return;
    }

    if (type === 'conversation:read') {
      const conversationId = String(message.conversationId ?? '');
      if (!conversationId) return;
      if (!(await isConversationMember(this.db as unknown as D1Database, conversationId, client.userId))) return;
      await this.markRead(conversationId, client.userId);
    }
  }

  private async markRead(conversationId: string, userId: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?')
      .bind(now, conversationId, userId)
      .run();

    const unread = await this.db
      .prepare(
        `SELECT m.id, m.sender_id FROM messages m
         WHERE m.conversation_id = ? AND m.sender_id != ? AND m.is_deleted = 0 AND m.created_at <= ?
           AND NOT EXISTS (SELECT 1 FROM message_receipts r WHERE r.message_id = m.id AND r.user_id = ? AND r.read_at IS NOT NULL)
         ORDER BY m.created_at DESC LIMIT 200`
      )
      .bind(conversationId, userId, now, userId)
      .all<{ id: string; sender_id: string }>();

    if (unread.results.length === 0) return;

    await this.db.batch(
      unread.results.map((row) =>
        this.db
          .prepare(
            `INSERT INTO message_receipts (message_id, user_id, delivered_at, read_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(message_id, user_id) DO UPDATE SET
               delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at),
               read_at = COALESCE(message_receipts.read_at, excluded.read_at)`
          )
          .bind(row.id, userId, now, now)
      )
    );

    await this.db
      .prepare('UPDATE conversation_members SET unread_count = 0 WHERE conversation_id = ? AND user_id = ?')
      .bind(conversationId, userId)
      .run();

    const senders = [...new Set(unread.results.map((row) => row.sender_id))];
    this.publish(
      senders,
      realtimeEvent('conversation:read', {
        conversationId,
        userId,
        readAt: now,
        messageIds: unread.results.map((row) => row.id),
      })
    );
  }

  private async broadcastPresence(userId: string, online: boolean): Promise<void> {
    const peers = await presencePeerIds(this.db as unknown as D1Database, userId);
    this.publish(
      peers,
      realtimeEvent('presence', { userId, online, lastSeenAt: new Date().toISOString() })
    );
  }

  private async conversationPeers(conversationId: string, userId: string): Promise<string[]> {
    const rows = await this.db
      .prepare('SELECT user_id FROM conversation_members WHERE conversation_id = ? AND user_id != ?')
      .bind(conversationId, userId)
      .all<{ user_id: string }>();
    return rows.results.map((row) => row.user_id);
  }

  private send(ws: WebSocket, event: RealtimeEvent | Record<string, unknown>): void {
    if (ws.readyState !== 1) return;
    try {
      ws.send(JSON.stringify(event));
    } catch {
      /* noop */
    }
  }

  private sweepStale(): void {
    const now = Date.now();
    for (const [ws, client] of this.clients) {
      if (now - client.lastPing > STALE_AFTER_MS) {
        try {
          ws.terminate();
        } catch {
          /* noop */
        }
        void this.disconnect(ws);
        continue;
      }
      try {
        ws.ping();
      } catch {
        /* noop */
      }
    }
  }
}
