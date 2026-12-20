/* Adds the calm ambient glow to the home feed only. */
(function () {
  'use strict';
  var root = document.documentElement;
  var layer = null;
  function isHome() {
    var p = location.pathname;
    return p === '/' || p === '' || p === '/home';
  }
  function sync() {
    var on = isHome() && document.querySelector('.alix-home-intro, .alix-home-posts');
    root.classList.toggle('alix-home-glow', !!on);
    if (on) {
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'alix-ambient';
        layer.setAttribute('aria-hidden', 'true');
        layer.innerHTML = '<i></i><i></i><i></i>';
        document.body.appendChild(layer);
      }
      if (layer.parentNode !== document.body) document.body.appendChild(layer);
    } else if (layer && layer.parentNode) {
      layer.parentNode.removeChild(layer);
      layer = null;
    }
  }
  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; sync(); });
  }
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    if (typeof orig !== 'function' || orig.__alixGlow) return;
    var wrapped = function () { var r = orig.apply(this, arguments); queue(); return r; };
    wrapped.__alixGlow = true;
    history[k] = wrapped;
  });
  window.addEventListener('popstate', queue);
  window.addEventListener('hashchange', queue);
  setInterval(sync, 900);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue);
  else queue();
})();
