import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("interacting with a feed control cancels pending navigation without changing reel gestures", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-home-redesign.js", "utf8");
  const code = source.slice(source.indexOf("  var pendingNav = null;"), source.indexOf("  // Navigation is queued from a real click only."));
  const listeners = {}, timers = new Map(), nav = [];
  let time = 10000, id = 0, likes = 0;
  const media = { addEventListener: (name, fn, capture) => { (listeners[name] ||= []).push({ fn, capture }); } };
  const card = { dataset: {}, querySelector: () => media };
  const link = { getAttribute: () => "/reels/one" };
  const surface = { closest: selector => selector === "a[href]" ? link : null };
  const control = { closest: selector => selector.includes("button") ? {} : null };
  const env = {
    Date: { now: () => time },
    setTimeout: (fn, ms) => { timers.set(++id, { fn, at: time + ms }); return id; },
    clearTimeout: key => timers.delete(key),
    window: { AlixNav: path => nav.push(path) },
    likeButton: () => ({ getAttribute: () => "Like", click: () => likes++ }),
    heartBurst() {},
  };
  runInNewContext("var lastTap = {card:null, at:0};\n" + code + "\nthis.bind = bindDoubleTap;", env);
  env.bind(card);
  function fire(type, target) {
    const event = { target, preventDefault() {} };
    for (const item of listeners[type] || []) item.fn(event);
  }
  function advance(ms) {
    time += ms;
    for (const [key, timer] of timers) if (timer.at <= time) { timers.delete(key); timer.fn(); }
  }
  fire("click", surface);
  fire("touchstart", control);
  fire("click", control);
  advance(400);
  assert.deepEqual(nav, []);
  fire("click", surface);
  fire("click", control);
  advance(400);
  assert.deepEqual(nav, [], "keyboard click also cancels queued navigation");
  fire("click", surface);
  advance(400);
  assert.deepEqual(nav, ["/reels/one"]);
  fire("click", surface);
  advance(100);
  fire("click", surface);
  advance(400);
  assert.equal(likes, 1);
  assert.deepEqual(nav, ["/reels/one"]);
});

test("feed mute updates every feed video without touching a reel viewer", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-ui.js", "utf8");
  const start = source.indexOf("/**\n * Feed mute safety net:");
  const end = source.indexOf("/* Only one video may play", start);
  const videos = [{ muted: true }, { muted: true }], reel = { muted: true };
  let click, label = "Unmute feed videos";
  const btn = {
    classList: { contains: name => name === "alix-player-mute" },
    getAttribute: () => label,
  };
  const doc = {
    addEventListener: (type, fn) => { if (type === "click") click = fn; },
    querySelectorAll: selector => {
      assert.equal(selector, ".alix-feed-player video");
      return videos;
    },
  };
  runInNewContext(source.slice(start, end), { window: {}, document: doc });
  const event = { target: { closest: () => btn } };
  click(event);
  assert.ok(videos.every(video => !video.muted));
  assert.equal(reel.muted, true);
  label = "Mute feed videos";
  click(event);
  assert.ok(videos.every(video => video.muted));
});

test("late arriving reels do not reorder videos already shown on a fresh feed", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/index-ALIX.js", "utf8");
  const start = source.indexOf("function alixStableHomeFeed(");
  const end = source.indexOf("function alixFeedText(", start);
  const env = {};
  runInNewContext(source.slice(start, end) + "\nthis.order = alixStableHomeFeed;", env);
  const posts = ["one", "two"].map(id => ({ id, kind: "post" }));
  const initial = [...env.order(posts, 42, "recommended", { mode: null, keys: [] })];
  const keys = initial.map(item => item.kind + ":" + item.id);
  const updated = { ...posts[0], refreshed: true };
  const reel = { id: "one", kind: "reel" };
  const merged = [...env.order([reel, updated, posts[1]], 42, "recommended", { mode: "recommended", keys })];
  assert.deepEqual(merged.slice(0, 2).map(item => item.id), initial.map(item => item.id));
  assert.equal(merged.find(item => item.kind === "post" && item.id === "one"), updated);
  assert.equal(merged[2], reel);
});


