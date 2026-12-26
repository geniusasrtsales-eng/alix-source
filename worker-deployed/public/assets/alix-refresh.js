/**
 * ALIX refresh layer — conversation media previews and message-type previews.
 *
 * The inbox row used to show raw text like "Photo", "Voice message" or a bare
 * file name. This layer paints a compact, typed preview for every row using
 * the real conversation data:
 *   text, voice, photo (thumbnail), video (thumbnail), document, shared post
 *   or reel, call / missed call and empty conversations.
 * It also adds the online indicator from the presence API. No data is
 * fabricated: everything comes from /api/conversations, /api/chat/attachments
 * and /api/presence.
 */
(function () {
  'use strict';
  if (window.__alixRefresh) return;
  window.__alixRefresh = true;

  var state = {
    convs: null,
    meId: null,
    atts: {},
    online: {},
    loading: false,
    scheduled: false,
    onlineAt: 0,
    meRequested: false,
  };

  var ICONS = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0"/><path d="M12 17v4M8.5 21h7"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.6" cy="9.6" r="1.5"/><path d="m20.5 16-4.8-4.6a1.6 1.6 0 0 0-2.2 0L5 19.4"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.4 4.2-2.4a.9.9 0 0 1 1.3.8v6.4a.9.9 0 0 1-1.3.8l-4.2-2.4"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2.8H7a2 2 0 0 0-2 2v14.4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 2.8V8h5"/><path d="M8.5 13h7M8.5 16.5h5"/></svg>',
    post: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M7.8 8.6h8.4M7.8 12.3h8.4M7.8 16h5"/></svg>',
    reel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3.5" width="18" height="17" rx="4"/><path d="M3.4 8.3h17.2"/><path d="m8.2 3.7 2.3 4.5M14.4 3.7l2.3 4.5"/><path d="m10.6 11.6 4.3 2.6-4.3 2.6z"/></svg>',
    call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.6 3.2h2.6l1.6 4-2 1.4a12.4 12.4 0 0 0 6.8 6.8l1.4-2 4 1.6v2.6A2.6 2.6 0 0 1 18.4 20C11 19.4 4.6 13 4 5.8a2.6 2.6 0 0 1 2.6-2.6Z"/></svg>',
    missed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.6 3.2h2.6l1.6 4-2 1.4a12.4 12.4 0 0 0 6.8 6.8l1.4-2 4 1.6v2.6A2.6 2.6 0 0 1 18.4 20C11 19.4 4.6 13 4 5.8a2.6 2.6 0 0 1 2.6-2.6Z"/><path d="m14.5 3.5 5 5M19.5 3.5l-5 5"/></svg>',
  };

  function isMessages() {
    return location.pathname === '/messages' || location.pathname === '/messages/';
  }

  function getJSON(url) {
    return fetch(url, { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function rows() {
    return Array.prototype.slice.call(document.querySelectorAll('main ul.flex.flex-col > li > a[href^="/messages/"]'));
  }

  function convId(a) {
    var m = /\/messages\/([^/?#]+)/.exec((a && a.getAttribute('href')) || '');
    return m ? decodeURIComponent(m[1]) : '';
  }

  function lastKey(conv) {
    var last = conv && conv.lastMessage;
    if (!last) return 'empty';
    return String(last.createdAt || '') + '|' + String(last.body || '') + '|' + String(last.senderId || '');
  }

  /* ---------- data ---------- */

  function ensureMe() {
    if (state.meId || state.meRequested) return;
    state.meRequested = true;
    getJSON('/api/auth/session').then(function (data) {
      var user = data && (data.user || data);
      if (user && user.id) {
        state.meId = user.id;
        schedule();
      } else {
        state.meRequested = false;
      }
    });
  }

  function setConversations(map) {
    if (!map) return;
    state.convs = map;
    ensureMe();
    prefetchMedia();
    schedule();
  }

  /* Warm the local (IndexedDB) thumbnail cache for every conversation whose
     last message is a photo or video, so rows render instantly and offline. */
  function prefetchMedia() {
    if (!state.convs || !window.AlixMedia || typeof AlixMedia.loadVariant !== 'function') return;
    Object.keys(state.convs).forEach(function (id) {
      var conv = state.convs[id];
      var last = conv && conv.lastMessage;
      if (!last) return;
      var raw = String(last.body || '').trim();
      var lower = raw.toLowerCase();
      if (lower !== 'photo' && lower !== 'video') return;
      attachmentsFor(conv).then(function (items) {
        var att = mediaAttachmentFor(items, raw);
        if (!att) return;
        AlixMedia.loadVariant(mediaSpec(att), 'thumb').catch(function () {});
      });
    });
  }

  var convRetryAt = 0;
  function loadConvs() {
    if (state.loading || Date.now() < convRetryAt) return;
    state.loading = true;
    getJSON('/api/conversations').then(function (data) {
      state.loading = false;
      if (!data || !Array.isArray(data.items)) {
        convRetryAt = Date.now() + 5000;
        setTimeout(function () { if (isMessages()) loadConvs(); }, 5100);
        return;
      }
      convRetryAt = 0;
      if (data && Array.isArray(data.items)) {
        var map = {};
        data.items.forEach(function (c) { map[c.id] = c; });
        state.convs = map;
        prefetchMedia();
      }
      ensureMe();
      refreshPresence();
      schedule();
    });
  }

  function rowConv(a) {
    var id = convId(a);
    if (!id || !state.convs) return null;
    return state.convs[id] || null;
  }

  function attachmentsFor(conv) {
    if (!conv || !conv.id) return Promise.resolve([]);
    var key = lastKey(conv);
    var entry = state.atts[conv.id];
    if (entry && entry.key === key) return entry.promise;
    entry = { key: key, items: null };
    entry.promise = getJSON('/api/chat/attachments?conversation=' + encodeURIComponent(conv.id)).then(function (d) {
      entry.items = (d && Array.isArray(d.items)) ? d.items : [];
      return entry.items;
    });
    state.atts[conv.id] = entry;
    return entry.promise;
  }

  function refreshPresence() {
    if (!state.convs) return;
    if (Date.now() - state.onlineAt < 20000 && state.onlineAt) return;
    var ids = [];
    var seen = {};
    Object.keys(state.convs).forEach(function (id) {
      var c = state.convs[id];
      if (!c || c.isGroup || c.title) return;
      (c.participants || []).forEach(function (p) {
        if (p && p.id && !seen[p.id]) { seen[p.id] = true; ids.push(p.id); }
      });
    });
    if (!ids.length) return;
    state.onlineAt = Date.now();
    getJSON('/api/presence?user_ids=' + encodeURIComponent(ids.slice(0, 40).join(','))).then(function (data) {
      if (data && data.users) {
        state.online = data.users;
        schedule();
      }
    });
  }

  /* ---------- preview classification ---------- */

  function classify(raw, att) {
    var text = raw.trim();
    var lower = text.toLowerCase();
    if (!text) return { type: 'text', icon: '', label: '' };
    if (/^voice message$/.test(lower)) return { type: 'voice', icon: 'mic', label: text };
    if (/^photo$/.test(lower)) return { type: 'photo', icon: 'image', label: text };
    if (/^video$/.test(lower)) return { type: 'video', icon: 'video', label: text };
    if (/missed\b.*\b(call|voice|video)\b/.test(lower)) return { type: 'missed', icon: 'missed', label: text, missed: true };
    if (/^(you:\s*)?(voice call|video call|audio call|call ended|call)\b/.test(lower)) {
      return { type: 'call', icon: /video/.test(lower) ? 'video' : 'call', label: text };
    }
    if (/^(you:\s*)?(shared|sent)\b/.test(lower) && /\b(post|reel|video|story|moment)\b/.test(lower)) {
      return { type: 'share', icon: /\b(reel|video)\b/.test(lower) ? 'reel' : 'post', label: text };
    }
    if (att && att.kind === 'file' && att.name && (att.name === text || ('you: ' + att.name).toLowerCase() === lower)) {
      return { type: 'file', icon: 'doc', label: text };
    }
    return { type: 'text', icon: '', label: text };
  }

  function mediaAttachmentFor(items, raw) {
    if (!items || !items.length) return null;
    var lower = raw.trim().toLowerCase();
    var wantKind = lower === 'photo' ? 'image' : lower === 'video' ? 'video' : null;
    if (wantKind) {
      for (var i = items.length - 1; i >= 0; i--) {
        if (items[i] && items[i].kind === wantKind) return items[i];
      }
      return null;
    }
    for (var j = items.length - 1; j >= 0; j--) {
      var it = items[j];
      if (it && it.kind === 'file' && it.name && it.name === raw.trim()) return it;
    }
    return null;
  }

  function mediaSpec(att) {
    var base = '/api/chat/attachment/' + att.id;
    return {
      id: att.id,
      kind: att.kind === 'video' ? 'video' : 'image',
      url: base,
      thumbUrl: base + '?variant=thumb',
      previewUrl: att.kind === 'image' ? base + '?variant=preview' : '',
      name: att.name || '',
      mime: att.mime || '',
    };
  }

  function attachThumb(img, att, opts) {
    opts = opts || {};
    var base = '/api/chat/attachment/' + att.id;
    var fallback = base + '?variant=thumb';
    var failed = false;
    img.addEventListener('error', function () {
      if (failed) return;
      failed = true;
      if (opts.onFail) opts.onFail();
      else img.remove();
    });
    img.addEventListener('load', function () {
      if (opts.onLoad) opts.onLoad();
    });
    if (window.AlixMedia && AlixMedia.loadVariant) {
      var spec = mediaSpec(att);
      AlixMedia.loadVariant(spec, 'thumb').then(function (res) {
        if (res && res.url) {
          img.src = res.url;
          if (att.kind === 'image' && res.blob && res.actualVariant === 'original' && AlixMedia.prepareImage && AlixMedia.seed) {
            AlixMedia.prepareImage(res.blob).then(function (made) {
              if (made && made.thumb) {
                try { AlixMedia.seed(spec, { thumb: made.thumb }); } catch (e) {}
                if (navigator.onLine) {
                  fetch('/api/chat/attachment/' + encodeURIComponent(att.id) + '/variant?variant=thumb', {
                    method: 'POST', credentials: 'include', headers: { 'Content-Type': made.thumb.type || 'image/jpeg' }, body: made.thumb,
                  }).catch(function () {});
                }
              }
            }).catch(function () {});
          }
        } else {
          img.src = fallback;
        }
      }).catch(function () { img.src = fallback; });
    } else {
      img.src = fallback;
    }
  }

  function paint(p, conv, meId) {
    if (!p) return;
    if (!conv) return;
    meId = meId || state.meId;
    var last = conv.lastMessage;
    var lk = lastKey(conv);
    var entry = state.atts[conv.id];
    var items = entry && entry.key === lk ? entry.items : null;
    var raw = last ? String(last.body || '').replace(/\s+/g, ' ').trim() : '';
    var att = mediaAttachmentFor(items, raw);
    var key = conv.id + '|' + lk + '|' + (meId || '') + '|' + (att ? att.id : (items ? 'noatt' : 'wait'));
    if (p.dataset.alixPreview === key && p.__alixConv === conv) return;
    if (p.classList.contains('amx-typing-text')) {
      p.__alixConv = conv;
      p.__alixMe = meId;
      return;
    }
    p.dataset.alixPreview = key;
    p.__alixConv = conv;
    p.__alixMe = meId;

    var mine = meId && last && String(last.senderId) === String(meId);
    var prefix = mine ? 'You: ' : conv.isGroup && last ? (last.senderName || 'Member') + ': ' : '';
    p.classList.remove('is-empty', 'is-missed', 'is-media', 'is-voice', 'is-file', 'is-share', 'is-call');
    p.textContent = '';

    if (!last) {
      var empty = document.createElement('span');
      empty.className = 'alix-prev-txt is-empty-txt';
      empty.textContent = 'No messages yet';
      p.appendChild(empty);
      p.classList.add('is-empty');
      return;
    }

    var info = classify(raw, att);
    var icon = document.createElement('span');
    icon.className = 'alix-prev-ic';
    if (info.icon && ICONS[info.icon]) icon.innerHTML = ICONS[info.icon];
    else icon.hidden = true;

    if (info.type === 'photo' || info.type === 'video') {
      p.classList.add('is-media', info.type === 'photo' ? 'is-photo' : 'is-video');
      // The row shows only the real thumbnail (or a calm placeholder). It
      // never prints the words "Photo" / "Video" as the preview text.
      if(conv.isGroup)p.appendChild(document.createTextNode(prefix));
      var kindLabel = info.type === 'video' ? 'Shared video' : 'Shared photo';
      function paintFallback() {
        var fb = document.createElement('span');
        fb.className = 'alix-list-media is-fallback';
        fb.setAttribute('role', 'img');
        fb.setAttribute('aria-label', kindLabel);
        fb.innerHTML = ICONS[info.icon] || '';
        if (imgRef && imgRef.parentNode) imgRef.parentNode.replaceChild(fb, imgRef);
      }
      var imgRef = null;
      if (att) {
        var img = document.createElement('img');
        imgRef = img;
        img.className = 'alix-list-media is-loading';
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.setAttribute('aria-label', kindLabel);
        attachThumb(img, att, {
          onLoad: function () { img.classList.remove('is-loading'); img.classList.add('is-loaded'); },
          onFail: paintFallback,
        });
        p.appendChild(img);
      } else {
        var ph = document.createElement('span');
        ph.className = 'alix-list-media ' + (items ? 'is-fallback' : 'is-skeleton');
        if (items) {
          ph.setAttribute('role', 'img');
          ph.setAttribute('aria-label', kindLabel);
          ph.innerHTML = info.icon && ICONS[info.icon] ? ICONS[info.icon] : '';
        } else {
          ph.setAttribute('aria-hidden', 'true');
        }
        p.appendChild(ph);
      }
      if (!items) ensureAtt(conv);
      return;
    }

    if (att && info.type === 'file') {
      p.classList.add('is-file');
      if (info.icon) p.appendChild(icon);
      var ft = document.createElement('span');
      ft.className = 'alix-prev-txt';
      ft.textContent = prefix + info.label;
      p.appendChild(ft);
      return;
    }

    if (info.icon) p.appendChild(icon);
    if (info.type === 'voice') p.classList.add('is-voice');
    if (info.type === 'missed' || info.missed) p.classList.add('is-missed');
    if (info.type === 'share') p.classList.add('is-share');
    if (info.type === 'call') p.classList.add('is-call');

    var txt = document.createElement('span');
    txt.className = 'alix-prev-txt';
    txt.textContent = prefix + info.label;
    p.appendChild(txt);

    // Load attachments once per conversation to catch document previews that
    // look like plain text until we know the last message is a file.
    if (!items && (info.type === 'text' || info.type === 'photo' || info.type === 'video')) {
      if (info.type !== 'photo' && info.type !== 'video') ensureAtt(conv);
    }
  }

  function ensureAtt(conv) {
    attachmentsFor(conv).then(function (items) {
      if (!items || !items.length) return;
      var last = conv && conv.lastMessage;
      if (!last) return;
      var raw = String(last.body || '').replace(/\s+/g, ' ').trim();
      var lower = raw.toLowerCase();
      var relevant = lower === 'photo' || lower === 'video';
      if (!relevant && items.some(function (it) { return it && it.kind === 'file' && it.name === raw; })) relevant = true;
      if (!relevant) return;
      rows().forEach(function (a) {
        var p = a.querySelector('.min-w-0.flex-1 > p:last-of-type');
        if (p && p.__alixConv === conv) {
          p.dataset.alixPreview = '';
          paint(p, conv, state.meId);
        }
      });
    });
  }

  function repaint(p) {
    if (!p) return;
    var conv = p.__alixConv || null;
    if (!conv) return;
    delete p.dataset.alixPreview;
    paint(p, conv, p.__alixMe || state.meId);
  }

  /* ---------- row decoration (thumbnails + online dot) ---------- */

  function enhance() {
    state.scheduled = false;
    try {
      if (!isMessages()) return;
      if (!state.convs) { loadConvs(); return; }
      rows().forEach(function (a) {
        var conv = rowConv(a);
        if (!conv) return;
        var p = a.querySelector('.min-w-0.flex-1 > p:last-of-type');
        if (p) paint(p, conv, state.meId);

        var li = a.closest('li');
        if (!li) return;
        var online = false;
        if (!conv.isGroup && !conv.title && conv.participants && conv.participants[0]) {
          var peer = state.online[conv.participants[0].id];
          online = !!(peer && peer.online);
        }
        var dot = li.querySelector('.alix-online-dot');
        if (online && !dot) {
          dot = document.createElement('span');
          dot.className = 'alix-online-dot';
          dot.setAttribute('title', 'Online');
          dot.setAttribute('aria-label', 'Online');
          li.appendChild(dot);
        } else if (!online && dot) {
          dot.remove();
        }
      });
      refreshPresence();
    } catch (err) {
      // Never take the inbox down because of this layer.
    }
  }

  function schedule() {
    if (state.scheduled) return;
    state.scheduled = true;
    requestAnimationFrame(enhance);
  }

  var lastHref = location.href;

  function boot() {
    ensureMe();
    if (isMessages()) loadConvs();
    if ('MutationObserver' in window) {
      new MutationObserver(function () {
        if (location.href !== lastHref) {
          lastHref = location.href;
          state.atts = {};
          state.onlineAt = 0;
          if (isMessages()) loadConvs();
        }
        if (isMessages()) schedule();
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener('popstate', function () { setTimeout(schedule, 120); });
    window.addEventListener('online', function () { if (isMessages()) schedule(); });
    if (isMessages()) schedule();
  }

  window.AlixPreview = {
    paint: paint,
    repaint: repaint,
    setConversations: setConversations,
    refresh: schedule,
    prefetch: prefetchMedia,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
