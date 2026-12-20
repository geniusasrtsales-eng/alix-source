/**
 * ALIX presence + messaging privacy.
 *
 * - Keeps the viewer's "online" heartbeat alive on every page (and reports the
 *   exact moment they leave), so contacts see real availability and last seen.
 * - Adds the messaging privacy controls to Settings > Privacy.
 */
(function () {
  'use strict';
  if (window.AlixPresence) return;

  var HEARTBEAT_MS = 25000;
  var heartbeatTimer = null;
  var lastBeat = 0;

  function request(url, options) {
    var opts = options || {};
    opts.credentials = 'include';
    opts.cache = 'no-store';
    opts.headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
    return fetch(url, opts).catch(function () { return null; });
  }

  function heartbeat() {
    lastBeat = Date.now();
    return request('/api/presence/heartbeat', { method: 'POST', body: '{}' });
  }

  function goOffline() {
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/presence/offline', new Blob(['{}'], { type: 'application/json' }));
      } else {
        request('/api/presence/offline', { method: 'POST', body: '{}', keepalive: true });
      }
    } catch (e) { /* ignore */ }
  }

  function startHeartbeat() {
    if (heartbeatTimer) return;
    heartbeat();
    heartbeatTimer = setInterval(function () {
      if (document.hidden) return;
      heartbeat();
    }, HEARTBEAT_MS);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (Date.now() - lastBeat > 5000) heartbeat();
  });
  window.addEventListener('pagehide', goOffline);
  window.addEventListener('beforeunload', goOffline);
  startHeartbeat();

  /* ------------------------------------------------------------------ */
  /* One realtime socket for the whole app                               */
  /* ------------------------------------------------------------------ */

  var listeners = [];
  var socket = null;
  var pingTimer = null;
  var retryTimer = null;
  var attempts = 0;
  var opened = false;
  var status = 'connecting';
  var lastPong = 0;

  function emit(data) {
    listeners.slice().forEach(function (fn) {
      try { fn(data); } catch (e) { /* a broken listener must not kill the socket */ }
    });
  }

  // Listeners treat an unknown type as "state changed, refresh": that is the
  // safe recovery path after a reconnect, when events sent while offline are
  // lost (the server keeps no replay log).
  function scheduleReconnect() {
    if (retryTimer) return;
    var base = Math.min(20000, 800 * Math.pow(1.8, attempts));
    var delay = Math.round(base + Math.random() * base * 0.35);
    attempts += 1;
    retryTimer = setTimeout(function () {
      retryTimer = null;
      connectSocket();
    }, delay);
  }

  function connectSocket() {
    if (socket && (socket.readyState === 0 || socket.readyState === 1)) return;
    try {
      var scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
      var ws = new WebSocket(scheme + '//' + location.host + '/api/realtime');
      socket = ws;
      status = 'connecting';
      ws.onopen = function () {
        attempts = 0;
        status = 'open';
        lastPong = Date.now();
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = setInterval(function () {
          if (ws.readyState !== 1) { try { ws.close(); } catch (e) {} return; }
          // A socket can stay "open" after the network changes without ever
          // delivering another frame. If no pong arrived for two beats, drop
          // it so the reconnect path can build a fresh connection.
          if (Date.now() - lastPong > 65000) { try { ws.close(); } catch (e) {} return; }
          try { ws.send('ping'); } catch (e) { /* ignore */ }
        }, 25000);
        // First open is the initial load; later opens mean events may have been
        // missed while the connection was down, so ask listeners to resync.
        if (opened) emit({ type: 'resync', reason: 'reconnect' });
        opened = true;
      };
      ws.onmessage = function (event) {
        lastPong = Date.now();
        if (event.data === 'pong') return;
        var data = null;
        try { data = JSON.parse(event.data); } catch (e) { return; }
        if (!data || !data.type || data.type === 'ready' || data.type === 'pong') return;
        emit(data);
      };
      ws.onclose = function () {
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = null;
        if (socket === ws) socket = null;
        status = 'closed';
        emit({ type: 'resync', reason: 'disconnect' });
        scheduleReconnect();
      };
      ws.onerror = function () { try { ws.close(); } catch (e) { /* ignore */ } };
    } catch (e) {
      socket = null;
      status = 'closed';
      scheduleReconnect();
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
    connectSocket();
    return function () {
      var index = listeners.indexOf(fn);
      if (index >= 0) listeners.splice(index, 1);
    };
  }

  window.addEventListener('online', function () {
    attempts = 0;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    connectSocket();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (!socket || socket.readyState > 1) {
      attempts = 0;
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
      connectSocket();
    }
  });

  connectSocket();

  /* ------------------------------------------------------------------ */
  /* Settings > Privacy: message availability and read receipts          */
  /* ------------------------------------------------------------------ */

  var CARD_ID = 'alix-messaging-privacy';
  var state = null;
  var saving = false;

  function settingsRoute() {
    return /^\/settings(\/|$)/.test(location.pathname);
  }

  function rowLabel(text) {
    var span = document.createElement('span');
    span.className = 'text-sm font-medium text-ink';
    span.textContent = text;
    return span;
  }

  function selectRow(labelText, key, description) {
    var row = document.createElement('label');
    row.className = 'flex items-center justify-between gap-4 py-3';
    var left = document.createElement('span');
    left.className = 'flex flex-col';
    left.appendChild(rowLabel(labelText));
    if (description) {
      var hint = document.createElement('span');
      hint.className = 'text-[11.5px] leading-snug text-muted';
      hint.textContent = description;
      left.appendChild(hint);
    }
    var select = document.createElement('select');
    select.className = 'rounded-lg bg-surface-2 px-2.5 py-1.5 text-sm text-ink outline-none';
    select.setAttribute('data-privacy-key', key);
    [
      ['everyone', 'Everyone'],
      ['followers', 'My followers / connections'],
      ['nobody', 'Nobody'],
    ].forEach(function (option) {
      var el = document.createElement('option');
      el.value = option[0];
      el.textContent = option[1];
      select.appendChild(el);
    });
    select.addEventListener('change', function () {
      save(makePatch(key, select.value));
    });
    row.appendChild(left);
    row.appendChild(select);
    return row;
  }

  function toggleRow() {
    var row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-4 py-3';
    var left = document.createElement('span');
    left.className = 'flex flex-col';
    left.appendChild(rowLabel('Read receipts'));
    var hint = document.createElement('span');
    hint.className = 'text-[11.5px] leading-snug text-muted';
    hint.textContent = 'Turn off and nobody is shown blue ticks for the messages they send you.';
    left.appendChild(hint);
    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'switch');
    button.setAttribute('data-privacy-toggle', 'readReceipts');
    button.className = 'rounded-full px-3 py-1 text-xs font-semibold transition-colors';
    button.addEventListener('click', function () {
      if (!state) return;
      save({ readReceipts: !state.readReceipts });
    });
    row.appendChild(left);
    row.appendChild(button);
    return row;
  }

  function makePatch(key, value) {
    var patch = {};
    patch[key] = value;
    return patch;
  }

  function paint() {
    var card = document.getElementById(CARD_ID);
    if (!card || !state) return;
    Array.prototype.forEach.call(card.querySelectorAll('[data-privacy-key]'), function (select) {
      var key = select.getAttribute('data-privacy-key');
      if (document.activeElement !== select) select.value = state[key] || 'everyone';
      select.disabled = saving;
    });
    var toggle = card.querySelector('[data-privacy-toggle]');
    if (toggle) {
      var on = !!state.readReceipts;
      toggle.textContent = on ? 'On' : 'Off';
      toggle.setAttribute('aria-checked', on ? 'true' : 'false');
      toggle.style.background = on ? 'var(--accent, #2563eb)' : 'var(--surface-3, #2a3550)';
      toggle.style.color = on ? '#fff' : 'var(--muted, #9aa4b5)';
      toggle.disabled = saving;
    }
  }

  function loadPrivacy() {
    return request('/api/settings/privacy').then(function (res) {
      if (!res || !res.ok) return null;
      return res.json().catch(function () { return null; });
    }).then(function (data) {
      if (data && data.privacy) {
        state = data.privacy;
        paint();
      }
      return state;
    });
  }

  function save(patch) {
    if (!state) return;
    var before = JSON.parse(JSON.stringify(state));
    Object.keys(patch).forEach(function (key) { state[key] = patch[key]; });
    saving = true;
    paint();
    request('/api/settings/privacy', { method: 'PATCH', body: JSON.stringify(patch) }).then(function (res) {
      saving = false;
      if (!res || !res.ok) {
        state = before;
        paint();
        return;
      }
      loadPrivacy();
    });
  }

  function buildCard() {
    var card = document.createElement('section');
    card.id = CARD_ID;
    card.className = 'alix-card overflow-hidden';
    var header = document.createElement('header');
    header.className = 'flex items-center gap-2 px-4 py-3';
    var title = document.createElement('h2');
    title.className = 'text-sm font-semibold text-ink';
    title.textContent = 'Messaging privacy';
    header.appendChild(title);
    var body = document.createElement('div');
    body.className = 'divide-y divide-[var(--border)] px-4';
    body.appendChild(selectRow('Who can see when I’m online', 'showOnline'));
    body.appendChild(selectRow('Who can see my last seen', 'showLastSeen'));
    body.appendChild(toggleRow());
    card.appendChild(header);
    card.appendChild(body);
    return card;
  }

  function placeCard() {
    if (!settingsRoute()) {
      var stale = document.getElementById(CARD_ID);
      if (stale) stale.remove();
      return;
    }
    if (document.getElementById(CARD_ID)) { paint(); return; }
    var cards = document.querySelectorAll('section.alix-card');
    var anchor = null;
    Array.prototype.forEach.call(cards, function (card) {
      var heading = card.querySelector('h2');
      if (!anchor && heading && heading.textContent.trim() === 'Privacy') anchor = card;
    });
    if (!anchor) return;
    var card = buildCard();
    anchor.parentNode.insertBefore(card, anchor.nextSibling);
    if (!state) loadPrivacy();
    else paint();
  }

  var pending = null;
  function schedulePlace() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      try { placeCard(); } catch (e) { /* ignore */ }
    }, 120);
  }

  new MutationObserver(schedulePlace).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('popstate', schedulePlace);
  setInterval(schedulePlace, 1200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedulePlace);
  else schedulePlace();

  window.AlixPresence = {
    heartbeat: heartbeat,
    offline: goOffline,
    refreshPrivacy: loadPrivacy,
  };
  window.AlixRealtime = {
    subscribe: subscribe,
    status: function () { return status; },
    isOpen: function () { return !!(socket && socket.readyState === 1); },
    // Force a fresh socket after an OS/network hiccup that leaves a zombie.
    reconnect: function () {
      attempts = 0;
      try { if (socket) socket.close(); } catch (e) {}
      socket = null;
      connectSocket();
    },
  };
})();
