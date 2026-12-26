/**
 * ALIX media store.
 *
 * One storage layer for chat media on the web and in the Android WebView:
 *   - IndexedDB holds metadata and cached blobs (never localStorage).
 *   - "Temporary" cache is evicted least-recently-used when over the limit.
 *   - "Offline" media is pinned by the user and is never evicted silently.
 *   - Downloads are resumable (HTTP Range), retried and de-duplicated.
 *   - Progressive order: stored thumbnail -> preview -> original.
 *
 * Public API: window.AlixMedia
 */
(function () {
  'use strict';
  if (window.AlixMedia) return;

  var DB_NAME = 'alix-media-v1';
  var DB_VERSION = 1;
  var STORE_FILES = 'files';
  var STORE_META = 'meta';
  var STORE_UPLOADS = 'uploads';
  var SETTINGS_KEY = 'alix.media.settings';
  var DEFAULT_LIMIT_MB = 150;
  var VARIANTS = { thumb: 1, preview: 1, original: 1 };

  var memoryFiles = new Map(); // key -> record (fallback when IndexedDB is unavailable)
  var memoryMeta = new Map();
  var memoryUploads = new Map();
  var urls = new Map();        // key -> { url, blob }
  var pending = new Map();     // request deduplication
  var dbPromise = null;
  var dbFailed = false;
  var settingsCache = null;
  var WEBP = (function () {
    try { return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0; }
    catch (e) { return false; }
  })();

  /* ------------------------------------------------------------- helpers --- */

  function online() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }
  function connection() {
    var c = (navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection)) || {};
    var type = String(c.effectiveType || '');
    return {
      saveData: !!c.saveData,
      slow: type === 'slow-2g' || type === '2g',
      type: type,
    };
  }
  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  function emit(type, detail) {
    try {
      window.dispatchEvent(new CustomEvent('alix-media-change', { detail: Object.assign({ type: type }, detail || {}) }));
    } catch (e) {}
  }
  function hashUrl(url) {
    var h = 5381;
    var s = String(url || '');
    for (var i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'u' + (h >>> 0).toString(36);
  }
  function mediaId(spec) {
    if (!spec) return '';
    return String(spec.id || spec.mediaId || (spec.url ? hashUrl(spec.url) : '') || '');
  }
  function variantUrl(spec, variant) {
    if (!spec) return '';
    if (variant === 'original') return spec.url || '';
    if (variant === 'thumb') {
      if (spec.thumbUrl && spec.thumbUrl !== spec.url) return spec.thumbUrl;
      if (spec.thumbUrl) return spec.thumbUrl;
    }
    if (variant === 'preview') {
      if (spec.previewUrl && spec.previewUrl !== spec.url) return spec.previewUrl;
      if (spec.previewUrl) return spec.previewUrl;
    }
    var base = spec.url;
    if (!base) return '';
    try {
      var u = new URL(base, location.href);
      var chatMatch = /^\/api\/chat\/attachment\/[0-9A-Z]{26}$/.test(u.pathname);
      var mediaMatch = /^\/media\/[0-9A-Z]{26}$/.test(u.pathname);
      if (!chatMatch && !mediaMatch) return '';
      // Only chat attachments have separate preview objects on the server.
      if (variant === 'preview' && !chatMatch) return '';
      u.searchParams.set('variant', variant);
      return u.pathname + u.search;
    } catch (e) { return ''; }
  }
  function httpError(status, message) {
    var err = new Error(message || ('Request failed (' + status + ')'));
    err.status = status;
    return err;
  }
  function openDb() {
    if (dbPromise) return dbPromise;
    if (dbFailed || typeof indexedDB === 'undefined') {
      dbFailed = true;
      return Promise.reject(new Error('IndexedDB unavailable'));
    }
    dbPromise = new Promise(function (resolve, reject) {
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE_FILES)) {
          var files = db.createObjectStore(STORE_FILES, { keyPath: 'key' });
          files.createIndex('byMedia', 'mediaId', { unique: false });
          files.createIndex('byConversation', 'conversationId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'mediaId' });
        }
        if (!db.objectStoreNames.contains(STORE_UPLOADS)) {
          db.createObjectStore(STORE_UPLOADS, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { dbFailed = true; reject(req.error || new Error('IndexedDB open failed')); };
      req.onblocked = function () { reject(new Error('IndexedDB blocked')); };
    }).catch(function (err) {
      dbFailed = true;
      dbPromise = null;
      throw err;
    });
    return dbPromise;
  }
  function idbTx(store, mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx;
        try { tx = db.transaction(store, mode); }
        catch (e) { reject(e); return; }
        var os = tx.objectStore(store);
        var result;
        try { result = fn(os, tx); } catch (e) { reject(e); return; }
        tx.oncomplete = function () { resolve(result && typeof result.then === 'function' ? result : result); };
        tx.onerror = function () { reject(tx.error || new Error('Store failed')); };
        tx.onabort = function () { reject(tx.error || new Error('Store aborted')); };
      });
    });
  }
  function idbGet(store, key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readonly');
        var get = tx.objectStore(store).get(key);
        get.onsuccess = function () { resolve(get.result || null); };
        get.onerror = function () { reject(get.error); };
      });
    });
  }
  function idbPut(store, value) {
    return idbTx(store, 'readwrite', function (os) { os.put(value); });
  }
  function idbDelete(store, key) {
    return idbTx(store, 'readwrite', function (os) { os.delete(key); });
  }
  function idbGetAll(store) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, 'readonly');
        var req = tx.objectStore(store).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  /* ------------------------------------------------------------ settings --- */

  function loadSettings() {
    if (settingsCache) return settingsCache;
    var raw = {};
    try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch (e) { raw = {}; }
    var limit = Number(raw.limitMB);
    if (!isFinite(limit) || limit < 20) limit = DEFAULT_LIMIT_MB;
    if (limit > 2048) limit = 2048;
    settingsCache = { limitMB: limit };
    return settingsCache;
  }
  function saveSettings(next) {
    settingsCache = next;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch (e) {}
    emit('settings', { settings: next });
  }
  function getSettings() {
    var s = loadSettings();
    return { limitMB: s.limitMB, limitBytes: s.limitMB * 1048576 };
  }
  function setLimitMB(mb) {
    var n = Math.round(Number(mb) || 0);
    if (n < 20) n = 20;
    if (n > 2048) n = 2048;
    saveSettings({ limitMB: n });
    return evict().then(function () { return getSettings(); });
  }

  /* ----------------------------------------------------------- blob URLs --- */

  function urlFor(key, blob, reuseCached) {
    var hit = urls.get(key);
    // IndexedDB returns a new Blob object on every read of the same record.
    // Keep its existing URL alive for media elements already using it.
    if (hit && (reuseCached || hit.blob === blob)) return hit.url;
    if (hit) { try { URL.revokeObjectURL(hit.url); } catch (e) {} }
    var url = URL.createObjectURL(blob);
    urls.set(key, { url: url, blob: blob });
    return url;
  }
  function revokeKey(key) {
    var hit = urls.get(key);
    if (!hit) return;
    try { URL.revokeObjectURL(hit.url); } catch (e) {}
    urls.delete(key);
  }
  function revokeMedia(mediaIdValue) {
    Array.from(urls.keys()).forEach(function (key) {
      if (key.indexOf(mediaIdValue + ':') === 0) revokeKey(key);
    });
  }

  /* ----------------------------------------------------------- file store --- */

  function recordFromRow(row, mediaIdValue, variant, blob, spec, opts) {
    var o = opts || {};
    var now = Date.now();
    var meta = {
      mediaId: mediaIdValue,
      conversationId: spec.conversationId || spec.conversation || '',
      messageId: spec.messageId || '',
      kind: spec.kind || (variant === 'original' ? 'file' : 'image'),
      mime: spec.mime || blob.type || '',
      size: Number(spec.size) || blob.size,
      width: spec.width || null,
      height: spec.height || null,
      durationMs: spec.durationMs || 0,
      name: spec.name || '',
      createdAt: spec.createdAt || now,
      remoteUrl: spec.url || '',
    };
    return {
      key: mediaIdValue + ':' + variant,
      mediaId: mediaIdValue,
      variant: variant,
      blob: blob,
      mime: blob.type || spec.mime || 'application/octet-stream',
      size: blob.size,
      pinned: o.pinned ? 1 : 0,
      complete: 1,
      conversationId: meta.conversationId,
      messageId: meta.messageId,
      name: meta.name,
      savedAt: o.savedAt || (row && row.savedAt) || now,
    };
  }

  function getRecord(mediaIdValue, variant) {
    if (!mediaIdValue || !VARIANTS[variant]) return Promise.resolve(null);
    var key = mediaIdValue + ':' + variant;
    if (dbFailed || typeof indexedDB === 'undefined') {
      return Promise.resolve(memoryFiles.get(key) || null);
    }
    return idbGet(STORE_FILES, key).catch(function () {
      return memoryFiles.get(key) || null;
    });
  }

  function touch(mediaIdValue) {
    if (!mediaIdValue) return Promise.resolve();
    var update = function (row) {
      var next = Object.assign({ mediaId: mediaIdValue }, row || {}, { lastUsed: Date.now() });
      return next;
    };
    if (dbFailed || typeof indexedDB === 'undefined') {
      memoryMeta.set(mediaIdValue, update(memoryMeta.get(mediaIdValue)));
      return Promise.resolve();
    }
    return idbGet(STORE_META, mediaIdValue).then(function (row) {
      return idbPut(STORE_META, update(row));
    }).catch(function () {});
  }

  function saveMeta(spec, mediaIdValue, blob) {
    var base = {
      mediaId: mediaIdValue,
      conversationId: spec.conversationId || spec.conversation || '',
      messageId: spec.messageId || '',
      kind: spec.kind || '',
      mime: spec.mime || (blob && blob.type) || '',
      size: Number(spec.size) || (blob ? blob.size : 0),
      width: spec.width || null,
      height: spec.height || null,
      durationMs: spec.durationMs || 0,
      name: spec.name || '',
      createdAt: spec.createdAt || Date.now(),
      remoteUrl: spec.url || '',
    };
    var write = function (row) {
      // Keep richer fields from whichever side has them.
      var next = Object.assign({}, row || {}, base);
      Object.keys(next).forEach(function (k) {
        if (next[k] === '' || next[k] == null) {
          if (row && row[k] != null && row[k] !== '') next[k] = row[k];
        }
      });
      return next;
    };
    if (dbFailed || typeof indexedDB === 'undefined') {
      memoryMeta.set(mediaIdValue, write(memoryMeta.get(mediaIdValue)));
      return Promise.resolve();
    }
    return idbGet(STORE_META, mediaIdValue).then(function (row) {
      return idbPut(STORE_META, write(row));
    }).catch(function () {});
  }

  function putRecord(mediaIdValue, variant, blob, spec, opts) {
    var o = opts || {};
    if (!mediaIdValue || !variant || !blob) return Promise.resolve(null);
    var key = mediaIdValue + ':' + variant;
    var save = function () {
      return getRecord(mediaIdValue, variant).then(function (existing) {
        var rec = recordFromRow(existing, mediaIdValue, variant, blob, spec, {
          pinned: o.pinned || (existing && existing.pinned) ? 1 : 0,
          savedAt: o.savedAt || (existing && existing.savedAt) || Date.now(),
        });
        if (dbFailed || typeof indexedDB === 'undefined') {
          memoryFiles.set(key, rec);
          return rec;
        }
        return idbPut(STORE_FILES, rec).then(function () { return rec; });
      });
    };
    return save().then(function (rec) {
      return saveMeta(spec, mediaIdValue, blob).then(function () {
        return touch(mediaIdValue).then(function () {
          return evict(key).then(function () {
            emit('cache', { mediaId: mediaIdValue, variant: variant });
            return rec;
          });
        });
      });
    }).catch(function (err) {
      // Quota problems: drop some temporary files and retry once.
      var isQuota = err && (err.name === 'QuotaExceededError' || err.code === 22);
      if (!isQuota || o.retried) throw err;
      return evict(null, true).then(function () {
        return putRecord(mediaIdValue, variant, blob, spec, Object.assign({}, o, { retried: true }));
      });
    });
  }

  function evict(excludeKey, aggressive) {
    var max = getSettings().limitBytes;
    if (dbFailed || typeof indexedDB === 'undefined') return Promise.resolve();
    return Promise.all([idbGetAll(STORE_FILES), idbGetAll(STORE_META)]).then(function (all) {
      var files = all[0] || [];
      var metas = {};
      (all[1] || []).forEach(function (m) { metas[m.mediaId] = m; });
      var temp = [];
      var totalTemp = 0;
      files.forEach(function (f) {
        if (f.pinned) return;
        totalTemp += (f.size || 0);
        if (f.key !== excludeKey) temp.push(f);
      });
      if (totalTemp <= max && !aggressive) return null;
      temp.sort(function (a, b) {
        var am = metas[a.mediaId] || {};
        var bm = metas[b.mediaId] || {};
        return (am.lastUsed || a.savedAt || 0) - (bm.lastUsed || b.savedAt || 0);
      });
      var target = aggressive ? Math.min(max * 0.6, totalTemp * 0.5) : max * 0.85;
      var tasks = [];
      for (var i = 0; i < temp.length && totalTemp > target; i += 1) {
        var victim = temp[i];
        totalTemp -= (victim.size || 0);
        revokeKey(victim.key);
        tasks.push(idbDelete(STORE_FILES, victim.key).catch(function () {}));
      }
      return Promise.all(tasks);
    }).catch(function () {});
  }

  /* ------------------------------------------------------------ downloads --- */

  function parseTotal(res, received) {
    var cr = res.headers.get('content-range') || '';
    var m = /\/(\d+)$/.exec(cr);
    if (m) return Number(m[1]);
    var len = Number(res.headers.get('content-length') || 0);
    if (res.status === 206) return received + len;
    return len;
  }

  function download(url, signal, onProgress) {
    var received = 0;
    var chunks = [];
    var type = '';
    var variantHeader = '';
    var attempt = 0;

    function run() {
      var headers = {};
      if (received > 0) headers.Range = 'bytes=' + received + '-';
      return fetch(url, { credentials: 'same-origin', headers: headers, signal: signal }).then(function (res) {
        if (res.status === 416 && received > 0) {
          // Everything was already received; build the blob.
          return new Blob(chunks, { type: type || 'application/octet-stream' });
        }
        if (!res.ok) {
          if (res.status === 401) throw httpError(401, 'Sign in to view this media.');
          if (res.status === 403 || res.status === 404) throw httpError(res.status, 'This media is no longer available.');
          throw httpError(res.status, 'Could not load this media (' + res.status + ').');
        }
        if (res.status === 200) {
          received = 0;
          chunks = [];
        }
        type = res.headers.get('content-type') || type;
        variantHeader = res.headers.get('x-alix-variant') || variantHeader;
        var total = parseTotal(res, received);
        if (!res.body || !res.body.getReader) {
          return res.arrayBuffer().then(function (buf) {
            var bytes = new Uint8Array(buf);
            chunks.push(bytes);
            received += bytes.byteLength;
            if (onProgress) onProgress(received, total);
            return new Blob(chunks, { type: type || 'application/octet-stream' });
          });
        }
        var reader = res.body.getReader();
        function pump() {
          return reader.read().then(function (step) {
            if (step.done) return new Blob(chunks, { type: type || 'application/octet-stream' });
            chunks.push(step.value);
            received += step.value.byteLength;
            if (onProgress) { try { onProgress(received, total); } catch (e) {} }
            return pump();
          });
        }
        return pump();
      });
    }

    function attemptRun() {
      return run().catch(function (err) {
        if (signal && signal.aborted) {
          var abort = new Error('cancelled');
          abort.code = 'aborted';
          throw abort;
        }
        if (err && err.status) throw err;
        attempt += 1;
        if (attempt > 3) throw err;
        if (!online()) {
          var off = new Error('You are offline.');
          off.code = 'offline';
          throw off;
        }
        return delay(450 * attempt).then(attemptRun);
      });
    }

    return attemptRun().then(function (blob) {
      return { blob: blob, type: blob.type || type, variant: variantHeader || '' };
    });
  }

  /* ------------------------------------------------------------- loaders --- */

  function loadVariant(spec, variant, opts) {
    opts = opts || {};
    var id = mediaId(spec);
    if (!id) return Promise.resolve(null);
    if (!VARIANTS[variant]) variant = 'original';
    var key = id + ':' + variant;
    if (pending.has(key) && !opts.force) return pending.get(key);

    var task = getRecord(id, variant).then(function (rec) {
      if (rec && rec.complete !== 0 && rec.blob) {
        touch(id);
        return { blob: rec.blob, url: urlFor(rec.key, rec.blob, true), source: 'cache', record: rec, actualVariant: variant };
      }
      // If the original is already cached, a preview would add nothing.
      if (variant === 'preview') {
        return getRecord(id, 'original').then(function (orig) {
          if (orig && orig.blob) return null;
          return fetchVariant(spec, variant, id, opts);
        });
      }
      return fetchVariant(spec, variant, id, opts);
    }).finally(function () {
      if (pending.get(key) === task) pending.delete(key);
    });
    if (!opts.force) pending.set(key, task);
    return task;
  }

  function fetchVariant(spec, variant, id, opts) {
    return Promise.resolve().then(function () {
      var url = variantUrl(spec, variant);
      if (!url) return null;
      if (!online()) {
        var off = new Error('You are offline.');
        off.code = 'offline';
        throw off;
      }
      if (variant === 'preview' && opts.deferOnSlow !== false) {
        var c = connection();
        if (c.saveData || c.slow) return null;
      }
      return download(url, opts.signal, opts.onProgress).then(function (res) {
        var actual = res.variant && VARIANTS[res.variant] ? res.variant : variant;
        // Images fall back to the original bytes when no stored variant exists;
        // cache that under "original" so the viewer does not fetch it twice.
        var stored = putRecord(id, actual, res.blob, spec, { pinned: !!opts.pinned, force: true }).catch(function (err) {
          if (err && err.name === 'QuotaExceededError') return null;
          return null;
        });
        return stored.then(function (rec) {
          if (!rec) {
            // Could not persist (storage full); still show the media.
            var memKey = id + ':' + actual;
            var tempRec = recordFromRow(null, id, actual, res.blob, spec, { pinned: !!opts.pinned });
            urls.set(memKey, { url: URL.createObjectURL(res.blob), blob: res.blob });
            return { blob: res.blob, url: urls.get(memKey).url, source: 'remote', record: tempRec, actualVariant: actual };
          }
          return { blob: res.blob, url: urlFor(rec.key, rec.blob), source: 'remote', record: rec, actualVariant: actual };
        });
      }, function (err) {
        if (err && !err.status && !err.code) {
          if (!online()) { err.code = 'offline'; err.message = 'You are offline.'; }
        }
        throw err;
      });
    });
  }

  /**
   * Progressive loader. Calls onThumb / onPreview / onOriginal as each stage
   * becomes available. Resolves with the final stage. Stops on abort.
   */
  function load(spec, opts) {
    var o = opts || {};
    var id = mediaId(spec);
    var stage = { thumb: null, preview: null, original: null };
    var signal = o.signal;

    function aborted() {
      return signal && signal.aborted;
    }
    function deliver(which, result) {
      if (!result || aborted()) return;
      if (which === 'thumb') {
        stage.thumb = result;
        if (o.onThumb) o.onThumb(result);
      } else if (which === 'preview') {
        stage.preview = result;
        if (o.onPreview) o.onPreview(result);
      } else {
        stage.original = result;
        if (o.onOriginal) o.onOriginal(result);
      }
    }

    var chain = Promise.resolve(null);
    // Thumb first. If the server has no variant, the request may fall back to
    // the original (header x-alix-variant: original) for images.
    chain = chain.then(function () {
      if (aborted()) return null;
      return loadVariant(spec, 'thumb', { signal: signal }).then(function (res) {
        if (!res) return null;
        deliver('thumb', res);
        if (res.actualVariant === 'original') {
          deliver('original', res);
          return res;
        }
        return null;
      }).catch(function (err) {
        if (err && err.code === 'offline' && !o.silentOffline) throw err;
        return null;
      });
    });
    // Preview next (skip if thumb was already the original).
    chain = chain.then(function (finished) {
      if (finished) return finished;
      if (aborted()) return null;
      if (o.full === false) return null;
      return loadVariant(spec, 'preview', { signal: signal }).then(function (res) {
        if (!res || aborted()) return null;
        deliver('preview', res);
        if (res.actualVariant === 'original') {
          deliver('original', res);
          return res;
        }
        return null;
      }).catch(function () { return null; });
    });
    // Original last.
    chain = chain.then(function (finished) {
      if (finished) return finished;
      if (aborted()) return null;
      if (o.full === false) return stage.preview || stage.thumb;
      return loadVariant(spec, 'original', { signal: signal }).then(function (res) {
        if (!res || aborted()) return null;
        if (stage.original && stage.original.blob === res.blob) return stage.original;
        if (stage.original) return stage.original; // dedupe (thumb fallback was the original)
        deliver('original', res);
        return res;
      });
    });
    return chain.catch(function (err) {
      if (o.onError) { try { o.onError(err); } catch (e) {} }
      if (aborted()) return null;
      // If we already have a usable stage, keep showing it instead of failing.
      if (stage.preview || stage.thumb) return stage.preview || stage.thumb;
      throw err;
    });
  }

  /** Background prefetch of the original for offline playback/viewing. */
  function prefetch(spec) {
    var id = mediaId(spec);
    if (!id || !online()) return Promise.resolve(null);
    var c = connection();
    if (c.saveData) return Promise.resolve(null);
    if (spec.size && spec.size > getSettings().limitBytes) return Promise.resolve(null);
    return loadVariant(spec, 'original').catch(function () { return null; });
  }

  function getCached(mediaIdValue, variant) {
    return getRecord(mediaIdValue, variant || 'original').then(function (rec) {
      if (!rec || !rec.blob) return null;
      touch(mediaIdValue);
      return { blob: rec.blob, url: urlFor(rec.key, rec.blob, true), record: rec };
    });
  }
  function peekUrl(mediaIdValue, variant) {
    var hit = urls.get(mediaIdValue + ':' + (variant || 'original'));
    return hit ? hit.url : null;
  }
  function hasLocal(mediaIdValue, variant) {
    return getRecord(mediaIdValue, variant || 'original').then(function (rec) { return !!(rec && rec.blob); });
  }

  /* -------------------------------------------------------- offline / pin --- */

  function pinRecord(mediaIdValue, pinned) {
    var toggle = function (rec) {
      if (!rec) return null;
      if (!!rec.pinned === !!pinned) return rec;
      rec.pinned = pinned ? 1 : 0;
      rec.savedAt = pinned ? Date.now() : (rec.savedAt || Date.now());
      return rec;
    };
    if (dbFailed || typeof indexedDB === 'undefined') {
      Array.from(memoryFiles.values()).forEach(function (rec) {
        if (rec.mediaId === mediaIdValue) toggle(rec);
      });
      return Promise.resolve();
    }
    return Promise.all(['thumb', 'preview', 'original'].map(function (variant) {
      return getRecord(mediaIdValue, variant).then(function (rec) {
        var next = toggle(rec);
        if (next && rec && next.pinned !== rec.pinned) return idbPut(STORE_FILES, next).catch(function () {});
        return null;
      });
    })).then(function () { return pinned ? touch(mediaIdValue) : null; });
  }

  function saveOffline(spec) {
    var id = mediaId(spec);
    if (!id) return Promise.reject(new Error('Missing media'));
    return loadVariant(spec, 'original', { pinned: true, force: true }).then(function (res) {
      if (!res) throw new Error('Could not download this media');
      return pinRecord(id, true).then(function () {
        emit('saved', { mediaId: id });
        return res;
      });
    });
  }
  function unpin(mediaIdValue) {
    return pinRecord(mediaIdValue, false).then(function () {
      emit('saved', { mediaId: mediaIdValue });
      return evict();
    });
  }
  function isPinned(mediaIdValue) {
    return getRecord(mediaIdValue, 'original').then(function (rec) {
      if (rec) return !!rec.pinned;
      return Promise.all(['thumb', 'preview'].map(function (v) { return getRecord(mediaIdValue, v); })).then(function (all) {
        return all.some(function (r) { return r && r.pinned; });
      });
    }).catch(function () { return false; });
  }

  /* ------------------------------------------------------------ seed/queue --- */

  function seed(spec, parts) {
    var id = mediaId(spec);
    if (!id || !parts) return Promise.resolve();
    var jobs = [];
    ['thumb', 'preview', 'original'].forEach(function (variant) {
      var blob = parts[variant];
      if (!blob) return;
      jobs.push(putRecord(id, variant, blob, spec, { pinned: false }).then(function () { revokeKey(id + ':' + variant); }).catch(function () {}));
    });
    return Promise.all(jobs).then(function () { emit('seed', { mediaId: id }); });
  }

  function queueUpload(record) {
    if (!record || !record.blob) return Promise.resolve(null);
    var rec = {
      id: record.id || ('up-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)),
      conversationId: record.conversationId || '',
      kind: record.kind || 'file',
      name: record.name || 'attachment',
      mime: record.mime || record.blob.type || 'application/octet-stream',
      durationMs: Number(record.durationMs) || 0,
      blob: record.blob,
      createdAt: Date.now(),
    };
    var save = function () {
      if (dbFailed || typeof indexedDB === 'undefined') {
        memoryUploads.set(rec.id, rec);
        return Promise.resolve(rec);
      }
      return idbPut(STORE_UPLOADS, rec).then(function () { return rec; });
    };
    return save().then(function (saved) {
      emit('upload-queued', { id: saved.id });
      return saved;
    });
  }
  function listUploads() {
    if (dbFailed || typeof indexedDB === 'undefined') {
      return Promise.resolve(Array.from(memoryUploads.values()));
    }
    return idbGetAll(STORE_UPLOADS).catch(function () { return []; });
  }
  function deleteUpload(id) {
    if (!id) return Promise.resolve();
    if (dbFailed || typeof indexedDB === 'undefined') {
      memoryUploads.delete(id);
      return Promise.resolve();
    }
    return idbDelete(STORE_UPLOADS, id).catch(function () {});
  }

  /* -------------------------------------------------------------- stats --- */

  function stats() {
    var settings = getSettings();
    var fromFiles = function (files) {
      var total = 0, temp = 0, saved = 0, tempCount = 0, savedMedia = {};
      (files || []).forEach(function (f) {
        var size = Number(f.size) || 0;
        total += size;
        if (f.pinned) {
          saved += size;
          savedMedia[f.mediaId] = 1;
        } else {
          temp += size;
          tempCount += 1;
        }
      });
      return {
        totalBytes: total,
        tempBytes: temp,
        savedBytes: saved,
        tempCount: tempCount,
        savedCount: Object.keys(savedMedia).length,
        limitBytes: settings.limitBytes,
        limitMB: settings.limitMB,
      };
    };
    if (dbFailed || typeof indexedDB === 'undefined') {
      return Promise.resolve(fromFiles(Array.from(memoryFiles.values())));
    }
    return idbGetAll(STORE_FILES).then(fromFiles).catch(function () { return fromFiles([]); });
  }

  function listSaved() {
    var collect = function (files, metas) {
      var map = {};
      (files || []).forEach(function (f) {
        if (!f.pinned) return;
        var cur = map[f.mediaId] || { mediaId: f.mediaId, size: 0, variants: [], savedAt: f.savedAt || 0 };
        cur.size += Number(f.size) || 0;
        cur.variants.push(f.variant);
        cur.savedAt = Math.max(cur.savedAt, f.savedAt || 0);
        if (f.name && !cur.name) cur.name = f.name;
        map[f.mediaId] = cur;
      });
      Object.keys(map).forEach(function (id) {
        var m = metas && metas[id] ? metas[id] : {};
        var row = map[id];
        row.name = m.name || row.name || 'Media';
        row.kind = m.kind || 'image';
        row.mime = m.mime || '';
        row.conversationId = m.conversationId || '';
        row.messageId = m.messageId || '';
        row.width = m.width || null;
        row.height = m.height || null;
        row.durationMs = m.durationMs || 0;
        row.remoteUrl = m.remoteUrl || '';
        row.hasOriginal = row.variants.indexOf('original') !== -1;
      });
      return Object.keys(map).map(function (id) { return map[id]; }).sort(function (a, b) { return b.savedAt - a.savedAt; });
    };
    if (dbFailed || typeof indexedDB === 'undefined') {
      var metasMem = {};
      memoryMeta.forEach(function (m) { metasMem[m.mediaId] = m; });
      return Promise.resolve(collect(Array.from(memoryFiles.values()), metasMem));
    }
    return Promise.all([idbGetAll(STORE_FILES), idbGetAll(STORE_META)]).then(function (all) {
      var metas = {};
      (all[1] || []).forEach(function (m) { metas[m.mediaId] = m; });
      return collect(all[0], metas);
    }).catch(function () { return []; });
  }

  function remove(mediaIdValue) {
    if (!mediaIdValue) return Promise.resolve();
    revokeMedia(mediaIdValue);
    if (dbFailed || typeof indexedDB === 'undefined') {
      ['thumb', 'preview', 'original'].forEach(function (v) { memoryFiles.delete(mediaIdValue + ':' + v); });
      memoryMeta.delete(mediaIdValue);
      emit('removed', { mediaId: mediaIdValue });
      return Promise.resolve();
    }
    return Promise.all(['thumb', 'preview', 'original'].map(function (v) {
      return idbDelete(STORE_FILES, mediaIdValue + ':' + v).catch(function () {});
    })).then(function () { return idbDelete(STORE_META, mediaIdValue).catch(function () {}); })
      .then(function () { emit('removed', { mediaId: mediaIdValue }); });
  }

  function clearTemp() {
    if (dbFailed || typeof indexedDB === 'undefined') {
      Array.from(memoryFiles.keys()).forEach(function (key) {
        var rec = memoryFiles.get(key);
        if (rec && !rec.pinned) { revokeKey(key); memoryFiles.delete(key); }
      });
      emit('cleared', { scope: 'temp' });
      return Promise.resolve();
    }
    return idbGetAll(STORE_FILES).then(function (files) {
      var deletes = [];
      (files || []).forEach(function (f) {
        if (f.pinned) return;
        revokeKey(f.key);
        deletes.push(idbDelete(STORE_FILES, f.key).catch(function () {}));
      });
      return Promise.all(deletes);
    }).then(function () {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'ALIX_MEDIA_PURGE' });
        }
      } catch (e) {}
      emit('cleared', { scope: 'temp' });
    });
  }

  function clearConversation(conversationId) {
    if (!conversationId) return Promise.resolve();
    if (dbFailed || typeof indexedDB === 'undefined') {
      Array.from(memoryFiles.values()).forEach(function (rec) {
        if (rec.conversationId === conversationId && !rec.pinned) revokeKey(rec.key);
      });
      return Promise.resolve();
    }
    return idbGetAll(STORE_FILES).then(function (files) {
      var deletes = [];
      (files || []).forEach(function (f) {
        if (f.conversationId !== conversationId || f.pinned) return;
        revokeKey(f.key);
        deletes.push(idbDelete(STORE_FILES, f.key).catch(function () {}));
      });
      return Promise.all(deletes);
    }).then(function () {
      return listUploads().then(function (list) {
        var deletes = [];
        (list || []).forEach(function (u) {
          if (u.conversationId === conversationId) deletes.push(deleteUpload(u.id));
        });
        return Promise.all(deletes);
      });
    }).catch(function () {});
  }

  function clearAllOffline() {
    return idbGetAll(STORE_FILES).then(function (files) {
      var deletes = [];
      (files || []).forEach(function (f) {
        if (!f.pinned) return;
        revokeKey(f.key);
        deletes.push(idbDelete(STORE_FILES, f.key).catch(function () {}));
      });
      return Promise.all(deletes);
    }).then(function () {
      if (dbFailed || typeof indexedDB === 'undefined') {
        Array.from(memoryFiles.keys()).forEach(function (key) {
          var rec = memoryFiles.get(key);
          if (rec && rec.pinned) { revokeKey(key); memoryFiles.delete(key); }
        });
      }
      emit('cleared', { scope: 'saved' });
    }).catch(function () {});
  }

  /* ------------------------------------------------------ media processing --- */

  function encodeCanvas(canvas, quality, type) {
    return new Promise(function (resolve) {
      try {
        canvas.toBlob(function (blob) { resolve(blob || null); }, type || (WEBP ? 'image/webp' : 'image/jpeg'), quality);
      } catch (e) { resolve(null); }
    });
  }
  function scaledCanvas(source, sw, sh, maxSide) {
    var scale = Math.min(1, maxSide / Math.max(sw || 1, sh || 1));
    var w = Math.max(1, Math.round((sw || 1) * scale));
    var h = Math.max(1, Math.round((sh || 1) * scale));
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (ctx) ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  }
  function loadImageSource(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        resolve({ img: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, cleanup: function () { URL.revokeObjectURL(url); } });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('This image could not be read.'));
      };
      img.src = url;
    });
  }
  function prepareImage(file) {
    if (!file || !/^image\//.test(file.type || '')) return Promise.resolve(null);
    return loadImageSource(file).then(function (src) {
      var width = src.width, height = src.height;
      var thumbCanvas = scaledCanvas(src.img, width, height, 420);
      var previewCanvas = scaledCanvas(src.img, width, height, 1440);
      return Promise.all([
        encodeCanvas(thumbCanvas, 0.78),
        encodeCanvas(previewCanvas, 0.84),
      ]).then(function (blobs) {
        src.cleanup();
        return { thumb: blobs[0], preview: blobs[1], width: width, height: height, durationMs: 0 };
      });
    }).catch(function () { return null; });
  }
  function probeVideo(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var video = document.createElement('video');
      var done = false;
      function finish(result) {
        if (done) return;
        done = true;
        video.removeAttribute('src');
        try { video.load(); } catch (e) {}
        try { video.remove(); } catch (e) {}
        URL.revokeObjectURL(url);
        resolve(result || null);
      }
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      video.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      video.addEventListener('loadedmetadata', function () {
        finish({
          width: video.videoWidth || null,
          height: video.videoHeight || null,
          durationMs: isFinite(video.duration) ? Math.round(video.duration * 1000) : 0,
        });
      });
      video.addEventListener('error', function () { finish(null); });
      setTimeout(function () { finish(null); }, 5000);
      document.body.appendChild(video);
      video.src = url;
    });
  }
  function prepareVideo(file) {
    if (!file || !/^video\//.test(file.type || '')) return Promise.resolve(null);
    var frame = window.AlixThumbs && window.AlixThumbs.extractFromFile
      ? window.AlixThumbs.extractFromFile(file).catch(function () { return null; })
      : Promise.resolve(null);
    return Promise.all([frame, probeVideo(file)]).then(function (all) {
      var blob = all[0];
      var meta = all[1] || {};
      return { thumb: blob || null, preview: null, width: meta.width || null, height: meta.height || null, durationMs: meta.durationMs || 0 };
    });
  }

  /* ----------------------------------------------------------------- API --- */

  function ensurePersistent() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        return navigator.storage.persisted().then(function (yes) {
          if (yes) return true;
          return navigator.storage.persist().catch(function () { return false; });
        }).catch(function () { return false; });
      }
    } catch (e) {}
    return Promise.resolve(false);
  }

  async function estimate() {
    try {
      if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate();
    } catch (e) {}
    return {};
  }

  window.AlixMedia = {
    version: '1.0.0',
    mediaId: mediaId,
    variantUrl: variantUrl,
    online: online,
    connection: connection,
    getSettings: getSettings,
    setLimitMB: setLimitMB,
    ensurePersistent: ensurePersistent,
    estimate: estimate,
    load: load,
    loadVariant: loadVariant,
    prefetch: prefetch,
    getCached: getCached,
    peekUrl: peekUrl,
    hasLocal: hasLocal,
    saveOffline: saveOffline,
    unpin: unpin,
    isPinned: isPinned,
    seed: seed,
    remove: remove,
    clearTemp: clearTemp,
    clearConversation: clearConversation,
    clearAllOffline: clearAllOffline,
    stats: stats,
    listSaved: listSaved,
    queueUpload: queueUpload,
    listUploads: listUploads,
    deleteUpload: deleteUpload,
    prepareImage: prepareImage,
    prepareVideo: prepareVideo,
    formatBytes: function (n) {
      n = Number(n) || 0;
      if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
      if (n >= 1024) return Math.round(n / 1024) + ' KB';
      return n + ' B';
    },
  };

  // Ask the browser/WebView for persistent storage and clear stale incomplete
  // records from any interrupted earlier session.
  try { ensurePersistent(); } catch (e) {}
  openDb().then(function () {
    return idbGetAll(STORE_FILES).then(function (files) {
      var stale = (files || []).filter(function (f) { return f.complete === 0; });
      return Promise.all(stale.map(function (f) {
        revokeKey(f.key);
        return idbDelete(STORE_FILES, f.key).catch(function () {});
      }));
    });
  }).catch(function () {});
})();
