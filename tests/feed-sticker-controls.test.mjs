import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('paused feed seeking clamps to valid positions and never starts playback', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/index-ALIX.js', 'utf8');
  const start = source.indexOf('  function seekPaused(event, delta) {');
  const end = source.indexOf('  function surfaceTap(event) {', start);
  assert.ok(start >= 0 && end > start);
  const node = { paused: true, duration: 25, currentTime: 7, seekable: { length: 0 } };
  const manualPause = { current: false }, tap = { current: 1 }, cleared = [];
  let elapsed = null;
  const seek = vm.runInNewContext('(' + source.slice(start, end).trim() + ')', {
    video: { current: node }, manualPause, tap, clearTimeout: id => cleared.push(id),
    setElapsed: value => { elapsed = value; },
  });
  let stopped = 0, prevented = 0;
  const event = { preventDefault: () => prevented++, stopPropagation: () => stopped++ };
  seek(event, -10);
  assert.equal(node.currentTime, 0);
  assert.equal(elapsed, 0);
  assert.equal(manualPause.current, true);
  assert.deepEqual(cleared, [1]);
  seek(event, 10);
  assert.equal(node.currentTime, 10);
  seek(event, 100);
  assert.equal(node.currentTime, 25);
  assert.equal(node.paused, true);
  node.seekable = { length: 2, start: i => [2, 18][i], end: i => [5, 22][i] };
  node.currentTime = 4;
  seek(event, 10);
  assert.equal(node.currentTime, 18);
  node.paused = false;
  seek(event, -10);
  assert.equal(node.currentTime, 18);
  assert.equal(prevented, 5);
  assert.equal(stopped, 5);
});

test('expanded sticker catalog keeps old tokens and supplies the Story picker', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-expressions.js', 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  const catalog = context.window.AlixExpressions;
  const entries = Object.values(catalog.storyStickers()).flat();
  assert.ok(entries.length >= 40);
  assert.ok(entries.some(([id]) => id === 'birthday'));
  assert.equal(catalog.previewText('Hi [[alix-sticker:heart]]'), 'Hi [Much love sticker]');
  assert.equal(catalog.previewText('[[alix-sticker:birthday]]'), '[Happy birthday sticker]');
  assert.equal(catalog.previewText('[[alix-sticker:unknown]]'), '[[alix-sticker:unknown]]');
});
