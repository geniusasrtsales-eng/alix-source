import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const bundle = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
const helper = bundle.slice(bundle.indexOf('async function alixRegisterAccount('), bundle.indexOf('function EN()', bundle.indexOf('async function alixRegisterAccount(')));

test('registration releases a stalled submission and advises sign-in without retrying', async () => {
  let timer, aborted = false, calls = 0, cleared = false;
  class ApiError extends Error {
    constructor(status, _body, message) { super(message); this.status = status; }
  }
  const env = {
    Promise,
    Qu: ApiError,
    AbortController: class { constructor() { this.signal = {}; } abort() { aborted = true; } },
    setTimeout: fn => { timer = fn; return 1; },
    clearTimeout: () => { cleared = true; },
    Ii: () => { calls++; return new Promise(() => {}); },
  };
  runInNewContext(helper + '\nthis.register = alixRegisterAccount;', env);
  const pending = env.register({ username: 'synthetic' });
  timer();
  await assert.rejects(pending, error => error.status === 0 && /confirm account creation.*signing in/i.test(error.message));
  assert.equal(calls, 1);
  assert.equal(aborted, true);
  assert.equal(cleared, true);
});

test('registration returns successful responses and clears the timeout', async () => {
  let cleared = false;
  const env = {
    Promise,
    Qu: class extends Error {},
    AbortController: class { constructor() { this.signal = {}; } abort() {} },
    setTimeout: () => 1,
    clearTimeout: () => { cleared = true; },
    Ii: async () => ({ user: { id: 'synthetic' } }),
  };
  runInNewContext(helper + '\nthis.register = alixRegisterAccount;', env);
  assert.equal((await env.register({})).user.id, 'synthetic');
  assert.equal(cleared, true);
});
