import { Hono } from 'hono';
import { SendMessageSchema } from '@alix/shared';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const conversationRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * List conversations for current user
 */
conversationRoutes.get('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const convList = await db
    .prepare(
      `SELECT c.id, c.is_group, c.title, c.avatar_url, c.updated_at,
              cm.role, cm.last_read_message_id, cm.last_read_at
       FROM conversations c
       JOIN conversation_members cm ON c.id = cm.conversation_id
       WHERE cm.user_id = ?
       ORDER BY c.updated_at DESC`
    )
    .bind(currentUser.id)
    .all<any>();

  const result = await Promise.all(
    convList.results.map(async (conv) => {
      // Get other members
      const members = await db
        .prepare(
          `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified
           FROM conversation_members cm
           JOIN users u ON cm.user_id = u.id
           WHERE cm.conversation_id = ?`
        )
        .bind(conv.id)
        .all<any>();

      // Get last message
      const lastMsg = await db
        .prepare(
          `SELECT id, sender_id, content, content_type, created_at
           FROM messages
           WHERE conversation_id = ? AND is_deleted = 0
           ORDER BY created_at DESC LIMIT 1`
        )
        .bind(conv.id)
        .first<any>();

      // Count unread
      let unreadCount = 0;
      if (lastMsg && (!conv.last_read_at || new Date(conv.last_read_at) < new Date(lastMsg.created_at))) {
        const countRes = await db
          .prepare('SELECT COUNT(*) as count FROM messages WHERE conversation_id = ? AND created_at > ? AND sender_id != ?')
          .bind(conv.id, conv.last_read_at || '1970-01-01', currentUser.id)
          .first<any>();
        unreadCount = countRes?.count || 0;
      }

      return {
        id: conv.id,
        is_group: Boolean(conv.is_group),
        title: conv.title,
        avatar_url: conv.avatar_url,
        updated_at: conv.updated_at,
        members: members.results.map((m) => ({ ...m, is_verified: Boolean(m.is_verified) })),
        last_message: lastMsg || null,
        unread_count: unreadCount,
      };
    })
  );

  return c.json({ success: true, data: result });
});

/**
 * Start or retrieve a conversation
 */
