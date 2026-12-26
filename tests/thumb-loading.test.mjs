import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function fixture() {
  let fetches = 0, videos = 0;
  const body = { appendChild() {} };
  function videoElement() {
    videos++;
    const listeners = {};
    return {
      videoWidth: 20, videoHeight: 20, duration: 1, readyState: 2,
      seeking: false, style: {}, setAttribute() {}, removeAttribute() { this.src = ''; }, remove() {},
      addEventListener(type, callback) { listeners[type] = callback; },
      removeEventListener(type) { delete listeners[type]; },
      load() {
        if (!this.src) return;
        queueMicrotask(() => {
          if (listeners.loadedmetadata) listeners.loadedmetadata();
          if (listeners.seeked) listeners.seeked();
        });
      }
    };
  }
  const canvas = () => ({
    getContext: () => ({ drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(16 * 16 * 4).fill(255) }) }),
    toBlob: callback => callback(new Blob(['frame'], { type: 'image/jpeg' }))
  });
  const window = {};
  const context = vm.createContext({
    window, document: { body, createElement: type => type === 'video' ? videoElement() : canvas() },
    URL: { createObjectURL: () => 'blob:frame', revokeObjectURL() {} },
    fetch: () => { fetches++; throw Error('unexpected network probe'); },
    AbortController, setTimeout, clearTimeout, queueMicrotask, Blob, Map, Promise, Date, Uint8ClampedArray
  });
  vm.runInContext(fs.readFileSync('worker-deployed/public/assets/alix-thumbs.js', 'utf8'), context);
  return { thumbs: window.AlixThumbs, stats: () => ({ fetches, videos }) };
}

test('stored posters are returned immediately without a duplicate probe', async () => {
  const f = fixture();
  const media = { id: 'new', url: '/media/new', thumbUrl: '/media/new?variant=thumb', hasThumbnail: true };
  assert.equal(f.thumbs.peek(media), media.thumbUrl);
  assert.equal(await f.thumbs.get(media), media.thumbUrl);
  assert.deepEqual(f.stats(), { fetches: 0, videos: 0 });
});

test('legacy videos skip an unavailable poster probe and share frame extraction', async () => {
  const f = fixture();
  const media = { id: 'old', url: '/media/old', thumbUrl: '/media/old?variant=thumb', hasThumbnail: false };
  const [first, second] = await Promise.all([f.thumbs.get(media), f.thumbs.get(media)]);
  assert.equal(first, 'blob:frame');
  assert.equal(second, first);
  assert.equal(await f.thumbs.get(media), first);
  assert.deepEqual(f.stats(), { fetches: 0, videos: 1 });
});

test('thumbnail cache pruning runs before closing its database', async () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-thumbs.js', 'utf8');
  const start = source.indexOf('  function writeFrame(');
  const end = source.indexOf('  function enqueue(', start);
  assert.ok(start >= 0 && end > start);
  let closed = false, deleted = 0, transactions = 0;
  const db = {
    close() { closed = true; },
    transaction() {
      assert.equal(closed, false, 'database stays open for pruning');
      transactions++;
      const tx = {};
      tx.objectStore = () => ({
        put() { queueMicrotask(() => tx.oncomplete()); },
        count() {
          const request = {};
          queueMicrotask(() => { request.result = 401; request.onsuccess(); });
          return request;
        },
        openCursor() {
          const request = {};
          queueMicrotask(() => {
            request.result = { delete() { deleted++; } };
            request.onsuccess();
            tx.oncomplete();
          });
          return request;
        },
      });
      return tx;
    },
  };
  const env = { canStore: () => true, openDb: () => Promise.resolve(db), writes: 19, STORE: 'frames', MAX_FRAMES: 400, queueMicrotask, Promise };
  vm.runInNewContext(source.slice(start, end) + '\nthis.write = writeFrame;', env);
  await env.write('video', new Blob(['poster']));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(transactions, 2);
  assert.equal(deleted, 1);
  assert.equal(closed, true);
});

test('poster fallback skips feed players and hidden thumbnail decoders', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-ui.js', 'utf8');
  const start = source.indexOf('/* Every video gets a first-frame poster before it plays. */');
  const end = source.indexOf('/* Force-hide scrollbars', start);
  let observer, scan, decoded = 0;
  const managed = { dataset: {}, getAttribute: () => null, closest: () => ({}), getBoundingClientRect: () => ({ top: 0, bottom: 100 }) };
  const hidden = { dataset: {}, getAttribute: name => name === 'aria-hidden' ? 'true' : null, closest: () => null, getBoundingClientRect: () => ({ top: 0, bottom: 1 }) };
  const document = { hidden: false, documentElement: {}, addEventListener() {}, querySelectorAll: () => [managed, hidden], createElement: () => { decoded++; return {}; } };
  const env = { window: { AlixThumbs: {}, innerHeight: 800 }, document, MutationObserver: class { constructor(cb) { observer = cb; } observe() {} }, setTimeout() {}, setInterval(fn) { scan = fn; } };
  vm.runInNewContext(source.slice(start, end), env);
  scan();
  assert.equal(decoded, 0);
  assert.equal(managed.dataset.alixPoster, undefined);
  assert.equal(hidden.dataset.alixPoster, undefined);
  assert.ok(observer);
});
