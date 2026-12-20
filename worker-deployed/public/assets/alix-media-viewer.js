/**
 * ALIX media viewer.
 *
 * Full-screen viewer for chat images and videos.
 *  - Shared-element open and close transitions (FLIP from the chat thumbnail).
 *  - Blurred thumbnail immediately, then preview, then original.
 *  - Pinch zoom, double-tap zoom, pan, swipe-down dismiss, swipe left/right.
 *  - Back gesture / hardware back support through history.pushState.
 *  - Offline playback from AlixMedia cache, save-for-offline, download, share.
 *  - Video playback is stopped and media resources are released on close.
 */
(function () {
  'use strict';
  if (window.AlixMediaViewer) return;

  var ICONS = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>',
    bookmarkOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.4 10.7 7.2-4.2"/><path d="m8.4 13.3 7.2 4.2"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>',
  };

  var state = null;
  var mo = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function reduced() { return !!(mo && mo.matches); }
  function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function escAttr(v) { return escHtml(v).replace(/'/g, '&#39;'); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function fmtBytes(n) {
    if (window.AlixMedia && AlixMedia.formatBytes) return AlixMedia.formatBytes(n);
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  function fmtDuration(ms) {
    var s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (!s) return '';
    var m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }
  function variantUrl(url, variant) {
    if (!url) return '';
    if (window.AlixMedia && AlixMedia.variantUrl) return AlixMedia.variantUrl({ url: url }, variant) || '';
    try {
      var u = new URL(url, location.href);
      var chatMatch = /^\/api\/chat\/attachment\/[0-9A-Z]{26}$/.test(u.pathname);
      var mediaMatch = /^\/media\/[0-9A-Z]{26}$/.test(u.pathname);
      if (!chatMatch && !mediaMatch) return '';
      if (variant === 'preview' && !chatMatch) return '';
      u.searchParams.set('variant', variant);
      return u.pathname + u.search;
    } catch (e) {}
    return '';
  }

  function normalize(item) {
    if (!item) return null;
    if (item.kind === 'audio' || item.kind === 'file') return null;
    var url = item.url || item.src || '';
    if (!url) return null;
    var mime = item.mime || item.mimeType || '';
    var kind = item.kind === 'video' || /^video\//.test(mime) || /\.(mp4|webm|mov)(\?|#|$)/i.test(url) ? 'video' : 'image';
    var thumb = item.thumbUrl || item.poster || variantUrl(url, 'thumb');
    if (thumb === url) thumb = variantUrl(url, 'thumb') || '';
    var preview = item.previewUrl || variantUrl(url, 'preview');
    if (preview === url) preview = '';
    return {
      raw: item,
      id: String(item.id || item.mediaId || (window.AlixMedia ? AlixMedia.mediaId({ url: url }) : '') || ''),
      kind: kind,
      url: url,
      thumbUrl: thumb || '',
      previewUrl: preview || '',
      name: item.name || '',
      caption: item.caption || '',
      mime: mime || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
      size: Number(item.size) || 0,
      width: item.width || null,
      height: item.height || null,
      durationMs: Number(item.durationMs) || 0,
      conversationId: item.conversationId || '',
      messageId: item.messageId || '',
      position: Number(item._position) || 0,
    };
  }
  function specFor(item) {
    return {
      id: item.id,
      kind: item.kind,
      url: item.url,
      thumbUrl: item.thumbUrl,
      previewUrl: item.previewUrl,
      name: item.name,
      caption: item.caption,
      mime: item.mime,
      size: item.size,
      width: item.width,
      height: item.height,
      durationMs: item.durationMs,
      conversationId: item.conversationId,
      messageId: item.messageId,
    };
  }
  function fileName(item) {
    if (item.name) return item.name;
    var ext = item.kind === 'video' ? 'mp4' : 'jpg';
    var base = item.id || 'alix-media';
    return base + '.' + ext;
  }

  /* --------------------------------------------------------------- build --- */

  function buildOverlay() {
    var root = document.createElement('div');
    root.id = 'alix-media-viewer';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Media viewer');
    root.innerHTML =
      '<div class="axmv-backdrop" data-backdrop></div>' +
      '<div class="axmv-stage" data-stage>' +
      '  <div class="axmv-blur" data-blur></div>' +
      '</div>' +
      '<div class="axmv-spinner" aria-hidden="true"></div>' +
      '<div class="axmv-top">' +
      '  <button type="button" class="axmv-btn" data-close aria-label="Close viewer" title="Close">' + ICONS.close + '</button>' +
      '  <span class="axmv-title" data-title></span>' +
      '  <span class="axmv-actions">' +
      '    <button type="button" class="axmv-btn" data-save aria-label="Save for offline" title="Save for offline">' + ICONS.bookmark + '</button>' +
      '    <button type="button" class="axmv-btn" data-download aria-label="Download" title="Download">' + ICONS.download + '</button>' +
      '    <button type="button" class="axmv-btn" data-share aria-label="Share" title="Share">' + ICONS.share + '</button>' +
      '    <button type="button" class="axmv-btn" data-info aria-label="Image information" title="Information">' + ICONS.info + '</button>' +
      '  </span>' +
      '</div>' +
      '<div class="axmv-bottom" data-bottom>' +
      '  <div class="axmv-caption" data-caption></div>' +
      '  <div class="axmv-count" data-count></div>' +
      '</div>' +
      '<div class="axmv-error" data-error hidden><p></p><button type="button" data-retry>Try again</button></div>' +
      '<div class="axmv-sheet" data-sheet></div>' +
      '<div class="axmv-toast" data-toast role="status" aria-live="polite"></div>';
    return root;
  }

  function findSourceEl(item) {
    if (!item || !item.id) return null;
    var nodes = document.querySelectorAll('[data-media-id]');
    for (var i = 0; i < nodes.length; i += 1) {
      if (nodes[i].getAttribute('data-media-id') === item.id) {
        var rect = nodes[i].getBoundingClientRect();
        if (rect.width > 4 && rect.height > 4) return nodes[i];
      }
    }
    return null;
  }
  function visibleRect(rect) {
    return rect && rect.width > 4 && rect.height > 4 && rect.right > -40 && rect.left < window.innerWidth + 40 && rect.bottom > -40 && rect.top < window.innerHeight + 40;
  }
  function sourceRect(sourceEl) {
    if (!sourceEl || !sourceEl.getBoundingClientRect) return null;
    if (sourceEl.isConnected === false) return null;
    var rect = sourceEl.getBoundingClientRect();
    return visibleRect(rect) ? rect : null;
  }

  /* ---------------------------------------------------------------- open --- */

  function open(options) {
    var opts = options || {};
    var list = opts.items || (opts.url ? [opts] : null);
    if (!list || !list.length) return;
    var items = [];
    for (var i = 0; i < list.length; i += 1) {
      var n = normalize(list[i]);
      if (n) items.push(n);
    }
    if (!items.length) return;
    var index = clamp(Number(opts.index) || 0, 0, items.length - 1);

    if (state) closeNow();

    var scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    var prevOverflow = document.body.style.overflow;
    var lastFocus = document.activeElement;
    var token = 'alixmv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

    var root = buildOverlay();
    document.body.appendChild(root);

    state = {
      root: root,
      backdrop: root.querySelector('[data-backdrop]'),
      stage: root.querySelector('[data-stage]'),
      blur: root.querySelector('[data-blur]'),
      spinner: root.querySelector('.axmv-spinner'),
      title: root.querySelector('[data-title]'),
      caption: root.querySelector('[data-caption]'),
      count: root.querySelector('[data-count]'),
      errorBox: root.querySelector('[data-error]'),
      errorText: root.querySelector('[data-error] p'),
      sheet: root.querySelector('[data-sheet]'),
      toast: root.querySelector('[data-toast]'),
      items: items,
      index: index,
      token: token,
      historyPushed: false,
      sourceEl: opts.sourceEl || findSourceEl(items[index]),
      onClose: typeof opts.onClose === 'function' ? opts.onClose : null,
      lastFocus: lastFocus,
      prevOverflow: prevOverflow,
      scrollY: scrollY,
      closing: false,
      openedAt: nowMs(),
      zoom: 1,
      tx: 0,
      ty: 0,
      pointers: new Map(),
      gesture: null,
      lastTap: null,
      tapTimer: 0,
      slowTimer: 0,
      toastTimer: 0,
      closeTimer: 0,
      navLock: false,
      infoOpen: false,
      chromeHidden: false,
      pinned: false,
      current: null,
      spec: null,
      blurUrl: '',
      wasPlayingOnHide: false,
      timers: [],
    };

    // Static controls.
    root.querySelector('[data-close]').addEventListener('click', function () { requestClose('button'); });
    root.querySelector('[data-retry]').addEventListener('click', retryCurrent);
    root.querySelector('[data-save]').addEventListener('click', toggleOffline);
    root.querySelector('[data-download]').addEventListener('click', downloadCurrent);
    root.querySelector('[data-share]').addEventListener('click', shareCurrent);
    root.querySelector('[data-info]').addEventListener('click', function () { toggleInfo(!state.infoOpen); });
    root.querySelector('[data-sheet]').addEventListener('click', function (event) {
      if (event.target.closest('[data-sheet-close]')) toggleInfo(false);
    });
    root.addEventListener('click', function (event) {
      if (event.target.hasAttribute && event.target.hasAttribute('data-backdrop')) {
        if (!state || state.closing) return;
        if (state.infoOpen) { toggleInfo(false); return; }
        root.classList.toggle('axmv-chrome-hidden');
      }
    });

    bindGestures();

    document.body.style.overflow = 'hidden';
    try {
      history.pushState({ alixMediaViewer: token }, '', location.href);
      state.historyPushed = true;
    } catch (e) { state.historyPushed = false; }

    requestAnimationFrame(function () {
      if (!state || state.token !== token) return;
      state.root.classList.add('is-open');
      showItem(index, { sourceEl: state.sourceEl, first: true });
    });

    var closeBtn = root.querySelector('[data-close]');
    try { closeBtn.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ----------------------------------------------------------- item show --- */

  function showItem(index, opts) {
    opts = opts || {};
    if (!state || state.closing) return;
    var item = state.items[index];
    if (!item) return;
    state.index = index;
    state.navLock = false;
    state.errorBox.hidden = true;
    state.root.classList.remove('is-slow', 'axmv-chrome-hidden');
    state.chromeHidden = false;
    state.pinned = false;
    clearSlow();
    if (state.infoOpen) toggleInfo(false);
    cleanupCurrent();
    resetViewInstant();
    setBlurUrl('');

    state.spec = specFor(item);
    state.sourceEl = opts.sourceEl || findSourceEl(item);
    state.item = item;
    updateChrome();
    updateSaveButton(false);
    refreshPinned();

    if (item.kind === 'video') startVideo(item);
    else startImage(item, opts);
  }

  function updateChrome() {
    if (!state) return;
    var item = state.items[state.index];
    var title = item.caption || item.name || (item.kind === 'video' ? 'Video' : 'Photo');
    state.title.textContent = String(title).slice(0, 90);
    state.caption.textContent = item.caption || '';
    state.caption.style.display = item.caption ? '' : 'none';
    state.count.textContent = state.items.length > 1 ? ((state.index + 1) + ' / ' + state.items.length) : '';
  }

  function setBlurUrl(url) {
    if (!state) return;
    state.blurUrl = url || '';
    if (url) {
      state.blur.style.backgroundImage = 'url("' + String(url).replace(/"/g, '\\"') + '")';
      state.blur.classList.add('is-on');
    } else {
      state.blur.style.backgroundImage = '';
      state.blur.classList.remove('is-on');
    }
  }
  function hideBlur() {
    if (!state) return;
    state.blur.classList.remove('is-on');
  }
  function showSlow() {
    if (!state) return;
    clearSlow();
    state.slowTimer = setTimeout(function () {
      if (!state || state.closing) return;
      var cur = state.current;
      if (cur && cur.shown) return;
      state.root.classList.add('is-slow');
    }, 260);
  }
  function clearSlow() {
    if (!state) return;
    if (state.slowTimer) { clearTimeout(state.slowTimer); state.slowTimer = 0; }
    state.root.classList.remove('is-slow');
  }
  function toast(text) {
    if (!state) return;
    state.toast.textContent = text;
    state.toast.classList.add('is-on');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      if (state && state.toast) state.toast.classList.remove('is-on');
    }, 2300);
  }

  /* ----------------------------------------------------------- image path --- */

  function initialImageUrl(item, spec) {
    if (window.AlixMedia && spec.id) {
      var cached = AlixMedia.peekUrl(spec.id, 'original') || AlixMedia.peekUrl(spec.id, 'preview') || AlixMedia.peekUrl(spec.id, 'thumb');
      if (cached) return cached;
    }
    if (!navigator.onLine) return '';
    if (item.thumbUrl) return item.thumbUrl;
    if (item.previewUrl) return item.previewUrl;
    return item.url || '';
  }

  function imageReady(img, timeout) {
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () { finish(false); }, timeout || 1200);
      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok);
      }
      if (img.complete && img.naturalWidth > 0) {
        if (img.decode) img.decode().then(function () { finish(true); }, function () { finish(img.naturalWidth > 0); });
        else finish(true);
        return;
      }
      img.addEventListener('load', function () { finish(true); }, { once: true });
      img.addEventListener('error', function () { finish(false); }, { once: true });
    });
  }
  function probeImage(url, timeout) {
    return new Promise(function (resolve) {
      if (!url) { resolve(false); return; }
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { finish(false); }, timeout || 8000);
      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok);
      }
      img.onload = function () {
        if (img.decode) img.decode().then(function () { finish(true); }, function () { finish(true); });
        else finish(true);
      };
      img.onerror = function () { finish(false); };
      img.src = url;
    });
  }

  function startImage(item, opts) {
    var img = document.createElement('img');
    img.className = 'axmv-media is-hidden';
    img.alt = item.name || item.caption || (item.kind === 'video' ? 'Video' : 'Photo');
    img.draggable = false;
    img.decoding = 'async';
    state.stage.appendChild(img);

    var cur = {
      kind: 'image',
      item: item,
      spec: state.spec,
      el: img,
      shown: false,
      revealed: false,
      isFinal: false,
      appliedUrl: '',
      abort: null,
      enterFrom: null,
    };
    state.current = cur;
    if (opts && opts.enterFrom) cur.enterFrom = opts.enterFrom;

    var thumb = '';
    if (window.AlixMedia && item.id) thumb = AlixMedia.peekUrl(item.id, 'thumb') || '';
    if (!thumb && navigator.onLine) thumb = item.thumbUrl || '';
    if (thumb) setBlurUrl(thumb);
    showSlow();

    var startUrl = initialImageUrl(item, state.spec);
    if (startUrl) {
      img.src = startUrl;
      cur.appliedUrl = startUrl;
      imageReady(img, 500).then(function (ok) {
        if (!state || state.current !== cur || state.closing) return;
        if (!ok) return; // loader callback will reveal it
        img.classList.remove('is-hidden');
        var cachedOriginal = (window.AlixMedia && item.id && AlixMedia.peekUrl(item.id, 'original') === startUrl) || startUrl === item.url;
        cur.appliedUrl = startUrl;
        cur.isFinal = !!cachedOriginal;
        cur.shown = true;
        cur.revealed = true;
        clearSlow();
        animateIn(img, cur, opts && opts.first !== false);
        if (cachedOriginal) hideBlur();
        if (cur.enterFrom) slideIn(img, cur.enterFrom);
      });
    }

    // Progressive loader (deduplicated with the image request above).
    var loaderOpts = {
      signal: null,
      onThumb: function (res) {
        if (!state || state.current !== cur || state.closing) return;
        if (res && res.url) setBlurUrl(res.url);
        if (res && res.actualVariant === 'original') applyImage(cur, res, true);
      },
      onPreview: function (res) {
        if (!state || state.current !== cur || state.closing) return;
        if (res && res.url) applyImage(cur, res, false);
      },
      onOriginal: function (res) {
        if (!state || state.current !== cur || state.closing) return;
        if (res && res.url) applyImage(cur, res, true);
      },
      onError: function (err) {
        if (!state || state.current !== cur || state.closing) return;
        if (err && (err.code === 'aborted' || err.name === 'AbortError')) return;
        if (cur.shown) { toast('Showing a lower quality preview'); return; }
        showError(err);
      },
    };
    if (window.AlixMedia) {
      AlixMedia.load(state.spec, loaderOpts).then(function (final) {
        if (!state || state.current !== cur || state.closing) return;
        if (final && final.blob) cur.blobSize = final.blob.size;
      }).catch(function () {});
    } else {
      loadDirect(item, cur);
    }
  }

  // Fallback when the media store is unavailable.
  function loadDirect(item, cur) {
    if (cur.appliedUrl === item.url && cur.shown) { cur.isFinal = true; hideBlur(); clearSlow(); return; }
    probeImage(item.url, 12000).then(function (ok) {
      if (!state || state.current !== cur || state.closing) return;
      if (ok) applyImage(cur, { url: item.url, blob: null, actualVariant: 'original' }, true);
      else showError(new Error('Could not load this media.'));
    });
  }

  function applyImage(cur, res, isFinal) {
    if (!state || state.current !== cur || state.closing || !res || !res.url) return;
    if (cur.appliedUrl === res.url && (!isFinal || cur.isFinal)) return;
    var img = cur.el;
    if (cur.shown) {
      // Swap seamlessly: decode the new pixels off-screen, then replace src.
      probeImage(res.url, 9000).then(function (ok) {
        if (!state || state.current !== cur || state.closing) return;
        if (!ok) {
          if (isFinal) handleFailure(new Error('This image could not be read.'), cur);
          return;
        }
        img.src = res.url;
        cur.appliedUrl = res.url;
        if (isFinal) {
          cur.isFinal = true;
          cur.blobSize = res.blob ? res.blob.size : cur.blobSize;
          hideBlur();
          clearSlow();
          if (state.infoOpen) renderInfo();
        }
      });
      return;
    }
    // First reveal.
    img.src = res.url;
    cur.appliedUrl = res.url;
    cur.isFinal = !!isFinal;
    cur.blobSize = res.blob ? res.blob.size : cur.blobSize;
    imageReady(img, 9000).then(function (ok) {
      if (!state || state.current !== cur || state.closing) return;
      if (!ok) { handleFailure(new Error('This image could not be read.'), cur); return; }
      img.classList.remove('is-hidden');
      cur.shown = true;
      cur.revealed = true;
      if (isFinal) { hideBlur(); clearSlow(); }
      animateIn(img, cur, true);
      if (cur.enterFrom) slideIn(img, cur.enterFrom);
    });
  }

  function handleFailure(err, cur) {
    if (!state || state.current !== cur || state.closing) return;
    if (cur.shown) { toast('Showing a lower quality preview'); return; }
    showError(err);
  }

  function animateIn(el, cur, allowShared) {
    if (!state || reduced()) return;
    if (cur && cur.enterFrom) return;
    var rect = allowShared !== false ? sourceRect(state.sourceEl) : null;
    if (!rect) return;
    var finalRect = el.getBoundingClientRect();
    if (!finalRect || finalRect.width < 2 || finalRect.height < 2) return;
    var dx = (rect.left + rect.width / 2) - (finalRect.left + finalRect.width / 2);
    var dy = (rect.top + rect.height / 2) - (finalRect.top + finalRect.height / 2);
    var sx = rect.width / finalRect.width;
    var sy = rect.height / finalRect.height;
    if (!isFinite(sx) || !isFinite(sy)) return;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    el.style.transition = 'none';
    el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sx + ',' + sy + ')';
    state.stage.classList.add('is-gesturing');
    void el.offsetWidth;
    requestAnimationFrame(function () {
      if (!state || !el.isConnected) return;
      el.style.transition = '';
      el.style.transform = 'translate3d(0,0,0) scale(1,1)';
    });
    var timer = setTimeout(function () {
      if (!state) return;
      state.stage.classList.remove('is-gesturing');
      if (state.current && state.current.el === el && state.zoom === 1 && state.tx === 0 && state.ty === 0) el.style.transform = '';
    }, 330);
    state.timers.push(timer);
  }
  function slideIn(el, dirSign) {
    if (!state || reduced()) return;
    var w = window.innerWidth || 360;
    el.style.transition = 'none';
    el.style.transform = 'translate3d(' + (dirSign * w * 0.28) + 'px,0,0)';
    el.style.opacity = '0.4';
    void el.offsetWidth;
    requestAnimationFrame(function () {
      if (!state || !el.isConnected) return;
      el.style.transition = '';
      el.style.opacity = '';
      el.style.transform = 'translate3d(0,0,0) scale(1,1)';
    });
    var timer = setTimeout(function () {
      if (state && state.current && state.current.el === el && state.zoom === 1) el.style.transform = '';
    }, 260);
    state.timers.push(timer);
  }

  /* ----------------------------------------------------------- video path --- */

  function startVideo(item) {
    var wrap = document.createElement('div');
    wrap.className = 'axmv-video-wrap';
    var video = document.createElement('video');
    video.className = 'axmv-media is-hidden';
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    if (item.thumbUrl) video.poster = item.thumbUrl;
    wrap.appendChild(video);
    state.stage.appendChild(wrap);

    var cur = {
      kind: 'video',
      item: item,
      spec: state.spec,
      el: wrap,
      video: video,
      shown: false,
      revealed: false,
      isFinal: false,
      abort: null,
      ownUrl: '',
      prefetchTimer: 0,
      revealedPosition: false,
      resumeOnShow: false,
    };
    state.current = cur;

    var thumb = '';
    if (window.AlixMedia && item.id) thumb = AlixMedia.peekUrl(item.id, 'thumb') || '';
    if (!thumb && navigator.onLine) thumb = item.thumbUrl || '';
    if (thumb) setBlurUrl(thumb);
    showSlow();

    // Cache the poster thumbnail in the background for offline blur.
    if (window.AlixMedia && item.id && navigator.onLine) {
      AlixMedia.loadVariant(state.spec, 'thumb').then(function (res) {
        if (!state || state.current !== cur || state.closing || !res) return;
        if (!cur.video.poster) setBlurUrl(res.url);
      }).catch(function () {});
    }

    if (item.position > 0.2) item._resumeAt = item.position;

    video.addEventListener('loadedmetadata', function () {
      if (!state || state.current !== cur) return;
      if (item._resumeAt && isFinite(video.duration)) {
        try { video.currentTime = Math.min(item._resumeAt, video.duration - 0.1); } catch (e) {}
        item._resumeAt = 0;
      }
      if (!cur.revealed) {
        video.classList.remove('is-hidden');
        cur.revealed = true;
        cur.shown = true;
        animateIn(video, cur, true);
        if (cur.enterFrom) slideIn(video, cur.enterFrom);
      }
      if (state.infoOpen) renderInfo();
    });
    video.addEventListener('loadeddata', function () {
      if (!state || state.current !== cur) return;
      if (!cur.revealed) {
        video.classList.remove('is-hidden');
        cur.revealed = true;
        cur.shown = true;
        animateIn(video, cur, true);
      }
    });
    video.addEventListener('canplay', function () {
      if (!state || state.current !== cur) return;
      cur.isFinal = true;
      clearSlow();
      hideBlur();
    });
    video.addEventListener('playing', function () {
      if (!state || state.current !== cur) return;
      cur.shown = true;
      cur.isFinal = true;
      clearSlow();
      hideBlur();
      video.classList.remove('is-hidden');
    });
    video.addEventListener('waiting', function () {
      if (!state || state.current !== cur || state.closing || video.paused) return;
      state.root.classList.add('is-slow');
    });
    video.addEventListener('error', function () {
      if (!state || state.current !== cur || state.closing) return;
      if (!cur.shown) showError(new Error('This video could not be played.'));
    });

    function useSource(url, local) {
      if (!state || state.current !== cur || state.closing) return;
      video.src = url;
      try {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
      if (!local) schedulePrefetch(cur);
    }

    if (!navigator.onLine) {
      if (window.AlixMedia && item.id) {
        AlixMedia.getCached(item.id, 'original').then(function (rec) {
          if (!state || state.current !== cur || state.closing) return;
          if (rec) useSource(rec.url, true);
          else showError({ code: 'offline', message: 'You are offline.' });
        }).catch(function () {
          if (state && state.current === cur) showError({ code: 'offline', message: 'You are offline.' });
        });
      } else {
        showError({ code: 'offline', message: 'You are offline.' });
      }
      return;
    }

    if (window.AlixMedia && item.id) {
      AlixMedia.getCached(item.id, 'original').then(function (rec) {
        if (!state || state.current !== cur || state.closing) return;
        if (rec) useSource(rec.url, true);
        else {
          cur.blobSize = item.size || 0;
          useSource(item.url, false);
        }
      }).catch(function () {
        if (state && state.current === cur && !state.closing) useSource(item.url, false);
      });
    } else {
      useSource(item.url, false);
    }
  }

  function schedulePrefetch(cur) {
    if (!state || !window.AlixMedia) return;
    var c = AlixMedia.connection ? AlixMedia.connection() : {};
    if (c.saveData) return;
    if (cur.item.size && cur.item.size > 80 * 1048576) return;
    clearTimeout(cur.prefetchTimer);
    cur.prefetchTimer = setTimeout(function () {
      if (!state || state.current !== cur || state.closing || !navigator.onLine) return;
      AlixMedia.prefetch(cur.spec).catch(function () {});
    }, 3000);
    state.timers.push(cur.prefetchTimer);
  }

  function pauseVideoForSwitch(cur) {
    if (!cur || cur.kind !== 'video') return;
    var v = cur.video;
    if (!v) return;
    try {
      if (isFinite(v.currentTime) && v.currentTime > 0) cur.item.position = v.currentTime;
      v.pause();
    } catch (e) {}
    cur.resumeOnShow = false;
  }
  function releaseVideo(cur) {
    if (!cur) return;
    clearTimeout(cur.prefetchTimer);
    var v = cur.video;
    if (!v) return;
    try {
      v.pause();
      v.removeAttribute('src');
      while (v.firstChild) v.removeChild(v.firstChild);
      v.load();
    } catch (e) {}
    cur.video = null;
  }

  /* ------------------------------------------------------------- gestures --- */

  function resetViewInstant() {
    if (!state) return;
    state.zoom = 1;
    state.tx = 0;
    state.ty = 0;
    state.pointers.clear();
    state.gesture = null;
    if (state.backdrop) state.backdrop.style.opacity = '';
    if (state.stage) {
      state.stage.classList.remove('is-gesturing');
      state.stage.style.transition = '';
      state.stage.style.transform = '';
    }
  }
  function resetZoom(animate) {
    if (!state) return;
    state.zoom = 1;
    state.tx = 0;
    state.ty = 0;
    if (!animate) state.stage.classList.add('is-gesturing');
    applyTransform();
    if (!animate) {
      requestAnimationFrame(function () {
        if (state) state.stage.classList.remove('is-gesturing');
      });
    }
  }
  function currentMedia() {
    if (!state || !state.current) return null;
    return state.current.kind === 'image' ? state.current.el : null;
  }
  function applyTransform() {
    if (!state) return;
    var el = currentMedia();
    if (!el) return;
    el.style.transform = 'translate3d(' + state.tx + 'px,' + state.ty + 'px,0) scale(' + state.zoom + ')';
  }
  function clampPan() {
    if (!state) return;
    var el = currentMedia();
    if (!el) return;
    var baseW = el.offsetWidth || 1;
    var baseH = el.offsetHeight || 1;
    var stageW = state.stage.clientWidth || window.innerWidth;
    var stageH = state.stage.clientHeight || window.innerHeight;
    var maxX = Math.max(0, (baseW * state.zoom - stageW) / 2);
    var maxY = Math.max(0, (baseH * state.zoom - stageH) / 2);
    state.tx = clamp(state.tx, -maxX, maxX);
    state.ty = clamp(state.ty, -maxY, maxY);
  }
  function setBackdropForPull(ty) {
    if (!state) return;
    var opacity = 1 - clamp(ty / 520, 0, 0.8);
    state.backdrop.style.opacity = String(opacity);
  }
  function restoreBackdrop() {
    if (!state) return;
    state.backdrop.style.opacity = '';
  }

  function bindGestures() {
    var stage = state.stage;
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerCancel);
    stage.addEventListener('dblclick', function (event) {
      if (!state || state.current.kind !== 'image') return;
      event.preventDefault();
      toggleZoomAt(event.clientX, event.clientY);
    });
    stage.addEventListener('click', function (event) {
      if (!state || state.closing || !state.current || state.current.kind !== 'video') return;
      var cur = state.current;
      if (event.target === stage || event.target === cur.el || event.target === state.blur) {
        state.root.classList.toggle('axmv-chrome-hidden');
        state.chromeHidden = state.root.classList.contains('axmv-chrome-hidden');
      }
    });
  }

  function isUiTarget(target) {
    return !!(target && target.closest && target.closest('button, a, input, .axmv-sheet'));
  }
  function onPointerDown(event) {
    if (!state || state.closing || !state.current || state.current.kind !== 'image') return;
    if (isUiTarget(event.target)) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    try { state.stage.setPointerCapture(event.pointerId); } catch (e) {}
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    clearTimeout(state.tapTimer);
    if (state.pointers.size === 1) {
      state.gesture = {
        mode: 'pending',
        startX: event.clientX,
        startY: event.clientY,
        startTime: nowMs(),
        startZoom: state.zoom,
        startTx: state.tx,
        startTy: state.ty,
        lastX: event.clientX,
        lastY: event.clientY,
        lastTime: nowMs(),
        moved: false,
      };
    } else if (state.pointers.size === 2) {
      var pts = Array.from(state.pointers.values());
      var dx = pts[0].x - pts[1].x;
      var dy = pts[0].y - pts[1].y;
      state.gesture = {
        mode: 'pinch',
        startDist: Math.max(1, Math.hypot(dx, dy)),
        startMid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
        startZoom: state.zoom,
        startTx: state.tx,
        startTy: state.ty,
      };
      state.stage.classList.add('is-gesturing');
      state.lastTap = null;
    }
    event.preventDefault();
  }
  function onPointerMove(event) {
    if (!state || !state.gesture || state.closing) return;
    if (!state.pointers.has(event.pointerId)) return;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    var g = state.gesture;
    var t = nowMs();

    if (g.mode === 'pinch' && state.pointers.size >= 2) {
      var pts = Array.from(state.pointers.values());
      var dx = pts[0].x - pts[1].x;
      var dy = pts[0].y - pts[1].y;
      var dist = Math.max(1, Math.hypot(dx, dy));
      var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      var scale = clamp(g.startZoom * (dist / g.startDist), 1, 5);
      var cx = (state.stage.clientWidth || window.innerWidth) / 2;
      var cy = (state.stage.clientHeight || window.innerHeight) / 2;
      var smx = g.startMid.x - cx;
      var smy = g.startMid.y - cy;
      var cmx = mid.x - cx;
      var cmy = mid.y - cy;
      state.zoom = scale;
      state.tx = cmx - (smx - g.startTx) * (scale / g.startZoom);
      state.ty = cmy - (smy - g.startTy) * (scale / g.startZoom);
      clampPan();
      applyTransform();
      event.preventDefault();
      return;
    }

    if (state.pointers.size !== 1) return;
    var dx2 = event.clientX - g.startX;
    var dy2 = event.clientY - g.startY;
    var dt = Math.max(1, t - g.startTime);
    var vx = (event.clientX - (g.lastX != null ? g.lastX : event.clientX)) / Math.max(1, t - (g.lastTime || t));
    var vy = (event.clientY - (g.lastY != null ? g.lastY : event.clientY)) / Math.max(1, t - (g.lastTime || t));
    g.lastX = event.clientX;
    g.lastY = event.clientY;
    g.lastTime = t;
    g.lastVx = vx;
    g.lastVy = vy;

    if (g.mode === 'pending') {
      if (Math.abs(dx2) < 6 && Math.abs(dy2) < 6) return;
      g.moved = true;
      if (state.zoom > 1.01) g.mode = 'pan';
      else if (Math.abs(dy2) > Math.abs(dx2) * 1.15) {
        g.mode = dy2 > 0 ? 'dismiss' : 'locked';
      } else if (Math.abs(dx2) > Math.abs(dy2) * 1.15) {
        g.mode = 'swipe';
      } else {
        g.mode = 'locked';
      }
      if (g.mode !== 'locked') {
        state.stage.classList.add('is-gesturing');
        state.lastTap = null;
      }
    }
    if (g.mode === 'pan') {
      state.tx = g.startTx + dx2;
      state.ty = g.startTy + dy2;
      clampPan();
      applyTransform();
      event.preventDefault();
    } else if (g.mode === 'dismiss') {
      var pull = Math.max(0, dy2);
      state.tx = dx2 * 0.28;
      state.ty = pull;
      state.zoom = Math.max(0.86, 1 - pull / 1500);
      applyTransform();
      setBackdropForPull(pull);
      event.preventDefault();
    } else if (g.mode === 'swipe') {
      var resist = dx2;
      if ((state.index === 0 && dx2 > 0) || (state.index === state.items.length - 1 && dx2 < 0)) resist = dx2 * 0.28;
      state.tx = resist;
      applyTransform();
      event.preventDefault();
    }
  }
  function onPointerUp(event) {
    if (!state || !state.gesture || state.closing) return;
    if (!state.pointers.has(event.pointerId)) return;
    state.pointers.delete(event.pointerId);
    try { state.stage.releasePointerCapture(event.pointerId); } catch (e) {}
    var g = state.gesture;
    var t = nowMs();

    if (g.mode === 'pinch') {
      if (state.pointers.size === 1) {
        var left = Array.from(state.pointers.values())[0];
        state.gesture = {
          mode: 'pan',
          startX: left.x,
          startY: left.y,
          startTime: t,
          startZoom: state.zoom,
          startTx: state.tx,
          startTy: state.ty,
          lastX: left.x,
          lastY: left.y,
          lastTime: t,
          moved: true,
        };
        return;
      }
      state.pointers.clear();
      state.gesture = null;
      state.stage.classList.remove('is-gesturing');
      if (state.zoom <= 1.02) resetZoom(true);
      else { clampPan(); applyTransform(); }
      return;
    }

    if (state.pointers.size > 0) return;
    state.pointers.clear();
    state.gesture = null;

    if (g.mode === 'pending') {
      state.stage.classList.remove('is-gesturing');
      handleTap(event.clientX, event.clientY);
      return;
    }
    var dx = event.clientX - g.startX;
    var dy = event.clientY - g.startY;
    var dt = Math.max(1, t - g.startTime);
    var vx = dx / dt;
    var vy = dy / dt;

    if (g.mode === 'dismiss') {
      if (state.ty > 110 || vy > 0.55) {
        state.stage.classList.remove('is-gesturing');
        requestClose('swipe');
      } else {
        snapBack();
      }
      return;
    }
    if (g.mode === 'swipe') {
      var dir = dx < 0 ? 1 : -1;
      var canNav = dir === 1 ? state.index < state.items.length - 1 : state.index > 0;
      if (canNav && (Math.abs(dx) > 70 || (Math.abs(dx) > 24 && Math.abs(vx) > 0.45))) {
        navigate(dir, dx);
      } else {
        snapBack();
      }
      return;
    }
    // pan or locked
    state.stage.classList.remove('is-gesturing');
    if (g.mode === 'pan') {
      if (state.zoom <= 1.02) resetZoom(true);
      else { clampPan(); applyTransform(); }
    } else {
      restoreBackdrop();
      applyTransform();
    }
  }
  function onPointerCancel(event) {
    if (!state) return;
    state.pointers.delete(event.pointerId);
    if (state.pointers.size === 0) {
      state.gesture = null;
      state.stage.classList.remove('is-gesturing');
      if (!state.closing) snapBack();
    }
  }
  function snapBack() {
    if (!state) return;
    state.stage.classList.remove('is-gesturing');
    state.zoom = Math.max(1, state.zoom);
    if (state.zoom <= 1.02) { state.zoom = 1; state.tx = 0; state.ty = 0; }
    else clampPan();
    applyTransform();
    restoreBackdrop();
  }
  function handleTap(x, y) {
    if (!state) return;
    var last = state.lastTap;
    var t = nowMs();
    if (last && t - last.time < 320 && Math.abs(x - last.x) < 32 && Math.abs(y - last.y) < 32) {
      state.lastTap = null;
      clearTimeout(state.tapTimer);
      toggleZoomAt(x, y);
      return;
    }
    state.lastTap = { time: t, x: x, y: y };
    clearTimeout(state.tapTimer);
    state.tapTimer = setTimeout(function () {
      if (!state || state.closing) return;
      state.lastTap = null;
      state.root.classList.toggle('axmv-chrome-hidden');
      state.chromeHidden = state.root.classList.contains('axmv-chrome-hidden');
    }, 260);
  }
  function toggleZoomAt(clientX, clientY) {
    if (!state || state.current.kind !== 'image') return;
    if (state.zoom > 1.05) { resetZoom(true); return; }
    var target = 2.5;
    var rect = state.stage.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = clientX - cx;
    var dy = clientY - cy;
    state.tx = dx - ((dx - state.tx) / state.zoom) * target;
    state.ty = dy - ((dy - state.ty) / state.zoom) * target;
    state.zoom = target;
    state.stage.classList.remove('is-gesturing');
    clampPan();
    applyTransform();
  }

  /* ----------------------------------------------------------- navigation --- */

  function navigate(dir, dx) {
    if (!state || state.navLock) return;
    var next = state.index + dir;
    if (next < 0 || next >= state.items.length) {
      snapBack();
      return;
    }
    state.navLock = true;
    var cur = state.current;
    var el = cur && (cur.kind === 'image' ? cur.el : null);
    var left = dir === 1;
    if (cur) { pauseVideoForSwitch(cur); if (cur.video) releaseVideo(cur); }
    var sourceForNext = findSourceEl(state.items[next]);
    var finish = function () {
      if (!state || state.closing) return;
      showItem(next, { sourceEl: sourceForNext, enterFrom: left ? 1 : -1 });
      requestAnimationFrame(function () {
        if (!state) return;
        state.stage.classList.remove('axmv-animating');
      });
    };
    var w = window.innerWidth || 360;
    if (el && !reduced()) {
      state.stage.classList.remove('is-gesturing');
      el.style.transition = '';
      el.style.transform = 'translate3d(' + (left ? -w : w) + 'px,0,0) scale(1)';
      state.stage.classList.add('axmv-animating');
      var timer = setTimeout(finish, 190);
      state.timers.push(timer);
    } else {
      finish();
    }
  }
  function retryCurrent() {
    if (!state || state.closing) return;
    state.errorBox.hidden = true;
    showItem(state.index, { sourceEl: state.sourceEl, first: false });
  }

  /* ----------------------------------------------------------- error state --- */

  function showError(err) {
    if (!state || state.closing) return;
    clearSlow();
    state.root.classList.remove('is-slow');
    var offline = !navigator.onLine || (err && err.code === 'offline');
    var msg;
    if (offline) msg = 'This media is not available offline. Connect to the internet and try again.';
    else if (err && (err.status === 404 || err.status === 403)) msg = 'This media is no longer available.';
    else if (err && err.status === 401) msg = 'Your session has ended. Sign in again to view this media.';
    else if (err && /read|corrupt/i.test(err.message || '')) msg = 'This file could not be opened. It may be damaged.';
    else msg = 'Could not load this media. Check your connection and try again.';
    state.errorText.textContent = msg;
    state.errorBox.hidden = false;
    state.errorBox.querySelector('[data-retry]').style.display = offline ? 'none' : '';
  }

  /* ------------------------------------------------------------- actions --- */

  function refreshPinned() {
    if (!state || !state.spec || !state.spec.id || !window.AlixMedia) { updateSaveButton(false); return; }
    var id = state.spec.id;
    var token = state.token;
    var index = state.index;
    AlixMedia.isPinned(id).then(function (pinned) {
      if (!state || state.token !== token || state.index !== index) return;
      state.pinned = !!pinned;
      updateSaveButton(state.pinned);
      if (state.infoOpen) renderInfo();
    }).catch(function () {});
  }
  function updateSaveButton(pinned) {
    if (!state) return;
    var btn = state.root.querySelector('[data-save]');
    if (!btn) return;
    btn.classList.toggle('is-saved', !!pinned);
    btn.innerHTML = pinned ? ICONS.bookmarkOn : ICONS.bookmark;
    btn.setAttribute('aria-label', pinned ? 'Remove offline copy' : 'Save for offline');
    btn.title = pinned ? 'Remove offline copy' : 'Save for offline';
  }
  function toggleOffline() {
    if (!state || !state.spec) return;
    if (!window.AlixMedia) { toast('Offline saving is not available here'); return; }
    var btn = state.root.querySelector('[data-save]');
    var spec = state.spec;
    var token = state.token;
    var index = state.index;
    var willSave = !state.pinned;
    btn.disabled = true;
    toast(willSave ? 'Saving for offline…' : 'Removing offline copy…');
    var task = willSave ? AlixMedia.saveOffline(spec) : AlixMedia.unpin(spec.id);
    task.then(function () {
      if (!state || state.token !== token) return;
      if (state.index === index) {
        state.pinned = willSave;
        updateSaveButton(willSave);
        if (state.infoOpen) renderInfo();
      }
      toast(willSave ? 'Saved for offline' : 'Removed offline copy');
    }).catch(function (err) {
      var isOffline = err && err.code === 'offline';
      var isQuota = err && (err.name === 'QuotaExceededError' || err.code === 22);
      toast(isOffline ? 'Connect to the internet to save offline' : isQuota ? 'Not enough storage on this device' : 'Could not save for offline');
    }).finally(function () {
      btn.disabled = false;
    });
  }
  function downloadCurrent() {
    if (!state || !state.item) return;
    var item = state.item;
    var spec = state.spec;
    toast('Preparing download…');
    var done = function (res) {
      if (!res || !res.url) { toast('Could not download this media'); return; }
      try {
        var a = document.createElement('a');
        a.href = res.url;
        a.download = fileName(item);
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
        if (state) toast('Download started');
      } catch (e) { toast('Could not download this media'); }
    };
    if (window.AlixMedia) {
      AlixMedia.loadVariant(spec, 'original').then(done).catch(function (err) {
        if (!state) return;
        toast(err && err.code === 'offline' ? 'Connect to the internet to download this media' : 'Could not download this media');
      });
    } else {
      done({ url: item.url });
    }
  }
  function shareCurrent() {
    if (!state || !state.item) return;
    var item = state.item;
    var spec = state.spec;
    var text = item.caption || item.name || 'ALIX media';
    function shareWith(res) {
      var blob = res && res.blob;
      var file = null;
      if (blob && window.File) {
        try { file = new File([blob], fileName(item), { type: blob.type || item.mime || 'application/octet-stream' }); } catch (e) { file = null; }
      }
      if (navigator.share) {
        var payload;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) payload = { files: [file], title: fileName(item), text: text };
        else payload = { title: fileName(item), text: text };
        try {
          navigator.share(payload).then(function () { if (state) toast('Shared'); }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            if (state) toast('Sharing is not supported here');
          });
        } catch (e) { if (state) toast('Sharing is not supported here'); }
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText && item.url && /^https?:/i.test(item.url)) {
        navigator.clipboard.writeText(item.url).then(function () { if (state) toast('Link copied'); }).catch(function () {
          if (state) toast('Sharing is not supported here');
        });
      } else if (state) {
        toast('Sharing is not supported here');
      }
    }
    if (window.AlixMedia) {
      AlixMedia.loadVariant(spec, 'original').then(shareWith).catch(function () { shareWith(null); });
    } else {
      shareWith(null);
    }
  }
  function toggleInfo(open) {
    if (!state) return;
    state.infoOpen = !!open;
    state.sheet.classList.toggle('is-open', state.infoOpen);
    if (state.infoOpen) renderInfo();
  }
  function renderInfo() {
    if (!state || !state.item) return;
    var item = state.item;
    var cur = state.current || {};
    var w = item.width, h = item.height, dur = item.durationMs;
    if (cur.kind === 'image' && cur.el) {
      w = cur.el.naturalWidth || w;
      h = cur.el.naturalHeight || h;
    }
    if (cur.kind === 'video' && cur.video) {
      w = cur.video.videoWidth || w;
      h = cur.video.videoHeight || h;
      dur = isFinite(cur.video.duration) ? Math.round(cur.video.duration * 1000) : dur;
    }
    var size = cur.blobSize || item.size;
    var dims = (w && h) ? (w + ' \u00D7 ' + h) : '';
    var extra = cur.kind === 'video' ? (fmtDuration(dur) || '') : dims;
    var cached = false;
    if (window.AlixMedia && item.id) cached = !!AlixMedia.peekUrl(item.id, 'original');
    var rows = [
      ['Name', item.name || fileName(item)],
      ['Type', item.mime || item.kind],
      ['Size', size ? fmtBytes(size) : 'Unknown'],
    ];
    if (dims) rows.push(['Dimensions', dims]);
    if (cur.kind === 'video' && fmtDuration(dur)) rows.push(['Duration', fmtDuration(dur)]);
    rows.push(['Offline', state.pinned ? 'Saved on this device' : 'Not saved']);
    rows.push(['Availability', cached ? 'On this device' : (navigator.onLine ? 'Online' : 'Needs connection')]);
    if (item.messageId) rows.push(['Message', String(item.messageId).slice(0, 12)]);
    var html = '<h3>Media information</h3>';
    rows.forEach(function (r) {
      html += '<div class="axmv-info-row"><span>' + escHtml(r[0]) + '</span><strong>' + escHtml(r[1]) + '</strong></div>';
    });
    html += '<button type="button" class="axmv-sheet-close" data-sheet-close>Close</button>';
    state.sheet.innerHTML = html;
    // Keep extra unused var lint quiet.
    void extra;
  }

  /* --------------------------------------------------------------- close --- */

  function cleanupCurrent() {
    if (!state) return;
    state.timers.forEach(function (t) { clearTimeout(t); });
    state.timers = [];
    var cur = state.current;
    if (!cur) return;
    if (cur.abort) { try { cur.abort.abort(); } catch (e) {} cur.abort = null; }
    if (cur.kind === 'video') {
      pauseVideoForSwitch(cur);
      releaseVideo(cur);
    }
    if (cur.el && cur.el.parentNode) cur.el.parentNode.removeChild(cur.el);
    state.current = null;
  }
  function finishCloseNow() {
    if (!state) return;
    var s = state;
    if (s.closeTimer) { clearTimeout(s.closeTimer); s.closeTimer = 0; }
    cleanupCurrent();
    if (s.root && s.root.parentNode) s.root.parentNode.removeChild(s.root);
    state = null;
    document.body.style.overflow = s.prevOverflow || '';
    try {
      if (window.scrollY !== s.scrollY) window.scrollTo(0, s.scrollY);
    } catch (e) {}
    var target = s.sourceEl && s.sourceEl.isConnected ? s.sourceEl : s.lastFocus;
    if (target && target.focus) { try { target.focus({ preventScroll: true }); } catch (e) {} }
    if (s.onClose) { try { s.onClose(); } catch (e) {} }
  }
  function closeNow() {
    if (!state) return;
    if (state.historyPushed && history.state && history.state.alixMediaViewer === state.token) {
      try { history.back(); } catch (e) {}
    }
    finishCloseNow();
  }
  function requestClose(reason) {
    if (!state || state.closing) return;
    if (reduced()) { closeNow(); return; }
    var s = state;
    s.closing = true;
    clearTimeout(s.tapTimer);
    clearTimeout(s.slowTimer);
    s.root.classList.remove('is-slow');
    if (s.infoOpen) toggleInfo(false);
    if (s.current && s.current.abort) { try { s.current.abort.abort(); } catch (e) {} }
    if (s.current && s.current.kind === 'video') {
      pauseVideoForSwitch(s.current);
      releaseVideo(s.current);
    }
    var cur = s.current;
    var el = cur && cur.kind === 'image' ? cur.el : null;
    var target = s.sourceEl && s.sourceEl.isConnected ? s.sourceEl : findSourceEl(s.items[s.index]);
    if (target) s.sourceEl = target;
    var rect = sourceRect(s.sourceEl);
    var finalRect = el ? el.getBoundingClientRect() : null;
    var animateShared = !!(el && rect && finalRect && !reduced() && reason !== 'swipe' && s.zoom <= 1.01);
    var total = 240;

    if (animateShared) {
      var dx = (rect.left + rect.width / 2) - (finalRect.left + finalRect.width / 2);
      var dy = (rect.top + rect.height / 2) - (finalRect.top + finalRect.height / 2);
      var sx = rect.width / finalRect.width;
      var sy = rect.height / finalRect.height;
      var targetTransform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + sx + ',' + sy + ')';
      el.style.transition = 'none';
      el.style.transform = 'translate3d(' + s.tx + 'px,' + s.ty + 'px,0) scale(' + s.zoom + ')';
      s.stage.classList.remove('is-gesturing');
      s.stage.classList.add('axmv-animating');
      void el.offsetWidth;
      requestAnimationFrame(function () {
        if (!state || state.token !== s.token) return;
        el.style.transition = '';
        el.style.transform = targetTransform;
      });
      s.root.classList.remove('is-open');
      s.backdrop.style.opacity = '0';
      s.title.parentNode.style.opacity = '0';
      s.root.querySelector('[data-bottom]').style.opacity = '0';
      total = 260;
    } else {
      s.root.classList.remove('is-open');
      s.backdrop.style.opacity = '0';
      s.title.parentNode.style.opacity = '0';
      s.root.querySelector('[data-bottom]').style.opacity = '0';
      if (cur && cur.el) {
        cur.el.style.transition = 'transform .2s ease, opacity .2s ease';
        cur.el.style.opacity = '0';
        cur.el.style.transform = 'scale(.94)';
      }
      total = 210;
    }
    if (s.historyPushed && history.state && history.state.alixMediaViewer === s.token) {
      try { history.back(); } catch (e) {}
    }
    s.closeTimer = setTimeout(function () {
      finishCloseNow();
    }, total);
  }

  /* -------------------------------------------------------------- global --- */

  window.addEventListener('popstate', function () {
    if (!state) return;
    if (state.closing) return;
    requestClose('history');
  });
  document.addEventListener('keydown', function (event) {
    if (!state) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose('key');
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate(-1, 80);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate(1, -80);
    } else if (event.key === ' ' && state.current && state.current.kind === 'video' && state.current.video) {
      event.preventDefault();
      var v = state.current.video;
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (!state || !state.current || state.current.kind !== 'video') return;
    var v = state.current.video;
    if (!v) return;
    if (document.hidden) {
      state.wasPlayingOnHide = !v.paused;
      if (!v.paused) v.pause();
    } else if (state.wasPlayingOnHide) {
      state.wasPlayingOnHide = false;
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }
  });
  window.addEventListener('offline', function () {
    if (state) toast('You are offline. Saved media stays available.');
  });

  window.addEventListener('alix-media-open', function (event) {
    var detail = event.detail;
    if (!detail) return;
    if (detail.items && detail.items.length) open(detail);
    else {
      var item = detail;
      if (!item.thumbUrl && item.poster) item.thumbUrl = item.poster;
      open({ items: [item], index: 0, sourceEl: item.sourceEl || document.activeElement });
    }
  });

  // Fallback for legacy chat attachments (React-rendered `.ax-chat-att`).
  document.addEventListener('click', function (event) {
    var img = event.target && event.target.closest && event.target.closest('.ax-chat-att img');
    if (!img || img.closest('button')) return;
    var src = img.getAttribute('src');
    if (!src) return;
    var all = Array.prototype.slice.call(document.querySelectorAll('.ax-chat-att img'));
    var items = all.map(function (node) {
      return { id: node.getAttribute('data-media-id') || '', url: node.getAttribute('src'), kind: 'image' };
    }).filter(function (it) { return it.url; });
    var index = all.indexOf(img);
    open({ items: items.length ? items : [{ url: src, kind: 'image' }], index: Math.max(0, index), sourceEl: img });
  });

  window.AlixMediaViewer = {
    open: open,
    close: function () { requestClose('api'); },
    isOpen: function () { return !!state && !state.closing; },
    version: '2.0.0',
  };
})();