conversationRoutes.post('/', authMiddleware, async (c) => {
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const recipientId = body.recipient_id;
  const isGroup = Boolean(body.is_group);
  const memberIds: string[] = body.member_ids || (recipientId ? [recipientId] : []);
  const title = body.title || null;
  const db = c.env.DB;

  if (!isGroup && recipientId) {
    // Check if 1-to-1 conversation already exists
    const existing = await db
      .prepare(
        `SELECT c.id FROM conversations c
         JOIN conversation_members cm1 ON c.id = cm1.conversation_id AND cm1.user_id = ?
         JOIN conversation_members cm2 ON c.id = cm2.conversation_id AND cm2.user_id = ?
         WHERE c.is_group = 0 LIMIT 1`
      )
      .bind(currentUser.id, recipientId)
      .first<any>();

    if (existing) {
      return c.json({ success: true, data: { id: existing.id } });
    }
  }

  // Create new conversation
  const convId = `cnv_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare('INSERT INTO conversations (id, is_group, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .bind(convId, isGroup ? 1 : 0, title, now, now)
    .run();

  // Add current user as admin
  await db
    .prepare('INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, "admin", ?)')
    .bind(convId, currentUser.id, now)
    .run();

  // Add other members
  for (const mId of memberIds) {
    if (mId === currentUser.id) continue;
    await db
      .prepare('INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, "member", ?)')
      .bind(convId, mId, now)
      .run();
  }

  return c.json({ success: true, data: { id: convId } });
});

/**
 * Get messages in a conversation
 */
conversationRoutes.get('/:id/messages', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const cursor = c.req.query('cursor');
  const limit = Math.min(parseInt(c.req.query('limit') || '30', 10), 50);
  const db = c.env.DB;

  // Membership check (also fetches this member's clear marker)
  const memberCheck = await db.prepare('SELECT cleared_at FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first<any>();
  if (!memberCheck) {
    return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);
  }

  let query = `
    SELECT m.id, m.conversation_id, m.sender_id, m.content, m.content_type, m.media_url,
           m.media_thumbnail_url,
           m.reply_to_message_id, m.shared_post_id, m.is_edited, m.is_deleted, m.created_at,
           u.username, u.full_name, u.avatar_url, u.is_verified
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.conversation_id = ? AND m.is_deleted = 0 AND m.created_at > ?
  `;
  const params: any[] = [convId, memberCheck.cleared_at || '1970-01-01T00:00:00.000Z'];

  if (cursor) {
    query += ` AND m.created_at < ?`;
    params.push(cursor);
  }

  query += ` ORDER BY m.created_at DESC LIMIT ?`;
  params.push(limit + 1);

  const raw = await db.prepare(query).bind(...params).all<any>();
  const hasMore = raw.results.length > limit;
  const items = (hasMore ? raw.results.slice(0, limit) : raw.results).reverse(); // Return in chronological order
  const nextCursor = items.length > 0 ? items[0].created_at : null;

  const formatted = items.map((m) => ({
    id: m.id,
    conversation_id: m.conversation_id,
    sender_id: m.sender_id,
    content: m.content,
    content_type: m.content_type,
    media_url: m.media_url,
    media_thumbnail_url: m.media_thumbnail_url || null,
    reply_to_message_id: m.reply_to_message_id,
    shared_post_id: m.shared_post_id,
    is_edited: Boolean(m.is_edited),
    created_at: m.created_at,
    sender: {
      id: m.sender_id,
      username: m.username,
      full_name: m.full_name,
      avatar_url: m.avatar_url,
      is_verified: Boolean(m.is_verified),
    },
  }));

  return c.json({
    success: true,
    data: formatted,
    next_cursor: hasMore ? nextCursor : null,
    has_more: hasMore,
  });
});

/**
 * Send message in a conversation
 */
conversationRoutes.post('/:id/messages', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const parseResult = SendMessageSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid message' }, 400);
  }

  const { content, content_type, media_url, media_thumbnail_url, reply_to_message_id, shared_post_id } = parseResult.data;
  const db = c.env.DB;

  // Membership check
  const memberCheck = await db.prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first();
  if (!memberCheck) {
    return c.json({ success: false, error: 'Unauthorized' }, 403);
  }

  const msgId = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO messages (id, conversation_id, sender_id, content, content_type, media_url, media_thumbnail_url, reply_to_message_id, shared_post_id, is_edited, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
    )
    .bind(msgId, convId, currentUser.id, content || '', content_type, media_url || null, media_thumbnail_url || null, reply_to_message_id || null, shared_post_id || null, now, now)
    .run();

  // Update conversation timestamp
  await db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').bind(now, convId).run();

  // Mark read for sender
  await db.prepare('UPDATE conversation_members SET last_read_message_id = ?, last_read_at = ? WHERE conversation_id = ? AND user_id = ?').bind(msgId, now, convId, currentUser.id).run();

  const messageResponse = {
    id: msgId,
    conversation_id: convId,
    sender_id: currentUser.id,
    content: content || '',
    content_type,
    media_url: media_url || null,
    media_thumbnail_url: media_thumbnail_url || null,
    reply_to_message_id: reply_to_message_id || null,
    shared_post_id: shared_post_id || null,
    is_edited: false,
    created_at: now,
    sender: {
      id: currentUser.id,
      username: currentUser.username,
      full_name: currentUser.full_name,
      avatar_url: currentUser.avatar_url,
      is_verified: currentUser.is_verified,
    },
  };

  // If Durable Objects are configured, broadcast message to active WebSocket connections
  if (c.env.CHAT_ROOM) {
    try {
      const roomObjectId = c.env.CHAT_ROOM.idFromName(convId);
      const roomStub = c.env.CHAT_ROOM.get(roomObjectId);
      await roomStub.fetch(
        new Request('http://internal/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'new_message', message: messageResponse }),
        })
      );
    } catch (e) {
      // DO is non-blocking
    }
  }

  return c.json({ success: true, data: messageResponse });
});

/**
 * Mark conversation as read
 */
conversationRoutes.post('/:id/read', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const db = c.env.DB;
  const now = new Date().toISOString();

  await db.prepare('UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?').bind(now, convId, currentUser.id).run();

  return c.json({ success: true });
});

/**
 * Send/typing indicator for a conversation
 */
conversationRoutes.post('/:id/typing', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const typing = Boolean(body.typing);
  const db = c.env.DB;

  // Enrollment / membership check for the conversation
  const memberCheck = await db
    .prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .bind(convId, currentUser.id)
    .first();
  if (!memberCheck) {
    return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);
  }

  // Persist a lightweight per-user typing cursor (observer/online-staleness friendly)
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
    .bind(convId, currentUser.id, typing, typingUntil, now, now)
    .run();

  // Broadcast to live sockets when the realtime Durable Object / hub is configured
  if (c.env.CHAT_ROOM) {
    try {
      const roomObjectId = c.env.CHAT_ROOM.idFromName(convId);
      const roomStub = c.env.CHAT_ROOM.get(roomObjectId);
      await roomStub.fetch(
        new Request('http://internal/realtime/typing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: convId, userId: currentUser.id, typing }),
        })
      );
    } catch (e) {
      // Non-blocking for typing intent
    }
  }

  return c.json({ success: true, typing });
});

/**
 * Thread chat preferences: theme, wallpaper, and appearance
 * Persisted per-conversation; defaults fall back to user preferences.
 */
conversationRoutes.get('/:id/preferences', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  // Membership check
  const memberCheck = await db.prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first();
  if (!memberCheck) return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);

  const pref = await db.prepare(
    `SELECT theme_id, palette, wallpaper_id, wallpaper_type, wallpaper_url, wallpaper_blur, wallpaper_brightness, is_enabled
     FROM conversation_preferences WHERE conversation_id = ? AND user_id = ?`
  ).bind(convId, currentUser.id).first<any>();

  const themes = [
    { id: 'classic', name: 'ALIX Classic', description: 'Original dark navy and electric blue', colors: { bg: '#101B35', bgLight: '#162344', incoming: '#FFFFFF', incomingBg: '#F1F5F9', accent: '#2563EB', accentLight: '#3B82F6', text: '#101B35', textOnAccent: '#FFFFFF' } },
    { id: 'midnight', name: 'Midnight', description: 'Deep black and charcoal', colors: { bg: '#0F172A', bgLight: '#1E293B', incoming: '#FFFFFF', incomingBg: '#334155', accent: '#3B82F6', accentLight: '#60A5FA', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'ocean', name: 'Ocean', description: 'Deep blue and turquoise', colors: { bg: '#0C1F3A', bgLight: '#1E3A5F', incoming: '#FFFFFF', incomingBg: '#E0F2FE', accent: '#0284C7', accentLight: '#38BDF8', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'emerald', name: 'Emerald', description: 'Dark green and emerald', colors: { bg: '#0F2A24', bgLight: '#14332B', incoming: '#FFFFFF', incomingBg: '#ECFCF2', accent: '#10B981', accentLight: '#34D399', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'lavender', name: 'Lavender', description: 'Muted purple and violet', colors: { bg: '#1E1B3D', bgLight: '#2A2353', incoming: '#FFFFFF', incomingBg: '#EDE9FE', accent: '#7C3AED', accentLight: '#A78BFA', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'rose', name: 'Rose', description: 'Soft pink and deep rose', colors: { bg: '#2A1021', bgLight: '#3A1A2A', incoming: '#FFFFFF', incomingBg: '#FCE7F3', accent: '#F472B6', accentLight: '#F9A8D4', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'sunset', name: 'Sunset', description: 'Warm orange and amber', colors: { bg: '#2A1F14', bgLight: '#3D2F1D', incoming: '#FFFFFF', incomingBg: '#FEF3C7', accent: '#F59E0B', accentLight: '#FBBF24', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'light', name: 'Light', description: 'Clean white and soft grey', colors: { bg: '#F8FAFC', bgLight: '#FFFFFF', incoming: '#101B35', incomingBg: '#E2E8F0', accent: '#2563EB', accentLight: '#3B82F6', text: '#101B35', textOnAccent: '#FFFFFF' } },
  ];

  const theme = themes.find((t) => t.id === pref?.theme_id) ?? themes[0];

  return c.json({
    success: true,
    data: {
      theme,
      palette: pref?.theme_id ? theme.colors : null,
      paletteCustom: pref?.theme_id && pref?.palette ? JSON.parse(pref.palette) : null,
      wallpaperId: pref?.wallpaper_id ?? null,
      wallpaperType: pref?.wallpaper_type ?? 'none',
      wallpaperUrl: pref?.wallpaper_url ?? null,
      wallpaperBlur: pref?.wallpaper_blur ?? 0,
      wallpaperBrightness: pref?.wallpaper_brightness ?? 1,
      isEnabled: pref?.is_enabled ?? 1,
    },
  });
});

conversationRoutes.post('/:id/preferences', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const db = c.env.DB;

  // Membership check
  const memberCheck = await db.prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first();
  if (!memberCheck) return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);

  const { themeId, palette, paletteCustom, wallpaperId, wallpaperType, wallpaperUrl, wallpaperBlur, wallpaperBrightness, isEnabled } = body;

  const validThemes = ['classic', 'midnight', 'ocean', 'emerald', 'lavender', 'rose', 'sunset', 'light', 'custom'];
  if (themeId && !validThemes.includes(themeId)) {
    return c.json({ success: false, error: 'Invalid theme selection' }, 400);
  }

  let paletteJson: string | null = null;
  if (paletteCustom) {
    try {
      const parsed = JSON.parse(paletteCustom);
      if (typeof parsed === 'object') paletteJson = JSON.stringify(parsed);
    } catch {
      return c.json({ success: false, error: 'Invalid palette JSON' }, 400);
    }
  }

  const now = new Date().toISOString();
  await db.prepare(
    `INSERT INTO conversation_preferences (conversation_id, user_id, theme_id, palette, wallpaper_id, wallpaper_type, wallpaper_url, wallpaper_blur, wallpaper_brightness, is_enabled, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(conversation_id, user_id) DO UPDATE SET
       theme_id = excluded.theme_id,
       palette = excluded.palette,
       wallpaper_id = excluded.wallpaper_id,
       wallpaper_type = excluded.wallpaper_type,
       wallpaper_url = excluded.wallpaper_url,
       wallpaper_blur = excluded.wallpaper_blur,
       wallpaper_brightness = excluded.wallpaper_brightness,
       is_enabled = excluded.is_enabled,
       updated_at = excluded.updated_at`
  )
    .bind(
      convId,
      currentUser.id,
      themeId ?? 'classic',
      paletteJson ?? '{}',
      wallpaperId ?? null,
      wallpaperType ?? 'none',
      wallpaperUrl ?? null,
      wallpaperBlur ?? 0,
      wallpaperBrightness ?? 1,
      isEnabled ?? 1,
      now,
    )
    .run();

  return c.json({ success: true });
});

conversationRoutes.get('/themes', optionalAuthMiddleware, async (c) => {
  const themes = [
    { id: 'classic', name: 'ALIX Classic', description: 'Original dark navy and electric blue', colors: { bg: '#101B35', bgLight: '#162344', incoming: '#FFFFFF', incomingBg: '#F1F5F9', accent: '#2563EB', accentLight: '#3B82F6', text: '#101B35', textOnAccent: '#FFFFFF' } },
    { id: 'midnight', name: 'Midnight', description: 'Deep black and charcoal', colors: { bg: '#0F172A', bgLight: '#1E293B', incoming: '#FFFFFF', incomingBg: '#334155', accent: '#3B82F6', accentLight: '#60A5FA', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'ocean', name: 'Ocean', description: 'Deep blue and turquoise', colors: { bg: '#0C1F3A', bgLight: '#1E3A5F', incoming: '#FFFFFF', incomingBg: '#E0F2FE', accent: '#0284C7', accentLight: '#38BDF8', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'emerald', name: 'Emerald', description: 'Dark green and emerald', colors: { bg: '#0F2A24', bgLight: '#14332B', incoming: '#FFFFFF', incomingBg: '#ECFCF2', accent: '#10B981', accentLight: '#34D399', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'lavender', name: 'Lavender', description: 'Muted purple and violet', colors: { bg: '#1E1B3D', bgLight: '#2A2353', incoming: '#FFFFFF', incomingBg: '#EDE9FE', accent: '#7C3AED', accentLight: '#A78BFA', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'rose', name: 'Rose', description: 'Soft pink and deep rose', colors: { bg: '#2A1021', bgLight: '#3A1A2A', incoming: '#FFFFFF', incomingBg: '#FCE7F3', accent: '#F472B6', accentLight: '#F9A8D4', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'sunset', name: 'Sunset', description: 'Warm orange and amber', colors: { bg: '#2A1F14', bgLight: '#3D2F1D', incoming: '#FFFFFF', incomingBg: '#FEF3C7', accent: '#F59E0B', accentLight: '#FBBF24', text: '#F8FAFC', textOnAccent: '#FFFFFF' } },
    { id: 'light', name: 'Light', description: 'Clean white and soft grey', colors: { bg: '#F8FAFC', bgLight: '#FFFFFF', incoming: '#101B35', incomingBg: '#E2E8F0', accent: '#2563EB', accentLight: '#3B82F6', text: '#101B35', textOnAccent: '#FFFFFF' } },
  ];
  return c.json({ success: true, data: themes });
});

conversationRoutes.get('/:id/thread', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  // Membership check
  const memberCheck = await db.prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first();
  if (!memberCheck) return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);

  const pref = await db.prepare(
    `SELECT theme_id, palette, paletteCustom, wallpaper_id, wallpaper_type, wallpaper_url, wallpaper_blur, wallpaper_brightness, is_enabled, updated_at
     FROM conversation_preferences WHERE conversation_id = ? AND user_id = ?`
  ).bind(convId, currentUser.id).first<any>();

  const clearedRow = await db.prepare('SELECT cleared_at FROM conversation_members WHERE conversation_id = ? AND user_id = ?').bind(convId, currentUser.id).first<any>();
  const lastMsg = await db
    .prepare('SELECT id, content, content_type, media_url, created_at, is_edited, is_deleted FROM messages WHERE conversation_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1')
    .bind(convId, clearedRow?.cleared_at || '1970-01-01T00:00:00.000Z')
    .first<any>();

  return c.json({
    success: true,
    data: {
      id: convId,
      theme: pref?.theme_id ?? null,
      palette: pref?.palette ?? null,
      wallpaperId: pref?.wallpaper_id ?? null,
      wallpaperType: pref?.wallpaper_type ?? 'none',
      wallpaperUrl: pref?.wallpaper_url ?? null,
      wallpaperBlur: pref?.wallpaper_blur ?? 0,
      wallpaperBrightness: pref?.wallpaper_brightness ?? 1,
      isEnabled: pref?.is_enabled ?? 1,
      updatedAt: pref?.updated_at ?? null,
      lastMessage: lastMsg ? { id: lastMsg.id, content: lastMsg.content, media_url: lastMsg.media_url, content_type: lastMsg.content_type, created_at: lastMsg.created_at } : null,
    },
  });
});

/**
 * Get a single conversation (with members) for the current user
 */
conversationRoutes.get('/:id', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const membership = await db
    .prepare('SELECT role, last_read_message_id, last_read_at, cleared_at FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .bind(convId, currentUser.id)
    .first<any>();
  if (!membership) return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);

  const conv = await db.prepare('SELECT id, is_group, title, avatar_url, created_at, updated_at FROM conversations WHERE id = ?').bind(convId).first<any>();
  if (!conv) return c.json({ success: false, error: 'Conversation not found' }, 404);

  const members = await db
    .prepare(
      `SELECT u.id, u.username, u.full_name, u.avatar_url, u.is_verified
       FROM conversation_members cm
       JOIN users u ON cm.user_id = u.id
       WHERE cm.conversation_id = ?`
    )
    .bind(convId)
    .all<any>();

  const clearedAt = membership.cleared_at || '1970-01-01T00:00:00.000Z';
  const lastMsg = await db
    .prepare(
      `SELECT id, sender_id, content, content_type, media_url, created_at
       FROM messages
       WHERE conversation_id = ? AND is_deleted = 0 AND created_at > ?
       ORDER BY created_at DESC LIMIT 1`
    )
    .bind(convId, clearedAt)
    .first<any>();

  const unread = await db
    .prepare('SELECT COUNT(*) as count FROM messages WHERE conversation_id = ? AND created_at > ? AND sender_id != ?')
    .bind(convId, membership.last_read_at || '1970-01-01T00:00:00.000Z', currentUser.id)
    .first<any>();

  return c.json({
    success: true,
    data: {
      id: conv.id,
      is_group: Boolean(conv.is_group),
      title: conv.title,
      avatar_url: conv.avatar_url,
      created_at: conv.created_at,
      updated_at: conv.updated_at,
      members: members.results.map((m) => ({ ...m, is_verified: Boolean(m.is_verified) })),
      last_message: lastMsg || null,
      unread_count: unread?.count || 0,
    },
  });
});

/**
 * Clear this user's view of a conversation.
 * Per-user and non-destructive: messages stay for everyone else.
 */
conversationRoutes.post('/:id/clear', authMiddleware, async (c) => {
  const convId = c.req.param('id') || '';
  const currentUser = c.get('user')!;
  const db = c.env.DB;

  const membership = await db
    .prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
    .bind(convId, currentUser.id)
    .first();
  if (!membership) return c.json({ success: false, error: 'Unauthorized: You are not a member of this conversation' }, 403);

  const now = new Date().toISOString();
  await db
    .prepare('UPDATE conversation_members SET cleared_at = ?, last_read_at = ? WHERE conversation_id = ? AND user_id = ?')
    .bind(now, now, convId, currentUser.id)
    .run();

  return c.json({ success: true, data: { clearedAt: now } });
});

/**
 * Register a call in a conversation
 */
