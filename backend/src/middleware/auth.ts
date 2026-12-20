import { Context, Next } from 'hono';
import { verifyToken } from '../utils/crypto.js';
import type { Env, HonoVariables } from '../types.js';
import type { User } from '@alix/shared';

export async function authMiddleware(c: Context<{ Bindings: Env; Variables: HonoVariables }>, next: Next) {
  const authHeader = c.req.header('Authorization');
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else {
    // Check cookie fallback
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/alix_token=([^;]+)/);
      if (match) token = match[1];
    }
  }

  if (!token) {
    return c.json({ success: false, error: 'Authentication required' }, 401);
  }

  const secret = c.env?.JWT_SECRET || 'alix-super-secure-production-ready-jwt-key-electric-nature-2026';
  const payload = await verifyToken(token, secret);

  if (!payload || !payload.id) {
    return c.json({ success: false, error: 'Invalid or expired session token' }, 401);
  }

  // Load user from database to ensure user is active and not banned
  const db = c.env.DB;
  const user = await db
    .prepare('SELECT id, username, email, full_name, avatar_url, bio, website, location, is_verified, is_private, is_active, role, created_at, updated_at FROM users WHERE id = ?')
    .bind(payload.id)
    .first<User>();

  if (!user || !user.is_active) {
    return c.json({ success: false, error: 'User account is inactive or suspended' }, 403);
  }

  c.set('user', user);
  c.set('token', token);
  await next();
}

export async function optionalAuthMiddleware(c: Context<{ Bindings: Env; Variables: HonoVariables }>, next: Next) {
  const authHeader = c.req.header('Authorization');
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else {
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/alix_token=([^;]+)/);
      if (match) token = match[1];
    }
  }

  if (token) {
    const secret = c.env?.JWT_SECRET || 'alix-super-secure-production-ready-jwt-key-electric-nature-2026';
    const payload = await verifyToken(token, secret);
    if (payload && payload.id) {
      const db = c.env.DB;
      const user = await db
        .prepare('SELECT id, username, email, full_name, avatar_url, bio, website, location, is_verified, is_private, is_active, role, created_at, updated_at FROM users WHERE id = ?')
        .bind(payload.id)
        .first<User>();
      if (user && user.is_active) {
        c.set('user', user);
        c.set('token', token);
      }
    }
  }

  await next();
}

export async function requireAdminMiddleware(c: Context<{ Bindings: Env; Variables: HonoVariables }>, next: Next) {
  const user = c.get('user');
  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return c.json({ success: false, error: 'Unauthorized: Administrative privileges required' }, 403);
  }
  await next();
}
