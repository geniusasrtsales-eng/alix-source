/* Count a post once after it has been visible, without counting background tabs. */
(function () {
  'use strict';
  if (window.AlixViews) return;

  function watch(element, postId, onCount) {
    if (!element || !postId) return function () {};
    var visible = false, disposed = false, counted = false, busy = false;
    var timer = null, attempts = 0, observer = null;
    function clear() { if (timer !== null) clearTimeout(timer); timer = null; }
    function blocked() {
      return document.hidden || document.documentElement.classList.contains('axc-open') ||
        document.documentElement.classList.contains('alix-story-viewing') || !!window.__alixStoryOpen;
    }
    function schedule(delay) {
      if (disposed || counted || busy || !visible || timer !== null || document.hidden) return;
      timer = setTimeout(function () {
        timer = null;
        if (disposed || counted || !visible || !element.isConnected) return;
        if (blocked()) { schedule(1500); return; }
        busy = true;
        attempts += 1;
        fetch('/api/posts/' + encodeURIComponent(postId) + '/view', {
          method: 'POST', credentials: 'same-origin', headers: { accept: 'application/json' }
        }).then(function (response) {
          if (!response.ok) throw new Error('view unavailable');
          return response.json();
        }).then(function (data) {
          counted = true;
          if (!disposed && typeof onCount === 'function' && Number.isFinite(data.viewCount)) onCount(data.viewCount);
        }).catch(function () {
          if (attempts < 3) { busy = false; schedule(5000); }
        }).finally(function () { busy = false; });
      }, delay);
    }
    function visibilityChanged() { if (document.hidden) clear(); else schedule(1000); }
    document.addEventListener('visibilitychange', visibilityChanged);
    if (typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(function (entries) {
        visible = !!(entries[0] && entries[0].isIntersecting && entries[0].intersectionRatio >= 0.25);
        if (visible) schedule(1000); else clear();
      }, { threshold: [0, 0.25] });
      observer.observe(element);
    } else { visible = true; schedule(1000); }
    return function () {
      disposed = true;
      clear();
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }
  window.AlixViews = { watch: watch };
})();
