import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { app } from '../index.js';
import { createLocalD1 } from '../utils/db.js';

import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, '../../../database/alix.db');
const localD1 = createLocalD1(DB_PATH);

const mockEnv = {
  DB: localD1,
  JWT_SECRET: 'alix-super-secure-production-ready-jwt-key-electric-nature-2026',
  MEDIA_BUCKET: null,
};

async function req(path: string, init?: RequestInit) {
  return app.request(path, init, mockEnv as any);
}

async function runTests() {
  console.log('🧪 Starting ALIX End-to-End API Integration Suite...\n');

  let passed = 0;
  let failed = 0;

  async function assert(name: string, fn: () => Promise<boolean>) {
    try {
      const ok = await fn();
      if (ok) {
        console.log(`  ✅ PASS: ${name}`);
        passed++;
      } else {
        console.error(`  ❌ FAIL: ${name}`);
        failed++;
      }
    } catch (err) {
      console.error(`  ❌ ERROR: ${name}`, err);
      failed++;
    }
  }

  let demoToken = '';
  let adminToken = '';
  let createdPostId = '';
  let createdStoryId = '';
  let createdReelId = '';
  let conversationId = '';

  // 1. Health check
  await assert('Health check returns online status', async () => {
    const res = await req('/');
    const data = await res.json() as any;
    return res.status === 200 && data.status === 'online';
  });

  // 2. Demo User Login
  await assert('Login with demo account (demo@alix.social / Alix2026!)', async () => {
    const res = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: 'demo@alix.social', password: 'Alix2026!' }),
    });
    const data = await res.json() as any;
    if (res.status === 200 && data.success && data.data.token) {
      demoToken = data.data.token;
      return true;
    }
    return false;
  });

  // 3. Admin User Login
  await assert('Login with admin account (admin@alix.social / admin123)', async () => {
    const res = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: 'admin@alix.social', password: 'admin123' }),
    });
    const data = await res.json() as any;
    if (res.status === 200 && data.success && data.data.token) {
      adminToken = data.data.token;
      return true;
    }
    return false;
  });

  // 4. Auth Me Check
  await assert('Get authenticated user profile (/api/auth/me)', async () => {
    const res = await req('/api/auth/me', {
      headers: { Authorization: `Bearer ${demoToken}` },
    });
    const data = await res.json() as any;
    return res.status === 200 && data.data.user.username === 'alexrivera';
  });

  // 5. Feed Query
  await assert('Fetch Home Feed with cursor pagination (/api/posts/feed)', async () => {
    const res = await req('/api/posts/feed', {
      headers: { Authorization: `Bearer ${demoToken}` },
    });
    const data = await res.json() as any;
    return res.status === 200 && data.success && Array.isArray(data.data) && data.data.length > 0;
  });

  // 6. Create Post
  await assert('Create photo post with carousel & tags (/api/posts)', async () => {
    const res = await req('/api/posts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        caption: 'Testing the ALIX platform build! #ElectricNature #Innovation',
        location: 'San Francisco, CA',
        visibility: 'public',
        media: [
          {
            media_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800',
            media_type: 'image',
            order_index: 0,
          },
        ],
      }),
    });
    const data = await res.json() as any;
    if (res.status === 200 && data.data?.id) {
      createdPostId = data.data.id;
      return true;
    }
    return false;
  });

  // 7. Like and Comment on Post
  await assert('Like post and add comment', async () => {
    const likeRes = await req(`/api/posts/${createdPostId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${demoToken}` },
    });
    const commentRes = await req(`/api/posts/${createdPostId}/comments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content: 'Spectacular vibes!' }),
    });
    return likeRes.status === 200 && commentRes.status === 200;
  });

  // 8. Active Stories Tray
  await assert('Fetch 24-hour stories grouped by user (/api/stories)', async () => {
    const res = await req('/api/stories', {
      headers: { Authorization: `Bearer ${demoToken}` },
    });
    const data = await res.json() as any;
    return res.status === 200 && Array.isArray(data.data);
  });

  // 9. Create 24h Story
  await assert('Create active story with expiration (/api/stories)', async () => {
    const res = await req('/api/stories', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        media_url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800',
        media_type: 'image',
        caption: 'Night vibes in San Francisco',
      }),
    });
    const data = await res.json() as any;
    if (res.status === 200 && data.data?.id) {
      createdStoryId = data.data.id;
      return true;
    }
    return false;
  });

  // 10. Reels Feed
  await assert('Fetch Reels vertical short-video feed (/api/reels)', async () => {
    const res = await req('/api/reels', {
      headers: { Authorization: `Bearer ${demoToken}` },
    });
    const data = await res.json() as any;
    return res.status === 200 && Array.isArray(data.data) && data.data.length > 0;
  });

  // 11. Create Conversation & Send Message
  await assert('Start direct message conversation & send message', async () => {
    const startRes = await req('/api/conversations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ recipient_id: 'usr_kai' }),
    });
    const startData = await startRes.json() as any;
    conversationId = startData.data?.id;

    const msgRes = await req(`/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content: 'Hello Kai! WebRTC signaling ready for our call test.' }),
    });
    return msgRes.status === 200;
  });

  // 12. Create Voice/Video Call
  await assert('Initiate WebRTC audio/video call (/api/calls)', async () => {
    const res = await req('/api/calls', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${demoToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        participant_ids: ['usr_kai'],
        call_type: 'video',
        conversation_id: conversationId,
      }),
    });
    const data = await res.json() as any;
    return res.status === 200 && data.data?.id && data.data.call_type === 'video';
  });

  // 13. Search and Explore
  await assert('Execute search query and explore feed (/api/search)', async () => {
    const searchRes = await req('/api/search?q=kai');
    const searchData = await searchRes.json() as any;
    const exploreRes = await req('/api/search/explore');
    const exploreData = await exploreRes.json() as any;
    return searchRes.status === 200 && exploreRes.status === 200 && searchData.data.users.length > 0;
  });

  // 14. Admin Statistics
  await assert('Fetch platform administration metrics (/api/admin/stats)', async () => {
    const res = await req('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json() as any;
    return res.status === 200 && data.data?.total_users >= 7;
  });

  console.log(`\n========================================================`);
  console.log(`Suite Summary: ${passed} passed, ${failed} failed`);
  console.log(`Status: ${failed === 0 ? '🟢 ALL TESTS PASSED' : '🔴 SOME TESTS FAILED'}`);
  console.log(`========================================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch(console.error);
