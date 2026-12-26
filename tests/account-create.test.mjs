import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const settings = fs.readFileSync('worker-deployed/public/assets/alix-settings.js', 'utf8');
const source = settings.slice(settings.indexOf('  function accountError('), settings.indexOf('  /* ------------------------------------------------------------- privacy'));
const flush = () => new Promise(resolve => setImmediate(resolve));

function setup(respond) {
  const calls = [], notices = [], locations = [];
  class Node {
    constructor(tag) { this.tagName = tag; this.children = []; this.value = ''; this.disabled = false; this.listeners = {}; }
    appendChild(child) { this.children.push(child); return child; }
    addEventListener(type, fn) { this.listeners[type] = fn; }
    setAttribute() {}
    checkValidity() { return this.type !== 'email' || this.value.includes('@'); }
    submit() { this.listeners.submit({ preventDefault() {} }); }
    click() { if (!this.disabled) this.listeners.click?.({ preventDefault() {} }); }
    keydown(key, target, composing = false) {
      let prevented = false;
      this.listeners.keydown({ key, target, isComposing: composing, preventDefault() { prevented = true; } });
      return prevented;
    }
  }
  const env = {
    el: (tag, cls, text) => { const node = new Node(tag); node.className = cls; node.textContent = text || ''; return node; },
    input: (label, type) => { const wrap = new Node('label'); wrap.label = label; const input = new Node('input'); input.type = type; wrap.input = input; return { wrap, input }; },
    document: { createElement: tag => new Node(tag), createTextNode: text => ({ textContent: text }) },
    sessionStorage: { setItem: (_key, value) => notices.push(value) },
    location: { assign: path => locations.push(path) },
    req: (path, options) => { calls.push({ path, options }); return Promise.resolve(respond(path, options, calls)); },
    window: {}, Array, Number, Object,
  };
  runInNewContext(source + '\nthis.buildCreate = buildCreate; this.buildSignIn = buildSignIn;', env);
  const host = new Node('div');
  function form(mode) {
    env[mode](host);
    const formNode = host.children[0];
    const field = label => formNode.children.find(x => x.label === label).input;
    const status = formNode.children.find(x => x.className === 'axs-note');
    const button = formNode.children.find(x => x.className === 'axs-actions').children[0];
    return { node: formNode, field, status, button };
  }
  return { form, calls, notices, locations };
}

test('adding an existing account submits with a persistent session and remembers both accounts', async () => {
  const state = setup(path => path === '/api/auth/accounts'
    ? { ok: true, body: { items: [{}], max: 5 } }
    : path === '/api/auth/login' ? { ok: true, body: { user: { id: 'new' } } } : { ok: true, body: {} });
  const form = state.form('buildSignIn');
  form.field('Email or username').value = ' second ';
  form.field('Password').value = 'password';
  form.button.click();
  assert.equal(form.button.disabled, true);
  assert.match(form.status.textContent, /checking/i);
  form.button.click();
  form.node.submit();
  await flush();
  assert.equal(state.calls.filter(x => x.path === '/api/auth/login').length, 1);
  assert.equal(state.calls.find(x => x.path === '/api/auth/login').options.body.remember, true);
  assert.deepEqual(state.locations, ['/settings']);
  assert.deepEqual(state.notices, ['Account added']);
});

test('account creation displays field errors and does not replace the active account at capacity', async () => {
  let full = false;
  const state = setup(path => path === '/api/auth/accounts'
    ? { ok: true, body: { items: full ? Array(5).fill({}) : [{}], max: 5 } }
    : path === '/api/auth/register'
      ? { ok: false, status: 422, body: { error: { message: 'Validation failed', fields: { password: 'Password is too short' } } } }
      : { ok: true, body: {} });
  const form = state.form('buildCreate');
  for (const [name, value] of [['Full name','Example'],['Username','person'],['Email','a@example.test'],['Password','short'],['Confirm password','short']]) form.field(name).value = value;
  form.node.children.find(x => x.className === 'axs-check').children[0].checked = true;
  form.button.click();
  await flush();
  assert.equal(form.status.textContent, 'Password is too short');
  assert.equal(form.button.disabled, false);
  assert.equal(state.locations.length, 0);
  full = true;
  form.button.click();
  await flush();
  assert.match(form.status.textContent, /account limit/i);
  assert.equal(state.calls.filter(x => x.path === '/api/auth/register').length, 1);
  assert.equal(state.locations.length, 0);
});

test('after authentication the page reloads even when remembering the new account fails', async () => {
  let remembers = 0;
  const state = setup(path => {
    if (path === '/api/auth/accounts') return { ok: true, body: { items: [{}], max: 5 } };
    if (path === '/api/auth/login') return { ok: true, body: { user: { id: 'new' } } };
    return { ok: ++remembers === 1, body: {} };
  });
  const form = state.form('buildSignIn');
  form.field('Email or username').value = 'user';
  form.field('Password').value = 'password';
  const field = form.field('Password');
  field.tagName = 'INPUT';
  assert.equal(form.node.keydown('Enter', field, true), false, 'IME composition must not submit');
  assert.equal(state.calls.length, 0);
  assert.equal(form.node.keydown('Enter', field), true);
  await flush();
  assert.deepEqual(state.locations, ['/settings']);
  assert.match(state.notices[0], /could not be saved/i);
});

test('an unconfirmed registration gives an actionable message instead of silently retrying', async () => {
  const state = setup(path => path === '/api/auth/accounts'
    ? { ok: true, body: { items: [{}], max: 5 } }
    : path === '/api/auth/register'
      ? { ok: false, status: 0, timedOut: true, body: {} }
      : { ok: true, body: {} });
  const form = state.form('buildCreate');
  for (const [name, value] of [['Full name','Example'],['Username','person'],['Email','a@example.test'],['Password','long-password'],['Confirm password','long-password']]) form.field(name).value = value;
  form.node.children.find(x => x.className === 'axs-check').children[0].checked = true;
  form.button.click();
  await flush();
  assert.match(form.status.textContent, /could not confirm.*try signing in/i);
  assert.equal(state.calls.filter(x => x.path === '/api/auth/register').length, 1);
  assert.equal(form.button.disabled, false);
  assert.equal(state.locations.length, 0);
});

test('account request timeouts abort the fetch and release the form', async () => {
  const requestSource = settings.slice(settings.indexOf('  function req(path, options)'), settings.indexOf('  function el('));
  let timeout, aborted = false, requestOptions;
  const env = {
    Object, Promise,
    AbortController: class {
      constructor() { this.signal = {}; }
      abort() { aborted = true; }
    },
    setTimeout: fn => { timeout = fn; return 1; },
    clearTimeout() {},
    fetch: (_url, options) => { requestOptions = options; return new Promise(() => {}); },
  };
  runInNewContext(requestSource + '\nthis.req = req;', env);
  const result = env.req('/api/auth/register', { method: 'POST', body: { name: 'x' }, timeoutMs: 20000 });
  assert.equal(requestOptions.credentials, 'include');
  assert.ok(requestOptions.signal);
  assert.equal('timeoutMs' in requestOptions, false);
  timeout();
  const response = await result;
  assert.equal(response.status, 0);
  assert.equal(response.timedOut, true);
  assert.equal(aborted, true);
});
