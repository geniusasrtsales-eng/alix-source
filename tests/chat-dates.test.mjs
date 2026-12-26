import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('chat dates use local calendar days even when daylight saving changes', () => {
  const timezone = process.env.TZ;
  process.env.TZ = 'America/New_York';
  try {
    const script = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
    const start = script.indexOf('  function formatTime(');
    const end = script.indexOf('  function prefs(', start);
    const { localDay, dayLabel, formatTime } = runInNewContext(script.slice(start, end) + '\n({localDay,dayLabel,formatTime})');
    // An early morning after the spring change and a late evening on the
    // fall change both expose the old subtract-24-hours error.
    for (const [now, yesterday] of [
      ['2026-03-09T00:15:00-04:00', '2026-03-08T23:00:00-04:00'],
      ['2026-11-01T23:30:00-05:00', '2026-10-31T23:00:00-04:00'],
    ]) {
      assert.equal(dayLabel(localDay(yesterday), new Date(now)), 'Yesterday');
      assert.equal(dayLabel(localDay(now), new Date(now)), 'Today');
    }
    assert.equal(localDay(null), null);
    assert.equal(formatTime(null), '');
  } finally {
    if (timezone === undefined) delete process.env.TZ;
    else process.env.TZ = timezone;
  }
});

test('prepending older chat pages keeps a single divider before the first message of each day', () => {
  const source = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
  function node(text, day) {
    return { text, dataset: day ? { day } : {}, remove() { rows.splice(rows.indexOf(this), 1); } };
  }
  const rows = [node('recent divider', 'recent'), node('latest message')];
  const fragment = () => ({
    children: [],
    appendChild(child) { this.children.push(child); },
  });
  const log = {
    get firstElementChild() { return rows[0]; },
    get firstChild() { return rows[0]; },
    insertBefore(frag, anchor) { rows.splice(rows.indexOf(anchor), 0, ...frag.children); },
  };
  const start = source.indexOf('    var renderDay = null;');
  const end = source.indexOf('    function scrollToBottom', start);
  const render = runInNewContext(source.slice(start, end) + '\nrender;', {
    log, document: { createDocumentFragment: fragment },
    markSenders() {}, queueMicrotask() {}, localDay: value => value,
    dayDivider: day => node(day + ' divider', day),
    chatBubble: message => node(message.body), isOwn() {},
    attachmentMap: {}, buildChatMedia() {}, messageSignature() {},
  });
  render([{ createdAt: 'older', body: 'older message' }, { createdAt: 'recent', body: 'earlier recent message' }], { prepend: true });
  assert.deepEqual(rows.map(row => row.text),
    ['older divider', 'older message', 'recent divider', 'earlier recent message', 'latest message']);
  render([{ createdAt: 'older', body: 'oldest message' }], { prepend: true });
  assert.deepEqual(rows.map(row => row.text),
    ['older divider', 'oldest message', 'older message', 'recent divider', 'earlier recent message', 'latest message']);
});

test('older pages exclude cleared, hidden and overlapping messages and ignore late responses after clear', async () => {
  const source = readFileSync('worker-deployed/public/assets/alix-chat-v2.js', 'utf8');
  const helpers = source.slice(source.indexOf('    function filteredItems('), source.indexOf('    function buildTranscript('));
  const older = source.slice(source.indexOf('    function loadOlder('), source.indexOf('    var accessGeneration = 0;'));
  const state = { cursor: 'next', items: [{ id: 'current' }], seen: { current: true }, extras: { deleted: { hidden: true } } };
  const rows = [];
  let resolve;
  const load = runInNewContext(helpers + older + '\nloadOlder;', {
    state, id: 'chat', root: { isConnected: true }, clearCutoff: () => 100,
    log: { scrollHeight: 100, scrollTop: 0, querySelector: () => null },
    api: { messages: () => new Promise(done => { resolve = done; }) },
    render: items => rows.push(...items.map(m => m.id)), transcriptSig: () => '',
  });
  load();
  resolve({ items: [
    { id: 'cleared', createdAt: 99 }, { id: 'hidden', createdAt: 101 },
    { id: 'visible', createdAt: 102 }, { id: 'current', createdAt: 103 },
  ], nextCursor: 'older' });
  await new Promise(setImmediate);
  assert.deepEqual(rows, ['visible']);
  load();
  state.cursor = null;
  resolve({ items: [{ id: 'stale', createdAt: 105 }] });
  await new Promise(setImmediate);
  assert.deepEqual(rows, ['visible']);
});
