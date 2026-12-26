import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync('worker-deployed/public/assets/alix-calls.js', 'utf8');
const slice = (start, end) => { const a = source.indexOf(start); const b = source.indexOf(end, a + start.length); assert.ok(a >= 0 && b > a); return source.slice(a, b); };
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return {promise, resolve}; }

test('a track update during negotiation triggers a fresh subscription without overlap', async () => {
  const first = deferred(), requests = [], trackA = {userId:'peer',trackName:'a',sessionId:'remote'}, trackB = {userId:'peer',trackName:'b',sessionId:'remote'};
  let snapshot = [trackA], active = 0, maxActive = 0;
  const pc = { localDescription:{sdp:'answer'}, async setRemoteDescription() {}, async createAnswer() {return {};}, async setLocalDescription() {} };
  const ctx = { call:{id:'call',participants:[]}, pcSub:pc, subSession:'local', subGen:1, subscribing:null, subscribeAgain:false, subscribed:{}, midMap:{}, me:{id:'me'}, knownTracks:{}, lastServerCall:{},
    freshTracks:()=>{const x=snapshot;snapshot=null;return x;}, recentServerCall:()=>null, dbg(){}, renderPeople(){}, waitForIce:async()=>{}, scheduleSubscribeRetry(){}, console,
    api:async (path, options) => {
      if (path === '/api/calls/call') {requests.push('state'); return {call:{tracks:[trackA,trackB],participants:[]}};}
      if (path.endsWith('/renegotiate')) {requests.push('answer'); return {};}
      if (path.endsWith('/subscribe')) {const names=options.body.tracks.map(t=>t.trackName);requests.push('subscribe:'+names.join(','));maxActive=Math.max(maxActive,++active); if(names[0]==='a') await first.promise; active--; return {sessionDescription:{type:'offer'},tracks:names.map((name,i)=>({trackName:name,mid:String(i)}))};}
      throw Error(path);
    }
  };
  vm.runInNewContext(slice('  function syncSubscriptions() {','  /** Replace the outgoing video track'),ctx);
  const pending=ctx.syncSubscriptions(); await tick();
  ctx.syncSubscriptions(); assert.deepEqual(requests,['subscribe:a']);
  first.resolve(); await pending; await tick(); await tick();
  assert.deepEqual(requests,['subscribe:a','answer','state','subscribe:b','answer']);
  assert.equal(maxActive,1); assert.equal(ctx.subscribed['a|remote'],true); assert.equal(ctx.subscribed['b|remote'],true);
});

test('a partial SFU response retries the missing video without resubscribing audio', async () => {
  const audio = { userId: 'peer', trackName: 'mic', sessionId: 'remote' };
  const video = { userId: 'peer', trackName: 'camera', sessionId: 'remote' };
  const sent = [];
  let retries = 0;
  const pc = {
    localDescription: { sdp: 'answer' },
    async setRemoteDescription() {}, async createAnswer() { return {}; }, async setLocalDescription() {},
  };
  const ctx = {
    call: { id: 'call' }, pcSub: pc, subSession: 'local', subGen: 1,
    subscribing: null, subscribeAgain: false, subscribed: {}, midMap: {},
    me: { id: 'me' }, freshTracks: () => [audio, video], dbg() {}, renderPeople() {},
    waitForIce: async () => {}, scheduleSubscribeRetry() { retries++; }, console,
    async api(path, options) {
      if (path.endsWith('/renegotiate')) return {};
      sent.push(options.body.tracks.map(t => t.trackName));
      return { sessionDescription: { type: 'offer' }, tracks: sent.length === 1
        ? [{ trackName: 'mic', mid: '0' }, { trackName: 'camera', errorCode: 'unavailable' }]
        : [{ trackName: 'camera', mid: '1' }] };
    },
  };
  vm.runInNewContext(slice('  function syncSubscriptions() {','  /** Replace the outgoing video track'),ctx);
  await ctx.syncSubscriptions();
  assert.equal(ctx.subscribed['mic|remote'], true);
  assert.equal(ctx.subscribed['camera|remote'], undefined);
  assert.equal(retries, 1);
  await ctx.syncSubscriptions();
  assert.deepEqual(sent, [['mic','camera'], ['camera']]);
  assert.equal(ctx.subscribed['camera|remote'], true);
});

test('incoming call prepares transport while ringing without requesting media', async () => {
  const events=[];
  const ctx={call:null,me:{id:'callee'},ui:{name:{},label:{},verified:{style:{}}},RING_TIMEOUT_MS:75000,
    pauseAllMedia(){},prefetchIce(){},seedTracks(){},injectStyles(){},buildUI(){},setMode(){},setAvatar(){},setStatus(){},renderIncomingControls(){},startTone(){},startStateSync(){},setCallState(){},
    warmSessions(){events.push('sessions');},warmPublisher(owner){assert.equal(owner.status,'ringing');events.push('publisher');},startSubscribing(){events.push('subscriber');return Promise.resolve();},
    getMedia(){throw Error('microphone requested while ringing');},window:{},setTimeout(){return 1;},clearTimeout(){},ringTimer:null};
  vm.runInNewContext(slice('  function isIncomingInvite(incoming) {','  function pauseAllMedia()'),ctx);
  const offer = {id:'call',callType:'voice',status:'ringing',callerId:'caller',participants:[{userId:'callee',status:'invited'}]};
  ctx.ring({...offer, callerId:'callee'});
  ctx.ring({...offer, participants:[{userId:'callee',status:'joined'}]});
  ctx.ring({...offer, participants:[]});
  assert.equal(ctx.call,null);
  assert.deepEqual(events,[]);
  ctx.ring(offer);
  assert.deepEqual(events,['sessions','publisher','subscriber']);
});

test('a lost relay answer acknowledgement rebuilds only the subscriber', async () => {
  const call = { id: 'call' };
  const track = { userId: 'peer', trackName: 'mic', sessionId: 'remote' };
  const pc = {
    signalingState: 'stable', localDescription: { sdp: 'answer' },
    async setRemoteDescription() {}, async createAnswer() { return {}; }, async setLocalDescription() {},
  };
  let rebuilt = 0, sameSessionRetries = 0;
  const ctx = {
    call, pcSub: pc, subSession: 'local', subGen: 1, subscribing: null, subscribeAgain: false,
    subscribed: {}, midMap: {}, me: { id: 'me' }, freshTracks: () => [track], resetCount: 0,
    dbg() {}, renderPeople() {}, waitForIce: async () => {}, console: { error() {} },
    retryFailedSubscriber(owner) { assert.equal(owner, call); rebuilt++; },
    scheduleSubscribeRetry() { sameSessionRetries++; },
    async api(path) {
      if (path.endsWith('/renegotiate')) throw Error('Network request failed');
      return { sessionDescription: { type: 'offer' }, tracks: [{ trackName: 'mic', mid: '0' }] };
    },
  };
  vm.runInNewContext(slice('  function syncSubscriptions() {','  /** Replace the outgoing video track'),ctx);
  await ctx.syncSubscriptions();
  assert.equal(rebuilt, 1);
  assert.equal(sameSessionRetries, 0);
  assert.equal(ctx.subscribed['mic|remote'], undefined);
});
