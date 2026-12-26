/* Warm a small number of first-page feed images while Home is loading. */
(function () {
  'use strict';
  if (window.AlixHomePreload) return;
  var pendingImages = new Map();
  function image(url) {
    if (!url) return Promise.resolve();
    if (pendingImages.has(url)) return pendingImages.get(url);
    var work = new Promise(function (resolve, reject) {
      var img = new Image();
      var timer = setTimeout(function () { finish(false); }, 5000);
      function finish(ok) {
        clearTimeout(timer);
        img.onload = img.onerror = null;
        if (ok) resolve(); else reject(new Error('Image unavailable'));
      }
      img.decoding = 'async';
      img.onload = function () { finish(true); };
      img.onerror = function () { finish(false); };
      img.src = url;
    }).finally(function () { pendingImages.delete(url); });
    pendingImages.set(url, work);
    return work;
  }
  function mediaFor(item) {
    if (!item || !item.media) return null;
    return Array.isArray(item.media) ? item.media[0] : item.media;
  }
  function warm(media, saveData) {
    if (!media || !media.url) return Promise.resolve();
    if (media.kind !== 'video') return image(media.url);
    if (media.hasThumbnail !== false && media.thumbUrl && media.thumbUrl !== media.url) {
      return image(media.thumbUrl).catch(function () {
        if (saveData || !window.AlixThumbs) return;
        return window.AlixThumbs.get(Object.assign({}, media, { thumbUrl: null, hasThumbnail: false })).catch(function () {});
      });
    }
    if (saveData || !window.AlixThumbs) return Promise.resolve();
    return window.AlixThumbs.get(media).catch(function () {});
  }
  function prepare(items, signal) {
    if (!Array.isArray(items) || (signal && signal.aborted)) return Promise.resolve();
    var saveData = Boolean(navigator.connection && navigator.connection.saveData);
    var limit = saveData ? 1 : 2;
    var media = items.map(mediaFor).filter(function (item) { return item && item.url; }).slice(0, limit);
    if (!media.length) return Promise.resolve();
    var work = Promise.all(media.map(function (item) { return Promise.resolve().then(function () { if (!signal || !signal.aborted) return warm(item, saveData); }).catch(function () {}); }));
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(finish, 1200);
      function finish() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', finish);
        resolve();
      }
      if (signal) {
        signal.addEventListener('abort', finish, { once: true });
        if (signal.aborted) finish();
      }
      work.then(finish, finish);
    });
  }
  window.AlixHomePreload = { prepare: prepare };
})();
