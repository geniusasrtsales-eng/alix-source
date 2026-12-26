/**
 * ALIX messages page redesign layer.
 *
 * Adds a warm header, a recent-contacts rail built from real conversations,
 * the redesigned search placeholder, an option menu and a friendly empty
 * state. All messaging behaviour (sending, typing, calls, receipts) stays in
 * the existing chat layer and APIs.
 */
(function () {
  'use strict';
  if (window.__alixMessagesDesign) return;
  window.__alixMessagesDesign = true;

  var conversations = null;
  var meId = null;
  var loading = false;
  var retryAfter = 0;
  var railKey = '';
  var menu = null;
  var lastHeader = null;
  var scheduled = false;

  function isMessages() {
    return location.pathname === '/messages' || location.pathname === '/messages/';
  }

  function api(path) {
    return fetch(path, { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function pageRoot() {
    var h1 = Array.prototype.slice.call(document.querySelectorAll('main h1')).filter(function (el) {
      // The greeting is appended inside the heading, so compare its own text.
      var label = el.firstChild ? el.firstChild.textContent : el.textContent;
      return /^messages$/i.test((label || '').trim());
    })[0];
    if (!h1) return null;
    return { header: h1.closest('header'), title: h1 };
  }

  function searchInput() {
    return document.querySelector('main input[placeholder*="Search"]');
  }

  function newMessageButton() {
    return document.querySelector('main header button[aria-label="New message"]');
  }

  /* ---------- header ---------- */

  function enhanceHeader(ctx) {
    var h1 = ctx.title;
    if (!h1.querySelector('.amx-greeting')) {
      var greeting = document.createElement('small');
      greeting.className = 'amx-greeting';
      greeting.textContent = 'Your conversations';
      h1.appendChild(greeting);
    }
    h1.classList.add('amx-title');
    var actions = ctx.header.querySelector('div');
    if (actions && !actions.querySelector('.amx-more')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'amx-more grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-surface-2';
      btn.setAttribute('aria-label', 'Messaging options');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>';
      btn.addEventListener('click', function (event) {
        event.stopPropagation();
        toggleMenu(btn);
      });
      actions.appendChild(btn);
    }
  }

  function buildMenu() {
    if (menu) return menu;
    menu = document.createElement('div');
    menu.className = 'amx-menu';
    menu.setAttribute('role', 'menu');
    var ic = function (path) {
      return '<span class="amx-menu-ic"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg></span>';
    };
    menu.innerHTML =
      '<button type="button" data-act="new" role="menuitem">' + ic('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>') + '<span>New message</span></button>' +
      '<button type="button" data-act="search" role="menuitem">' + ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>') + '<span>Search conversations</span></button>' +
      '<button type="button" data-act="select" role="menuitem">' + ic('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>') + '<span>Select conversations</span></button>' +
      '<button type="button" data-act="contacts" role="menuitem">' + ic('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>') + '<span>Contacts</span></button>' +
      '<button type="button" data-act="settings" role="menuitem">' + ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.23.5.72.86 1.29.97H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03Z"/>') + '<span>Messaging settings</span></button>';
    menu.addEventListener('click', function (event) {
      var item = event.target.closest('[data-act]');
      if (!item) return;
      var act = item.getAttribute('data-act');
      closeMenu();
      if (act === 'new') {
        var newBtn = newMessageButton();
        if (newBtn) newBtn.click();
      } else if (act === 'search') {
        var input = searchInput();
        if (input) input.focus();
      } else if (act === 'select') {
        var selectBtn = document.querySelector('.amx-select');
        if (selectBtn) selectBtn.click();
      } else if (act === 'contacts') {
        if (typeof window.AlixNav === 'function') window.AlixNav('/contacts');
        else location.assign('/contacts');
      } else if (act === 'settings') {
        if (typeof window.AlixNav === 'function') window.AlixNav('/settings');
        else location.assign('/settings');
      }
    });
    document.body.appendChild(menu);
    document.addEventListener('click', function (event) {
      if (!menu.classList.contains('is-open')) return;
      if (event.target.closest && (event.target.closest('.amx-menu') || event.target.closest('.amx-more'))) return;
      closeMenu();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', closeMenu);
    return menu;
  }

  function toggleMenu(btn) {
    buildMenu();
    var open = menu.classList.toggle('is-open');
    if (open && btn && btn.getBoundingClientRect) {
      var rect = btn.getBoundingClientRect();
      var top = Math.round(rect.bottom + 8);
      var right = Math.max(12, Math.round(window.innerWidth - rect.right));
      if (top + 240 > window.innerHeight) top = Math.max(12, Math.round(rect.top - 240));
      menu.style.top = top + 'px';
      menu.style.right = right + 'px';
    }
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeMenu() {
    if (menu) menu.classList.remove('is-open');
    var btn = document.querySelector('.amx-more');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  /* ---------- search ---------- */

  function enhanceSearch() {
    var input = searchInput();
    if (!input) return;
    var label = 'Search conversations...';
    if (input.getAttribute('placeholder') !== label) input.setAttribute('placeholder', label);
    if (input.getAttribute('aria-label') !== 'Search conversations') input.setAttribute('aria-label', 'Search conversations');
  }

  /* ---------- recent contacts ---------- */

  var conversationVersion = 0;
  var realtimeBound = false;
  var wasInbox = false;
  function invalidateConversations() {
    conversationVersion += 1;
    conversations = null;
    retryAfter = 0;
    if (isMessages()) loadConversations();
  }
  function loadConversations() {
    if (conversations || loading || Date.now() < retryAfter) return;
    loading = true;
    var version = conversationVersion;
    Promise.all([api('/api/conversations'), api('/api/auth/session')]).then(function (res) {
      if (version === conversationVersion && res[0] && Array.isArray(res[0].items)) conversations = res[0].items;
      meId = (res[1] && res[1].user && res[1].user.id) || meId;
      loading = false;
      if (version !== conversationVersion) { loadConversations(); return; }
      renderRail();
      if (!conversations && isMessages()) {
        retryAfter = Date.now() + 5000;
        setTimeout(loadConversations, 5100);
      }
    });
  }

  function conversationName(item) {
    if (item.title) return item.title;
    var other = (item.participants || [])[0];
    return (other && (other.fullName || other.username)) || 'Conversation';
  }

  function previewText(item) {
    var message = item.lastMessage;
    if (!message) return 'Say hello 👋';
    var body = String(message.body || '').replace(/\s+/g, ' ').trim();
    if (!body) body = 'Sent an attachment';
    return (meId && message.senderId === meId ? 'You: ' : '') + body;
  }

  function avatarMarkup(item, name, size) {
    var other = (item.participants || [])[0] || {};
    var photo = item.isGroup ? item.avatarUrl : other.avatarUrl;
    if (photo) {
      return '<span class="amx-avatar" style="width:' + size + 'px;height:' + size + 'px"><img src="' + esc(photo) + '" alt="" loading="lazy" />' +
        (item.unreadCount ? '<span class="amx-unread-dot">' + (item.unreadCount > 9 ? '9+' : item.unreadCount) + '</span>' : '') + '</span>';
    }
    return '<span class="amx-avatar" style="width:' + size + 'px;height:' + size + 'px">' + esc(String(name).charAt(0).toUpperCase()) +
      (item.unreadCount ? '<span class="amx-unread-dot">' + (item.unreadCount > 9 ? '9+' : item.unreadCount) + '</span>' : '') + '</span>';
  }

  function railHost(ctx) {
    var searchWrap = searchInput();
    if (!searchWrap) return null;
    // search input sits inside .relative inside the padded wrapper
    var wrapper = searchWrap.closest('.px-4, .px-2, div');
    while (wrapper && wrapper.parentElement !== ctx.header.parentElement) {
      wrapper = wrapper.parentElement;
    }
    return wrapper;
  }

  function renderRail() {
    if (!isMessages()) return;
    var ctx = pageRoot();
    if (!ctx) return;
    var host = railHost(ctx);
    if (!host || !conversations) return;
    var key = conversations.map(function (c) {
      return c.id + ':' + c.title + ':' + !!c.isVerified + ':' + (c.avatarUrl || '') + ':' + (c.unreadCount || 0) + ':' + ((c.lastMessage && (c.lastMessage.createdAt || c.lastMessage.body)) || '');
    }).join(',');
    var existing = document.querySelector('.amx-rail');
    if (existing && railKey === key) return;
    railKey = key;
    if (existing) existing.remove();

    var rail = document.createElement('div');
    rail.className = 'amx-rail';
    rail.setAttribute('aria-label', 'Recent conversations');

    conversations.slice(0, 12).forEach(function (item) {
      var name = conversationName(item);
      var preview = previewText(item);
      // One clean label line: first name (or handle) with CSS ellipsis. The
      // old second-line preview was clipped to a few characters and read as
      // visual noise, so it now lives only in the tooltip.
      var shortName = String(name).trim().split(/\s+/)[0] || name;
      var a = document.createElement('a');
      a.className = 'amx-person' + (item.unreadCount ? ' has-unread' : '');
      a.href = '/messages/' + encodeURIComponent(item.id);
      a.title = name + ': ' + preview;
      a.innerHTML = avatarMarkup(item, name, 58) +
        '<span class="amx-person-name">' + esc(shortName) + '</span>';
      if (item.isGroup && item.isVerified && window.AlixBadge) {
        var badge = window.AlixBadge, nameEl = a.querySelector('.amx-person-name');
        var icon = document.createElement('span');
        icon.className = 'amx-group-verified';
        icon.setAttribute('role', 'img');
        icon.setAttribute('aria-label', 'Verified group');
        icon.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path fill="' + badge.color('blue') + '" d="' + badge.seal + '"/><path fill="' + badge.ink(badge.color('blue')) + '" d="' + badge.tick + '"/></svg>';
        nameEl.after(icon);
      }
      a.addEventListener('click', function (event) {
        event.preventDefault();
        if (typeof window.AlixNav === 'function') window.AlixNav('/messages/' + encodeURIComponent(item.id));
        else location.assign('/messages/' + encodeURIComponent(item.id));
      });
      var other = (item.participants || []).find(function (person) { return person.id !== meId; });
      if(item.isGroup) { var groupAvatar = a.querySelector('.amx-avatar'); groupAvatar.dataset.storyGroup = item.id; window.AlixGroups?.avatar(groupAvatar,item); }
      else if (other?.username) {
        var storyAvatar = a.querySelector('.amx-avatar');
        storyAvatar.setAttribute('data-story-user', other.username);
        storyAvatar.setAttribute('data-alix-story-avatar', '1');
      }
      if (item.isGroup || (other?.id && other.username)) {
        var wrap = document.createElement('div');
        wrap.className = 'alix-pp-rail-item';
        var peek = document.createElement('button');
        peek.type = 'button';
        peek.className = 'alix-pp-trigger alix-pp-rail-trigger';
        peek.setAttribute('aria-label', item.isGroup?'Preview group '+name:'Preview profile of ' + other.username);
        peek.setAttribute('aria-haspopup', 'dialog');
        if (item.isGroup) { peek.dataset.alixMessageGroupStory = item.id; peek.dataset.alixGroupName = name; }
        else peek.dataset.alixMessageStory = other.username;
        peek.addEventListener('click', function () { if(item.isGroup) window.AlixGroups?.open(peek,item); else window.AlixProfilePreview?.open(peek, other, item.id); });
        wrap.append(a, peek);
        rail.appendChild(wrap);
      } else rail.appendChild(a);
    });

    var divider = document.createElement('div');
    divider.className = 'amx-rail-divider';
    var parent = host.parentElement;
    if (!parent) return;
    parent.insertBefore(rail, host.nextSibling);
    parent.insertBefore(divider, rail.nextSibling);
  }

  /* ---------- empty state ---------- */

  function emptyHost() {
    return document.querySelector('main .flex-1.overflow-y-auto') ||
      document.querySelector('main [class*="overflow-y-auto"]');
  }

  function renderEmpty() {
    var host = emptyHost();
    if (!isMessages() || !host || host.dataset.inboxState !== 'empty' ||
        !conversations || conversations.length) {
      var old = document.querySelector('.amx-empty');
      if (old) old.remove();
      return;
    }
    if (host.querySelector('.amx-empty')) return;
    var el = document.createElement('div');
    el.className = 'amx-empty';
    el.innerHTML =
      '<svg viewBox="0 0 140 110" width="140" height="110" aria-hidden="true">' +
      '<path d="M28 26h84a10 10 0 0 1 10 10v38a10 10 0 0 1-10 10H62l-20 14v-14H28a10 10 0 0 1-10-10V36a10 10 0 0 1 10-10Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" opacity=".4"/>' +
      '<circle cx="58" cy="55" r="4.5" fill="currentColor" opacity=".45"/>' +
      '<circle cx="78" cy="55" r="4.5" fill="currentColor" opacity=".45"/>' +
      '<circle cx="98" cy="55" r="4.5" fill="currentColor" opacity=".45"/>' +
      '</svg>' +
      '<h2>Your conversations start here.</h2>' +
      '<p>Connect with people, share moments and start something interesting.</p>' +
      '<button type="button">Start a conversation</button>';
    el.querySelector('button').addEventListener('click', function () {
      var btn = newMessageButton();
      if (btn) btn.click();
    });
    host.appendChild(el);
  }

  /* ---------- orchestration ---------- */

  function enhance() {
    scheduled = false;
    try {
      enhanceSafe();
    } catch (err) {
      // A design layer must never take the messaging page down.
    }
  }

  function enhanceSafe() {
    document.body.classList.toggle('alix-route-messages', isMessages());
    if (!isMessages()) {
      wasInbox = false;
      closeMenu();
      var rail = document.querySelector('.amx-rail');
      if (rail) rail.remove();
      return;
    }
    var ctx = pageRoot();
    if (!ctx) return;
    if (!wasInbox) {
      wasInbox = true;
      invalidateConversations();
    }
    if (!realtimeBound && window.AlixRealtime?.subscribe) {
      realtimeBound = true;
      window.AlixRealtime.subscribe(function (event) {
        if (event.type !== 'group') return;
        invalidateConversations();
      });
    }
    lastHeader = ctx.header;
    enhanceHeader(ctx);
    enhanceSearch();
    loadConversations();
    renderRail();
    renderEmpty();
  }

  window.addEventListener('alix:groups', invalidateConversations);
  window.addEventListener('alix:group-photo', function (event) {
    var item = (conversations || []).find(function (c) { return c.id === event.detail.id; });
    if (item) { item.avatarUrl = event.detail.avatarUrl; schedule(); }
  });

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(enhance);
  }

  document.addEventListener('click', function (event) {
    if (menu && menu.classList.contains('is-open') && !event.target.closest('.amx-menu') && !event.target.closest('.amx-more')) {
      closeMenu();
    }
  });

  var mo = new MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('popstate', function () { setTimeout(schedule, 150); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance);
  else enhance();
})();
