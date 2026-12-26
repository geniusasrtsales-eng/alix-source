import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('worker-deployed/public/assets/alix-runtime.js', 'utf8');
function fixture(prior = {}, hasEntry = false, pathname = '/', readyState = 'complete') {
  let now = 100000, next = 0, observer = null;
  const timers = new Map(), listeners = new Map(), elements = new Map(), saved = new Map(Object.entries(prior));
  const root = { children: [], textContent: '' };
  function node(tag) {
    return {
      tagName: tag.toUpperCase(), id: '', textContent: '', children: [], classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
      setAttribute() {}, addEventListener() {}, querySelector() { return { textContent: '' }; },
      appendChild(child) { child.parentNode = this; this.children.push(child); if (child.id) elements.set(child.id, child); },
      removeChild(child) { this.children = this.children.filter(item => item !== child); elements.delete(child.id); child.parentNode = null; },
    };
  }
  const head = node('head'), body = node('body');
  const document = { head, body, documentElement: node('html'), hidden: false, readyState,
    querySelector: selector => selector === 'script[data-alix-entry]' && hasEntry ? {} : null,
    createElement: node, getElementById(id) { return id === 'root' ? root : elements.get(id) || null; }, addEventListener() {} };
  const window = { matchMedia: () => ({ matches: false }), addEventListener(name, fn) { listeners.set(name, fn); } };
  const location = { pathname, reload() {}, assign() {} };
  class MutationObserver { constructor(fn) { this.fn = fn; observer = this; } observe() {} disconnect() { if (observer === this) observer = null; } }
  const setTimer = (fn, delay) => { timers.set(++next, { fn, time: now + delay }); return next; };
  const clearTimer = id => timers.delete(id);
  const sessionStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) };
  const FakeDate = class extends Date { static now() { return now; } };
  runInNewContext(source, { window, document, location, sessionStorage, navigator: { onLine: true }, MutationObserver,
    setTimeout: setTimer, clearTimeout: clearTimer, setInterval: setTimer, clearInterval: clearTimer, requestAnimationFrame: fn => fn(), Date: FakeDate });
  function advance(ms) {
    const end = now + ms;
    while (true) {
      const due = [...timers].filter(([, timer]) => timer.time <= end).sort((a, b) => a[1].time - b[1].time)[0];
      if (!due) break;
      now = due[1].time; timers.delete(due[0]); due[1].fn();
    }
    now = end;
  }
  return {
    error(message) { listeners.get('error')({ target: window, message }); },
    entryFailure() { listeners.get('error')({ target: { tagName: 'SCRIPT', src: '/assets/main.js', hasAttribute: name => name === 'data-alix-entry' } }); },
    render() { root.children.push({}); if (observer) observer.fn(); },
    recovery: () => elements.has('alix-recovery'), advance,
    reloadLimited() { saved.set('alix.chunk.reload', String(now)); },
  };
}

test('a startup error does not cover a page that finishes rendering', () => {
  const app = fixture(); app.error('An optional feature failed'); app.advance(400); app.render(); app.advance(2000);
  assert.equal(app.recovery(), false);
});

test('a blank app offers recovery and closes it when the app renders', () => {
  const app = fixture(); app.error('App failed'); app.advance(1499); assert.equal(app.recovery(), false);
  app.advance(1); assert.equal(app.recovery(), true); app.render(); assert.equal(app.recovery(), false);
});

test('a previous page error does not cause a new false recovery', () => {
  const app = fixture({ 'alix.errlog': JSON.stringify([{ t: 1, kind: 'error', message: 'Old error' }]) });
  app.advance(15000); assert.equal(app.recovery(), false);
});

test('a repeated failed app script still offers recovery', () => {
  const app = fixture(); app.reloadLimited(); app.entryFailure(); assert.equal(app.recovery(), true);
  app.render(); assert.equal(app.recovery(), false);
});

test('a stalled app entry shows recovery even before DOMContentLoaded', () => {
  const app = fixture({}, true, '/login', 'loading');
  app.advance(14999);
  assert.equal(app.recovery(), false);
  app.advance(1);
  assert.equal(app.recovery(), true);
  app.render();
  assert.equal(app.recovery(), false);
});

test('a responsive app is not interrupted by a stalled optional script', () => {
  const app = fixture({}, true, '/', 'loading');
  app.render();
  app.advance(15000);
  assert.equal(app.recovery(), false);
});
