import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("page skeleton remains visible briefly, handles rapid navigation and always clears", () => {
  const html = readFileSync("worker-deployed/public/index.html", "utf8");
  const source = html.match(/var ALIX_STANDALONE = [\s\S]*?(?=\s*window\.AlixNav =)/)[0];
  const handlers = new Map(), timers = new Map(), nodes = new Set();
  const location = { pathname: "/" };
  const history = {
    pushState: (_state, _title, path) => { location.pathname = path; },
    replaceState: (_state, _title, path) => { location.pathname = path; },
  };
  const classList = { length: 0, add() {}, toggle() {} };
  let id = 0, now = 0;
  function advance(ms) {
    now += ms;
    let due;
    do {
      due = [...timers].filter(([, timer]) => timer.at <= now).sort((a, b) => a[1].at - b[1].at)[0];
      if (due) { timers.delete(due[0]); due[1].fn(); }
    } while (due);
  }
  function emit(name, detail, persisted = false) { handlers.get(name)({ detail, persisted }); }
  const loading = () => [...nodes][0];
  runInNewContext(source, {
    history, location, Date: { now: () => now },
    window: { addEventListener: (name, fn) => handlers.set(name, fn) },
    document: {
      body: { classList, appendChild: node => nodes.add(node) },
      addEventListener() {}, querySelectorAll: () => [],
      createElement() { return { setAttribute() {}, remove() { nodes.delete(this); } }; },
    },
    setTimeout: (fn, delay) => { timers.set(++id, { fn, at: now + delay }); return id; },
    clearTimeout: key => timers.delete(key),
  });
  history.pushState({}, "", "/search");
  assert.equal(nodes.size, 1, "fast navigation displays the skeleton immediately");
  assert.match(loading().innerHTML, /Loading search/);
  emit("alix-route-rendered", "/search");
  advance(219);
  assert.equal(nodes.size, 1, "fast commits stay visible long enough to be perceived");
  advance(1);
  assert.equal(nodes.size, 0, "the committed screen is revealed");

  history.pushState({}, "", "/messages");
  history.pushState({}, "", "/u/example/");
  assert.equal(nodes.size, 1, "only the newest destination is shown");
  assert.match(loading().innerHTML, /Loading profile/);
  emit("alix-route-rendered", "/messages");
  advance(250);
  assert.equal(nodes.size, 1, "an old commit cannot clear the current skeleton");
  emit("alix-route-rendered", "/u/example");
  advance(0);
  assert.equal(nodes.size, 0, "the current commit handles trailing slashes");

  location.pathname = "/messages";
  emit("popstate");
  assert.equal(nodes.size, 1);
  emit("pageshow", null, true);
  assert.equal(nodes.size, 0, "browser restoration clears stale state");

  history.pushState({}, "", "/messages");
  advance(4000);
  assert.equal(nodes.size, 0, "a missed commit cannot leave the page covered");
  history.pushState({}, "", "/search");
  history.pushState({}, "", "/login");
  assert.equal(nodes.size, 0, "auth redirects clear the previous skeleton");

  history.pushState({}, "", "/reels");
  emit("alix-route-rendered", "/reels");
  advance(220);
  history.replaceState({}, "", "/reels/01ARZ3NDEKTSV4RRFFQ69G5FAV");
  assert.equal(nodes.size, 0, "switching reels does not flash a page skeleton");
});

