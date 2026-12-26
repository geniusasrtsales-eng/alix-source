import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-registration-diagnostics.js', 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

test('registration diagnostics queues only fixed categories and retries after reconnect', async () => {
  const storage = new Map(), calls = [], listeners = {};
  let online = false;
  const env = {
    window: { addEventListener: (event, fn) => { listeners[event] = fn; } },
    navigator: { get onLine() { return online; } },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    fetch: async (_path, options) => { calls.push(JSON.parse(options.body)); return { ok: true }; },
    setTimeout() { return 1; }, JSON, Array,
  };
  runInNewContext(source, env);
  env.window.AlixRegistrationDiagnostics.record('registration_form', 'validation', ['email', 'password', 'secret-value'], ['email_invalid', 'password_short', 'secret-value']);
  assert.equal(calls.length, 0);
  assert.doesNotMatch([...storage.values()][0], /secret-value/);
  online = true; listeners.online();
  await flush();
  assert.deepEqual(calls[0], { source: 'registration_form', reason: 'validation', fields: ['email', 'password'], issues: ['email_invalid', 'password_short'] });
  assert.equal(JSON.parse([...storage.values()][0]).length, 0);
  env.window.AlixRegistrationDiagnostics.record('registration_form', 'arbitrary text', []);
  await flush();
  assert.equal(calls.length, 1);
});
