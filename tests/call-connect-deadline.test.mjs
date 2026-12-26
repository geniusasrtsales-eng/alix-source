import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-calls.js', 'utf8');
function functions(start, end) {
  const a = source.indexOf('  function ' + start + '(');
  const b = source.indexOf('  function ' + end + '(', a + 1);
  assert.ok(a >= 0 && b > a);
  return source.slice(a, b);
}

test('an unanswered signaling request aborts and releases its deadline', async () => {
  let expire, cleared;
  const ctx = { AbortController, setTimeout(fn, ms) {expire = fn; assert.equal(ms, 10000); return 1;}, clearTimeout(id) {cleared = id;},
    fetch(_path, {signal}) {return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));} };
  vm.runInNewContext(functions('api', 'serial'), ctx);
  const request = ctx.api('/api/calls/qa/subscribe', {body:{}});
  expire();
  await assert.rejects(request, /took too long/);
  assert.equal(cleared, 1);
});

test('an initial connection times out once, while connecting successfully cancels it', () => {
  const owner = {}, pending = new Map(), seen = [];
  let ringtoneStopped = false;
  let id = 0;
  const track = {readyState:'live', muted:false};
  const ctx = {call:owner, callWasActive:false, callEnding:false, timer:null, CONNECT_TIMEOUT_MS:25000,
    pcPub:{connectionState:'connected'}, pcSub:{connectionState:'connected'}, remoteStream:{getAudioTracks:()=>[track]},
    setTimeout(fn, ms) {assert.equal(ms, 25000); pending.set(++id, fn); return id;}, clearTimeout(n) {pending.delete(n);},
    ringTimer: 0, stopTone(){ringtoneStopped = true;}, dbg(){}, toast(msg){seen.push(msg);}, hangUp(){seen.push('ended');},
    window:{}, canPlayCallMedia:()=>true, startTimer(){}, armChromeTimer(){}, callState:'connecting', setCallState(){},setStatus(){},setHint(){}};
  vm.runInNewContext(functions('stopConnectDeadline','startTimer'), ctx);
  ctx.startConnectDeadline(owner); ctx.startConnectDeadline(owner);
  assert.equal(pending.size, 1);
  ctx.updateConnectedState();
  assert.equal(pending.size, 0); assert.deepEqual(seen, []);
  assert.equal(ringtoneStopped, true);
  ctx.call = {}; ctx.callWasActive = false;
  ctx.startConnectDeadline(ctx.call);
  pending.get(ctx.call.connectDeadline)();
  assert.match(seen[0], /Could not connect/); assert.equal(seen[1], 'ended');
});

test('subscriber failure during initialization is retried once initialization clears', () => {
  const call = {subscribing:Promise.resolve()};
  let retry, resets = 0;
  const ctx = {call, navigator:{onLine:true}, resetCount:0, resetBusy:true, resetSubscriber(){resets++;},
    setTimeout(fn) {retry=fn;}};
  vm.runInNewContext(functions('retryFailedSubscriber', 'resetSubscriber'), ctx);
  ctx.retryFailedSubscriber(call);
  assert.equal(resets, 0);
  assert.equal(call.retrySubscriber, true);
  assert.equal(ctx.resetCount, 0);
  call.subscribing = null;
  ctx.finishSubscriberReset(call);
  retry();
  assert.equal(resets, 1);
  assert.equal(ctx.resetCount, 1);
  assert.equal(call.retrySubscriber, false);
  ctx.navigator.onLine = false;
  ctx.retryFailedSubscriber(call);
  assert.equal(ctx.resetCount, 1, 'an offline attempt must not use the retry budget');
});

test('a new advertised camera that never renders triggers one recovery; switching a previously rendered camera off does not', () => {
  const owner = {};
  const video = {kind:'video', userId:'peer', sessionId:'remote', trackName:'camera'};
  let now = 0, ready = false, resets = 0, unavailable = false;
  const ctx = {me:{id:'self'}, Date:{now:()=>now}, navigator:{onLine:true}, pcSub:{},
    subscribing:null, resetBusy:false, remotePictureReady:()=>ready,
    resetSubscriber(){resets++;}, setVideoWaiting(_on, value){unavailable=value;}};
  vm.runInNewContext(functions('watchRemoteVideo','connectSocket'), ctx);
  ctx.watchRemoteVideo(owner, [video], true);
  now = 7000;
  ctx.watchRemoteVideo(owner, [video], true);
  assert.equal(resets, 1);
  now = 11000;
  ctx.watchRemoteVideo(owner, [video], true);
  assert.equal(resets, 1);
  assert.equal(unavailable, true);
  const next = {...video,sessionId:'new-remote'};
  ready = true;
  ctx.watchRemoteVideo(owner, [next], true);
  ready = false;
  now = 25000;
  ctx.watchRemoteVideo(owner, [next], true);
  assert.equal(resets, 1);
});
