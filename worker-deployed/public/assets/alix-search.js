/**
 * ALIX Search — immersive discovery surface.
 *
 * Replaces the plain suggestions list with the reference layout: rounded
 * search field + saved shortcut, horizontal category chips, and an edge-to-edge
 * three-column grid with play-count overlays. Search still works: typing
 * filters the grid live and shows matching accounts.
 */
(function () {
  'use strict';
  if (window.__alixSearchPage) return;
  window.__alixSearchPage = true;

  var ICON_SEARCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.2 4.2"/></svg>';
  var ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var ICON_SAVE = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.75h11a1.75 1.75 0 0 1 1.75 1.75V21L12 16.6 4.75 21V5.5A1.75 1.75 0 0 1 6.5 3.75Z"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12 8 5.2Z"/></svg>';

  var CATEGORIES = [
    { key: 'foryou', label: 'For you' },
    { key: 'entrepreneurship', label: 'Entrepreneurship' },
    { key: 'satire', label: 'Satire' },
    { key: 'ai', label: 'AI Tech' },
    { key: 'faith', label: 'Faith' },
    { key: 'education', label: 'Education' }
  ];

  var MATCHERS = {
    entrepreneurship: /entrepreneur|business|startup|start-up|money|sales|hustle|career|leader|market/i,
    satire: /satire|comedy|funny|meme|joke|laugh|parody/i,
    ai: /\bai\b|artificial intelligence|tech|robot|future|code|coding|software|machine/i,
    faith: /jesus|god\b|faith|church|pray|bible|worship/i,
    education: /school|learn|study|exam|university|student|education|class/i
  };

  var state = { query: '', cat: 'foryou', items: [], accounts: [], loaded: false, loading: false, error: false };
  var page = null;
  var grid = null;
  var empty = null;
  var accountsEl = null;
  var metaEl = null;
  var inputEl = null;
  var searchSeq = 0;
  var accountTimer = 0;
  var hiddenApp = [];
  var hiddenAppDesktop = null;
  var searchRootObserver = null;
  var tileCache = new Map();   // media id -> tile element (reused across filters)
  var observer = null;

  // Only posters for tiles near the viewport are resolved. Decoding a frame for
  // every item at once exhausts mobile media decoders and kills the tab.
  function ensureObserver() {
    if (observer || typeof IntersectionObserver !== 'function') return observer;
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || !page || !entry.target.isConnected) return;
        if (observer) observer.unobserve(entry.target);
        hydrate(entry.target);
      });
    }, { root: page || null, rootMargin: '400px 0px' });
    return observer;
  }

  function hydrate(tile) {
    if (!tile || tile.__hydrated) return;
    tile.__hydrated = true;
    var item = tile.__item;
    var img = tile.querySelector('img');
    if (!item || !img) return;

    var direct = !item.isVideo && (item.media.thumbUrl || item.media.url);
    if (direct) {
      img.src = direct;
      return;
    }
    var peek = window.AlixThumbs && window.AlixThumbs.peek ? window.AlixThumbs.peek(item.media) : null;
    if (peek) img.src = peek;
    if (window.AlixThumbs && window.AlixThumbs.get) {
      window.AlixThumbs.get(item.media).then(function (url) {
        if (tile.isConnected) img.src = url;
      }).catch(function () {
        // Keep the neutral tile: injecting <video> fallbacks into a 50-tile
        // grid is what crashed the page on mobile.
        tile.classList.add('is-fallback');
      });
    }
  }

  function isSearch() {
    return location.pathname.replace(/\/+$/, '') === '/search';
  }

  function fmtCount(n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (Math.round(n / 100000) / 10).toFixed(n % 1000000 === 0 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return (Math.round(n / 100) / 10).toFixed(n % 1000 === 0 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  function skeleton() {
    grid.textContent = '';
    for (var i = 0; i < 12; i++) {
      var cell = document.createElement('div');
      cell.className = 'asp-skel';
      grid.appendChild(cell);
    }
  }

  function tileFor(item) {
    var cached = tileCache.get(item.key);
    if (cached) {
      if (!cached.__hydrated) {
        var cachedIo = ensureObserver();
        if (cachedIo) cachedIo.observe(cached);
        else hydrate(cached);
      }
      return cached;
    }

    var a = document.createElement('a');
    a.className = 'asp-tile';
    a.href = item.href;
    a.setAttribute('aria-label', (item.caption || 'ALIX post').slice(0, 90));
    if (item.reelId) {
      a.addEventListener('click', function () {
        try {
          sessionStorage.setItem('alix.reel.pin', JSON.stringify({ id: item.reelId, at: Date.now() }));
        } catch (e) {}
      });
    }

    var img = document.createElement('img');
    img.alt = item.caption || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onerror = function () {
      if (!item.isVideo || a.__posterFallback || !window.AlixThumbs) {
        a.classList.add('is-fallback');
        return;
      }
      a.__posterFallback = true;
      window.AlixThumbs.get(Object.assign({}, item.media, { thumbUrl: null, hasThumbnail: false }))
        .then(function (url) { if (a.isConnected) img.src = url; })
        .catch(function () { a.classList.add('is-fallback'); });
    };
    a.appendChild(img);

    var count = document.createElement('span');
    count.className = 'asp-count';
    count.innerHTML = ICON_PLAY;
    var label = document.createElement('span');
    label.textContent = item.count > 0 ? fmtCount(item.count) : 'New';
    count.appendChild(label);
    a.appendChild(count);

    a.__item = item;
    tileCache.set(item.key, a);
    var io = ensureObserver();
    if (io) io.observe(a);
    else hydrate(a);
    return a;
  }

  function renderGrid() {
    if (!grid) return;
    grid.setAttribute('aria-busy', String(state.loading));
    grid.textContent = '';
    empty.classList.remove('on');
    empty.textContent = '';
    if (state.loading) {
      skeleton();
      empty.classList.add('on');
      empty.textContent = 'Loading posts…';
      return;
    }
    if (state.error) {
      empty.classList.add('on');
      empty.textContent = 'Could not load discovery. ';
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'asp-retry';
      retry.textContent = 'Try again';
      retry.addEventListener('click', load);
      empty.appendChild(retry);
      return;
    }

    var q = state.query.toLowerCase();
    var matcher = MATCHERS[state.cat];
    var list = state.items.filter(function (item) {
      if (q && (item.caption + ' ' + item.author).toLowerCase().indexOf(q) === -1) return false;
      if (matcher && !matcher.test(item.caption + ' ' + item.author)) return false;
      return true;
    });

    if (!list.length) {
      empty.classList.add('on');
      empty.textContent = (state.query || state.cat !== 'foryou')
        ? 'No photos or videos match that search yet.'
        : 'No photos or videos yet.';
      return;
    }
    empty.classList.remove('on');

    var frag = document.createDocumentFragment();
    list.forEach(function (item) { frag.appendChild(tileFor(item)); });
    grid.appendChild(frag);
  }

  function renderMeta() {
    if (!metaEl) return;
    if (state.loading || state.error || (!state.query && state.cat === 'foryou')) {
      metaEl.textContent = '';
      metaEl.style.display = 'none';
    } else {
      var count = grid.querySelectorAll('.asp-tile').length;
      metaEl.textContent = count + (count === 1 ? ' result' : ' results');
      metaEl.style.display = 'flex';
    }
  }

  function renderAccounts() {
    if (!accountsEl) return;
    accountsEl.textContent = '';
    if (!state.query || !state.accounts.length) {
      accountsEl.style.display = 'none';
      return;
    }
    accountsEl.style.display = 'flex';
    accountsEl.setAttribute('aria-label', 'People matching your search');
    state.accounts.slice(0, 10).forEach(function (user) {
      var a = document.createElement('a');
      a.className = 'asp-account';
      a.href = '/u/' + encodeURIComponent(user.username);
      if (user.avatarUrl) {
        var img = document.createElement('img');
        img.src = user.avatarUrl;
        img.alt = user.fullName || user.username;
        img.loading = 'lazy';
        a.appendChild(img);
      } else {
        var ava = document.createElement('span');
        ava.className = 'asp-ava';
        ava.textContent = (user.fullName || user.username || '?').charAt(0).toUpperCase();
        a.appendChild(ava);
      }
      var name = document.createElement('span');
      name.textContent = '@' + user.username;
      a.setAttribute('aria-label', (user.fullName ? user.fullName + ', ' : '') + '@' + user.username);
      a.appendChild(name);
      accountsEl.appendChild(a);
    });
  }

  function render() {
    renderGrid();
    renderMeta();
    renderAccounts();
  }

  function getJson(url) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 12000);
    return fetch(url, { credentials: 'include', signal: controller.signal, headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .finally(function () { clearTimeout(timeout); });
  }

  function normalizeItems(posts, reels) {
    var out = [];
    var seen = {};
    function add(item, href, raw) {
      var media = item && item.media && (Array.isArray(item.media) ? item.media[0] : item.media);
      if (!media || !media.id || seen[media.id]) return;
      seen[media.id] = 1;
      out.push({
        key: item.__kind + ':' + item.id,
        reelId: item.__kind === 'reel' ? item.id : '',
        href: href,
        media: media,
        caption: item.caption || '',
        author: (item.author && (item.author.username || item.author.fullName)) || '',
        count: (media.kind === 'video' ? item.viewCount : item.likeCount) || 0,
        isVideo: media.kind === 'video',
        createdAt: item.createdAt || ''
      });
    }
    (posts || []).forEach(function (p) { p.__kind = 'post'; add(p, '/p/' + encodeURIComponent(p.id), p); });
    (reels || []).forEach(function (r) { r.__kind = 'reel'; add(r, '/reels/' + encodeURIComponent(r.id), r); });
    out.sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    return out;
  }

  function load() {
    if (state.loaded) return;
    if (state.loading) { render(); return; }
    state.loading = true;
    state.error = false;
    render();
    var results = [null, null];
    var remaining = 2;
    ['/api/posts/feed?mode=all&limit=50', '/api/reels?limit=50'].forEach(function (url, index) {
      getJson(url).then(function (data) {
        if (data && !Array.isArray(data.items)) data = null;
        results[index] = data;
        remaining -= 1;
        if (data) {
          var items = normalizeItems(results[0] && results[0].items, results[1] && results[1].items);
          var seen = new Set(state.items.map(function (item) { return item.media.id; }));
          state.items = state.items.concat(items.filter(function (item) { return !seen.has(item.media.id); }));
          state.loaded = true;
        }
        // Don't show an empty state while the other feed is still loading.
        state.loading = remaining > 0 && !state.items.length;
        state.error = remaining === 0 && !state.loaded;
        render();
      });
    });
  }

  function scheduleAccounts() {
    clearTimeout(accountTimer);
    var q = state.query.replace(/^@/, '');
    state.accounts = [];
    renderAccounts();
    var seq = ++searchSeq;
    if (!q) {
      state.accounts = [];
      renderAccounts();
      return;
    }
    accountTimer = setTimeout(function () {
      getJson('/api/search?type=users&q=' + encodeURIComponent(q)).then(function (data) {
        if (seq !== searchSeq || !page) return;
        state.accounts = (data && data.users) || [];
        renderAccounts();
      });
    }, 280);
  }

  function readQueryFromUrl() {
    try {
      var q = new URLSearchParams(location.search).get('q') || '';
      return q.trim();
    } catch (e) { return ''; }
  }

  function syncQueryFromUrl() {
    var q = readQueryFromUrl();
    if (q === state.query) return;
    state.query = q;
    if (inputEl) {
      inputEl.value = q;
      var clear = page && page.querySelector('.asp-clear');
      if (clear) clear.classList.toggle('on', !!q);
    }
    render();
    scheduleAccounts();
  }

  // The search surface covers the app on phones, but the desktop rail stays
  // available. Keep the rest of the app out of the focus order in both cases.
  function syncHiddenApp() {
    if (!page) return;
    var desktop = window.matchMedia('(min-width: 768px)').matches;
    if (desktop === hiddenAppDesktop) return;
    if (searchRootObserver) { searchRootObserver.disconnect(); searchRootObserver = null; }
    hiddenApp.forEach(function (el) { el.removeAttribute('inert'); });
    hiddenApp = [];
    hiddenAppDesktop = desktop;
    var root = document.getElementById('root');
    if (!root) return;
    function hide(el) {
      if (!el.hasAttribute('inert')) {
        el.setAttribute('inert', '');
        hiddenApp.push(el);
      }
    }
    var link = desktop && root.querySelector('aside > nav .alix-app-navlink');
    var rail = link && link.closest('aside');
    if (!rail) {
      hide(root);
      if (desktop && typeof MutationObserver === 'function') {
        searchRootObserver = new MutationObserver(function () {
          if (!root.querySelector('aside > nav .alix-app-navlink')) return;
          hiddenAppDesktop = null;
          syncHiddenApp();
        });
        searchRootObserver.observe(root, { childList: true, subtree: true });
      }
      return;
    }
    for (var child = rail; child && child !== root; child = child.parentElement) {
      Array.prototype.forEach.call(child.parentElement.children, function (sibling) {
        if (sibling !== child) hide(sibling);
      });
    }
  }

  function create() {
    if (page) return;
    state.query = readQueryFromUrl();
    state.accounts = [];
    var stale = document.getElementById('alix-search-page');
    if (stale) stale.remove();
    page = document.createElement('div');
    page.id = 'alix-search-page';
    page.innerHTML =
      '<div class="asp-top">' +
        '<div class="asp-head">' +
          '<div class="asp-bar">' + ICON_SEARCH +
            '<input class="asp-input" type="search" placeholder="Search ALIX" autocomplete="off" autocapitalize="none" aria-label="Search ALIX">' +
            '<button class="asp-clear" type="button" aria-label="Clear search">' + ICON_X + '</button>' +
          '</div>' +
          '<a class="asp-saved" href="/saved" aria-label="Saved">' + ICON_SAVE + '</a>' +
        '</div>' +
        '<div class="asp-chips" role="tablist"></div>' +
      '</div>' +
      '<div class="asp-accounts" style="display:none"></div>' +
      '<div class="asp-meta" style="display:none"></div>' +
      '<div class="asp-grid"></div>' +
      '<div class="asp-empty" role="status" aria-live="polite"></div>';

    grid = page.querySelector('.asp-grid');
    empty = page.querySelector('.asp-empty');
    accountsEl = page.querySelector('.asp-accounts');
    metaEl = page.querySelector('.asp-meta');
    inputEl = page.querySelector('.asp-input');
    var chips = page.querySelector('.asp-chips');
    var clear = page.querySelector('.asp-clear');

    CATEGORIES.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'asp-chip' + (cat.key === state.cat ? ' on' : '');
      btn.textContent = cat.label;
      btn.dataset.cat = cat.key;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', cat.key === state.cat ? 'true' : 'false');
      btn.addEventListener('click', function () {
        state.cat = cat.key;
        Array.prototype.forEach.call(chips.children, function (el) {
          var on = el.dataset.cat === cat.key;
          el.classList.toggle('on', on);
          el.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        render();
      });
      chips.appendChild(btn);
    });

    inputEl.value = state.query;
    inputEl.addEventListener('input', function () {
      state.query = inputEl.value.trim();
      clear.classList.toggle('on', !!inputEl.value);
      try {
        var next = '/search' + (state.query ? '?q=' + encodeURIComponent(state.query) : '');
        if (location.pathname.replace(/\/+$/, '') === '/search' && location.pathname + location.search !== next) {
          history.replaceState(history.state, '', next);
        }
      } catch (e) {}
      render();
      scheduleAccounts();
    });
    clear.addEventListener('click', function () {
      inputEl.value = '';
      state.query = '';
      clear.classList.remove('on');
      inputEl.focus();
      try { history.replaceState(history.state, '', '/search'); } catch (e) {}
      render();
      scheduleAccounts();
    });

    document.body.appendChild(page);
    syncHiddenApp();
    document.documentElement.classList.add('alix-search-open');

    if (state.loaded) render();
    else load();
    scheduleAccounts();
  }

  function destroy() {
    if (!page) return;
    var el = page;
    if (observer) { observer.disconnect(); observer = null; }
    clearTimeout(accountTimer);
    searchSeq += 1;
    hiddenApp.forEach(function (el) { el.removeAttribute('inert'); });
    hiddenApp = [];
    hiddenAppDesktop = null;
    if (searchRootObserver) { searchRootObserver.disconnect(); searchRootObserver = null; }
    tileCache.clear();
    page = null;
    grid = null;
    empty = null;
    accountsEl = null;
    metaEl = null;
    inputEl = null;
    document.documentElement.classList.remove('alix-search-open');
    el.remove();
  }

  function sync() {
    if (isSearch()) {
      if (page) syncQueryFromUrl();
      else create();
    } else destroy();
  }

  // Route changes are event driven; a 350ms polling loop kept rebuilding the
  // overlay underneath the router and made navigation feel unstable.
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      sync();
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(sync, 0); });
  window.addEventListener('resize', syncHiddenApp);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync);
  else sync();
})();
