import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../worker-email/index.mjs';

test('email confirmation remains separate from badge approval with the shared design', async () => {
const db = new DatabaseSync(':memory:');
db.exec(`
 CREATE TABLE users(id TEXT PRIMARY KEY, username TEXT, full_name TEXT, email TEXT, email_verified_at INTEGER, updated_at INTEGER, is_verified INTEGER, status TEXT);
 CREATE TABLE email_verifications(token_hash TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER, used_at INTEGER, created_at INTEGER);
 INSERT INTO users VALUES ('one','alice','Alice & Co','alice@example.test',null,null,0,'active');
`);
const sent = [], pending = [];
const env = {
  DB: { prepare(sql) { const stmt = db.prepare(sql); return { bind(...args) { return { run: async () => stmt.run(...args), first: async () => stmt.get(...args) }; } }; } },
  EMAIL: { async send(message) { sent.push(message); } },
  EMAIL_ADMIN_KEY: 'synthetic-test-key',
};
const ctx = { waitUntil(job) { pending.push(job); } };
async function post(path, data) {
  const response = await worker.fetch(new Request('https://test.invalid'+path, { method:'POST', headers: { 'x-alix-key': env.EMAIL_ADMIN_KEY }, body: JSON.stringify(data) }), env, ctx);
  await Promise.all(pending.splice(0));
  return { status: response.status, ...await response.json() };
}
assert.equal((await post('/send-verify', { email:'alice@example.test' })).sent, true);
assert.match(sent[0].html, /Verify my email/);
const token = new URL(sent[0].html.match(/href="([^"]+\/verify-email\?token=[^"]+)"/)[1]).searchParams.get('token');
assert.equal((await post('/verify-email', { token })).status, 200);
assert.equal(sent.length, 2);
assert.equal(sent[1].subject, 'Your ALIX email address is confirmed');
assert.match(sent[1].text, /does not grant a profile verification badge/);
assert.match(sent[1].html, /Alice/);
assert.match(sent[1].html, /\/unsubscribe/);
assert.ok(db.prepare('SELECT email_verified_at FROM users').get().email_verified_at);
assert.equal(db.prepare('SELECT is_verified FROM users').get().is_verified, 0);
assert.equal((await post('/verify-email', { token })).status, 400);
assert.equal((await post('/send', { template: 'account_verified', to:'alice@example.test' })).sent, false);
assert.equal(sent.length, 2);
db.exec('UPDATE users SET is_verified = 1');
assert.equal((await post('/notify', { template: '41', userId: 'one' })).sent, true);
assert.match(sent[2].html, /A verification badge now appears/);
for (const key of ['welcome','verify_email','email_confirmed','account_verified','announcement']) {
  const res = await worker.fetch(new Request('https://test.invalid/preview?template='+key), env, ctx);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /#031b25/);
  assert.match(html, /email-welcome-alix\.jpg/);
  if (key === 'welcome') assert.match(html, /What you can do/);
  assert.match(html, /Unsubscribe from optional emails/);
  assert.doesNotMatch(html, /email-brand-curve/);
}
});
