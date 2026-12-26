import test from 'node:test';
import assert from 'node:assert/strict';
import { editHistory, editScene, stepScene, frameImage, filterCss } from '../worker-deployed/public/assets/alix-media-edit.mjs';

test('filter changes retain independent layers and undo/redo restore original media settings', () => {
  const layers = [{ id: 'caption', x: .3 }];
  const original = { media: { filter: 'Normal', x: .6 }, layers };
  const edit = editScene(editHistory(original), scene => ({ ...scene, media: { ...scene.media, filter: 'Warm' } }));
  assert.equal(edit.now.layers, layers);
  assert.equal(edit.now.media.x, .6);
  const undo = stepScene(edit, false);
  assert.equal(undo.now, original);
  assert.equal(stepScene(undo, true).now.media.filter, 'Warm');
  const branch = editScene(undo, scene => ({ ...scene, media: { ...scene.media, filter: 'Cool' } }));
  assert.equal(stepScene(branch, true).now.media.filter, 'Cool');
  assert.equal(filterCss('url(https://example.invalid)'), 'none');
});

test('image fitting covers the viewport without distortion or preserves the whole image', () => {
  assert.deepEqual(frameImage(400, 200, 200, 400, 'contain'), { width: 200, height: 100, x: 0, y: 150 });
  assert.deepEqual(frameImage(400, 200, 200, 400, 'cover', 1), { width: 800, height: 400, x: -600, y: 0 });
});
