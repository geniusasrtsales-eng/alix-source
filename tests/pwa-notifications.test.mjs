import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('install manifest links to a standalone app and ships both icon sizes', () => {
  const root = 'worker-deployed/public';
  const shell = fs.readFileSync(root + '/index.html', 'utf8');
  assert.match(shell, /rel="manifest" href="\/manifest.webmanifest"/);
  const download = fs.readFileSync(root + '/download/index.html', 'utf8');
  assert.match(download, /rel="manifest" href="\/manifest.webmanifest"/);
  assert.match(download, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(download, /Open as Web App/);
  const manifest = JSON.parse(fs.readFileSync(root + '/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  for (const icon of manifest.icons) {
    const png = fs.readFileSync(root + icon.src);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
});

test('background calls and messages stay private and missed calls open filtered history', async () => {
  const events = {};
  const shown = [];
  const visited = [];
  const closed = [];
  const self = {
    location: new URL('https://alix.example.test'),
    addEventListener: (name, fn) => { events[name] = fn; },
    registration: {
      showNotification: async (title, options) => { shown.push({ title, ...options }); },
      getNotifications: async ({ tag }) => [{ close: () => closed.push(tag) }],
    },
    clients: {
      matchAll: async () => [],
      openWindow: async (path) => { visited.push(path); },
    },
  };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), { self, URL });
  async function run(name, args) {
    let wait;
    events[name]({ ...args, waitUntil: (p) => { wait = p; } });
    await wait;
  }
  const id = '01ABCDEF000000000000000000';
  for (const kind of ['incoming_call', 'missed_call', 'message']) {
    await run('push', { data: { json: () => ({ kind, id, body: 'private content', endpoint: 'https://elsewhere.test' }) } });
  }
  assert.deepEqual(closed, ['alix-ring-' + id]);
  assert.equal(shown[0].data.url, '/?call=' + id);
  assert.equal(shown[1].title, 'Missed call');
  assert.equal(shown[2].data.url, '/messages/' + id);
  assert.ok(!JSON.stringify(shown).includes('private content'));
  await run('notificationclick', { notification: { data: shown[1].data, close() {} } });
  assert.deepEqual(visited, ['/calls?filter=missed']);
});

test('private group story media bypasses the offline caches', async () => {
  const events = {};
  const self = { location: new URL('https://alix.example.test'), addEventListener: (name, fn) => { events[name] = fn; } };
  const cache = { match: async () => null, put: async () => {} };
  const caches = { open: async () => cache };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), {
    self, URL, Request, Response, caches,
    fetch: async () => new Response('image', { headers: { 'content-type': 'image/png' } }),
  });
  const id = '01ABCDEF000000000000000000';
  let handled = false;
  events.fetch({ request: new Request('https://alix.example.test/media/' + id + '?groupStory=' + id), respondWith: () => { handled = true; } });
  assert.equal(handled, false, 'the browser must fetch membership-protected media from the server');
  let result;
  events.fetch({ request: new Request('https://alix.example.test/media/' + id), respondWith: promise => { result = promise; } });
  assert.equal((await result).status, 200, 'existing media caching remains available');
  const source = fs.readFileSync('worker-deployed/public/assets/alix-offline-media.js', 'utf8');
  const start = source.indexOf('  function specFromUrl(');
  const end = source.indexOf('  function videoSrc(', start);
  const env = { URL, location: new URL('https://alix.example.test/') };
  runInNewContext(source.slice(start, end) + '\nthis.parse = specFromUrl;', env);
  assert.equal(env.parse('/media/' + id + '?groupStory=' + id), null, 'private media is not saved or substituted by the offline video store');
  assert.equal(env.parse('/media/' + id).id, id);
});

test('APK downloads never fall back to the cached app shell', () => {
  const events = {};
  const self = { location: new URL('https://alix.example.test'), addEventListener: (name, fn) => { events[name] = fn; } };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), { self, URL, caches: {} });
  let handled = false;
  events.fetch({ request: new Request('https://alix.example.test/download/alix-1.1.23.apk', { headers: { accept: 'text/html' } }), respondWith: () => { handled = true; } });
  assert.equal(handled, false);
});

