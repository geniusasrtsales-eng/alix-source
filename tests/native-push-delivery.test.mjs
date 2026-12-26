import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = fs.readFileSync('worker-push/index.mjs', 'utf8');

test('Android message pushes carry recipient identity to enable direct replies', async () => {
  const start = source.indexOf('async function pumpMessages(');
  const end = source.indexOf('__name(pumpMessages', start);
  assert.ok(start >= 0 && end > start);
  const sent = [], prepared = [];
  const env = { FCM_SERVICE_ACCOUNT: '{}', DB: { prepare(sql) {
    prepared.push(sql);
    return { bind() { return this; }, async run() {}, async first() { return { n: 1 }; },
      async all() {
        if (sql.includes('FROM messages m')) return { results: [{ id: 'message', conversation_id: 'chat', sender_id: 'sender', sender_name: 'Alex', body: 'Hello' }] };
        if (sql.includes('FROM conversation_participants')) return { results: [{ user_id: 'one' }, { user_id: 'two' }] };
        if (sql.includes('FROM push_devices')) return { results: [{ token: 'device-a', user_id: 'one' }, { token: 'device-b', user_id: 'two' }] };
        return { results: [] };
      } };
  } } };
  const scope = { Date, JSON, Promise, accessToken: async () => 'fixture', sendToToken: async (_sa, token, _access, msg) => { sent.push({ token, msg }); return true; } };
  runInNewContext(source.slice(start, end) + '\nthis.pump = pumpMessages;', scope);
  await scope.pump(env);
  assert.deepEqual(sent.map(x => [x.token, x.msg.data.recipientId]), [['device-a', 'one'], ['device-b', 'two']]);
  assert.ok(prepared.some(sql => sql.includes('notify_messages') && sql.includes('is_muted')));
});

test('Android message pushes are data-only so the native reply receiver can handle them', async () => {
  const start = source.indexOf('async function sendToToken(');
  const end = source.indexOf('__name(sendToToken', start);
  const bodies = [];
  const scope = { fetch: async (_url, options) => { bodies.push(JSON.parse(options.body)); return { ok: true }; } };
  runInNewContext(source.slice(start, end) + '\nthis.send = sendToToken;', scope);
  await scope.send({ project_id: 'fixture' }, 'device', 'access', { channel: 'alix_messages', title: 'Alex', body: 'Hi', data: { type: 'message', recipientId: 'recipient' } });
  assert.equal(bodies[0].message.notification, undefined);
  assert.equal(bodies[0].message.data.recipientId, 'recipient');
  assert.equal(bodies[0].message.data.body, 'Hi');
  await scope.send({ project_id: 'fixture' }, 'device', 'access', { channel: 'alix_social', title: 'ALIX', body: 'Follow', data: { type: 'follow' } });
  assert.equal(bodies[1].message.notification.body, 'Follow');
});

test('Android activity text identifies the actor and action', () => {
  const start = source.indexOf('function activityText(');
  const end = source.indexOf('async function pumpNotifications(', start);
  const scope = {};
  runInNewContext(source.slice(start, end) + '\nthis.text = activityText;', scope);
  assert.equal(scope.text({ type: 'comment', entity_type: 'reel', username: 'alex', preview: 'Great clip' }), '@alex commented on your reel: “Great clip”');
  assert.equal(scope.text({ type: 'message_reaction', username: 'alex', preview: '👍' }), '@alex reacted 👍 to your message.');
});
