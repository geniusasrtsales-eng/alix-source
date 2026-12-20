/**
 * ALIX feed media swipe.
 *
 * The bundled carousel advances with invisible left/right tap zones and two
 * arrow buttons. On phones the arrows are hidden and a horizontal swipe
 * advances the same carousel by clicking the matching zone; desktop keeps the
 * arrows. Nothing in the React tree is replaced.
 */
(function () {
  'use strict';
  if (window.__alixMediaSwipe) return;
  window.__alixMediaSwipe = true;

  var MIN_DX = 42;
  var start = null;
  var swallowUntil = 0;

  function isPhone() {
    try { return window.matchMedia('(max-width: 767px)').matches; } catch (e) { return false; }
  }

  function zoneFor(media, direction) {
    var label = direction > 0 ? 'Next photo' : 'Previous photo';
    var buttons = media.querySelectorAll('button[aria-label="' + label + '"]');
    for (var i = 0; i < buttons.length; i++) {
      // The tap zone spans a third of the frame; arrows carry the z-10 class.
      if (!buttons[i].classList.contains('z-10')) return buttons[i];
    }
    // Single-media cards have no zones; nothing to advance.
    return null;
  }

  document.addEventListener('touchstart', function (event) {
    if (!isPhone() || event.touches.length !== 1) { start = null; return; }
    var media = event.target && event.target.closest ? event.target.closest('.alix-feed-media') : null;
    start = media ? {
      media: media,
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
      dx: 0,
      dy: 0
    } : null;
  }, { passive: true });

  document.addEventListener('touchmove', function (event) {
    if (!start || event.touches.length !== 1) return;
    start.dx = event.touches[0].clientX - start.x;
    start.dy = event.touches[0].clientY - start.y;
  }, { passive: true });

  document.addEventListener('touchend', function () {
    var gesture = start;
    start = null;
    if (!gesture) return;
    var dx = gesture.dx;
    var dy = gesture.dy;
    // Horizontal intent only; leave vertical scrolling alone.
    if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    var zone = zoneFor(gesture.media, dx < 0 ? 1 : -1);
    if (!zone) return;
    zone.click();
    // Suppress the tap-zone click a gesture may still synthesise.
    swallowUntil = Date.now() + 450;
  }, { passive: true });

  document.addEventListener('click', function (event) {
    if (Date.now() > swallowUntil) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
})();
