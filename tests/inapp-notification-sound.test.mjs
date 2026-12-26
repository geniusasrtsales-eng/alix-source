import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('a visible in-app card plays one appropriate sound when displayed', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-notify.js', 'utf8');
  const start = source.indexOf('  function showCard(opts)');
  const end = source.indexOf('  function show(n)', start);
  assert.ok(start >= 0 && end > start);
  const sounds = [], timers = [], children = [];
  let typing = false, active = '';
  const root = { children, appendChild(card) { children.push(card); card.parentNode = root; } };
  function element() {
    const controls = { '.alix-note-close': { addEventListener() {} }, '.alix-note-top': { addEventListener() {} } };
    return { dataset: {}, classList: { add() {}, remove() {} }, setAttribute() {},
      querySelector(selector) { return controls[selector] || null; } };
  }
  const scope = {
    activeConversation: () => active, isTyping: () => typing, getStack: () => root,
    document: { visibilityState: 'visible', createElement: element },
    window: { AlixSound: { play: name => sounds.push(name) } },
    requestAnimationFrame: fn => fn(), setTimeout: fn => { timers.push(fn); },
    esc: text => text || '', initials: () => 'A', dismiss() {},
  };
  runInNewContext(source.slice(start, end) + '\nthis.display = showCard;', scope);
  scope.display({ identity: 'ALIX', preview: 'Update', href: '/' });
  assert.deepEqual(sounds, ['notification']);
  scope.display({ identity: 'Alex', preview: 'Hello', href: '/', conversationId: 'chat' });
  assert.deepEqual(sounds, ['notification', 'messageIn']);
  active = 'chat';
  scope.display({ identity: 'Alex', href: '/', conversationId: 'chat' });
  scope.document.visibilityState = 'hidden';
  scope.display({ identity: 'Alex', href: '/', conversationId: 'other' });
  assert.equal(sounds.length, 2, 'the active chat and background do not create a second alert');
  scope.document.visibilityState = 'visible';
  typing = true;
  scope.display({ identity: 'ALIX', href: '/' });
  assert.equal(sounds.length, 2, 'the sound waits with the card while typing');
  typing = false;
  timers.at(-1)();
  assert.equal(sounds.at(-1), 'notification');
});

test('notification sound respects user gesture, preferences and page visibility', () => {
  const source = fs.readFileSync('worker-deployed/public/assets/alix-sound.js', 'utf8');
  const listeners = {}, storage = new Map(), oscillators = [];
  const parameter = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} };
  class AudioContext {
    constructor() { this.state = 'running'; this.currentTime = 1; this.destination = {}; }
    createGain() { return { gain: parameter, connect() {}, disconnect() {} }; }
    createOscillator() { const osc = { frequency: parameter, connect() {}, disconnect() {}, start() {}, stop() {} }; oscillators.push(osc); return osc; }
  }
  const document = { visibilityState: 'visible', addEventListener: (type, fn) => { listeners[type] = fn; } };
  const window = { AudioContext };
  runInNewContext(source, { window, document, Date: { now: () => 20000 }, Math,
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }, navigator: {} });
  assert.equal(window.AlixSound.play('notification'), false);
  listeners.pointerdown();
  assert.equal(window.AlixSound.play('notification', { force: true }), true);
  assert.equal(oscillators.length, 2);
  window.AlixSound.set({ notifications: false });
  assert.equal(window.AlixSound.play('notification', { force: true }), false);
  window.AlixSound.set({ notifications: true });
  document.visibilityState = 'hidden';
  assert.equal(window.AlixSound.play('notification', { force: true }), false);
  assert.equal(oscillators.length, 2);
});
