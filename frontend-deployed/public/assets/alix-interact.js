/**
 * ALIX interaction layer.
 *
 * Four behaviours that the bundled UI does not provide, all independent of the
 * React tree so they cannot fight it:
 *
 *   1. Scroll memory. Back/forward (browser, Android and gesture) return to
 *      where the user was; a forward navigation starts at the top.
 *   2. Re-tapping the tab you are already on scrolls that screen to the top.
 *   3. A light haptic tick on a real tap (Android; never while scrolling) and
 *      a guard against submitting the same form twice.
 *   4. Media fade-in for images that are not cached yet, so a loading feed
 *      never shows white boxes.
 */
(function () {
  'use strict';
  if (window.__alixInteract) return;
  window.__alixInteract = true;

  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  var coarse = false;
  try {
    coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  } catch (e) {}

  function scrollRoot() {
    return document.scrollingElement || document.documentElement;
  }

  function scrollTop() {
    var root = scrollRoot();
    return Math.max(0, Math.round((root && root.scrollTop) || window.pageYOffset || 0));
  }

  /* -------------------------------------------------------- scroll memory */

  var KEY = 'alix.scroll.v1';
  var store = {};
  var currentKey = location.pathname + location.search;
  var pending = null;
  var pendingToken = 0;

  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || '{}');
    if (saved && typeof saved === 'object') store = saved;
  } catch (e) {}

  function persist() {
    try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  }

  var saveTick = null;
  function saveSoon() {
    if (saveTick) return;
    saveTick = setTimeout(function () {
      saveTick = null;
      saveCurrent();
    }, 160);
  }

  function saveCurrent() {
    if (pending !== null) return; // a restore is still running; keep the target
    store[currentKey] = scrollTop();
    var keys = Object.keys(store);
    if (keys.length > 24) {
      // Drop the oldest entries; a session rarely revisits more than this.
      keys.slice(0, keys.length - 24).forEach(function (k) { delete store[k]; });
    }
    persist();
  }

  function cancelRestore() {
    pending = null;
    pendingToken += 1;
  }

  function restore(target) {
    pending = target;
    var token = ++pendingToken;
    var started = Date.now();
    function step() {
      if (token !== pendingToken) return;
      if (target <= 0) {
        window.scrollTo(0, 0);
        pending = null;
        return;
      }
      var root = scrollRoot();
      var room = (root ? root.scrollHeight : 0) - window.innerHeight;
      if (room >= target || Date.now() - started > 1600) {
        window.scrollTo(0, Math.min(target, Math.max(0, room)));
        pending = null;
        return;
      }
      setTimeout(step, 48);
    }
    setTimeout(step, 16);
  }

  function navigate(isPop) {
    var next = location.pathname + location.search;
    if (next === currentKey) return;
    if (isPop) {
      // The DOM still shows the page being left, so this save is the old page.
      store[currentKey] = scrollTop();
      persist();
    } else {
      saveCurrent();
    }
    currentKey = next;
    restore(isPop ? Number(store[next] || 0) : 0);
  }

  // Manual restoration: the app is a single document, so the browser's own
  // restore would run before the new screen exists.
  try { history.scrollRestoration = 'manual'; } catch (e) {}

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      navigate(false);
      return result;
    };
  });
  window.addEventListener('popstate', function () { navigate(true); }, true);

  window.addEventListener('scroll', saveSoon, { passive: true });
  window.addEventListener('pagehide', saveCurrent);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) saveCurrent();
    else if (pending === null) currentKey = location.pathname + location.search;
  });
  // Any deliberate gesture during a restore means the user took over.
  ['wheel', 'touchstart', 'keydown'].forEach(function (name) {
    window.addEventListener(name, cancelRestore, { passive: true });
  });

  /* --------------------------------------------- re-tap active tab to top */

  document.addEventListener('click', function (event) {
    var target = event.target;
    var anchor = target && target.closest ? target.closest('#alix-tabbar a[href]') : null;
    if (!anchor) return;
    var url;
    try { url = new URL(anchor.href, location.href); } catch (e) { return; }
    var here = location.pathname + location.search;
    if (url.pathname + url.search !== here) return;
    cancelRestore();
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, true);

  /* -------------------------------------------------------------- haptics */

  var haptics = true;
  try {
    haptics = localStorage.getItem('alix.haptics') !== '0';
  } catch (e) {}

  function buzz(ms) {
    if (!haptics || !coarse) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  var lastBuzz = 0;
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var el = target.closest('button, [role="button"], a[href], #alix-tabbar .atb-item');
    if (!el) return;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    var now = Date.now();
    if (now - lastBuzz < 90) return;
    lastBuzz = now;
    buzz(5);
  }, true);

  /* --------------------------------------------------- duplicate submits */

  var lastSubmit = new WeakMap();

  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || form.nodeType !== 1) return;
    var now = Date.now();
    var last = lastSubmit.get(form) || 0;
    if (now - last < 900 && !form.hasAttribute('data-ax-resubmit')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    lastSubmit.set(form, now);
  }, true);

  /* ----------------------------------------------------------- image fade */

  function prepImage(img) {
    if (img.dataset.axFade) return;
    img.dataset.axFade = '1';
    if (img.complete) return;
    img.classList.add('ax-img-pending');
    var done = function () {
      img.classList.remove('ax-img-pending');
      img.classList.add('ax-img-in');
      setTimeout(function () { img.classList.remove('ax-img-in'); }, 300);
    };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', function () {
      img.classList.remove('ax-img-pending');
    }, { once: true });
    // A stalled image must not stay invisible forever.
    setTimeout(done, 5000);
  }

  function prepImages(scope) {
    var list = (scope || document).querySelectorAll('main img');
    for (var i = 0; i < list.length; i += 1) prepImage(list[i]);
  }

  var imgQueued = false;
  function queueImages(scope) {
    if (imgQueued) return;
    imgQueued = true;
    requestAnimationFrame(function () {
      imgQueued = false;
      prepImages(scope);
    });
  }

  function watchImages() {
    if (!('MutationObserver' in window)) return;
    var observer = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i += 1) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j += 1) {
          var node = added[j];
          if (node.nodeType !== 1) continue;
          if ((node.tagName === 'IMG' && node.closest('main')) ||
              (node.querySelector && node.querySelector('main img'))) {
            queueImages();
            return;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function boot() {
    prepImages();
    watchImages();
    window.addEventListener('popstate', function () { queueImages(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
