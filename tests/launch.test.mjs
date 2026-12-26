import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-launch.js', 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup(path, response, initialNow = Date.now(), motion = false) {
  const nodes = [];
  const timers = [];
  const timeouts = [];
  const frames = [];
  let sparks = 0;
  let currentNow = initialNow;
  class FakeDate extends Date { static now() { return currentNow; } }
  class Element {
    constructor(tag) {
      this.tagName = tag; this.children = []; this.style = {};
      const classes = new Set();
      this.classList = { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value) };
    }
    appendChild(child) { this.children.push(child); child.parentNode = this; nodes.push(child); return child; }
    removeChild(child) { this.children = this.children.filter(item => item !== child); child.parentNode = null; }
    remove() { this.parentNode?.removeChild(this); }
    setAttribute() {}
    addEventListener() {}
    querySelector() { return { addEventListener() {}, textContent: '' }; }
    getContext() { return motion ? {setTransform() {}, clearRect() {}, beginPath() {}, arc() { sparks++; }, fill() {}} : null; }
  }
  const body = new Element('body');
  const doc = {
    body, head: new Element('head'), documentElement: new Element('html'), readyState: 'complete',
    createElement: tag => new Element(tag),
    getElementById: id => nodes.find(node => node.id === id && node.parentNode) || null,
    querySelector: () => ({}), addEventListener() {},
  };
  const location = { pathname: path };
  const result = { launchAt: '2099-01-01T00:00:00Z', now: currentNow, launched: false, exempt: false, ...response };
  const window = { innerWidth: 390, innerHeight: 844, matchMedia: () => ({ matches: !motion }), addEventListener() {}, removeEventListener() {} };
  runInNewContext(source, {
    window, document: doc, location, Date: FakeDate, Math, isFinite,
    fetch: async () => ({ ok: true, json: async () => ({ ...result }) }),
    setInterval: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    setTimeout: (fn, ms) => { timeouts.push({ fn, ms, cancelled: false }); return timeouts.length; },
    clearTimeout: id => { if (timeouts[id - 1]) timeouts[id - 1].cancelled = true; },
    clearInterval() {}, cancelAnimationFrame() {}, requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
  });
  return {
    doc, location, result, draw: () => { frames.splice(0).forEach(fn => fn()); return sparks; },
    setNow: now => { currentNow = now; result.now = now; },
    fireTimeout: ms => {
      const pending = [...timeouts].reverse().find(t => t.ms === ms && !t.cancelled);
      assert.ok(pending, 'expected timeout ' + ms);
      pending.cancelled = true;
      pending.fn();
    },
    tickRoute: () => timers.find(t => t.ms === 300).fn(),
    tickLaunch: () => timers.find(t => t.ms === 30000).fn(),
  };
}

test('launch countdown permits sign in and restores the countdown for non-exempt accounts', async () => {
  const app = setup('/', {});
  await flush();
  assert.ok(app.doc.getElementById('alix-launch'));
  assert.ok(app.doc.getElementById('alix-launch').children.some(el => el.innerHTML?.includes('href="/login"')));
  app.location.pathname = '/login'; app.tickRoute();
  assert.equal(app.doc.getElementById('alix-launch'), null);
  app.location.pathname = '/'; app.tickRoute();
  await flush();
  assert.ok(app.doc.getElementById('alix-launch'));
});

test('an exempt signed-in user can leave sign in without a countdown', async () => {
  const app = setup('/login', {});
  await flush();
  assert.equal(app.doc.getElementById('alix-launch'), null);
  app.result.exempt = true;
  app.location.pathname = '/'; app.tickRoute();
  await flush();
  assert.equal(app.doc.getElementById('alix-launch'), null);
  app.result.exempt = false;
  app.tickLaunch();
  await flush();
  assert.ok(app.doc.getElementById('alix-launch'));
  app.result.exempt = true;
  app.tickLaunch();
  await flush();
  assert.equal(app.doc.getElementById('alix-launch'), null);
});

test('the countdown permits registration and resumes after leaving the form', async () => {
  const app = setup('/register', {});
  await flush();
  assert.equal(app.doc.getElementById('alix-launch'), null);
  app.tickLaunch();
  await flush();
  assert.equal(app.doc.getElementById('alix-launch'), null);
  app.location.pathname = '/'; app.tickRoute();
  await flush();
  assert.ok(app.doc.getElementById('alix-launch'));
  app.location.pathname = '/register'; app.tickRoute();
  assert.equal(app.doc.getElementById('alix-launch'), null);
});


test('countdown announces 07:55 UTC and transitions when the new deadline arrives', async () => {
  const deadline = Date.parse('2026-12-21T07:55:00Z');
  const app = setup('/', { launchAt: '2026-12-21T07:55:00Z' }, deadline - 1000, true);
  await flush();
  const overlay = app.doc.getElementById('alix-launch');
  assert.ok(overlay, 'countdown remains visible before the deadline');
  assert.ok(overlay.children.some(node => node.innerHTML?.includes('21 DECEMBER 2026, 07:55 UTC')));
  app.setNow(deadline);
  app.fireTimeout(250);
  await flush();
  assert.equal(overlay.classList.contains('is-launching'), true, 'countdown transitions at the deadline');
  assert.ok(app.draw() > 0, 'fireworks draw sparks with motion enabled');
  app.fireTimeout(8000);
  assert.equal(app.doc.getElementById('alix-launch'), null, 'countdown clears after the live message');
});

test('all launch time defaults and the displayed asset use the new deadline', () => {
  const worker = fs.readFileSync('worker-deployed/worker.js', 'utf8');
  const config = fs.readFileSync('worker-deployed/wrangler.jsonc', 'utf8');
  const html = fs.readFileSync('worker-deployed/public/index.html', 'utf8');
  assert.equal((worker.match(/2026-12-21T07:55:00Z/g) || []).length, 3);
  assert.match(config, /"ALIX_LAUNCH_AT": "2026-12-21T07:55:00Z"/);
  assert.match(source, /DEFAULT_LAUNCH = '2026-12-21T07:55:00Z'/);
  assert.match(html, /alix-launch[.]js[?]v=9/);
});

test('fresh visits celebrate the release for all viewers without showing the countdown', async () => {
  const launchAt = '2026-12-21T07:55:00Z';
  for (const exempt of [false, true]) {
    const app = setup('/', { launchAt, launched: true, exempt }, Date.parse(launchAt) + 1, true);
    await flush();
    const overlay = app.doc.getElementById('alix-launch');
    assert.ok(overlay?.classList.contains('is-launching'));
    assert.ok(app.draw() > 0);
    app.fireTimeout(8000);
    assert.equal(app.doc.getElementById('alix-launch'), null);
  }
});