test("feed preserves each rotated stream and keeps the previous top from repeating", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/index-ALIX.js", "utf8");
  const start = source.indexOf("function alixStableHomeFeed(");
  const end = source.indexOf("function alixFeedText(", start);
  const env = {};
  runInNewContext(source.slice(start, end) + "\nthis.order = alixStableHomeFeed;", env);
  const posts = ["old", "new", "middle"].map(id => ({ kind: "post", id }));
  const reels = ["reel-old", "reel-new"].map(id => ({ kind: "reel", id }));
  const initial = [...env.order([...posts, ...reels], 0, "recommended", { mode: null, keys: [], lastTop: "" })];
  assert.deepEqual(initial.map(item => item.id), ["old", "reel-old", "new", "reel-new", "middle"]);
  const next = [...env.order([...posts, ...reels], 0, "recommended", { mode: null, keys: [], lastTop: "post:old" })];
  assert.equal(next[0].id, "reel-old");
  assert.deepEqual(next.filter(item => item.kind === "post").map(item => item.id), posts.map(item => item.id));
  assert.deepEqual(next.filter(item => item.kind === "reel").map(item => item.id), reels.map(item => item.id));
});


test("unseen feed items lead across posts and reels without pushing unseen items behind viewed items", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/index-ALIX.js", "utf8");
  const start = source.indexOf("function alixStableHomeFeed(");
  const end = source.indexOf("function alixFeedText(", start);
  const env = {};
  runInNewContext(source.slice(start, end) + "\nthis.order = alixStableHomeFeed;", env);
  const items = [
    { kind: "post", id: "unseen-1", post: { feedUnseen: true } },
    { kind: "post", id: "unseen-2", post: { feedUnseen: true } },
    { kind: "reel", id: "seen", reel: { feedUnseen: false } },
  ];
  const order = [...env.order(items, 0, "recommended", { mode: null, keys: [], lastTop: "post:unseen-1" })];
  assert.deepEqual(order.map(item => item.id), ["unseen-2", "unseen-1", "seen"]);
  const oneUnseen = [...env.order([items[0], items[2]], 1, "recommended", { mode: null, keys: [], lastTop: "post:unseen-1" })];
  assert.equal(oneUnseen[0].id, "unseen-1");
});

test("saved home tab belongs to the account and new accounts start on For You", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-home-redesign.js", "utf8");
  const start = source.indexOf("  var TABS_KEY = ");
  const end = source.indexOf("  /* ---------- comment previews", start);
  const storage = new Map([["alix.home.tab", "following"], ["alix.home.tab.user-1", "following"]]);
  const buttons = ["For You", "Following"].map((text, i) => ({
    textContent: text, dataset: {}, active: i === 0, handlers: [],
    classList: { add() {}, contains(name) { return name === "is-active" && buttons[i].active; } },
    addEventListener(type, fn) { if (type === "click") this.handlers.push(fn); },
    click() { buttons.forEach(btn => btn.active = btn === this); this.handlers.forEach(fn => fn()); },
  }));
  const env = {
    me: null, localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    document: { querySelectorAll: () => buttons, querySelector: () => buttons.find(btn => btn.active) },
    setTimeout() {}, enhanceAll() {},
  };
  runInNewContext(source.slice(start, end) + "\nthis.enhanceTabs = enhanceTabs;", env);
  env.enhanceTabs();
  assert.equal(buttons[0].active, true);
  env.me = { id: "user-1" }; env.enhanceTabs();
  assert.equal(buttons[1].active, true, "returning account restores its own tab");
  env.me = { id: "user-2" }; env.enhanceTabs();
  assert.equal(buttons[0].active, true, "new account does not inherit another account's Following tab");
  assert.equal(storage.get("alix.home.tab.user-1"), "following");
});

