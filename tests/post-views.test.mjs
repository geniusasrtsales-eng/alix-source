import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("post views require sustained visibility and retry without duplicate counting", async () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-views.js", "utf8");
  const timers = new Map(), events = new Map(), calls = [], counts = [], classes = new Set();
  let now = 0, next = 0, observer;
  const doc = {
    hidden: false,
    documentElement: { classList: { contains: name => classes.has(name) } },
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: name => events.delete(name),
  };
  const env = {
    window: {}, document: doc,
    setTimeout: (fn, ms) => { timers.set(++next, { fn, at: now + ms }); return next; },
    clearTimeout: id => timers.delete(id),
    IntersectionObserver: class {
      constructor(fn) { observer = this; this.fn = fn; }
      observe() {}
      disconnect() { this.disconnected = true; }
      visible(ratio) { this.fn([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]); }
    },
    fetch: async url => {
      calls.push(url);
      if (calls.length === 1) throw new Error("temporary outage");
      return { ok: true, json: async () => ({ viewCount: 3 }) };
    },
  };
  runInNewContext(source, env);
  const stop = env.window.AlixViews.watch({ isConnected: true }, "post/one", value => counts.push(value));
  async function advance(ms) {
    now += ms;
    for (const [id, timer] of [...timers]) if (timer.at <= now) { timers.delete(id); timer.fn(); }
    await new Promise(resolve => setImmediate(resolve));
  }
  observer.visible(0.25);
  await advance(500);
  observer.visible(0);
  await advance(1000);
  assert.equal(calls.length, 0, "brief views do not count");
  observer.visible(0.5);
  doc.hidden = true; events.get("visibilitychange")();
  await advance(2000);
  assert.equal(calls.length, 0, "background tabs do not count");
  doc.hidden = false; events.get("visibilitychange")();
  classes.add("axc-open");
  await advance(1000);
  assert.equal(calls.length, 0, "a covered feed does not count");
  classes.clear();
  await advance(1500);
  assert.deepEqual(calls, ["/api/posts/post%2Fone/view"]);
  await advance(5000);
  assert.equal(calls.length, 2, "temporary failures retry");
  assert.deepEqual(counts, [3]);
  observer.visible(0); observer.visible(0.5);
  await advance(5000);
  assert.equal(calls.length, 2, "successful view is not sent again");
  stop();
  assert.equal(observer.disconnected, true);
  assert.equal(events.size, 0);
});
