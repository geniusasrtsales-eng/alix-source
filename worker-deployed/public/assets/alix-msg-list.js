/* ALIX conversation list ranker: pins first, archived out of the main list,
   with a small Archived tray so archived chats stay reachable.
   Works by ranking the /api/conversations response, no React rebuild needed. */
(function () {
  'use strict';

  var prefsCache = null;
  var prefsAt = 0;
  var archivedItems = [];
  var lastItems = [];

  function prefs() {
    var now = Date.now();
    if (prefsCache && now - prefsAt < 15000) return Promise.resolve(prefsCache);
    return fetch('/api/chat/prefs/list', { credentials: 'include', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (data) {
        var map = {};
        (data.items || []).forEach(function (p) { map[p.conversationId] = p; });
        prefsCache = map;
        prefsAt = now;
        return map;
      })
      .catch(function () { return {}; });
  }

  function titleOf(c) {
    if (!c) return 'Conversation';
    if (c.title || c.name) return c.title || c.name;
    var parts = c.participants || c.members || [];
    var other = parts.find(function (p) { return p && p.username; });
    return other ? (other.fullName || other.full_name || other.username) : 'Conversation';
  }

  function idOf(c) { return c && (c.id || c.conversationId || c.conversation_id); }

  function applyOrder(items, map) {
    var pinned = [];
    var rest = [];
    archivedItems = [];
    (items || []).forEach(function (c) {
      var p = map[idOf(c)] || {};
      if (p.archived) { archivedItems.push(c); return; }
      if (p.pinned) pinned.push(c);
      else rest.push(c);
    });
    return pinned.concat(rest);
  }

  var nativeFetch = window.fetch;
  if (typeof nativeFetch === 'function') {
    window.fetch = function (input, init) {
      var url = '';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; } catch (err) {}
      var pending = nativeFetch.apply(this, arguments);
      if (!/\/api\/conversations(\?|$)/.test(url) || (init && init.method && init.method !== 'GET')) return pending;

      return pending.then(function (res) {
        if (!res || !res.ok) return res;
        return res.clone().json().then(function (data) {
          return prefs().then(function (map) {
            var list = Array.isArray(data) ? data : data && data.items;
            if (!Array.isArray(list)) return res;
            lastItems = list.slice();
            var ordered = applyOrder(list, map);
            var payload = Array.isArray(data) ? ordered : Object.assign({}, data, { items: ordered });
            renderArchivedChip();
            return new Response(JSON.stringify(payload), {
              status: res.status,
              statusText: res.statusText,
              headers: { 'Content-Type': 'application/json; charset=utf-8' }
            });
          });
        }).catch(function () { return res; });
      });
    };
  }

  var tray = null;
  function closeTray() {
    if (tray && tray.parentNode) tray.parentNode.removeChild(tray);
    tray = null;
  }

  function openTray() {
    closeTray();
    tray = document.createElement('div');
    tray.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(4,10,20,.55);display:flex;align-items:flex-end;justify-content:center';
    var card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:520px;max-height:70dvh;overflow:auto;background:#fff;color:#101b35;border-radius:16px 16px 0 0;padding:14px 16px 20px;font-family:inherit';
    var head = document.createElement('div');
    head.textContent = 'Archived conversations';
    head.style.cssText = 'font-weight:700;margin-bottom:10px;font-size:15px';
    card.appendChild(head);
    if (!archivedItems.length) {
      var empty = document.createElement('div');
      empty.textContent = 'Nothing archived.';
      empty.style.cssText = 'opacity:.65;font-size:14px;padding:8px 0';
      card.appendChild(empty);
    }
    archivedItems.forEach(function (c) {
      var a = document.createElement('a');
      a.href = '/messages/' + idOf(c);
      a.textContent = titleOf(c);
      a.style.cssText = 'display:block;padding:12px 4px;border-bottom:1px solid rgba(0,0,0,.07);color:inherit;text-decoration:none;font-size:14.5px';
      a.addEventListener('click', closeTray);
      card.appendChild(a);
    });
    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Close';
    close.style.cssText = 'margin-top:12px;width:100%;padding:11px;border-radius:12px;border:0;background:#16c784;color:#04101f;font:inherit;font-weight:650;cursor:pointer';
    close.addEventListener('click', closeTray);
    card.appendChild(close);
    tray.appendChild(card);
    tray.addEventListener('click', function (e) { if (e.target === tray) closeTray(); });
    document.body.appendChild(tray);
  }

  /* ---- new group composer ---- */
  var groupBtn = null;
  function el(tag, css, text) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text != null) n.textContent = text;
    return n;
  }
  function openGroupSheet() {
    var scrim = el('div', 'position:fixed;inset:0;z-index:85;background:rgba(4,10,20,.55);display:flex;align-items:flex-end;justify-content:center');
    var card = el('div', 'width:100%;max-width:520px;max-height:85dvh;overflow:auto;background:#fff;color:#101b35;border-radius:16px 16px 0 0;padding:16px');
    card.appendChild(el('div', 'font-weight:700;font-size:15px;margin-bottom:10px', 'New group'));
    var title = document.createElement('input');
    title.placeholder = 'Group name';
    title.style.cssText = 'width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font:inherit;font-size:14px;margin-bottom:10px';
    card.appendChild(title);
    var search = document.createElement('input');
    search.placeholder = 'Search people by username…';
    search.style.cssText = 'width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(0,0,0,.15);font:inherit;font-size:14px';
    card.appendChild(search);
    var results = el('div', 'margin-top:8px');
    card.appendChild(results);
    var chosen = el('div', 'display:flex;flex-wrap:wrap;gap:6px;margin-top:10px');
    card.appendChild(chosen);
    var selected = {};
    function drawChosen() {
      chosen.innerHTML = '';
      Object.keys(selected).forEach(function (id) {
        var chipEl = el('button', 'border:0;background:#e7f9f1;color:#0b6b4a;border-radius:999px;padding:5px 10px;font:inherit;font-size:12px;cursor:pointer', selected[id].username + ' ✕');
        chipEl.type = 'button';
        chipEl.addEventListener('click', function () { delete selected[id]; drawChosen(); });
        chosen.appendChild(chipEl);
      });
    }
    var tmr = null;
    search.addEventListener('input', function () {
      if (tmr) clearTimeout(tmr);
      var q = search.value.trim();
      results.innerHTML = '';
      if (q.length < 2) return;
      tmr = setTimeout(function () {
        fetch('/api/search?q=' + encodeURIComponent(q), { credentials: 'include', headers: { Accept: 'application/json' } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            var users = (data && (data.users || (data.results && data.results.users))) || [];
            results.innerHTML = '';
            users.slice(0, 6).forEach(function (u) {
              if (selected[u.id]) return;
              var row = el('button', 'display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:transparent;padding:9px 2px;font:inherit;font-size:14px;cursor:pointer;color:inherit', '+' + (u.fullName || u.username) + '  @' + u.username);
              row.type = 'button';
              row.addEventListener('click', function (){
                selected[u.id] = u;
                drawChosen();
                results.innerHTML = '';
                search.value = '';
              });
              results.appendChild(row);
            });
          });
      }, 280);
    });
    var create = el('button', 'margin-top:14px;width:100%;padding:12px;border-radius:12px;border:0;background:#16c784;color:#04101f;font:inherit;font-weight:700;cursor:pointer', 'Create group');
    create.type = 'button';
    create.addEventListener('click', function () {
      var ids = Object.keys(selected);
      if (!ids.length) { create.textContent = 'Pick at least one member'; return; }
      create.disabled = true;
      create.textContent = 'Creating…';
      fetch('/api/chat/groups', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.value.trim() || 'New group', userIds: ids }),
      }).then(function (r) { return r.json(); }).then(function (out) {
        if (!out || !out.id) { create.disabled = false; create.textContent = (out && out.error) || 'Could not create group'; return; }
        (window.AlixNav || function (p) { location.href = p; })('/messages/' + out.id);
      }).catch(function () {
        create.disabled = false;
        create.textContent = 'Could not create group';
      });
    });
    card.appendChild(create);
    var cancel = el('button', 'margin-top:8px;width:100%;padding:10px;border-radius:12px;border:1px solid rgba(0,0,0,.12);background:transparent;color:inherit;font:inherit;cursor:pointer', 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', function () { scrim.remove(); });
    card.appendChild(cancel);
    scrim.appendChild(card);
    scrim.addEventListener('click', function (e) { if (e.target === scrim) scrim.remove(); });
    document.body.appendChild(scrim);
    title.focus();
  }

  function renderGroupButton() {
    var onMessages = /^\/messages\/?$/.test(location.pathname);
    if (!onMessages) {
      if (groupBtn && groupBtn.parentNode) groupBtn.parentNode.removeChild(groupBtn);
      groupBtn = null;
      return;
    }
    if (groupBtn) return;
    groupBtn = el('button', 'position:fixed;right:16px;bottom:86px;z-index:60;border:0;border-radius:999px;padding:9px 14px;background:#16c784;color:#04101f;font:inherit;font-size:12.5px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer', 'New group');
    groupBtn.id = 'alix-new-group';
    groupBtn.type = 'button';
    groupBtn.addEventListener('click', openGroupSheet);
    document.body.appendChild(groupBtn);
  }

  var chip = null;
  function renderArchivedChip() {
    var onMessages = /^\/messages\/?$/.test(location.pathname);
    if (!onMessages || !archivedItems.length) {
      if (chip && chip.parentNode) chip.parentNode.removeChild(chip);
      chip = null;
      return;
    }
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button';
      chip.style.cssText = 'position:fixed;left:16px;bottom:86px;z-index:60;border:0;border-radius:999px;padding:9px 14px;background:#101b35;color:#fff;font:inherit;font-size:12.5px;font-weight:650;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer';
      chip.addEventListener('click', openTray);
      document.body.appendChild(chip);
    }
    chip.textContent = 'Archived · ' + archivedItems.length;
  }

  window.AlixMsgList = {
    refresh: function () { prefsCache = null; renderArchivedChip(); },
    archived: function () { return archivedItems.map(idOf); }
  };

  /* ---- list rows: group titles, duplicate 1:1s, scrolling ---- */
  var convMeta = {};   // conversation id -> { isGroup, title, memberCount, otherName, lastMessageAt }
  var rawFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var p = rawFetch(input, init);
    if (/\/api\/conversations(\?|$)/.test(url)) {
      p.then(function (res) { return res.clone().json().then(function (data) {
        var items = (data && data.items) || [];
        var next = {};
        items.forEach(function (c) {
          next[c.id] = {
            isGroup: !!c.isGroup,
            title: c.title || '',
            memberCount: (c.participants || []).length + 1,
            otherName: (c.participants && c.participants[0] && c.participants[0].username) || '',
            lastMessageAt: c.lastMessageAt || 0,
          };
        });
        convMeta = next;
        setTimeout(patchList, 50);
      }).catch(function () {}); }).catch(function () {});
    }
    return p;
  };

  var seenByName = {};
  function clearListHeight() {
    document.querySelectorAll('main').forEach(function (main) {
      if (main.style.maxHeight) main.style.maxHeight = '';
      if (main.style.overflowY) main.style.overflowY = '';
      if (main.style.height) main.style.height = '';
      if (main.style.minHeight) main.style.minHeight = '';
    });
  }

  function patchList() {
    if (!/^\/messages\/?$/.test(location.pathname)) {
      // The old inline max-height survived SPA navigation and left a blank
      // strip below Feed and Profile. Never keep it once Messages is closed.
      clearListHeight();
      return;
    }
    var anchors = Array.prototype.slice.call(document.querySelectorAll('a[href^="/messages/"]'));
    if (!anchors.length) return;
    seenByName = {};
    anchors.forEach(function (a) {
      var m = /\/messages\/([0-9A-Z]{26})/.exec(a.getAttribute('href') || '');
      if (!m) return;
      var meta = convMeta[m[1]];
      if (!meta) return;
      if (meta.isGroup) {
        var nameEl = a.querySelector('span,div,p');
        a.querySelectorAll('span,div,p').forEach(function (n) {
          if (n.children.length) return;
          var t = (n.textContent || '').trim();
          if (t === meta.otherName || t === (meta.otherName || '') .toUpperCase()) n.textContent = meta.title || 'Group';
        });
        a.setAttribute('data-ax-group', meta.memberCount + ' members');
        if (nameEl) nameEl.style.color = '#0b6b4a';
      } else if (a.style.display === 'none') {
        // Never leave a real conversation hidden. The old duplicate-thread
        // suppression could hide every row after the first when participant
        // metadata was incomplete.
        a.style.display = '';
      }
    });
    var listEl = anchors[0].closest('main') || anchors[0].parentElement;
    if (listEl) {
      // Fill the screen below the sticky top bar. The old fixed max-height
      // stopped the list early and left a dead strip under the last contact.
      var topbar = document.querySelector('header.alix-topbar');
      var topbarHeight = topbar ? Math.round(topbar.getBoundingClientRect().height) : 0;
      listEl.style.maxHeight = 'none';
      listEl.style.height = 'calc(100dvh - ' + topbarHeight + 'px)';
      listEl.style.minHeight = '0';
      listEl.style.overflowY = 'auto';
      listEl.style.webkitOverflowScrolling = 'touch';
    }
  }

  function renderListChrome() { renderArchivedChip(); renderGroupButton(); setTimeout(patchList, 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderListChrome);
  else renderListChrome();
  window.addEventListener('popstate', function () { setTimeout(renderListChrome, 60); });

  var patchTimer = null;
  new MutationObserver(function () {
    if (patchTimer) return;
    patchTimer = setTimeout(function () {
      patchTimer = null;
      patchList();
      // SPA navigation does not fire popstate: drop the list-only chrome as
      // soon as the route leaves the inbox (e.g. when a chat opens).
      renderGroupButton();
      renderArchivedChip();
    }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