test('reels already shown keep their positions when another page arrives', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const shuffleStart = source.indexOf('function alixShuffle(');
  const shuffleEnd = source.indexOf('function alixFeedText(', shuffleStart);
  const stableStart = source.indexOf('function alixStableReels(');
  const stableEnd = source.indexOf('function O5()', stableStart);
  const env = {};
  runInNewContext(source.slice(shuffleStart, shuffleEnd) + source.slice(stableStart, stableEnd) + '\nthis.order = alixStableReels;', env);
  const first = Array.from({ length: 6 }, (_, i) => ({ id: String(i) }));
  const initial = [...env.order(first, 51, null)];
  const ids = initial.map(item => item.id);
  const newer = [...env.order([...first, { id: '6' }, { id: '7' }], 51, { seed: 51, ids })];
  assert.deepEqual(newer.slice(0, 6).map(item => item.id), ids);
  assert.deepEqual(new Set(newer.map(item => item.id)), new Set([...ids, '6', '7']));
  const updated = [...env.order([{ id: ids[0], updated: true }, ...first.filter(item => item.id !== ids[0])], 51, { seed: 51, ids })];
  assert.equal(updated[0].updated, true);
  const reshuffled = [...env.order([...first, { id: '6' }, { id: '7' }], 72, { seed: 51, ids })];
  assert.notDeepEqual(reshuffled.map(item => item.id), newer.map(item => item.id));
});

test('engagement changes do not refetch the active home or reels pages', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const start = source.indexOf('function alixEngagementQueries(');
  const end = source.indexOf('function useAlixEngagement(', start);
  const invalidations = [], env = {};
  runInNewContext(source.slice(start, end) + '\nthis.invalidate = alixRefreshEngagementQueries;', env);
  env.invalidate({ invalidateQueries: filter => invalidations.push(filter) }, 'reel');
  const active = { queryKey: ['reels', 'home', 'recommended'] }, viewer = { queryKey: ['reels'] }, profile = { queryKey: ['profile-reels', 'x'] };
  assert.equal(invalidations[0].predicate(active), false);
  assert.equal(invalidations[0].predicate(profile), true);
  assert.equal(invalidations[1].predicate(active), true);
  assert.equal(invalidations[1].predicate(viewer), true);
  assert.equal(invalidations[1].refetchType, 'none');
});

test('a delayed reel page cannot pull the viewer away after they scroll', async () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-reels.js', 'utf8');
  const start = source.indexOf('    // Reels auto-advance:');
  const end = source.indexOf('    /* scrub bar:', start);
  let ended, finish, target = -1;
  const pending = new Promise(resolve => { finish = resolve; });
  const env = {
    index: 0, st: { active: 0, mounted: true, done: false, items: [{}, {}], feed: { querySelector() { return { style: {} }; } } },
    video: { addEventListener(type, fn) { if (type === 'ended') ended = fn; } },
    loadFeed: () => pending, interactionRevision: 0, document: { hidden: false },
    animateAutoAdvance: i => { target = i; },
  };
  runInNewContext(source.slice(start, end), env);
  env.st.items = [{}];
  ended();
  env.st.active = 1;
  env.st.items = [{}, {}];
  finish(true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(target, -1, 'late page does not move away from the new active reel');
});

test('hidden native reel cannot pause the visible reel player', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-ui.js', 'utf8');
  const start = source.indexOf('/* Only one video may play');
  const end = source.indexOf('/* Admin studio:', start);
  let onPlay;
  const overlay = { paused: false, closest: () => null, pause() { this.paused = true; } };
  const hidden = { tagName: 'VIDEO', paused: false, closest: selector => selector === '[data-axr-hidden]' ? {} : null, pause() { this.paused = true; } };
  const doc = { addEventListener: (type, fn) => { if (type === 'play') onPlay = fn; }, querySelector: () => ({}), querySelectorAll: () => [hidden, overlay] };
  runInNewContext(source.slice(start, end), { window: {}, document: doc });
  onPlay({ target: hidden });
  assert.equal(hidden.paused, true);
  assert.equal(overlay.paused, false);
  const other = { tagName: 'VIDEO', paused: false, closest: () => null };
  onPlay({ target: other });
  assert.equal(overlay.paused, true, 'normal visible videos still pause each other');
});
