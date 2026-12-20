import { serve } from '@hono/node-server';
import path from 'node:path';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { WebSocketServer } from 'ws';
import { Hono } from 'hono';
import { createLocalD1 } from './utils/db.js';

import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '8787', 10);
const DB_DIR = path.resolve(__dirname, '../../database');
const DB_PATH = path.join(DB_DIR, 'alix.db');
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Initialize local SQLite database
const localD1 = createLocalD1(DB_PATH);

// Run initial migration and seeds if tables don't exist
async function initDatabase() {
  const tableCheck = await localD1.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").first();
  if (!tableCheck) {
    console.log('⚡ Initializing ALIX Database with 0001_initial_schema.sql...');
    const schemaSql = fs.readFileSync(path.join(DB_DIR, 'migrations/0001_initial_schema.sql'), 'utf-8');
    await localD1.exec(schemaSql);

    console.log('🌱 Seeding ALIX Community Data with seed.sql...');
    const seedSql = fs.readFileSync(path.join(DB_DIR, 'seeds/seed.sql'), 'utf-8');
    await localD1.exec(seedSql);
    console.log('✅ Database setup and seeded successfully!');
  }
}

await initDatabase();

// Build local dev env bindings
// Filesystem-backed stand-in for the R2 MEDIA_BUCKET binding. The production
// routes only ever see the R2 interface, so local dev exercises the same code path.
const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.aac': 'audio/aac',
};

function createLocalBucket(baseDir: string) {
  const resolve = (key: string) => {
    const full = path.resolve(baseDir, key);
    if (!full.startsWith(path.resolve(baseDir))) throw new Error('Invalid key');
    return full;
  };

  return {
    async put(key: string, data: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }) {
      const full = resolve(key);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, Buffer.from(data as ArrayBuffer));
      const metaFile = `${full}.meta.json`;
      fs.writeFileSync(metaFile, JSON.stringify(options?.httpMetadata ?? {}));
      return { key, size: fs.statSync(full).size };
    },

    async get(key: string, options?: { range?: { offset: number; length: number } }) {
      const full = resolve(key);
      if (!fs.existsSync(full)) return null;

      const stat = fs.statSync(full);
      let contentType = MIME_BY_EXT[path.extname(full).toLowerCase()] ?? 'application/octet-stream';
      try {
        const meta = JSON.parse(fs.readFileSync(`${full}.meta.json`, 'utf-8'));
        if (meta?.contentType) contentType = meta.contentType;
      } catch {
        // no sidecar metadata; fall back to extension
      }

      const start = options?.range ? options.range.offset : 0;
      const length = options?.range ? Math.min(options.range.length, stat.size - start) : stat.size;
      const nodeStream = fs.createReadStream(full, { start, end: start + length - 1 });

      return {
        key,
        size: stat.size,
        httpEtag: `"${stat.size}-${Math.floor(stat.mtimeMs)}"`,
        httpMetadata: { contentType },
        writeHttpMetadata(headers: Headers) {
          headers.set('content-type', contentType);
        },
        range: options?.range ? { offset: start, length } : undefined,
        body: Readable.toWeb(nodeStream) as unknown as ReadableStream,
      };
    },
  };
}

const localEnv = {
  DB: localD1,
  JWT_SECRET: process.env.JWT_SECRET || 'alix-super-secure-production-ready-jwt-key-electric-nature-2026',
  MEDIA_BUCKET: createLocalBucket(UPLOADS_DIR),
  ENVIRONMENT: 'development',
};

// Create a wrapper app that injects env BEFORE routing to the real app.
// Hono middleware added to 'app' after routes are registered won't intercept
// existing route handlers, so we use a gateway wrapper instead.
const gateway = new Hono();
gateway.use('*', async (c, next) => {
  (c.env as any) = localEnv;
  await next();
});

// Dynamically import the main app AFTER env is ready
const { app } = await import('./index.js');

// Attach env injection middleware directly to main app BEFORE any handler fires.
// In Hono sub-routers the env is shared through c.env which comes from the
// outermost fetch call. We override fetch to always inject env.
const originalFetch = app.fetch.bind(app);
const patchedFetch: typeof app.fetch = (req, env, ctx) => {
  return originalFetch(req, localEnv, ctx);
};

const server = serve({
  fetch: patchedFetch,
  port: PORT,
});

// Setup local WebSocket server for real-time messaging & WebRTC signaling
const wss = new WebSocketServer({ server: server as any, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const room = url.searchParams.get('room') || 'global';
  const userId = url.searchParams.get('userId') || 'anon';

  (ws as any).room = room;
  (ws as any).userId = userId;

  ws.on('message', (data) => {
    // Broadcast to everyone in the same room
    for (const client of wss.clients) {
      if (client !== ws && client.readyState === 1 && (client as any).room === room) {
        client.send(data.toString());
      }
    }
  });
});

console.log(`\n========================================================`);
console.log(`🚀 ALIX Backend API & Real-time Server active on http://localhost:${PORT}`);
console.log(`🌐 WebSocket signalling endpoint: ws://localhost:${PORT}/ws`);
console.log(`🌿 Electric Nature Brand Direction: Deep Navy, Electric Blue & Emerald`);
console.log(`========================================================\n`);
