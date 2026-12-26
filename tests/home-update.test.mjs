import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-updates.js', 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup({ native = true, installed = 21, latest = 22, seen = 0, cached = null } = {}) {
  let now = 10_000, checks = 0, fail = false, version = latest;
  const handlers = {}, docHandlers = {}, timers = [], notices = [], systemNotices = [], store = new Map();
  if (seen) store.set('alix.update.seenCode', String(seen));
  if (cached) store.set('alix.update.latest', JSON.stringify(cached));
  class Element {
    constructor(tag) { this.tagName = tag; this.children = []; this.dataset = {}; this.style = {}; this.parentNode = null; this.textContent = ''; }
    appendChild(node) { node.parentNode = this; this.children.push(node); return node; }
    remove() { if (!this.parentNode) return; this.parentNode.children = this.parentNode.children.filter(item => item !== this); this.parentNode = null; }
    get previousElementSibling() { if (!this.parentNode) return null; const index = this.parentNode.children.indexOf(this); return this.parentNode.children[index - 1] || null; }
    insertAdjacentElement(position, node) { assert.equal(position, 'afterend'); const items = this.parentNode.children; node.parentNode = this.parentNode; items.splice(items.indexOf(this) + 1, 0, node); }
    setAttribute(key, value) { this[key] = value; }
    addEventListener() {}
  }
  const html = new Element('html'), head = new Element('head'), main = new Element('main');
  html.appendChild(head); html.appendChild(main);
  let intro = new Element('section'); intro.className = 'alix-home-intro'; main.appendChild(intro);
  function byId(node, id) { return node.id === id ? node : node.children.map(child => byId(child, id)).find(Boolean); }
  const doc = {
    head, documentElement: html, readyState: 'complete', visibilityState: 'visible',
    createElement: tag => new Element(tag), getElementById: id => byId(html, id) || null,
    querySelector: selector => selector === '.alix-home-intro' && intro.parentNode ? intro : null,
    querySelectorAll: () => [], addEventListener: (type, fn) => { docHandlers[type] = fn; },
  };
  const location = { pathname: '/' };
  const window = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    AlixNotify: { showCard: card => notices.push(card), notify: note => systemNotices.push(note) },
  };
  if (native) window.AlixApp = { versionName: () => '1.0', versionCode: () => installed };
  let observer;
  const context = {
    window, document: doc, location, Promise,
    Date: { now: () => now },
    localStorage: { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) },
    fetch: async url => { checks++; assert.match(url, /^\/download\/version\.json\?/); if (fail) throw Error('offline'); return {ok:true, json:async()=>({version: '1.' + version, versionCode:version})}; },
    setTimeout: fn => { timers.push(fn); }, setInterval: fn => { timers.push(fn); }, requestAnimationFrame: fn => fn(),
    MutationObserver: class { constructor(fn) { observer = fn; } observe() {} },
  };
  vm.runInNewContext(source, context);
  return { window, doc, main, notices, systemNotices, location, timers,
    checks: () => checks, setLatest: value => { version = value; }, advance: value => { now += value; },
    setFail: value => { fail = value; },
    navigate: path => { location.pathname = path; handlers.popstate(); },
    replaceHome: () => { intro.remove(); intro = new Element('section'); intro.className = 'alix-home-intro'; main.appendChild(intro); observer(); },
  };
}

test('home shows a previously announced native update and restores it after navigation', async () => {
  const app = setup({seen:22}); await flush();
  let banner = app.doc.getElementById('alix-home-update');
  assert.ok(banner); assert.equal(banner.children[0].children[1].textContent, 'Version 1.22 is ready to install.');
  assert.equal(banner.children[1].href, '/download'); assert.equal(app.notices.length, 0);
  app.navigate('/messages'); assert.equal(app.doc.getElementById('alix-home-update'), null);
  app.navigate('/'); assert.ok(app.doc.getElementById('alix-home-update'));
  app.replaceHome(); banner = app.doc.getElementById('alix-home-update'); assert.ok(banner);
  assert.equal(app.main.children.filter(item => item.id === 'alix-home-update').length, 1);
  assert.equal(app.checks(), 1);
});

test('up-to-date apps have no banner and see a newer release on a later check', async () => {
  const app = setup({installed:22}); await flush();
  assert.equal(app.doc.getElementById('alix-home-update'), null);
  app.setLatest(23); app.advance(6 * 60 * 60 * 1000 + 1);
  await app.window.AlixUpdates.autoCheck();
  assert.equal(app.doc.getElementById('alix-home-update').dataset.version, '23');
  assert.equal(app.notices.length, 1);
  assert.equal(app.systemNotices.length, 1);
  assert.equal(app.systemNotices[0].url, '/download/');
  assert.equal(app.systemNotices[0].tag, 'alix-update-23');
});

test('failed checks retry and web browsers do not get an Android update banner', async () => {
  const app = setup(); await flush();
  app.advance(6 * 60 * 60 * 1000 + 1); app.setFail(true); await app.window.AlixUpdates.autoCheck();
  assert.ok(app.doc.getElementById('alix-home-update'));
  app.setFail(false); app.setLatest(24); await app.window.AlixUpdates.autoCheck();
  assert.equal(app.doc.getElementById('alix-home-update').dataset.version, '24');
  const web = setup({native:false}); await flush();
  assert.equal(web.checks(), 0); assert.equal(web.doc.getElementById('alix-home-update'), null);
});

test('a fresh cached update restores Home without another check, and a new install hides it', async () => {
  const cached = {at: 9000, code: 22, name: '1.22'};
  const old = setup({cached}); await flush();
  assert.equal(old.checks(), 0);
  assert.equal(old.doc.getElementById('alix-home-update').dataset.version, '22');
  const updated = setup({cached, installed:22}); await flush();
  assert.equal(updated.checks(), 0);
  assert.equal(updated.doc.getElementById('alix-home-update'), null);
});