test("an active chat stays quiet, muted chats stay quiet, and background alerts include one Reply action", async () => {
  const source = readFileSync("worker-deployed/public/assets/alix-notify.js", "utf8");
  const id = "01ARZ3NDEKTSV4RRFFQ69G5FAV";
  const location = { pathname: "/messages/" + id };
  const document = {
    readyState: "complete", visibilityState: "visible", title: "ALIX",
    getElementById: () => ({}), addEventListener() {},
  };
  const store = new Map();
  const alerts = [];
  const sounds = [];
  const closed = [];
  const tray = [
    { tag: 'alix-conv-' + id, data: {}, close: () => closed.push('message') },
    { tag: 'alix-activity-reaction', data: { conversationId: id }, close: () => closed.push('reaction') },
    { tag: 'alix-conv-other', data: { conversationId: 'other' }, close: () => closed.push('other') },
  ];
  let subscribe;
  const last = { senderId: "peer", body: "New message", createdAt: new Date(1000).toISOString() };
  const convo = { id, participants: [], lastMessage: last, unreadCount: 1 };
  const registration = {
    showNotification: async (title, options) => { alerts.push({ title, options }); },
    getNotifications: async () => tray,
  };
  runInNewContext(source, {
    location, document, Notification: { permission: "granted" },
    navigator: { serviceWorker: { register: async () => registration, ready: Promise.resolve(registration),
      getRegistration: async () => registration } },
    localStorage: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    setTimeout() {}, setInterval() {},
    window: { addEventListener() {}, AlixRealtime: { subscribe: fn => { subscribe = fn; } },
      AlixSound: { play: cue => sounds.push(cue) } },
    fetch: async url => new Response(JSON.stringify(url === "/api/auth/session"
      ? { user: { id: "me" } } : { items: [convo] })),
  });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const arrive = async time => { last.createdAt = new Date(time).toISOString(); subscribe({ type: "message" }); await settle(); };
  await settle();
  assert.deepEqual(closed, ['message', 'reaction']);
  await arrive(2000);
  document.visibilityState = "hidden";
  location.pathname = "/messages";
  await arrive(2000);
  assert.equal(alerts.length, 0, "messages seen in the active chat do not alert after leaving");
  convo.isMuted = true;
  await arrive(3000);
  assert.equal(alerts.length, 0);
  convo.isMuted = false;
  await arrive(4000);
  await arrive(4000);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].options.data.conversationId, id);
  assert.equal(alerts[0].options.actions[0].action, "reply");
  assert.deepEqual(sounds, [], "system alerts do not also trigger an in-app sound");
});

test("typing expires after inactivity even while the unsent draft remains", async () => {
  const source = readFileSync("worker-deployed/public/assets/alix-chat-v2.js", "utf8");
  const composer = source.match(/    var typingIdle = null;[\s\S]*?(?=    sendBtn\.addEventListener)/)[0];
  const events = new Map();
  const timers = new Map();
  const typing = [];
  let now = 5000;
  let key = 0;
  const input = { value: "My unsent draft", addEventListener: (event, fn) => events.set(event, fn) };
  const document = { hidden: false, addEventListener: (event, fn) => events.set(event, fn) };
  const later = async ms => {
    now += ms;
    for (const [id, [fn, time]] of timers) if (time <= now) { timers.delete(id); fn(); }
    await new Promise(resolve => setImmediate(resolve));
  };
  runInNewContext(composer, {
    input, document, Date: { now: () => now }, id: "chat", conversationId: () => "chat",
    DRAFT_KEY: "draft-", localStorage: { setItem() {}, removeItem() {} }, root: { isConnected: true },
    window: { addEventListener: (event, fn) => events.set(event, fn) },
    api: { typing: async (_id, active) => { typing.push(active); } },
    clearTimeout: id => timers.delete(id),
    setTimeout: (fn, delay) => { timers.set(++key, [fn, now + delay]); return key; },
  });
  events.get("input")();
  await later(1900);
  events.get("input")();
  await later(2900);
  assert.deepEqual(typing, [true]);
  await later(100);
  assert.deepEqual(typing, [true, false]);
  assert.equal(input.value, "My unsent draft");
  await later(8000);
  assert.deepEqual(typing, [true, false], "an idle draft never restarts typing");
  events.get("input")();
  await later(100);
  events.get("blur")();
  await later(100);
  assert.deepEqual(typing, [true, false, true, false]);
});
