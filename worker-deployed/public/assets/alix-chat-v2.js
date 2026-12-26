/**
 * ALIX chat surface — one implementation for every conversation.
 */
(function () {
  'use strict';
  if (window.AlixChatV2) return;

  var CSS_ID = 'alix-chat-v2-style';
  var ROOT_ID = 'alix-chat-v2';
  var POLL_MS = 1500;
  // With a live socket, pushes trigger an immediate refresh; the timer is only
  // a safety net, so it can run far less often (a large cut in D1 reads/requests).
  var POLL_LIVE_MS = 8000;
  var TYPING_POLL_MS = 1200;
  var MAX_INPUT = 140;
  var chatAnchors = new Map();
  var BG_KEY = 'alix.chatbg.';
  var BG_ACCOUNT = 'alix.chatbg.v2:';
  var PREFS_KEY = 'alix.chatprefs.';
  var DRAFT_KEY = 'alix.draft.';
  var VERIFIED_PATH = 'M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81C14.67 2.63 13.43 1.75 12 1.75s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34Z';
  var VERIFIED_CHECK = 'm10.59 15.58-3.09-3.09 1.41-1.41 1.68 1.68 4.56-4.56 1.41 1.41-5.97 5.97Z';
  var VERIFIED_COLORS = { blue: '#1D9BF0', gold: '#E8A800', green: '#00A878', violet: '#8B5CF6' };
  function verifiedSvg(color) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + (color || '#1D9BF0') + '" d="' + VERIFIED_PATH + '"/><path fill="#fff" d="' + VERIFIED_CHECK + '"/></svg>'; }

  var api = {
    conversation: function (id) { return get('/api/conversations/' + id); },
    messages: function (id, cursor) {
      return get('/api/conversations/' + id + '/messages?limit=50' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    },
    send: function (id, body, clientId) {
      // Sending clientId:null fails validation. Attachments and voice notes
      // send no client id, which used to make the post fail after the upload.
      var payload = { body: body };
      if (clientId) payload.clientId = clientId;
      var controller = new AbortController();
      var deadline = setTimeout(function () { controller.abort(); }, 20000);
      return fetch('/api/conversations/' + id + '/messages', {
        method: 'POST', credentials: 'include', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw Object.assign(new Error('Message not sent'), { status: res.status });
        return res.json();
      }).finally(function () { clearTimeout(deadline); });
    },
    read: function (id) { return send('POST', '/api/conversations/' + id + '/read', {}); },
    delivered: function (id, messageIds) { return send('POST', '/api/conversations/' + id + '/delivered', { messageIds: messageIds }); },
    presence: function (userIds) { return get('/api/presence?user_ids=' + encodeURIComponent((userIds || []).join(','))); },
    typing: function (id, typing) {
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 3500);
      return fetch('/api/conversations/' + encodeURIComponent(id) + '/typing', {
        method: 'POST', credentials: 'same-origin', keepalive: !typing,
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ typing: typing }),
      }).finally(function () { clearTimeout(timeout); });
    },
    block: function (userId) { return send('POST', '/api/users/' + userId + '/block', {}); },
    report: function (userId) { return send('POST', '/api/reports', { targetType: 'user', targetId: userId, reason: 'reported from chat' }); },
    clear: function (id) { return send('POST', '/api/conversations/' + id + '/clear', {}); },
    extras: function (id) { return get('/api/chat/extras?conversation=' + encodeURIComponent(id)); },
    react: function (messageId, emoji) { return send('POST', '/api/chat/react', { messageId: messageId, emoji: emoji }); },
    edit: function (messageId, body) { return send('POST', '/api/chat/edit', { messageId: messageId, body: body }); },
    remove: function (messageId, forEveryone) { return send('POST', '/api/chat/delete', { messageId: messageId, forEveryone: !!forEveryone }); },
    reply: function (messageId, parentId) { return send('POST', '/api/chat/reply', { messageId: messageId, parentId: parentId }); },
    prefs: function (conversationId, patch) {
      var payload = { conversationId: conversationId };
      Object.keys(patch || {}).forEach(function (k) { payload[k] = patch[k]; });
      return send('POST', '/api/chat/prefs', payload);
    },
    clearAll: function (id) { return send('POST', '/api/chat/clear', { conversationId: id }); },
    groupInfo: function (id) { return get('/api/chat/groups/' + id); },
    groupAdd: function (id, userId) { return send('POST', '/api/chat/groups/' + id + '/members', { userId: userId }); },
    groupRemove: function (id, userId) { return send('POST', '/api/chat/groups/' + id + '/remove', { userId: userId }); },
    groupLeave: function (id) { return send('POST', '/api/chat/groups/' + id + '/leave', {}); },
    groupTitle: function (id, title) { return send('POST', '/api/chat/groups/' + id + '/title', { title: title }); },
    groupPhoto: function (id, form) {
      return fetch('/api/chat/groups/' + id + '/photo', {
        method: 'POST',
        credentials: 'include',
        body: form,
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((typeof data.error === 'string' ? data.error : data.error?.message) || 'Upload failed');
          return data;
        });
      });
    },
    attachments: function (id) { return get('/api/chat/attachments?conversation=' + encodeURIComponent(id)); },
    uploadAttachment: function (conversationId, blob, meta) {
      var qs = '?conversation=' + encodeURIComponent(conversationId) +
        '&kind=' + encodeURIComponent(meta.kind || 'file') +
        '&name=' + encodeURIComponent(meta.name || 'attachment') +
        '&mime=' + encodeURIComponent(meta.mime || 'application/octet-stream') +
        '&duration=' + encodeURIComponent(meta.durationMs || 0);
      return fetch('/api/chat/upload' + qs, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': meta.mime || 'application/octet-stream' },
        body: blob,
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) {
            var err = new Error((data && data.error && data.error.message) || (typeof data.error === 'string' ? data.error : '') || 'Upload failed');
            err.status = r.status;
            throw err;
          }
          return data;
        });
      }, function () {
        var err = new Error('Network error during upload');
        err.network = true;
        throw err;
      });
    },
    uploadVariant: function (attachmentId, variant, blob) {
      if (!attachmentId || !blob) return Promise.resolve(null);
      return fetch('/api/chat/attachment/' + encodeURIComponent(attachmentId) + '/variant?variant=' + encodeURIComponent(variant), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': blob.type || 'image/jpeg' },
        body: blob,
      }).then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return null; });
    },
    attach: function (attachmentId, messageId) {
      return send('POST', '/api/chat/attach', { attachmentId: attachmentId, messageId: messageId });
    },
  };

  function get(url) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 15000);
    return fetch(url, { credentials: 'include', signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .finally(function () { clearTimeout(timeout); });
  }
  function formatSize(bytes) {
    var n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  function formatDuration(ms) {
    var s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (!s) return '';
    var m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }
  var PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>';

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
        resolve();
      } catch (err) { reject(err); }
    });
  }

  function send(method, url, payload) {
    return fetch(url, {
      method: method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload || {}),
    }).then(function (r) {
      if (r.status === 204) return { ok: true };
      return r.json().then(function (data) {
        return r.ok || (data && data.error) ? data : { error: 'Request failed' };
      });
    }).catch(function () { return { error: 'Could not complete request' }; });
  }

  var css = [
    '#' + ROOT_ID + ' { position: fixed; inset: 0; z-index: 55; display: flex; flex-direction: column;',
    '  background: var(--bg, #f6f8fb); height: 100dvh; max-height: 100dvh; overflow: hidden;',
    '  color: var(--text, #101b35); animation: alix-cv2-in .26s cubic-bezier(.22,.61,.36,1) both; }',
    '@keyframes alix-cv2-in { from { transform: translateX(100%); } to { transform: none; } }',
    '@media (prefers-reduced-motion: reduce) { #' + ROOT_ID + ' { animation: none; } }',
    '#' + ROOT_ID + ' .cv2-wall { position: absolute; inset: 0; z-index: 0; pointer-events: none; background-size: cover; background-position: center; }',
    '#' + ROOT_ID + ' > *:not(.cv2-wall) { position: relative; z-index: 1; }',
    '#' + ROOT_ID + '.cv2-has-bg .cv2-top, #' + ROOT_ID + '.cv2-has-bg .cv2-bar { background: rgba(8,14,26,.58); color: #f4f8ff; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.16); }',
    '#' + ROOT_ID + '.cv2-has-bg .cv2-bubble { background: rgba(10,18,32,.72); color: #f4f8ff; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }',
    '#' + ROOT_ID + '.cv2-has-bg .cv2-row.me .cv2-bubble { background: rgba(12,122,92,.88); color: #f2fffa; }',
    '#' + ROOT_ID + '.cv2-has-bg .cv2-field { background: rgba(255,255,255,.16); }',

    /* header */
    '#' + ROOT_ID + ' .cv2-top { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; min-height: 60px; padding: env(safe-area-inset-top, 0px) 10px 0 6px; border-bottom: 1px solid var(--border, rgba(148,163,184,.16)); position: relative; z-index: 8; }',
    '#' + ROOT_ID + ' .cv2-icon { flex: 0 0 auto; display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 10px; background: transparent; color: inherit; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-icon:hover { background: color-mix(in srgb, var(--text, #101b35) 10%, transparent); }',
    '#' + ROOT_ID + ' .cv2-icon svg { width: 21px; height: 21px; }',
    '#' + ROOT_ID + ' .cv2-id { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 10px; }',
    '#' + ROOT_ID + ' .cv2-avatar { flex: 0 0 auto; width: 36px; height: 36px; border-radius: 999px; object-fit: cover; display: grid; place-items: center; font-size: 14px; font-weight: 700; background: var(--accent, #16c784); color: #fff; }',
    '#' + ROOT_ID + ' .cv2-namerow { display: flex; align-items: center; gap: 5px; min-width: 0; }',
    '#' + ROOT_ID + ' .cv2-name { font-size: 15.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#' + ROOT_ID + ' .cv2-verified { flex: 0 0 auto; display: inline-grid; place-items: center; color: #2563eb; }',
    '#' + ROOT_ID + ' .cv2-verified[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-verified svg { width: 15px; height: 15px; }',
    '#' + ROOT_ID + ' .cv2-flag { font-size: 10px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; padding: 2px 6px; border-radius: 999px; background: color-mix(in srgb, var(--text, #101b35) 12%, transparent); opacity: .9; }',
    '#' + ROOT_ID + ' .cv2-sub { display: flex; align-items: center; gap: 5px; font-size: 11.5px; opacity: .68; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#' + ROOT_ID + ' .cv2-sub.typing { color: #34d399; opacity: 1; }',
    '#' + ROOT_ID + ' .cv2-typing { display: none; align-items: center; gap: 3px; }',
    '#' + ROOT_ID + ' .cv2-typing.on { display: inline-flex; }',
    '#' + ROOT_ID + ' .cv2-typing span { width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: .38; transform: translateY(0) scale(.9); animation: cv2-typing-dot 1.15s infinite cubic-bezier(.34,.08,.34,1); will-change: transform, opacity; }',
    '#' + ROOT_ID + ' .cv2-typing span:nth-child(2) { animation-delay: .16s; }',
    '#' + ROOT_ID + ' .cv2-typing span:nth-child(3) { animation-delay: .32s; }',
    '@keyframes cv2-typing-dot { 0%, 70%, 100% { opacity: .34; transform: translateY(0) scale(.88); } 32% { opacity: 1; transform: translateY(-3px) scale(1.18); } }',
    '#' + ROOT_ID + ' .cv2-typing-float { display: none !important; }',
    '#' + ROOT_ID + ' .cv2-typing-row { align-self: flex-start; display: flex; margin: 2px 0 6px; animation: cv2-typing-in .18s ease-out both; }',
    '#' + ROOT_ID + ' .cv2-typing-row .cv2-bubble { padding: 10px 15px; background: linear-gradient(180deg, var(--surface, #fff), color-mix(in srgb, var(--surface, #fff) 88%, #25d366)); color: #16a37a; border: 1px solid color-mix(in srgb, var(--border, #dbe3ef) 60%, transparent); border-bottom-left-radius: 5px; box-shadow: 0 2px 10px rgba(16,27,53,.07); }',
    '#' + ROOT_ID + ' .cv2-typing-row .cv2-typing { display: inline-flex; align-items: center; gap: 4px; }',
    '#' + ROOT_ID + ' .cv2-typing-row .cv2-typing.on::after { content: none; }',
    '#' + ROOT_ID + ' .cv2-typing-row .cv2-bubble { display: inline-flex; align-items: center; gap: 6px; }',
    '#' + ROOT_ID + ' .cv2-typing-label { font-size: 11.5px; font-weight: 600; letter-spacing: .1px; color: color-mix(in srgb, var(--text-muted, #5b6980) 85%, #16a37a); }',
    '@keyframes cv2-typing-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }',
    'html.dark #' + ROOT_ID + ' .cv2-typing-float { background: #1b2537; }',
    '#' + ROOT_ID + ' .cv2-typing-float i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: .35; animation: cv2-bounce 1.2s infinite ease-in-out; font-style: normal; }',
    '#' + ROOT_ID + ' .cv2-typing-float i:nth-child(2) { animation-delay: .15s; }',
    '#' + ROOT_ID + ' .cv2-typing-float i:nth-child(3) { animation-delay: .3s; }',

    '#' + ROOT_ID + ' .cv2-recbar { display: flex; align-items: center; gap: 8px; padding: 8px 12px; margin: 0 10px 6px; border-radius: 10px; background: var(--surface-2, #eef2f8); border: 1px solid var(--border, #e2e8f0); font-size: 12px; }',
    '#' + ROOT_ID + ' .cv2-recbar[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-recdot { width: 8px; height: 8px; border-radius: 50%; background: #e5484d; animation: cv2-pulse 1.1s ease-in-out infinite; flex: 0 0 auto; }',
    '@keyframes cv2-pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.8); } }',
    '#' + ROOT_ID + ' .cv2-reclabel { font-weight: 650; color: var(--text, #12203a); }',
    '#' + ROOT_ID + ' .cv2-rectime { font-variant-numeric: tabular-nums; color: #5b6980; }',
    '#' + ROOT_ID + ' .cv2-recbar audio { height: 32px; flex: 1; min-width: 0; }',
    '#' + ROOT_ID + ' .cv2-recbtn { border: 0; border-radius: 8px; padding: 6px 10px; font: inherit; font-size: 11.5px; font-weight: 700; cursor: pointer; background: transparent; color: inherit; }',
    '#' + ROOT_ID + ' .cv2-recbtn.primary { background: var(--accent, #16c784); color: #fff; }',
    '#' + ROOT_ID + ' .cv2-recbtn.danger { color: #c02327; }',
    '#' + ROOT_ID + ' .cv2-recstatus { flex: 1; color: #5b6980; }',
    '@keyframes cv2-bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .4; } 30% { transform: translateY(-4px); opacity: 1; } }',

    /* search */
    '#' + ROOT_ID + ' .cv2-search { flex: 0 0 auto; display: none; align-items: center; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--border, rgba(148,163,184,.2)); }',
    '#' + ROOT_ID + ' .cv2-search.on { display: flex; }',
    '#' + ROOT_ID + ' .cv2-search input { flex: 1 1 auto; min-width: 0; height: 38px; border-radius: 999px; border: 1px solid var(--border, #dbe3ef); background: var(--surface, #fff); color: var(--text, #101b35); padding: 0 14px; font: inherit; font-size: 14px; outline: none; }',
    '#' + ROOT_ID + ' .cv2-search .cv2-count { font-size: 11px; opacity: .65; white-space: nowrap; }',
    '#' + ROOT_ID + ' .cv2-row.hit .cv2-bubble { outline: 2px solid var(--accent, #16c784); outline-offset: 2px; }',
    '#' + ROOT_ID + ' .cv2-pinnedbar { flex: 0 0 auto; display: flex; align-items: center; gap: 8px; margin: 6px 10px 0; padding: 7px 12px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--accent, #16c784) 28%, var(--border, #e2e8f0)); background: color-mix(in srgb, var(--accent, #16c784) 8%, var(--surface, #fff)); color: var(--text, #101b35); font: inherit; cursor: pointer; text-align: left; }',
    '#' + ROOT_ID + ' .cv2-pinnedbar[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-pin-ico { flex: 0 0 auto; font-size: 13px; }',
    '#' + ROOT_ID + ' .cv2-pin-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; }',
    '#' + ROOT_ID + ' .cv2-pin-text b { font-size: 10px; letter-spacing: .04em; text-transform: uppercase; opacity: .65; margin-right: 5px; }',
    '#' + ROOT_ID + ' .cv2-pin-count { flex: 0 0 auto; font-size: 11px; opacity: .65; }',
    '#' + ROOT_ID + ' .cv2-row.pin-flash .cv2-bubble { animation: cv2-pin-flash 1.4s ease; }',
    '@keyframes cv2-pin-flash { 0%,100% { box-shadow: 0 0 0 0 transparent; } 25%,75% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #16c784) 55%, transparent); } }',
    '#' + ROOT_ID + ' .cv2-pins-row { display: flex; align-items: center; gap: 10px; padding: 10px 6px; border-bottom: 1px solid color-mix(in srgb, var(--text, #101b35) 8%, transparent); }',
    '#' + ROOT_ID + ' .cv2-pins-row:last-child { border-bottom: 0; }',
    '#' + ROOT_ID + ' .cv2-pins-body { flex: 1; min-width: 0; font-size: 13px; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }',
    '#' + ROOT_ID + ' .cv2-pins-body small { display: block; font-size: 10.5px; opacity: .55; margin-top: 2px; }',
    '#' + ROOT_ID + ' .cv2-pins-row button { flex: 0 0 auto; border: 0; background: transparent; color: var(--accent-strong, #0b7a57); font: inherit; font-size: 12px; font-weight: 650; cursor: pointer; padding: 6px 4px; }',
    '#' + ROOT_ID + ' .cv2-fwd-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 6px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--text, #101b35) 8%, transparent); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-fwd-row:last-child { border-bottom: 0; }',
    '#' + ROOT_ID + ' .cv2-fwd-row:hover { background: color-mix(in srgb, var(--text, #101b35) 5%, transparent); }',
    '#' + ROOT_ID + ' .cv2-fwd-av { flex: 0 0 auto; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--accent, #16c784) 18%, var(--surface-2, #eef2f8)); color: var(--accent-strong, #0b7a57); font-size: 12px; font-weight: 700; overflow: hidden; }',
    '#' + ROOT_ID + ' .cv2-fwd-av img { width: 100%; height: 100%; object-fit: cover; }',
    '#' + ROOT_ID + ' .cv2-fwd-name { flex: 1; min-width: 0; font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',

    /* transcript */
    '#' + ROOT_ID + ' .cv2-load-status { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 1; pointer-events: none; padding: 8px 14px; border-radius: 999px; background: var(--surface, #fff); color: var(--muted, #52617a); text-align: center; }',
    '#' + ROOT_ID + ' .cv2-log { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 12px 12px 8px; display: flex; flex-direction: column; gap: 3px; }',
    '#' + ROOT_ID + ' .cv2-day { align-self: center; margin: 12px 0 6px; padding: 3px 10px; border-radius: 999px; font-size: 11px; opacity: .6; background: color-mix(in srgb, var(--text, #101b35) 10%, transparent); }',
    '#' + ROOT_ID + ' .cv2-row { display: flex; max-width: 100%; }',
    '#' + ROOT_ID + ' .cv2-story-card { display:flex; width:100%; min-width:0; min-height:66px; align-items:center; gap:10px; margin:0; padding:7px 9px 7px 7px; background:var(--cv2-story-surface,#f2faf7); color:var(--cv2-story-ink,#153530); border:1px solid var(--cv2-story-line,#bad7cd); border-radius:13px; font:inherit; text-align:start; cursor:pointer; transition:background-color .14s; }',
    '#' + ROOT_ID + ' .cv2-story-card:hover { background:var(--cv2-story-hover,#e5f5ef); }',
    'html.dark #' + ROOT_ID + ' .cv2-bubble-story { --cv2-story-surface:#213136; --cv2-story-ink:#f0faf8; --cv2-story-line:#445d61; --cv2-story-hover:#2b4145; --cv2-story-tag:#afe9d4; }',
    '#' + ROOT_ID + ' .cv2-story-card:focus-visible { outline:2px solid currentColor; outline-offset:2px; }',
    '#' + ROOT_ID + ' .cv2-story-card-frame { position:relative; width:39px; height:50px; display:grid; place-items:center; flex:none; overflow:hidden; background:var(--cv2-story-line,#d9efe6); border-radius:8px; font-size:12px; font-weight:800; }',
    '#' + ROOT_ID + ' .cv2-story-card-img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }',
    '#' + ROOT_ID + ' .cv2-story-card-details { min-width:0; flex:1; display:grid; gap:2px; }',
    '#' + ROOT_ID + ' .cv2-story-card-label { font-size:10px; font-weight:750; letter-spacing:.055em; text-transform:uppercase; color:var(--cv2-story-tag,#286654); }',
    '#' + ROOT_ID + ' .cv2-story-card-name { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; font-size:13px; }',
    '#' + ROOT_ID + ' .cv2-story-card-arrow { flex:none; font-size:20px; line-height:1; }',
    '#' + ROOT_ID + ' .cv2-bubble.cv2-bubble-story { min-width:min(230px, 76%); padding:5px; }',
    '#' + ROOT_ID + ' .cv2-bubble-story > .cv2-msg-text { display:block; padding:8px 7px 1px; }',
    '#' + ROOT_ID + ' .cv2-story-emoji-reaction > .cv2-msg-text { font-size:32px; line-height:1.25; padding-block:5px 2px; }',
    '#' + ROOT_ID + ' .cv2-row.me { justify-content: flex-end; }',
    '#' + ROOT_ID + ' .cv2-bubble { max-width: min(78%, 560px); padding: 8px 12px; border-radius: 14px; font-size: 14.5px; line-height: 1.4; white-space: pre-wrap; word-break: break-word; background: color-mix(in srgb, var(--text, #101b35) 9%, transparent); color: var(--text, #101b35); }',
    '#' + ROOT_ID + ' .cv2-row.me .cv2-bubble { background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); border-bottom-right-radius: 4px; }',
    '#' + ROOT_ID + ' .cv2-row.them .cv2-bubble { border-bottom-left-radius: 4px; }',
    '#' + ROOT_ID + '.cv2-selecting .cv2-row { cursor: pointer; align-items: center; gap: 7px; }',
    '#' + ROOT_ID + '.cv2-selecting .cv2-row .cv2-bubble { transition: box-shadow .15s ease, opacity .15s ease; }',
    '#' + ROOT_ID + '.cv2-selecting .cv2-attach-img, #' + ROOT_ID + '.cv2-selecting .cv2-attach-file, #' + ROOT_ID + '.cv2-selecting .cv2-rx { pointer-events: none; }',
    '#' + ROOT_ID + ' .cv2-row.sel .cv2-bubble { box-shadow: 0 0 0 2px var(--accent, #16c784); }',
    '#' + ROOT_ID + ' .cv2-selcheck { flex: 0 0 auto; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--text, #101b35) 30%, transparent); background: transparent; color: transparent; }',
    '#' + ROOT_ID + ' .cv2-selcheck.on { border-color: var(--accent, #16c784); background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); }',
    '#' + ROOT_ID + ' .cv2-selcheck svg { width: 13px; height: 13px; }',
    '#' + ROOT_ID + ' .cv2-quote { border-left: 3px solid rgba(255,255,255,.55); padding: 2px 8px; margin: 0 0 6px; font-size: 12.5px; line-height: 1.35; border-radius: 4px; background: rgba(0,0,0,.12); opacity: .92; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }',
    '#' + ROOT_ID + ' .cv2-row.them .cv2-quote { border-left-color: var(--accent, #16c784); background: color-mix(in srgb, var(--text, #101b35) 7%, transparent); }',
    '#' + ROOT_ID + ' .cv2-rx { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }',
    '#' + ROOT_ID + ' .cv2-rx-chip { border: 1px solid rgba(0,0,0,.12); background: rgba(255,255,255,.75); color: #0d1b2a; border-radius: 999px; padding: 1px 7px; font-size: 12px; line-height: 1.6; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-rx-chip.on { border-color: var(--accent, #16c784); background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); }',
    '#' + ROOT_ID + ' .cv2-edited { opacity: .75; font-size: 11px; margin-left: 4px; }',
    '#' + ROOT_ID + ' .cv2-replybar { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-top: 1px solid rgba(0,0,0,.08); background: color-mix(in srgb, var(--accent, #16c784) 10%, transparent); font-size: 12.5px; }',
    '#' + ROOT_ID + ' .cv2-replybar span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: .85; }',
    '#' + ROOT_ID + ' .cv2-replybar button { border: 0; background: transparent; cursor: pointer; font-size: 16px; padding: 2px 6px; color: inherit; }',
    '#' + ROOT_ID + ' .cv2-replybar .cv2-rb-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }',
    '#' + ROOT_ID + ' .cv2-replybar .cv2-rb-name { font-size: 11.5px; font-weight: 750; color: var(--accent-strong, #0b7a57); line-height: 1.15; }',
    '#' + ROOT_ID + ' .cv2-replybar .cv2-rb-preview { font-size: 12px; opacity: .8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; }',

    /* swipe to reply */
    '#' + ROOT_ID + ' .cv2-row { position: relative; }',
    '#' + ROOT_ID + ' .cv2-row .cv2-swipe-icon { position: absolute; top: 50%; display: grid; place-items: center; width: 26px; height: 26px; margin-top: -13px; border-radius: 999px; background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); opacity: 0; transform: scale(.55); pointer-events: none; transition: opacity .12s ease, transform .12s ease; }',
    '#' + ROOT_ID + ' .cv2-row.them .cv2-swipe-icon { left: 4px; }',
    '#' + ROOT_ID + ' .cv2-row.me .cv2-swipe-icon { right: 4px; }',
    '#' + ROOT_ID + ' .cv2-row.swiping .cv2-swipe-icon { opacity: calc(.35 + (var(--cv2-swipe, 0) * .65)); transform: scale(calc(.55 + (var(--cv2-swipe, 0) * .45))); }',
    '#' + ROOT_ID + ' .cv2-row.reply-armed .cv2-swipe-icon { transform: scale(1.06); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent, #16c784) 24%, transparent); }',
    '#' + ROOT_ID + ' .cv2-row.swiping .cv2-bubble { transition: none; }',
    '#' + ROOT_ID + ' .cv2-row .cv2-bubble { transition: transform .26s cubic-bezier(.22, 1.25, .36, 1); will-change: transform; }',
    '#' + ROOT_ID + ' .cv2-row.reply-sent .cv2-bubble { animation: cv2ReplySent .3s ease; }',
    '@keyframes cv2ReplySent { 0% { transform: translateX(0); } 45% { transform: translateX(10px); } 100% { transform: translateX(0); } }',
    '#' + ROOT_ID + ' .cv2-row.me.reply-sent .cv2-bubble { animation-name: cv2ReplySentMe; }',
    '@keyframes cv2ReplySentMe { 0% { transform: translateX(0); } 45% { transform: translateX(-10px); } 100% { transform: translateX(0); } }',

    /* quoted reply inside a bubble */
    '#' + ROOT_ID + ' .cv2-quote { cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-quote b { display: block; font-size: 11px; font-weight: 750; line-height: 1.2; margin-bottom: 1px; opacity: .95; color: var(--accent-strong, #0b7a57); }',
    '#' + ROOT_ID + ' .cv2-quote span { display: block; opacity: .85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '#' + ROOT_ID + ' .cv2-row.cv2-flash .cv2-bubble { animation: cv2Flash 1.15s ease; }',
    '@keyframes cv2Flash { 0%, 100% { box-shadow: 0 0 0 0 transparent; } 22% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent, #16c784) 55%, transparent); } }',
    '#' + ROOT_ID + ' .cv2-reactrow { display: flex; gap: 6px; padding: 10px 12px 4px; }',
    '#' + ROOT_ID + ' .cv2-reactrow button { border: 0; background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); border-radius: 999px; font-size: 19px; padding: 6px 10px; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-attach-audio { width: 230px; max-width: 100%; }',
    '#' + ROOT_ID + ' .cv2-attach-img { display: block; width: 100%; max-width: 240px; aspect-ratio: 4 / 3; max-height: 280px; object-fit: cover; border-radius: 10px; margin-bottom: 4px; cursor: pointer; background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); }',
    '#' + ROOT_ID + ' .cv2-attach-file { display: flex; align-items: center; gap: 10px; padding: 8px 10px; margin-bottom: 4px; border-radius: 10px; background: rgba(0,0,0,.08); color: inherit; text-decoration: none; }',
    '#' + ROOT_ID + ' .cv2-attach-file b { display: block; font-size: 13px; max-width: 170px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '#' + ROOT_ID + ' .cv2-attach-file small { opacity: .7; font-size: 11px; }',
    '#' + ROOT_ID + ' .cv2-mic { flex: 0 0 auto; border: 0; background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); color: var(--text, #101b35); width: 36px; height: 36px; margin-right: 4px; border-radius: 999px; cursor: pointer; display: grid; place-items: center; transition: background .18s ease, transform .14s ease, color .18s ease; }',
    '#' + ROOT_ID + ' .cv2-mic:hover { background: color-mix(in srgb, var(--text, #101b35) 14%, transparent); }',
    '#' + ROOT_ID + ' .cv2-mic:active { transform: scale(.92); }',
    '#' + ROOT_ID + ' .cv2-mic.rec { background: #e5484d; color: #fff; box-shadow: 0 0 0 5px rgba(229,72,77,.18); animation: cv2pulse 1.3s ease-in-out infinite; }',
    '@keyframes cv2pulse { 0%,100% { opacity: 1 } 50% { opacity: .55 } }',
    '#' + ROOT_ID + ' .cv2-pending { opacity: .65; font-size: 12px; }',
    '#' + ROOT_ID + ' .cv2-time { display: block; margin-top: 3px; font-size: 10px; opacity: .6; text-align: right; }',
    '#' + ROOT_ID + ' .cv2-ticks { display: inline-flex; align-items: center; margin-left: 4px; vertical-align: -1px; color: #9aa4b5; line-height: 0; transition: color .2s ease; }',
    '#' + ROOT_ID + ' .cv2-ticks svg { width: 16px; height: 11px; display: block; }',
    '#' + ROOT_ID + ' .cv2-ticks.read { color: #53bdeb; }',

    '#' + ROOT_ID + ' .cv2-sub.is-online { color: #25d366; opacity: 1; }',
    '#' + ROOT_ID + ' .cv2-media { display: block; width: 100%; max-width: 240px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 10px; margin-bottom: 4px; background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); }',
    '#' + ROOT_ID + ' .cv2-empty { margin: auto; text-align: center; opacity: .6; font-size: 13.5px; padding: 24px; }',
    '#' + ROOT_ID + ' > .cv2-new { position: absolute; right: 16px; bottom: 86px; z-index: 3; width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border-radius: 50%; border: 1px solid var(--border, rgba(0,0,0,.12)); background: var(--surface, #fff); color: var(--text, #101b35); cursor: pointer; box-shadow: 0 4px 16px rgba(0,0,0,.22); }',
    '#' + ROOT_ID + ' > .cv2-new[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-new svg { width: 22px; height: 22px; }',
    '#' + ROOT_ID + ' .cv2-new-count { position: absolute; top: -6px; right: -4px; min-width: 20px; height: 20px; padding: 0 4px; box-sizing: border-box; display: grid; place-items: center; border-radius: 999px; background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); font-size: 11px; font-weight: 700; }',
    '#' + ROOT_ID + ' .cv2-new-count[hidden] { display: none; }',

    /* bulk message selection */
    '#' + ROOT_ID + ' .cv2-selectbar { flex: 0 0 auto; display: flex; align-items: center; gap: 3px; padding: 8px 8px calc(env(safe-area-inset-bottom, 0px) + 8px); border-top: 1px solid var(--border, rgba(148,163,184,.16)); background: var(--surface, #fff); color: var(--text, #101b35); }',
    '#' + ROOT_ID + ' .cv2-selectbar[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selclose { flex: 0 0 auto; width: 36px; height: 36px; border: 0; border-radius: 999px; background: transparent; color: inherit; font-size: 18px; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selcount { flex: 1 1 auto; min-width: 0; padding: 0 4px; font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selbtn { flex: 0 0 auto; border: 0; border-radius: 9px; padding: 9px 8px; background: transparent; color: var(--accent-strong, #0b7a57); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selbtn:hover { background: color-mix(in srgb, var(--text, #101b35) 7%, transparent); }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selbtn.danger { color: #e5484d; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selbtn:disabled { opacity: .38; cursor: default; background: transparent; }',
    '#' + ROOT_ID + '.cv2-selecting .cv2-bar { display: none; }',

    '#' + ROOT_ID + ' .cv2-selectbar { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 7px; padding-inline: 12px; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selcount { grid-area: 1 / 1 / 2 / 3; font-size: 14px; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selclose { grid-area: 1 / 3; justify-self: end; }',
    '#' + ROOT_ID + ' .cv2-selectbar .cv2-selbtn { min-height: 44px; background: var(--surface-2, #eef2f8); border-radius: 12px; }',
    '#' + ROOT_ID + ' .cv2-row.sel { background: color-mix(in srgb, var(--accent, #16c784) 12%, transparent); border-radius: 14px; }',
    '#' + ROOT_ID + ' .cv2-selcheck { padding: 0; cursor: pointer; margin-inline: 4px; }',
    '#' + ROOT_ID + ' .cv2-selcheck:focus-visible { outline: 2px solid var(--accent, #16c784); outline-offset: 3px; }',
    '#' + ROOT_ID + ' .cv2-success { display: flex; align-items: center; gap: 8px; }',
    '#' + ROOT_ID + ' .cv2-success-mark { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); }',
    '@media (prefers-reduced-motion: no-preference) { .cv2-success-mark { animation: cv2-success-pop .24s ease-out both; } }',
    '@keyframes cv2-success-pop { from { transform: scale(.65); opacity: .3; } 75% { transform: scale(1.12); } to { transform: scale(1); opacity: 1; } }',

    /* composer */
    '#' + ROOT_ID + ' .cv2-bar[hidden], #' + ROOT_ID + ' .cv2-retry[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-bar { flex: 0 0 auto; display: flex; align-items: flex-end; gap: 8px; padding: 8px 10px calc(env(safe-area-inset-bottom, 0px) + 10px); border-top: 1px solid var(--border, rgba(148,163,184,.16)); }',
    '#' + ROOT_ID + ' .cv2-field { flex: 1 1 auto; min-width: 0; display: flex; align-items: flex-end; background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); border-radius: 20px; padding: 4px 6px 4px 12px; color: var(--text, #101b35); }',
    '#' + ROOT_ID + ' .cv2-input { flex: 1 1 auto; min-width: 0; width: 100%; max-height: ' + MAX_INPUT + 'px; resize: none; border: 0; outline: 0; background: transparent; color: var(--text, #101b35); font: inherit; font-size: 15px; line-height: 1.4; padding: 8px 0; overflow-y: auto; }',
    '#' + ROOT_ID + ' .cv2-input::placeholder { color: color-mix(in srgb, var(--text, #101b35) 52%, transparent); opacity: 1; }',
    '#' + ROOT_ID + ' .cv2-send { flex: 0 0 auto; display: grid; place-items: center; width: 40px; height: 40px; margin-left: 2px; border: 0; border-radius: 999px; background: var(--accent, #16c784); color: var(--accent-contrast, #04101f); cursor: pointer; box-shadow: 0 6px 16px color-mix(in srgb, var(--accent, #16c784) 38%, transparent); transition: transform .14s ease, box-shadow .2s ease, filter .2s ease; }',
    '#' + ROOT_ID + ' .cv2-send:not(:disabled):hover { filter: brightness(1.06); box-shadow: 0 8px 20px color-mix(in srgb, var(--accent, #16c784) 48%, transparent); }',
    '#' + ROOT_ID + ' .cv2-send:not(:disabled):active { transform: scale(.93); box-shadow: 0 3px 10px color-mix(in srgb, var(--accent, #16c784) 30%, transparent); }',
    '#' + ROOT_ID + ' .cv2-send:disabled { opacity: .38; cursor: default; box-shadow: none; }',

    /* overflow menu */
    '#' + ROOT_ID + ' .cv2-menu { position: absolute; top: calc(env(safe-area-inset-top, 0px) + 56px); right: 8px; width: 200px; max-height: min(70vh, 520px); overflow-y: auto; padding: 4px; border-radius: 14px; border: 1px solid var(--border, rgba(148,163,184,.26)); z-index: 60; background: var(--surface, #fff); color: var(--text, #101b35); box-shadow: 0 18px 44px rgba(0,0,0,.28); }',
    '#' + ROOT_ID + ' .cv2-menu[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-menu button { display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 8px; border: 0; border-radius: 8px; background: transparent; color: inherit; font-family: inherit; font-size: 12px; text-align: left; cursor: pointer; }',
    '#' + ROOT_ID + ' .cv2-menu button svg { width: 15px; height: 15px; flex: 0 0 auto; }',
    '#' + ROOT_ID + ' .cv2-menu button:hover { background: color-mix(in srgb, var(--text, #101b35) 8%, transparent); }',
    '#' + ROOT_ID + ' .cv2-menu button.is-on { color: var(--accent, #16c784); font-weight: 700; }',
    '#' + ROOT_ID + ' .cv2-menu .cv2-menu-sep { height: 1px; margin: 5px 8px; background: var(--border, rgba(148,163,184,.26)); }',

    /* sheets + gallery */
    '#' + ROOT_ID + ' .cv2-sheet { position: fixed; inset: 0; z-index: 70; display: flex; align-items: flex-end; justify-content: center; background: rgba(4,8,18,.5); }',
    '#' + ROOT_ID + ' .cv2-sheet[hidden] { display: none; }',
    '#' + ROOT_ID + ' .cv2-sheet-card { width: 100%; max-width: 480px; max-height: 80vh; overflow-y: auto; border-radius: 20px 20px 0 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); background: var(--surface, #fff); color: var(--text, #101b35); border: 1px solid var(--border, #dbe3ef); }',
    '#' + ROOT_ID + ' .cv2-sheet-card h3 { margin: 0 0 4px; font-size: 16px; }',
    '#' + ROOT_ID + ' .cv2-sheet-card p { margin: 0 0 14px; font-size: 12.5px; opacity: .7; }',
    '#' + ROOT_ID + ' .cv2-sheet-card .cv2-media-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }',
    '#' + ROOT_ID + ' .cv2-sheet-card .cv2-media-grid a, #' + ROOT_ID + ' .cv2-sheet-card .cv2-media-grid span { display: block; aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: var(--surface-2, #eef2f8); }',
    '#' + ROOT_ID + ' .cv2-sheet-card .cv2-media-grid img { width: 100%; height: 100%; object-fit: cover; }',
    '#' + ROOT_ID + ' .cv2-bg-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }',
    '#' + ROOT_ID + ' .cv2-bg-swatch { height: 56px; border-radius: 12px; border: 2px solid var(--border, #dbe3ef); cursor: pointer; padding: 0; background: var(--surface-2, #eef2f8); }',
    '#' + ROOT_ID + ' .cv2-bg-swatch.is-on { border-color: var(--accent, #16c784); }',
    '#' + ROOT_ID + ' .cv2-toast { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 95; max-width: 84vw; padding: 9px 16px; border-radius: 999px; font-size: 12.5px; font-weight: 600; background: var(--text, #101b35); color: var(--bg, #fff); box-shadow: 0 12px 30px rgba(0,0,0,.35); }',
  ].join('\n');

  var ICONS = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
    call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.1 9.5a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m23 7-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0"/><path d="M12 19v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
    attach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.4 11.05 12.25 20.2a6 6 0 0 1-8.49-8.49l9.2-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.75C9 9.78 9.78 9 10.75 9h2.5c.97 0 1.75.78 1.75 1.75v.5c0 .2-.06.4-.16.56L12 17l-2.84-5.19A1.1 1.1 0 0 1 9 11.25Z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    gallery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
    bg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="15.5" cy="10" r="1"/><circle cx="12" cy="16" r="1"/></svg>',
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    block: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15V4h16l-3 5.5 3 5.5H4Z"/><path d="M4 15v6"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    select: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>',
    reply: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/></svg>',
  };

  function el(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }
  function injectStyle() {
    if (document.getElementById(CSS_ID)) return;
    var style = document.createElement('style');
    style.id = CSS_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }
  function conversationId() {
    var match = /^\/messages\/([^/?#]+)/.exec(location.pathname);
    return match ? match[1] : null;
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"]/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }
  function initials(name) {
    return (name || '?').trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join('');
  }
  function formatTime(value) {
    if (value == null || value === '') return '';
    var date = new Date(value);
    if (isNaN(date)) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function localDay(value) {
    if (value == null || value === '') return null;
    var date = new Date(value);
    if (isNaN(date)) return null;
    date.setHours(0, 0, 0, 0);
    return String(date.getTime());
  }
  function previousLocalDay(now) {
    var date = new Date(now);
    date.setDate(date.getDate() - 1);
    return localDay(date);
  }
  function dayLabel(key, now) {
    if (key === localDay(now)) return 'Today';
    if (key === previousLocalDay(now)) return 'Yesterday';
    return new Date(Number(key)).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function dayDivider(key) {
    var divider = el('div', 'cv2-day');
    divider.appendChild(el('span', 'cv2-day-pill', dayLabel(key, new Date())));
    divider.dataset.day = key;
    return divider;
  }

  function prefs(id) { try { return JSON.parse(localStorage.getItem(PREFS_KEY + id) || '{}') || {}; } catch (e) { return {}; } }
  function savePrefs(id, p) { try { localStorage.setItem(PREFS_KEY + id, JSON.stringify(p || {})); } catch (e) {} }
  function backgroundSettings(me) {
    return JSON.parse(localStorage.getItem(BG_ACCOUNT + me) || '{}');
  }
  function readBg(me, id) {
    if (!me) return null;
    try {
      var settings = backgroundSettings(me);
      var chats = settings.chats || {};
      if (Object.prototype.hasOwnProperty.call(chats, id)) return chats[id];
      if (typeof settings.all === 'string') return settings.all;
      return localStorage.getItem(BG_KEY + id);
    } catch (e) { return null; }
  }
  function writeBg(me, id, value, global) {
    if (!me) return false;
    try {
      var settings = global ? { all: value, chats: {} } : backgroundSettings(me);
      if (!global) settings.chats = { ...settings.chats, [id]: value };
      localStorage.setItem(BG_ACCOUNT + me, JSON.stringify(settings));
      return true;
    } catch (e) { return false; }
  }

  function toast(root, message, success) {
    var old = root.querySelector('.cv2-toast');
    if (old) old.remove();
    var t = el('div', 'cv2-toast' + (success ? ' cv2-success' : ''));
    t.setAttribute('role', 'status');
    if (success) { var mark = el('span', 'cv2-success-mark', '✓'); mark.setAttribute('aria-hidden', 'true'); t.appendChild(mark); }
    t.appendChild(document.createTextNode(message));
    root.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  // Tapping a quoted reply jumps to the original and briefly highlights it.
  function jumpToMessage(messageId) {
    if (!messageId) return;
    var target = document.querySelector('#' + ROOT_ID + ' .cv2-row[data-msg-id="' + messageId + '"]');
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('cv2-flash');
    setTimeout(function () { target.classList.remove('cv2-flash'); }, 1250);
  }

  /* Delivery state of outgoing messages: one tick = the ALIX server has it,
     two grey ticks = the recipient's device received it, two blue ticks = the
     recipient actually looked at it. */
  var TICK_PATH = 'M1 5.6 4 8.6 9.2 2.4';
  function tickSvg(count) {
    var second = count > 1 ? '<g transform="translate(6.2 0)"><path d="' + TICK_PATH + '"/></g>' : '';
    return '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="' + TICK_PATH + '"/>' + second + '</svg>';
  }
  function ticksFor(status) {
    var read = status === 'read';
    var count = read || status === 'delivered' ? 2 : 1;
    var span = el('span', 'cv2-ticks' + (read ? ' read' : ''));
    span.innerHTML = tickSvg(count);
    span.dataset.count = String(count);
    span.dataset.read = String(read);
    span.setAttribute('aria-label', read ? 'Read' : status === 'delivered' ? 'Delivered' : 'Sent');
    return span;
  }

  function lastSeenText(value) {
    var then = new Date(value).getTime();
    if (!then) return '';
    var diff = Math.max(0, Date.now() - then);
    if (diff < 60000) return 'Last seen just now';
    var mins = Math.floor(diff / 60000);
    if (mins < 60) return 'Last seen ' + mins + (mins === 1 ? ' minute ago' : ' minutes ago');
    var when = new Date(then);
    var clock = ('0' + when.getHours()).slice(-2) + ':' + ('0' + when.getMinutes()).slice(-2);
    var now = new Date();
    if (when.toDateString() === now.toDateString()) return 'Last seen today at ' + clock;
    if (localDay(when) === previousLocalDay(now)) return 'Last seen yesterday at ' + clock;
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return 'Last seen on ' + when.getDate() + ' ' + months[when.getMonth()];
  }

  /* ---------------------------------------------- link previews in chat */
  var NO_PREVIEW_MARK = '\u2063\u2063';
  var previewQueue = null;

  function stripNoPreview(text) {
    text = String(text == null ? '' : text);
    return text.slice(0, 2) === NO_PREVIEW_MARK ? text.slice(2) : text;
  }
  function hasNoPreview(text, message) {
    if (message && message._hidePreview) return true;
    return String(text == null ? '' : text).slice(0, 2) === NO_PREVIEW_MARK;
  }
  function openLinkSafe(href) {
    if (window.AlixLinks && window.AlixLinks.openLink) { window.AlixLinks.openLink(href); return; }
    try { window.open(href, '_blank', 'noopener,noreferrer'); } catch (e) {}
  }
  function openExternalSafe(href) {
    if (window.AlixLinks && window.AlixLinks.openExternal) { window.AlixLinks.openExternal(href); return; }
    try { window.open(href, '_blank', 'noopener,noreferrer'); } catch (e) {}
  }
  function previewDomain(url) {
    if (window.AlixLinks && window.AlixLinks.domainOf) return window.AlixLinks.domainOf(url);
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return String(url || ''); }
  }

  function makePreviewCard(url) {
    var card = el('div', 'cv2-link-card is-loading');
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('data-preview-url', url);
    card.setAttribute('data-link-href', url);
    card.setAttribute('aria-label', 'Open link preview');
    var main = el('div', 'cv2-link-card-main');
    var site = el('span', 'cv2-link-card-site');
    var fav = document.createElement('img');
    fav.className = 'cv2-link-card-fav';
    fav.alt = '';
    fav.hidden = true;
    fav.addEventListener('error', function () { fav.hidden = true; });
    var siteName = el('span', 'cv2-link-card-site-name');
    siteName.textContent = previewDomain(url) || 'link';
    site.appendChild(fav);
    site.appendChild(siteName);
    var title = el('span', 'cv2-link-card-title');
    title.textContent = previewDomain(url) || 'Link preview';
    var desc = el('span', 'cv2-link-card-desc');
    desc.textContent = '';
    var domainEl = el('span', 'cv2-link-card-domain');
    domainEl.textContent = previewDomain(url) || '';
    var urlEl = el('span', 'cv2-link-card-url');
    urlEl.hidden = true;
    main.appendChild(site);
    main.appendChild(title);
    main.appendChild(desc);
    main.appendChild(domainEl);
    main.appendChild(urlEl);
    var thumb = el('div', 'cv2-link-card-thumb');
    thumb.hidden = true;
    var ext = el('button', 'cv2-link-card-ext');
    ext.type = 'button';
    ext.setAttribute('aria-label', 'Open link in browser');
    ext.title = 'Open in browser';
    ext.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></svg>';
    card.appendChild(main);
    card.appendChild(thumb);
    card.appendChild(ext);
    function activate(ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      openLinkSafe(url);
    }
    card.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.cv2-link-card-ext')) return;
      activate(ev);
    });
    card.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') activate(ev);
    });
    ext.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openExternalSafe(url);
    });
    return card;
  }

  function fillPreviewCard(card, preview) {
    card.classList.remove('is-loading');
    card.classList.add('is-ready');
    var url = card.getAttribute('data-link-href') || '';
    var previewUrl = card.getAttribute('data-preview-url') || '';
    var domain = (preview && preview.domain) || previewDomain(url);
    var titleEl = card.querySelector('.cv2-link-card-title');
    var descEl = card.querySelector('.cv2-link-card-desc');
    var domainEl = card.querySelector('.cv2-link-card-domain');
    var urlEl = card.querySelector('.cv2-link-card-url');
    var siteEl = card.querySelector('.cv2-link-card-site-name');
    var fav = card.querySelector('.cv2-link-card-fav');
    var thumb = card.querySelector('.cv2-link-card-thumb');
    var isFallback = !preview || !preview.ok || (!preview.title && !preview.description && !preview.imageUrl);
    card.classList.toggle('is-fallback', isFallback);
    if (titleEl) titleEl.textContent = isFallback ? (domain || previewUrl) : (preview.title || domain || previewUrl);
    if (descEl) {
      descEl.hidden = isFallback || !preview || !preview.description;
      descEl.textContent = (!isFallback && preview && preview.description) || '';
    }
    if (siteEl) siteEl.textContent = (!isFallback && preview && (preview.siteName || domain)) || domain || 'link';
    if (domainEl) {
      domainEl.hidden = isFallback;
      domainEl.textContent = domain || '';
    }
    if (urlEl) {
      urlEl.hidden = !isFallback;
      urlEl.textContent = isFallback ? previewUrl : '';
    }
    if (fav) {
      if (!isFallback && preview && preview.faviconUrl) {
        fav.hidden = false;
        fav.src = preview.faviconUrl;
      } else {
        fav.hidden = true;
      }
    }
    if (thumb) {
      while (thumb.firstChild) thumb.removeChild(thumb.firstChild);
      if (!isFallback && preview && preview.imageUrl) {
        thumb.hidden = false;
        var img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = '';
        img.src = preview.imageUrl;
        img.addEventListener('error', function () { thumb.hidden = true; });
        thumb.appendChild(img);
      } else {
        thumb.hidden = true;
      }
    }
  }

  function applyPreviewToCards(url, preview) {
    var cards = document.querySelectorAll('.cv2-link-card[data-preview-url]');
    Array.prototype.forEach.call(cards, function (card) {
      if (card.getAttribute('data-preview-url') === url) fillPreviewCard(card, preview);
    });
  }

  function queuePreviewCards() {
    if (previewQueue) return;
    previewQueue = setTimeout(function () {
      previewQueue = null;
      var cards = document.querySelectorAll('.cv2-link-card[data-preview-url]:not(.is-ready)');
      var urls = {};
      Array.prototype.forEach.call(cards, function (card) {
        var u = card.getAttribute('data-preview-url');
        if (u) urls[u] = true;
      });
      Object.keys(urls).forEach(function (url) {
        if (!window.AlixLinks) {
          applyPreviewToCards(url, { url: url, domain: previewDomain(url), ok: false });
          return;
        }
        var peek = window.AlixLinks.peekPreview(url);
        if (peek) { applyPreviewToCards(url, peek); return; }
        window.AlixLinks.getPreview(url).then(function (preview) {
          applyPreviewToCards(url, preview);
        }).catch(function () {
          applyPreviewToCards(url, { url: url, domain: previewDomain(url), ok: false });
        });
      });
    }, 0);
  }

  function bubble(message, own, attachment, buildMedia) {
    var row = el('div', 'cv2-row ' + (own ? 'me' : 'them'));
    row.setAttribute('data-msg-id', message.id || '');
    var box = el('div', 'cv2-bubble');
    var story = message.story;
    if (story && story.author) {
      box.classList.add('cv2-bubble-story');
      var storyAuthor = story.author;
      var storyName = storyAuthor.fullName || storyAuthor.username || 'ALIX user';
      var card = el('button', 'cv2-story-head cv2-story-card');
      card.type = 'button';
      card.setAttribute('aria-label', 'Open story by ' + storyName);
      card.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (window.AlixStories && window.AlixStories.open) {
          window.AlixStories.open({ username: storyAuthor.username, userId: storyAuthor.id, storyId: story.id });
        } else {
          openLinkSafe('/stories/' + encodeURIComponent(story.id || ''));
        }
      });
      var frame = el('span', 'cv2-story-card-frame');
      frame.setAttribute('aria-hidden', 'true');
      frame.textContent = initials(storyName);
      var poster = story.media && (story.media.thumbUrl || (story.media.kind !== 'video' && story.media.url));
      if (poster || storyAuthor.avatarUrl) {
        var img = el('img', 'cv2-story-card-img');
        img.src = poster || storyAuthor.avatarUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.addEventListener('error', function () {
          if (storyAuthor.avatarUrl && img.getAttribute('src') !== storyAuthor.avatarUrl) img.src = storyAuthor.avatarUrl;
          else img.remove();
        });
        frame.appendChild(img);
      }
      var details = el('span', 'cv2-story-card-details');
      var label = el('span', 'cv2-story-card-label');
      var body = (message.body || message.text || message.content || '').trim();
      var emojiOnly = body && /\p{Extended_Pictographic}/u.test(body) && /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\s\u200d\ufe0f]+$/u.test(body);
      label.textContent = emojiOnly || /^\[\[alix-sticker:[a-z]+\]\]$/.test(body) ? 'Story reaction' : (body || attachment ? 'Story reply' : 'Shared story');
      if (emojiOnly) box.classList.add('cv2-story-emoji-reaction');
      var name = el('strong', 'cv2-story-card-name');
      name.textContent = storyName;
      card.setAttribute('aria-label', label.textContent + ' · Open story by ' + storyName);
      details.append(label, name);
      var arrow = el('span', 'cv2-story-card-arrow', '›');
      arrow.setAttribute('aria-hidden', 'true');
      card.append(frame, details, arrow);
      box.appendChild(card);
    }
    var extras = window.CV2_EXTRAS || {};
    var quoted = (extras.replies && extras.replies[message.id]) || message._reply;
    if (quoted && (quoted.body || quoted.text || quoted.name)) {
      var q = el('div', 'cv2-quote');
      q.setAttribute('role', 'button');
      q.setAttribute('tabindex', '0');
      if (quoted.name) {
        var qName = el('b');
        qName.textContent = quoted.name;
        q.appendChild(qName);
      }
      var qBody = el('span');
      qBody.textContent = quoted.body || quoted.text || 'Message';
      q.appendChild(qBody);
      var jump = function (event) {
        event.preventDefault();
        event.stopPropagation();
        jumpToMessage(quoted.id, message.id);
      };
      q.addEventListener('click', jump);
      q.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') jump(event);
      });
      box.appendChild(q);
    }
    if (attachment) {
      var href = '/api/chat/attachment/' + attachment.id;
      if (attachment.kind === 'audio' && attachment.id === 'pending') {
        box.appendChild(el('span', 'cv2-attach-file', 'Uploading voice note…'));
      } else if (attachment.kind === 'audio') {
        var audio = document.createElement('audio');
        audio.controls = true;
        audio.preload = 'metadata';
        audio.className = 'cv2-attach-audio';
        audio.src = href;
        box.appendChild(audio);
      } else if (attachment.kind === 'image' || attachment.kind === 'video') {
        if (typeof buildMedia === 'function') {
          box.appendChild(buildMedia(attachment));
        } else {
          var fallbackMedia = el('a', 'cv2-attach-file');
          fallbackMedia.href = href;
          fallbackMedia.target = '_blank';
          fallbackMedia.rel = 'noopener';
          fallbackMedia.textContent = attachment.name || (attachment.kind === 'video' ? 'Video' : 'Photo');
          box.appendChild(fallbackMedia);
        }
      } else {
        var card = document.createElement('a');
        card.className = 'cv2-attach-file';
        card.href = href;
        card.target = '_blank';
        card.rel = 'noopener';
        var info = document.createElement('div');
        var fname = document.createElement('b');
        fname.textContent = attachment.name || 'Attachment';
        var fsize = document.createElement('small');
        fsize.textContent = formatSize(attachment.size);
        info.appendChild(fname);
        info.appendChild(fsize);
        var dl = document.createElement('span');
        dl.textContent = '⬇';
        card.appendChild(info);
        card.appendChild(dl);
        box.appendChild(card);
      }
      if (attachment._uploading) {
        var pending = el('div', 'cv2-pending', attachment._queued ? 'Waiting for connection…' : 'Uploading…');
        box.appendChild(pending);
      }
    }
    var rawText = message.body || message.text || message.content || '';
    var hidePreview = hasNoPreview(rawText, message);
    var text = stripNoPreview(rawText);
    // Attachment rows carry a filename placeholder; don't print it twice.
    if (text && !(attachment && (text === attachment.name || text === 'Voice message' || text === 'Photo' || text === 'Video'))) {
      var span = el('span', 'cv2-msg-text');
      if (window.AlixExpressions && text.includes('[[alix-sticker:')) {
        window.AlixExpressions.render(span, text, window.AlixLinks && window.AlixLinks.renderText);
      } else if (window.AlixLinks && window.AlixLinks.renderText) {
        window.AlixLinks.renderText(span, text);
      } else {
        span.textContent = text;
      }
      box.appendChild(span);
      if (!hidePreview && window.AlixLinks && window.AlixLinks.extractLinks) {
        var foundLinks = window.AlixLinks.extractLinks(text);
        var previewLink = null;
        for (var li = 0; li < foundLinks.length; li++) {
          if (foundLinks[li].href) { previewLink = foundLinks[li]; break; }
        }
        if (previewLink) {
          box.appendChild(makePreviewCard(previewLink.href));
          queuePreviewCards();
        }
      }
    }
    var time = el('span', 'cv2-time');
    time.textContent = formatTime(message.createdAt || message.created_at);
    if (extras.edits && extras.edits[message.id]) {
      var edited = el('span', 'cv2-edited', 'edited');
      time.appendChild(edited);
    }
    if (message.retrySend) {
      var retry = el('button', 'cv2-retry', 'Not sent · Retry');
      retry.type = 'button';
      retry.addEventListener('click', function (event) {
        event.stopPropagation();
        if (message.retrySend) message.retrySend();
      });
      time.appendChild(retry);
    } else if (own) {
      time.appendChild(String(message.id).startsWith('local-')
        ? el('span', 'cv2-pending', 'Sending…') : ticksFor(message.status));
    }
    box.appendChild(time);

    var mine = extras.mine || {};
    var reactions = extras.reactions && extras.reactions[message.id];
    if (reactions && Object.keys(reactions).length) {
      var chips = el('div', 'cv2-rx');
      Object.keys(reactions).forEach(function (emoji) {
        var chip = el('button', 'cv2-rx-chip', emoji + ' ' + reactions[emoji]);
        chip.type = 'button';
        if (mine[message.id] === emoji) chip.classList.add('on');
        chip.setAttribute('aria-label', 'React ' + emoji);
        chip.addEventListener('click', function (event) {
          event.stopPropagation();
          if (window.CV2_REACT) window.CV2_REACT(message.id, emoji);
        });
        chips.appendChild(chip);
      });
      box.appendChild(chips);
    }

    // Long-press (mobile) or right-click opens the message actions sheet.
    var pressTimer = null;
    var pressOrigin = null;
    function startPress(event) {
      if (!window.CV2_MSG_ACTIONS) return;
      if (event.target && event.target.closest && event.target.closest('a, button, audio, video, .cv2-link-card')) return;
      clearTimeout(pressTimer);
      pressOrigin = { x: event.clientX, y: event.clientY };
      pressTimer = setTimeout(function () {
        pressTimer = null;
        if (window.CV2_MSG_ACTIONS) window.CV2_MSG_ACTIONS(message, row);
      }, 480);
    }
    function cancelPress() { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } }
    row.addEventListener('pointerdown', startPress);
    row.addEventListener('pointerup', cancelPress);
    row.addEventListener('pointermove', function (event) {
      // Ignore jitter (and the transcript still settling) so a real long-press
      // is not cancelled by a couple of stray pixels.
      if (!pressOrigin) return;
      if (Math.abs(event.clientX - pressOrigin.x) > 10 || Math.abs(event.clientY - pressOrigin.y) > 10) cancelPress();
    });
    row.addEventListener('pointercancel', cancelPress);
    row.addEventListener('pointerleave', cancelPress);
    row.addEventListener('click', function (event) {
      if (window.CV2_ROW_SELECT) window.CV2_ROW_SELECT(message, row, event);
    });
    row.addEventListener('contextmenu', function (event) {
      if (event.target && event.target.closest && event.target.closest('a, button, audio, video, .cv2-link-card')) return;
      event.preventDefault();
      cancelPress();
      if (window.CV2_MSG_ACTIONS) window.CV2_MSG_ACTIONS(message, row);
    });

    /* Swipe to reply: received messages swipe right, sent messages left. The
       gesture only takes over once it is clearly horizontal, so vertical
       scrolling, long-press actions, media taps and selection stay untouched. */
    var hint = el('span', 'cv2-swipe-icon');
    hint.innerHTML = ICONS.reply;
    hint.setAttribute('aria-hidden', 'true');
    row.appendChild(hint);

    var dir = own ? -1 : 1;
    var SWIPE_MAX = 68;
    var SWIPE_TRIGGER = 46;
    var tracking = false;
    var horizontal = false;
    var armed = false;
    var startX = 0;
    var startY = 0;
    var travel = 0;

    function blockedTarget(target) {
      return !!(target && target.closest && target.closest('a, button, audio, video, img, .cv2-quote, .cv2-rx-chip, .cv2-link-card, .cv2-story-head'));
    }

    row.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1 || blockedTarget(event.target)) { tracking = false; return; }
      var t = event.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      travel = 0;
      armed = false;
      horizontal = false;
      tracking = true;
      box.style.transition = 'none';
    }, { passive: true });

    row.addEventListener('touchmove', function (event) {
      if (!tracking) return;
      var t = event.touches[0];
      var dx = t.clientX - startX;
      var dy = t.clientY - startY;
      if (!horizontal) {
        if (Math.abs(dx) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.4 || dx * dir < 0) { tracking = false; box.style.transition = ''; return; }
        horizontal = true;
        row.classList.add('swiping');
      }
      if (event.cancelable) event.preventDefault();
      travel = Math.min(SWIPE_MAX, Math.max(0, dx * dir));
      box.style.transform = 'translateX(' + (travel * dir) + 'px)';
      row.style.setProperty('--cv2-swipe', String(Math.min(1, travel / SWIPE_TRIGGER)));
      var nowArmed = travel >= SWIPE_TRIGGER;
      if (nowArmed !== armed) {
        armed = nowArmed;
        row.classList.toggle('reply-armed', armed);
      }
    }, { passive: false });

    function endSwipe(fire) {
      if (!tracking && !horizontal) return;
      var hit = fire && travel >= SWIPE_TRIGGER;
      tracking = false;
      horizontal = false;
      armed = false;
      row.classList.remove('swiping', 'reply-armed');
      box.style.transition = '';
      box.style.transform = '';
      travel = 0;
      row.style.removeProperty('--cv2-swipe');
      if (hit) {
        row.classList.add('reply-sent');
        setTimeout(function () { row.classList.remove('reply-sent'); }, 340);
        if (window.CV2_SET_REPLY) window.CV2_SET_REPLY(message);
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
      }
    }

    row.addEventListener('touchend', function () { endSwipe(true); }, { passive: true });
    row.addEventListener('touchcancel', function () { endSwipe(false); }, { passive: true });

    row.appendChild(box);
    return row;
  }

  function mount(id) {
    injectStyle();
    var previous = document.getElementById(ROOT_ID);
    if (previous) return previous;

    var root = el('div');
    root.id = ROOT_ID;
    root.dataset.conversation = id;
    // Colours come from the live theme variables, not a one-time snapshot, so
    // switching dark/light while a chat is open updates the composer text too.

    /* wall layer */
    var wall = el('div', 'cv2-wall');
    root.appendChild(wall);

    /* header */
    var top = el('div', 'cv2-top');
    var back = el('button', 'cv2-icon', ICONS.back);
    back.type = 'button'; back.setAttribute('aria-label', 'Back to conversations');
    function returnToInbox() {
      if (typeof window.AlixNav === 'function') window.AlixNav('/messages', { replace: true });
      else location.replace('/messages');
    }
    back.addEventListener('click', returnToInbox);

    var identity = el('div', 'cv2-id');
    var avatarButton = el('button', 'alix-pp-trigger alix-pp-chat-avatar');
    avatarButton.type = 'button'; avatarButton.disabled = true;
    avatarButton.setAttribute('aria-haspopup', 'dialog');
    avatarButton.addEventListener('click', function () {
      if(state.isGroup) return openGroupInfo();
      if (!state.isGroup && state.peer && state.peer.id !== state.meId) {
        window.AlixProfilePreview?.open(avatarButton, state.peer, id, true, function () { if (root.isConnected) input.focus({ preventScroll: true }); });
      }
    });
    var avatar = el('div', 'cv2-avatar');
    avatarButton.appendChild(avatar);
    function setAvatarUrl(url) {
      var img = el(url ? 'img' : 'div', 'cv2-avatar');
      function fallback() {
        if (avatar !== img && !img.isConnected) return;
        var label = el('div', 'cv2-avatar', initials(name.textContent || 'Group'));
        img.replaceWith(label);
        avatar = label;
      }
      if (url) { img.alt = ''; img.addEventListener('error', fallback, { once: true }); img.src = url; }
      else img.textContent = initials(name.textContent || 'Group');
      avatar.replaceWith(img);
      avatar = img;
    }
    var text = el('div'); text.style.minWidth = '0';
    var nameRow = el('div', 'cv2-namerow');
    var name = el('div', 'cv2-name', 'Conversation');
    var verified = el('span', 'cv2-verified');
    verified.hidden = true;
    verified.setAttribute('role','img');
    nameRow.appendChild(name);
    nameRow.appendChild(verified);
    var sub = el('div', 'cv2-sub', '');
    var subText = el('span');
    var typingEl = el('span', 'cv2-typing');
    typingEl.innerHTML = '<b class="cv2-typing-label"></b><span></span><span></span><span></span>';
    var typingLabel = typingEl.firstElementChild;
    var typingRow = el('div', 'cv2-typing-row');
    var typingBubble = el('div', 'cv2-bubble');
    var typingDots = el('span', 'cv2-typing on');
    typingDots.innerHTML = '<span></span><span></span><span></span>';
    typingBubble.appendChild(typingDots);
    typingRow.appendChild(typingBubble);
    typingRow.setAttribute('aria-label', 'Typing');
    sub.appendChild(subText);
    sub.appendChild(typingEl);
    text.appendChild(nameRow);
    text.appendChild(sub);
    identity.appendChild(avatarButton);
    identity.appendChild(text);

    var callBtn = el('button', 'cv2-icon', ICONS.call); callBtn.type = 'button'; callBtn.setAttribute('aria-label', 'Audio call');
    var videoBtn = el('button', 'cv2-icon', ICONS.video); videoBtn.type = 'button'; videoBtn.setAttribute('aria-label', 'Video call');
    var dots = el('button', 'cv2-icon', ICONS.dots); dots.type = 'button'; dots.setAttribute('aria-label', 'More options');

    top.appendChild(back);
    top.appendChild(identity);
    top.appendChild(callBtn);
    top.appendChild(videoBtn);
    top.appendChild(dots);

    /* search bar */
    var search = el('div', 'cv2-search');
    var searchInput = el('input'); searchInput.type = 'text'; searchInput.placeholder = 'Search messages'; searchInput.setAttribute('aria-label', 'Search messages');
    var searchCount = el('span', 'cv2-count', '');
    searchCount.setAttribute('role', 'status');
    var searchClose = el('button', 'cv2-icon');
    searchClose.type = 'button';
    searchClose.setAttribute('aria-label', 'Close message search');
    searchClose.textContent = '✕';
    searchClose.addEventListener('click', closeSearch);
    search.appendChild(searchInput);
    search.appendChild(searchCount);
    search.appendChild(searchClose);

    /* pinned message strip */
    var pinnedBar = el('button', 'cv2-pinnedbar');
    pinnedBar.type = 'button';
    pinnedBar.hidden = true;
    pinnedBar.setAttribute('aria-label', 'Pinned messages');
    pinnedBar.innerHTML = '<span class="cv2-pin-ico">📌</span><span class="cv2-pin-text"></span><span class="cv2-pin-count"></span>';
    pinnedBar.addEventListener('click', function () { openPinnedSheet(); });

    /* transcript */
    var log = el('div', 'cv2-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');

    /* composer */
    var bar = el('div', 'cv2-bar');
    bar.hidden = true;
    var accessPanel = el('div', 'cv2-load-status');
    accessPanel.hidden = true;
    var accessText = el('p');
    accessText.setAttribute('role', 'status');
    var unblock = el('button', 'cv2-retry', 'Unblock contact');
    unblock.type = 'button';
    accessPanel.append(accessText, unblock);
    var attach = el('button', 'cv2-icon', ICONS.attach); attach.type = 'button'; attach.setAttribute('aria-label', 'Attach');
    var field = el('div', 'cv2-field');
    var input = el('textarea', 'cv2-input'); input.rows = 1; input.placeholder = 'Message…'; input.setAttribute('aria-label', 'Message');
    var micBtn = el('button', 'cv2-mic');
    micBtn.innerHTML = ICONS.mic;
    micBtn.type = 'button';
    micBtn.setAttribute('aria-label', 'Record voice note');
    var sendBtn = el('button', 'cv2-send', ICONS.send); sendBtn.type = 'button'; sendBtn.setAttribute('aria-label', 'Send message'); sendBtn.disabled = true;
    field.appendChild(input); field.appendChild(micBtn); field.appendChild(sendBtn);
    bar.appendChild(attach); bar.appendChild(field);

    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.style.display = 'none';
    fileInput.setAttribute('aria-hidden', 'true');
    root.appendChild(fileInput);

    /* menu */
    var menu = el('div', 'cv2-menu'); menu.hidden = true;
    top.appendChild(menu);

    /* sheets */
    var sheet = el('div', 'cv2-sheet'); sheet.hidden = true;
    var sheetCard = el('div', 'cv2-sheet-card');
    sheet.appendChild(sheetCard);
    root.appendChild(top);
    root.appendChild(search);
    root.appendChild(pinnedBar);
    root.appendChild(log);
    root.append(accessPanel, bar);
    var jump = el('button', 'cv2-new', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15m-6-6 6 6 6-6"/></svg>');
    jump.type = 'button';
    jump.hidden = true;
    jump.setAttribute('aria-label', 'Jump to latest messages');
    var jumpCount = el('span', 'cv2-new-count');
    jumpCount.hidden = true;
    jumpCount.setAttribute('aria-hidden', 'true');
    jump.appendChild(jumpCount);
    root.appendChild(jump);
    root.appendChild(sheet);

    document.body.appendChild(root);

    var state = { items: [], cursor: null, atBottom: true, unseenCount: 0, timer: null, peer: null, meId: null, searchQuery: '', clearedAt: 0, peerTyping: false, ws: null, replyTo: null, selecting: false, selected: {}, selBusy: false, delivered: {}, seen: {}, presence: null, presenceTimer: null, readSentAt: 0, extras: { reactions: {}, mine: {}, replies: {}, edits: {}, deleted: {}, prefs: {} } };

    /* ---- status, delivery and presence ---- */
    function paintTicks(message) {
      if (!message || !message.id || !isOwn(message)) return;
      var row = log.querySelector('.cv2-row[data-msg-id="' + message.id + '"]');
      var tick = row && row.querySelector('.cv2-ticks');
      if (!tick) return;
      var read = message.status === 'read';
      var delivered = message.status === 'delivered';
      var count = read || delivered ? 2 : 1;
      var changed = tick.dataset.count && (tick.dataset.count !== String(count) || tick.dataset.read !== String(read));
      if (!changed && tick.dataset.count) return;
      tick.classList.toggle('read', read);
      tick.innerHTML = tickSvg(count);
      tick.dataset.count = String(count);
      tick.dataset.read = String(read);
      if (changed) {
        tick.classList.remove('cv2-tick-pop');
        void tick.offsetWidth;
        tick.classList.add('cv2-tick-pop');
      }
      tick.setAttribute('aria-label', read ? 'Read' : delivered ? 'Delivered' : 'Sent');
    }

    function syncStatuses(list) {
      var changed = false;
      (list || []).forEach(function (incoming) {
        if (!incoming || !incoming.id) return;
        for (var i = 0; i < state.items.length; i += 1) {
          var current = state.items[i];
          if (current && current.id === incoming.id) {
            var next = incoming.status || current.status || 'sent';
            var order = { sent: 1, delivered: 2, read: 3 };
            if ((order[next] || 0) > (order[current.status] || 0)) {
              current.status = next;
              paintTicks(current);
              changed = true;
            }
            break;
          }
        }
      });
      if (changed) {
        cacheSave(state.items);
      }
      return changed;
    }

    /* Tell the server this device has the message. Only called while the chat
       is actually open; a background tab never claims delivery. */
    function markDelivered(list) {
      if (document.hidden) return;
      var ids = [];
      (list || []).forEach(function (message) {
        if (!message || !message.id || String(message.id).indexOf('local-') === 0) return;
        if (state.delivered[message.id] || isOwn(message)) return;
        state.delivered[message.id] = true;
        ids.push(message.id);
      });
      if (ids.length) api.delivered(id, ids);
    }

    function markRead() {
      if (document.hidden) return;
      var rows = log.querySelectorAll('.cv2-row.them');
      var last = rows[rows.length - 1];
      if (last) {
        var box = last.getBoundingClientRect();
        var view = log.getBoundingClientRect();
        if (box.bottom <= view.top || box.top >= view.bottom) return;
      }
      var nowMs = Date.now();
      if (nowMs - state.readSentAt < 900) return;
      state.readSentAt = nowMs;
      api.read(id);
      if (window.AlixNotify && window.AlixNotify.syncBadge) window.AlixNotify.syncBadge();
    }

    function renderPresence() {
      if (state.readOnly || state.isGroup || state.peerTyping) return;
      var presence = state.presence;
      if (!presence) return;
      if (presence.online) {
        subText.textContent = 'online';
        sub.classList.add('is-online');
      } else {
        subText.textContent = presence.lastSeenAt
          ? lastSeenText(presence.lastSeenAt)
          : (state.peer && state.peer.username ? '@' + state.peer.username : '');
        sub.classList.remove('is-online');
      }
      if (prefsLoad().muted) subText.textContent += ' · Muted';
    }

    function fetchPresence() {
      var peer = state.peer;
      if (state.readOnly || !peer || !peer.id) return;
      api.presence([peer.id]).then(function (data) {
        var row = data && data.users && data.users[peer.id];
        if (!row) return;
        state.presence = row;
        renderPresence();
      });
    }

    function startPresence() {
      if (state.presenceTimer) return;
      fetchPresence();
      state.presenceTimer = setInterval(function () {
        if (document.hidden) return;
        fetchPresence();
        markRead();
      }, 20000);
    }

    /* ---- bulk message selection ---- */
    var selectBar = el('div', 'cv2-selectbar');
    selectBar.hidden = true;
    var selClose = el('button', 'cv2-selclose', '✕');
    selClose.type = 'button';
    selClose.setAttribute('aria-label', 'Cancel selection');
    var selCount = el('span', 'cv2-selcount', '0 selected');
    var selCopy = el('button', 'cv2-selbtn', 'Copy');
    var selForward = el('button', 'cv2-selbtn', 'Forward');
    var selDelete = el('button', 'cv2-selbtn danger', 'Delete');
    [selCopy, selForward, selDelete].forEach(function (b) { b.type = 'button'; });
    selectBar.setAttribute('role', 'group');
    selectBar.setAttribute('aria-label', 'Selected message actions');
    selCount.setAttribute('aria-live', 'polite');
    selectBar.appendChild(selClose);
    selectBar.appendChild(selCount);
    selectBar.appendChild(selCopy);
    selectBar.appendChild(selForward);
    selectBar.appendChild(selDelete);
    root.insertBefore(selectBar, bar);

    function selectedList() {
      return filteredItems().filter(function (m) { return m.id && state.selected[m.id]; });
    }

    function selectedText(message) {
      var text = stripNoPreview(message.body || message.text || message.content || '').trim();
      var attachMap = window.CV2_ATTACH || {};
      var attachment = message._attachment || attachMap[message.id];
      if (text && !(attachment && (text === attachment.name || text === 'Voice message' || text === 'Photo' || text === 'Video'))) return text;
      if (attachment) {
        if (attachment.kind === 'audio') return '[Voice message]';
        if (attachment.kind === 'image') return '[Photo]';
        if (attachment.kind === 'video') return '[Video]';
        return '[File] ' + (attachment.name || 'Attachment');
      }
      if (message.story) return '[Story]';
      return text;
    }

    function updateSelectionBar() {
      var count = selectedList().length;
      selCount.textContent = count + ' selected';
      [selCopy, selForward, selDelete].forEach(function (b) { b.disabled = state.selBusy || count === 0; });
      selClose.disabled = state.selBusy;
    }

    function syncSelectionRows() {
      log.querySelectorAll('.cv2-row[data-msg-id]').forEach(function (row) {
        var id = row.getAttribute('data-msg-id');
        var on = state.selecting && !!state.selected[id];
        row.classList.toggle('sel', on);
        row.removeAttribute('aria-selected');
        var check = row.querySelector('.cv2-selcheck');
        if (state.selecting && !check && id.indexOf('local-') !== 0) {
          check = el('button', 'cv2-selcheck');
          check.type = 'button';
          check.addEventListener('click', function (event) {
            event.stopPropagation();
            toggleMessageSelection({ id: id });
          });
          check.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4 10-10"/></svg>';
          row.insertBefore(check, row.firstChild);
        }
        if (check) {
          check.classList.toggle('on', on);
          check.setAttribute('aria-pressed', String(on));
          check.setAttribute('aria-label', on ? 'Deselect message' : 'Select message');
          check.disabled = state.selBusy;
          if (!state.selecting) check.remove();
        }
      });
    }

    function enterSelection(message) {
      state.selecting = true;
      state.selected = {};
      if (message && message.id && String(message.id).indexOf('local-') !== 0) state.selected[message.id] = true;
      root.classList.add('cv2-selecting');
      selectBar.hidden = false;
      syncSelectionRows();
      updateSelectionBar();
    }

    function exitSelection() {
      state.selecting = false;
      state.selected = {};
      state.selBusy = false;
      root.classList.remove('cv2-selecting');
      selectBar.hidden = true;
      syncSelectionRows();
      updateSelectionBar();
    }

    function toggleMessageSelection(message) {
      if (!state.selecting || state.selBusy || !message || !message.id || String(message.id).indexOf('local-') === 0) return;
      if (state.selected[message.id]) delete state.selected[message.id];
      else state.selected[message.id] = true;
      syncSelectionRows();
      updateSelectionBar();
    }

    window.CV2_ROW_SELECT = function (message, row, event) {
      if (!state.selecting) return;
      var target = event && event.target;
      if (target && target.closest && target.closest('button, a, audio, video, input, textarea')) return;
      if (event) { event.preventDefault(); event.stopPropagation(); }
      toggleMessageSelection(message);
    };
    window.CV2_IS_SELECTING = function () { return state.selecting; };

    selClose.addEventListener('click', exitSelection);

    selCopy.addEventListener('click', function () {
      var list = selectedList();
      var text = list.map(selectedText).filter(Boolean).join('\n\n');
      if (!text) { toastMsg('Those messages have no text to copy'); return; }
      copyText(text).then(function () {
        exitSelection();
        toastMsg('Copied ' + list.length + (list.length === 1 ? ' message' : ' messages'), true);
      }).catch(function () { toastMsg('Could not copy messages'); });
    });

    selForward.addEventListener('click', function () {
      var list = selectedList();
      var text = list.map(selectedText).filter(Boolean).join('\n\n');
      if (!text) { toastMsg('Those messages cannot be forwarded'); return; }
      exitSelection();
      openForwardSheet(text, list.length);
    });

    selDelete.addEventListener('click', function () {
      var list = selectedList();
      if (!list.length) return;
      if (!confirm('Delete ' + list.length + (list.length === 1 ? ' message' : ' messages') + ' permanently for both of you?')) return;
      state.selBusy = true;
      updateSelectionBar();
      selCount.textContent = 'Deleting…';
      var ok = 0, failed = 0, index = 0;
      function step() {
        if (index >= list.length) {
          cacheSave(state.items);
          exitSelection();
          refreshTranscript();
          toastMsg(failed ? 'Deleted ' + ok + ' of ' + list.length + ' messages' : 'Deleted ' + ok + (ok === 1 ? ' message' : ' messages'), !failed);
          return;
        }
        var message = list[index++];
        api.remove(message.id, true).then(function (r) {
          if (r && !r.error) {
            markDeletedLocally(message.id);
            state.items = state.items.filter(function (m) { return m.id !== message.id; });
            ok += 1;
          } else {
            failed += 1;
          }
          step();
        });
      }
      step();
    });

    /* ---- pinned messages (per conversation, kept on this device) ---- */
    function pinsKey() { return 'alix.chat.pins.' + id; }
    function pinsLoad() {
      if(state.isGroup)return state.group?.pins||[];
      try {
        var list = JSON.parse(localStorage.getItem(pinsKey()) || '[]');
        return Array.isArray(list) ? list.filter(function (p) { return p && p.id; }) : [];
      } catch (e) { return []; }
    }
    function pinsSave(list) {
      try { localStorage.setItem(pinsKey(), JSON.stringify(list.slice(-30))); } catch (e) {}
    }
    function pinnedIs(messageId) {
      return pinsLoad().some(function (p) { return String(p.id) === String(messageId); });
    }
    function pinPreview(message) {
      var body = stripNoPreview(message.body || message.text || message.content || '').replace(/\s+/g, ' ').trim();
      return body ? body.slice(0, 140) : 'Attachment';
    }
    function renderPinnedBar() {
      var pins = pinsLoad();
      pinnedBar.hidden = !pins.length;
      if (!pins.length) return;
      var latest = pins[pins.length - 1];
      pinnedBar.querySelector('.cv2-pin-text').innerHTML = '<b>Pinned</b>' + escapeHtml(latest.body || 'Attachment');
      pinnedBar.querySelector('.cv2-pin-count').textContent = pins.length > 1 ? pins.length + ' pinned' : '';
    }
    async function togglePin(message) {
      if(state.isGroup){
        const result=await send('POST','/api/chat/groups/'+id+'/pin',{messageId:message.id,pinned:!pinnedIs(message.id)});
        if(!result.ok)toastMsg(result.error?.message||'Pin failed');
        refreshGroup();
        return;
      }
      var pins = pinsLoad();
      var exists = pins.some(function (p) { return String(p.id) === String(message.id); });
      if (exists) {
        pins = pins.filter(function (p) { return String(p.id) !== String(message.id); });
      } else {
        pins.push({ id: message.id, body: pinPreview(message), at: Date.now() });
      }
      pinsSave(pins);
      renderPinnedBar();
      toastMsg(exists ? 'Message unpinned' : 'Message pinned');
    }
    function jumpToMessage(messageId) {
      closeSheet();
      var row = log.querySelector('[data-msg-id="' + String(messageId).replace(/"/g, '') + '"]');
      if (!row) { toastMsg('Message is not loaded'); return; }
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.add('pin-flash');
      setTimeout(function () { row.classList.remove('pin-flash'); }, 1500);
    }
    function openPinnedSheet() {
      var pins = pinsLoad();
      sheet.innerHTML = '';
      sheetCard = el('div', 'cv2-sheet-card');
      sheet.appendChild(sheetCard);
      sheet.hidden = false;
      var head = el('h3', null, 'Pinned messages');
      head.style.cssText = 'margin: 2px 4px 8px; font-size: 15px; font-weight: 700;';
      sheetCard.appendChild(head);
      if (!pins.length) {
        var empty = el('p', null, 'No pinned messages yet. Long-press a message and choose Pin message.');
        empty.style.cssText = 'opacity: .65; font-size: 13px; line-height: 1.45; padding: 8px 4px 14px;';
        sheetCard.appendChild(empty);
        return;
      }
      pins.slice().reverse().forEach(function (pin) {
        var row = el('div', 'cv2-pins-row');
        var body = el('div', 'cv2-pins-body');
        body.innerHTML = escapeHtml(pin.body || 'Attachment') + '<small>' + new Date(pin.at || Date.now()).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</small>';
        var open = el('button', null, 'View');
        open.type = 'button';
        open.addEventListener('click', function () { jumpToMessage(pin.id); });
        var remove = el('button', null, 'Unpin');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          if(state.isGroup){closeSheet();togglePin(pin);return;}
          pinsSave(pinsLoad().filter(function (p) { return String(p.id) !== String(pin.id); }));
          renderPinnedBar();
          openPinnedSheet();
        });
        row.appendChild(body); row.appendChild(open); if(!state.isGroup||state.group?.can.pin)row.appendChild(remove);
        sheetCard.appendChild(row);
      });
    }
    renderPinnedBar();

    /* reply preview strip above the composer */
    var replybar = el('div', 'cv2-replybar');
    replybar.hidden = true;
    var replyLabel = el('div', 'cv2-rb-text');
    var replyName = el('div', 'cv2-rb-name');
    var replyPreview = el('div', 'cv2-rb-preview');
    replyLabel.appendChild(replyName);
    replyLabel.appendChild(replyPreview);
    var replyCancel = el('button', null, '✕');
    replyCancel.type = 'button';
    replyCancel.setAttribute('aria-label', 'Cancel reply');
    replybar.appendChild(replyLabel);
    replybar.appendChild(replyCancel);
    root.insertBefore(replybar, bar);
    replyCancel.addEventListener('click', function () { clearReply(true); });

    /* link preview strip above the composer */
    var composePreview = el('div', 'cv2-compose-preview');
    composePreview.hidden = true;
    root.insertBefore(composePreview, replybar);
    var composePreviewLink = null;
    var composePreviewSuppressed = null;
    var composePreviewData = null;
    var composePreviewTimer = null;

    function hideComposePreview() {
      composePreview.hidden = true;
      composePreview.innerHTML = '';
      composePreview.classList.remove('is-off');
    }
    function renderComposePreview(preview, loading) {
      if (!composePreviewLink) { hideComposePreview(); return; }
      var link = composePreviewLink;
      var domain = (preview && preview.domain) || previewDomain(link.href);
      var suppressed = composePreviewSuppressed === link.href;
      composePreview.hidden = false;
      composePreview.innerHTML = '';
      composePreview.classList.toggle('is-off', suppressed);
      if (!suppressed) {
        var thumb = el('div', 'cv2-cp-thumb');
        thumb.hidden = true;
        if (preview && preview.imageUrl) {
          var img = document.createElement('img');
          img.src = preview.imageUrl; img.alt = ''; img.loading = 'lazy';
          img.addEventListener('error', function () { thumb.hidden = true; });
          thumb.appendChild(img);
          thumb.hidden = false;
        }
        composePreview.appendChild(thumb);
      }
      var body = el('div', 'cv2-cp-body');
      var site = el('span', 'cv2-cp-site');
      site.textContent = suppressed ? 'Preview removed' : ((preview && preview.siteName) || domain || 'link');
      var title = el('span', 'cv2-cp-title');
      if (loading) title.textContent = 'Loading link preview…';
      else if (suppressed) title.textContent = link.text || domain;
      else if (preview && preview.ok) title.textContent = preview.title || domain;
      else title.textContent = domain || link.text;
      var desc = el('span', 'cv2-cp-desc');
      if (loading) desc.textContent = domain;
      else if (suppressed) desc.textContent = 'The link stays in your message.';
      else desc.textContent = (preview && preview.description) || (preview && preview.ok ? '' : (link.text || ''));
      if (!desc.textContent) desc.hidden = true;
      body.appendChild(site); body.appendChild(title); body.appendChild(desc);
      composePreview.appendChild(body);
      if (suppressed) {
        var restore = el('button', 'cv2-cp-restore', 'Show preview');
        restore.type = 'button';
        restore.addEventListener('click', function () {
          composePreviewSuppressed = null;
          renderComposePreview(composePreviewData, !composePreviewData);
        });
        composePreview.appendChild(restore);
      }
      var remove = el('button', 'cv2-cp-remove', '✕');
      remove.type = 'button';
      remove.setAttribute('aria-label', suppressed ? 'Clear preview removal' : 'Remove link preview');
      remove.title = suppressed ? 'Clear' : 'Remove preview';
      remove.addEventListener('click', function () {
        if (suppressed) {
          composePreviewSuppressed = null;
          renderComposePreview(composePreviewData, !composePreviewData);
        } else {
          composePreviewSuppressed = link.href;
          renderComposePreview(composePreviewData, !composePreviewData);
        }
      });
      composePreview.appendChild(remove);
    }
    function syncComposePreview() {
      if (composePreviewTimer) { clearTimeout(composePreviewTimer); composePreviewTimer = null; }
      var links = window.AlixLinks && window.AlixLinks.extractLinks ? window.AlixLinks.extractLinks(input.value || '') : [];
      var first = null;
      for (var i = 0; i < links.length; i++) { if (links[i].href) { first = links[i]; break; } }
      if (!first) {
        composePreviewLink = null;
        composePreviewData = null;
        composePreviewSuppressed = null;
        hideComposePreview();
        return;
      }
      if (!composePreviewLink || composePreviewLink.href !== first.href) {
        composePreviewLink = first;
        composePreviewSuppressed = null;
        composePreviewData = (window.AlixLinks && window.AlixLinks.peekPreview) ? window.AlixLinks.peekPreview(first.href) : null;
        if (composePreviewData) {
          renderComposePreview(composePreviewData, false);
        } else {
          renderComposePreview(null, true);
          var targetHref = first.href;
          composePreviewTimer = setTimeout(function () {
            composePreviewTimer = null;
            if (!composePreviewLink || composePreviewLink.href !== targetHref) return;
            if (!window.AlixLinks || !window.AlixLinks.getPreview) { renderComposePreview(null, false); return; }
            window.AlixLinks.getPreview(targetHref).then(function (preview) {
              if (!composePreviewLink || composePreviewLink.href !== targetHref) return;
              composePreviewData = preview;
              renderComposePreview(preview, false);
            }).catch(function () {
              if (!composePreviewLink || composePreviewLink.href !== targetHref) return;
              renderComposePreview(null, false);
            });
          }, 550);
        }
      } else {
        renderComposePreview(composePreviewData, !composePreviewData);
      }
    }

    function replySummary(message) {
      var body = String(message.body || message.text || message.content || '').trim();
      var attach = (window.CV2_ATTACH || {})[message.id] || message._attachment;
      var kind = attach && attach.kind;
      var fallback = kind === 'image' ? '📷 Photo'
        : kind === 'audio' ? '🎤 Voice message'
        : kind === 'video' ? '🎬 Video'
        : attach ? '📎 ' + (attach.name || 'Document') : '';
      return (body || fallback || 'Message').slice(0, 180);
    }

    function setReply(message) {
      if (!message || !message.id) return;
      var author = state.isGroup
        ? (state.participants || []).find(function (p) { return (p.id || p.userId) === (message.senderId || message.sender_id); })
        : state.peer;
      var who = isOwn(message) ? 'You' : ((author && (author.fullName || author.username)) || 'Contact');
      state.replyTo = { id: message.id, body: replySummary(message), name: who };
      replyName.textContent = who;
      replyPreview.textContent = state.replyTo.body;
      if (replybar.cv2Exit) replybar.cv2Exit.cancel();
      replybar.hidden = false;
      input.focus();
      if (state.atBottom) setTimeout(function () { scrollToBottom(true); }, 60);
    }
    window.CV2_SET_REPLY = setReply;
    function clearReply(animate) {
      state.replyTo = null;
      if (replybar.cv2Exit) replybar.cv2Exit.cancel();
      if (animate && !replybar.hidden && replybar.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var motion = replybar.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(6px)' }],
          { duration: 140, easing: 'cubic-bezier(.4,0,1,1)' });
        replybar.cv2Exit = motion;
        motion.onfinish = function () { if (!state.replyTo) replybar.hidden = true; };
      } else replybar.hidden = true;
    }

    window.CV2_EXTRAS = state.extras;
    window.CV2_REACT = function (messageId, emoji) {
      if (!messageId || String(messageId).indexOf('local-') === 0) return;
      var current = state.extras.mine[messageId];
      var next = current === emoji ? '' : emoji;
      // Paint the chip immediately, then reconcile with the server.
      var counts = state.extras.reactions[messageId] || {};
      if (current) {
        counts[current] = Math.max(0, (counts[current] || 1) - 1);
        if (!counts[current]) delete counts[current];
      }
      if (next) counts[next] = (counts[next] || 0) + 1;
      if (Object.keys(counts).length) state.extras.reactions[messageId] = counts;
      else delete state.extras.reactions[messageId];
      if (next) state.extras.mine[messageId] = next;
      else delete state.extras.mine[messageId];
      refreshTranscript();
      api.react(messageId, next).then(function (data) {
        if (!data || data.error) throw new Error('Reaction failed');
        if (data.counts) state.extras.reactions[messageId] = data.counts;
        if (next) state.extras.mine[messageId] = next;
        else delete state.extras.mine[messageId];
        refreshTranscript();
      }).catch(function () { loadExtras(); toastMsg('Could not update reaction'); });
    };

    function deletedKey() { return 'alix.chat.deleted.' + id; }
    function deletedLoad() {
      try {
        var raw = JSON.parse(localStorage.getItem(deletedKey()) || '[]');
        if (Array.isArray(raw)) return raw;
      } catch (err) {}
      return [];
    }
    function deletedSave(list) {
      try { localStorage.setItem(deletedKey(), JSON.stringify(list.slice(-1000))); } catch (err) {}
    }
    function markDeletedLocally(messageId) {
      var list = deletedLoad();
      if (list.indexOf(messageId) === -1) list.push(messageId);
      deletedSave(list);
      state.extras.deleted[messageId] = 1;
    }
    var locallyDeleted = deletedLoad();
    locallyDeleted.forEach(function (mid) { state.extras.deleted[mid] = 1; });

    function extrasSignature() {
      try { return JSON.stringify([state.extras.replies, state.extras.edits, state.extras.reactions, state.extras.mine, state.extras.deleted]); } catch (e) { return ''; }
    }

    function resolveReplyNames() {
      if (!state.participants) return;
      Object.values(state.extras.replies).forEach(function (quote) {
        if (!quote.senderId) return;
        var author = state.participants.find(function (p) { return (p.id || p.userId) === quote.senderId; });
        quote.name = quote.senderId === state.meId ? 'You' : (author?.fullName || author?.username || 'Former participant');
      });
    }

    function applyExtras(data) {
      if (!data || data.error) return false;
      var before = extrasSignature();
      state.extras.reactions = data.reactions || {};
      state.extras.mine = data.mine || {};
      state.extras.replies = data.replies || {};
      resolveReplyNames();
      state.extras.edits = data.edits || {};
      state.extras.deleted = {};
      (data.deleted || []).forEach(function (mid) { state.extras.deleted[mid] = 1; });
      deletedLoad().forEach(function (mid) { state.extras.deleted[mid] = 1; });
      state.extras.prefs = data.prefs || {};
      window.CV2_EXTRAS = state.extras;
      return before !== extrasSignature();
    }

    var transcriptRevision = 0;
    function loadExtras() {
      if (state.extrasLoading) { state.extrasAgain = true; return; }
      state.extrasLoading = true;
      var requestedRevision = transcriptRevision;
      api.extras(id).then(function (data) {
        if (!root.isConnected) return;
        if (requestedRevision !== transcriptRevision) { state.extrasAgain = true; return; }
        var changed = applyExtras(data);
        renderMenu();
        applyPrefsUI();
        if (changed) refreshTranscript();
      }).finally(function () {
        state.extrasLoading = false;
        if (state.extrasAgain && root.isConnected) { state.extrasAgain = false; loadExtras(); }
      });
    }

    function openMessageSheet(message) {
      if (state.selecting) return;
      if (!message || String(message.id || '').indexOf('local-') === 0) return;
      sheet.innerHTML = '';
      sheetCard = el('div', 'cv2-sheet-card');
      sheet.appendChild(sheetCard);
      sheet.hidden = false;

      var quick = el('div', 'cv2-reactrow');
      ['❤️', '👍', '😂', '😮', '😢'].forEach(function (emoji) {
        var b = el('button', null, emoji);
        b.type = 'button';
        b.setAttribute('aria-label', 'React ' + emoji);
        b.addEventListener('click', function () {
          closeSheet();
          window.CV2_REACT(message.id, emoji);
        });
        quick.appendChild(b);
      });
      sheetCard.appendChild(quick);

      function action(label, handler, danger) {
        var b = el('button', null, label);
        b.type = 'button';
        b.style.cssText = 'display:block;width:100%;text-align:left;padding:12px 14px;border:0;background:transparent;font:inherit;font-size:14px;cursor:pointer;color:' + (danger ? '#e5484d' : 'inherit');
        b.addEventListener('click', handler);
        sheetCard.appendChild(b);
        return b;
      }

      action('Reply', function () { closeSheet(); setReply(message); });
      action('Select messages', function () { closeSheet(); enterSelection(message); });
      if(!state.isGroup||state.group?.can.pin) action(pinnedIs(message.id) ? 'Unpin message' : 'Pin message', function () {
        closeSheet();
        togglePin(message);
      });
      var body = stripNoPreview(message.body || message.text || message.content || '');
      if (body) {
        action('Copy text', function () {
          closeSheet();
          copyText(body).then(function () { toastMsg('Copied', true); }).catch(function () { toastMsg('Could not copy'); });
        });
        action('Forward message', function () { closeSheet(); openForwardSheet(body); });
      }
      if (isOwn(message) && body && !message.story && !message._attachment && !attachmentMap[message.id]) {
        action('Edit message', function () { closeSheet(); openEditSheet(message); });
      }
      if (isOwn(message)) action('Delete message', function () {
        closeSheet();
        if (!confirm('Delete this message permanently? It will be removed for both of you.')) return;
        api.remove(message.id, true).then(function (r) {
          if (!r || r.error) { toastMsg((r && r.error && r.error.message) || 'Could not delete message'); return; }
          transcriptRevision += 1;
          markDeletedLocally(message.id);
          state.items = state.items.filter(function (m) { return m.id !== message.id; });
          cacheSave(state.items);
          refreshTranscript();
          toastMsg('Message deleted', true);
        });
      }, true);
      var anchor = log.querySelector('.cv2-row[data-msg-id="' + message.id + '"]');
      if (anchor) {
        var bounds = anchor.querySelector('.cv2-bubble').getBoundingClientRect();
        sheetCard.classList.add('cv2-context-card');
        var cardWidth = sheetCard.offsetWidth;
        var cardHeight = sheetCard.offsetHeight;
        var x = isOwn(message) ? bounds.right - cardWidth : bounds.left;
        var y = bounds.top >= cardHeight + 18 ? bounds.top - cardHeight - 6 : bounds.bottom + 6;
        sheetCard.style.left = Math.max(8, Math.min(innerWidth - cardWidth - 8, x)) + 'px';
        sheetCard.style.top = Math.max(8, Math.min(innerHeight - cardHeight - 8, y)) + 'px';
      }
    }

    function openForwardSheet(text, count) {
      sheet.innerHTML = '';
      sheetCard = el('div', 'cv2-sheet-card');
      sheet.appendChild(sheetCard);
      sheet.hidden = false;
      var head = el('h3', null, count > 1 ? 'Forward ' + count + ' messages to' : 'Forward to');
      head.style.cssText = 'margin: 2px 4px 10px; font-size: 15px; font-weight: 700;';
      sheetCard.appendChild(head);
      get('/api/conversations').then(function (data) {
        var items = (data && data.items) || [];
        if (!items.length) {
          sheetCard.appendChild(el('p', null, 'No conversations to forward to.'));
          return;
        }
        items.forEach(function (item) {
          var other = (item.participants || [])[0] || {};
          var label = item.title || other.fullName || other.username || 'Conversation';
          var row = el('button', 'cv2-fwd-row');
          row.type = 'button';
          var av = el('span', 'cv2-fwd-av');
          if(item.isGroup)window.AlixGroups?.avatar(av,item);
          else if (other.avatarUrl) {
            var img = document.createElement('img');
            img.src = other.avatarUrl; img.alt = '';
            av.appendChild(img);
          } else {
            av.textContent = initials(label);
          }
          var name = el('span', 'cv2-fwd-name', label);
          row.appendChild(av); row.appendChild(name);
          row.addEventListener('click', function () {
            closeSheet();
            api.send(item.id, '↪ Forwarded\n' + text).then(function (saved) {
              if (!saved || !(saved.id || (saved.message && saved.message.id))) { toastMsg('Could not forward message'); return; }
              toastMsg('Forwarded to ' + label, true);
            }).catch(function () { toastMsg('Could not forward message'); });
          });
          sheetCard.appendChild(row);
        });
      });
    }

    function openEditSheet(message) {
      sheet.replaceChildren();
      sheetCard = el('div', 'cv2-sheet-card');
      sheetCard.setAttribute('role', 'dialog');
      sheetCard.setAttribute('aria-labelledby', 'cv2-edit-title');
      sheet.appendChild(sheetCard);

      var wrap = el('form');
      wrap.style.padding = '14px';
      var title = el('h3', null, 'Edit message');
      title.id = 'cv2-edit-title';
      var area = el('textarea');
      area.setAttribute('aria-label', 'Message text');
      area.maxLength = 4000; // Preserve older messages within the edit API limit.
      area.value = stripNoPreview(message.body || message.text || message.content || '');
      area.style.cssText = 'box-sizing:border-box;width:100%;min-height:84px;margin-top:8px;border-radius:12px;border:1px solid var(--border,#dbe3ef);background:var(--surface-2,#f1f5f9);color:var(--text,#101b35);padding:10px;font:inherit;font-size:16px;resize:vertical';
      var status = el('p');
      status.setAttribute('role', 'status');
      var rowBtns = el('div');
      rowBtns.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:10px';
      var cancel = el('button', null, 'Cancel');
      cancel.type = 'button';
      cancel.style.cssText = 'padding:9px 14px;border-radius:10px;border:1px solid var(--border,#dbe3ef);background:var(--surface,#fff);color:var(--text,#101b35);font:inherit;cursor:pointer';
      var save = el('button', null, 'Save');
      save.type = 'submit';
      save.style.cssText = 'padding:9px 16px;border-radius:10px;border:0;background:#1463e0;color:#fff;font:inherit;font-weight:650;cursor:pointer';
      cancel.addEventListener('click', closeSheet);
      wrap.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        if (!save.disabled) closeSheet();
      });
      wrap.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (save.disabled) return;
        var text = area.value.trim();
        if (!text) { status.textContent = 'Message cannot be empty.'; area.focus(); return; }
        save.disabled = cancel.disabled = area.readOnly = true;
        save.textContent = 'Saving…';
        status.textContent = '';
        try {
          var result = await api.edit(message.id, text);
          if (!result || result.error) throw new Error(result?.error?.message || result?.error || 'Could not save your edit. Try again.');
          transcriptRevision += 1;
          var current = state.items.find(function (item) { return item.id === message.id; }) || message;
          current.body = typeof result.body === 'string' ? result.body : text;
          state.extras.edits[message.id] = result.editedAt || Date.now();
          cacheSave(state.items);
          if (wrap.isConnected) closeSheet();
          if (root.isConnected) refreshTranscript();
        } catch (e) {
          status.textContent = e?.message || 'Could not save your edit. Try again.';
        } finally {
          save.disabled = cancel.disabled = area.readOnly = false;
          save.textContent = 'Save';
        }
      });
      rowBtns.append(cancel, save);
      wrap.append(title, area, status, rowBtns);
      sheetCard.appendChild(wrap);
      sheet.hidden = false;
      area.focus();
    }

    window.CV2_MSG_ACTIONS = openMessageSheet;

    /* ---- group info ---- */
    function openGroupInfo() {
      window.AlixGroups?.open(avatarButton,state.group || {id,title:name.textContent},true,()=>input.focus());
    }
    function refreshGroup() {
      if(!state.isGroup || !root.isConnected)return;
      const seq=state.groupSeq=(state.groupSeq||0)+1;
      api.groupInfo(id).then(info=>{
        if(!info?.id || !root.isConnected || seq!==state.groupSeq)return;
        state.group=info;
        bar.hidden=!info.can.send;
        bar.style.display=info.can.send?'':'none';
        if(!info.can.send)subText.title='Only permitted members can send';
        state.participants=info.participants;
        state.extras.prefs={...state.extras.prefs,muted:info.muted};
        name.textContent=info.title;
        verified.hidden=!info.isVerified;
        verified.setAttribute('aria-label','Verified group');
        verified.innerHTML=info.isVerified?verifiedSvg(VERIFIED_COLORS.blue):'';
        subText.textContent=info.participants.length+' members';
        avatarButton.setAttribute('aria-label','Preview group '+info.title);
        window.AlixGroups?.avatar(avatar,info);
        renderPinnedBar();
        renderMenu();
        if(state.ready)refreshTranscript();
      });
    }
    function groupChanged(event){
      if(event.detail===id)refreshGroup();
    }
    window.addEventListener('alix:groups',groupChanged);

    /* ---- attachments: photos, documents, voice notes ---- */
    var attachmentMap = {};
    state.attachments = attachmentMap;
    window.CV2_ATTACH = attachmentMap;

    function applyAttachments(data) {
      if (!data || !data.items) return false;
      var changed = false;
      data.items.forEach(function (a) {
        var prev = attachmentMap[a.messageId];
        if (!prev || prev.id !== a.id) changed = true;
        attachmentMap[a.messageId] = a;
      });
      return changed;
    }

    function loadAttachments() {
      api.attachments(id).then(function (data) {
        if (applyAttachments(data)) refreshTranscript();
      });
    }

    function attachmentLabel(kind, name) {
      if (kind === 'audio') return 'Voice message';
      if (kind === 'image') return 'Photo';
      if (kind === 'video') return 'Video';
      return name || 'Attachment';
    }

    /* ---- chat media rendering, progressive loading and viewer hooks ---- */
    var mediaObserver = null;

    function attachmentSpec(a) {
      var base = '/api/chat/attachment/' + a.id;
      return {
        id: a.id,
        kind: a.kind === 'video' ? 'video' : 'image',
        url: base,
        thumbUrl: base + '?variant=thumb',
        previewUrl: a.kind === 'image' ? base + '?variant=preview' : '',
        name: a.name || '',
        mime: a.mime || '',
        size: Number(a.size) || 0,
        durationMs: Number(a.durationMs) || 0,
        conversationId: id,
        messageId: a.messageId || '',
      };
    }

    function ensureMediaObserver() {
      if (mediaObserver) return mediaObserver;
      if (!('IntersectionObserver' in window)) return null;
      mediaObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          mediaObserver.unobserve(entry.target);
          hydrateChatMedia(entry.target);
        });
      }, { root: log, rootMargin: '2000px 0px' });
      return mediaObserver;
    }

    function markMissingMedia(btn, spec) {
      btn.classList.add('is-offline');
      if (btn.__missing) return;
      btn.__missing = true;
      if (btn.querySelector('.cv2-attach-offline')) return;
      var label = !navigator.onLine ? 'Not available offline' : 'Could not load preview';
      btn.appendChild(el('span', 'cv2-attach-offline', label));
    }

    // Older image attachments have no stored thumbnail, so the server answers
    // with the full original. Build a small thumbnail once, keep it in the
    // local cache for instant later loads and store it for other devices.
    function cacheLegacyThumb(spec, blob, attachmentId) {
      if (!window.AlixMedia || !AlixMedia.prepareImage) return;
      AlixMedia.prepareImage(blob).then(function (res) {
        if (!res || !res.thumb) return;
        try { AlixMedia.seed(spec, { thumb: res.thumb }); } catch (e) {}
        if (navigator.onLine && api.uploadVariant) api.uploadVariant(attachmentId, 'thumb', res.thumb);
      }).catch(function () {});
    }

    function hydrateChatMedia(btn) {
      if (btn.__hydrated) return;
      btn.__hydrated = true;
      var a = btn.__alixAttachment;
      if (!a || !a.id || a.id === 'pending') return;
      var img = btn.querySelector('img');
      if (!img) return;
      var spec = attachmentSpec(a);
      var fallbackTried = false;
      img.onload = function reveal() {
        btn.classList.remove('is-offline');
        var missing = btn.querySelector('.cv2-attach-offline');
        if (missing) missing.remove();
        btn.__missing = false;
        img.classList.add('is-loaded');
        btn.classList.add('is-loaded');
      };
      function reveal() { img.onload(); }
      function fallback() {
        if (fallbackTried || !navigator.onLine) return markMissingMedia(btn, spec);
        fallbackTried = true;
        if (spec.kind === 'image') {
          img.src = spec.url;
        } else if (window.AlixThumbs) {
          AlixThumbs.get({ id: a.id, url: spec.url, thumbUrl: '' }).then(function (url) {
            if (url) img.src = url;
            else markMissingMedia(btn, spec);
          }).catch(function () { markMissingMedia(btn, spec); });
        } else {
          markMissingMedia(btn, spec);
        }
      }
      img.onerror = fallback;
      if (img.complete && img.naturalWidth > 0) reveal();

      // One request only: the media store downloads once, caches the bytes and
      // hands back a local blob URL. A direct <img src> plus this fetch used to
      // download the same photo twice and left the bubble grey for seconds.
      if (!window.AlixMedia) {
        if (spec.thumbUrl) img.src = spec.thumbUrl;
        else fallback();
        return;
      }
      var cachedThumb = AlixMedia.peekUrl(a.id, 'thumb');
      if (cachedThumb) {
        img.src = cachedThumb;
        if (img.complete && img.naturalWidth > 0) reveal();
        return;
      }
      AlixMedia.loadVariant(spec, 'thumb').then(function (res) {
        if (!res || !res.url) return fallback();
        img.src = res.url;
        if (img.complete && img.naturalWidth > 0) reveal();
        if (a.kind === 'image' && res.blob && res.actualVariant === 'original') {
          cacheLegacyThumb(spec, res.blob, a.id);
        }
        if (spec.kind === 'image' && navigator.onLine && res.actualVariant !== 'original') {
          // Prepare the preview in the background so opening is instant.
          AlixMedia.loadVariant(spec, 'preview').catch(function () {});
        }
      }).catch(function (err) {
        if (err && err.code === 'offline') {
          return AlixMedia.getCached(a.id, 'original').then(function (rec) {
            if (rec) img.src = rec.url;
            else markMissingMedia(btn, spec);
          }).catch(function () { markMissingMedia(btn, spec); });
        }
        fallback();
      });
    }

    function observeChatMedia(btn, a) {
      btn.__alixAttachment = a;
      var obs = ensureMediaObserver();
      if (obs) { obs.observe(btn); return; }
      hydrateChatMedia(btn);
    }

    function openChatMedia(a, sourceEl) {
      if (!window.AlixMediaViewer || typeof window.AlixMediaViewer.open !== 'function') {
        window.open('/api/chat/attachment/' + a.id, '_blank', 'noopener');
        return;
      }
      var list = [];
      var targetIdx = 0;
      filteredItems().forEach(function (m) {
        var att = m._attachment || attachmentMap[m.id];
        if (!att || !att.id || att.id === 'pending') return;
        if (att.kind !== 'image' && att.kind !== 'video') return;
        if (att.id === a.id) targetIdx = list.length;
        list.push(attachmentSpec(att));
      });
      if (!list.length) list = [attachmentSpec(a)];
      window.AlixMediaViewer.open({ items: list, index: targetIdx, sourceEl: sourceEl, conversationId: id });
    }

    function buildChatMedia(a) {
      var isVideo = a.kind === 'video';
      var btn = el('button', 'cv2-attach-media' + (isVideo ? ' is-video' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-label', isVideo ? 'Open video' : 'Open photo');
      btn.style.touchAction = 'manipulation';
      if (a.id && a.id !== 'pending') btn.setAttribute('data-media-id', a.id);
      var img = document.createElement('img');
      img.alt = a.name || (isVideo ? 'Video' : 'Photo');
      img.decoding = 'async';
      img.draggable = false;
      btn.appendChild(img);
      btn.appendChild(el('span', 'cv2-attach-shimmer'));
      if (isVideo) {
        var play = el('span', 'cv2-play-badge', PLAY_ICON);
        btn.appendChild(play);
        var dur = formatDuration(a.durationMs);
        if (dur) btn.appendChild(el('span', 'cv2-attach-dur', dur));
      }
      if (a.id === 'pending') {
        btn.disabled = true;
        btn.style.cursor = 'default';
        if (a.localUrl) { img.src = a.localUrl; img.classList.add('is-loaded'); btn.classList.add('is-loaded'); }
        return btn;
      }
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        openChatMedia(a, btn);
      });
      observeChatMedia(btn, a);
      return btn;
    }

    window.CV2_BUILD_MEDIA = buildChatMedia;

    function uploadLimitBytes(kind) {
      return (kind === 'video' || kind === 'file') ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
    }

    function sendAttachment(blob, kind, name, mime, durationMs, options) {
      if (state.readOnly) return Promise.resolve(false);
      options = options || {};
      if (!blob || !blob.size) { toastMsg('Nothing to send'); return Promise.resolve(false); }
      var maxBytes = uploadLimitBytes(kind);
      if (blob.size > maxBytes) { toastMsg('File is larger than ' + Math.round(maxBytes / 1048576) + 'MB'); return Promise.resolve(false); }
      var localId = 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      var localUrl = '';
      if (kind === 'image' && window.URL && URL.createObjectURL) {
        try { localUrl = URL.createObjectURL(blob); } catch (e) {}
      }
      var placeholder = {
        id: localId,
        body: '',
        senderId: state.meId,
        createdAt: new Date().toISOString(),
        isMine: true,
        _attachment: { id: 'pending', kind: kind, name: name, size: blob.size, mime: mime, durationMs: durationMs || 0, localUrl: localUrl, _uploading: true },
      };
      state.items.push(placeholder);
      state.seen[localId] = true;
      render([placeholder]);
      scrollToBottom(true);

      var variants = { thumb: null, preview: null, width: null, height: null, durationMs: durationMs || 0 };
      var prepare = Promise.resolve();
      if (window.AlixMedia && kind === 'image') {
        prepare = AlixMedia.prepareImage(blob).then(function (res) {
          if (res) variants = Object.assign(variants, res);
        }).catch(function () {});
      } else if (window.AlixMedia && kind === 'video') {
        prepare = AlixMedia.prepareVideo(blob).then(function (res) {
          if (res) variants = Object.assign(variants, res);
        }).catch(function () {});
      }

      return prepare.then(function () {
        return api.uploadAttachment(id, blob, { kind: kind, name: name, mime: mime, durationMs: variants.durationMs || durationMs });
      })
        .then(function (att) {
          if (!att || !att.id) throw new Error((att && att.error) || 'Upload failed');
          // Keep our own upload locally for instant display and offline use.
          if (window.AlixMedia) {
            AlixMedia.seed({
              id: att.id, kind: kind,
              url: '/api/chat/attachment/' + att.id,
              thumbUrl: '/api/chat/attachment/' + att.id + '?variant=thumb',
              previewUrl: kind === 'image' ? '/api/chat/attachment/' + att.id + '?variant=preview' : '',
              name: name, mime: mime, size: blob.size,
              width: variants.width, height: variants.height,
              durationMs: variants.durationMs || durationMs || 0,
              conversationId: id,
            }, { thumb: variants.thumb, preview: variants.preview, original: blob }).catch(function () {});
          }
          var variantJobs = [];
          if (variants.thumb && api.uploadVariant) variantJobs.push(api.uploadVariant(att.id, 'thumb', variants.thumb));
          if (variants.preview && api.uploadVariant) variantJobs.push(api.uploadVariant(att.id, 'preview', variants.preview));
          return Promise.all(variantJobs).then(function () {
            return api.send(id, attachmentLabel(kind, name)).then(function (res) {
              var savedId = res && (res.id || (res.message && res.message.id));
              if (!savedId) throw new Error('Message failed');
              return api.attach(att.id, savedId).then(function (link) {
                if (!link || !link.ok || link.messageId !== savedId) throw new Error('Could not link attachment');
                return { att: att, savedId: savedId };
              });
            });
          });
        })
        .then(function (out) {
          transcriptRevision += 1;
          var idx = state.items.indexOf(placeholder);
          var real = {
            id: out.savedId,
            body: attachmentLabel(kind, name),
            senderId: state.meId,
            createdAt: new Date().toISOString(),
            isMine: true,
          };
          out.att.durationMs = out.att.durationMs || variants.durationMs || durationMs || 0;
          out.att.messageId = out.savedId;
          state.seen[out.savedId] = true;
          attachmentMap[out.savedId] = out.att;
          var existing = -1;
          for (var i = 0; i < state.items.length; i += 1) {
            if (state.items[i] !== placeholder && state.items[i].id === out.savedId) { existing = i; break; }
          }
          if (idx >= 0) state.items[idx] = real;
          else if (existing < 0) state.items.push(real);
          if (existing >= 0 && existing !== idx) state.items.splice(existing, 1);
          if (localUrl) { try { URL.revokeObjectURL(localUrl); } catch (e) {} }
          cacheSave(state.items);
          refreshTranscript();
          if (state.atBottom) scrollToBottom(true);
          return true;
        })
        .catch(function (err) {
          var idx2 = state.items.indexOf(placeholder);
          if (idx2 >= 0) state.items.splice(idx2, 1);
          refreshTranscript();
          if (localUrl) { try { URL.revokeObjectURL(localUrl); } catch (e) {} }
          var offline = !navigator.onLine || err.network || err.name === 'TypeError' || err.status === 0;
          if (offline && !options.skipQueue && window.AlixMedia) {
            AlixMedia.queueUpload({
              conversationId: id, kind: kind, name: name, mime: mime,
              durationMs: variants.durationMs || durationMs || 0, blob: blob,
            }).then(function () {
              toastMsg('You are offline. This will send when you are back online.');
            }).catch(function () {
              toastMsg('You are offline. Try again when you connect.');
            });
            return false;
          }
          toastMsg((err && err.message) || 'Upload failed');
          return false;
        });
    }

    function flushQueuedUploads() {
      if (!navigator.onLine || !window.AlixMedia || state.flushingQueue || !window.AlixMedia.listUploads) return;
      state.flushingQueue = true;
      AlixMedia.listUploads().then(function (list) {
        var mine = (list || []).filter(function (u) { return u && u.conversationId === id; });
        if (!mine.length) return null;
        return mine.reduce(function (chain, rec) {
          return chain.then(function () {
            if (!navigator.onLine) return null;
            return sendAttachment(rec.blob, rec.kind, rec.name, rec.mime, rec.durationMs, { skipQueue: true }).then(function (ok) {
              if (ok) return AlixMedia.deleteUpload(rec.id);
              return null;
            });
          });
        }, Promise.resolve());
      }).catch(function () {}).then(function () {
        state.flushingQueue = false;
      }, function () {
        state.flushingQueue = false;
      });
    }

    function handleOnline() {
      flushQueuedUploads();
      // Retry thumbnails that could not load while offline.
      log.querySelectorAll('.cv2-attach-media').forEach(function (btn) {
        if (btn.__missing) {
          btn.__missing = false;
          var badge = btn.querySelector('.cv2-attach-offline');
          if (badge) badge.remove();
          btn.__hydrated = false;
          hydrateChatMedia(btn);
        }
      });
    }
    window.addEventListener('online', handleOnline);
    setTimeout(flushQueuedUploads, 1200);

    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      var kind = /^image\//.test(file.type) ? 'image' : (/^video\//.test(file.type) ? 'video' : 'file');
      sendAttachment(file, kind, file.name || 'Attachment', file.type || 'application/octet-stream', 0);
    });

    /* ---- voice notes: record → preview → send, with visible state ---- */
    var recbar = el('div', 'cv2-recbar');
    recbar.hidden = true;
    root.insertBefore(recbar, bar);

    var recorder = null;
    var recStream = null;
    var recChunks = [];
    var recStartedAt = 0;
    var recTimer = null;
    var recBlob = null;
    var recType = '';
    var recDuration = 0;
    var recPreviewUrl = null;

    function stopStream() {
      recbar._alixVoiceStream = null;
      if (!recStream) return;
      recStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      recStream = null;
    }

    function resetMic() {
      micBtn.classList.remove('rec');
      micBtn.innerHTML = ICONS.mic;
      micBtn.setAttribute('aria-label', 'Record voice note');
      input.placeholder = 'Message…';
    }

    function hideRec() {
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      recbar.hidden = true;
      recbar.innerHTML = '';
      resetMic();
    }

    function cancelRecording() {
      if (recorder && recorder.state !== 'inactive') {
        try { recorder.onstop = null; recorder.stop(); } catch (e) {}
      }
      recorder = null;
      stopStream();
      recChunks = [];
      if (recPreviewUrl) { URL.revokeObjectURL(recPreviewUrl); recPreviewUrl = null; }
      recBlob = null;
      hideRec();
      toastMsg('Recording cancelled');
    }

    function renderRecording() {
      recbar._alixVoiceStream = recStream;
      recbar.hidden = false;
      recbar.innerHTML =
        '<span class="cv2-recdot"></span>' +
        '<span class="cv2-reclabel">Recording</span>' +
        '<span class="cv2-rectime">0:00</span>' +
        '<button type="button" class="cv2-recbtn danger" data-rec="cancel">Cancel</button>' +
        '<button type="button" class="cv2-recbtn primary" data-rec="stop">Stop</button>';
      recbar.querySelector('[data-rec="cancel"]').addEventListener('click', cancelRecording);
      recbar.querySelector('[data-rec="stop"]').addEventListener('click', function () {
        if (recorder && recorder.state === 'recording') recorder.stop();
      });
      var timeEl = recbar.querySelector('.cv2-rectime');
      recTimer = setInterval(function () {
        var s = Math.max(0, Math.round((Date.now() - recStartedAt) / 1000));
        timeEl.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      }, 500);
    }

    function renderPreview() {
      if (recTimer) { clearInterval(recTimer); recTimer = null; }
      if (recPreviewUrl) URL.revokeObjectURL(recPreviewUrl);
      recPreviewUrl = URL.createObjectURL(recBlob);
      recbar.hidden = false;
      var recSecs = Math.round(recDuration / 1000);
      recbar.innerHTML =
        '<span class="cv2-reclabel">Voice note</span>' +
        '<span class="cv2-rectime">' + Math.floor(recSecs / 60) + ':' + String(recSecs % 60).padStart(2, '0') + '</span>' +
        '<audio controls preload="metadata" src="' + recPreviewUrl + '"></audio>' +
        '<button type="button" class="cv2-recbtn danger" data-rec="discard">Discard</button>' +
        '<button type="button" class="cv2-recbtn primary" data-rec="send">Send</button>';
      recbar.querySelector('[data-rec="discard"]').addEventListener('click', function () {
        if (recPreviewUrl) { URL.revokeObjectURL(recPreviewUrl); recPreviewUrl = null; }
        recBlob = null;
        if (window.AlixSound) window.AlixSound.play('recordCancel');
        hideRec();
      });
      recbar.querySelector('[data-rec="send"]').addEventListener('click', sendRecording);
    }

    function sendRecording() {
      if (!recBlob) return;
      recbar.innerHTML = '<span class="cv2-recdot"></span><span class="cv2-recstatus">Uploading voice note…</span>';
      var blob = recBlob;
      recBlob = null;
      sendAttachment(blob, 'audio', 'Voice message', recType, recDuration).then(function (ok) {
        if (ok) {
          if (window.AlixSound) window.AlixSound.play('messageOut');
          recbar.innerHTML = '<span class="cv2-recstatus">Voice message sent</span>';
          if (recPreviewUrl) { URL.revokeObjectURL(recPreviewUrl); recPreviewUrl = null; }
          setTimeout(hideRec, 900);
        } else {
          if (window.AlixSound) window.AlixSound.play('error');
          recbar.innerHTML = '<span class="cv2-recstatus" style="color:#c02327">Upload failed — tap the mic to try again</span>';
          setTimeout(hideRec, 2600);
        }
      });
    }

    micBtn.addEventListener('click', function () {
      if (recorder && recorder.state === 'recording') {
        if (window.AlixSound) window.AlixSound.play('recordStop');
        recorder.stop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        toastMsg('Voice recording is not supported here');
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!root.isConnected || recStream) {
          stream.getTracks().forEach(function (track) { track.stop(); });
          return;
        }
        recStream = stream;
        var mime = window.MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
          : (window.MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
        recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        recChunks = [];
        recStartedAt = Date.now();
        recorder.ondataavailable = function (event) { if (event.data && event.data.size) recChunks.push(event.data); };
        recorder.onstop = function () {
          recDuration = Date.now() - recStartedAt;
          recType = (recorder && recorder.mimeType) || 'audio/webm';
          recBlob = new Blob(recChunks, { type: recType });
          recChunks = [];
          recorder = null;
          resetMic();
          stopStream();
          if (recBlob.size < 800) {
            recBlob = null;
            hideRec();
            toastMsg('Recording too short');
            return;
          }
          renderPreview();
        };
        recorder.start();
        if (window.AlixSound) window.AlixSound.play('recordStart');
        micBtn.classList.add('rec');
        micBtn.innerHTML = ICONS.stop;
        micBtn.setAttribute('aria-label', 'Stop recording');
        input.placeholder = 'Recording voice note…';
        renderRecording();
      }).catch(function () {
        stopStream();
        hideRec();
        toastMsg('Microphone permission is needed for voice notes');
      });
    });

    function prefsLoad() { return prefs(id); }
    function prefsSave(p) { savePrefs(id, p); }

    function applyPrefsUI() {
      var p = prefsLoad();
      var server = state.extras.prefs || {};
      var muted = typeof server.muted === 'boolean' ? server.muted : !!p.muted;
      var pinned = typeof server.pinned === 'boolean' ? server.pinned : !!p.pinned;
      var baseSub = subText.textContent.replace(/ · Muted$/, '');
      subText.textContent = muted ? (baseSub ? baseSub + ' · Muted' : 'Muted') : baseSub;
      if (muted) sub.classList.add('muted');
      else sub.classList.remove('muted');
      if (pinned) { var flag = root.querySelector('.cv2-pinflag'); if (!flag) { flag = el('span', 'cv2-flag', 'Pinned'); flag.className = 'cv2-flag cv2-pinflag'; nameRow.appendChild(flag); } }
      else { var f2 = root.querySelector('.cv2-pinflag'); if (f2) f2.remove(); }
      var archivedFlag = root.querySelector('.cv2-archflag');
      if (server.archived) {
        if (!archivedFlag) { archivedFlag = el('span', 'cv2-flag cv2-archflag', 'Archived'); nameRow.appendChild(archivedFlag); }
      } else if (archivedFlag) archivedFlag.remove();
    }

    function saveServerPrefs(patch, done) {
      var local = prefsLoad();
      Object.keys(patch).forEach(function (k) { local[k] = patch[k]; });
      prefsSave(local);
      api.prefs(id, patch).then(function (server) {
        if (server && !server.error) state.extras.prefs = server;
        applyPrefsUI();
        if (done) done();
      });
    }

    function applyBg() {
      var value = readBg(state.meId, id);
      root.classList.toggle('cv2-bg-selected', value !== null);
      wall.style.removeProperty('background');
      if (!value) {
        root.classList.remove('cv2-has-bg');
        return;
      }
      root.classList.add('cv2-has-bg');
      if (value.indexOf('photo:') === 0) {
        wall.style.setProperty('background', 'center / cover no-repeat url("' + value.slice(6) + '")', 'important');
      } else {
        // Presets may include position and size, so use the full shorthand.
        wall.style.setProperty('background', value, 'important');
      }
    }
    root.addEventListener('alix:use-appearance-background', function (event) {
      var choice = event.detail;
      if (choice && writeBg(state.meId, id, choice.css, choice.all)) {
        applyBg();
        event.preventDefault();
      }
    });

    function forward(labelPattern, fallback) {
      var controls = document.querySelectorAll('[aria-label]');
      for (var i = 0; i < controls.length; i += 1) {
        var label = controls[i].getAttribute('aria-label') || '';
        if (labelPattern.test(label) && !root.contains(controls[i])) {
          controls[i].click();
          return true;
        }
      }
      if (fallback) fallback();
      return false;
    }
    callBtn.addEventListener('click', function () { forward(/start voice call|audio call|call/i); });
    videoBtn.addEventListener('click', function () { forward(/start video call|video call/i); });
    attach.setAttribute('aria-label', 'Attach a file');
    attach.addEventListener('click', function () { fileInput.click(); });

    dots.addEventListener('click', function (event) {
      event.stopPropagation();
      menu.hidden = !menu.hidden;
    });
    function dismissMenu(event) {
      if (!menu.hidden && !menu.contains(event.target) && event.target !== dots) menu.hidden = true;
    }
    document.addEventListener('click', dismissMenu);

    function closeSheet() { sheet.hidden = true; sheetCard.innerHTML = ''; }
    sheet.addEventListener('click', function (event) {
      if (event.target !== sheet) return;
      if (!sheetCard.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { closeSheet(); return; }
      var closing = sheetCard;
      var motion = closing.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(7px)' }],
        { duration: 140, easing: 'cubic-bezier(.4,0,1,1)' });
      motion.onfinish = function () { if (sheetCard === closing) closeSheet(); };
    });

    function toastMsg(message, success) { toast(root, message, success); }

    function menuItem(label, icon, handler, onClass) {
      var item = el('button', null, (icon ? icon + ' ' : '') + label);
      item.type = 'button';
      if (onClass) item.classList.add(onClass);
      item.addEventListener('click', function () {
        menu.hidden = true;
        handler();
      });
      menu.appendChild(item);
      return item;
    }
    function sep() { menu.appendChild(el('div', 'cv2-menu-sep')); }

    function renderMenu() {
      menu.innerHTML = '';
      var p = prefsLoad();
      if(!state.isGroup) menuItem('View profile', ICONS.profile, function () {
        if (state.peer && state.peer.username) (window.AlixNav || function (p) { location.assign(p); })('/u/' + state.peer.username);
      });
      menuItem('Search in conversation', ICONS.search, function () { openSearch(); });
      menuItem('Select messages', ICONS.select, function () { enterSelection(); });
      menuItem('Shared media', ICONS.gallery, function () { openGallery(); });
      if (state.group?.can.announce) menuItem('New announcement',ICONS.pin,async()=>{
        const body=prompt('Announcement for everyone')?.trim();
        if(!body)return;
        const result=await send('POST','/api/conversations/'+id+'/messages',{body,announcement:true,clientId:crypto.randomUUID()});
        if(!result.id) toastMsg(result.error?.message || 'Could not announce');
        else poll();
      });
      if (state.isGroup) menuItem('Group info', ICONS.profile, function () { openGroupInfo(); });
      sep();
      var serverPrefs = state.extras.prefs || {};
      var mutedNow = typeof serverPrefs.muted === 'boolean' ? serverPrefs.muted : !!p.muted;
      var pinnedNow = typeof serverPrefs.pinned === 'boolean' ? serverPrefs.pinned : !!p.pinned;
      var archivedNow = !!serverPrefs.archived;
      menuItem(mutedNow ? 'Unmute notifications' : 'Mute notifications', ICONS.mute, function () {
        var next = !mutedNow;
        saveServerPrefs({ muted: next }, function () {
          toastMsg(next ? 'Notifications muted' : 'Notifications unmuted');
        });
      }, mutedNow ? 'is-on' : '');
      menuItem(pinnedNow ? 'Unpin conversation' : 'Pin conversation', ICONS.pin, function () {
        var next = !pinnedNow;
        saveServerPrefs({ pinned: next }, function () {
          toastMsg(next ? 'Conversation pinned' : 'Conversation unpinned');
        });
      }, pinnedNow ? 'is-on' : '');
      menuItem('Chat background', ICONS.bg, function () { openBg(); });
      sep();
      if(!state.isGroup) menuItem('Clear conversation', ICONS.clear, function () {
        if (!confirm('Clear this chat? Every message and attachment will be deleted permanently for both of you.')) return;
        api.clearAll(id).then(function (r) {
          if (!r || r.error) { toastMsg((r && r.error && r.error.message) || 'Could not clear chat'); return; }
          cacheClear();
          if (window.AlixMedia) {
            try { AlixMedia.clearConversation(id); } catch (e) {}
          }
          state.items = [];
          state.cursor = null;
          transcriptRevision += 1;
          state.seen = {};
          state.extras.deleted = {};
          try { localStorage.removeItem(deletedKey()); } catch (e) {}
          var local = prefsLoad();
          delete local.clearedAt;
          prefsSave(local);
          state.clearedAt = 0;
          renderAll();
          toastMsg('Chat cleared');
        });
      });
      menuItem(archivedNow ? 'Unarchive conversation' : 'Archive conversation', ICONS.archive, function () {
        var next = !archivedNow;
        saveServerPrefs({ archived: next }, function () {
          toastMsg(next ? 'Conversation archived' : 'Conversation unarchived');
        });
      }, archivedNow ? 'is-on' : '');
      if (state.peer && state.peer.id) {
        sep();
        menuItem('Block contact', ICONS.block, function () {
          if (!confirm('Block this contact?')) return;
          api.block(state.peer.id).then(function (r) {
            if (!r || !r.blocked) { toastMsg('Could not block this contact. Try again.'); return; }
            toastMsg('Contact blocked');
            setTimeout(returnToInbox, 600);
          });
        });
        menuItem('Report contact', ICONS.report, function () {
          api.report(state.peer.id).then(function (r) {
            if (r && r.success) toastMsg('Report submitted. Thank you.');
            else toastMsg('Reporting is unavailable right now.');
          });
        });
      }
    }

    function openSearch() {
      search.classList.add('on');
      searchInput.focus();
    }
    function closeSearch() {
      search.classList.remove('on');
      searchInput.value = '';
      state.searchQuery = '';
      applySearch();
      dots.focus();
    }
    function applySearch(jumpToFirst) {
      var q = (state.searchQuery || '').toLowerCase();
      var rows = log.querySelectorAll('.cv2-row');
      var hits = 0;
      rows.forEach(function (row) {
        row.classList.remove('hit');
        if (!q) return;
        var text = (row.textContent || '').toLowerCase();
        if (text.indexOf(q) !== -1) { row.classList.add('hit'); hits += 1; }
      });
      searchCount.textContent = q ? (hits + ' match' + (hits === 1 ? '' : 'es')) : '';
      if (q && jumpToFirst) {
        var first = log.querySelector('.cv2-row.hit');
        if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    }
    searchInput.addEventListener('input', function () { state.searchQuery = searchInput.value; applySearch(true); });

    function gallerySpecs() {
      var list = [];
      var seen = {};
      function push(spec) {
        var key = spec.id || spec.url;
        if (!key || seen[key]) return;
        seen[key] = 1;
        list.push(spec);
      }
      filteredItems().forEach(function (m) {
        var att = m._attachment || attachmentMap[m.id];
        if (!att || !att.id || att.id === 'pending') return;
        if (att.kind !== 'image' && att.kind !== 'video') return;
        push(attachmentSpec(att));
      });
      state.items.forEach(function (m) {
        if (!m.story || !m.story.media || !m.story.media.url) return;
        var media = m.story.media;
        push({
          id: media.id || '',
          kind: media.kind === 'video' ? 'video' : 'image',
          url: media.url,
          thumbUrl: media.thumbUrl || '',
          previewUrl: '',
          name: 'Story',
          kindLabel: 'Story',
        });
      });
      return list;
    }

    function openGallery() {
      var items = gallerySpecs();
      var html = '<h3>Shared media</h3><p>Photos and videos shared in this conversation.</p>';
      if (!items.length) {
        html += '<p style="opacity:.6;text-align:center;padding:20px 0;">No shared media yet.</p>';
      } else {
        html += '<div class="cv2-media-grid">';
        items.forEach(function (item, i) {
          var thumb = (window.AlixMedia && item.id ? AlixMedia.peekUrl(item.id, 'thumb') : '') || item.thumbUrl || item.url || '';
          html += '<button type="button" class="cv2-gallery-item" data-gal-index="' + i + '" aria-label="Open media">' +
            '<img alt="" loading="lazy" src="' + escapeHtml(thumb) + '">' +
            (item.kind === 'video' ? '<span class="cv2-play-badge">' + PLAY_ICON + '</span>' : '') +
            '</button>';
        });
        html += '</div>';
      }
      sheetCard.innerHTML = html;
      sheet.hidden = false;
      sheetCard.querySelectorAll('[data-gal-index]').forEach(function (btn) {
        var im = btn.querySelector('img');
        if (im) {
          if (im.complete && im.naturalWidth > 0) im.classList.add('is-loaded');
          im.addEventListener('load', function () { im.classList.add('is-loaded'); });
          im.addEventListener('error', function () {
            var idx = Number(btn.getAttribute('data-gal-index'));
            var item = items[idx];
            if (item && item.id && window.AlixMedia) {
              AlixMedia.getCached(item.id, 'original').then(function (rec) {
                if (rec) { im.src = rec.url; im.classList.add('is-loaded'); }
              }).catch(function () {});
            }
          });
        }
        btn.addEventListener('click', function () {
          var idx = Number(btn.getAttribute('data-gal-index'));
          if (window.AlixMediaViewer && typeof window.AlixMediaViewer.open === 'function') {
            window.AlixMediaViewer.open({ items: items, index: idx, sourceEl: btn, conversationId: id });
          } else if (items[idx]) {
            window.open(items[idx].url, '_blank', 'noopener');
          }
        });
      });
    }

    function openBg() {
      var current = readBg(state.meId, id);
      var presets = [
        { id: 'plain', label: 'Plain', css: '' },
        { id: 'dots', label: 'Dots', css: 'radial-gradient(rgba(120,140,170,.35) 1px, transparent 1px) 0 0/18px 18px' },
        { id: 'dusk', label: 'Dusk', css: 'linear-gradient(160deg,#101b35,#17325c 60%,#0a1122)' },
        { id: 'mint', label: 'Mint', css: 'linear-gradient(160deg,#0f2a24,#14493a)' },
      ];
      var html = '<h3>Chat background</h3><p>Only you see this background. It stays on this device for your account.</p>';
      html += '<div class="cv2-bg-grid">';
      presets.forEach(function (preset) {
        var isOn = (preset.css === '' && !current) || (current === preset.css && preset.css !== '');
        html += '<button type="button" class="cv2-bg-swatch' + (isOn ? ' is-on' : '') + '" data-bg="' + encodeURIComponent(preset.css) + '" style="background:' + (preset.css || 'var(--surface-2, #eef2f8)') + '" title="' + preset.label + '"></button>';
      });
      html += '</div>';
      html += '<label style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:13px;cursor:pointer;">';
      html += '<input type="checkbox" id="cv2-bg-global" style="width:16px;height:16px;accent-color:var(--accent,#16c784);">';
      html += 'Apply to all my chats (unchecked: this chat only)</label>';
      html += '<div style="display:flex;gap:8px;margin-bottom:12px;">';
      html += '<label style="flex:1;display:grid;place-items:center;height:40px;border-radius:12px;border:1px dashed var(--border,#dbe3ef);cursor:pointer;font-size:13px;">Choose photo<input type="file" accept="image/*" style="display:none;" id="cv2-bg-file"></label>';
      html += '<button type="button" id="cv2-bg-reset" style="flex:0 0 auto;padding:0 14px;height:40px;border-radius:12px;border:1px solid var(--border,#dbe3ef);background:transparent;color:inherit;cursor:pointer;font-size:13px;">Reset</button>';
      html += '</div>';
      sheetCard.innerHTML = html;
      sheet.hidden = false;

      function isGlobal() { var cb = sheetCard.querySelector('#cv2-bg-global'); return !!(cb && cb.checked); }
      sheetCard.querySelectorAll('.cv2-bg-swatch').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var val = decodeURIComponent(btn.getAttribute('data-bg') || '');
          if (!writeBg(state.meId, id, val, isGlobal())) { toastMsg('Could not save background on this device'); return; }
          applyBg();
          closeSheet();
          toastMsg(val ? 'Background updated' : 'Background reset', true);
        });
      });
      var fileInput = sheetCard.querySelector('#cv2-bg-file');
      if (fileInput) {
        fileInput.addEventListener('change', function (e) {
          var f = e.target.files && e.target.files[0];
          if (!f) return;
          var all = isGlobal();
          var reader = new FileReader();
          reader.onload = function (ev) {
            var img = new Image();
            img.onload = function () {
              var max = 720;
              var w = img.width, h = img.height;
              if (w > max || h > max) {
                if (w >= h) { h = Math.round(h * (max / w)); w = max; }
                else { w = Math.round(w * (max / h)); h = max; }
              }
              var canvas = document.createElement('canvas');
              canvas.width = w; canvas.height = h;
              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
              var data = canvas.toDataURL('image/jpeg', 0.82);
              if (!writeBg(state.meId, id, 'photo:' + data, all)) { toastMsg('Could not save background on this device'); return; }
              applyBg();
              closeSheet();
              toastMsg('Background updated', true);
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(f);
        });
      }
      var resetBtn = sheetCard.querySelector('#cv2-bg-reset');
      if (resetBtn) resetBtn.addEventListener('click', function () {
        if (!writeBg(state.meId, id, '', isGlobal())) { toastMsg('Could not save background on this device'); return; }
        applyBg();
        closeSheet();
        toastMsg('Background reset', true);
      });
    }

    function isOwn(message) {
      if (typeof message.isMine === 'boolean') return message.isMine;
      var mine = state.meId;
      var sender = message.senderId || message.sender_id || (message.sender && message.sender.id);
      return !!(mine && sender && String(sender) === String(mine));
    }

    function clearCutoff() { return state.clearedAt || (prefsLoad().clearedAt ? new Date(prefsLoad().clearedAt).getTime() : 0); }
    function cacheKey() { return 'alix.chat.cache.' + state.meId + '.' + id; }
    function cacheLoad() {
      try { var raw = localStorage.getItem(cacheKey()); if (!raw) return null; var parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : null; } catch (e) { return null; }
    }
    function cacheSave(items) {
      try { localStorage.setItem(cacheKey(), JSON.stringify((items || []).filter(function (item) { return !String(item.id).startsWith('local-'); }).slice(-200))); } catch (e) {}
    }
    function cacheClear() { try { localStorage.removeItem(cacheKey()); } catch (e) {} }

    function filteredItems(messages = state.items) {
      var cutoff = clearCutoff();
      var deleted = state.extras.deleted || {};
      var seenIds = {};
      return messages.filter(function (m) {
        if (deleted[m.id]) return false;
        // A poll can beat the send response; never render the same message twice.
        if (m.id && seenIds[m.id]) return false;
        if (m.id) seenIds[m.id] = 1;
        if (!cutoff) return true;
        var t = new Date(m.createdAt || m.created_at).getTime();
        return !t || t > cutoff;
      });
    }

    function buildTranscript() {
      var frag = document.createDocumentFragment();
      var items = filteredItems();
      renderDay = null;
      if (!items.length) frag.appendChild(el('div', 'cv2-empty', 'No messages yet. Say hello 👋'));
      else items.forEach(function (message) { renderInto(frag, message); });
      return frag;
    }

    // One swap instead of "empty the log, then paint it back": the transcript
    // never shows a blank frame while it re-renders.
    function swapTranscript() {
      var frag = buildTranscript();
      if (log.replaceChildren) log.replaceChildren(frag);
      else { log.innerHTML = ''; log.appendChild(frag); }
    }

    // A transcript signature covers everything a repaint would change, so
    // extras/attachments arriving twice in a row cannot repaint an identical
    // conversation (which is what made the chat flash on open).
    var lastRenderedSig = '';
    var attachmentSelector = ".cv2-attach-media, .cv2-voice, .cv2-attach-audio, .cv2-attach-file";
    function groupSender(message){
      if(!state.isGroup || isOwn(message))return null;
      return state.participants.find(p=>p.id===message.senderId)||{username:'Former member'};
    }
    function chatBubble(m,own,attachment,build){
      const row=bubble(m,own,attachment,build);
      const box=row.querySelector('.cv2-bubble');
      if(m.announcement)box.prepend(el('strong','ag-announcement','Announcement'));
      const person=groupSender(m);
      if(!person)return row;
      row.dataset.sender=m.senderId;
      const label=el('span','ag-sender',person.username);
      if(person.avatarUrl){
        const img=el('img');img.src=person.avatarUrl;img.alt='';img.loading='lazy';label.prepend(img);
      }
      if(person.isVerified){
        const badge=el('span');badge.innerHTML=verifiedSvg(VERIFIED_COLORS[person.badgeColor]||VERIFIED_COLORS.blue);
        label.append(badge);
      }
      box.prepend(label);
      return row;
    }
    function markSenders(){
      if(!state.isGroup)return;
      for(const row of log.querySelectorAll('[data-sender]')){
        row.classList.toggle('ag-continued',row.previousElementSibling?.dataset.sender===row.dataset.sender);
      }
    }
    function messageSignature(m) {
      var ex = state.extras;
      return JSON.stringify([
        m.id, m.announcement, groupSender(m)?.username, groupSender(m)?.avatarUrl, groupSender(m)?.isVerified, m.createdAt || m.created_at, m.body || m.content || m.text || '',
        !!m.retrySend, ex.replies[m.id] || m._reply, ex.reactions[m.id], ex.mine[m.id],
        ex.edits[m.id], (m._attachment || attachmentMap[m.id] || {}).id, m.story,
      ]);
    }

    function transcriptSig() {
      return JSON.stringify(filteredItems().map(messageSignature));
    }

    function refreshTranscript() {
      var items = filteredItems();
      var sig = transcriptSig();
      if (sig === lastRenderedSig) return;
      lastRenderedSig = sig;
      queueMicrotask(markSenders);
      if (!items.length || !log.querySelector('.cv2-row')) {
        swapTranscript();
      } else {
        var top = log.scrollTop;
        var previous = new Map();
        var anchor = null;
        var ids = new Set(items.map(function (item) { return item.id; }));
        log.querySelectorAll('.cv2-row').forEach(function (row) {
          previous.set(row.dataset.msgId, row);
          if (!state.atBottom && !anchor && ids.has(row.dataset.msgId) && row.offsetTop + row.offsetHeight > top) {
            anchor = { id: row.dataset.msgId, offset: row.offsetTop - top };
          }
        });
        var previousDays = new Map();
        log.querySelectorAll('.cv2-day').forEach(function (row) {
          var key = row.dataset.day;
          if (previousDays.has(key)) row.remove();
          else previousDays.set(key, row);
        });
        var cursor = log.firstElementChild;
        var lastDay = null;
        items.forEach(function (item) {
          var day = localDay(item.createdAt ?? item.created_at);
          if (day && day !== lastDay) {
            var divider = previousDays.get(day);
            if (!divider) divider = dayDivider(day);
            if (divider === cursor) cursor = cursor.nextElementSibling;
            else log.insertBefore(divider, cursor);
            previousDays.delete(day);
            lastDay = day;
          }
          var row = previous.get(item.id);
          var signature = messageSignature(item);
          if (!row || row.cv2Signature !== signature) {
            var next = chatBubble(item, isOwn(item), item._attachment || attachmentMap[item.id], buildChatMedia);
            next.cv2Signature = signature;
            if (row) {
              var before = Array.from(row.querySelectorAll('.cv2-rx-chip'), function (chip) { return chip.textContent; });
              next.querySelectorAll('.cv2-rx-chip').forEach(function (chip) {
                if (!before.includes(chip.textContent)) chip.classList.add('cv2-reaction-enter');
              });
              // Keep a playing audio element or a loaded photo on reaction, reply and edit updates.
              var attachment = row.querySelector(attachmentSelector);
              var replacement = next.querySelector(attachmentSelector);
              if (attachment && replacement && row.cv2AttachmentId && row.cv2AttachmentId === (item._attachment || attachmentMap[item.id] || {}).id) {
                if (mediaObserver) mediaObserver.unobserve(replacement);
                replacement.replaceWith(attachment);
              }
            }
            next.cv2AttachmentId = (item._attachment || attachmentMap[item.id] || {}).id;
            log.insertBefore(next, cursor);
            if (row) {
              if (mediaObserver) row.querySelectorAll('.cv2-attach-media').forEach(function (node) { mediaObserver.unobserve(node); });
              if (row === cursor) cursor = row.nextElementSibling;
              row.remove();
            }
          } else if (row !== cursor) {
            log.insertBefore(row, cursor);
          } else {
            cursor = cursor.nextElementSibling;
          }
          previous.delete(item.id);
        });
        previousDays.forEach(function (row) { row.remove(); });
        previous.forEach(function (row) {
          if (mediaObserver) row.querySelectorAll('.cv2-attach-media').forEach(function (node) { mediaObserver.unobserve(node); });
          row.remove();
        });
        if (anchor) {
          var surviving = log.querySelector('.cv2-row[data-msg-id="' + anchor.id + '"]');
          if (surviving) log.scrollTop = surviving.offsetTop - anchor.offset;
        }
      }
      syncTypingRow();
      applySearch();
      syncSelectionRows();
      updateSelectionBar();
      if (state.atBottom) pinToBottom();
    }

    function syncTypingRow() {
      var shouldShow = state.peerTyping && filteredItems().length > 0;
      if (!shouldShow) {
        if (typingRow.parentNode) typingRow.remove();
        return;
      }
      if (typingRow.parentNode) return;
      var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 72;
      log.appendChild(typingRow);
      if (nearBottom) scrollToBottom(true);
    }

    var renderDay = null;
    function renderInto(container, message) {
      var day = localDay(message.createdAt ?? message.created_at);
      if (day && day !== renderDay) {
        container.appendChild(dayDivider(day));
        renderDay = day;
      }
      var attachment = message._attachment || attachmentMap[message.id];
      var row = chatBubble(message, isOwn(message), attachment, buildChatMedia);
      row.cv2Signature = messageSignature(message);
      row.cv2AttachmentId = attachment && attachment.id;
      container.appendChild(row);
    }

    function render(messagesList, opts) {
      var frag = document.createDocumentFragment();
      var fresh = !(opts && (opts.prepend || opts.animate === false));
      if (opts && opts.prepend) {
        renderDay = null;
      } else {
        var days = log.querySelectorAll('.cv2-day');
        renderDay = days.length ? days[days.length - 1].dataset.day : null;
      }
      messagesList.forEach(function (message) { renderInto(frag, message); });
      queueMicrotask(markSenders);
      if (fresh) {
        // Only messages arriving while the chat is open get motion; the initial
        // transcript and older pages must never animate.
        frag.querySelectorAll('.cv2-row').forEach(function (row) {
          row.classList.add('cv2-row-enter');
          row.addEventListener('animationend', function () {
            row.classList.remove('cv2-row-enter');
          }, { once: true });
        });
      }
      if (opts && opts.prepend) {
        // The new page starts its own groups. Only the touching groups can
        // share a date; move that date's divider above the older messages.
        if (renderDay && log.firstElementChild?.dataset.day === renderDay) log.firstElementChild.remove();
        log.insertBefore(frag, log.firstChild);
      } else log.insertBefore(frag, typingRow.parentNode === log ? typingRow : null);
    }

    function scrollToBottom(smooth) {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      log.scrollTo({ top: log.scrollHeight, behavior: smooth && !reduced ? 'smooth' : 'auto' });
    }

    function updateJump() {
      jump.hidden = state.atBottom;
      jumpCount.hidden = !state.unseenCount;
      jumpCount.textContent = state.unseenCount > 99 ? '99+' : String(state.unseenCount);
      jump.setAttribute('aria-label', state.unseenCount ? 'Jump to latest messages, ' + state.unseenCount + ' new' : 'Jump to latest messages');
      if (!jump.hidden) jump.style.bottom = Math.max(0, root.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom + 12) + 'px';
    }

    jump.addEventListener('click', function () {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollToBottom(!reduced);
    });
    var jumpResizeObserver = window.ResizeObserver ? new ResizeObserver(updateJump) : null;
    if (jumpResizeObserver) jumpResizeObserver.observe(log);

    function renderAll() {
      lastRenderedSig = transcriptSig();
      swapTranscript();
      if (filteredItems().length) {
        var saved = chatAnchors.get(state.meId + ':' + id);
        var row = saved && log.querySelector('.cv2-row[data-msg-id="' + saved.id + '"]');
        if (row) {
          log.scrollTop = row.offsetTop - saved.offset;
          state.atBottom = false;
          updateJump();
        } else {
          scrollToBottom(false);
          state.atBottom = true;
        }
      }
      applySearch();
      syncTypingRow();
      pinToBottom();
    }

    // Keep the view anchored while late layout (images, fonts, the typing row)
    // settles, so opening a chat does not visibly jump around.
    var pinTimer = null;
    function pinToBottom() {
      if (!state.atBottom) return;
      scrollToBottom(false);
      if (state.pinRaf) cancelAnimationFrame(state.pinRaf);
      state.pinRaf = requestAnimationFrame(function () {
        if (state.atBottom) scrollToBottom(false);
      });
      clearTimeout(pinTimer);
      pinTimer = setTimeout(function () {
        if (state.atBottom) scrollToBottom(false);
      }, 160);
    }

    // Older pages are fetched only when the reader actually scrolls up; the
    // transcript's own scroll position on open must never count as intent.
    [['touchstart', { passive: true }], ['wheel', { passive: true }], ['pointerdown', { passive: true }]].forEach(function (pair) {
      log.addEventListener(pair[0], function () { state.userScrolled = true; }, pair[1]);
    });
    log.addEventListener('keydown', function () { state.userScrolled = true; });

    log.addEventListener('scroll', function () {
      state.atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 48;
      if (state.atBottom && state.unseenCount) {
        state.unseenCount = 0;
        markRead();
      }
      updateJump();
      if (log.scrollTop < 60 && state.cursor && !state.loadingOlder && state.userScrolled && state.ready) loadOlder();
    });

    function loadOlder() {
      if (state.loadingOlder || !state.cursor) return;
      state.loadingOlder = true;
      var cursor = state.cursor;
      api.messages(id, cursor).then(function (data) {
        state.loadingOlder = false;
        if (!root.isConnected || state.cursor !== cursor) return;
        if (!data) { toastMsg('Could not load older messages. Scroll up to retry.'); return; }
        var items = filteredItems(normalize(data)).filter(function (item) { return !state.seen[item.id]; });
        var nextCursor = data.nextCursor || (data.pagination && data.pagination.nextCursor) || null;
        state.cursor = nextCursor === cursor ? null : nextCursor;
        if (!items.length) {
          if (state.cursor && !clearCutoff()) loadOlder();
          return;
        }
        items.forEach(function (item) { state.seen[item.id] = true; });
        state.items = items.concat(state.items);
        log.querySelector('.cv2-empty')?.remove();
        // Prepend in place and restore the reading position instead of wiping
        // and rebuilding the whole transcript.
        var previousHeight = log.scrollHeight;
        var previousTop = log.scrollTop;
        render(items, { prepend: true });
        log.scrollTop = previousTop + log.scrollHeight - previousHeight;
        lastRenderedSig = transcriptSig();
        if (state.pinRaf) cancelAnimationFrame(state.pinRaf);
      });
    }

    function normalize(data) {
      if (!data) return [];
      var items = data.items || data.messages || (Array.isArray(data) ? data : []);
      return (items || []).filter(function (m) { return m && !m.deletedAt && !m.deleted_at; });
    }

    var accessGeneration = 0;
    function refreshAccess() {
      var generation = ++accessGeneration;
      return api.conversation(id).then(function (data) {
        if (root.isConnected && generation === accessGeneration && data) applyConversation(data);
        return !!data && generation === accessGeneration;
      });
    }
    unblock.addEventListener('click', async function () {
      if (!state.blockedByMe || !state.peer?.id || unblock.disabled) return;
      unblock.disabled = true;
      unblock.textContent = 'Unblocking…';
      try {
        var result = await send('DELETE', '/api/users/' + encodeURIComponent(state.peer.id) + '/block');
        if (result?.blocked !== false) throw new Error();
        if (!await refreshAccess() && root.isConnected) accessText.textContent = 'Contact unblocked. Reopen this chat to refresh.';
      } catch (_) {
        if (root.isConnected) accessText.textContent = 'Could not unblock this contact. Try again.';
      } finally {
        unblock.disabled = false;
        unblock.textContent = 'Unblock contact';
      }
    });

    function applyConversation(data) {
      if (!data) return;
      var conversation = data.conversation || data.data || data;
      var participants = (conversation && (conversation.participants || conversation.members)) || data.participants || [];
      var others = participants.filter(function (p) {
        return String(p.id || p.userId || p.user_id) !== String(state.meId);
      });
      state.participants = participants;
      resolveReplyNames();
      if (state.ready) refreshTranscript();
      state.peer = others[0] || null;
      state.readOnly = conversation.canSend === false || (!conversation.isGroup && !state.peer);
      state.blockedByMe = conversation.blockedByMe === true;
      bar.hidden = state.readOnly;
      accessPanel.hidden = !state.readOnly;
      unblock.hidden = !state.blockedByMe;
      accessText.textContent = state.blockedByMe ? 'Unblock this contact first to send a message.' :
        state.readOnly ? 'Messaging is unavailable for this contact.' : '';
      if (state.readOnly) { stopTyping(); cancelRecording(); closeSheet(); }
      autosize();
      input.disabled = attach.disabled = micBtn.disabled = state.readOnly;
      callBtn.disabled = videoBtn.disabled = state.readOnly;
      var title = (conversation && (conversation.title || conversation.name)) || (state.peer && (state.peer.fullName || state.peer.full_name || state.peer.username)) || (state.readOnly ? 'Deleted or inactive account' : 'Conversation');
      name.textContent = title;
      state.isGroup = !!(conversation && conversation.isGroup);
      avatarButton.disabled = !state.isGroup && (!state.peer?.id || state.peer.id === state.meId);
      avatarButton.setAttribute('aria-label', state.isGroup || avatarButton.disabled ? title : 'Preview profile of ' + state.peer.username);
      if (!state.isGroup && state.peer && (state.peer.avatarUrl || state.peer.avatar_url)) {
        avatar.textContent = '';
        var img = el('img', 'cv2-avatar');
        img.src = state.peer.avatarUrl || state.peer.avatar_url;
        img.alt = '';
        avatar.replaceWith(img);
        avatar = img;
      } else {
        avatar.textContent = initials(title);
      }
      state.groupId = state.isGroup ? (conversation.id || id) : null;
      if (state.isGroup) {
        window.AlixGroups?.avatar(avatar,conversation);
        refreshGroup();
        if(state.ready)refreshTranscript();
      }
      var isVer = state.isGroup ? !!conversation.isVerified : !!(state.peer && (state.peer.isVerified || state.peer.is_verified));
      verified.setAttribute('aria-label',state.isGroup?'Verified group':'Verified account');
      verified.hidden = !isVer;
      if (isVer) {
        var color = VERIFIED_COLORS[(state.isGroup ? 'blue' : (state.peer.badgeColor || state.peer.verificationColor || 'blue'))] || VERIFIED_COLORS.blue;
        verified.innerHTML = verifiedSvg(color);
        verified.style.color = color;
      } else {
        verified.innerHTML = '';
      }
      subText.textContent = conversation && conversation.isGroup
        ? (participants.length + ' members')
        : (state.readOnly ? 'You can still read this conversation' : state.peer?.username ? '@' + state.peer.username : '');
      if (state.peer && state.peer.id) {
        var p = prefsLoad();
        if (p.muted) subText.textContent = (subText.textContent ? subText.textContent + ' · ' : '') + 'Muted';
      }
      state.presence = (state.peer && state.peer.presence) || null;
      renderPresence();
      renderMenu();
      applyPrefsUI();
    }

    var loadStatus = el('div', 'cv2-load-status');
    loadStatus.setAttribute('role', 'status');
    loadStatus.hidden = true;
    root.insertBefore(loadStatus, log);
    var loadStatusTimer;
    function showLoading() {
      log.setAttribute('aria-busy', 'true');
      clearTimeout(loadStatusTimer);
      loadStatusTimer = setTimeout(function () {
        if (!root.isConnected || state.items.length) return;
        loadStatus.textContent = 'Loading messages…';
        loadStatus.hidden = false;
      }, 160);
    }

    function load(sessionReady) {
      if (!root.isConnected) return;
      showLoading();
      state.atBottom = true;
      var cached;
      var cachedSig = '';
      sessionReady = sessionReady || Promise.resolve();
      var metadataPending = true;
      var metadata = Promise.all([api.extras(id), api.attachments(id)]).then(function (results) {
        metadataPending = false;
        if (!root.isConnected || state.initialMetadata !== metadata) return;
        var changedExtras = applyExtras(results[0]);
        var changedAttachments = applyAttachments(results[1]);
        if (state.ready && (changedExtras || changedAttachments)) {
          refreshTranscript();
          renderMenu();
          applyPrefsUI();
        }
      });
      state.initialMetadata = metadata;

      const access = api.conversation(id).then(function (data) {
        return sessionReady.then(function () {
          if (root.isConnected && data) {
            applyConversation(data);
            cached=cacheLoad();
          }
        });
      });
      access.then(function () {
        if (!root.isConnected || !cached || !cached.length || state.ready) return;
        state.items = cached;
        state.seen = {};
        cached.forEach(function (m) { state.seen[m.id] = true; });
        state.clearedAt = clearCutoff();
        cachedSig = transcriptSig();
        loadStatus.hidden = true;
        renderAll();
      });

      // Give fast metadata a short window to arrive with the transcript
      // without making a slow attachment request block reading messages.
      Promise.all([sessionReady, api.messages(id)]).then(function (results) {
        if (!results[1] || !metadataPending) return results[1];
        return new Promise(function (resolve) {
          var timer = setTimeout(function () { resolve(results[1]); }, 120);
          metadata.then(function () {
            clearTimeout(timer);
            resolve(results[1]);
          });
        });
      }).then(function (data) {
        if (!root.isConnected) return;
        clearTimeout(loadStatusTimer);
        loadStatus.hidden = true;
        log.removeAttribute('aria-busy');
        if (!data) {
          var retry = el('button', 'cv2-retry', 'Could not load messages. Retry');
          retry.type = 'button';
          retry.addEventListener('click', function () { retry.remove(); load(); });
          root.insertBefore(retry, log);
          return;
        }
        var items = normalize(data);
        state.items = items;
        state.seen = {};
        items.forEach(function (m) { state.seen[m.id] = true; });
        state.cursor = (data && (data.nextCursor || (data.pagination && data.pagination.nextCursor))) || null;
        state.clearedAt = clearCutoff();
        cacheSave(items);
        state.ready = true;
        if (transcriptSig() !== cachedSig) {
          if (cachedSig) refreshTranscript();
          else renderAll();
        } else if (state.atBottom) pinToBottom();
        markDelivered(items);
        markRead();
        renderMenu();
        applyPrefsUI();
        startPolling();
        startPresence();
        applyBg();
      });
      metadata.finally(function () {
        if (state.initialMetadata === metadata) state.initialMetadata = null;
      });
    }

    var lastLabelDay = localDay(new Date());
    function refreshDayLabels() {
      var now = new Date();
      var today = localDay(now);
      if (today !== lastLabelDay) {
        lastLabelDay = today;
        log.querySelectorAll('.cv2-day').forEach(function (divider) {
          var pill = divider.querySelector('.cv2-day-pill') || divider;
          pill.textContent = dayLabel(divider.dataset.day, now);
        });
      }
    }

    function poll(urgent = true) {
      if (!root.isConnected || !state.ready) return;
      if (state.polling) { if (urgent) state.pollAgain = true; return; }
      state.polling = true;
      var requestedRevision = transcriptRevision;
      state.lastPollAt = Date.now();
      state.extrasTick = (state.extrasTick || 0) + 1;
      if (!state.initialMetadata && state.extrasTick % 4 === 1) { loadExtras(); loadAttachments(); }
      api.messages(id).then(function (data) {
        if (!root.isConnected) return;
        if (requestedRevision !== transcriptRevision) { state.pollAgain = true; return; }
        var items = normalize(data);
        if (!data || !Array.isArray(data.items || data.messages || data)) return;
        // Ticks change without any new message: repaint only the tick glyphs so
        // the transcript never re-renders (and never jumps) for a status update.
        syncStatuses(items);
        markDelivered(items);
        // Hard deletes: drop local rows that vanished from the newest server page
        // so a message deleted on another device never lingers in this one.
        var present = new Set();
        var oldest = Infinity;
        var oldestId = '';
        var hasOlder = data.nextCursor || (data.pagination && data.pagination.nextCursor);
        items.forEach(function (m) {
          present.add(m.id);
          var t = new Date(m.createdAt || m.created_at).getTime();
          if (Number.isFinite(t) && (t < oldest || (t === oldest && m.id < oldestId))) {
            oldest = t;
            oldestId = m.id;
          }
        });
        var beforePrune = state.items.length;
        if (Number.isFinite(oldest) || !hasOlder) {
          state.items = state.items.filter(function (m) {
            if (String(m.id).indexOf('local-') === 0) return true;
            if (present.has(m.id)) return true;
            var t = new Date(m.createdAt || m.created_at).getTime();
            // Match the API cursor's timestamp and ID boundary.
            return !!hasOlder && (t < oldest || (t === oldest && m.id < oldestId));
          });
        }
        var pruned = beforePrune - state.items.length;

        var replaced = 0;
        var existing = new Map(state.items.map(function (m) { return [m.id, m]; }));
        var fresh = items.filter(function (m) {
          var prior = existing.get(m.id);
          if (prior) {
            if (prior.body !== m.body) { prior.body = m.body; replaced += 1; }
            return false;
          }
          if (state.seen[m.id]) return false;
          state.seen[m.id] = true;
          // Swap the optimistic placeholder for the server copy so the row carries
          // a real id (needed for reactions, replies and edits).
          var body = m.body || m.content || m.text || '';
          var idx = -1;
          for (var i2 = 0; i2 < state.items.length; i2 += 1) {
            var x = state.items[i2];
            if (!isOwn(m) || !x || !String(x.id).startsWith('local-')) continue;
            if (m.clientId ? x.clientId === m.clientId : !x.clientId && x.body === body) {
              idx = i2;
              break;
            }
          }
          if (idx >= 0) {
            if (state.items[idx]._reply) m._reply = state.items[idx]._reply;
            var optimistic = state.items[idx];
            delete state.seen[optimistic.id];
            Object.assign(optimistic, m);
            delete optimistic.retrySend;
            state.items[idx] = optimistic;
            replaced += 1;
            return false;
          }
          return true;
        });
        var reconcile = replaced || pruned;
        if (!fresh.length && !reconcile) return;
        state.items = state.items.concat(fresh);
        cacheSave(state.items);
        var wasAtBottom = state.atBottom;
        var readingPosition = log.scrollTop;
        if (reconcile) refreshTranscript(); // Restores the first visible surviving row.
        else render(fresh);
        if (wasAtBottom) {
          if (fresh.length) scrollToBottom(true);
          markRead();
        } else {
          if (!reconcile) log.scrollTop = readingPosition;
          state.unseenCount += fresh.filter(function (message) { return !isOwn(message); }).length;
          updateJump();
        }
        applySearch();
      }).finally(function () {
        state.polling = false;
        if (state.pollAgain) {
          state.pollAgain = false;
          poll();
        }
      });
    }

    function applyReadEvent(data) {
      var at = Number(data.readAt) || 0;
      var changed = false;
      state.items.forEach(function (message) {
        if (!isOwn(message) || message.status === 'read') return;
        var when = new Date(message.createdAt || message.created_at).getTime();
        if (String(message.id).startsWith('local-')) return;
        if (!at || when <= at) { message.status = 'read'; changed = true; }
      });
      if (changed) { state.items.forEach(paintTicks); cacheSave(state.items); }
    }

    function applyDeliveredEvent(data) {
      var ids = {};
      (data.messageIds || []).forEach(function (messageId) { ids[messageId] = true; });
      var changed = false;
      state.items.forEach(function (message) {
        if (!ids[message.id] || message.status === 'read' || message.status === 'delivered') return;
        message.status = 'delivered';
        changed = true;
      });
      if (changed) { state.items.forEach(paintTicks); cacheSave(state.items); }
    }

    /* One authenticated socket (shared app-wide) carries everything that
       changes a conversation: new messages, delivery and read receipts, and
       the contact's presence. */
    var unsubscribeRealtime = null;
    var realtimeRetry = null;
    function connectRealtime() {
      if (unsubscribeRealtime) return;
      if (!window.AlixRealtime) {
        // alix-presence.js may still be executing when the chat opens.
        if (!realtimeRetry) realtimeRetry = setTimeout(connectRealtime, 500);
        return;
      }
      unsubscribeRealtime = window.AlixRealtime.subscribe(function (data) {
        if (!document.body.contains(root)) return;
        if (data.conversationId && data.conversationId !== id) return;
        if (data.type === 'conversation-access') { refreshAccess(); return; }
        if (data.type === 'read') { applyReadEvent(data); return; }
        if (data.type === 'delivered') { applyDeliveredEvent(data); return; }
        if (data.type === 'presence') { fetchPresence(); return; }
        if (data.type === 'typing') { checkTyping(); return; }
        if(data.type==='group'){
          if(data.removed){cacheSave([]); (window.AlixNav||location.assign.bind(location))('/messages');}
          else refreshGroup();
          return;
        }
        if (data.type === 'chat-update') {
          var changed = state.items.find(function (message) { return message.id === data.messageId; });
          if (changed && data.action === 'edit' && typeof data.body === 'string') {
            transcriptRevision += 1;
            changed.body = data.body;
            state.extras.edits[changed.id] = true;
            cacheSave(state.items);
            refreshTranscript();
          }
          if (changed && data.action === 'delete') {
            transcriptRevision += 1;
            state.items = state.items.filter(function (message) { return message.id !== data.messageId; });
            cacheSave(state.items);
            refreshTranscript();
          }
          loadExtras();
          if (data.action === 'edit' || data.action === 'delete') poll();
          return;
        }
        if (data.type === 'resync') { loadExtras(); refreshAccess(); }
        // Committed, plain incoming messages can paint before the HTTP reconciliation.
        if (data.type === 'message' && data.conversationId === id && data.plainText === true &&
            state.ready && !state.readOnly && data.senderId !== state.meId &&
            /^[0-9A-Z]{26}$/.test(data.messageId) && !state.seen[data.messageId] &&
            typeof data.body === 'string' && Number.isFinite(Date.parse(data.createdAt)) &&
            Date.parse(data.createdAt) > clearCutoff() &&
            (!state.items.length || Date.parse(data.createdAt) >= Date.parse(state.items.at(-1).createdAt))) {
          var incoming = { id: data.messageId, body: data.body, senderId: data.senderId, createdAt: data.createdAt };
          var atBottom = state.atBottom, readingPosition = log.scrollTop;
          transcriptRevision += 1;
          state.seen[incoming.id] = true;
          state.items.push(incoming);
          log.querySelector('.cv2-empty')?.remove();
          render([incoming]);
          markDelivered([incoming]);
          if (atBottom) { scrollToBottom(true); markRead(); }
          else { log.scrollTop = readingPosition; state.unseenCount += 1; updateJump(); }
          applySearch();
        }
        // 'message' and 'resync' both need a transcript refresh; polling now
        // instead of waiting for the 1.5s timer is what makes delivery feel
        // instant. The merge logic already de-duplicates by message id.
        poll();
      });
    }

    function startPolling() {
      if (state.timer) clearInterval(state.timer);
      state.timer = setInterval(function () {
        if (document.hidden) return;
        refreshDayLabels();
        var live = window.AlixRealtime && window.AlixRealtime.status && window.AlixRealtime.status() === 'open';
        var gap = live ? POLL_LIVE_MS : POLL_MS;
        if (Date.now() - (state.lastPollAt || 0) < gap) return;
        poll(false);
      }, POLL_MS);
      connectRealtime();

      // Typing has no socket event yet, so it is polled. Every poll is a D1
      // read, so 1.2s keeps the indicator responsive without spending a read
      // per 300ms per open chat.
      if (!state.typingPoll) state.typingPoll = setInterval(checkTyping, TYPING_POLL_MS);
    }

    function checkTyping() {
          if (document.hidden || state.typingBusy || conversationId() !== id) return;
          state.typingBusy = true;
          fetch('/api/typing?conversation=' + encodeURIComponent(id), {
            credentials: 'include',
            cache: 'no-store',
            headers: { accept: 'application/json' },
          })
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (data) {
              if (!root.isConnected || conversationId() !== id) return;
              var others = ((data && data.userIds) || []).filter(function (uid) {
                return uid && uid !== state.meId;
              });
              if (window.AlixChatV2 && window.AlixChatV2.setPeerTyping) {
                window.AlixChatV2.setPeerTyping(others.length > 0, others);
              }
            })
            .catch(function () {
              var active = window.AlixChatV2;
              if (active && active.root === root) active.setPeerTyping(false);
            })
            .then(function () { state.typingBusy = false; });
    }

    /* composer */
    function autosize() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, MAX_INPUT) + 'px';
      sendBtn.disabled = input.value.trim().length === 0;
    }
    const mentions=el('div','ag-suggestions');
    mentions.hidden=true;
    root.insertBefore(mentions,bar);
    input.addEventListener('input',()=>{
      if(!state.isGroup)return;
      mentions.replaceChildren();mentions.hidden=true;
      const pos=input.selectionStart,hit=input.value.slice(0,pos).match(/(?:^|\s)@([\w.]*)$/);
      if(!hit)return;
      for(const p of state.participants.filter(p=>p.id!==state.meId && p.username.toLowerCase().startsWith(hit[1].toLowerCase())).slice(0,5)){
        const choice=el('button',null,'@'+p.username);choice.type='button';
        choice.onclick=()=>{input.setRangeText(p.username+' ',pos-hit[1].length,pos,'end');input.focus();input.dispatchEvent(new Event('input'));};
        mentions.append(choice);mentions.hidden=false;
      }
    });
    input.addEventListener('input', autosize);
    input.addEventListener('input', syncComposePreview);
    var typingIdle = null;
    var lastTypingAt = 0;
    var pendingTyping = null;
    var typingInFlight = false;
    function flushTyping() {
      if (typingInFlight || pendingTyping === null) return;
      var next = pendingTyping;
      pendingTyping = null;
      if (next && (document.hidden || conversationId() !== id || !root.isConnected)) return;
      typingInFlight = true;
      api.typing(id, next).catch(function () {}).finally(function () {
        typingInFlight = false;
        flushTyping();
      });
    }
    function stopTyping() {
      clearTimeout(typingIdle);
      if (!lastTypingAt) return;
      lastTypingAt = 0;
      pendingTyping = false;
      flushTyping();
    }
    function stopTypingWhenHidden() {
      if (document.hidden) stopTyping();
    }
    input.addEventListener('blur', stopTyping);
    function refreshVisibleChat() { if (!document.hidden) { poll(); refreshAccess(); } }
    document.addEventListener('visibilitychange', refreshVisibleChat);
    document.addEventListener('visibilitychange', stopTypingWhenHidden);
    window.addEventListener('pagehide', stopTyping);
    input.addEventListener('input', function () {
      try {
        if (input.value) localStorage.setItem(DRAFT_KEY + id, input.value);
        else localStorage.removeItem(DRAFT_KEY + id);
      } catch (e) {}
      if (!input.value.trim()) return stopTyping();
      clearTimeout(typingIdle);
      var now = Date.now();
      if (now - lastTypingAt >= 2000) {
        lastTypingAt = now;
        pendingTyping = true;
        flushTyping();
      }
      typingIdle = setTimeout(stopTyping, 3000);
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        submit();
      }
    });
    sendBtn.addEventListener('click', submit);

    // Restore any unsent message for this conversation.
    try {
      var savedDraft = localStorage.getItem(DRAFT_KEY + id);
      if (savedDraft) {
        input.value = savedDraft;
        autosize();
        syncComposePreview();
      }
    } catch (e) {}

    function clearSendMotion() {
      sendBtn.classList.remove('cv2-send-busy');
      sendBtn.removeAttribute('aria-busy');
    }

    function submit() {
      if (state.readOnly) return;
      var body = input.value.trim();
      if (!body) return;
      stopTyping();
      var sendLinks = window.AlixLinks && window.AlixLinks.extractLinks ? window.AlixLinks.extractLinks(body) : [];
      var sendFirst = null;
      for (var si = 0; si < sendLinks.length; si++) { if (sendLinks[si].href) { sendFirst = sendLinks[si]; break; } }
      var suppressPreview = !!(sendFirst && composePreviewSuppressed === sendFirst.href);
      var sendBody = suppressPreview ? NO_PREVIEW_MARK + body : body;
      input.value = '';
      autosize();
      if (composePreviewTimer) { clearTimeout(composePreviewTimer); composePreviewTimer = null; }
      composePreviewLink = null;
      composePreviewData = null;
      composePreviewSuppressed = null;
      hideComposePreview();
      try { localStorage.removeItem(DRAFT_KEY + id); } catch (e) {}
      var reply = state.replyTo;
      clearReply();
      var clientId = 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      var optimistic = { id: 'local-' + clientId, clientId: clientId, body: body, senderId: state.meId, createdAt: new Date().toISOString(), isMine: true, _hidePreview: suppressPreview };
      if (reply) optimistic._reply = { id: reply.id, body: reply.body, name: reply.name };
      state.items.push(optimistic);
      state.seen[optimistic.id] = true;
      render([optimistic]);
      scrollToBottom(true);
      var localId = optimistic.id;
      var sending = false;
      function deliver() {
        if (sending || state.readOnly) return;
        sending = true;
        if (optimistic.retrySend) {
          delete optimistic.retrySend;
          refreshTranscript();
        }
        sendBtn.classList.add('cv2-send-busy');
        sendBtn.setAttribute('aria-busy', 'true');
        clearTimeout(state.sendMotion);
        state.sendMotion = setTimeout(clearSendMotion, 650);
        api.send(id, sendBody, clientId).then(function (result) {
          var saved = result && (result.message || result);
          if (!saved || !saved.id) throw new Error('Send failed');
          if (window.AlixSound) window.AlixSound.play('messageOut');
          var pending = state.items.find(function (item) { return item.id === localId; });
          if (pending) {
            transcriptRevision += 1;
            var row = log.querySelector('.cv2-row[data-msg-id="' + localId + '"]');
            delete state.seen[localId];
            pending.id = saved.id;
            pending.status = saved.status || 'sent';
            if (saved.createdAt) pending.createdAt = saved.createdAt;
            state.seen[saved.id] = true;
            if (row) {
              row.dataset.msgId = saved.id;
              var delivery = row.querySelector('.cv2-pending');
              if (delivery) delivery.replaceWith(ticksFor(pending.status));
              row.cv2Signature = messageSignature(pending);
            }
            cacheSave(state.items);
          }
          if (reply && reply.id) {
            api.reply(saved.id, reply.id).then(function (r) {
              if (r && !r.error) {
                state.extras.replies[saved.id] = { id: reply.id, body: reply.body, name: reply.name };
                refreshTranscript();
              }
            });
          }
        }).catch(function (error) {
          if (error?.status === 403) refreshAccess();
          // A realtime refresh may have confirmed the message before this request timed out.
          if (!state.items.some(function (item) { return item.id === localId; })) return;
          if (window.AlixSound) window.AlixSound.play('error');
          optimistic.retrySend = deliver;
          refreshTranscript();
          toastMsg(error?.status === 403 ? 'Messaging is unavailable for this contact' : 'Message not sent — check your connection');
        }).finally(function () {
          sending = false;
          state.sendsPending = Math.max(0, (state.sendsPending || 1) - 1);
          if (!state.sendsPending) clearSendMotion();
        });
        state.sendsPending = (state.sendsPending || 0) + 1;
      }
      deliver();
    }

    function handleResize() {
      if (state.atBottom) scrollToBottom(false);
    }
    if (window.visualViewport) window.visualViewport.addEventListener('resize', handleResize);
    root.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (state.selecting) {
        event.preventDefault();
        if (!state.selBusy) exitSelection();
        return;
      }
      if (search.classList.contains('on')) {
        event.preventDefault();
        event.stopPropagation();
        closeSearch();
      } else returnToInbox();
    });

    load(get('/api/auth/session').then(function (session) {
      var user = session && (session.user || session);
      var meId = user && (user.id || user.userId);
      if (meId) { state.meId = meId; window.AlixChatMe = meId; }
    }));

    window.AlixChatV2 = {
      destroy: function () {
        if (state.meId && state.ready) {
          var anchorKey = state.meId + ':' + id;
          chatAnchors.delete(anchorKey);
          if (!state.atBottom) {
            var firstVisible = Array.from(log.querySelectorAll('.cv2-row')).find(function (row) {
              return row.offsetTop + row.offsetHeight > log.scrollTop;
            });
            if (firstVisible) chatAnchors.set(anchorKey, { id: firstVisible.dataset.msgId, offset: firstVisible.offsetTop - log.scrollTop });
            if (chatAnchors.size > 20) chatAnchors.delete(chatAnchors.keys().next().value);
          }
        }
        if (state.timer) clearInterval(state.timer);
        if (state.typingPoll) clearInterval(state.typingPoll);
        if (realtimeRetry) { clearTimeout(realtimeRetry); realtimeRetry = null; }
        if (state.presenceTimer) { clearInterval(state.presenceTimer); state.presenceTimer = null; }
        window.removeEventListener("alix:groups",groupChanged);
        if (unsubscribeRealtime) { unsubscribeRealtime(); unsubscribeRealtime = null; }
        if (state.ws) { try { state.ws.close(); } catch (e) {} state.ws = null; }
        if (mediaObserver) { try { mediaObserver.disconnect(); } catch (e) {} mediaObserver = null; }
        if (jumpResizeObserver) jumpResizeObserver.disconnect();
        stopTyping();
        document.removeEventListener('visibilitychange', refreshVisibleChat);
        document.removeEventListener('visibilitychange', stopTypingWhenHidden);
        window.removeEventListener('pagehide', stopTyping);
        clearTimeout(loadStatusTimer);
        clearTimeout(pinTimer);
        clearTimeout(composePreviewTimer);
        document.removeEventListener('click', dismissMenu);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', handleResize);
        if (recStream || recPreviewUrl) cancelRecording();
        window.removeEventListener('online', handleOnline);
        root.remove();
        delete window.AlixChatV2;
      },
      root: root,
      focusComposer: function () { input.focus({ preventScroll: true }); },
      setPeerTyping: function (on, ids) {
        state.peerTyping = !!on;
        if (state.isGroup && on && ids && ids.length) {
          var participant = (state.participants || []).find(function (p) { return (p.id || p.userId) === ids[0]; });
          typingLabel.textContent = ids.length > 1 ? ids.length + ' people typing' : (participant && (participant.fullName || participant.username) || 'Someone') + ' is typing';
        } else typingLabel.textContent = on ? 'Typing' : '';
        if (typingEl) typingEl.classList.toggle('on', state.peerTyping);
        if (subText) subText.style.display = state.peerTyping ? 'none' : '';
        root.classList.toggle('peer-typing', state.peerTyping);
        syncTypingRow();
      },
    };
    return root;
  }

  function teardown() {
    if (window.AlixChatV2) window.AlixChatV2.destroy();
  }

  function apply() {
    var id = conversationId();
    if (!id) { teardown(); return; }
    var active = document.getElementById(ROOT_ID);
    if (!active || active.dataset.conversation !== id) {
      if (active) teardown();
      mount(id);
    }
    var url = new URL(location.href);
    if (url.searchParams.get('reply') === '1' && window.AlixChatV2) {
      url.searchParams.delete('reply');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      window.AlixChatV2.focusComposer();
    }
  }

  ['pushState', 'replaceState'].forEach(function (method) {
    var original = history[method];
    history[method] = function () {
      var result = original.apply(this, arguments);
      setTimeout(apply, 30);
      return result;
    };
  });
  // Mount against the committed route so the loading screen hands off to
  // the same chat whether we arrive from the inbox, contacts, or elsewhere.
  window.addEventListener('alix-route-rendered', apply);
  window.addEventListener('popstate', function () { setTimeout(apply, 30); });

  // Inside the Android app: ask the native bridge to (re)register this device
  // for push once the session cookie exists. Harmless on the web.
  function pokePushBridge() {
    try {
      if (window.AlixPush && typeof window.AlixPush.registerPush === 'function') {
        window.AlixPush.registerPush();
      }
    } catch (e) {}
  }

  function start() { apply(); setTimeout(pokePushBridge, 2500); setTimeout(pokePushBridge, 12000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
