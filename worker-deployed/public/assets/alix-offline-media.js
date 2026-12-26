/* ALIX offline media: caches viewed videos in IndexedDB (via AlixMedia) and
 * swaps media elements to local blobs so they play offline and reuse no data.
 * Images are cached by sw.js (Cache Storage); this also repairs images whose
 * network request fails when a local copy exists. */
(function () {
  'use strict';
  if (window.__alixOfflineMediaInit) return;
  window.__alixOfflineMediaInit = true;

  var prefetching = {};
  var prefetched = {};
  var scanScheduled = false;
  var videoObserver = null;
  var imageObserver = null;

  function online() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }
  function connection() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
      var type = String(c.effectiveType || '');
      return { saveData: !!c.saveData, slow: type === 'slow-2g' || type === '2g', wifi: c.type === 'wifi' };
    } catch (e) { return { saveData: false, slow: false, wifi: false }; }
  }

  function specFromUrl(raw) {
    if (!raw) return null;
    try {
      var u = new URL(raw, location.href);
      if (u.origin !== location.origin || u.searchParams.has('groupStory')) return null;
      var m = /^\/(media|api\/chat\/attachment)\/([0-9A-Z]{26})$/.exec(u.pathname);
      if (!m) return null;
      return {
        id: m[2],
        kind: '',
        path: u.pathname,
        url: u.pathname,
        variant: u.searchParams.get('variant') || ''
      };
    } catch (e) { return null; }
  }

  function videoSrc(video) {
    if (!video) return '';
    var src = video.currentSrc || video.src || '';
    if (!src || src.indexOf('blob:') === 0 || src.indexOf('data:') === 0) {
      if (video.querySelector) {
        var source = video.querySelector('source[src]');
        if (source) src = source.src || '';
      }
    }
    return src;
  }

  function specForVideo(video) {
    var spec = specFromUrl(videoSrc(video));
    if (!spec) return null;
    // Always fetch/store the original stream, never a thumbnail variant.
    spec.kind = 'video';
    spec.url = spec.path;
    return spec;
  }

  function swapVideoToBlob(video, blobUrl, opts) {
    if (!video || !blobUrl) return;
    if (video.getAttribute('data-alix-offline-src') === blobUrl) return;
    var wasPlaying = !video.paused && !video.ended;
    var time = 0;
    try { time = video.currentTime || 0; } catch (e) {}
    var muted = video.muted;
    video.setAttribute('data-alix-offline-src', blobUrl);
    video.src = blobUrl;
    try { video.load(); } catch (e) {}
    var restored = false;
    function restore() {
      if (restored) return;
      restored = true;
      try { if (time > 0.05 && isFinite(video.duration)) video.currentTime = Math.min(time, Math.max(0, video.duration - 0.1)); } catch (e) {}
      if (wasPlaying || (opts && opts.play)) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    }
    video.addEventListener('loadedmetadata', restore, { once: true });
    setTimeout(function () { if (!restored && video.readyState >= 1) restore(); }, 800);
    if (muted) video.muted = true;
  }

  function applyCachedVideo(video, opts) {
    if (!video || !window.AlixMedia || !AlixMedia.getCached) return Promise.resolve(false);
    var spec = specForVideo(video);
    if (!spec) return Promise.resolve(false);
    if (online() && spec.path.startsWith("/media/")) return Promise.resolve(false);
    return AlixMedia.getCached(spec.id, 'original').then(function (rec) {
      if (!rec || !rec.url) return false;
      // Don't interrupt active network playback; swap when paused, on error,
      // or while offline. The next scan/open will start from the blob.
      var playing = !video.paused && !video.ended;
      if (playing && online() && !(opts && opts.force)) return false;
      swapVideoToBlob(video, rec.url, opts);
      return true;
    }).catch(function () { return false; });
  }

  function prefetchVideo(video, immediate) {
    if (!video || !window.AlixMedia || !AlixMedia.prefetch || !online()) return;
    var spec = specForVideo(video);
    if (!spec || !spec.id) return;
    if (prefetching[spec.id] || prefetched[spec.id]) return;
    var c = connection();
    if (c.saveData || c.slow) return;
    prefetching[spec.id] = true;
    var run = function () {
      if (!online()) { delete prefetching[spec.id]; return; }
      AlixMedia.prefetch(spec).then(function (res) {
        delete prefetching[spec.id];
        if (res) {
          prefetched[spec.id] = true;
          // Swap to local copy if not currently interrupting playback.
          applyCachedVideo(video, {});
        }
      }).catch(function () { delete prefetching[spec.id]; });
    };
    if (immediate) run();
    else {
      var timer = setTimeout(run, 1400);
      // If the user starts playing in the meantime, cache immediately.
      var onPlay = function () {
        clearTimeout(timer);
        video.removeEventListener('play', onPlay);
        run();
      };
      video.addEventListener('play', onPlay, { once: true });
    }
  }

  function bindVideo(video) {
    if (!video || video.getAttribute('data-alix-offline-bound') === '1') return;
    video.setAttribute('data-alix-offline-bound', '1');
    var onPlay = function () {
      if (!online()) { applyCachedVideo(video, { play: true, force: true }); return; }
      applyCachedVideo(video, {});
      // Playing a video is clear intent: cache it once so replays cost no data.
      prefetchVideo(video, true);
    };
    var onPause = function () {
      applyCachedVideo(video, {});
    };
    var onError = function () {
      applyCachedVideo(video, { play: true, force: true });
    };
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onPause);
    video.addEventListener('error', onError);
    if (!online()) {
      applyCachedVideo(video, { force: true, play: false });
    } else {
      // Use an existing local copy instead of loading from the network.
      applyCachedVideo(video, {});
    }
    if (videoObserver) {
      try { videoObserver.observe(video); } catch (e) {}
    }
  }

  function bindImage(img) {
    if (!img || img.getAttribute('data-alix-offline-img') === '1') return;
    var raw = img.currentSrc || img.getAttribute('src') || '';
    var spec = specFromUrl(raw);
    if (!spec) return;
    img.setAttribute('data-alix-offline-img', '1');
    img.addEventListener('error', function () {
      if (online() && spec.path.startsWith('/media/')) return;
      if (!window.AlixMedia || !AlixMedia.getCached) return;
      var tries = ['original', 'preview', 'thumb'];
      var i = 0;
      function next() {
        if (i >= tries.length) return;
        var v = tries[i++];
        AlixMedia.getCached(spec.id, v).then(function (rec) {
          if (rec && rec.url && img.getAttribute('data-alix-offline-img-src') !== rec.url) {
            img.setAttribute('data-alix-offline-img-src', rec.url);
            img.src = rec.url;
          } else {
            next();
          }
        }).catch(next);
      }
      next();
    });
    if (!online()) {
      // Prefer a local copy when offline if the service worker cannot serve it.
      if (window.AlixMedia && AlixMedia.getCached) {
        ['original', 'preview', 'thumb'].some(function (v) {
          var cached = AlixMedia.peekUrl(spec.id, v);
          if (cached) {
            img.setAttribute('data-alix-offline-img-src', cached);
            img.src = cached;
            return true;
          }
          return false;
        });
      }
    }
    if (imageObserver) {
      try { imageObserver.observe(img); } catch (e) {}
    }
  }

  function scan(root) {
    root = root || document;
    if (!root.querySelectorAll) return;
    var videos = root.querySelectorAll('video');
    Array.prototype.forEach.call(videos, bindVideo);
    var imgs = root.querySelectorAll('img[src*="/media/"], img[src*="/api/chat/attachment/"]');
    Array.prototype.forEach.call(imgs, bindImage);
    var sources = root.querySelectorAll('video > source[src]');
    Array.prototype.forEach.call(sources, function (s) {
      if (s.parentNode && s.parentNode.tagName === 'VIDEO') bindVideo(s.parentNode);
    });
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    raf(function () { scanScheduled = false; scan(document); });
  }

  function initObservers() {
    if (window.IntersectionObserver) {
      videoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var video = entry.target;
          if (!online()) { applyCachedVideo(video, { force: true }); return; }
          var c = connection();
          // On Wi-Fi, warm visible videos ahead of time. On mobile data, wait
          // for a play gesture so we never download data the user did not use.
          if (c.wifi && !c.saveData && !c.slow) prefetchVideo(video, false);
          else applyCachedVideo(video, {});
        });
      }, { rootMargin: '80px', threshold: 0.4 });
      imageObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            // No extra fetch for images: sw.js caches the response directly.
          }
        });
      }, { rootMargin: '120px', threshold: 0.1 });
    }
    if (document.documentElement && window.MutationObserver) {
      var observer = new MutationObserver(function (mutations) {
        var hasNodes = mutations.some(function (m) { return m.addedNodes && m.addedNodes.length; });
        if (hasNodes) scheduleScan();
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener('online', function () { scheduleScan(); });
    window.addEventListener('offline', function () {
      // Immediately switch any video that has a local copy.
      Array.prototype.forEach.call(document.querySelectorAll('video'), function (v) {
        applyCachedVideo(v, { force: true });
      });
      Array.prototype.forEach.call(document.querySelectorAll('img[src*="/media/"], img[src*="/api/chat/attachment/"]'), function (img) {
        var spec = specFromUrl(img.currentSrc || img.getAttribute('src') || '');
        if (!spec || !window.AlixMedia) return;
        ['original', 'preview', 'thumb'].some(function (variant) {
          var cached = AlixMedia.peekUrl(spec.id, variant);
          if (cached) {
            img.setAttribute('data-alix-offline-img-src', cached);
            img.src = cached;
            return true;
          }
          return false;
        });
      });
    });
  }

  window.AlixOfflineMedia = {
    scan: scan,
    specFromUrl: specFromUrl,
    prefetchVideo: prefetchVideo,
    applyCachedVideo: applyCachedVideo
  };

  function start() {
    initObservers();
    scan(document);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
