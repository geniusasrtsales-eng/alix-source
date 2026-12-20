/**
 * ALIX home feed — final polish script.
 *
 * Sizes feed videos to their real aspect ratio so no card shows a black box
 * or letterboxed bars. Uses the video's own dimensions when metadata is
 * available, and falls back to the poster image dimensions so the frame
 * does not jump when the video loads. Width is capped at 72vh high and the
 * card width wide, centered on the theme surface.
 */
(function () {
  'use strict';
  if (window.__alixFeedFinal) return;
  window.__alixFeedFinal = true;

  function maxHeight() {
    return Math.round((window.innerHeight || 800) * 0.72);
  }

  function dims(el) {
    if (el.videoWidth && el.videoHeight) {
      return { w: el.videoWidth, h: el.videoHeight };
    }
    if (el.dataset && el.dataset.posterW && el.dataset.posterH) {
      var pw = Number(el.dataset.posterW);
      var ph = Number(el.dataset.posterH);
      if (pw > 0 && ph > 0) return { w: pw, h: ph };
    }
    return null;
  }

  function size(el) {
    var d = dims(el);
    if (!d) return;
    var vw = d.w;
    var vh = d.h;
    var host = el.closest('.alix-feed-media') || el.parentElement;
    var avail = window.innerWidth || 390;
    if (host && host.clientWidth > 0) avail = Math.min(host.clientWidth, avail);
    var limitH = maxHeight();
    var ratio = vw / vh;
    var w = Math.min(avail, Math.round(limitH * ratio));
    el.style.setProperty('width', w + 'px', 'important');
    el.style.setProperty('height', 'auto', 'important');
    el.style.setProperty('aspect-ratio', vw + ' / ' + vh, 'important');
    el.style.setProperty('max-width', '100%', 'important');
    el.style.setProperty('max-height', limitH + 'px', 'important');
    el.style.setProperty('object-fit', 'contain', 'important');
    el.style.setProperty('background', 'transparent', 'important');
    el.classList.add('is-c4-sized');
    el.classList.add('c4fv-ready');
  }

  function preloadPoster(el) {
    if (!el.poster || el.dataset.c4poster === '1') return;
    el.dataset.c4poster = '1';
    var img = new Image();
    img.onload = function () {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        el.dataset.posterW = img.naturalWidth;
        el.dataset.posterH = img.naturalHeight;
        size(el);
      }
    };
    img.src = el.poster;
  }

  function bind(el) {
    if (!el || el.dataset.c4fv === '1') return;
    if (!(el instanceof HTMLVideoElement)) return;
    el.dataset.c4fv = '1';
    var run = function () { size(el); };
    el.addEventListener('loadedmetadata', run);
    el.addEventListener('loadeddata', run);
    el.addEventListener('resize', run);
    el.addEventListener('canplay', function () {
      el.classList.add('c4fv-ready');
      run();
    });
    preloadPoster(el);
    if (el.readyState >= 1) run();
  }

  function scan() {
    var nodes = document.querySelectorAll(
      'body.route-home .alix-feed-card video, body.route-home .alix-feed-video-el, body.route-home .alix-feed-reel-video'
    );
    for (var i = 0; i < nodes.length; i += 1) bind(nodes[i]);
  }

  var resizeTimer = 0;
  function resizeAll() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var nodes = document.querySelectorAll('body.route-home .alix-feed-card video.c4fv-ready');
      for (var i = 0; i < nodes.length; i += 1) size(nodes[i]);
      scan();
    }, 120);
  }
  window.addEventListener('resize', resizeAll);
  window.addEventListener('orientationchange', resizeAll);

  if ('MutationObserver' in window) {
    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  }
  window.addEventListener('popstate', function () { setTimeout(scan, 120); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
  setTimeout(scan, 800);
  setTimeout(scan, 2500);
})();