/**
 * Feed video visibility.
 *
 * Ensures feed/reel videos are actually rendered and playing when they are on
 * screen. The player is muted for autoplay (the app's own unmute control still
 * works afterwards), and a play() rejection retries muted once instead of
 * leaving a black, paused card.
 */
(function () {
  'use strict';
  if (window.__alixFeedVideoFix) return;
  window.__alixFeedVideoFix = true;

  var io = null;
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;

  function attempt(video) {
    if (document.hidden || !video || video.readyState < 2) return;
    video.style.visibility = 'visible';
    video.style.opacity = '1';
    var played = video.play();
    if (played && played.catch) {
      played.catch(function () {
        if (!video.muted) {
          video.muted = true;
          try { video.play().catch(function () {}); } catch (e) {}
        }
      });
    }
  }

  function ensureIO() {
    if (io || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        // Play only; the app's own observer owns pausing. Fighting it caused
        // play/pause flicker near the visibility threshold.
        if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
          attempt(video);
        }
      });
    }, { threshold: [0, 0.55] });
  }

  function scan() {
    ensureIO();
    var videos = document.querySelectorAll('.alix-feed-video-el, .alix-feed-reel-video');
    Array.prototype.forEach.call(videos, function (video) {
      if (seen && seen.has(video)) return;
      if (seen) seen.add(video);
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.muted = true;
      video.setAttribute('muted', '');
      video.style.visibility = 'visible';
      video.style.opacity = '1';
      if (io) io.observe(video);
      if (video.readyState >= 2) attempt(video);
      else video.addEventListener('loadeddata', function () { attempt(video); }, { once: true });
    });
  }

  var pending = false;
  function schedule() {
    if (document.hidden) return;
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      scan();
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) scan();
  });

  if ('MutationObserver' in window) {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
})();
