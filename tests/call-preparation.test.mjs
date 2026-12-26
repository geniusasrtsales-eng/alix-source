import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-calls.js', 'utf8');
const start = source.indexOf('  function warmPublisher(owner) {');
const end = source.indexOf('  // Tell the native Android shell', start);
assert.ok(start >= 0 && end > start);
const functions = source.slice(start, end);
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function setup() {
  const ice = deferred(), session = deferred(), gather = deferred(), events = [];
  const track = { kind: 'audio', enabled: false };
  class Peer {
    constructor() { events.push('peer'); this.connectionState = 'new'; }
    addTransceiver(value) { assert.equal(value, track); events.push('track'); return { mid: '0' }; }
    async createOffer() { events.push('offer'); return { type: 'offer', sdp: 'offer' }; }
    async setLocalDescription() { events.push('local'); this.localDescription = { sdp: 'gathered-sdp' }; }
    async setRemoteDescription() { events.push('remote'); }
    close() { this.closed = true; events.push('close'); }
  }
  const owner = { id: 'call-1' };
  const ctx = {
    call: owner, pcPub: null, pubSession: null, pubTransceivers: {}, localMids: [],
    localStream: { getTracks: () => [track] }, iceConfig: {}, RTCPeerConnection: Peer,
    loadIce: () => ice.promise, takeSession: () => session.promise,
    waitForIce: () => { events.push('gather'); return gather.promise; },
    api: async (path, options) => { events.push('publish'); assert.equal(path, '/api/calls/call-1/publish'); assert.equal(options.body.sessionId, 'session-1'); assert.equal(options.body.sessionDescription.sdp, 'gathered-sdp'); assert.equal(options.body.tracks[0].kind, 'audio'); return { sessionDescription: { type: 'answer' }, tracks: [] }; },
    dbg() {}, updateConnectedState() {}, canPlayCallMedia: () => false, scheduleRepublish() {},
  };
  vm.runInNewContext(functions, ctx);
  return { ctx, owner, ice, session, gather, events, track };
}

test('caller prewarms ICE while media is pending and gathers in parallel with session creation', async () => {
  const {ctx, owner, ice, session, gather, events, track} = setup();
  ctx.warmPublisher(owner);
  ice.resolve();
  await tick();
  assert.deepEqual(events, ['peer']); // no media track has been attached yet
  const publishing = ctx.publishLocalTracks();
  await tick();
  assert.deepEqual(events, ['peer', 'track', 'offer', 'local', 'gather']);
  assert.equal(track.enabled, false);
  gather.resolve();
  await tick();
  assert.ok(!events.includes('publish'), 'must wait for the SFU session');
  session.resolve({ sessionId: 'session-1' });
  await publishing;
  assert.deepEqual(events.slice(-2), ['publish', 'remote']);
});

test('ending a call while ICE credentials load does not create a connection', async () => {
  const {ctx, owner, ice, events} = setup();
  ctx.warmPublisher(owner);
  ctx.call = null;
  ice.resolve();
  await owner.warmPublisher.promise;
  assert.deepEqual(events, []);
});

test('a failed session cancels a still pending prewarm and does not publish', async () => {
  const {ctx, owner, ice, session, events} = setup();
  ctx.warmPublisher(owner);
  const publishing = ctx.publishLocalTracks();
  session.reject(new Error('session failed'));
  await assert.rejects(publishing, /session failed/);
  ice.resolve();
  await tick();
  assert.deepEqual(events, []);
});

test('a failed session closes the prewarmed connection and stops publishing', async () => {
  const {ctx, owner, ice, session, events} = setup();
  ctx.warmPublisher(owner);
  ice.resolve();
  await tick();
  const pc = ctx.pcPub;
  const publishing = ctx.publishLocalTracks();
  await tick();
  session.reject(new Error('session failed'));
  await assert.rejects(publishing, /session failed/);
  assert.equal(pc.closed, true);
  assert.equal(ctx.pcPub, null);
  assert.ok(!events.includes('publish'));
});

test('publishing without a prewarmed connection still waits for ICE after the session is ready', async () => {
  const {ctx, ice, session, gather, events} = setup();
  const publishing = ctx.publishLocalTracks();
  session.resolve({ sessionId: 'session-1' });
  ice.resolve();
  await tick();
  assert.ok(events.includes('gather'));
  assert.ok(!events.includes('publish'));
  gather.resolve();
  await publishing;
  assert.deepEqual(events.slice(-2), ['publish', 'remote']);
});

test('ending during offer gathering never publishes the stale call', async () => {
  const {ctx, owner, ice, session, gather, events} = setup();
  ctx.warmPublisher(owner);
  ice.resolve();
  await tick();
  const publishing = ctx.publishLocalTracks();
  await tick();
  ctx.pcPub.close();
  ctx.pcPub = null;
  ctx.call = null;
  session.resolve({ sessionId: 'session-1' });
  gather.resolve();
  await assert.rejects(publishing, /Call ended/);
  assert.ok(!events.includes('publish'));
});
