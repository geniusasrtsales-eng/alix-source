/**
 * ALIX Messages v3 — inbox chrome layer.
 *
 * Adds the notification bell with its real unread count, the separate Filter
 * control with its own popover, the per-row three-dot options button (opens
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
  var pop = null;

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

  /* ---------- separate filter control ---------- */

  var FILTER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
  var CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function ensureFilter() {
    var input = document.querySelector('main input[placeholder*="Search"]');
    if (!input) return;
    var rel = input.parentElement;
    var wrap = rel && rel.parentElement;
    if (!wrap) return;
    wrap.classList.add('amxv-search-row');
    var btn = wrap.querySelector('.amxv-filter-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'amxv-filter-btn';
      btn.setAttribute('aria-haspopup', 'menu');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'Filter conversations');
      btn.innerHTML = FILTER_ICON + '<span>Filter</span>';
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        toggleFilter(btn);
      });
      wrap.appendChild(btn);
    }
    updateFilterBtn();
  }

  function activeFilterChip() {
    return document.querySelector('.amx-filters .amx-filter.is-on');
  }

  function updateFilterBtn() {
    var btn = document.querySelector('.amxv-filter-btn');
    if (!btn) return;
    var chip = activeFilterChip();
    var id = chip ? chip.getAttribute('data-filter') : 'all';
    btn.classList.toggle('is-active', id !== 'all');
  }

  function buildFilterPop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.className = 'amxv-filter-pop';
    pop.setAttribute('role', 'menu');
    pop.setAttribute('aria-label', 'Filter conversations');
    pop.addEventListener('click', function (event) {
      var item = event.target.closest('[data-filter]');
      if (!item) return;
      var id = item.getAttribute('data-filter');
      var chip = document.querySelector('.amx-filters .amx-filter[data-filter="' + id + '"]');
      if (chip) chip.click();
      closeFilter();
    });
    document.body.appendChild(pop);
    return pop;
  }

  function paintFilterPop() {
    var p = buildFilterPop();
    var chips = Array.prototype.slice.call(document.querySelectorAll('.amx-filters .amx-filter[data-filter]'));
    var current = activeFilterChip();
    var curId = current ? current.getAttribute('data-filter') : 'all';
    p.textContent = '';
    chips.forEach(function (chip) {
      var id = chip.getAttribute('data-filter');
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', id === curId ? 'true' : 'false');
      b.setAttribute('data-filter', id);
      b.className = 'amxv-filter-item' + (id === curId ? ' is-on' : '');
      var label = document.createElement('span');
      label.textContent = (chip.textContent || '').trim();
      var check = document.createElement('span');
      check.className = 'amxv-filter-check';
      check.innerHTML = CHECK_ICON;
      b.appendChild(label);
      b.appendChild(check);
      p.appendChild(b);
    });
  }

  function toggleFilter(btn) {
    var p = buildFilterPop();
    var open = !p.classList.contains('is-open');
    if (!open) { closeFilter(); return; }
    paintFilterPop();
    p.classList.add('is-open');
    var rect = btn.getBoundingClientRect();
    var top = Math.round(rect.bottom + 8);
    var right = Math.max(12, Math.round(window.innerWidth - rect.right));
    var height = p.offsetHeight || 230;
    if (top + height > window.innerHeight - 12) top = Math.max(12, Math.round(rect.top - height - 8));
    p.style.top = top + 'px';
    p.style.right = right + 'px';
    btn.setAttribute('aria-expanded', 'true');
    btn.classList.add('is-open');
  }

  function closeFilter() {
    if (pop) pop.classList.remove('is-open');
    var btn = document.querySelector('.amxv-filter-btn');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.classList.remove('is-open');
    }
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
    if (event.target.closest && event.target.closest('.amx-filter')) {
      setTimeout(updateFilterBtn, 0);
    }
    if (pop && pop.classList.contains('is-open')) {
      if (!event.target.closest('.amxv-filter-pop') && !event.target.closest('.amxv-filter-btn')) closeFilter();
    }
  }, true);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeFilter();
  });
  window.addEventListener('resize', closeFilter);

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
      if (!isMessages()) {
        closeFilter();
        return;
      }
      ensureBell();
      ensureFilter();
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
