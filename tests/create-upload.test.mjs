import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync('worker-deployed/public/assets/alix-create.js', 'utf8');
const helpers = script.slice(script.indexOf('  var FILE_TYPES'), script.indexOf('  function updateTileProgress'));

test('photo picker types are normalized only when the reported MIME is missing or generic', () => {
  const { mime } = runInNewContext(helpers + ';({mime: fileMime})');
  assert.equal(mime({ name: 'IMG_001.HEIC', type: '' }), 'image/heic');
  assert.equal(mime({ name: 'IMG_002.JPG', type: 'application/octet-stream' }), 'image/jpeg');
  assert.equal(mime({ name: 'VID.MOV', type: '' }), 'video/quicktime');
  assert.equal(mime({ name: 'VID.MP4', type: 'video/quicktime' }), 'video/quicktime');
  assert.equal(mime({ name: 'bad.constructor', type: '' }), '');
});

test('native HEIC decoding sends a bounded JPEG, and a stalled decoder fails recoverably', async () => {
  let stalled = false, timeout, cancelled = false;
  const canvas = {
    getContext: () => ({ drawImage() {} }),
    toBlob(callback, type) { callback(new Blob(['photo'], { type })); }
  };
  class Image {
    naturalWidth = 4032;
    naturalHeight = 3024;
    set src(value) { if (!stalled) this.onload(); }
  }
  const convert = runInNewContext(helpers + ';convertPhoto', {
    Image, File, document: { createElement: () => canvas },
    setTimeout(fn) { timeout = fn; return 1; },
    clearTimeout() { cancelled = true; }
  });
  const item = { previewUrl: 'blob:photo', name: 'IMG_0001.HEIC' };
  const converted = await convert(item);
  assert.equal(converted.type, 'image/jpeg');
  assert.equal(converted.name, 'IMG_0001.jpg');
  assert.deepEqual([canvas.width, canvas.height], [2560, 1920]);
  assert.equal(cancelled, true);
  stalled = true;
  const pending = convert(item);
  timeout();
  await assert.rejects(pending, /sharing it as a JPG/);
});

test('file selection survives studio rerenders and is ignored if the editor is replaced', () => {
  const html = readFileSync('worker-deployed/public/create-studio.html', 'utf8');
  assert.match(html, /id="cs-root"[\s\S]*?<\/div>\s*<\/div>\s*<input id="cs-file"/);
  assert.doesNotMatch(script, /<input id="cs-file"/);
  const state = { view: 'editor', type: 'post', media: [] };
  const selected = [];
  let onChange, clicks = 0;
  const mediaInput = {
    addEventListener(type, handler) { assert.equal(type, 'change'); onChange = handler; },
    click() { clicks++; }
  };
  const picker = script.slice(script.indexOf('  function openMediaPicker'), script.indexOf('  function allUploaded'));
  const open = runInNewContext('var pickerMedia = null;\n' + picker + '\nopenMediaPicker;', {
    state, mediaInput, acceptsFor: () => 'image/jpeg', isSingleType: type => type === 'reel',
    addFiles: files => selected.push(files)
  });
  open();
  assert.equal(clicks, 1);
  assert.equal(mediaInput.multiple, true);
  mediaInput.files = ['selected-photo.jpg'];
  // Drafts and Circle metadata can re-render the studio while the picker is open;
  // the selection targets the editor's existing media array, not its DOM.
  state.drafts = [];
  onChange();
  assert.deepEqual(selected, [['selected-photo.jpg']]);
  open();
  state.media = [];
  onChange();
  assert.equal(selected.length, 1);
});
