/**
 * ALIX text posts — Show more / Show less.
 *
 * The card renders a six-line clamp and a "Show more" button for long text.
 * The button is only useful when the text really overflows, so this layer
 * hides it for short posts and keeps that in sync on resize.
 */
(function () {
  'use strict';
  if (window.__alixTextPosts) return;
  window.__alixTextPosts = true;

  function sync() {
    var buttons = document.querySelectorAll('.alix-see-more');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var body = btn.parentElement;
      if (!body) continue;
      var text = body.querySelector('.alix-tp-text, .alix-post-caption p, p');
      if (!text) continue;
      var clamped = text.querySelector('.alix-caption-clamp');
      if (!clamped) { btn.hidden = false; continue; }
      // scrollHeight of the clamped element equals its full height when clamped,
      // so compare against a not-clamped measurement.
      var open = btn.textContent && /show less/i.test(btn.textContent);
      if (open) { btn.hidden = false; continue; }
      var overflowing = clamped.scrollHeight > clamped.clientHeight + 2;
      if (!overflowing) {
        // Measure without the clamp to be sure.
        var prev = clamped.style.webkitLineClamp;
        clamped.classList.remove('alix-caption-clamp');
        overflowing = text.scrollHeight > clamped.clientHeight + 2;
        clamped.classList.add('alix-caption-clamp');
        clamped.style.webkitLineClamp = prev;
      }
      btn.hidden = !overflowing;
    }
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; sync(); });
  }

  function boot() {
    sync();
    if ('MutationObserver' in window) {
      new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener('resize', queue, { passive: true });
    window.addEventListener('popstate', queue);
    var last = location.href;
    setInterval(function () {
      if (location.href !== last) { last = location.href; queue(); }
    }, 600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
