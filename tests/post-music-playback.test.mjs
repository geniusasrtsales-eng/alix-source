import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('photo music autoplays in view, honors manual pause, and yields to other media', () => {
  const source = readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const handlers = new Map();
  const events = key => ({
    addEventListener(type, fn) { handlers.set(key + type, fn); },
    removeEventListener(type) { handlers.delete(key + type); },
    dispatchEvent(event) { handlers.get(key + event.type)?.(event); },
  });
  const node = { tagName: 'AUDIO', paused: true, plays: 0, muted: true,
    play() { this.paused = false; this.plays++; return Promise.resolve(); },
    pause() { this.paused = true; },
  };
  const card = {}, panel = { closest: () => card };
  let observe, observed, cleanup, playing, canPlay = true, call = false, ref = 0, mutedValue;
  const context = vm.createContext({
    window: { ...events('window:'), AlixCalls: { hasMediaFocus: () => call } },
    document: { ...events('document:'), hidden: false },
    IntersectionObserver: class {
      constructor(callback) { observe = callback; }
      observe(target) { observed = target; }
      unobserve() {}
      disconnect() {}
    },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    j: { useRef: val => ({ current: val === null ? (++ref === 1 ? node : panel) : val }),
      useState: () => [false, val => { playing = val; }], useEffect: fn => { cleanup = fn(); } },
    i: { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    alixUseMuted: () => [true, val => { mutedValue = val; }],
    feedPlaybackAllowed: () => canPlay,
    Ki: 'music', Vl: 'play', Yu: 'pause', Rv: 'muted', Tv: 'unmuted',
  });
  vm.runInContext(source.slice(source.indexOf('function n5('), source.indexOf('function alixTextPostColor')), context);
  const view = context.n5({ music: { title: 'Track', src: '/music/test.mp3' } });
  const [button, , , mute, audio] = view.props.children;
  assert.equal(observed, card, 'the post is observed, not its audio button');
  assert.equal(audio.props.muted, true, 'autoplay respects a viewer’s mute choice');
  handlers.get('document:play')({ target: { tagName: 'VIDEO' } });
  observe([{ isIntersecting: true, intersectionRatio: 0.5 }]);
  assert.equal(node.plays, 1, 'music starts as the post enters view');
  audio.props.onPlay({ currentTarget: node });
  assert.equal(playing, true);
  assert.equal(node.paused, false, 'claiming playback must not stop this track');
  mute.props.onClick();
  assert.equal(node.muted, false);
  assert.equal(mutedValue, false, 'sound control updates feed-wide preference');
  button.props.onClick();
  assert.equal(node.paused, true, 'pause is immediate');
  observe([{ isIntersecting: false, intersectionRatio: 0 }]);
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  assert.equal(node.plays, 1, 'manual pause survives scrolling');
  button.props.onClick();
  assert.equal(node.plays, 2);
  handlers.get('document:play')({ target: { tagName: 'VIDEO' } });
  assert.equal(node.paused, true, 'another player takes focus');
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  assert.equal(node.plays, 2, 'does not compete while another player is active');
  observe([{ isIntersecting: false, intersectionRatio: 0 }]);
  call = true;
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  assert.equal(node.plays, 2, 'no autoplay during a call');
  call = false;
  canPlay = false;
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  assert.equal(node.plays, 2, 'no autoplay in the Story or Reels viewer');
  canPlay = true;
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  assert.equal(node.plays, 3);
  handlers.get('window:alix-feed-video')({ detail: 'story-viewer' });
  assert.equal(node.paused, true);
  audio.props.onPause();
  audio.props.onPlay({ currentTarget: node });
  assert.equal(playing, false, 'a play rejected by the call/media guard stays paused');
  cleanup();
  assert.equal(handlers.size, 0);
});

test('blocked autoplay retries after a suitable gesture without overriding a pause', async () => {
  const source = readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const handlers = new Map();
  const events = prefix => ({
    addEventListener(type, fn) { handlers.set(prefix + type, fn); },
    removeEventListener(type) { handlers.delete(prefix + type); },
    dispatchEvent(event) { handlers.get(prefix + event.type)?.(event); },
  });
  let observe, references = 0, attempts = 0;
  const card = {}, panel = { closest: () => card };
  const node = { tagName: 'AUDIO', muted: true, paused: true,
    play() {
      attempts++;
      if (attempts === 1) return Promise.reject(Object.assign(new Error('blocked'), { name: 'NotAllowedError' }));
      this.paused = false;
      return Promise.resolve();
    },
    pause() { this.paused = true; },
  };
  const context = vm.createContext({
    window: { ...events('window:'), AlixCalls: { hasMediaFocus: () => false } },
    document: { ...events('document:'), hidden: false },
    IntersectionObserver: class { constructor(fn) { observe = fn; } observe() {} unobserve() {} disconnect() {} },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    j: { useRef: v => ({ current: v === null ? (++references === 1 ? node : panel) : v }),
      useState: () => [false, () => {}], useEffect: fn => fn() },
    i: { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    alixUseMuted: () => [true, () => {}], feedPlaybackAllowed: () => true,
    Ki: 'music', Vl: 'play', Yu: 'pause', Rv: 'muted', Tv: 'unmuted',
  });
  vm.runInContext(source.slice(source.indexOf('function n5('), source.indexOf('function alixTextPostColor')), context);
  const view = context.n5({ music: { title: 'Track', src: '/music/test.mp3' } });
  observe([{ isIntersecting: true, intersectionRatio: 1 }]);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(attempts, 1);
  assert.equal(node.paused, true);
  handlers.get('document:pointerup')({ target: { closest: () => ({}) } });
  assert.equal(attempts, 1, 'a button click is handled by that button');
  handlers.get('document:pointerup')({ target: { closest: () => null } });
  assert.equal(attempts, 2, 'a feed gesture unlocks blocked autoplay');
  assert.equal(node.paused, false);
  view.props.children[0].props.onClick();
  assert.equal(node.paused, true);
  handlers.get('document:pointerup')({ target: { closest: () => null } });
  assert.equal(attempts, 2, 'manual pause is respected');
});

test('without IntersectionObserver autoplay still tracks viewport visibility', () => {
  const source = readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const handlers = new Map();
  const events = key => ({
    addEventListener(type, fn) { handlers.set(key + type, fn); },
    removeEventListener(type) { handlers.delete(key + type); },
    dispatchEvent(event) { handlers.get(key + event.type)?.(event); },
  });
  let top = 700, references = 0, cleanup;
  const card = { getBoundingClientRect: () => ({ left: 0, right: 400, top, bottom: top + 400, width: 400, height: 400 }) };
  const node = { tagName: 'AUDIO', paused: true, plays: 0,
    play() { this.plays++; this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; },
  };
  const context = vm.createContext({
    window: { ...events('window:'), innerWidth: 400, innerHeight: 800, AlixCalls: { hasMediaFocus: () => false } },
    document: { ...events('document:'), hidden: false },
    IntersectionObserver: undefined,
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    j: { useRef: v => ({ current: v === null ? (++references === 1 ? node : { closest: () => card }) : v }),
      useState: () => [false, () => {}], useEffect: fn => { cleanup = fn(); } },
    i: { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) },
    alixUseMuted: () => [true, () => {}], feedPlaybackAllowed: () => true,
    Ki: 'music', Vl: 'play', Yu: 'pause', Rv: 'muted', Tv: 'unmuted',
  });
  vm.runInContext(source.slice(source.indexOf('function n5('), source.indexOf('function alixTextPostColor')), context);
  context.n5({ music: { title: 'Track', src: '/music/test.mp3' } });
  assert.equal(node.plays, 0, 'a mostly offscreen post stays quiet');
  top = 200;
  handlers.get('window:scroll')();
  assert.equal(node.plays, 1);
  top = 900;
  handlers.get('window:scroll')();
  assert.equal(node.paused, true);
  cleanup();
  assert.equal(handlers.size, 0);
});
