/**
 * ALIX UI patch — full-screen surfaces.
 *
 * The app bundle is minified, so this patch works from behaviour rather than
 * class names: it watches the route, finds the fixed bottom navigation by its
 * geometry, and hides it on screens that own the whole viewport. Settings gets
 * a fixed back arrow in the top-left, since the nav it used for navigation is
 * no longer there.
 *
 * Loaded after the bundle in index.html. Idempotent: safe under repeated
 * client-side route changes.
 */
(function () {
  'use strict';
  if (window.AlixUI) return;

  var STYLE_ID = 'alix-ui-patch-style';
  var BACK_ID = 'alix-ui-back';

  var css = [
    /* Surfaces that take the full screen: no bottom bar, no reserved space. */
    'html.alix-surface-full { --alix-nav-hidden: 1; }',
    'html.alix-surface-full .alix-bottom-nav { display: none !important; }',
    /* Content that would otherwise sit behind the hidden bar can reclaim it. */
    'html.alix-surface-full .alix-nav-pad { padding-bottom: 0 !important; }',

    /* The app shell asks for this spacer with a Tailwind arbitrary class that
       is missing from the built bundle, so the last feed card ended up behind
       the fixed bar. Add the reserved space explicitly on mobile only. */
    '@media (max-width: 767px) {',
    '  #root > .min-h-full { padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)); }',
    '  html.alix-immersive #root > .min-h-full,',
    '  html.alix-surface-full #root > .min-h-full { padding-bottom: 0; }',
    '}',

    /* Settings back arrow. */
    '#' + BACK_ID + ' {',
    '  position: fixed; top: calc(env(safe-area-inset-top, 0px) + 10px); left: 10px;',
    '  z-index: 60; display: inline-flex; align-items: center; justify-content: center;',
    '  width: 40px; height: 40px; border-radius: 999px; cursor: pointer;',
    '  border: 1px solid rgba(148,163,184,.35);',
    '  background: rgba(16,27,53,.72); color: #e2e8f0;',
    '  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);',
    '  transition: transform .15s ease, background .15s ease;',
    '}',
    '#' + BACK_ID + ':active { transform: scale(.94); }',
    '#' + BACK_ID + ' svg { width: 20px; height: 20px; }',

    /* Moving between page sections: the new screen slides in from the right. */
    '@keyframes alix-page-in {',
    '  from { opacity: .4; transform: translateX(28px); }',
    '  to { opacity: 1; transform: none; }',
    '}',
    '.alix-page-in { animation: alix-page-in .26s cubic-bezier(.22,1,.36,1); }',
    '@media (prefers-reduced-motion: reduce) { .alix-page-in { animation: none; } }',
  ].join('\n');

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  var taggedNav = null;

  /** Tags the fixed bottom bar without relying on the bundle's class names. */
  function tagBottomNav() {
    // This runs on every rAF-throttled mutation. Once the bar is found there is
    // nothing to do until React replaces it, so skip the full-document scan.
    if (taggedNav && document.body.contains(taggedNav)) return;
    var vh = window.innerHeight;
    var vw = window.innerWidth;
    var candidates = document.querySelectorAll('nav, div, footer');
    for (var i = 0; i < candidates.length; i += 1) {
      var el = candidates[i];
      if (el.id === BACK_ID || el.id === 'alix-tabbar') continue;
      var rect = el.getBoundingClientRect();
      if (rect.height < 40 || rect.height > 120) continue;
      if (rect.width < vw * 0.6) continue;
      var style = getComputedStyle(el);
      if (style.position !== 'fixed' && style.position !== 'sticky') continue;
      if (vh - rect.bottom > 24) continue; // not anchored to the bottom edge
      if (el.querySelectorAll('a, button, [role="button"], [role="link"]').length < 3) continue;
      el.classList.add('alix-bottom-nav');
      taggedNav = el;
      return;
    }
  }

  function ensureBackArrow(visible) {
    var existing = document.getElementById(BACK_ID);
    if (!visible) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var button = document.createElement('button');
    button.id = BACK_ID;
    button.type = 'button';
    button.setAttribute('aria-label', 'Go back');
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
    button.addEventListener('click', function () {
      if (history.length > 1) history.back();
      else location.assign('/');
    });
    document.body.appendChild(button);
  }

  function isSettings(path) {
    return /^\/settings(\/|$)/.test(path);
  }
  /**
   * Messages: the conversation list keeps the bottom nav (it is a tab root),
   * but an open conversation owns the screen — composer needs the space and
   * the nav would sit under the keyboard.
   */
  function isOpenConversation(path) {
    return /^\/messages\/[^/]+/.test(path);
  }
  function isFullScreen(path) {
    return isOpenConversation(path) || isSettings(path);
  }

  /** Top-level path segment: transitions play only when it changes. */
  function pageSection() {
    var parts = location.pathname.split('/');
    return '/' + (parts[1] || '');
  }

  var lastSection = null;

  function playPageTransition() {
    // Page switches are instant: no entry animation, no animationend listener.
    return;
    // Only animate a real content container. Animating #root would turn it
    // into the containing block for the fixed bottom nav, which then scrolls
    // away with the feed.
    var target = document.querySelector('main');
    if (!target) return;
    // A transform on an ancestor also breaks fixed children, so skip when the
    // nav lives inside the content area.
    if (target.querySelector('.alix-bottom-nav')) return;

    target.classList.remove('alix-page-in');
    // Force a reflow so re-adding the class restarts the animation.
    void target.offsetWidth;
    target.classList.add('alix-page-in');
    // Drop the class afterwards: leaving it there would keep a transform
    // containing block alive and unpin any fixed elements on the page.
    target.addEventListener('animationend', function done() {
      target.classList.remove('alix-page-in');
      target.removeEventListener('animationend', done);
    });
  }

  function apply() {
    injectStyle();
    tagBottomNav();

    var section = pageSection();
    if (lastSection !== null && section !== lastSection) playPageTransition();
    lastSection = section;

    var full = isFullScreen(location.pathname);
    document.documentElement.classList.toggle('alix-surface-full', full);
    ensureBackArrow(isSettings(location.pathname));
  }

  // SPA navigation: patch history once, then react to every change.
  ['pushState', 'replaceState'].forEach(function (method) {
    var original = history[method];
    history[method] = function () {
      var result = original.apply(this, arguments);
      setTimeout(apply, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(apply, 0); });
  window.addEventListener('resize', function () { setTimeout(apply, 120); });

  var observer = new MutationObserver(function () {
    if (observer._queued) return;
    observer._queued = true;
    requestAnimationFrame(function () {
      observer._queued = false;
      apply();
    });
  });

  function start() {
    apply();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.AlixUI = { apply: apply };
})();

/**
 * Feed mute safety net: keep the physical <video muted> in sync with the
 * button, in case a browser ignores a prop-only change while playing.
 * The button's own React handler still updates global mute state + icon.
 */
(function () {
  'use strict';
  if (window.__alixMuteNet) return;
  window.__alixMuteNet = true;
  document.addEventListener(
    'click',
    function (event) {
      var btn =
        event.target &&
        event.target.closest &&
        event.target.closest(
          'button[aria-label="Unmute video"],button[aria-label="Mute video"],button[aria-label="Mute reel"],button[aria-label="Unmute reel"],button.alix-player-mute'
        );
      if (!btn) return;
      // Feed controls share one sound preference; update the media elements
      // directly as well as the React state without changing playback or scroll.
      var isFeedControl = btn.classList.contains('alix-player-mute');
      var scope = isFeedControl ? document : (btn.closest('.alix-feed-media') || btn.closest('article') || document);
      var willUnmute = /^Unmute/.test(btn.getAttribute('aria-label') || '');
      var videos = scope.querySelectorAll(isFeedControl ? '.alix-feed-player video' : 'video');
      for (var i = 0; i < videos.length; i += 1) {
        videos[i].muted = !willUnmute;
      }
    },
    true
  );
})();

/* Only one video may play at a time (reels, feed, stories, previews). */
(function () {
  if (window.__alixSingleVideo) return;
  window.__alixSingleVideo = true;
  document.addEventListener(
    'play',
    function (event) {
      var el = event.target;
      if (!el || el.tagName !== 'VIDEO') return;
      // A hidden native reel must never pause the visible reels player.
      if (el.closest && (el.closest('[data-axr-hidden]') || (document.querySelector('.axr-root') && el.closest('.alix-reels-scroll')))) {
        try { el.pause(); } catch (e) {}
        return;
      }
      if (el.closest && el.closest('.axcall-layer')) return;
      var all = document.querySelectorAll('video');
      for (var i = 0; i < all.length; i += 1) {
        var video = all[i];
        if (video === el || video.paused) continue;
        if (video.closest && video.closest('.axcall-layer')) continue;
        try { video.pause(); } catch (e) {}
      }
    },
    true
  );
})();

/* Admin studio: make the email composer discoverable. */
(function () {
  function addLink() {
    var existing = document.getElementById('alix-admin-email-link');
    if (!/^\/admin\/?$/.test(location.pathname)) {
      // Leaving the admin studio must not leave the button floating over the
      // settings list or the feed.
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var base = [
      'position:fixed', 'right:18px', 'z-index:60',
      'display:inline-flex', 'align-items:center', 'gap:8px',
      'color:#fff', 'font:700 14px/1 -apple-system,Segoe UI,Roboto,Arial,sans-serif',
      'padding:12px 18px', 'border-radius:999px', 'text-decoration:none',
      'box-shadow:0 10px 24px rgba(0,0,0,.25)'
    ];
    var a = document.createElement('a');
    a.id = 'alix-admin-email-link';
    a.href = '/admin/email/';
    a.textContent = '✉  Email users';
    a.style.cssText = base.concat([
      'bottom:18px', 'background:#00a878'
    ]).join(';');
    document.body.appendChild(a);
  }
  document.addEventListener('DOMContentLoaded', addLink);
  window.addEventListener('popstate', function () { setTimeout(addLink, 200); });
  setInterval(addLink, 1500);
})();

/* Hide the app navigation on the full-screen Reels page. */
(function () {
  function sync() {
    var onReels = /^\/reels(\/|$)/.test(location.pathname);
    document.documentElement.classList.toggle('alix-reels-mode', onReels);
  }
  window.addEventListener('popstate', function () { setTimeout(sync, 150); });
  setInterval(sync, 1000);
  sync();
})();

/* Immersive chrome: search, a single chat, and profiles hide the nav and get a back arrow. */
(function () {
  function routeState() {
    var p = location.pathname;
    var isReels = /^\/reels(\/|$)/.test(p);
    var isSearch = /^\/search(\/|$)/.test(p);
    var isChat = /^\/messages\/[^/]+/.test(p);
    var isMessagesTab = /^\/messages\/?$/.test(p);
    var isProfile = /^\/u\/[^/]+/.test(p);
    return {
      immersive: isReels || isSearch || isMessagesTab || isProfile,
      back: isSearch || isChat || isMessagesTab || isProfile,
      parent: isChat ? '/messages' : '/',
    };
  }

  function sync() {
    if (document.hidden) return;
    var state = routeState();
    document.documentElement.classList.toggle('alix-immersive', state.immersive);
    document.documentElement.classList.toggle('alix-reels-mode', /^\/reels(\/|$)/.test(location.pathname));

    var existing = document.getElementById('alix-back-arrow');
    if (!state.back) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;

    var btn = document.createElement('button');
    btn.id = 'alix-back-arrow';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Back');
    btn.innerHTML = '&#8592;';
    btn.addEventListener('click', function () {
      if (window.history.length > 1) window.history.back();
      else window.location.assign(state.parent);
    });
    document.body.appendChild(btn);
  }

  window.addEventListener('popstate', function () { setTimeout(sync, 120); });
  setInterval(sync, 900);
  sync();
})();

/* Reels: newest first. The home feed is ranked by alix-feed-shuffle.js. */
(function () {
  var nativeFetch = window.fetch;
  if (typeof nativeFetch !== 'function' || window.__alixFeedSort) return;
  window.__alixFeedSort = true;

  function sortPayload(data) {
    var list = data && (data.items || data.posts || data.reels);
    if (!Array.isArray(list) || list.length < 2) return data;
    list.sort(function (a, b) {
      return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
    });
    return data;
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    // The home feed keeps its shuffled order (see alix-feed-shuffle.js); only
    // reels are sorted here so the feed/card order stays in sync with it.
    var isFeed = /\/api\/reels(\?|$)/.test(url) && (!init || !init.method || String(init.method).toUpperCase() === 'GET');
    // The Home endpoint already returns a stable rotated order and cursor.
    if (!isFeed || /[?&]mode=home_rotating(?:&|$)/.test(url)) return nativeFetch.apply(this, arguments);
    return nativeFetch.apply(this, arguments).then(function (res) {
      if (!res.ok) return res;
      return res.clone().json().then(function (data) {
        var sorted = sortPayload(data);
        return new Response(JSON.stringify(sorted), {
          status: res.status,
          statusText: res.statusText,
          headers: res.headers,
        });
      }).catch(function () { return res; });
    });
  };
})();

/* Text-only posts get a readable, designed treatment. */
(function () {
  function tag() {
    // Backgrounded WebViews keep timers alive; scanning an invisible DOM is
    // wasted work. The next visible mutation or interval pass catches up.
    if (document.hidden) return;
    var cards = document.querySelectorAll('.alix-feed-card');
    for (var i = 0; i < cards.length; i += 1) {
      var card = cards[i];
      if (card.dataset.alixTagged === '1') continue;
      card.dataset.alixTagged = '1';
      var header = card.querySelector('header');
      var images = Array.prototype.filter.call(card.querySelectorAll('img'), function (img) {
        return !header || !header.contains(img);
      });
      var hasMedia = Boolean(card.querySelector('.alix-feed-media')) || images.length > 0;
      var hasVideo = Boolean(card.querySelector('video'));
      if (!hasMedia && !hasVideo) card.classList.add('alix-text-post');
    }
  }
  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; tag(); }, 400);
  }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', tag);
  setInterval(tag, 2000);
})();

/* Every video gets a first-frame poster before it plays. */
(function () {
  if (window.__alixPosters) return;
  window.__alixPosters = true;

  var cache = {};
  var cacheOrder = [];
  var CACHE_MAX = 60;

  function remember(src, url) {
    cache[src] = url;
    cacheOrder.push(src);
    while (cacheOrder.length > CACHE_MAX) {
      var old = cacheOrder.shift();
      if (old !== src) delete cache[old];
    }
  }

  function posterFor(src, done) {
    if (cache[src]) return done(cache[src]);
    var probe = document.createElement('video');
    probe.muted = true;
    probe.playsInline = true;
    probe.preload = 'auto';
    probe.crossOrigin = 'anonymous';
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      try {
        var width = probe.videoWidth || 320;
        var height = probe.videoHeight || 240;
        var canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(probe, 0, 0, width, height);
        var url = canvas.toDataURL('image/jpeg', 0.72);
        remember(src, url);
        done(url);
      } catch (e) {
        remember(src, null);
        done(null);
      }
      probe.removeAttribute('src');
      probe.load();
    }

    probe.onloadeddata = function () {
      try {
        probe.currentTime = Math.min(0.2, (probe.duration || 1) / 10);
      } catch (e) {
        finish();
      }
    };
    probe.onseeked = finish;
    probe.onerror = function () { done(null); };
    setTimeout(finish, 5000);
    probe.src = src;
  }

  function apply(video) {
    if (document.hidden) return;
    if (!video || video.dataset.alixPoster === '1' || video.getAttribute('poster')) return;
    // Feed and reel players already use AlixThumbs; its hidden decoding videos
    // must not trigger a second unrestricted video download.
    if (video.getAttribute('aria-hidden') === 'true' || (window.AlixThumbs && video.closest('.alix-feed-player, .alix-reel, .axr-root'))) return;
    var rect = video.getBoundingClientRect();
    if (rect.bottom < -200 || rect.top > window.innerHeight * 1.8) return;
    var src = video.currentSrc || video.getAttribute('src');
    if (!src && video.querySelector('source')) src = video.querySelector('source').src || video.querySelector('source').getAttribute('src');
    if (!src || src.indexOf('blob:') === 0) return;
    video.dataset.alixPoster = '1';
    posterFor(src, function (url) {
      if (url) video.setAttribute('poster', url);
    });
  }

  function scan() {
    if (document.hidden) return;
    var videos = document.querySelectorAll('video');
    for (var i = 0; i < videos.length; i += 1) apply(videos[i]);
  }

  // A chat refresh or feed render can add hundreds of nodes at once.
  // Coalesce those mutations so they schedule one video scan per burst.
  var posterScanPending = false;
  function schedulePosterScan() {
    if (posterScanPending) return;
    posterScanPending = true;
    setTimeout(function () {
      posterScanPending = false;
      scan();
    }, 300);
  }
  new MutationObserver(schedulePosterScan).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  document.addEventListener('DOMContentLoaded', scan);
  setInterval(scan, 1500);
})();

/* Force-hide scrollbars even when the app injects its own scrollbar styles. */
(function () {
  if (document.getElementById('alix-hide-scrollbars')) return;
  var style = document.createElement('style');
  style.id = 'alix-hide-scrollbars';
  style.textContent =
    'html,body,*{scrollbar-width:none!important;-ms-overflow-style:none!important}' +
    '*::-webkit-scrollbar{width:0!important;height:0!important;display:none!important;background:transparent!important}' +
    '*::-webkit-scrollbar-thumb,*::-webkit-scrollbar-track,*::-webkit-scrollbar-corner{display:none!important;background:transparent!important}';
  document.documentElement.appendChild(style);
})();
