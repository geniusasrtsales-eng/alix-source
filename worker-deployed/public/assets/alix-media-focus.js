/**
 * ALIX media focus guard.
 *
 * Rules:
 * 0. During a call, only the call's own media can play.
 *  1. In the foreground (reels player, story viewer) one video plays at a time
 *     and background players stay quiet. Feed videos never take over from a
 *     foreground player.
 *  2. In the feed only one feed video plays at a time.
 *  3. A player that is removed from the page or belongs to a page you already
 *     left stops. Voice notes (audio) keep playing while you scroll.
 *
 * It never pauses a player just because it is scrolled partly out of view:
 * the reels and feed players have their own visibility observers, and a timer
 * that pauses off-screen players fought them during scroll snapping.
 */
(function () {
  'use strict';
  if (window.__alixMediaFocus) return;
  window.__alixMediaFocus = true;

  var known = [];

  function isMedia(el) {
    return !!el && (el.tagName === 'VIDEO' || el.tagName === 'AUDIO');
  }

  function callOwns(el) {
    return window.AlixCalls?.ownsMedia?.(el) === true;
  }

  function blockDuringCall(event) {
    if (!isMedia(event.target) || !window.AlixCalls?.hasMediaFocus?.()) return false;
    if (!callOwns(event.target)) stop(event.target, false);
    return true;
  }

  function layerOf(el) {
    if (!el || !el.closest) return 'other';
    if (el.closest('.axr-root')) return 'reels';
    if (el.closest('.alix-story-viewer')) return 'stories';
    if (el.closest('.alix-feed-card')) return 'feed';
    return 'other';
  }

  function register(el) {
    if (isMedia(el) && known.indexOf(el) === -1) known.push(el);
  }

  function stop(el, dropSource) {
    if (!isMedia(el)) return;
    try { if (!el.paused) el.pause(); } catch (e) {}
    if (dropSource && !el.isConnected) {
      try { el.removeAttribute('src'); el.load(); } catch (e) {}
    }
  }

  function onScreen(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var h = window.innerHeight || document.documentElement.clientHeight || 800;
    var w = window.innerWidth || document.documentElement.clientWidth || 390;
    return r.bottom > 0 && r.top < h && r.right > 0 && r.left < w;
  }

  function stopAll(includeAudio) {
    known.forEach(function (el) {
      if (callOwns(el)) return;
      if (el.paused || el.ended) return;
      if (el.tagName === 'AUDIO' && !includeAudio) return;
      stop(el, true);
    });
  }

  // One player per layer. A foreground player (reels, stories) wins over the
  // feed behind it; a feed video never stops a foreground player.
  document.addEventListener('play', function (event) {
    var el = event.target;
    if (!isMedia(el)) return;
    register(el);
    if (blockDuringCall(event) || callOwns(el)) return;
    var layer = layerOf(el);

    if (el.tagName === 'VIDEO') {
      if (layer === 'feed') {
        var foregroundPlaying = false;
        known.forEach(function (other) {
          if (callOwns(other)) return;
          if (other === el || other.tagName !== 'VIDEO' || other.paused || other.ended) return;
          var ol = layerOf(other);
          if (ol === 'reels' || ol === 'stories') foregroundPlaying = true;
        });
        if (foregroundPlaying) { stop(el, false); return; }
      }
      known.forEach(function (other) {
        if (callOwns(other)) return;
        if (other === el || other.tagName !== 'VIDEO' || other.paused || other.ended) return;
        var ol = layerOf(other);
        if (layer === 'feed') {
          if (ol === 'feed') stop(other, false);
        } else if (layer === 'reels' || layer === 'stories') {
          stop(other, false); // foreground player silences every other video
        } else if (ol === layer) {
          stop(other, false);
        }
      });
    } else {
      // Audio: only one audio clip per layer (e.g. one story music track).
      known.forEach(function (other) {
        if (callOwns(other)) return;
        if (other === el || other.tagName !== 'AUDIO' || other.paused || other.ended) return;
        if (layerOf(other) === layer) stop(other, false);
      });
    }
  }, true);

  document.addEventListener('playing', blockDuringCall, true);

  document.addEventListener('loadedmetadata', function (event) {
    if (isMedia(event.target)) register(event.target);
  }, true);

  // Only clean up players that were removed from the page. Do not pause
  // players for scrolling out of view: their own observers handle that.
  function sweep() {
    known.forEach(function (el) {
      if (!el.isConnected) stop(el, true);
    });
    known = known.filter(function (el) { return el.isConnected; });
  }

  // Route change: the old screen fades out and is swapped. Stop everything
  // from the old screen, including detached story players. A path change
  // inside the same section (for example /reels/a -> /reels/b while you
  // scroll) is not a route change, so the active reel keeps playing.
  function sectionOf(path) {
    var m = /^([^\/]+)/.exec(String(path || '').replace(/^\/+/, ''));
    return m ? m[1] : '';
  }
  var lastSection = sectionOf(location.pathname);
  function routeCheck() {
    var section = sectionOf(location.pathname);
    if (section === lastSection) return;
    lastSection = section;
    stopAll(true);
    setTimeout(function () { stopAll(true); sweep(); }, 120);
    setTimeout(sweep, 450);
  }
  try {
    ['pushState', 'replaceState'].forEach(function (name) {
      var orig = history[name];
      if (typeof orig !== 'function') return;
      history[name] = function () {
        var result = orig.apply(this, arguments);
        routeCheck();
        return result;
      };
    });
  } catch (e) {}
  window.addEventListener('popstate', routeCheck, true);

  // Leaving the app stops playback. On return, resume videos that were playing
  // and are still on screen, so a reel does not stay paused on its own.
  var pausedByHide = [];
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      pausedByHide = known.filter(function (el) {
        return !callOwns(el) && el.isConnected && el.tagName === 'VIDEO' && !el.paused && !el.ended;
      });
      stopAll(true);
      return;
    }
    var resume = pausedByHide;
    pausedByHide = [];
    resume.forEach(function (el) {
      if (window.AlixCalls?.hasMediaFocus?.() || !el.isConnected || !onScreen(el)) return;
      try { var p = el.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    });
    sweep();
  });

  document.addEventListener('click', function () {
    setTimeout(sweep, 50);
  }, true);

  setInterval(sweep, 1500);

  window.AlixMediaSweep = sweep;
  window.AlixStopAllMedia = function () { stopAll(true); };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      Array.prototype.forEach.call(document.querySelectorAll('video, audio'), register);
    });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll('video, audio'), register);
  }
})();
