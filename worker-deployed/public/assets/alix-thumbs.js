/**
 * ALIX video thumbnails.
 *
 * Priority:
 *   1. a real stored thumbnail (`?variant=thumb` that actually decodes as an image)
 *   2. a representative frame decoded from the video itself
 *   3. the caller renders a branded fallback
 *
 * Extracted frames are cached in IndexedDB (blob per media id) so a video is
 * only decoded once per browser, not on every page view. The API already
 * supports a stored `thumbKey`; when uploads start providing one it is used
 * automatically and no extraction happens.
 */
(function () {
  'use strict';
  if (window.AlixThumbs) return;

  var DB_NAME = 'alix-thumbs';
  var STORE = 'frames';
  var MAX_FRAMES = 400;
  var memory = new Map();     // id -> object URL / remote URL
  var pending = new Map();    // id -> Promise
  var failedAt = new Map();   // id -> timestamp (negative cache)
  var urls = new Map();       // id -> object URL created this session
  var queue = [];
  var active = 0;
  var CONCURRENCY = 4;
  var writes = 0;

  function canStore() {
    try { return typeof indexedDB !== 'undefined' && !!indexedDB.open; } catch (e) { return false; }
  }

  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function readFrame(id) {
    if (!canStore()) return Promise.resolve(null);
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE, 'readonly');
        var get = tx.objectStore(STORE).get(id);
        get.onsuccess = function () {
          var row = get.result;
          resolve(row && row.blob ? row.blob : null);
          db.close();
        };
        get.onerror = function () { resolve(null); db.close(); };
      });
    }).catch(function () { return null; });
  }

  function writeFrame(id, blob) {
    if (!canStore()) return Promise.resolve();
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put({ id: id, blob: blob, at: Date.now() });
        tx.oncomplete = function () {
          if (++writes % 20 === 0) trim(db);
          else db.close();
          resolve();
        };
        tx.onerror = function () { resolve(); db.close(); };
      });
    }).catch(function () {});
  }

  function trim(db) {
    try {
      var tx = db.transaction(STORE, 'readwrite');
      tx.oncomplete = tx.onerror = tx.onabort = function () { db.close(); };
      var store = tx.objectStore(STORE);
      var countReq = store.count();
      countReq.onsuccess = function () {
        var extra = countReq.result - MAX_FRAMES;
        if (extra <= 0) return;
        var cursorReq = store.openCursor();
        var removed = 0;
        cursorReq.onsuccess = function () {
          var cursor = cursorReq.result;
          if (!cursor) return;
          cursor.delete();
          if (++removed < extra) cursor.continue();
        };
      };
    } catch (e) { db.close(); /* cache pruning is best effort */ }
  }

  function enqueue(fn) {
    return new Promise(function (resolve, reject) {
      queue.push({ fn: fn, resolve: resolve, reject: reject });
      pump();
    });
  }

  function pump() {
    while (active < CONCURRENCY && queue.length) {
      var job = queue.shift();
      active++;
      job.fn().then(job.resolve, job.reject).then(function () {
        active--;
        pump();
      });
    }
  }

  /** Resolves only when the URL is actually served as an image.
   *  The API falls back to the video bytes for `?variant=thumb` when no stored
   *  thumbnail exists, so check the content type and cancel before downloading. */
  function probeImage(url, timeoutMs) {
    return new Promise(function (resolve, reject) {
      if (!url) return reject(new Error('no thumbnail'));
      var ctrl = new AbortController();
      var timer = setTimeout(function () {
        try { ctrl.abort(); } catch (e) {}
        reject(new Error('thumbnail timeout'));
      }, timeoutMs || 4000);
      fetch(url, {
        signal: ctrl.signal,
        credentials: 'same-origin',
        headers: { Range: 'bytes=0-1023' },
      }).then(function (res) {
        clearTimeout(timer);
        var type = (res.headers.get('content-type') || '').toLowerCase();
        try { ctrl.abort(); } catch (e) {}
        if (res.ok && type.indexOf('image/') === 0) resolve(url);
        else reject(new Error('not an image'));
      }).catch(function () {
        clearTimeout(timer);
        reject(new Error('thumbnail unavailable'));
      });
    });
  }

  function extractFrame(videoUrl) {
    return new Promise(function (resolve, reject) {
      var video = document.createElement('video');
      var settled = false;
      var timer;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.setAttribute('aria-hidden', 'true');
      video.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';

      var seekTimer;
      var retried = false;
      var painting = false;
      function cleanup() {
        clearTimeout(timer);
        clearTimeout(seekTimer);
        video.removeEventListener('loadedmetadata', onMeta);
        video.removeEventListener('loadeddata', onData);
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', fail);
        video.removeAttribute('src');
        video.load();
        video.remove();
      }
      function fail() {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error('could not read a frame'));
      }
      function draw() {
        if (settled || painting) return;
        painting = true;
        try {
          var w = video.videoWidth;
          var h = video.videoHeight;
          if (!w || !h) {
            painting = false;
            return fail();
          }
          var scale = Math.min(1, 720 / Math.max(w, h));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

          // If the opening frame is black, try a midpoint frame once.
          // Pixel reads can fail if the media is served cross-origin; in that
          // case keep the frame we already drew.
          var lum = 255;
          try {
            var small = document.createElement('canvas');
            small.width = 16;
            small.height = 16;
            var sctx = small.getContext('2d');
            sctx.drawImage(canvas, 0, 0, 16, 16);
            var px = sctx.getImageData(0, 0, 16, 16).data;
            lum = 0;
            for (var i = 0; i < px.length; i += 4) {
              lum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
            }
            lum = lum / (px.length / 4);
          } catch (err) {
            lum = 255;
          }
          if (
            lum < 22 &&
            !retried &&
            isFinite(video.duration) &&
            video.duration > 2
          ) {
            retried = true;
            painting = false;
            try { video.currentTime = video.duration * 0.5; } catch (e) {}
            video.addEventListener('seeked', function () {
              setTimeout(draw, 120);
            }, { once: true });
            setTimeout(draw, 1200);
            return;
          }

          canvas.toBlob(function (blob) {
            if (settled) return;
            settled = true;
            cleanup();
            blob ? resolve(blob) : reject(new Error('empty frame'));
          }, 'image/jpeg', 0.78);
        } catch (e) {
          painting = false;
          fail();
        }
      }
      function onMeta() {
        var duration = isFinite(video.duration) ? video.duration : 0;
        var t = duration > 2 ? Math.min(Math.max(duration * 0.12, 0.4), 3) : 0.15;
        try { video.currentTime = t; } catch (e) { /* draw whatever is decoded */ }
        if (duration > 0 && duration < 0.2) draw();
      }

      function onSeeked() {
        if (video.readyState >= 2) draw();
      }
      function onData() { if (!video.seeking && video.readyState >= 2) draw(); }
      video.addEventListener('loadedmetadata', onMeta, { once: true });
      video.addEventListener('seeked', onSeeked, { once: true });
      video.addEventListener('loadeddata', onData);
      video.addEventListener('error', fail, { once: true });
      // If seeking is not supported (or is very slow) still paint the first frame.
      seekTimer = setTimeout(function () {
        if (!settled && video.readyState >= 2) draw();
      }, 2500);
      timer = setTimeout(fail, 12000);
      document.body.appendChild(video);
      video.src = videoUrl;
      try { video.load(); } catch (e) { fail(); }
    });
  }

  function cachedUrl(id, blob) {
    if (urls.has(id)) {
      var existing = urls.get(id);
      try { URL.revokeObjectURL(existing); } catch (e) {}
    }
    var url = URL.createObjectURL(blob);
    urls.set(id, url);
    memory.set(id, url);
    return url;
  }

  function resolve(media) {
    var id = media && media.id;
    var thumb = media && media.thumbUrl;
    var video = media && media.url;
    if (!id || !video) return Promise.reject(new Error('no media'));
    if (memory.has(id)) return Promise.resolve(memory.get(id));
    // The API knows whether a stored poster exists; let the image load it
    // directly instead of downloading its headers and requesting it again.
    if (media.hasThumbnail === true && thumb && thumb !== video) return Promise.resolve(thumb);
    if (pending.has(id)) return pending.get(id);
    var failed = failedAt.get(id);
    if (failed && Date.now() - failed < 5 * 60 * 1000) return Promise.reject(new Error('unavailable'));

    var task = (async function () {
      // 1. stored thumbnail / poster, if it truly is an image
      if (media.hasThumbnail !== false && thumb && thumb !== video) {
        try {
          var ok = await probeImage(thumb, 5000);
          memory.set(id, ok);
          return ok;
        } catch (e) { /* fall through to extraction */ }
      }
      // 2. persisted extracted frame
      var blob = await readFrame(id);
      if (blob) {
        var local = cachedUrl(id, blob);
        return local;
      }
      // 3. extract and cache
      var frame = await enqueue(function () { return extractFrame(video); });
      writeFrame(id, frame);
      return cachedUrl(id, frame);
    })().catch(function (err) {
      failedAt.set(id, Date.now());
      throw err;
    }).finally(function () {
      pending.delete(id);
    });
    pending.set(id, task);
    return task;
  }

  window.AlixThumbs = {
    get: function (media) { return resolve(media); },
    /** Extracts a poster from a local File before it is uploaded. */
    extractFromFile: function (file) {
      if (!file || !file.type || file.type.indexOf('video/') !== 0) {
        return Promise.reject(new Error('not a video'));
      }
      var url = URL.createObjectURL(file);
      return extractFrame(url).finally(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
      });
    },
    peek: function (media) {
      return (media && (memory.get(media.id) ||
        (media.hasThumbnail === true && media.thumbUrl && media.thumbUrl !== media.url ? media.thumbUrl : null))) || null;
    },
    clear: function (id) {
      memory.delete(id);
      failedAt.delete(id);
      if (urls.has(id)) {
        try { URL.revokeObjectURL(urls.get(id)); } catch (e) {}
        urls.delete(id);
      }
    },
    version: '1.0.0',
  };
})();
