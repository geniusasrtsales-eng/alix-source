/**
 * ALIX Messages v3 — inbox chrome layer.
 *
 * Adds the notification bell with its real unread count and the
 * per-row three-dot options button (opens
 * the existing conversation actions sheet) and removes any leftover
 * promotional banner. All actions call the existing messaging layers and APIs.
 */
(function () {
  'use strict';
  if (window.__alixMessagesV3) return;
  window.__alixMessagesV3 = true;

  var scheduled = false;
  var unread = null;
  var unreadAt = 0;
  var unreadBusy = false;

  function isMessages() {
    return location.pathname === '/messages' || location.pathname === '/messages/';
  }

  function api(path) {
    return fetch(path, { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json().catch(function () { return {}; }) : null; })
      .catch(function () { return null; });
  }

  function go(path) {
    if (typeof window.AlixNav === 'function') window.AlixNav(path);
    else location.assign(path);
  }

  /* ---------- notification bell ---------- */

  var BELL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 21a2 2 0 0 0 3.4 0"/><path d="M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.6 18 8.5a6 6 0 0 0-12 0c0 4.1-1.4 5.5-2.7 6.8"/></svg>';

  function headerActions() {
    var h = document.querySelector('main header');
    if (!h) return null;
    return h.querySelector('.flex.items-center.gap-1') || h.lastElementChild;
  }

  function ensureBell() {
    var actions = headerActions();
    if (!actions) return;
    var bell = actions.querySelector('.amxv-bell');
    if (!bell) {
      bell = document.createElement('a');
      bell.className = 'amxv-bell';
      bell.href = '/notifications';
      bell.setAttribute('aria-label', 'Notifications');
      bell.innerHTML = BELL_ICON + '<span class="amxv-bell-badge" hidden></span>';
      bell.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        go('/notifications');
      });
      var more = actions.querySelector('.amx-more');
      if (more) actions.insertBefore(bell, more);
      else actions.appendChild(bell);
    }
    paintBell();
  }

  function paintBell() {
    var badge = document.querySelector('.amxv-bell-badge');
    if (!badge) return;
    var n = Number(unread) || 0;
    if (n > 0) {
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.hidden = false;
    } else {
      badge.hidden = true;
    }
  }

  function loadUnread() {
    if (unreadBusy || document.hidden) return;
    unreadBusy = true;
    unreadAt = Date.now();
    api('/api/notifications').then(function (data) {
      unreadBusy = false;
      if (!data) return;
      var n = data.unread;
      if (n === undefined && Array.isArray(data.items)) {
        n = data.items.filter(function (it) { return it && !it.readAt; }).length;
      }
      unread = Number(n) || 0;
      paintBell();
    });
  }

  /* ---------- per-row three-dot options ---------- */

  var DOTS_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></svg>';

  function ensureRowMenus() {
    var lis = document.querySelectorAll('main ul.flex.flex-col > li');
    Array.prototype.forEach.call(lis, function (li) {
      var a = li.querySelector('a[href^="/messages/"]');
      if (!a) return;
      var btn = li.querySelector('.amxv-row-more');
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'amxv-row-more';
        btn.setAttribute('aria-label', 'Conversation options');
        btn.innerHTML = DOTS_ICON;
        li.appendChild(btn);
      }
    });
  }

  document.addEventListener('click', function (event) {
    var more = event.target.closest && event.target.closest('.amxv-row-more');
    if (more) {
      event.preventDefault();
      event.stopPropagation();
      var li = more.closest('li');
      var a = li && li.querySelector('a[href^="/messages/"]');
      if (!a) return;
      var m = /\/messages\/([^/?#]+)/.exec(a.getAttribute('href') || '');
      if (!m) return;
      var id = decodeURIComponent(m[1]);
      if (window.AlixInboxActions && typeof window.AlixInboxActions.open === 'function') {
        window.AlixInboxActions.open(id, a);
      }
      return;
    }
  }, true);

  /* ---------- leftover promotional banner (if a build renders one) ---------- */

  function sweepPromo() {
    var nodes = document.querySelectorAll('main div, main section, main aside, main p, main h2, main h3, main span');
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.dataset && el.dataset.amxvPromo) return;
      var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.length > 160) return;
      if (/^enjoy seamless conversations/i.test(text)) {
        el.dataset.amxvPromo = '1';
        var box = el.closest('section, aside') || el;
        box.style.display = 'none';
      }
    });
  }

  /* ---------- orchestration ---------- */

  function enhance() {
    scheduled = false;
    try {
      // The old popup was attached to body and could outlive the inbox route.
      document.querySelectorAll('.amx-filters, .amxv-filter-btn, .amxv-filter-pop').forEach(function (node) {
        node.remove();
      });
      if (!isMessages()) return;
      ensureBell();
      ensureRowMenus();
      sweepPromo();
      if (!unreadAt || Date.now() - unreadAt > 25000) loadUnread();
    } catch (err) {
      // Never take the inbox down because of this layer.
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(enhance);
  }

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', function () { setTimeout(schedule, 120); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && isMessages()) { unreadAt = 0; schedule(); }
  });
  setInterval(function () {
    if (isMessages() && !document.hidden && Date.now() - unreadAt > 25000) loadUnread();
  }, 15000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance);
  else enhance();
})();
