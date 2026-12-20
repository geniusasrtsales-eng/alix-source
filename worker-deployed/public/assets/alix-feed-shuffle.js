/* ALIX feed ranker: unseen-first shuffle with affinity mixing for /api/posts/feed.
   Intercepts the feed response so the React app renders our order without a rebuild.
   As the user scrolls, every page is reshuffled and mixed: fresh posts lead, with
   posts from creators the user interacts with woven in. Already-served posts are
   kept as a recycled tail, never repeated within a session. */
(function () {
  'use strict';

  var KEY = 'alix.feed.seen';
  var AFF_KEY = 'alix.feed.affinity';
  var MAX = 1500;
  var DWELL_MS = 6000;

  function readSeen() {
    var map = {};
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(raw)) {
        raw.forEach(function (id) {
          if (typeof id === 'string' && id) map[id] = 1;
        });
      }
    } catch (err) {}
    return map;
  }

  function readAffinity() {
    try {
      var raw = JSON.parse(localStorage.getItem(AFF_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (err) {
      return {};
    }
  }

  var seen = readSeen();
  var affinity = readAffinity();
  var servedThisSession = {};
  // Cards render in this exact order; the comment sheet maps each card back to
  // its post id through this list.
  window.AlixFeed = window.AlixFeed || { items: [] };

  function persist() {
    try {
      var ids = Object.keys(seen);
      if (ids.length > MAX) {
        ids = ids.slice(-MAX);
        seen = {};
        ids.forEach(function (id) { seen[id] = 1; });
      }
      localStorage.setItem(KEY, JSON.stringify(ids));
    } catch (err) {}
  }

  function persistAffinity() {
    try {
      var keys = Object.keys(affinity);
      if (keys.length > 300) {
        keys.sort(function (a, b) { return (affinity[b] || 0) - (affinity[a] || 0); });
        var trimmed = {};
        keys.slice(0, 300).forEach(function (k) { trimmed[k] = affinity[k]; });
        affinity = trimmed;
      }
      localStorage.setItem(AFF_KEY, JSON.stringify(affinity));
    } catch (err) {}
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  function idOf(item) {
    return item && (item.id || item.postId || item.post_id) || null;
  }

  function authorOf(item) {
    var a = (item && (item.author || item.user || item.creator)) || {};
    return a.username || a.handle || a.id || null;
  }

  function rank(items) {
    var fresh = [];
    var old = [];
    items.forEach(function (item) {
      var id = idOf(item);
      if (!id) { fresh.push(item); return; }
      if (servedThisSession[id]) return; // never repeat within a session
      servedThisSession[id] = 1;
      (seen[id] ? old : fresh).push(item);
    });

    fresh = shuffle(fresh);
    // Old posts: creators the user likes bubble up, but stay shuffled so the
    // recycled tail still feels new.
    old.sort(function (a, b) {
      var sa = (affinity[authorOf(a)] || 0) + Math.random() * 2;
      var sb = (affinity[authorOf(b)] || 0) + Math.random() * 2;
      return sb - sa;
    });

    var out = [];
    var oi = 0;
    fresh.forEach(function (item, index) {
      out.push(item);
      // Weave one affinity/old post in after every four fresh ones.
      if ((index + 1) % 4 === 0 && oi < old.length) out.push(old[oi++]);
    });
    while (oi < old.length) out.push(old[oi++]);
    return out;
  }

  function markAll(items) {
    var changed = false;
    items.forEach(function (item) {
      var id = idOf(item);
      if (id && !seen[id]) {
        seen[id] = 1;
        changed = true;
      }
    });
    if (changed) persist();
  }

  function respondWith(payload, original) {
    return new Response(JSON.stringify(payload), {
      status: original.status,
      statusText: original.statusText,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  var nativeFetch = window.fetch;
  if (typeof nativeFetch !== 'function') return;

  window.fetch = function (input, init) {
    var url = '';
    try {
      url = typeof input === 'string' ? input : (input && input.url) || '';
    } catch (err) {}
    var pending = nativeFetch.apply(this, arguments);
    if (!/\/api\/posts\/feed(\?|$)/.test(url)) return pending;
    if (/mode=chronological/.test(url)) return pending;

    return pending.then(function (res) {
      if (!res || !res.ok) return res;
      return res.clone().json().then(function (data) {
        var list = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : null);
        if (!list || list.length < 2) return res;

        var ordered = rank(list);
        if (!ordered.length) return res;
        // A fresh first page replaces the card list; later pages append to it.
        if (!/[?&](cursor|offset|page|before)=/.test(url)) window.AlixFeed.items = [];
        window.AlixFeed.items = window.AlixFeed.items.concat(ordered);
        if (document.visibilityState === 'visible') {
          // Once the page has sat in front of the viewer for a while, treat it as seen
          // so the next visit surfaces genuinely new posts instead of reshuffling these.
          setTimeout(function () {
            if (document.visibilityState === 'visible') markAll(list);
          }, DWELL_MS);
        }

        if (Array.isArray(data)) return respondWith(ordered, res);
        data.items = ordered;
        return respondWith(data, res);
      }).catch(function () {
        return res;
      });
    });
  };

  /* Likes and comments teach the ranker which creators to weave back in. */
  function rememberAuthor(card, weight) {
    if (!card) return;
    var link = card.querySelector('a[href^="/u/"]');
    var handle = link ? (link.textContent || '').trim() : '';
    if (!handle) return;
    affinity[handle] = (affinity[handle] || 0) + weight;
    persistAffinity();
  }

  document.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('.alix-feed-card') : null;
    if (!target) return;
    var btn = event.target.closest('button');
    if (!btn) return;
    var label = (btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '');
    if (!/like|comment/i.test(label)) return;
    rememberAuthor(target, /like/i.test(label) ? 2 : 3);
  }, true);
})();
