/**
 * ALIX Calls page (/calls).
 *
 * A dedicated call log: grouped by day, searchable, filterable, with call-back,
 * video, message and profile actions plus per-entry and clear-all deletion.
 *
 * Data: GET    /api/calls/history?limit=60
 *       DELETE /api/calls/history/:id
 *       DELETE /api/calls/history
 * Media: window.AlixCalls.start(conversationId, 'voice' | 'video')
 */
(function () {
  'use strict';
  if (window.__alixCallsPage) return;
  window.__alixCallsPage = true;

  // Discard the legacy shared cache; call history belongs to the signed-in account.
  try { localStorage.removeItem('alix.calls.cache.v1'); } catch (e) {}
  var page = null;
  var rankedRoute = '';
  var state = {
    items: null,
    loading: false,
    error: '',
    filter: new URLSearchParams(location.search).get('filter') === 'missed' ? 'missed' : 'all',
    search: '',
    searchOpen: false,
    sheet: null,
  };

  function isCallsRoute() {
    return /^\/calls\/?$/.test(location.pathname);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function svg(paths, stroke) {
    var s = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (stroke || 1.9) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
    return s;
  }

  var ICON = {
    back: svg('<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/>'),
    phone: svg('<path d="M6.6 3h2.5l1.6 4-2 1.3a12 12 0 0 0 6.9 6.9l1.3-2 4 1.6v2.5A2.7 2.7 0 0 1 18 20C10.8 19.4 4.6 13.2 4 6a2.7 2.7 0 0 1 2.6-3Z"/>'),
    video: svg('<rect x="2.5" y="6" width="13" height="12" rx="2.4"/><path d="m15.5 10 6-3.2v10.4l-6-3.2"/>'),
    in: svg('<path d="M20 5 9 16"/><path d="M9 9v7h7"/>'),
    out: svg('<path d="M4 19 15 8"/><path d="M15 15V8H8"/>'),
    missed: svg('<path d="M3 5 20 20"/><path d="M20 5 3 20"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>'),
    close: svg('<path d="m6 6 12 12"/><path d="m18 6-12 12"/>'),
    message: svg('<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.9 8.9 0 0 1-3.5-.7L3 21l1.8-3.9A8.4 8.4 0 1 1 21 11.5Z"/>'),
    person: svg('<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>'),
  };

  var CSS = [
    '.alix-calls-page{position:fixed;inset:0;z-index:46;display:flex;flex-direction:column;background:var(--bg,#f5f7fa);color:var(--text,#0f172a);padding-bottom:env(safe-area-inset-bottom,0px)}',
    '.axcp-head{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;position:sticky;top:0;z-index:3;background:var(--bg,#f5f7fa)}',
    '.axcp-back,.axcp-icon{width:38px;height:38px;flex:0 0 38px;border:0;border-radius:50%;background:var(--surface-2,#eef2f7);color:inherit;display:grid;place-items:center;cursor:pointer}',
    '.axcp-icon svg,.axcp-back svg{width:19px;height:19px}',
    '.axcp-title{flex:1;min-width:0;font-size:1.35rem;font-weight:800;letter-spacing:-.02em;margin:0}',
    '.axcp-search{display:none;padding:0 14px 10px;gap:8px;align-items:center}',
    '.axcp-search.on{display:flex}',
    '.axcp-search input{flex:1;min-width:0;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);color:inherit;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;outline:none}',
    '.axcp-search input:focus{border-color:var(--accent,#16c784)}',
    '.axcp-quick{display:flex;gap:8px;padding:0 14px 12px;overflow-x:auto;scrollbar-width:none}',
    '.axcp-quick::-webkit-scrollbar{display:none}',
    '.axcp-quick button{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);color:inherit;border-radius:999px;padding:9px 14px;font:650 12.5px/1 inherit;cursor:pointer}',
    '.axcp-quick button svg{width:15px;height:15px}',
    '.axcp-quick button.primary{background:var(--accent,#16c784);border-color:transparent;color:var(--accent-contrast,#fff);box-shadow:0 6px 16px -8px rgba(22,199,132,.9)}',
    '.axcp-hero{margin:2px 14px 14px;padding:16px 16px 14px;border-radius:20px;position:relative;overflow:hidden;color:#eaf6ff;background:linear-gradient(135deg,#0f2c4d 0%,#123057 48%,#0d6b51 100%);box-shadow:0 18px 34px -24px rgba(11,34,58,.9)}',
    '.axcp-hero::after{content:"";position:absolute;width:200px;height:200px;border-radius:50%;right:-60px;top:-90px;background:radial-gradient(circle,rgba(31,208,139,.38),transparent 68%);pointer-events:none}',
    '.axcp-hero-eyebrow{margin:0 0 6px;font-size:10px;font-weight:750;letter-spacing:.16em;text-transform:uppercase;opacity:.68}',
    '.axcp-hero h2{margin:0;max-width:250px;font-size:17px;line-height:1.3;font-weight:750;letter-spacing:-.01em}',
    '.axcp-stats{display:flex;gap:9px;margin-top:14px;position:relative;z-index:1}',
    '.axcp-stat{flex:1;min-width:0;padding:9px 10px;border:1px solid rgba(255,255,255,.16);border-radius:13px;background:rgba(255,255,255,.1);backdrop-filter:blur(4px)}',
    '.axcp-stat b{display:block;font-size:16px;font-weight:800;line-height:1.15;letter-spacing:-.01em}',
    '.axcp-stat span{display:block;margin-top:2px;font-size:9.5px;font-weight:650;letter-spacing:.07em;text-transform:uppercase;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.axcp-filters{display:flex;gap:7px;padding:0 14px 12px;overflow-x:auto;scrollbar-width:none}',
    '.axcp-filters::-webkit-scrollbar{display:none}',
    '.axcp-chip{flex:0 0 auto;border:1px solid var(--border,#e2e8f0);background:transparent;color:var(--text-muted,#5b6980);border-radius:999px;padding:7px 12px;font:650 12px/1 inherit;cursor:pointer}',
    '.axcp-chip.on{background:color-mix(in srgb,var(--accent,#16c784) 16%,var(--surface,#fff));border-color:color-mix(in srgb,var(--accent,#16c784) 45%,transparent);color:var(--text,#0f172a)}',
    '.axcp-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:0 14px 30px}',
    '.axcp-section{margin:12px 4px 6px;font-size:10.5px;font-weight:750;letter-spacing:.1em;text-transform:uppercase;color:var(--text-muted,#5b6980)}',
    '.axcp-list{display:flex;flex-direction:column;background:var(--surface,#fff);border:1px solid var(--border,#e2e8f0);border-radius:17px;overflow:hidden;box-shadow:0 10px 24px -22px rgba(15,23,42,.5)}',
    '.axcp-row{display:flex;align-items:center;gap:12px;padding:11px 12px;border:0;background:none;color:inherit;text-align:left;width:100%;font:inherit;cursor:pointer;border-bottom:1px solid var(--border,#eceff3)}',
    '.axcp-row:hover{background:var(--surface-2,#f6f8fb)}',
    '.axcp-list > .axcp-row:last-child{border-bottom:0}',
    '.axcp-av{width:46px;height:46px;flex:0 0 46px;border-radius:50%;overflow:hidden;background:linear-gradient(140deg,color-mix(in srgb,var(--accent,#16c784) 26%,var(--surface,#fff)),var(--surface-2,#eef2f7));display:grid;place-items:center;font-weight:800;font-size:15px;color:var(--accent-strong,#0b7a57);box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}',
    '.axcp-av img{width:100%;height:100%;object-fit:cover;display:block}',
    '.axcp-main{flex:1;min-width:0}',
    '.axcp-name{font-size:14.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.axcp-name.is-missed{color:#dc2626}',
    '.axcp-meta{display:flex;align-items:center;gap:5px;margin-top:2px;font-size:11.5px;color:var(--text-muted,#5b6980)}',
    '.axcp-meta svg{width:13px;height:13px;flex:0 0 13px}',
    '.axcp-meta.is-missed{color:#dc2626}',
    '.axcp-type{width:34px;height:34px;flex:0 0 34px;border-radius:50%;border:1px solid var(--border,#e2e8f0);background:var(--surface,#fff);color:var(--accent-strong,#0b7a57);display:grid;place-items:center}',
    '.axcp-type svg{width:16px;height:16px}',
    '.axcp-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:38px 18px 26px}',
    '.axcp-empty img{width:140px;max-width:60%;height:auto;opacity:.9}',
    '.axcp-empty h2{margin:4px 0 0;font-size:16px;font-weight:750}',
    '.axcp-empty p{margin:0;max-width:270px;font-size:13px;line-height:1.5;color:var(--text-muted,#5b6980)}',
    '.axcp-empty button{margin-top:8px;border:0;border-radius:999px;background:var(--accent,#16c784);color:var(--accent-contrast,#fff);font:700 13px/1 inherit;padding:11px 18px;cursor:pointer}',
    '.axcp-skel{height:64px;border-radius:14px;background:linear-gradient(90deg,var(--surface-2,#eef2f7) 25%,var(--surface,#fff) 37%,var(--surface-2,#eef2f7) 63%);background-size:400% 100%;animation:axcp-sh 1.2s ease infinite;margin-top:8px}',
    '@keyframes axcp-sh{0%{background-position:100% 0}100%{background-position:0 0}}',
    '.axcp-sheet{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;background:rgba(6,12,26,.45);animation:axcp-fade .16s ease}',
    '.axcp-panel{width:100%;background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -20px 50px -20px rgba(0,0,0,.4);animation:axcp-up .22s cubic-bezier(.22,.7,.3,1)}',
    '@keyframes axcp-up{from{transform:translateY(22px);opacity:.5}to{transform:none;opacity:1}}',
    '@keyframes axcp-fade{from{opacity:0}to{opacity:1}}',
    '.axcp-sheet-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}',
    '.axcp-sheet-head .axcp-av{width:50px;height:50px;flex-basis:50px}',
    '.axcp-sheet-name{font-size:16px;font-weight:750}',
    '.axcp-sheet-sub{font-size:12px;color:var(--text-muted,#5b6980);margin-top:2px}',
    '.axcp-detail{display:flex;flex-direction:column;gap:2px;border:1px solid var(--border,#e2e8f0);border-radius:14px;overflow:hidden;margin-bottom:14px}',
    '.axcp-detail div{display:flex;justify-content:space-between;gap:12px;padding:11px 13px;font-size:13px}',
    '.axcp-detail span:first-child{color:var(--text-muted,#5b6980)}',
    '.axcp-actions{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
    '.axcp-act{display:flex;flex-direction:column;align-items:center;gap:6px;border:0;background:none;color:inherit;font:650 11px/1.2 inherit;cursor:pointer;padding:8px 2px;border-radius:12px}',
    '.axcp-act:active{background:var(--surface-2,#eef2f7)}',
    '.axcp-act .b{width:44px;height:44px;border-radius:50%;background:var(--surface-2,#eef2f7);display:grid;place-items:center}',
    '.axcp-act .b svg{width:19px;height:19px}',
    '.axcp-act.danger{color:#dc2626}',
    '.axcp-act.danger .b{background:rgba(220,38,38,.1)}',
    '.axcp-act.axcp-danger-row{flex-direction:row;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:10px;padding:13px 8px 4px;border-top:1px solid var(--border,#e2e8f0);border-radius:0;font-size:12.5px}',
    '.axcp-act.axcp-danger-row svg{width:17px;height:17px}',
    '@media (prefers-reduced-motion: reduce){.alix-calls-page *,.axcp-sheet *{animation-duration:.001ms !important;transition-duration:.001ms !important}}',
  ].join('\n');

  function injectStyles() {
    if (document.getElementById('axcp-styles')) return;
    var style = el('style');
    style.id = 'axcp-styles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ---------------------------------------------------------------- data --- */

  function api(path, options) {
    var opts = options || {};
    return fetch(path, {
      method: opts.method || 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: opts.body ? { 'content-type': 'application/json' } : { accept: 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error((data && data.error && data.error.message) || 'Request failed');
        return data;
      });
    });
  }

  function load(force) {
    if (state.loading) return;
    if (!force && state.items) return;
    state.loading = true;
    state.error = '';
    render();
    api('/api/calls/history?limit=60').then(function (data) {
      state.items = (data && data.items) || [];
      state.loading = false;
      render();
    }).catch(function (err) {
      state.loading = false;
      if (/unauthor|401|signed in/i.test(err.message || '')) {
        location.assign('/login?next=' + encodeURIComponent('/calls'));
        return;
      }
      state.error = err.message || 'Could not load your calls.';
      render();
    });
  }

  /* -------------------------------------------------------------- helpers --- */

  function when(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function duration(sec) {
    sec = Math.max(0, Number(sec) || 0);
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (h) return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    return m + ':' + String(s).padStart(2, '0');
  }

  function peerOf(item) {
    var others = (item.participants || []).filter(function (p) { return !item.meId || p.userId !== item.meId; });
    return (others[0] || (item.participants || [])[0] || {}).user || {};
  }

  function isMissed(item) {
    return item.status === 'ended' && item.direction === 'incoming' && item.myStatus === 'invited';
  }

  function directionLabel(item) {
    if (item.myStatus === 'declined') return 'Declined';
    if (isMissed(item)) return 'Missed';
    return item.direction === 'outgoing' ? 'Outgoing' : 'Incoming';
  }

  function sectionFor(ms) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (ms >= start.getTime()) return 'Today';
    start.setDate(start.getDate() - 1);
    if (ms >= start.getTime()) return 'Yesterday';
    start.setDate(start.getDate() - 6);
    if (ms >= start.getTime()) return 'This week';
    return 'Earlier';
  }

  function filtered() {
    var q = state.search.trim().toLowerCase();
    return (state.items || []).filter(function (item) {
      var peer = peerOf(item);
      var name = (peer.fullName || peer.username || '').toLowerCase();
      if (q && name.indexOf(q) === -1) return false;
      if (state.filter === 'missed' && !isMissed(item)) return false;
      if (state.filter === 'incoming' && item.direction !== 'incoming') return false;
      if (state.filter === 'outgoing' && item.direction !== 'outgoing') return false;
      return true;
    });
  }

  function initials(name) {
    return String(name || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join('') || '?';
  }

  function avatar(peer, cls) {
    var box = el('div', cls || 'axcp-av');
    if (peer.avatarUrl) {
      var img = document.createElement('img');
      img.src = peer.avatarUrl;
      img.alt = '';
      box.appendChild(img);
    } else {
      box.textContent = initials(peer.fullName || peer.username);
    }
    return box;
  }

  /* --------------------------------------------------------------- render --- */

  function buildShell() {
    var root = el('div', 'alix-calls-page');
    root.id = 'axcp-page';

    var head = el('header', 'axcp-head');
    var back = el('button', 'axcp-back');
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.innerHTML = ICON.back;
    back.addEventListener('click', function () {
      if (new URLSearchParams(location.search).get('from') === 'contacts') go('/contacts');
      else if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
      else go('/messages');
    });
    var title = el('h1', 'axcp-title', 'Calls');
    var searchBtn = el('button', 'axcp-icon');
    searchBtn.type = 'button';
    searchBtn.setAttribute('aria-label', 'Search calls');
    searchBtn.innerHTML = ICON.search;
    searchBtn.addEventListener('click', function () {
      state.searchOpen = !state.searchOpen;
      render();
      if (state.searchOpen) {
        var input = root.querySelector('.axcp-search input');
        if (input) input.focus();
      }
    });
    var clearBtn = el('button', 'axcp-icon');
    clearBtn.type = 'button';
    clearBtn.setAttribute('aria-label', 'Clear call history');
    clearBtn.innerHTML = ICON.trash;
    clearBtn.addEventListener('click', clearAll);
    head.appendChild(back);
    head.appendChild(title);
    head.appendChild(searchBtn);
    head.appendChild(clearBtn);
    root.appendChild(head);

    // Small activity summary so the page opens with context, not a bare list.
    var hero = el('section', 'axcp-hero');
    var eyebrow = el('p', 'axcp-hero-eyebrow', 'Call activity');
    var heroTitle = el('h2', '', 'Stay close. Every conversation is one tap away.');
    var stats = el('div', 'axcp-stats');
    [['total', 'Calls'], ['missed', 'Missed'], ['time', 'Time']].forEach(function (meta) {
      var cell = el('div', 'axcp-stat');
      var value = el('b', '', '0');
      value.id = 'axcp-stat-' + meta[0];
      var label = el('span', '', meta[1]);
      cell.appendChild(value);
      cell.appendChild(label);
      stats.appendChild(cell);
    });
    hero.appendChild(eyebrow);
    hero.appendChild(heroTitle);
    hero.appendChild(stats);
    root.appendChild(hero);

    var search = el('div', 'axcp-search' + (state.searchOpen ? ' on' : ''));
    var input = document.createElement('input');
    input.type = 'search';
    input.placeholder = 'Search calls';
    input.setAttribute('aria-label', 'Search calls');
    input.value = state.search;
    input.addEventListener('input', function () { state.search = input.value; renderList(); });
    search.appendChild(input);
    root.appendChild(search);

    var quick = el('div', 'axcp-quick');
    quick.appendChild(quickBtn(ICON.phone, 'New call', true));
    quick.appendChild(quickBtn(ICON.video, 'Video call', false));
    root.appendChild(quick);

    var filters = el('div', 'axcp-filters');
    [['all', 'All'], ['incoming', 'Incoming'], ['outgoing', 'Outgoing'], ['missed', 'Missed']].forEach(function (f) {
      var chip = el('button', 'axcp-chip' + (state.filter === f[0] ? ' on' : ''), f[1]);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(state.filter === f[0]));
      chip.addEventListener('click', function () { state.filter = f[0]; render(); });
      filters.appendChild(chip);
    });
    root.appendChild(filters);

    var scroll = el('div', 'axcp-scroll');
    scroll.id = 'axcp-scroll';
    root.appendChild(scroll);
    return root;
  }

  function quickBtn(icon, label, primary) {
    var b = el('button', primary ? 'primary' : '');
    b.type = 'button';
    b.innerHTML = icon + '<span></span>';
    b.lastChild.textContent = label;
    b.addEventListener('click', function () { go('/messages'); });
    return b;
  }

  function updateStats() {
    var items = state.items || [];
    var missed = 0;
    var seconds = 0;
    items.forEach(function (item) {
      if (isMissed(item)) missed += 1;
      seconds += Number(item.durationSeconds) || 0;
    });
    var minutes = Math.round(seconds / 60);
    var time = minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' : minutes + 'm';
    var totalEl = document.getElementById('axcp-stat-total');
    var missedEl = document.getElementById('axcp-stat-missed');
    var timeEl = document.getElementById('axcp-stat-time');
    if (totalEl) totalEl.textContent = items.length ? String(items.length) : '0';
    if (missedEl) missedEl.textContent = String(missed);
    if (timeEl) timeEl.textContent = seconds ? time : '0m';
  }

  function renderList() {
    if (!page) return;
    var scroll = page.querySelector('#axcp-scroll');
    if (!scroll) return;
    scroll.innerHTML = '';
    updateStats();

    if (state.loading && !state.items) {
      for (var i = 0; i < 5; i += 1) scroll.appendChild(el('div', 'axcp-skel'));
      return;
    }
    if (state.error && !state.items) {
      var err = el('div', 'axcp-empty');
      err.appendChild(el('h2', '', 'Calls could not load'));
      err.appendChild(el('p', '', state.error));
      var retry = el('button', '', 'Try again');
      retry.addEventListener('click', function () { load(true); });
      err.appendChild(retry);
      scroll.appendChild(err);
      return;
    }

    var items = filtered();
    if (!items.length) {
      if (state.items && state.items.length && (state.search || state.filter !== 'all')) {
        var none = el('div', 'axcp-empty');
        none.appendChild(el('h2', '', 'No matching calls'));
        none.appendChild(el('p', '', 'Try another name or filter.'));
        scroll.appendChild(none);
        return;
      }
      var empty = el('div', 'axcp-empty');
      var img = document.createElement('img');
      img.src = '/no-notifications-doodle.webp';
      img.alt = '';
      empty.appendChild(img);
      empty.appendChild(el('h2', '', 'No calls yet'));
      empty.appendChild(el('p', '', 'Your previous calls will appear here, so you can call people back in one tap.'));
      var start = el('button', '', 'Start a call');
      start.addEventListener('click', function () { go('/messages'); });
      empty.appendChild(start);
      scroll.appendChild(empty);
      return;
    }

    var groups = { Today: [], Yesterday: [], 'This week': [], Earlier: [] };
    items.forEach(function (item) { groups[sectionFor(item.createdAt)].push(item); });
    Object.keys(groups).forEach(function (name) {
      if (!groups[name].length) return;
      scroll.appendChild(el('h2', 'axcp-section', name));
      var list = el('div', 'axcp-list');
      groups[name].forEach(function (item) { list.appendChild(rowFor(item)); });
      scroll.appendChild(list);
    });
  }

  function rowFor(item) {
    var peer = peerOf(item);
    var missed = isMissed(item);
    var row = el('button', 'axcp-row');
    row.type = 'button';
    row.appendChild(avatar(peer));
    var main = el('div', 'axcp-main');
    var name = el('div', 'axcp-name' + (missed ? ' is-missed' : ''));
    name.textContent = peer.fullName || peer.username || 'ALIX user';
    main.appendChild(name);
    var meta = el('div', 'axcp-meta' + (missed ? ' is-missed' : ''));
    var dirIcon = el('i');
    dirIcon.innerHTML = missed || item.myStatus === 'declined' ? ICON.missed : (item.direction === 'outgoing' ? ICON.out : ICON.in);
    meta.appendChild(dirIcon.firstChild);
    var bits = [directionLabel(item), when(item.createdAt)];
    if (item.durationSeconds) bits.splice(1, 0, duration(item.durationSeconds));
    meta.appendChild(document.createTextNode(bits.join(' · ')));
    main.appendChild(meta);
    row.appendChild(main);
    var type = el('span', 'axcp-type');
    type.innerHTML = item.callType === 'video' ? ICON.video : ICON.phone;
    row.appendChild(type);
    row.addEventListener('click', function () { openDetails(item); });
    return row;
  }

  function render() {
    if (!isCallsRoute()) return;
    injectStyles();
    document.documentElement.classList.add('alix-calls-route');
    var existing = document.getElementById('axcp-page');
    if (existing) {
      // Keep the mounted page (and scroll position) across filter/search.
      page = existing;
      var searchWrap = page.querySelector('.axcp-search');
      if (searchWrap) searchWrap.classList.toggle('on', state.searchOpen);
      var chips = page.querySelectorAll('.axcp-chip');
      ['all', 'incoming', 'outgoing', 'missed'].forEach(function (key, index) {
        if (chips[index]) {
          chips[index].classList.toggle('on', state.filter === key);
          chips[index].setAttribute('aria-pressed', String(state.filter === key));
        }
      });
      renderList();
      return;
    }
    page = buildShell();
    document.body.appendChild(page);
    var boot = document.getElementById('axcp-boot');
    if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
    renderList();
    load();
  }

  /* -------------------------------------------------------------- details --- */

  function closeSheet() {
    if (state.sheet && state.sheet.parentNode) state.sheet.parentNode.removeChild(state.sheet);
    state.sheet = null;
  }

  function openDetails(item) {
    closeSheet();
    var peer = peerOf(item);
    var missed = isMissed(item);
    var sheet = el('div', 'axcp-sheet');
    var panel = el('div', 'axcp-panel');
    var head = el('div', 'axcp-sheet-head');
    head.appendChild(avatar(peer));
    var who = el('div');
    who.appendChild(el('div', 'axcp-sheet-name', peer.fullName || peer.username || 'ALIX user'));
    who.appendChild(el('div', 'axcp-sheet-sub', directionLabel(item) + ' ' + (item.callType === 'video' ? 'video' : 'audio') + ' call'));
    head.appendChild(who);
    var spacer = el('span');
    spacer.style.flex = '1';
    head.appendChild(spacer);
    var close = el('button', 'axcp-icon');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = ICON.close;
    close.addEventListener('click', closeSheet);
    head.appendChild(close);
    panel.appendChild(head);

    var details = el('div', 'axcp-detail');
    var rows = [
      ['Date', new Date(item.createdAt).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })],
      ['Start time', when(item.createdAt)],
      ['Result', missed ? 'Missed' : (item.myStatus === 'declined' ? 'Declined' : 'Answered')],
    ];
    if (item.durationSeconds) rows.push(['Duration', duration(item.durationSeconds)]);
    rows.forEach(function (r) {
      var line = el('div');
      line.appendChild(el('span', '', r[0]));
      line.appendChild(el('span', '', r[1]));
      details.appendChild(line);
    });
    panel.appendChild(details);

    var actions = el('div', 'axcp-actions');
    actions.appendChild(act(ICON.phone, 'Audio', false, function () { call(item, 'voice'); }));
    actions.appendChild(act(ICON.video, 'Video', false, function () { call(item, 'video'); }));
    actions.appendChild(act(ICON.message, 'Message', false, function () {
      closeSheet();
      go('/messages/' + item.conversationId);
    }));
    actions.appendChild(act(ICON.person, 'Profile', false, function () {
      closeSheet();
      go('/u/' + (peer.username || ''));
    }));
    panel.appendChild(actions);

    var remove = el('button', 'axcp-act danger axcp-danger-row');
    remove.type = 'button';
    remove.innerHTML = ICON.trash + '<span>Delete from call history</span>';
    remove.addEventListener('click', function () {
      deleteOne(item);
    });
    panel.appendChild(remove);

    sheet.appendChild(panel);
    sheet.addEventListener('click', function (event) { if (event.target === sheet) closeSheet(); });
    document.body.appendChild(sheet);
    state.sheet = sheet;
  }

  function act(icon, label, danger, handler) {
    var b = el('button', 'axcp-act' + (danger ? ' danger' : ''));
    b.type = 'button';
    var box = el('span', 'b');
    box.innerHTML = icon;
    b.appendChild(box);
    b.appendChild(el('span', '', label));
    b.addEventListener('click', handler);
    return b;
  }

  function call(item, type) {
    closeSheet();
    if (!item.conversationId) return;
    if (window.AlixCalls && window.AlixCalls.start) window.AlixCalls.start(item.conversationId, type);
  }

  function deleteOne(item) {
    state.items = (state.items || []).filter(function (row) { return row.id !== item.id; });
    closeSheet();
    renderList();
    api('/api/calls/history/' + encodeURIComponent(item.id), { method: 'DELETE' }).catch(function () {
      // Put it back if the server refused.
      state.items = (state.items || []).concat([item]).sort(function (a, b) { return b.createdAt - a.createdAt; });
      renderList();
    });
  }

  function clearAll() {
    if (!state.items || !state.items.length) return;
    if (!window.confirm('Clear your entire call history? This does not affect messages.')) return;
    var backup = state.items;
    var finished = state.items.filter(function (i) { return i.status !== 'active' && i.status !== 'ringing'; });
    state.items = state.items.filter(function (i) { return i.status === 'active' || i.status === 'ringing'; });
    renderList();
    api('/api/calls/history', { method: 'DELETE' }).catch(function () {
      state.items = backup;
      renderList();
    });
  }

  /* --------------------------------------------------------------- routing --- */

  function go(path) {
    if (typeof window.AlixNav === 'function') window.AlixNav(path);
    else location.assign(path);
  }

  function decorate() {
    var on = isCallsRoute();
    document.documentElement.classList.toggle('alix-calls-route', on);
    if (on) {
      var route = location.pathname + location.search;
      if (rankedRoute !== route) {
        rankedRoute = route;
        state.filter = new URLSearchParams(location.search).get('filter') === 'missed' ? 'missed' : 'all';
        if (state.items) load(true);
      }
      injectStyles();
      render();
    } else {
      rankedRoute = '';
      state.items = null;
      closeSheet();
      if (page && page.parentNode) {
        var leaving = page;
        page = null;
        leaving.remove();
      }
    }
  }

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    history[name] = function () {
      var result = original.apply(this, arguments);
      setTimeout(decorate, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(decorate, 0); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && isCallsRoute()) load(true);
  });
  try {
    if (window.AlixRealtime && window.AlixRealtime.subscribe) {
      window.AlixRealtime.subscribe(function (event) {
        if (event && event.type === 'call' && isCallsRoute()) load(true);
      });
    }
  } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorate);
  else decorate();
})();
