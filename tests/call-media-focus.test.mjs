import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('background players cannot take over call media on play, navigation or visibility change', () => {
  function player(tagName, layer) {
    return {
      tagName, paused: true, isConnected: true, ended: false,
      closest: (selector) => selector === layer,
      pause() { this.paused = true; },
      play() { this.paused = false; return Promise.resolve(); },
    };
  }
  const remote = player('VIDEO'), local = player('VIDEO'), callAudio = player('AUDIO');
  const feed = player('VIDEO', '.alix-feed-card'), reel = player('VIDEO', '.axr-root');
  const note = player('AUDIO');
  const media = [remote, local, callAudio, feed, reel, note];
  const owned = new Set([remote, local, callAudio]);
  let focused = true;
  const handlers = {}, deferred = [];
  const document = { readyState: 'complete', hidden: false, addEventListener(type, fn) { handlers[type] = fn; }, querySelectorAll: () => media };
  const context = { document, location: { pathname: '/messages/a' }, history: {},
    window: { AlixCalls: { ownsMedia: el => owned.has(el), hasMediaFocus: () => focused }, addEventListener() {} },
    setInterval() {}, setTimeout(fn) { deferred.push(fn); } };
  context.history.pushState = () => { context.location.pathname = '/reels/'; };
  vm.runInNewContext(fs.readFileSync('worker-deployed/public/assets/alix-media-focus.js', 'utf8'), context);
  for (const el of owned) { el.play(); handlers.play({target: el}); }
  for (const el of [feed, reel, note]) { el.play(); handlers.play({target: el}); assert.equal(el.paused, true); }
  feed.play(); handlers.playing({target: feed});
  assert.equal(feed.paused, true);
  context.history.pushState();
  deferred.forEach(run => run());
  document.hidden = true;
  handlers.visibilitychange();
  for (const el of owned) assert.equal(el.paused, false);
  focused = false;
  feed.play();
  handlers.play({target: feed});
  assert.equal(feed.paused, false);
});
