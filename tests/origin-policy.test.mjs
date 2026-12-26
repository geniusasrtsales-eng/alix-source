import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { Miniflare } from 'miniflare';

const source = fs.readFileSync('worker-source/index.js', 'utf8');
const start = source.indexOf('function isAllowedOrigin(');
const end = source.indexOf('__name(isAllowedOrigin', start);
assert.ok(start >= 0 && end > start);
const scope = { URL };
runInNewContext(source.slice(start, end) + '\nthis.check = isAllowedOrigin;', scope);
const context = environment => ({
  env: { ENVIRONMENT: environment, APP_ORIGIN: 'https://app.example.test', API_ORIGIN: 'https://api.example.test' },
  req: { header: name => name === 'host' ? 'api.example.test' : undefined },
});

test('production accepts configured app origins but rejects local and unrelated origins', () => {
  const prod = context('production');
  assert.equal(scope.check(prod, 'https://app.example.test'), true);
  assert.equal(scope.check(prod, 'https://api.example.test'), true);
  assert.equal(scope.check(prod, 'http://localhost:8080'), false);
  assert.equal(scope.check(prod, 'http://127.0.0.1:8080'), false);
  assert.equal(scope.check(prod, 'https://untrusted.example.test'), false);
});

test('local development can still use the documented frontend origins', () => {
  const dev = context('development');
  assert.equal(scope.check(dev, 'http://localhost:8080'), true);
  assert.equal(scope.check(dev, 'http://127.0.0.1:8080'), true);
  assert.equal(scope.check(dev, 'https://untrusted.example.test'), false);
});

test('production API rejects local-origin writes and does not grant local CORS access', async t => {
  const mf = new Miniflare({
    modules: [
      { type: 'ESModule', path: 'worker-source/index.js' },
      { type: 'ESModule', path: 'worker-source/alix-moderation.mjs' },
      { type: 'ESModule', path: 'worker-source/alix-support.mjs' },
      { type: 'ESModule', path: 'worker-source/alix-web-push.mjs' },
      { type: 'ESModule', path: 'worker-source/alix-upload-policy.mjs' },
    ],
    compatibilityDate: '2025-09-01', compatibilityFlags: ['nodejs_compat'],
    bindings: { ENVIRONMENT: 'production', APP_ORIGIN: 'https://app.example.test', API_ORIGIN: 'https://api.example.test' },
    durableObjects: { RATE_LIMITER: 'RateLimiter', PRESENCE: 'PresenceHub', MESSENGER: 'MessengerRoom' },
  });
  t.after(() => mf.dispose());
  const api = await mf.ready;
  const local = 'http://localhost:8080';
  const preflight = await fetch(new URL('/api/health', api), { method: 'OPTIONS', headers: { origin: local, 'access-control-request-method': 'POST' } });
  assert.notEqual(preflight.headers.get('access-control-allow-origin'), local);
  const blocked = await fetch(new URL('/api/health', api), { method: 'POST', headers: { origin: local } });
  assert.equal(blocked.status, 403);
  const allowed = await fetch(new URL('/api/health', api), { method: 'POST', headers: { origin: 'https://app.example.test' } });
  assert.equal(allowed.status, 404);
});
