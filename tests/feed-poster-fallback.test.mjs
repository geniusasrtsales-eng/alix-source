import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
const start = source.indexOf('function alixResolveFeedPoster(');
const end = source.indexOf('function useAlixThumb(', start);
assert.ok(start >= 0 && end > start);
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  const images = [], calls = [], ready = [], failed = [];
  class Image { constructor() { images.push(this); } set src(value) { this.value = value; } }
  const window = { AlixThumbs: {
    clear(id) { calls.push(['clear', id]); },
    get(media) { calls.push(['get', media]); return Promise.resolve(media.hasThumbnail ? media.thumbUrl : 'blob:frame'); },
  } };
  const scope = { Image, window };
  runInNewContext(source.slice(start, end) + '\nthis.resolve = alixResolveFeedPoster;', scope);
  const media = { id: 'video', url: '/video', thumbUrl: '/poster', hasThumbnail: true };
  const cancel = scope.resolve(media, url => ready.push(url), () => failed.push(true));
  return { images, calls, ready, failed, cancel };
}

test('a broken stored poster falls back to the video frame', async () => {
  const f = fixture();
  await settle();
  assert.equal(f.images[0].value, '/poster');
  f.images[0].onerror();
  await settle();
  assert.deepEqual(f.ready, ['blob:frame']);
  assert.equal(f.calls[1][0], 'clear');
  assert.equal(f.calls[2][1].hasThumbnail, false);
  assert.deepEqual(f.failed, []);
});

test('a valid poster is retained and a closed player ignores late events', async () => {
  const f = fixture();
  await settle();
  f.images[0].onload();
  assert.deepEqual(f.ready, ['/poster']);
  const other = fixture();
  await settle();
  other.cancel();
  assert.equal(other.images[0].onerror, null);
  assert.deepEqual(other.ready, []);
});

test('the feed cover waits for a presented video frame', () => {
  const begin = source.indexOf('  function revealVideoFrame(node)');
  const finish = source.indexOf('  function startPlayback(', begin);
  assert.ok(begin >= 0 && finish > begin);
  let callback, shown = false;
  const node = { requestVideoFrameCallback(fn) { callback = fn; return 42; } };
  const scope = { video: { current: node }, frameRequest: { current: null }, setHasFrame(value) { shown = value; } };
  runInNewContext(source.slice(begin, finish) + '\nthis.reveal = revealVideoFrame;', scope);
  scope.reveal(node);
  assert.equal(shown, false);
  callback();
  assert.equal(shown, true);
});

test('new unseen tiers preserve old feed cursors and reject invalid tiers', () => {
  const api = fs.readFileSync('worker-source/index.js', 'utf8');
  const begin = api.indexOf('function decodeRotatingCursor(');
  const finish = api.indexOf('async function rotatingPage(', begin);
  assert.ok(begin >= 0 && finish > begin);
  const scope = { atob, btoa, badRequest: message => new Error(message) };
  runInNewContext(api.slice(begin, finish) + '\nthis.decode = decodeRotatingCursor; this.encode = encodeRotatingCursor;', scope);
  const old = scope.encode(null, null, 0, 1, 123, true);
  assert.equal(scope.decode(old).fresh, 1);
  assert.equal(scope.decode(old).tier, 1);
  const current = scope.encode(null, null, 0, 2, 123, 2);
  assert.equal(scope.decode(current).fresh, 2);
  assert.equal(scope.decode(current).tier, 2);
  assert.throws(() => scope.decode(scope.encode(null, null, 0, 2, 123, true)));
});

test('relevance ranking avoids consecutive creators when another relevant creator is available', async () => {
  const api = fs.readFileSync('worker-source/index.js', 'utf8');
  const begin = api.indexOf('function discoveryTags(');
  const finish = api.indexOf('function notReported(', begin);
  const scope = { DELIVERY_RETENTION: 14 * 86400000, Date, Math, Set, Map };
  runInNewContext(api.slice(begin, finish) + '\nthis.rank = rankDiscovery;', scope);
  const db = {
    prepare() { return { bind() { return {}; } }; },
    async batch() { return Array.from({ length: 7 }, (_, index) => ({ results: index === 5 ? [{ creator: 'a' }] : [] })); },
  };
  const createdAt = new Date().toISOString();
  const item = (id, author) => ({ id, author: { id: author }, createdAt, caption: '', likeCount: 0, commentCount: 0 });
  const ranked = await scope.rank({ env: { DB: db } }, 'viewer', 'post', [item('a1', 'a'), item('a2', 'a'), item('b1', 'b')], '', false);
  assert.deepEqual(Array.from(ranked, row => row.id), ['a1', 'b1', 'a2']);
});
