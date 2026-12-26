import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const script = fs.readFileSync('worker-deployed/public/assets/alix-christmas-2026.js', 'utf8');
function run(clock) {
  let now = clock, active = false, callback, delay;
  const events = {};
  class Clock extends Date { static now() { return now; } }
  const ctx = {
    Date: Clock,
    document: { documentElement: { classList: { toggle: (_, value) => { active = value; } } }, addEventListener: (name, fn) => { events[name] = fn; } },
    window: { addEventListener: (name, fn) => { events[name] = fn; } },
    clearTimeout() {},
    setTimeout(fn, ms) { callback = fn; delay = ms; return 1; }
  };
  vm.runInNewContext(script, ctx);
  return { get active() { return active; }, get delay() { return delay; }, setNow(value) { now = value; }, tick() { callback(); }, events };
}
test('hats disappear at local midnight December 26 even on an open page', () => {
  const end = new Date(2026, 11, 26).getTime();
  const app = run(end - 5000);
  assert.equal(app.active, true);
  assert.equal(app.delay, 5000);
  app.setNow(end);
  app.tick();
  assert.equal(app.active, false);
});
test('fresh loads outside the season hide hats and restoring a paused page updates state', () => {
  const end = new Date(2026, 11, 26).getTime();
  assert.equal(run(end).active, false);
  assert.equal(run(new Date(2027, 11, 24).getTime()).active, false);
  const app = run(end - 60000);
  app.setNow(end + 1);
  app.events.visibilitychange();
  assert.equal(app.active, false);
});
