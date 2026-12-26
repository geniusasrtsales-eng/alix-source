import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('chat refreshes coalesce and do not apply results after leaving', async () => {
  const source = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
  const poll = source.slice(source.indexOf('    function poll('), source.indexOf('    function applyReadEvent'));
  const outstanding = [];
  const root = { isConnected: true };
  let applications = 0;
  const run = runInNewContext(poll + '\npoll;', {
    root, state: { ready: true, initialMetadata: true }, id: 'chat', transcriptRevision: 0,
    api: { messages: () => new Promise(resolve => outstanding.push(resolve)) },
    normalize: () => { applications++; return []; },
  });
  run();
  run(false); // A timer tick must not schedule a redundant follow-up.
  assert.equal(outstanding.length, 1);
  assert.equal(root.isConnected, true);
  run();
  run();
  assert.equal(outstanding.length, 1);
  outstanding[0]({});
  await new Promise(setImmediate);
  assert.equal(outstanding.length, 2);
  assert.equal(applications, 1);
  run();
  root.isConnected = false;
  outstanding[1]({});
  await new Promise(setImmediate);
  assert.equal(outstanding.length, 2);
  assert.equal(applications, 1);
});

test('a poll started before an edit cannot overwrite the confirmed transcript', async () => {
  const source = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
  const poll = source.slice(source.indexOf('    function poll('), source.indexOf('    function applyReadEvent'));
  const outstanding = [];
  const applied = [];
  const context = {
    root: { isConnected: true }, state: { ready: true, initialMetadata: true }, id: 'chat', transcriptRevision: 0,
    api: { messages: () => new Promise(resolve => outstanding.push(resolve)) },
    normalize: data => { applied.push(data.body); return []; },
  };
  const run = runInNewContext(poll + '\npoll;', context);
  run();
  context.transcriptRevision += 1; // The edit was confirmed while the poll was in flight.
  outstanding[0]({ body: 'original' });
  await new Promise(setImmediate);
  assert.deepEqual(applied, []);
  assert.equal(outstanding.length, 2);
  outstanding[1]({ body: 'edited' });
  await new Promise(setImmediate);
  assert.deepEqual(applied, ['edited']);
});

test('a poll preserves older history at the cursor timestamp and reconciles once', async () => {
  const source = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
  const poll = source.slice(source.indexOf('    function poll('), source.indexOf('    function applyReadEvent'));
  const at = '2026-12-24T10:00:00.000Z';
  const older = { id: 'a', body: 'Older', createdAt: at };
  const edge = { id: 'b', body: 'First in page', createdAt: at };
  const deleted = { id: 'c', body: 'Deleted', createdAt: at };
  const incoming = { id: 'd', body: 'New', createdAt: '2026-12-24T10:01:00.000Z' };
  const state = {
    ready: true, initialMetadata: true, atBottom: false, unseenCount: 0,
    items: [older, edge, deleted], seen: { a: true, b: true, c: true },
  };
  const log = { scrollTop: 150 };
  const rendered = [];
  const run = runInNewContext(poll + '\npoll;', {
    state, log, root: { isConnected: true }, id: 'chat', transcriptRevision: 0,
    api: { messages: async () => ({ items: [edge, incoming], nextCursor: 'older' }) },
    normalize: data => data.items,
    syncStatuses() {}, markDelivered() {}, cacheSave() {}, updateJump() {}, applySearch() {},
    isOwn: () => false,
    refreshTranscript() {
      rendered.push(Array.from(state.items, item => item.id));
      log.scrollTop = 110; // Scroll offset restored by the reconciliation's row anchor.
    },
    render() { assert.fail('Should only reconcile once'); },
  });
  run();
  await new Promise(setImmediate);
  assert.deepEqual(rendered, [['a', 'b', 'd']]);
  assert.equal(log.scrollTop, 110);
  assert.equal(state.unseenCount, 1);
});
