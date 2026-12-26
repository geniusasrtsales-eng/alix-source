import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('worker-deployed/public/assets/alix-reels.js', 'utf8');
const start = source.indexOf('  function animateAutoAdvance(index)');
const end = source.indexOf('  function onScroll()', start);
assert.ok(start > 0 && end > start);

function fixture(reduced = false) {
  let nextId = 1;
  const pending = new Map(), calls = [];
  const slides = [0, 1, 2].map(index => ({ offsetTop: index * 800, style: { display: '' }, dataset: { index: String(index) } }));
  const feed = {
    scrollTop: 0, style: { scrollSnapType: 'y mandatory' },
    querySelector: selector => slides[Number(selector.match(/"([0-9]+)"/)?.[1])] || null,
    querySelectorAll: () => slides
  };
  const state = { mounted: true, feed, items: slides, active: 0 };
  const env = {
    st: state, window: { matchMedia: () => ({ matches: reduced }) }, autoScroll: null,
    io: { takeRecords() {} }, setActive(index) { state.active = index; calls.push(index); },
    requestAnimationFrame(fn) { const id = nextId++; pending.set(id, fn); return id; },
    cancelAnimationFrame(id) { pending.delete(id); }
  };
  runInNewContext(source.slice(start, end) + '\nthis.start = animateAutoAdvance; this.cancel = cancelAutoScroll;', env);
  return { feed, state, calls, env, frame(time) { const [id, fn] = pending.entries().next().value; pending.delete(id); fn(time); }, get pending() { return pending.size; } };
}

test('automatic advance animates between reels then activates the next and restores snap', () => {
  const f = fixture();
  f.env.start(1);
  assert.equal(f.feed.style.scrollSnapType, 'none');
  f.frame(0);
  f.frame(180);
  assert.ok(f.feed.scrollTop > 0 && f.feed.scrollTop < 800, 'intermediate reel positions are visible');
  assert.deepEqual(f.calls, [], 'next reel waits until the transition ends');
  f.frame(360);
  assert.equal(f.feed.scrollTop, 800);
  assert.equal(f.feed.style.scrollSnapType, 'y mandatory');
  assert.deepEqual(f.calls, [1]);
  assert.equal(f.pending, 0);
});

test('user input cancels the animation and chooses the nearest visible reel', () => {
  const f = fixture();
  f.env.start(1);
  f.frame(0);
  f.frame(180);
  f.env.cancel(true);
  assert.equal(f.pending, 0);
  assert.equal(f.feed.style.scrollSnapType, 'y mandatory');
  assert.deepEqual(f.calls, [1]);
  f.env.start(2);
  f.env.cancel(false);
  assert.equal(f.pending, 0);
  assert.deepEqual(f.calls, [1], 'unmount does not start another reel');
});

test('reduced motion activates the next reel without animation', () => {
  const f = fixture(true);
  f.env.start(1);
  assert.equal(f.pending, 0);
  assert.equal(f.feed.scrollTop, 800);
  assert.deepEqual(f.calls, [1]);
  assert.equal(f.feed.style.scrollSnapType, 'y mandatory');
});
