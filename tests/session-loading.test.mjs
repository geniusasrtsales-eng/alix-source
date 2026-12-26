import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const bundle = readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
function extract(start, end) {
  return bundle.slice(bundle.indexOf(start), bundle.indexOf(end, bundle.indexOf(start)));
}

test('session check rejects malformed responses and accepts the explicit signed-out result', async () => {
  let payload;
  const read = runInNewContext(extract('async function alixReadSession(', 'function Et()') + '\nalixReadSession;', {
    AbortController, setTimeout, clearTimeout, Qu: Error,
    Fe: async () => payload,
  });
  const request = { signal: new AbortController().signal };
  payload = {};
  await assert.rejects(read(request));
  payload = { user: {} };
  await assert.rejects(read(request));
  payload = { user: null };
  assert.equal(await read(request), null);
  payload = { user: { id: 'person-id', username: 'person' } };
  assert.equal(await read(request), payload.user);
});

test('a stalled session check aborts and clears its timeout', async () => {
  let timeout, cleared = false;
  const read = runInNewContext(extract('async function alixReadSession(', 'function Et()') + '\nalixReadSession;', {
    AbortController,
    setTimeout: (callback, delay) => { assert.equal(delay, 12000); timeout = callback; return 1; },
    clearTimeout: id => { assert.equal(id, 1); cleared = true; },
    Fe: (url, signal) => new Promise((_, reject) => {
      assert.equal(url, '/api/auth/session');
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    }),
  });
  const pending = read({ signal: new AbortController().signal });
  timeout();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(cleared, true);
});

test('protected routes keep their destination when session loading fails or retries', () => {
  let session = { isPending: true }, refetches = 0;
  const path = { pathname: '/messages/chat-id', search: '?from=contacts', hash: '#latest' };
  const saved = new Map();
  const gate = runInNewContext(extract('function D5(', 'function U5(') + '\nD5;', {
    Et: () => session, Zt: () => path,
    i: { Fragment: 'app', jsx: (type, props) => ({ type, props }) },
    $v: 'loading', AlixStoryHost: 'stories', AlixSessionRetry: 'retry',
    Bf: 'navigate', AlixPublicHome: 'home',
    sessionStorage: { setItem: (key, value) => saved.set(key, value) },
  });
  const render = () => gate({ children: 'chat' });
  assert.equal(render().type, 'loading');
  session = { isError: true, refetch: () => refetches++ };
  assert.equal(render().type, 'retry');
  render().props.retry();
  assert.equal(refetches, 1);
  assert.equal(saved.size, 0, 'a network error does not redirect to sign-in');
  session.isFetching = true;
  assert.equal(render().props.busy, true);
  session = { data: { id: 'person-id' }, isError: true };
  assert.equal(render().props.children[0], 'chat', 'an existing session stays mounted during a failed refresh');
  session = { data: null };
  assert.equal(render().props.to, '/login');
  assert.equal(saved.get('alix.returnTo'), '/messages/chat-id?from=contacts#latest');
  path.pathname = '/';
  assert.equal(render().type, 'home');
});
