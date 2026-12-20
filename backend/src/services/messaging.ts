import type { D1Database } from '@cloudflare/workers-types';

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  content_type: string;
  media_url: string | null;
  media_duration_ms: number | null;
  media_mime_type: string | null;
  media_size_bytes: number | null;
  reply_to_message_id: string | null;
  shared_post_id: string | null;
  shared_profile_id: string | null;
  is_edited: number;
  is_deleted: number;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  client_id: string | null;
  username: string;
  full_name: string;
  avatar_url: string | null;
  is_verified: number;
}

export interface ReactionRow {
  id: string;
  message_id: string;
  user_id: string;
  reaction: string;
  created_at: string;
  username: string;
}

export interface ReceiptRow {
  message_id: string;
  user_id: string;
  delivered_at: string | null;
  read_at: string | null;
}

export interface SerializedMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  client_id: string | null;
  content: string;
  content_type: string;
  media_url: string | null;
  media_duration_ms: number | null;
  media_mime_type: string | null;
  media_size_bytes: number | null;
  reply_to_message_id: string | null;
  shared_post_id: string | null;
  shared_profile_id: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  sender: {
    id: string;
    username: string;
    full_name: string;
    avatar_url: string | null;
    is_verified: boolean;
  };
  reactions: Array<{ id: string; message_id: string; user_id: string; reaction: string; created_at: string }>;
  delivered_to: string[];
  read_by: string[];
  status: 'sent' | 'delivered' | 'read';
}

export const MESSAGE_SELECT = `
  SELECT m.id, m.conversation_id, m.sender_id, m.content, m.content_type, m.media_url,
         m.media_duration_ms, m.media_mime_type, m.media_size_bytes,
         m.reply_to_message_id, m.shared_post_id, m.shared_profile_id,
         m.is_edited, m.is_deleted, m.created_at, m.updated_at, m.edited_at, m.client_id,
         u.username, u.full_name, u.avatar_url, u.is_verified
  FROM messages m
  JOIN users u ON u.id = m.sender_id
`;

export function serializeMessage(
  row: MessageRow,
  viewerId: string,
  reactions: ReactionRow[] = [],
  receipts: ReceiptRow[] = []
): SerializedMessage {
  const delivered = receipts.filter((r) => r.delivered_at).map((r) => r.user_id);
  const read = receipts.filter((r) => r.read_at).map((r) => r.user_id);
  const status: SerializedMessage['status'] =
    row.sender_id === viewerId
      ? read.length > 0
        ? 'read'
        : delivered.length > 0
          ? 'delivered'
          : 'sent'
      : 'sent';

  return {
    id: row.id,
    conversation_id: row.conversation_id,
    sender_id: row.sender_id,
    client_id: row.client_id,
    content: row.content,
    content_type: row.content_type,
    media_url: row.media_url,
    media_duration_ms: row.media_duration_ms,
    media_mime_type: row.media_mime_type,
    media_size_bytes: row.media_size_bytes,
    reply_to_message_id: row.reply_to_message_id,
    shared_post_id: row.shared_post_id,
    shared_profile_id: row.shared_profile_id,
    is_edited: Boolean(row.is_edited),
    is_deleted: Boolean(row.is_deleted),
    created_at: row.created_at,
    updated_at: row.updated_at,
    edited_at: row.edited_at,
    sender: {
      id: row.sender_id,
      username: row.username,
      full_name: row.full_name,
      avatar_url: row.avatar_url,
      is_verified: Boolean(row.is_verified),
    },
    reactions: reactions.map((r) => ({
      id: r.id,
      message_id: r.message_id,
      user_id: r.user_id,
      reaction: r.reaction,
      created_at: r.created_at,
    })),
    delivered_to: delivered,
    read_by: read,
    status,
  };
}

