import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const worker = readFileSync('worker-deployed/public/sw.js', 'utf8');
function fixture(hit, network) {
  const handlers = new Map(), writes = [], requests = [];
  const origin = 'https://alix.example.test';
  const self = {location: {origin}, addEventListener: (event, handler) => handlers.set(event, handler)};
  const cache = {match: async () => hit, put: async (_, response) => { writes.push(response.headers.get('content-type')); }};
  runInNewContext(worker, {self, URL, Request, Response, caches: {open: async () => cache},
    fetch: async (_, options) => { requests.push(options?.cache); return network(); }});
  return {writes, requests, asset(path) {
    let response;
    handlers.get('fetch')({request: new Request(origin + path), respondWith: value => { response = value; }});
    return response;
  }};
}
const html = () => new Response('<html></html>', {headers: {'content-type': 'text/html'}});
const javascript = () => new Response('export {}', {headers: {'content-type': 'text/javascript; charset=utf-8'}});
test('refresh replaces an HTML response cached under a module URL', async () => {
  const app = fixture(html(), javascript);
  assert.equal(await (await app.asset('/assets/index-ALIX.js?v=118')).text(), 'export {}');
  assert.deepEqual(app.requests, ['reload']);
  assert.deepEqual(app.writes, ['text/javascript; charset=utf-8']);
});
test('a network HTML fallback is never cached as a stylesheet', async () => {
  const app = fixture(null, html);
  await app.asset('/assets/profile.css?v=6');
  assert.deepEqual(app.writes, []);
});
test('an invalid cached script does not masquerade as an offline module', async () => {
  const app = fixture(html(), () => { throw new Error('offline'); });
  assert.equal((await app.asset('/assets/index-ALIX.js?v=118')).status, 504);
});
test('a valid cached script remains available offline', async () => {
  const app = fixture(javascript(), () => { throw new Error('offline'); });
  assert.equal(await (await app.asset('/assets/index-ALIX.js?v=118')).text(), 'export {}');
  assert.deepEqual(app.requests, []);
});
