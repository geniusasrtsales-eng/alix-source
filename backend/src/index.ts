import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env, HonoVariables } from './types.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { followRoutes } from './routes/follow.js';
import { postRoutes } from './routes/posts.js';
import { storyRoutes } from './routes/stories.js';
import { reelRoutes } from './routes/reels.js';
import { conversationRoutes } from './routes/conversations.js';
import { callRoutes } from './routes/calls.js';
import { notificationRoutes } from './routes/notifications.js';
import { searchRoutes } from './routes/search.js';
import { audioRoutes } from './routes/audio.js';
import { mediaRoutes } from './routes/media.js';
import { moderationRoutes } from './routes/moderation.js';
import { adminRoutes } from './routes/admin.js';
import { realtimeRoutes } from './routes/realtime.js';

export { ChatRoom } from './durable-objects/ChatRoom.js';
export { CallRoom } from './durable-objects/CallRoom.js';
export { RealtimeHub } from './durable-objects/RealtimeHub.js';

export const app = new Hono<{ Bindings: Env; Variables: HonoVariables }>();

// Enable CORS for frontend clients
app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowHeaders: ['Content-Type', 'Authorization', 'Range', 'X-Requested-With'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    exposeHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length', 'ETag'],
    credentials: true,
  })
);

// Health check and root platform info
app.get('/', (c) => {
  return c.json({
    platform: 'ALIX',
    version: '1.0.0',
    status: 'online',
    theme: 'Electric Nature',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/health', (c) => {
  const uptime = typeof process !== 'undefined' && typeof process.uptime === 'function' ? process.uptime() : 0;
  return c.json({ status: 'ok', uptime });
});

// Mount modular sub-routers
app.route('/api/auth', authRoutes);
app.route('/api/users', userRoutes);
app.route('/api', followRoutes);
app.route('/api/posts', postRoutes);
app.route('/api/stories', storyRoutes);
app.route('/api/reels', reelRoutes);
app.route('/api/conversations', conversationRoutes);
app.route('/api/calls', callRoutes);
app.route('/api/notifications', notificationRoutes);
app.route('/api/search', searchRoutes);
app.route('/api/audio', audioRoutes);
app.route('/api/media', mediaRoutes);
app.route('/api/moderation', moderationRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/realtime', realtimeRoutes);

// Error handler
app.onError((err, c) => {
  console.error('Unhandled ALIX API Exception:', err);
  return c.json(
    {
      success: false,
      error: err.message || 'Internal server error',
    },
    500
  );
});

export default app;