/** Loads reactions and receipts for a page of messages in two queries. */
export async function hydrateMessages(
  db: D1Database,
  rows: MessageRow[],
  viewerId: string
): Promise<SerializedMessage[]> {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => '?').join(',');
  const ids = rows.map((row) => row.id);

  const [reactionRows, receiptRows] = await Promise.all([
    db
      .prepare(
        `SELECT r.id, r.message_id, r.user_id, r.reaction, r.created_at, u.username
         FROM message_reactions r JOIN users u ON u.id = r.user_id
         WHERE r.message_id IN (${placeholders})
         ORDER BY r.created_at ASC`
      )
      .bind(...ids)
      .all<ReactionRow>(),
    db
      .prepare(
        `SELECT message_id, user_id, delivered_at, read_at
         FROM message_receipts WHERE message_id IN (${placeholders})`
      )
      .bind(...ids)
      .all<ReceiptRow>(),
  ]);

  const reactionsByMessage = new Map<string, ReactionRow[]>();
  for (const reaction of reactionRows.results) {
    const list = reactionsByMessage.get(reaction.message_id) ?? [];
    list.push(reaction);
    reactionsByMessage.set(reaction.message_id, list);
  }
  const receiptsByMessage = new Map<string, ReceiptRow[]>();
  for (const receipt of receiptRows.results) {
    const list = receiptsByMessage.get(receipt.message_id) ?? [];
    list.push(receipt);
    receiptsByMessage.set(receipt.message_id, list);
  }

  return rows.map((row) =>
    serializeMessage(
      row,
      viewerId,
      reactionsByMessage.get(row.id) ?? [],
      receiptsByMessage.get(row.id) ?? []
    )
  );
}

/**
 * Marks messages in a conversation as delivered/read for one user and returns
 * the affected messages so the caller can publish precise receipts.
 */
export async function markMessagesRead(
  db: D1Database,
  conversationId: string,
  userId: string
): Promise<{ messageIds: string[]; senderIds: string[]; readAt: string }> {
  const readAt = new Date().toISOString();
  const unread = await db
    .prepare(
      `SELECT m.id, m.sender_id FROM messages m
       WHERE m.conversation_id = ? AND m.sender_id != ? AND m.is_deleted = 0
         AND NOT EXISTS (
           SELECT 1 FROM message_receipts r
           WHERE r.message_id = m.id AND r.user_id = ? AND r.read_at IS NOT NULL
         )
       ORDER BY m.created_at DESC LIMIT 300`
    )
    .bind(conversationId, userId, userId)
    .all<{ id: string; sender_id: string }>();

  if (unread.results.length === 0) {
    await db
      .prepare('UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?')
      .bind(readAt, conversationId, userId)
      .run();
    return { messageIds: [], senderIds: [], readAt };
  }

  await db.batch(
    unread.results.map((row) =>
      db
        .prepare(
          `INSERT INTO message_receipts (message_id, user_id, delivered_at, read_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(message_id, user_id) DO UPDATE SET
             delivered_at = COALESCE(message_receipts.delivered_at, excluded.delivered_at),
             read_at = COALESCE(message_receipts.read_at, excluded.read_at)`
        )
        .bind(row.id, userId, readAt, readAt)
    )
  );

  await db
    .prepare(
      `UPDATE conversation_members
       SET last_read_at = ?, last_read_message_id = (
         SELECT id FROM messages WHERE conversation_id = ? AND is_deleted = 0
         ORDER BY created_at DESC LIMIT 1
       )
       WHERE conversation_id = ? AND user_id = ?`
    )
    .bind(readAt, conversationId, conversationId, userId)
    .run();

  await db
    .prepare(
      `UPDATE notification_events SET status = 'read'
       WHERE user_id = ? AND event_type = 'message' AND status != 'read'
         AND json_extract(payload_json, '$.conversationId') = ?`
    )
    .bind(userId, conversationId)
    .run();

  return {
    messageIds: unread.results.map((row) => row.id),
    senderIds: [...new Set(unread.results.map((row) => row.sender_id))],
    readAt,
  };
}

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

export async function getMessageById(
  db: D1Database,
  conversationId: string,
  messageId: string
): Promise<MessageRow | null> {
  return db
    .prepare(`${MESSAGE_SELECT} WHERE m.id = ? AND m.conversation_id = ?`)
    .bind(messageId, conversationId)
    .first<MessageRow>();
}
