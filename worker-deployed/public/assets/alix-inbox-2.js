/**
 * ALIX Inbox 2.0 — filters, conversation actions and multi-select.
 *
 * Builds on the existing /api/conversations and /api/chat/prefs endpoints.
 * Favourites are a per-device preference; pin/mute/archive persist server side.
 */
(function () {
  'use strict';
  if (window.__alixInbox2) return;
  window.__alixInbox2 = true;

  var state = {
    filter: 'all',
    prefs: {},
    favourites: [],
    selecting: false,
    selected: {},
    suppressClickUntil: 0,
    conversations: {},
    sheet: null,
    menuOpen: false,
    typing: {},
    meId: null,
    typingBusy: false,
    calls: [],
    callsLoadedAt: 0,
  };
  var scheduled = false;
  var typingTimer = null;

  function isInbox() {
    return location.pathname === '/messages' || location.pathname === '/messages/';
  }

  function api(path, options) {
    return fetch(path, Object.assign({ credentials: 'include', signal: AbortSignal.timeout(10000), headers: { accept: 'application/json' } }, options || {}))
      .then(function (res) { return res.ok ? res.json().catch(function () { return {}; }) : null; })
      .catch(function () { return null; });
  }

  function storeFavs() {
    try { localStorage.setItem('alix.msg.favourites', JSON.stringify(state.favourites)); } catch (e) {}
  }

  function loadFavs() {
    try {
      var list = JSON.parse(localStorage.getItem('alix.msg.favourites') || '[]');
      state.favourites = Array.isArray(list) ? list : [];
    } catch (e) { state.favourites = []; }
  }

  function isFav(id) { return state.favourites.indexOf(id) !== -1; }

  function setFav(id, on) {
    state.favourites = state.favourites.filter(function (x) { return x !== id; });
    if (on) state.favourites.push(id);
    storeFavs();
  }

  function rows() {
    return Array.prototype.slice.call(document.querySelectorAll('main ul li a[href^="/messages/"]'));
  }

  function rowId(a) {
    var m = /\/messages\/([^/?#]+)/.exec(a.getAttribute('href') || '');
    return m ? decodeURIComponent(m[1]) : '';
  }

  function rowLi(a) { return a.closest('li'); }

  /* ---------- live typing (list + recents rail) ---------- */

  function setPreviewText(el, on) {
    if (!el) return;
    var txt = el.querySelector('.alix-prev-txt');
    var ic = el.querySelector('.alix-prev-ic');
    if (on) {
      if (el.dataset.amxPrev === undefined) el.dataset.amxPrev = el.textContent;
      el.classList.add('amx-typing-text');
      if (ic) ic.hidden = true;
      if (txt) txt.textContent = 'typing…';
      else if (el.textContent !== 'typing…') el.textContent = 'typing…';
    } else if (el.dataset.amxPrev !== undefined) {
      var prev = el.dataset.amxPrev;
      delete el.dataset.amxPrev;
      el.classList.remove('amx-typing-text');
      if (window.AlixPreview && window.AlixPreview.repaint) {
        window.AlixPreview.repaint(el);
      } else {
        if (ic) ic.hidden = false;
        if (txt) txt.textContent = prev;
        else el.textContent = prev;
      }
    }
  }

  function applyTyping(id, on) {
    state.typing[id] = on;
    rows().forEach(function (a) {
      if (rowId(a) !== id) return;
      var box = a.querySelector('.min-w-0.flex-1');
      setPreviewText(box && box.querySelector('p:last-of-type'), on);
    });
    document.querySelectorAll('.amx-person[href^="/messages/"]').forEach(function (a) {
      var m = /\/messages\/([^/?#]+)/.exec(a.getAttribute('href') || '');
      if (!m || decodeURIComponent(m[1]) !== id) return;
      setPreviewText(a.querySelector('.amx-person-preview'), on);
    });
  }

  function typingIds() {
    var seen = {};
    document.querySelectorAll('main a[href^="/messages/"], .amx-person[href^="/messages/"]').forEach(function (a) {
      var m = /\/messages\/([^/?#]+)/.exec(a.getAttribute('href') || '');
      if (m) seen[decodeURIComponent(m[1])] = true;
    });
    return Object.keys(seen).slice(0, 18);
  }

  function loadSessionUser() {
    api('/api/auth/session').then(function (data) {
      var user = data && (data.user || data.data && data.data.user);
      if (user && user.id) state.meId = user.id;
    });
  }

  function pollTyping(conversationId) {
    if (!isInbox() || document.hidden || state.typingBusy || !state.meId) return;
    var ids = typingIds();
    if (conversationId) ids = ids.filter(function (id) { return id === conversationId; });
    if (!ids.length) return;
    state.typingBusy = true;
    Promise.all(ids.map(function (id) {
      return fetch('/api/typing?conversation=' + encodeURIComponent(id) + '&_=' + Date.now(), {
        credentials: 'include',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      }).then(function (res) { return res.ok ? res.json() : null; }).then(function (data) {
        var others = (data && data.userIds ? data.userIds : []).filter(function (uid) {
          return uid && uid !== state.meId;
        });
        return [id, others.length > 0];
      }).catch(function () { return [id, false]; });
    })).then(function (results) {
      var live = {};
      results.forEach(function (pair) {
        live[pair[0]] = true;
        if (!!state.typing[pair[0]] !== pair[1]) applyTyping(pair[0], pair[1]);
      });
      // Clear stale indicators for conversations no longer on screen.
      Object.keys(state.typing).forEach(function (id) {
        if (!conversationId && !live[id] && state.typing[id]) applyTyping(id, false);
      });
    }).then(function () { state.typingBusy = false; });
  }

  function startTypingPoll() {
    if (typingTimer) return;
    if (!state.meId) loadSessionUser();
    typingTimer = setInterval(pollTyping, 1500);
  }

  function unreadOf(id) {
    var c = state.conversations[id];
    return c && c.unreadCount ? c.unreadCount : 0;
  }

  function isGroup(id) {
    var c = state.conversations[id];
    return !!(c && c.isGroup);
  }

  function pref(id) { return state.prefs[id] || {}; }

  function matches(id) {
    if (pref(id).archived) return false;
    if (state.filter === 'unread') return unreadOf(id) > 0;
    if (state.filter === 'groups') return isGroup(id);
    if (state.filter === 'pinned') return !!pref(id).pinned;
    if (state.filter === 'favourites') return isFav(id);
    if (state.filter === 'calls') return false;
    return true;
  }

  function applyFilter() {
    var visible = 0;
    rows().forEach(function (a) {
      var id = rowId(a);
      var show = matches(id);
      var li = rowLi(a);
      if (li) li.hidden = !show;
      if (show) visible += 1;
    });
    var host = document.querySelector('main .flex-1.overflow-y-auto');
    var empty = document.querySelector('.amx-filter-empty');
    if (host && visible === 0 && rows().length && state.filter !== 'all') {
      if (!empty) {
        empty = document.createElement('div');
        empty.className = 'amx-filter-empty';
        host.appendChild(empty);
      }
      var message = state.filter === 'unread' ? 'You are all caught up.' :
        state.filter === 'groups' ? 'No group conversations yet.' :
        state.filter === 'pinned' ? 'No pinned conversations.' :
        'No favourites yet. Tap a chat’s ⋯ menu to add one.';
      if (empty.textContent !== message) empty.textContent = message;
      empty.hidden = false;
    } else if (empty) {
      empty.hidden = true;
    }
    if (state.filter === 'calls') showCallsTab();
    else hideCallsTab();
    var filters = document.querySelector('.amx-filters');
    if (filters) {
      filters.querySelectorAll('[data-filter]').forEach(function (chip) {
        var active = chip.getAttribute('data-filter') === state.filter;
        chip.classList.toggle('is-on', active);
        chip.setAttribute('aria-selected', String(active));
      });
    }
  }

  /* ---------- previous calls tab ---------- */

  var callsLoading = false;

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function listHost() {
    return document.querySelector('main .flex-1.overflow-y-auto');
  }

  function ensureCallsStyle() {
    if (document.getElementById('amx-calls-tab-style')) return;
    var style = document.createElement('style');
    style.id = 'amx-calls-tab-style';
    style.textContent = [
      '.amx-calls-tab{padding:2px 16px 22px;display:flex;flex-direction:column}',
      '.amx-ct-sec{font-size:11px;font-weight:750;letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted,#5b6980);padding:14px 2px 6px}',
      '.amx-ct-row{display:flex;align-items:center;gap:12px;width:100%;border:0;border-bottom:1px solid var(--border,#e5eaf2);background:transparent;color:inherit;font:inherit;text-align:left;padding:10px 2px;cursor:pointer}',
      '.amx-ct-row:active{background:color-mix(in srgb, var(--text,#101b35) 5%, transparent)}',
      '.amx-ct-av{width:42px;height:42px;flex:0 0 42px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:color-mix(in srgb, var(--accent,#16c784) 16%, var(--surface,#fff));font-weight:750;font-size:14px;color:var(--accent-strong,#0b7a57)}',
      '.amx-ct-av img{width:100%;height:100%;object-fit:cover;display:block}',
      '.amx-ct-main{flex:1;min-width:0;display:flex;flex-direction:column}',
      '.amx-ct-name{display:block;font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.amx-ct-meta{display:block;font-size:11.5px;color:var(--text-muted,#5b6980);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.amx-ct-meta.is-missed{color:#e5484d}',
      '.amx-ct-call{width:38px;height:38px;flex:0 0 38px;border-radius:50%;border:1px solid var(--border,#e5eaf2);background:var(--surface,#fff);display:grid;place-items:center;color:var(--accent-strong,#0b7a57)}',
      '.amx-ct-call svg{width:18px;height:18px}',
      '.amx-ct-loading,.amx-ct-empty{padding:28px 4px;text-align:center;font-size:.84rem;color:var(--text-muted,#5b6980)}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function callsSection(ms) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (ms >= start.getTime()) return 'Today';
    start.setDate(start.getDate() - 1);
    if (ms >= start.getTime()) return 'Yesterday';
    start.setDate(start.getDate() - 6);
    if (ms >= start.getTime()) return 'This week';
    return 'Earlier';
  }

  function callsWhen(ms) {
    var d = new Date(ms);
    var now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }

  function callsDir(item) {
    var missed = item.status === 'ended' && item.direction === 'incoming' && item.myStatus === 'invited';
    if (item.myStatus === 'declined') return 'Declined';
    if (missed) return 'Missed';
    var line = item.direction === 'outgoing' ? 'Outgoing' : 'Incoming';
    if (item.durationSeconds) line += ' · ' + Math.floor(item.durationSeconds / 60) + ':' + String(item.durationSeconds % 60).padStart(2, '0');
    return line;
  }

  function renderCalls(box) {
    var items = state.calls || [];
    if (!items.length) {
      box.innerHTML = '<div class="amx-ct-empty">No calls yet. Your voice and video calls show up here.</div>';
      return;
    }
    var order = ['Today', 'Yesterday', 'This week', 'Earlier'];
    var groups = { Today: [], Yesterday: [], 'This week': [], Earlier: [] };
    items.forEach(function (item) { groups[callsSection(item.createdAt)].push(item); });
    var html = '';
    order.forEach(function (label) {
      if (!groups[label].length) return;
      html += '<div class="amx-ct-sec">' + label + '</div>';
      groups[label].forEach(function (item) {
        var others = (item.participants || []).filter(function (p) { return !state.meId || p.userId !== state.meId; });
        var user = (others[0] || (item.participants || [])[0] || {}).user || {};
        var name = user.fullName || user.username || 'ALIX user';
        var missed = item.status === 'ended' && item.direction === 'incoming' && item.myStatus === 'invited';
        var avatar = user.avatarUrl
          ? '<span class="amx-ct-av"><img src="' + esc(user.avatarUrl) + '" alt=""></span>'
          : '<span class="amx-ct-av">' + esc(String(name).slice(0, 1).toUpperCase()) + '</span>';
        html += '<button type="button" class="amx-ct-row" data-call-row="1"' +
          ' data-conv="' + esc(item.conversationId || '') + '"' +
          ' data-type="' + (item.callType === 'video' ? 'video' : 'voice') + '">' +
          avatar +
          '<span class="amx-ct-main"><span class="amx-ct-name">' + esc(name) + '</span>' +
          '<span class="amx-ct-meta' + (missed ? ' is-missed' : '') + '">' + esc(callsDir(item)) + ' · ' + esc(callsWhen(item.createdAt)) + '</span></span>' +
          '<span class="amx-ct-call" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3h2.5l1.6 4-2 1.3a12 12 0 0 0 6.9 6.9l1.3-2 4 1.6v2.5A2.7 2.7 0 0 1 18 20C10.8 19.4 4.6 13.2 4 6a2.7 2.7 0 0 1 2.6-3Z"/></svg></span>' +
          '</button>';
      });
    });
    box.innerHTML = html;
  }

  function loadCalls(box) {
    if (callsLoading) return;
    callsLoading = true;
    api('/api/calls/history?limit=40').then(function (data) {
      callsLoading = false;
      state.calls = (data && data.items) || [];
      state.callsLoadedAt = Date.now();
      if (document.getElementById('amx-calls-tab')) renderCalls(box);
    }).catch(function () {
      callsLoading = false;
      var loading = box.querySelector('.amx-ct-loading');
      if (loading) loading.textContent = 'Could not load your calls. Tap Calls again to retry.';
    });
  }

  function showCallsTab() {
    var host = listHost();
    if (!host) return;
    ensureCallsStyle();
    var box = document.getElementById('amx-calls-tab');
    if (!box) {
      box = document.createElement('div');
      box.id = 'amx-calls-tab';
      box.className = 'amx-calls-tab';
      box.innerHTML = '<div class="amx-ct-loading">Loading calls…</div>';
      host.appendChild(box);
      state.callsLoadedAt = 0;
      loadCalls(box);
      return;
    }
    if (!state.callsLoadedAt || Date.now() - state.callsLoadedAt > 45000) loadCalls(box);
  }

  function hideCallsTab() {
    var box = document.getElementById('amx-calls-tab');
    if (box) box.remove();
  }

  function callBack(conversationId, type) {
    if (!conversationId) { toast('This call has no conversation to call back'); return; }
    if (window.AlixCalls && window.AlixCalls.start) {
      // Starts through the normal call layer; an active call is left alone.
      window.AlixCalls.start(conversationId, type === 'video' ? 'video' : 'voice');
      return;
    }
    location.assign('/calls');
  }

  document.addEventListener('click', function (event) {
    var row = event.target.closest('[data-call-row]');
    if (!row) return;
    event.preventDefault();
    callBack(row.getAttribute('data-conv'), row.getAttribute('data-type'));
  });

  function ensureChrome() {
    if (!isInbox()) return;
    var input = document.querySelector('main input[placeholder*="Search"]');
    if (!input) return;
    var wrapper = input.closest('div.px-4') || input.parentElement.parentElement;
    if (!wrapper) return;
    var actions = document.querySelector('main header div');
    // Call shortcuts live inside individual conversations, not in the inbox
    // overview, so no calls button is injected into the header here.
    if (!document.querySelector('.amx-select')) {
      if (actions) {
        var select = document.createElement('button');
        select.type = 'button';
        select.className = 'amx-select grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-surface-2';
        select.setAttribute('aria-label', 'Select conversations');
        select.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>';
        select.addEventListener('click', toggleSelect);
        actions.insertBefore(select, actions.querySelector('.amx-more'));
      }
    }
  }

  function enhanceRows() {
    if (!isInbox()) return;
    rows().forEach(function (a) {
      var id = rowId(a);
      if (!id) return;
      if (!a.dataset.amxRow) {
        a.dataset.amxRow = '1';
        a.addEventListener('click', function (event) {
          if (!state.selecting) return;
          event.preventDefault();
          event.stopPropagation();
          // The click that ends a long-press must not undo the selection the
          // long-press just made.
          if (state.suppressClickUntil && Date.now() < state.suppressClickUntil) return;
          toggleSelected(id);
        }, true);
        attachLongPress(a, id);
      }
      // The per-row overflow button is gone: it repeated on every row and
      // pushed timestamps out of line. Long-press now opens selection (with
      // that row already checked), which is where archive/mute live.
      var staleMenu = a.querySelector('.amx-row-menu');
      if (staleMenu) staleMenu.remove();
      if (state.selecting && !a.querySelector('.amx-check')) {
        var chk = document.createElement('span');
        chk.className = 'amx-check';
        chk.setAttribute('aria-hidden', 'true');
        a.insertBefore(chk, a.firstChild);
      }
      if (!state.selecting) {
        var old = a.querySelector('.amx-check');
        if (old) old.remove();
      }
      a.classList.toggle('is-selected', !!state.selected[id]);
    });
    applyFilter();
  }

  /* ---------- conversation actions ---------- */

  function closeSheet() {
    if (state.sheet && state.sheet.parentNode) state.sheet.parentNode.removeChild(state.sheet);
    state.sheet = null;
  }

  function conversationName(id, a) {
    var c = state.conversations[id];
    if (c && c.title) return c.title;
    var p = c && (c.participants || [])[0];
    if (p) return p.fullName || p.username || 'Conversation';
    var nameEl = a && a.querySelector('p');
    return nameEl ? nameEl.textContent.trim() : 'Conversation';
  }

  function savePref(id, patch, done) {
    return api('/api/chat/prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(Object.assign({ conversationId: id }, patch)),
    }).then(function (res) {
      if (!res || res.error) return false;
      state.prefs[id] = Object.assign({}, state.prefs[id], patch);
      if (patch.pinned !== undefined) res.pinned = patch.pinned;
      if (patch.muted !== undefined) res.muted = patch.muted;
      if (patch.archived !== undefined) res.archived = patch.archived;
      if (done) done();
      applyFilter();
      return true;
    });
  }

  function toast(message) {
    var old = document.querySelector('.amx-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'amx-toast';
    t.textContent = message;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }

  function openConversationSheet(id, a) {
    closeSheet();
    var c = state.conversations[id] || {};
    var p = pref(id);
    var name = conversationName(id, a);
    var sheet = document.createElement('div');
    sheet.className = 'amx-sheet';
    var card = document.createElement('div');
    card.className = 'amx-sheet-card';
    card.innerHTML = '<h3>' + String(name).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }) + '</h3>';

    function action(label, handler, on, danger) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'amx-sheet-action' + (on ? ' is-on' : '') + (danger ? ' is-danger' : '');
      b.textContent = label;
      b.addEventListener('click', async function () {
        if (card.getAttribute('aria-busy') === 'true') return;
        card.setAttribute('aria-busy', 'true');
        b.disabled = true;
        try { await handler(); } finally {
          b.disabled = false;
          card.removeAttribute('aria-busy');
        }
      });
      card.appendChild(b);
      return b;
    }

    action((isFav(id) ? '★ Remove from favourites' : '☆ Add to favourites'), function () {
      setFav(id, !isFav(id));
      closeSheet();
      applyFilter();
      toast(isFav(id) ? 'Added to favourites' : 'Removed from favourites');
    }, isFav(id));

    action(p.pinned ? 'Unpin conversation' : 'Pin conversation', function () {
      return savePref(id, { pinned: !p.pinned }).then(function (ok) {
        if (!ok) { toast('Could not update pin'); return; }
        closeSheet();
        var li = rowLi(a);
        var list = li && li.parentElement;
        if (li && list && !p.pinned) list.insertBefore(li, list.firstChild);
        toast(p.pinned ? 'Conversation unpinned' : 'Conversation pinned');
      });
    }, !!p.pinned);

    action(p.muted ? 'Unmute notifications' : 'Mute notifications', function () {
      return savePref(id, { muted: !p.muted }).then(function (ok) {
        if (!ok) { toast('Could not update notifications'); return; }
        closeSheet();
        toast(p.muted ? 'Notifications unmuted' : 'Notifications muted');
      });
    }, !!p.muted);

    if (c.unreadCount) {
      action('Mark as read', function () {
        return api('/api/conversations/' + encodeURIComponent(id) + '/read', { method: 'POST' }).then(function (res) {
          if (res === null) { toast('Could not mark read'); return; }
          c.unreadCount = 0;
          var badge = a.querySelector('.amx-unread-dot, span[class*="bg-accent"]');
          if (badge) badge.remove();
          closeSheet();
          applyFilter();
          toast('Marked as read');
        });
      });
    }

    action('Remove from inbox', function () {
      return savePref(id, { archived: true }).then(function (ok) {
        if (!ok) { toast('Could not remove from inbox'); return; }
        closeSheet();
        var li = rowLi(a);
        if (li) li.hidden = true;
        window.AlixMsgList?.refresh();
        refreshPreviews();
        toast('Removed from inbox. Find it in Archived.');
      });
    }, false, true);

    action('Close', closeSheet);
    sheet.appendChild(card);
    sheet.addEventListener('click', function (event) { if (event.target === sheet) closeSheet(); });
    document.body.appendChild(sheet);
    state.sheet = sheet;
  }

  /* ---------- multi-select ---------- */

  function ensureBulkBar() {
    var bar = document.querySelector('.amx-bulk');
    if (!state.selecting) {
      if (bar) bar.remove();
      return;
    }
    if (bar) { updateBulkBar(); return; }
    bar = document.createElement('div');
    bar.className = 'amx-bulk';
    bar.innerHTML = '<span class="amx-bulk-count">0 selected</span>' +
      '<button type="button" data-bulk="archive">Archive</button>' +
      '<button type="button" data-bulk="mute">Mute</button>' +
      '<button type="button" data-bulk="done">Done</button>';
    bar.addEventListener('click', function (event) {
      var b = event.target.closest('[data-bulk]');
      if (!b) return;
      var act = b.getAttribute('data-bulk');
      if (act === 'done') { toggleSelect(); return; }
      bulk(act);
    });
    document.body.appendChild(bar);
    updateBulkBar();
  }

  function updateBulkBar() {
    var bar = document.querySelector('.amx-bulk');
    if (!bar) return;
    var n = Object.keys(state.selected).length;
    bar.querySelector('.amx-bulk-count').textContent = n + ' selected';
    bar.querySelectorAll('[data-bulk]').forEach(function (b) {
      if (b.getAttribute('data-bulk') === 'done') return;
      b.disabled = n === 0;
    });
  }

  // Long-press (or right-click) a conversation to enter selection mode with
  // that conversation already selected — the behaviour people expect from
  // every other messaging app.
  function attachLongPress(row, id) {
    var timer = null;
    var startX = 0;
    var startY = 0;
    var fired = false;
    function cancel() {
      fired = false;
      if (timer) { clearTimeout(timer); timer = null; }
    }
    function start(event) {
      if (event.button !== undefined && event.button !== 0) return;
      cancel();
      startX = event.clientX || 0;
      startY = event.clientY || 0;
      timer = setTimeout(function () {
        timer = null;
        fired = true;
        if (!state.selecting) toggleSelect();
        state.selected[id] = true;
        var rowEl = rows().find(function (el) { return rowId(el) === id; });
        if (rowEl) {
          rowEl.classList.add('is-selected');
          var chk = rowEl.querySelector('.amx-check');
          if (chk) chk.textContent = '✓';
        }
        updateBulkBar();
        // Swallow the click that follows finger release.
        state.suppressClickUntil = Date.now() + 700;
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
      }, 480);
    }
    function move(event) {
      if (!timer) return;
      var dx = Math.abs((event.clientX || 0) - startX);
      var dy = Math.abs((event.clientY || 0) - startY);
      if (dx > 12 || dy > 12) cancel();
    }
    function end() { cancel(); }
    row.addEventListener('pointerdown', start);
    row.addEventListener('pointermove', move);
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
    row.addEventListener('pointerleave', end);
    row.addEventListener('touchstart', start, { passive: true });
    row.addEventListener('touchmove', move, { passive: true });
    row.addEventListener('touchend', end);
    row.addEventListener('touchcancel', end);
    row.addEventListener('contextmenu', function (event) {
      event.preventDefault();
      if (!state.selecting) toggleSelect();
      state.selected[id] = true;
      var rowEl = rows().find(function (el) { return rowId(el) === id; });
      if (rowEl) {
        rowEl.classList.add('is-selected');
        var chk = rowEl.querySelector('.amx-check');
        if (chk) chk.textContent = '✓';
      }
      updateBulkBar();
      state.suppressClickUntil = Date.now() + 700;
      fired = true;
    });
  }

  function toggleSelected(id) {
    if (state.selected[id]) delete state.selected[id];
    else state.selected[id] = true;
    var a = rows().find(function (el) { return rowId(el) === id; });
    if (a) a.classList.toggle('is-selected', !!state.selected[id]);
    var chk = a && a.querySelector('.amx-check');
    if (chk) chk.textContent = state.selected[id] ? '✓' : '';
    updateBulkBar();
  }

  function toggleSelect() {
    state.selecting = !state.selecting;
    state.selected = {};
    document.body.classList.toggle('amx-selecting', state.selecting);
    var btn = document.querySelector('.amx-select');
    if (btn) btn.setAttribute('aria-pressed', state.selecting ? 'true' : 'false');
    ensureBulkBar();
    enhanceRows();
    if (!state.selecting) {
      var chips = document.querySelector('.amx-filters');
      if (chips) chips.hidden = false;
    }
  }

  function bulk(kind) {
    var ids = Object.keys(state.selected);
    if (!ids.length) return;
    var word = kind === 'archive' ? 'Archived' : 'Muted';
    Promise.all(ids.map(function (id) {
      var patch = kind === 'archive' ? { archived: true } : { muted: true };
      return savePref(id, patch);
    })).then(function (results) {
      var ok = results.filter(Boolean).length;
      toast(word + ' ' + ok + (ok === 1 ? ' conversation' : ' conversations'));
      toggleSelect();
    });
  }

  /* ---------- orchestration ---------- */

  var lastLoad = 0;
  var loadingData = false;
  function loadData() {
    loadingData = true;
    lastLoad = Date.now();
    api('/api/chat/prefs/list').then(function (data) {
      if (!data || !Array.isArray(data.items)) return;
      var map = {};
      data.items.forEach(function (p) { map[p.conversationId] = p; });
      state.prefs = map;
      applyFilter();
    });
    api('/api/conversations').then(function (data) {
      loadingData = false;
      if (!data || !Array.isArray(data.items)) return;
      var map = {};
      data.items.forEach(function (c) { map[c.id] = c; });
      state.conversations = map;
      if (window.AlixPreview && window.AlixPreview.setConversations) window.AlixPreview.setConversations(map);
      applyFilter();
    });
  }

  function enhance() {
    scheduled = false;
    try {
      if (!isInbox()) {
        closeSheet();
        if (state.selecting) toggleSelect();
        var chips = document.querySelector('.amx-filters');
        if (chips) chips.remove();
        state.typing = {};
        return;
      }
      ensureChrome();
      enhanceRows();
      startTypingPoll();
      startPreviewPoll();
      ensureBulkBar();
      if (!loadingData && Date.now() - lastLoad > 30000) loadData();
    } catch (err) {
      // Never take the inbox down because of this layer.
    }
  }

  /* ---------- instant previews ---------- */

  // The list itself is rendered by the app's own query cache, which only
  // refreshes on navigation. Poll the conversation list and paint the newest
  // message straight into each row so a message lands in the inbox the moment
  // it is sent, without waiting for a reload.
  var previewBusy = false;
  var previewQueued = false;
  var previewTimer = null;

  function previewText(conversation) {
    var last = conversation && conversation.lastMessage;
    if (!last) return '';
    var body = String(last.body || '').trim();
    if (!body) return '';
    return (String(last.senderId) === String(state.meId) ? 'You: ' : conversation.isGroup?(last.senderName||'Member')+': ':'') + body;
  }

  function refreshPreviews(urgent) {
    if (!isInbox() || document.hidden) return;
    if (previewBusy) { if (urgent === true) previewQueued = true; return; }
    previewBusy = true;
    api('/api/conversations', { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(function (data) {
      if (!isInbox() || !data || !Array.isArray(data.items)) return;
      window.dispatchEvent(new CustomEvent('alix:inbox-snapshot', { detail: data }));
      var map = {};
      data.items.forEach(function (c) { map[c.id] = c; });
      state.conversations = map;
      if (window.AlixPreview && window.AlixPreview.setConversations) window.AlixPreview.setConversations(map);
      rows().forEach(function (a) {
        var id = rowId(a);
        var conversation = map[id];
        if (!conversation || state.typing[id]) return;
        var box = a.querySelector('.min-w-0.flex-1');
        if (!conversation.isGroup && !conversation.participants?.length && conversation.title && box) {
          var nameLine = box.querySelector('p:first-of-type');
          if (nameLine && nameLine.textContent !== conversation.title) nameLine.textContent = conversation.title;
        }
        var p = box && box.querySelector('p:last-of-type');
        if (!p) return;
        if (window.AlixPreview && window.AlixPreview.paint) {
          window.AlixPreview.paint(p, conversation, state.meId);
        } else {
          var text = previewText(conversation);
          if (!text || text === p.textContent) return;
          p.textContent = text;
          p.dataset.amxPrev = text;
        }
      });
      applyFilter();
    }).finally(function () {
      previewBusy = false;
      if (previewQueued) { previewQueued = false; refreshPreviews(true); }
    });
  }

  /* One socket for the whole app: a new message, a read receipt or a presence
     change repaints the list immediately instead of waiting for the next poll. */
  var liveBound = false;
  function connectLive() {
    if (liveBound || !window.AlixRealtime) return;
    liveBound = true;
    window.AlixRealtime.subscribe(function (event) {
      if (!isInbox() || document.hidden) return;
      if (event.type === 'typing') { pollTyping(event.conversationId); return; }
      if (event.type === 'chat-update' && !['edit', 'delete'].includes(event.action)) return;
      if (!['message', 'read', 'resync', 'chat-update'].includes(event.type)) return;
      refreshPreviews(true);
    });
  }

  function startPreviewPoll() {
    if (previewTimer) return;
    connectLive();
    refreshPreviews(true);
    previewTimer = setInterval(refreshPreviews, 2500);
    // Ask the app to refetch its own queries periodically as well, so ordering,
    // unread badges and timestamps stay in step with the previews.
    setInterval(function () {
      if (!isInbox() || document.hidden) return;
      window.dispatchEvent(new Event('alix:inbox-refresh'));
    }, 9000);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(enhance);
  }

  loadFavs();
  window.AlixInboxActions = {
    open: openConversationSheet,
    close: closeSheet,
  };
  var mo = new MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', function () { setTimeout(schedule, 120); });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { loadData(); enhance(); });
  } else {
    loadData();
    enhance();
  }
})();
