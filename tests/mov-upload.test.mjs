import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const script = readFileSync('worker-deployed/public/assets/alix-create-stable-20261224.js', 'utf8');
const helpers = script.slice(script.indexOf('  var FILE_TYPES'), script.indexOf('  function convertPhoto'));
const add = script.slice(script.indexOf('  function addFiles('), script.indexOf('  function removeMedia('));

test('MOV picker selection enters the real conversion path while existing media remains unchanged', () => {
  const state = { type: 'post', media: [], uid: 0 };
  const started = [], notices = [];
  const ctx = { state, MAX_IMAGES: 10, File, URL: { createObjectURL: () => 'blob:test' },
    toast: msg => notices.push(msg), render() {}, startItem: item => started.push(item),
    isSingleType: () => false };
  runInNewContext(helpers + add + '\nthis.addFiles = addFiles;', ctx);
  ctx.addFiles([new File(['video'], 'iphone.MOV', { type: 'video/quicktime' }), new File(['photo'], 'photo.jpg', { type: 'image/jpeg' })]);
  assert.equal(started.length, 2);
  assert.equal(started[0].kind, 'video');
  assert.equal(started[0].needsConversion, true);
  assert.equal(started[0].conversionType, 'video');
  assert.equal(started[1].needsConversion, false);
  assert.deepEqual(notices, []);
});

test('reels and post picker accept iPhone MOV files', () => {
  const accept = script.slice(script.indexOf('  function acceptsFor('), script.indexOf('  function purposeFor('));
  const f = runInNewContext(accept + '\nacceptsFor;');
  assert.match(f('post'), /video\/quicktime/);
  assert.match(f('reel'), /\.mov/);
});

test('a stalled converter download times out, aborts all chunks and releases the next request', async () => {
  const { convertMovToMp4, requests, timeouts } = converterFixture();
  const first = convertMovToMp4({ name: 'slow.mov' });
  const next = convertMovToMp4({ name: 'next.mov' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 4);
  timeouts.shift()();
  await assert.rejects(first, /could not be downloaded/);
  assert.ok(requests.slice(0, 4).every(signal => signal.aborted));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 8);
  timeouts.shift()();
  await assert.rejects(next, /could not be downloaded/);
});

test('removing a MOV cancels the download even when the module import is pending', async () => {
  const { convertMovToMp4, requests } = converterFixture();
  const controller = new AbortController();
  const file = convertMovToMp4({ name: 'removed.mov' }, { signal: controller.signal });
  await new Promise(resolve => setImmediate(resolve));
  controller.abort();
  await assert.rejects(file, { name: 'AbortError' });
  assert.equal(requests.length, 4);
  assert.ok(requests.every(signal => signal.aborted));
});

function converterFixture() {
  const code = readFileSync('worker-deployed/public/assets/alix-mov-converter-stable-20261224.mjs', 'utf8')
    .replace("import('/assets/ffmpeg-0.12.15/index.js')", 'loadModule()')
    .replace('export function convertMovToMp4', 'function convertMovToMp4');
  const requests = [], timeouts = [];
  const convertMovToMp4 = runInNewContext(code + '\nconvertMovToMp4;', {
    AbortController, DOMException, loadModule: () => new Promise(() => {}),
    fetch: (_, { signal }) => { requests.push(signal); return new Promise(() => {}); },
    setTimeout(callback) { timeouts.push(callback); return 1; }, clearTimeout() {}
  });
  return { convertMovToMp4, requests, timeouts };
}
