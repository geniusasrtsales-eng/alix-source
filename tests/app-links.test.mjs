import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const promptSource = fs.readFileSync('worker-deployed/public/assets/alix-install-prompt.js', 'utf8');
const linksSource = fs.readFileSync('worker-deployed/public/assets/alix-links.js', 'utf8');

function promptFixture({ ua = '', href = 'https://alix.alphaandomegacollege.org/p/POST?source=chat#comment-1', standalone = false, native = false, dismissed = false, returnTo = null } = {}) {
  const elements = {};
  let visible = null;
  const storage = new Map(dismissed ? [['alix.installPrompt.dismissedUntil', String(Date.now() + 10000)]] : []);
  const make = () => ({ hidden: false, setAttribute() {}, addEventListener(name, fn) { this[name] = fn; }, remove() { visible = null; } });
  const location = new URL(href);
  const document = {
    readyState: 'complete', getElementById: () => visible,
    createElement() {
      const root = make();
      root.querySelector = selector => elements[selector] || (elements[selector] = Object.assign(make(), { hidden: selector === '.alix-install-open' }));
      return root;
    },
    body: { appendChild(root) { visible = root; } },
  };
  const window = { matchMedia: () => ({ matches: standalone }), addEventListener() {}, AlixApp: native ? {} : undefined };
  const navigator = { userAgent: ua, platform: '', maxTouchPoints: 0 };
  const localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  runInNewContext(promptSource, { window, navigator, location, localStorage, sessionStorage: { getItem: () => returnTo }, document, URL, Date });
  return { elements, storage, location, isVisible: () => !!visible };
}

test('mobile install prompt has a safe Android handoff and dismissal', () => {
  const f = promptFixture({ ua: 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0' });
  assert.equal(f.isVisible(), true);
  const href = f.elements['.alix-install-open'].href;
  assert.match(href, /^intent:\/\/alix\.alphaandomegacollege\.org\/p\/POST\?source=chat#Intent;/);
  assert.match(href, /package=com\.alix\.app/);
  assert.match(href, /S\.alix_link_fragment=comment-1/);
  assert.ok(href.includes('S.browser_fallback_url=' + encodeURIComponent('https://alix.alphaandomegacollege.org/download/')));
  f.location.href = 'https://alix.alphaandomegacollege.org/reels/NEW?share=1#part-2';
  f.elements['.alix-install-open'].click();
  assert.match(f.elements['.alix-install-open'].href, /reels\/NEW\?share=1#Intent;/);
  assert.match(f.elements['.alix-install-open'].href, /S\.alix_link_fragment=part-2/);
  f.elements.button.click();
  assert.equal(f.isVisible(), false);
  assert.ok(Number(f.storage.get('alix.installPrompt.dismissedUntil')) > Date.now());
});

test('app handoff preserves a protected link remembered at login', () => {
  const ua = 'Mozilla/5.0 (Linux; Android 14) Chrome/126.0';
  const f = promptFixture({ ua, href: 'https://alix.alphaandomegacollege.org/login', returnTo: '/p/POST?x=1#comment' });
  assert.match(f.elements['.alix-install-open'].href, /\/p\/POST\?x=1#Intent;/);
  assert.match(f.elements['.alix-install-open'].href, /S\.alix_link_fragment=comment/);
  const unsafe = promptFixture({ ua, href: 'https://alix.alphaandomegacollege.org/login', returnTo: '//other.example/path' });
  assert.match(unsafe.elements['.alix-install-open'].href, /\/login#Intent;/);
});

test('install prompt avoids already-open apps and gives iOS installation instructions', () => {
  const mobile = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';
  assert.equal(promptFixture({ ua: mobile, standalone: true }).isVisible(), false);
  assert.equal(promptFixture({ ua: 'Android ALIXApp/1.0', native: true }).isVisible(), false);
  assert.equal(promptFixture({ ua: 'Desktop browser' }).isVisible(), false);
  assert.equal(promptFixture({ ua: mobile, dismissed: true }).isVisible(), false);
  assert.equal(promptFixture({ ua: mobile, href: 'https://alix.alphaandomegacollege.org/download/' }).isVisible(), false);
  const f = promptFixture({ ua: mobile });
  assert.equal(f.isVisible(), true);
  assert.match(f.elements.p.textContent, /Share.*Add to Home Screen/);
  assert.match(f.elements.p.textContent, /Open as Web App/);
  assert.equal(f.elements['.alix-install-open'].hidden, true);
  const unsupported = promptFixture({ ua: 'Mozilla/5.0 (Android 14; Mobile) Firefox/126.0' });
  assert.equal(unsupported.elements['.alix-install-open'].hidden, true);
  assert.equal(unsupported.elements.p.textContent, 'Get the ALIX app for your phone.');
});

test('external links let mobile operating systems resolve installed apps', () => {
  const navigated = [];
  const opened = [];
  const location = new URL('https://alix.alphaandomegacollege.org/messages');
  location.assign = url => navigated.push(url);
  const window = { open: (...args) => opened.push(args) };
  const navigator = { userAgent: 'Android Chrome/126', platform: '', maxTouchPoints: 0 };
  runInNewContext(linksSource, { window, navigator, location, URL, localStorage: {}, document: {}, history: {} });
  window.AlixLinks.openExternal('https://example.org/video?id=1');
  assert.deepEqual(navigated, ['https://example.org/video?id=1']);
  assert.deepEqual(opened, []);
  window.AlixLinks.openExternal('javascript:alert(1)');
  assert.equal(navigated.length, 1);
});

test('message links preserve native mobile navigation and Android bridge behavior', () => {
  const anchors = [];
  const location = new URL('https://alix.alphaandomegacollege.org/messages');
  const document = {
    createTextNode: value => ({ value }),
    createElement: () => {
      const node = { attrs: {}, setAttribute(key, value) { this.attrs[key] = value; }, addEventListener(_, fn) { this.click = fn; } };
      anchors.push(node);
      return node;
    },
  };
  const container = { firstChild: null, appendChild() {}, removeChild() {} };
  const window = {};
  runInNewContext(linksSource, { window, navigator: { userAgent: 'Android Chrome/126' }, location, URL, document, localStorage: {}, history: {} });
  window.AlixLinks.renderText(container, 'https://example.org/watch');
  const event = { prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
  anchors[0].click(event);
  assert.equal(anchors[0].target, '_self');
  assert.equal(event.prevented, false);
  assert.equal(event.stopped, true);
  const opened = [];
  window.AlixApp = { openExternal: url => opened.push(url) };
  anchors[0].click(event);
  assert.equal(event.prevented, true);
  assert.deepEqual(opened, ['https://example.org/watch']);
});

test('chat text recognizes bare domains without linking email addresses or duplicating URLs', () => {
  const window = {};
  runInNewContext(linksSource, { window, navigator: {}, location: new URL('https://alix.alphaandomegacollege.org/messages'), URL, localStorage: {}, document: {}, history: {} });
  const links = window.AlixLinks.extractLinks('See example.com/watch?q=1, https://other.test/path and mail me@sample.com.');
  assert.equal(links.length, 2);
  assert.equal(links[0].href, 'https://example.com/watch?q=1');
  assert.equal(links[1].href, 'https://other.test/path');
});
