import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-home-preload.js', 'utf8');
const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture(saveData = false) {
  const images = [], timers = new Map(), videoCalls = [];
  let timerId = 0;
  class Image {
    set src(url) { this.url = url; images.push(this); }
  }
  const window = { AlixThumbs: { get(media) { videoCalls.push(media); return Promise.resolve('blob:frame'); } } };
  runInNewContext(source, {
    window, Image, navigator: { connection: { saveData } }, Map, Promise, Object,
    setTimeout: (fn, ms) => { timers.set(++timerId, { fn, ms }); return timerId; },
    clearTimeout: id => timers.delete(id),
  });
  return { preload: window.AlixHomePreload, images, timers, videoCalls };
}

test('first feed media begins loading together and Home waits for the first previews', async () => {
  const f = fixture();
  let finished = false;
  const done = f.preload.prepare([
    { media: [{ id: 'photo', kind: 'image', url: '/media/photo' }] },
    { media: { id: 'reel', kind: 'video', url: '/media/reel', thumbUrl: '/media/reel?variant=thumb', hasThumbnail: true } },
    { media: [{ id: 'third', kind: 'image', url: '/media/third' }] },
  ]).then(() => { finished = true; });
  await settle();
  assert.deepEqual(f.images.map(x => x.url), ['/media/photo', '/media/reel?variant=thumb']);
  assert.equal(finished, false);
  f.images[0].onload(); f.images[1].onload();
  await done;
  assert.equal(finished, true);
  assert.equal(f.videoCalls.length, 0);
});

test('slow, failed or cancelled media never leaves the feed loading indefinitely', async () => {
  const f = fixture();
  const controller = new AbortController();
  let done = false;
  const pending = f.preload.prepare([{ media: [{ kind: 'image', url: '/slow' }] }], controller.signal).then(() => { done = true; });
  await settle();
  assert.equal(done, false);
  [...f.timers.values()].find(timer => timer.ms === 1200).fn();
  await pending;
  assert.equal(done, true);
  const aborted = f.preload.prepare([{ media: [{ kind: 'image', url: '/other' }] }], controller.signal);
  controller.abort();
  await aborted;
  await settle();
  assert.ok(!f.images.some(img => img.url === '/other'), 'cancelled navigation does not start more media requests');
  const missing = f.preload.prepare([{ media: [{ id: 'video', kind: 'video', url: '/video', thumbUrl: '/bad', hasThumbnail: true }] }]);
  await settle();
  f.images.find(x => x.url === '/bad').onerror();
  await missing;
  assert.equal(f.videoCalls[0].hasThumbnail, false, 'failed poster falls back to an extracted frame');
});

test('data saver avoids decoding missing video posters and preloads only one image', async () => {
  const f = fixture(true);
  await f.preload.prepare([{ media: { id: 'v', kind: 'video', url: '/v', hasThumbnail: false } }]);
  assert.equal(f.videoCalls.length, 0);
  const ready = f.preload.prepare([{ media: [{ kind: 'image', url: '/one' }] }, { media: [{ kind: 'image', url: '/two' }] }]);
  await settle();
  assert.deepEqual(f.images.map(x => x.url), ['/one']);
  f.images[0].onload(); await ready;
});

test('initial Home requests wait for warming, later pages and failed preloads remain usable', async () => {
  const bundle = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const begin = bundle.indexOf('async function alixLoadHomePage(');
  const end = bundle.indexOf('const TS = ', begin);
  let finish, calls = 0;
  const window = { AlixHomePreload: { prepare() { calls++; return new Promise(resolve => { finish = resolve; }); } } };
  const env = { window, Fe: async () => ({ items: [1] }) };
  runInNewContext(bundle.slice(begin, end) + '\nthis.load = alixLoadHomePage;', env);
  let complete = false;
  const first = env.load('/first', null, true).then(() => { complete = true; });
  await settle();
  assert.equal(calls, 1); assert.equal(complete, false);
  finish(); await first;
  await env.load('/next', null, false);
  assert.equal(calls, 1);
  window.AlixHomePreload.prepare = () => Promise.reject(new Error('unavailable'));
  assert.equal((await env.load('/first', null, true)).items[0], 1);
});


test('Home waits for the first posts and reels without blocking pagination or slow networks indefinitely', () => {
  const bundle = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const begin = bundle.indexOf('function alixHoldHomeFirstPage(');
  const end = bundle.indexOf('function alixStableHomeFeed(', begin);
  assert.ok(begin > 0 && end > begin);
  const env = {};
  runInNewContext(bundle.slice(begin, end) + '\nthis.hold = alixHoldHomeFirstPage;', env);
  const fetching = { isFetching: true, isFetchingNextPage: false };
  const done = { isFetching: false, isFetchingNextPage: false };
  const next = { isFetching: true, isFetchingNextPage: true };
  assert.equal(env.hold(0, done, fetching, false), true);
  assert.equal(env.hold(0, fetching, done, false), true);
  assert.equal(env.hold(0, done, done, false), false);
  assert.equal(env.hold(1, done, fetching, false), false);
  assert.equal(env.hold(0, done, fetching, true), false);
  assert.equal(env.hold(0, next, done, false), false);
});
