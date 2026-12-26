import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync('worker-deployed/public/assets/alix-reels.js', 'utf8');
const source = script.slice(script.indexOf('  async function loadFeed('), script.indexOf('  function stateBlock('));
const reel = id => ({ id, author: { id: 'author' }, media: { url: '/video' }, recommendation: 'suggested' });

function fixture(api, cursor = null) {
  const mounted = [], active = [], requests = [];
  const feed = { scrollTop: 0, set innerHTML(value) { if (value === '') mounted.length = 0; }, appendChild(node) { mounted.push(node); } };
  const st = { mounted: true, feed, cursor, items: [], hidden: new Set(['hidden']) };
  let timeout;
  const env = {
    st, loadToken: 0, AbortController, api(url, options) { requests.push(url); return api(url, options); },
    setTimeout(run) { timeout = run; return 1; }, clearTimeout() { timeout = null; },
    stateBlock: (kind, message) => ({ kind, message }), rank: items => items,
    renderSlide: item => item, setActive: index => active.push(index), observeSlides() {}, applyModeFilter() {},
  };
  runInNewContext(source + '\nthis.loadFeed = loadFeed;', env);
  return { mounted, active, requests, st, env, timeOut: () => timeout() };
}

test('a hidden first page does not leave Reels stuck on its startup spinner', async () => {
  const f = fixture(url => Promise.resolve(url.includes('cursor=')
    ? { items: [reel('next')], nextCursor: null }
    : { items: [reel('hidden')], nextCursor: 'page2' }));
  assert.equal(await f.env.loadFeed(true), true);
  assert.deepEqual(f.mounted.map(x => x.id), ['next']);
  assert.deepEqual(f.active, [0]);
});

test('repeated cursors stop paging and leave a recoverable error', async () => {
  const f = fixture(() => Promise.resolve({ items: [reel('hidden')], nextCursor: 'same' }));
  assert.equal(await f.env.loadFeed(true), false);
  assert.equal(f.requests.length, 2);
  assert.equal(f.mounted.at(-1).kind, 'error');
  assert.equal(f.st.loading, false);
});

test('a timeout after the first page keeps loaded Reels and stops automatic retries', async () => {
  const f = fixture((_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }), 'page2');
  const first = reel('first');
  f.st.items.push(first);
  f.mounted.push(first);
  const loading = f.env.loadFeed(false);
  f.timeOut();
  assert.equal(await loading, false);
  assert.equal(f.mounted[0], first);
  assert.match(f.mounted[1].message, /too long/);
  await f.env.loadFeed(false);
  assert.equal(f.requests.length, 1);
});
