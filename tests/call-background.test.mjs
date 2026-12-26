import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync('worker-deployed/public/assets/alix-calls.js', 'utf8');
const bridge = source.slice(source.indexOf('  function remotePictureReady()'), source.indexOf('  // Some mobile browsers'));
const actions = source.slice(source.indexOf('    nativeAction: function'), source.indexOf('    openNotification: function'));

test('native voice stays live without enabling PiP; video needs a rendered remote track', () => {
  const updates = [];
  const track = { readyState: 'live', muted: false };
  const sandbox = {
    call: { id: 'voice', callType: 'voice' }, localStream: {}, callEnding: false, muted: false,
    ui: { remote: { readyState: 2, videoWidth: 720, videoHeight: 1280 } },
    remoteStream: { getVideoTracks: () => [track] }, preparedNativeCall: '', nativeSnapshot: '',
    window: { AlixApp: { setLiveCall: (...args) => updates.push(args) } },
  };
  runInNewContext(bridge, sandbox);
  sandbox.syncNativeCallState(true);
  sandbox.syncNativeCallState(true);
  assert.equal(updates.length, 1, 'identical state should not update Android twice');
  assert.deepEqual(updates[0].slice(0, 4), ['voice', true, false, false]);
  sandbox.syncNativeCallState(false);
  assert.deepEqual(updates[1].slice(0, 4), ['voice', false, false, false]);
  sandbox.call = { id: 'video', callType: 'video' };
  track.muted = true;
  sandbox.syncNativeCallState(true);
  assert.deepEqual(updates[2].slice(0, 4), ['video', true, true, false]);
  track.muted = false;
  sandbox.syncNativeCallState(true);
  assert.deepEqual(updates[3].slice(0, 7), ['video', true, true, true, false, 720, 1280]);
});

test('stale or unsupported system controls cannot change the current call', () => {
  const handled = [];
  const sandbox = {
    call: { id: 'current' }, callEnding: false,
    toggleMute: () => handled.push('mute'), endCall: () => handled.push('end'),
    restoreCall: () => handled.push('return'), resumeCallPlayback() {},
  };
  const controls = runInNewContext('({' + actions + '})', sandbox);
  controls.nativeAction('earlier', 'end');
  controls.nativeAction('current', 'other');
  controls.nativeAction('current', 'mute');
  controls.nativeAction('current', 'return');
  controls.nativeAction('current', 'end');
  sandbox.callEnding = true;
  controls.nativeAction('current', 'mute');
  assert.deepEqual(handled, ['mute', 'return', 'end']);
});
