import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('Home selects a single visible video, supports oversized clips, and pauses under overlays', () => {
  const source = readFileSync('worker-deployed/public/assets/index-ALIX-messaging-20261226.js', 'utf8');
  const block = source.slice(source.indexOf('const homeFeedPlayers = '), source.indexOf('function a5({ src, media, like, liked, postId'));
  const frames = [];
  let allow = true;
  const window = { innerHeight: 800 };
  const location = { pathname: '/' };
  const env = { window, location, feedPlaybackAllowed: () => allow,
    requestAnimationFrame: cb => frames.push(cb), MutationObserver: class {} };
  runInNewContext(block + '\nthis.players = homeFeedPlayers; this.update = updateHomeFeedPlayback;', env);
  const selected = new Set();
  const player = (name, top, bottom) => {
    const rect = { top, bottom, width: 320, height: bottom - top };
    env.players.set({ isConnected: true, getBoundingClientRect: () => rect }, active => {
      if (active) selected.add(name); else selected.delete(name);
    });
    return rect;
  };
  const first = player('first', 0, 570);
  const second = player('second', 570, 780);
  env.update(); env.update();
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.deepEqual([...selected], ['first']);
  Object.assign(first, { top: -430, bottom: -20 });
  Object.assign(second, { top: -410, bottom: 1050, height: 1460 });
  env.update(); frames.shift()();
  assert.deepEqual([...selected], ['second']);
  allow = false;
  env.update(); frames.shift()();
  assert.equal(selected.size, 0);
  allow = true;
  location.pathname = '/messages';
  env.update(); frames.shift()();
  assert.equal(selected.size, 0);
});
