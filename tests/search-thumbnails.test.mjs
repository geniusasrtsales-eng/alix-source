import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync('worker-deployed/public/assets/alix-search.js', 'utf8');
const functions = source.slice(source.indexOf('  function normalizeItems('), source.indexOf('  function scheduleAccounts('));
function fixture() {
  const callbacks = [];
  const renders = [];
  const state = { items: [], loaded: false, loading: false, error: false };
  const context = vm.createContext({
    state, Set, encodeURIComponent,
    getJson: () => new Promise(resolve => callbacks.push(resolve)),
    render: () => renders.push({ loading: state.loading, error: state.error, labels: state.items.map(item => item.caption) })
  });
  vm.runInContext(functions + '\nthis.loadSearch = load;', context);
  return { state, callbacks, renders, load: context.loadSearch };
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const item = (id, caption, date, mediaId = id) => ({ id, caption, createdAt: date, media: { id: mediaId, kind: 'video' }, author: { username: 'author' } });

test('Search renders the first feed immediately, then appends unique results without moving it', async () => {
  const f = fixture();
  f.load();
  f.callbacks[0]({ items: [item('post', 'First', '2026-01-01')] });
  await tick();
  assert.deepEqual([...f.state.items].map(x => x.caption), ['First']);
  assert.equal(f.state.loading, false);
  f.callbacks[1]({ items: [item('reel', 'Second', '2026-02-01'), item('duplicate', 'Duplicate', '2026-03-01', 'post')] });
  await tick();
  assert.deepEqual([...f.state.items].map(x => x.caption), ['First', 'Second']);
  assert.equal(f.state.error, false);
});

test('Search waits for the other feed when the first is empty or malformed and allows retry after failure', async () => {
  const f = fixture();
  f.load();
  f.callbacks[0]({ items: [] });
  await tick();
  assert.equal(f.state.loading, true);
  f.callbacks[1](null);
  await tick();
  assert.equal(f.state.loading, false);
  assert.equal(f.state.error, false);
  const failed = fixture();
  failed.load();
  failed.callbacks[0]({ items: {} });
  failed.callbacks[1](null);
  await tick();
  assert.equal(failed.state.error, true);
  assert.equal(failed.state.loaded, false);
  failed.load();
  assert.equal(failed.callbacks.length, 4);
});
