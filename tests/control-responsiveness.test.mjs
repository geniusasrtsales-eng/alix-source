import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('a burst of DOM changes schedules only one poster scan and later changes still scan', () => {
  const source = readFileSync('worker-deployed/public/assets/alix-ui.js', 'utf8');
  const from = source.indexOf('/* Every video gets a first-frame poster');
  const to = source.indexOf('/* Force-hide scrollbars', from);
  assert.ok(from >= 0 && to > from);
  const timers = [], handlers = {};
  let mutation, scans = 0, intervals = 0;
  const document = {
    documentElement: {}, hidden: false,
    querySelectorAll(selector) { assert.equal(selector, 'video'); scans++; return []; },
    addEventListener(name, callback) { handlers[name] = callback; },
  };
  const ctx = {
    window: {}, document, WeakSet,
    MutationObserver: class { constructor(callback) { mutation = callback; } observe() {} },
    setTimeout(callback) { timers.push(callback); },
    setInterval() { intervals++; },
  };
  vm.runInNewContext(source.slice(from, to), ctx);
  for (let n = 0; n < 300; n++) mutation();
  assert.equal(timers.length, 1, 'one scan is scheduled for a render burst');
  timers.shift()();
  assert.equal(scans, 1);
  mutation();
  assert.equal(timers.length, 1, 'later video insertions still trigger a scan');
  document.hidden = true;
  timers.shift()();
  assert.equal(scans, 1, 'hidden pages avoid unnecessary scans');
  document.hidden = false;
  handlers.DOMContentLoaded();
  assert.equal(scans, 2, 'initial rendering still scans');
  assert.equal(intervals, 1, 'periodic recovery is retained');
});
