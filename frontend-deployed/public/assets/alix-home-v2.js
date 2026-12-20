/* ALIX homepage polish — matches the Instagram-style Figma feed.
 *
 * Kept as a progressive enhancement over the bundled app so every existing
 * route, modal and API call keeps working. Only the home header, story labels,
 * entrance motion and the profile route marker are touched.
 */
(function () {
  'use strict';
  if (window.AlixHomeV2) return;

  var VERSION = '1';
  var CAMERA_SVG =
    '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4.5 7.5h2.2l1.5-2.2h7.6l1.5 2.2h2.2a1 1 0 0 1 1 1v9.2a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1Z"/>' +
    '<circle cx="12" cy="12.6" r="3.4"/></svg>';

  function isHome() {
    return location.pathname === '/' || location.pathname === '';
  }

  function enhanceHeader() {
    var header = document.querySelector('.alix-home-header');
    if (!header) return;
    var wordmark = header.querySelector('.alix-topbar-wordmark');
    if (wordmark && wordmark.textContent.trim() !== 'Alix') {
      wordmark.textContent = 'Alix';
    }
  }

  function enhanceStories() {
    var first = document.querySelector('.alix-stories-track .alix-story-item');
    if (!first) return;
    var labels = first.querySelectorAll('span');
    for (var i = labels.length - 1; i >= 0; i -= 1) {
      var node = labels[i];
      if (node.children.length) continue;
      if (/^add story$/i.test(node.textContent.trim())) {
        node.textContent = 'Your Story';
        break;
      }
    }
  }

  /* Entrance motion: cards rise in as they reach the viewport. */
  var revealObserver = null;
  function ensureReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          if (el.classList.contains('alix-motion-in')) return;
          el.classList.add('alix-motion-in');
          revealObserver.unobserve(el);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    }
    var cards = document.querySelectorAll('.alix-home-posts .alix-feed-card:not(.alix-motion-watch)');
    Array.prototype.forEach.call(cards, function (card, index) {
      card.classList.add('alix-motion-watch');
      card.style.animationDelay = Math.min(index, 3) * 55 + 'ms';
      revealObserver.observe(card);
    });
  }

  /* Small tactile feedback on the feed action row. */
  function bindTapFeedback() {
    if (document.documentElement.dataset.alixTap === '1') return;
    document.documentElement.dataset.alixTap = '1';
    document.addEventListener('pointerdown', function (event) {
      var btn = event.target && event.target.closest
        ? event.target.closest('.alix-post-actions > *')
        : null;
      if (!btn) return;
      btn.classList.remove('alix-like-pop');
      void btn.offsetWidth;
      btn.classList.add('alix-like-pop');
      setTimeout(function () { btn.classList.remove('alix-like-pop'); }, 460);
    }, { passive: true });
  }

  /* Feed header follows the scroll direction: slide away while reading down,
     return as soon as the feed is pulled back up. */
  var lastScrollY = 0;
  var scrollTick = false;

  function scrollRoot() {
    return document.scrollingElement || document.documentElement;
  }

  function setHeaderHidden(hidden) {
    var html = document.documentElement;
    if (hidden === html.classList.contains('alix-header-hidden')) return;
    html.classList.toggle('alix-header-hidden', hidden);
  }

  function scrollTopFrom(event) {
    var target = event.target;
    if (!target || target === document || target === document.documentElement || target === document.body) {
      return Math.max(0, scrollRoot().scrollTop || window.scrollY || 0);
    }
    // The app sometimes scrolls a wrapper rather than the window; accept any
    // vertically scrollable element and ignore horizontal rails.
    if (target.nodeType === 1 && target.scrollHeight > target.clientHeight + 4) {
      return Math.max(0, target.scrollTop || 0);
    }
    return -1;
  }

  function onFeedScroll(event) {
    if (scrollTick) return;
    var top = scrollTopFrom(event);
    if (top < 0) return;
    scrollTick = true;
    requestAnimationFrame(function () {
      scrollTick = false;
      if (!isHome()) { setHeaderHidden(false); return; }
      var y = top;
      var delta = y - lastScrollY;
      if (y <= 40) setHeaderHidden(false);
      else if (delta > 4) setHeaderHidden(true);
      else if (delta < -4) setHeaderHidden(false);
      lastScrollY = y;
    });
  }
  window.addEventListener('scroll', onFeedScroll, { passive: true, capture: true });

  function markRoute() {
    var html = document.documentElement;
    var path = location.pathname;
    // The camera shortcut is deliberately gone (home and notifications).
    document.querySelectorAll('.alix-figma-cam').forEach(function (node) { node.remove(); });
    html.classList.toggle('alix-on-profile', /^\/(u|profile)\//.test(path));

    if (isHome()) {
      lastScrollY = Math.max(0, scrollRoot().scrollTop || window.scrollY || 0);
      if (lastScrollY <= 40) setHeaderHidden(false);
      enhanceHeader();
      enhanceStories();
      ensureReveal();
    } else {
      setHeaderHidden(false);
    }
  }

  var refreshTimer = null;
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () {
      markRoute();
      bindTapFeedback();
    }, 60);
  }

  // Follow the SPA's history changes without disturbing them.
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      scheduleRefresh();
      return result;
    };
  });
  window.addEventListener('popstate', scheduleRefresh);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleRefresh);
  } else {
    scheduleRefresh();
  }

  // Feed posts are rendered asynchronously by React; watch for them.
  if ('MutationObserver' in window) {
    var pending = false;
    var observer = new MutationObserver(function () {
      if (pending || !isHome()) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        enhanceHeader();
        enhanceStories();
        ensureReveal();
      });
    });
    document.addEventListener('DOMContentLoaded', function () {
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  window.AlixHomeV2 = { version: VERSION, refresh: scheduleRefresh };
})();
