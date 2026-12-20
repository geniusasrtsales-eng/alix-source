import { Hono } from 'hono';
import { RegisterSchema, LoginSchema, ForgotPasswordSchema, ResetPasswordSchema } from '@alix/shared';
import { hashPassword, verifyPassword, generateToken } from '../utils/crypto.js';
import { authMiddleware } from '../middleware/auth.js';
import type { Env, HonoVariables } from '../types.js';

export const authRoutes = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

/**
 * Register a new user
 */
authRoutes.post('/register', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parseResult = RegisterSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json(
      {
        success: false,
        error: parseResult.error.errors[0]?.message || 'Invalid registration details',
      },
      400
    );
  }

  const { full_name, username, email, password, date_of_birth } = parseResult.data;
  const db = c.env.DB;

  // Check if username already exists
  const existingUser = await db
    .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
    .bind(username.toLowerCase(), email.toLowerCase())
    .first();

  if (existingUser) {
    return c.json({ success: false, error: 'Username or email is already registered' }, 409);
  }

  const userId = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();

  // Create user record
  await db
    .prepare(
      `INSERT INTO users (id, username, email, password_hash, full_name, date_of_birth, is_verified, is_private, is_active, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 1, 'user', ?, ?)`
    )
    .bind(userId, username.toLowerCase(), email.toLowerCase(), passwordHash, full_name, date_of_birth, now, now)
    .run();

  // Initialize profile and settings
  await db.prepare('INSERT INTO user_profiles (user_id, followers_count, following_count, posts_count) VALUES (?, 0, 0, 0)').bind(userId).run();
  await db.prepare("INSERT INTO user_settings (user_id, theme, email_notifications, push_notifications) VALUES (?, 'dark', 1, 1)").bind(userId).run();

  const user = {
    id: userId,
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    full_name,
    avatar_url: null,
    bio: null,
    website: null,
    location: null,
    date_of_birth,
    is_verified: false,
    is_private: false,
    is_active: true,
    role: 'user' as const,
    created_at: now,
    updated_at: now,
  };

  const secret = c.env?.JWT_SECRET || 'alix-super-secure-production-ready-jwt-key-electric-nature-2026';
  const token = await generateToken({ id: user.id, username: user.username, role: user.role }, secret);

  return c.json({
    success: true,
    data: {
      token,
      user,
    },
    message: 'Welcome to ALIX! Your account has been created.',
  });
});

/**
 * Login with username or email + password
 */
authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parseResult = LoginSchema.safeParse(body);

  if (!parseResult.success) {
    return c.json({ success: false, error: 'Please provide valid login credentials' }, 400);
  }

  const { login, password } = parseResult.data;
  const db = c.env.DB;
  const searchKey = login.toLowerCase().trim();

  const user = await db
    .prepare(
      `SELECT id, username, email, password_hash, full_name, avatar_url, bio, website, location, is_verified, is_private, is_active, role, created_at, updated_at
       FROM users WHERE username = ? OR email = ?`
    )
    .bind(searchKey, searchKey)
    .first<any>();

  if (!user) {
    return c.json({ success: false, error: 'Invalid username/email or password' }, 401);
  }

  if (!user.is_active) {
    return c.json({ success: false, error: 'Your account has been deactivated or suspended' }, 403);
  }

  const isValidPassword = await verifyPassword(password, user.password_hash);
  if (!isValidPassword) {
    return c.json({ success: false, error: 'Invalid username/email or password' }, 401);
  }

  const secret = c.env?.JWT_SECRET || 'alix-super-secure-production-ready-jwt-key-electric-nature-2026';
  const token = await generateToken({ id: user.id, username: user.username, role: user.role }, secret);

  const { password_hash, ...safeUser } = user;
  safeUser.is_verified = Boolean(safeUser.is_verified);
  safeUser.is_private = Boolean(safeUser.is_private);
  safeUser.is_active = Boolean(safeUser.is_active);

  return c.json({
    success: true,
    data: {
      token,
      user: safeUser,
    },
  });
});

/**
 * Get current authenticated user session
 */
authRoutes.get('/me', authMiddleware, async (c) => {
  const user = c.get('user')!;
  const db = c.env.DB;

  const profile = await db.prepare('SELECT followers_count, following_count, posts_count FROM user_profiles WHERE user_id = ?').bind(user.id).first<any>();
  const settings = await db.prepare('SELECT theme, email_notifications, push_notifications, allow_message_requests_from_everyone FROM user_settings WHERE user_id = ?').bind(user.id).first<any>();

  return c.json({
    success: true,
    data: {
      user: {
        ...user,
        followers_count: profile?.followers_count || 0,
        following_count: profile?.following_count || 0,
        posts_count: profile?.posts_count || 0,
      },
      settings: settings || { theme: 'dark' },
    },
  });
});

/**
 * Logout
 */
authRoutes.post('/logout', authMiddleware, async (c) => {
  return c.json({ success: true, message: 'Logged out successfully' });
});

/**
 * Request password reset
 */
authRoutes.post('/forgot-password', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parseResult = ForgotPasswordSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ success: false, error: 'Valid email is required' }, 400);
  }

  const db = c.env.DB;
  const user = await db.prepare('SELECT id, email FROM users WHERE email = ?').bind(parseResult.data.email.toLowerCase()).first<any>();

  if (user) {
    const resetToken = `rst_${crypto.randomUUID().replace(/-/g, '')}`;
    const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hour

    await db.prepare('INSERT INTO password_resets (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)').bind(crypto.randomUUID(), user.id, resetToken, expiresAt).run();

    return c.json({
      success: true,
      message: 'If that email is registered, password reset instructions have been generated.',
      data: { reset_token: resetToken }, // Returned for local dev demo
    });
  }

  return c.json({
    success: true,
    message: 'If that email is registered, password reset instructions have been generated.',
  });
});

/**
 * Reset password with token
 */
authRoutes.post('/reset-password', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parseResult = ResetPasswordSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ success: false, error: parseResult.error.errors[0]?.message || 'Invalid reset details' }, 400);
  }

  const { token, password } = parseResult.data;
  const db = c.env.DB;

  const resetRecord = await db.prepare('SELECT user_id, expires_at FROM password_resets WHERE token = ?').bind(token).first<any>();

  if (!resetRecord || new Date(resetRecord.expires_at) < new Date()) {
    return c.json({ success: false, error: 'Password reset link is invalid or expired' }, 400);
  }

  const passwordHash = await hashPassword(password);
  await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(passwordHash, new Date().toISOString(), resetRecord.user_id).run();
  await db.prepare('DELETE FROM password_resets WHERE token = ?').bind(token).run();

  return c.json({ success: true, message: 'Password has been successfully reset. You can now log in.' });
});