test('activity push resolves details for the current account and safely opens the relevant content', async () => {
  const events = {}, shown = [], visited = [];
  const id = '01ABCDEF000000000000000000', target = '01ABCDEF000000000000000001';
  let items = [];
  const self = { location: new URL('https://alix.example.test'), addEventListener: (name, fn) => { events[name] = fn; },
    registration: { showNotification: async (title, opts) => shown.push({ title, ...opts }) },
    clients: { matchAll: async () => [], openWindow: async path => visited.push(path) } };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), { self, URL, fetch: async () => ({ ok: true, json: async () => ({ items }) }) });
  async function push(type, entityType, preview) {
    items = [{ id, type, entityType, entityId: target, preview, actor: { username: 'alex' } }];
    let wait;
    events.push({ data: { json: () => ({ kind: 'notification', id }) }, waitUntil: p => { wait = p; } });
    await wait;
    return shown.at(-1);
  }
  assert.equal((await push('follow', 'user')).body, '@alex started following you.');
  assert.equal((await push('like', 'reel')).body, '@alex liked your reel.');
  const comment = await push('comment', 'post', 'Nice photo');
  assert.equal(comment.body, '@alex commented on your post: “Nice photo”');
  assert.equal(comment.data.url, '/p/' + target + '?comments=1');
  const reaction = await push('message_reaction', 'conversation', '👍');
  assert.equal(reaction.body, '@alex reacted 👍 to your message.');
  assert.equal(reaction.data.url, '/messages/' + target);
  assert.equal(reaction.actions[0].action, 'reply');
  let done;
  events.notificationclick({ notification: { data: reaction.data, close() {} }, waitUntil: p => { done = p; } });
  await done;
  assert.deepEqual(visited, ['/messages/' + target]);
  events.notificationclick({ action: 'reply', notification: { data: reaction.data, close() {} }, waitUntil: p => { done = p; } });
  await done;
  assert.equal(visited[1], '/messages/' + target + '?reply=1');
  items = [];
  let wait;
  events.push({ data: { json: () => ({ kind: 'notification', id, body: 'untrusted' }) }, waitUntil: p => { wait = p; } });
  await wait;
  assert.equal(shown.at(-1).body, 'You have new activity.');
});

test('message previews require an up-to-date opt-in and push payloads stay private', async () => {
  const events = {}, shown = [], requests = [];
  let allowPreview = false;
  const self = { location: new URL('https://alix.example.test'),
    addEventListener: (name, fn) => { events[name] = fn; },
    registration: { showNotification: async (title, options) => shown.push({ title, ...options }) },
    clients: { matchAll: async () => [] } };
  const fetch = async path => {
    requests.push(path);
    if (path === '/api/push/preferences') return {ok:true,json:async()=>({preferences:{messagePreviews:allowPreview}})};
    if (path.includes('/messages?limit=1')) return {ok:true,json:async()=>({items:[{body:'A private message',isMine:false}]})};
    throw Error('Unexpected request');
  };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), {self, URL, fetch});
  async function push(previews) {
    let pending;
    events.push({data:{json:()=>({kind:'message',id:'01ABCDEF000000000000000000',previews,silent:true})},waitUntil:p=>pending=p});
    await pending;
  }
  await push(false);
  assert.equal(shown[0].body, 'You have a new message.');
  assert.equal(shown[0].silent, true);
  assert.deepEqual(requests, []);
  await push(true);
  assert.equal(shown[1].body, 'You have a new message.');
  assert.equal(requests.length, 1, 'a revoked opt-in never fetches message text');
  allowPreview = true;
  await push(true);
  assert.equal(shown[2].body, 'A private message');
  assert.equal(requests.length, 3);
});

test('a renewed push subscription is stored before the old one is removed', async () => {
  const events = {}, requests = [];
  let failSave = false;
  const self = {location:new URL('https://alix.example.test'), addEventListener:(name,fn)=>{events[name]=fn;}};
  const fetch = async (_url, options) => {
    requests.push(options.method);
    return {ok: !failSave || options.method !== 'POST'};
  };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js','utf8'), {self,URL,fetch});
  async function changed() {
    let pending;
    events.pushsubscriptionchange({
      oldSubscription:{endpoint:'https://old.example.test'},
      newSubscription:{endpoint:'https://new.example.test',toJSON:()=>({endpoint:'https://new.example.test'})},
      waitUntil:p=>pending=p,
    });
    await pending;
  }
  await changed();
  assert.deepEqual(requests, ['POST','DELETE']);
  requests.length=0;
  failSave=true;
  await changed();
  assert.deepEqual(requests, ['POST'], 'failed replacement must not remove the old subscription');
});

