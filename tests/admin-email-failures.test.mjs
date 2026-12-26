import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../worker-email/index.mjs';

test('admin send failures identify recipients and remain available after a reload', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users(id TEXT PRIMARY KEY, username TEXT, email TEXT, full_name TEXT, status TEXT, is_verified INTEGER);
    CREATE TABLE email_unsubscribes(user_id TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
    INSERT INTO users VALUES
      ('1','failed','failed@example.test','Failed','active',0),
      ('2','good','good@example.test','Good','active',0),
      ('3','optout','optout@example.test','Opted out','active',0),
      ('4','missing',NULL,'Missing','active',0);
    INSERT INTO email_unsubscribes VALUES ('3',1);
  `);
  db.exec(readFileSync(new URL('../worker-source/migrations/0019_admin_email_failures.sql', import.meta.url), 'utf8'));
  const env = {
    DB: { prepare(sql) {
      const statement = db.prepare(sql);
      const bind = (...args) => ({
        first: () => statement.get(...args),
        all: () => ({ results: statement.all(...args) }),
        run: () => statement.run(...args),
      });
      return { ...bind(), bind };
    } },
    EMAIL_ADMIN_KEY: 'local-test',
    EMAIL: { async send({ to }) {
      if (to === 'failed@example.test') throw new Error('provider detail must stay private');
      assert.equal(to, 'good@example.test');
    } },
  };
  const req = (path, body, authorized = true) => worker.fetch(new Request('https://test.invalid/admin/' + path, {
    method: body ? 'POST' : 'GET',
    headers: authorized ? { 'x-alix-key': env.EMAIL_ADMIN_KEY } : {},
    body: body ? JSON.stringify(body) : undefined,
  }), env, {});
  assert.equal((await req('email-failures', null, false)).status, 401);
  const result = await (await req('send', { userIds: ['1','2','3','4'], subject: 'Test', message: 'Test' })).json();
  assert.deepEqual([result.sent,result.failed,result.skipped], [1,2,1]);
  assert.deepEqual(result.failures.map(x => x.username).sort(), ['failed','missing']);
  assert.equal((await (await req('send-template', { userId: '3', template: 'announcement' })).json()).skipped, true);
  assert.equal((await (await req('send-template', { userId: '1', template: 'welcome' })).json()).failure.username, 'failed');
  const history = await req('email-failures');
  assert.match(history.headers.get('cache-control'), /no-store/);
  const items = (await history.json()).items;
  assert.equal(items.length, 3);
  assert.ok(items.some(x => x.kind === 'welcome'));
  assert.ok(items.every(x => !x.reason.includes('provider detail')));
});
