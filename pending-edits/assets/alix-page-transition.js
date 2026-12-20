/**
 * Short, non-blocking page transition.
 *
 * Animates only when the top-level route changes (Home, Reels, Messages, …),
 * not for in-page URL updates such as scrolling between reels. The router still
 * swaps screens immediately; this only softens the paint.
 */
(function () {
  'use strict';
  if (window.__alixPageTransition) return;
  window.__alixPageTransition = true;

  var lastRoute = routeKey();
  var timer = null;

  function routeKey() {
    var part = String(location.pathname || '/').split('/')[1] || '';
    return part;
  }

  function mark() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var main = document.querySelector('main');
    if (!main) return;
    main.classList.remove('alix-page-enter');
    // Restart the animation even if the previous one is still finishing.
    void main.offsetWidth;
    main.classList.add('alix-page-enter');
    clearTimeout(timer);
    timer = setTimeout(function () {
      main.classList.remove('alix-page-enter');
    }, 260);
  }

  function routeChanged() {
    var next = routeKey();
    if (next === lastRoute) return;
    lastRoute = next;
    // Let the router render the new screen for a frame first.
    requestAnimationFrame(function () { setTimeout(mark, 20); });
  }

  var push = history.pushState;
  history.pushState = function () {
    var result = push.apply(this, arguments);
    routeChanged();
    return result;
  };

  var replace = history.replaceState;
  history.replaceState = function () {
    var result = replace.apply(this, arguments);
    routeChanged();
    return result;
  };

  window.addEventListener('popstate', routeChanged);
})();