test('a push for another account does not reveal details or navigate to its chat', async () => {
  const events = {}, shown = [], requests = [];
  const self = {location:new URL('https://alix.example.test'),addEventListener:(name,fn)=>{events[name]=fn;},
    registration:{showNotification:async(title,options)=>shown.push({title,...options})},
    clients:{matchAll:async()=>[]}};
  const fetch = async path => {
    requests.push(path);
    if(path==='/api/auth/session') return {ok:true,json:async()=>({user:{id:'another-account'}})};
    throw Error('Private detail must not be loaded');
  };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js','utf8'),{self,URL,fetch});
  let pending;
  events.push({data:{json:()=>({kind:'message',id:'01ABCDEF000000000000000000',accountId:'original-account',previews:true})},waitUntil:p=>pending=p});
  await pending;
  assert.deepEqual(requests,['/api/auth/session']);
  assert.equal(shown[0].body,'Open ALIX to see your notifications.');
  assert.equal(shown[0].data.url,'/notifications');
  assert.equal(shown[0].actions,undefined);
});

test('failed subscription renewal schedules a supported background retry', async () => {
  const events = {}, operations = [];
  let fail = true;
  const sub = {toJSON:()=>({endpoint:'https://new.example.test'})};
  const self = {location:new URL('https://alix.example.test'), addEventListener:(n,fn)=>{events[n]=fn;},
    registration:{sync:{register:async tag=>operations.push(tag)},pushManager:{getSubscription:async()=>sub}}};
  const fetch = async () => {operations.push('POST');return {ok:!fail};};
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js','utf8'),{self,URL,fetch});
  let pending;
  events.pushsubscriptionchange({newSubscription:sub,waitUntil:p=>pending=p});
  await pending;
  assert.deepEqual(operations,['POST','alix-push-renewal']);
  fail = false;
  events.sync({tag:'alix-push-renewal',waitUntil:p=>pending=p});
  await pending;
  assert.deepEqual(operations,['POST','alix-push-renewal','POST']);
});

test('comment-like alerts open the original post and comment', async () => {
  const events = {}, shown = [];
  const id='01ABCDEF000000000000000000', comment='01ABCDEF000000000000000001', post='01ABCDEF000000000000000002';
  const self={location:new URL('https://alix.example.test'),addEventListener:(n,fn)=>{events[n]=fn;},
    registration:{showNotification:async(title,options)=>shown.push({title,...options})},clients:{matchAll:async()=>[]}};
  const fetch=async()=>({ok:true,json:async()=>({items:[{id,type:'comment_like',entityType:'comment',entityId:comment,postId:post,commentId:comment,actor:{username:'alex'}}]})});
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js','utf8'),{self,URL,fetch});
  let pending;
  events.push({data:{json:()=>({kind:'notification',id})},waitUntil:p=>pending=p});
  await pending;
  assert.equal(shown[0].data.url, '/p/'+post+'?comments=1&comment='+comment);
});

test('public avatar loads can reuse HTTP cache without extending it to private photos or story media', async () => {
  const events = {}, fetches = [], writes = [];
  const origin = 'https://alix.example.test';
  const self = { location: new URL(origin), addEventListener: (name, fn) => { events[name] = fn; } };
  const caches = { open: async () => ({ put: async req => writes.push(req.url) }) };
  runInNewContext(fs.readFileSync('worker-deployed/public/sw.js', 'utf8'), {
    self, URL, Response, caches,
    fetch: async (req, options) => {
      fetches.push(options.cache);
      return new Response('image', { headers: {
        'content-type': 'image/png',
        'cache-control': req.url.includes('000001') ? 'private, no-store' : 'public, max-age=0, must-revalidate',
      } });
    },
  });
  const urls = [
    '/media/01ABCDEF000000000000000000?variant=avatar',
    '/media/01ABCDEF000000000000000001?variant=avatar',
    '/media/01ABCDEF000000000000000002',
  ];
  for (const path of urls) {
    let response;
    events.fetch({ request: new Request(origin + path), respondWith: value => { response = value; } });
    assert.equal((await response).status, 200);
  }
  assert.deepEqual(fetches, ['default', 'default', 'no-cache']);
  assert.deepEqual(writes, [origin + urls[0], origin + urls[2]]);
});
