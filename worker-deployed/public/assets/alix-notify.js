/**
 * ALIX in-app notifications v2.
 *
 * Polls the existing notifications feed, shows a compact card for each new
 * notification, and lets the viewer reply to messages without leaving the
 * page. Quick replies go through the normal conversation messages endpoint,
 * so they persist and sync exactly like a message sent from the chat screen.
 *
 * Group messages identify the group (name + picture) and keep the sender in
 * the preview line; direct messages keep the sender as the identity.
 */
(function () {
  'use strict';
  if (window.__alixNotifyV2) return;
  window.__alixNotifyV2 = true;

  var KEY = 'alix.notify.seen.v2';
  var stored = localStorage.getItem(KEY);
  var seenAt = Number(stored) || 0;
  var firstRun = !stored;
  var shownIds = {};
  var meId = null;

  var TITLES = {
    message: 'New message',
    follow: 'New follower',
    follow_request: 'Follow request',
    follow_accepted: 'Follow request accepted',
    like: 'liked your post',
    comment: 'commented on your post',
    comment_like: 'liked your comment',
    mention: 'mentioned you',
    story: 'New story',
    story_reaction: 'reacted to your story',
    circle_invite: 'Circle invitation',
    admin: 'ALIX',
    announcement: 'ALIX',
    system: 'ALIX',
  };

  var CSS = [
    '#alix-notify-stack{position:fixed;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));left:12px;z-index:99995;display:flex;flex-direction:column-reverse;gap:8px;pointer-events:none;}',
    '@media (min-width:768px){#alix-notify-stack{left:auto;width:min(380px,92vw);bottom:20px;}}',
    '.alix-note{pointer-events:auto;background:var(--surface,#fff);color:var(--text,#101b35);border:1px solid var(--border,#e2e8f0);border-radius:12px;box-shadow:0 12px 34px -14px rgba(16,27,53,.45);padding:10px 10px 9px;opacity:0;transform:translateY(8px);transition:opacity .2s ease,transform .2s ease;font:inherit;}',
    '.alix-note.is-in{opacity:1;transform:none;}',
    '.alix-note-top{display:flex;gap:9px;align-items:flex-start;cursor:pointer;}',
    '.alix-note-av{width:36px;height:36px;flex:0 0 36px;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:var(--surface-2,#eef2f7);color:var(--accent-strong,#0b7a57);font-weight:800;font-size:13px;}',
    '.alix-note-av.is-round{border-radius:999px;}',
    '.alix-note-av img{width:100%;height:100%;object-fit:cover;display:block;}',
    '.alix-note-main{flex:1;min-width:0;}',
    '.alix-note-title{display:flex;align-items:baseline;gap:6px;min-width:0;}',
    '.alix-note-title strong{font-size:.8125rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.alix-note-time{font-size:.6875rem;color:var(--text-subtle,#8a97ad);flex:0 0 auto;}',
    '.alix-note-text{font-size:.75rem;line-height:1.35;color:var(--text-muted,#5b6980);margin-top:1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}',
    '.alix-note-close{flex:0 0 auto;width:24px;height:24px;display:grid;place-items:center;border-radius:7px;border:0;background:none;color:var(--text-subtle,#8a97ad);cursor:pointer;padding:0;}',
    '.alix-note-close:hover{background:var(--surface-2,#eef2f7);}',
    '.alix-note-reply{display:flex;align-items:center;gap:6px;margin-top:8px;}',
    '.alix-note-input{flex:1;min-width:0;height:34px;border-radius:9px;border:1px solid var(--border,#e2e8f0);background:var(--bg,#f7f9fc);color:var(--text,#101b35);padding:0 10px;font:inherit;font-size:.8125rem;outline:none;}',
    '.alix-note-input:focus{border-color:var(--accent,#16c784);background:var(--surface,#fff);}',
    '.alix-note-send{flex:0 0 auto;height:34px;width:34px;border-radius:9px;border:0;background:var(--accent,#16c784);color:#fff;display:grid;place-items:center;cursor:pointer;}',
    '.alix-note-send[disabled]{opacity:.5;cursor:default;}',
    '.alix-note-status{font-size:.6875rem;color:var(--text-subtle,#8a97ad);margin-top:5px;min-height:14px;}',
    '.alix-note-status.is-error{color:#dc2626;}',
    '.alix-note-status.is-ok{color:var(--accent-strong,#0b7a57);}',
    '.alix-note-open{font-size:.6875rem;font-weight:700;color:var(--accent-strong,#0b7a57);text-decoration:none;margin-top:2px;display:inline-block;}',
  ].join('\n');

  function inject() {
    if (document.getElementById('alix-note-style')) return;
    var style = document.createElement('style');
    style.id = 'alix-note-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function initials(name) {
    return String(name || 'ALIX').trim().split(/\s+/).slice(0, 2).map(function (p) {
      return p.charAt(0);
    }).join('').toUpperCase() || 'A';
  }

  function timeLabel(value) {
    if (value == null || value === '') return '';
    var d = new Date(value);
    if (isNaN(d)) return '';
    var now = new Date();
    // Compare local calendar dates, independent of hour or daylight saving.
    var days = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000;
    if (days <= 0) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return 'Yesterday';
    if (days < 7) return days + 'd';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function hrefFor(n) {
    var actor = n.actor || {};
    var id = n.entityId || n.entity_id;
    var kind = n.entityType || n.entity_type;
    if (n.type === 'moderation') return '/moderation?' + (kind === 'moderation_staff' ? 'staff=1&' : '') + 'item=' + encodeURIComponent(id);
    if (n.type === 'support') return '/support/?' + (kind === 'support_staff' ? 'view=staff&' : '') + 'ticket=' + encodeURIComponent(id || '');
    if (n.type === 'missed_call') return '/calls?filter=missed';
    if (n.type === 'group_invitation') return '/messages';
    if (n.type === 'circle') return id ? '/circles/'+encodeURIComponent(id) : '/circles';
    if (n.type === 'group' || n.type === 'group_mention') return '/messages/'+encodeURIComponent(id);
    if (n.type === 'message') return id ? '/messages/' + encodeURIComponent(id) : '/messages';
    if (n.type === 'follow' || n.type === 'follow_accepted') {
      return actor.username ? '/u/' + encodeURIComponent(actor.username) : '/notifications';
    }
    if (n.type === 'like' || n.type === 'comment' || n.type === 'comment_like' || n.type === 'mention') {
      if (kind === 'reel' && id) return '/reels/' + encodeURIComponent(id);
      if (kind === 'story' && id) return '/stories/' + encodeURIComponent(id);
      if (id) return '/p/' + encodeURIComponent(id) + (n.type === 'comment' && kind === 'post' ? '?comments=1' : '');
      return '/notifications';
    }
    if (n.type === 'story_reaction' && kind === 'conversation') return id ? '/messages/' + encodeURIComponent(id) : '/messages';
    if (n.type === 'story' || n.type === 'story_reaction') {
      return id ? '/stories/' + encodeURIComponent(id) : '/notifications';
    }
    if (n.type === 'circle_invite') return '/circles';
    if (n.type === 'system' || n.type === 'admin' || n.type === 'announcement') {
      return n.actionUrl || n.targetUrl || '/notifications';
    }
    return n.targetUrl || '/notifications';
  }

  var stack;
  function getStack() {
    if (!stack || !stack.parentNode) {
      stack = document.createElement('div');
      stack.id = 'alix-notify-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  function isTyping() {
    var el = document.activeElement;
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
  }

  function dismiss(card) {
    card.classList.remove('is-in');
    setTimeout(function () {
      if (card.parentNode) card.parentNode.removeChild(card);
    }, 220);
  }

  function activeConversation() {
    return document.visibilityState === 'visible'
      ? (/^\/messages\/([0-9A-Z]{26})\/?$/.exec(location.pathname) || [])[1] : null;
  }

  function didOpenChat() {
    var id = activeConversation() || '';
    try {
      if (window.AlixPush && window.AlixPush.setActiveConversation) {
        window.AlixPush.setActiveConversation(id, !!meId);
      }
    } catch (e) {}
    if (id === didOpenChat.last) return;
    didOpenChat.last = id;
    if (!id) return;
    closeConversationTray(id);
    if (stack) Array.from(stack.children).forEach(function (card) {
      if (card.dataset.conversationId === id) dismiss(card);
    });
  }

  /**
   * opts: { identity, avatar, preview, time, href, conversationId, senderName }
   */
  function showCard(opts) {
    if (opts.conversationId && (activeConversation() === opts.conversationId || document.visibilityState !== 'visible')) return;
    if (isTyping()) {
      // Never steal a card over an active composer; retry shortly.
      setTimeout(function () { showCard(opts); }, 5000);
      return;
    }
    var root = getStack();
    if (root.children.length >= 3) dismiss(root.firstChild);

    var card = document.createElement('div');
    card.className = 'alix-note';
    if (opts.conversationId) card.dataset.conversationId = opts.conversationId;
    card.setAttribute('role', 'status');
    var av = opts.avatar
      ? '<img src="' + esc(opts.avatar) + '" alt="">'
      : esc(initials(opts.identity));
    var reply = opts.conversationId
      ? '<form class="alix-note-reply">' +
        '<input class="alix-note-input" type="text" placeholder="Reply…" aria-label="Quick reply" maxlength="2000" enterkeyhint="send" autocomplete="off">' +
        '<button class="alix-note-send" type="submit" aria-label="Send reply" disabled>' +
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3 10.5 13.5"/><path d="M21 3 14 21l-3.5-7.5L3 10l18-7Z"/></svg>' +
        '</button></form><div class="alix-note-status" role="status"></div>'
      : '';
    card.innerHTML =
      '<div class="alix-note-top">' +
        '<span class="alix-note-av' + (opts.round === false ? '' : ' is-round') + '">' + av + '</span>' +
        '<div class="alix-note-main">' +
          '<div class="alix-note-title"><strong>' + esc(opts.identity) + '</strong>' +
          (opts.time ? '<span class="alix-note-time">' + esc(opts.time) + '</span>' : '') + '</div>' +
          '<div class="alix-note-text">' + esc(opts.preview) + '</div>' +
        '</div>' +
        '<button class="alix-note-close" type="button" aria-label="Dismiss notification">' +
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
      '</div>' + reply;

    card.querySelector('.alix-note-close').addEventListener('click', function (e) {
      e.stopPropagation();
      dismiss(card);
    });
    card.querySelector('.alix-note-top').addEventListener('click', function () {
      if (window.AlixNav && opts.href !== "/calls?filter=missed" && !opts.href.startsWith("/support/")) window.AlixNav(opts.href);
      else location.assign(opts.href);
    });

    var form = card.querySelector('.alix-note-reply');
    var input = card.querySelector('.alix-note-input');
    var sendBtn = card.querySelector('.alix-note-send');
    var status = card.querySelector('.alix-note-status');
    var sending = false;
    var replyId;
    var replyBody;

    function send() {
      if (!input || sending) return;
      var body = input.value.trim();
      if (!body) return;
      if (!opts.conversationId) {
        status.textContent = 'Open the chat to reply';
        status.className = 'alix-note-status is-error';
        return;
      }
      if (body !== replyBody) {
        replyId = crypto.randomUUID();
        replyBody = body;
      }
      sending = true;
      input.disabled = true;
      sendBtn.disabled = true;
      status.textContent = 'Sending…';
      status.className = 'alix-note-status';
      var controller = new AbortController();
      var deadline = setTimeout(function () { controller.abort(); }, 15000);
      fetch('/api/conversations/' + encodeURIComponent(opts.conversationId) + '/messages', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ body: body, clientId: replyId }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (!res.ok) throw new Error((data && data.error && data.error.message) || 'Could not send');
            return data;
          });
        })
        .then(function () {
          if (window.AlixSound) window.AlixSound.play('messageOut');
          status.textContent = 'Sent ✓';
          status.className = 'alix-note-status is-ok';
          input.value = '';
          setTimeout(function () { dismiss(card); }, 2200);
        })
        .catch(function (err) {
          sending = false;
          input.disabled = false;
          sendBtn.disabled = false;
          if (window.AlixSound) window.AlixSound.play('error');
          status.textContent = err.name === 'AbortError' ? 'Could not confirm delivery. Retry to check.' : (err.message || 'Could not send');
          status.className = 'alix-note-status is-error';
        }).finally(function () { clearTimeout(deadline); });
    }

    if (input) {
      input.addEventListener('input', function () {
        sendBtn.disabled = input.value.trim().length === 0;
        if (status.classList.contains('is-error')) {
          status.textContent = '';
          status.className = 'alix-note-status';
        }
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        send();
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
      });
      input.addEventListener('focus', function () {
        setTimeout(function () { input.scrollIntoView({ block: 'nearest' }); }, 250);
      });
    }

    root.appendChild(card);
    if (window.AlixSound) window.AlixSound.play(opts.conversationId ? 'messageIn' : 'notification');
    requestAnimationFrame(function () { card.classList.add('is-in'); });

    // Keep the card above the on-screen keyboard instead of hiding behind it.
    if (window.visualViewport && !window.__alixNoteVV) {
      window.__alixNoteVV = true;
      var vv = window.visualViewport;
      var place = function () {
        var s = document.getElementById('alix-notify-stack');
        if (!s) return;
        var covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        if (covered > 80) s.style.bottom = (covered + 10) + 'px';
        else s.style.bottom = '';
      };
      vv.addEventListener('resize', place);
      vv.addEventListener('scroll', place);
    }

    // Plain social notifications auto-dismiss; message cards stay until the
    // viewer acts, so a quick reply is never yanked away mid-typing.
    if (!opts.conversationId) {
      setTimeout(function () { if (!input || !input.matches(':focus')) dismiss(card); }, 5500);
    }
  }

  function show(n) {
    if (n.type === 'missed_call' && document.visibilityState === 'hidden' && !window.AlixPwa?.pushActive()) {
      trayNote({ title: 'Missed call', body: 'Open your call history in ALIX.',
        tag: 'alix-missed-' + n.entityId, url: '/calls?filter=missed' });
    }
    if (n.type === 'message' || n.type==='group_mention' || (n.type==='group' && / · (New message|New announcement)$/.test(n.preview))) { pollConversations(); return; }
    var actor = n.actor || {};
    showCard({
      identity: actor.fullName || actor.username || 'ALIX',
      avatar: actor.avatarUrl || null,
      preview: n.type === 'story_reaction' ? ('Reacted to your story' + (n.preview ? ' ' + n.preview : ''))
        : n.type === 'like' && n.entityType === 'story' ? '♥ Liked your story'
        : n.preview || (TITLES[n.type] || 'New notification'),
      time: timeLabel(n.createdAt),
      href: hrefFor(n),
    });
  }

  // A single message cursor serves both foreground cards and background alerts.
  var convSeen = {};
  var convSeeded = false;
  var convBusy = false;
  var convQueued = false;
  var lastSessionCheck = -Infinity;
  function refreshMessageSession() {
    if (Date.now() - lastSessionCheck < 6000) return;
    lastSessionCheck = Date.now();
    fetch('/api/auth/session', { credentials: 'include', cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var userId = (data && data.user && data.user.id) || null;
        if (meId === userId) return;
        meId = userId;
        didOpenChat();
        convSeen = {};
        convSeeded = false;
        if (!meId) return;
        try {
          var storedConversations = localStorage.getItem(convKey());
          convSeen = JSON.parse(storedConversations || '{}') || {};
          convSeeded = !!storedConversations;
        } catch (e) {}
        pollConversations();
      }).catch(function () {});
  }
  function convKey() { return 'alix.notify.conv.v3.' + meId; }
  function pollConversations(allowHidden) {
    if (!allowHidden && document.visibilityState !== 'visible') return;
    if (!meId) { refreshMessageSession(); return; }
    if (convBusy) { convQueued = convQueued || !!allowHidden; return; }
    convBusy = true;
    var openAtRequest = activeConversation();
    fetch('/api/conversations', { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) {
        if (res.status === 401) refreshMessageSession();
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        data.items.forEach(function (convo) {
          var last = convo.lastMessage;
          if (!last || !last.createdAt || !/^[0-9A-Z]{26}$/.test(convo.id)) return;
          var at = Date.parse(last.createdAt) || 0;
          if (at <= (Date.parse(convSeen[convo.id] || '') || 0)) return;
          convSeen[convo.id] = last.createdAt;
          if (!convSeeded || !Number(convo.unreadCount) || convo.isMuted || last.senderId === meId ||
              openAtRequest === convo.id || activeConversation() === convo.id) return;
          var sender = (convo.participants || []).find(function (p) { return p.id === last.senderId; }) || {};
          var name = sender.fullName || sender.username || (convo.isGroup ? 'Someone' : 'New message');
          var body = last.body || 'Sent a message';
          var href = '/messages/' + convo.id;
          var identity = convo.isGroup ? (convo.title || 'Group chat') : name;
          var preview = convo.isGroup ? name + ': ' + body : body;
          if (document.visibilityState !== 'visible') {
            if (!window.AlixPwa?.pushActive()) trayNote({ title: identity, body: preview, tag: 'alix-conv-' + convo.id,
              url: href, conversationId: convo.id, renotify: true });
          } else {
            showCard({ identity: identity, avatar: convo.isGroup ? convo.avatarUrl : sender.avatarUrl,
              preview: preview, time: timeLabel(last.createdAt), href: href,
              conversationId: convo.id, round: !convo.isGroup });
          }
        });
        convSeeded = true;
        try { localStorage.setItem(convKey(), JSON.stringify(convSeen)); } catch (e) {}
      })
      .catch(function () {})
      .finally(function () {
        convBusy = false;
        if (convQueued) { convQueued = false; pollConversations(true); }
      });
  }

  var pollBusy = false, pollQueued = false;
  var liveIds = new Set();
  function poll(live) {
    if (document.visibilityState !== 'visible') return;
    if (pollBusy) { if (live === true) pollQueued = true; return; }
    pollBusy = true;
    fetch('/api/notifications', { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        var max = seenAt;
        data.items.sort(function (a, b) {
          return (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0);
        }).forEach(function (n) {
          var t = Date.parse(n.createdAt) || 0;
          var pushed = liveIds.delete(n.id);
          if (t > seenAt || pushed) {
            if ((!firstRun || pushed) && !n.readAt && !shownIds[n.id]) {
              shownIds[n.id] = 1;
              if (!pushed) window.dispatchEvent(new CustomEvent('alix:notification-arrived', { detail: n.id }));
              show(n);
            }
            if (t > max) max = t;
          }
        });
        firstRun = false;
        if (max > seenAt) {
          seenAt = max;
          try { localStorage.setItem(KEY, String(max)); } catch (e) {}
        }
      })
      .catch(function () {})
      .finally(function () {
        pollBusy = false;
        if (pollQueued) { pollQueued = false; poll(true); }
      });
  }

  /* ------------------------------------------------------------------ */
  /* app badge + system tray                                             */
  /* ------------------------------------------------------------------ */

  var swReady = null;
  function ensureWorker() {
    if (!('serviceWorker' in navigator)) return Promise.resolve(null);
    if (!swReady) {
      swReady = navigator.serviceWorker.register('/sw.js?v=23', { scope: '/', updateViaCache: 'none' })
        .then(function () { return navigator.serviceWorker.ready; })
        .catch(function () { return null; });
    }
    return swReady;
  }
  ensureWorker();

  function trayNote(opts) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    var prefs = window.AlixPwa?.notificationPrefs?.();
    // System alerts respect the browser settings even when push is unavailable.
    if (window.AlixPwa?.notificationPrefs && (!prefs || prefs.messages === false)) return;
    var title = opts.title || 'ALIX';
    var options = {
      body: opts.conversationId && !prefs?.messagePreviews ? 'You have a new message.' : opts.body || '',
      tag: opts.tag || 'alix-note',
      icon: '/logo-192.png',
      badge: '/favicon-32.png',
      data: { url: opts.url || '/messages', callId: opts.callId, conversationId: opts.conversationId },
      requireInteraction: !!opts.requireInteraction,
      renotify: !!opts.renotify,
      silent: prefs?.sound === false,
    };
    if (opts.callId) options.actions = [
      { action: 'answer', title: 'Answer' },
      { action: 'decline', title: 'Decline' }
    ];
    else if (opts.conversationId) options.actions = [{ action: 'reply', title: 'Reply' }];
    ensureWorker().then(function (reg) {
      if (opts.conversationId && document.visibilityState === 'visible') return;
      try {
        if (reg && reg.showNotification) {
          return reg.showNotification(title, options).catch(function () {
            delete options.actions;
            return reg.showNotification(title, options);
          });
        }
      } catch (e) { /* fall through */ }
      try {
        var note = new Notification(title, Object.assign({}, options, { actions: undefined }));
        note.onclick = function () { window.focus(); location.assign(options.data.url); };
      } catch (e) { /* ignore */ }
    }).catch(function () {});
  }

  function closeTray(tag) {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg || !reg.getNotifications) return;
      reg.getNotifications({ tag: tag }).then(function (list) {
        list.forEach(function (note) { try { note.close(); } catch (e) {} });
      }).catch(function () {});
    }).catch(function () {});
  }

  function closeConversationTray(id) {
    if (!id || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg || !reg.getNotifications) return;
      return reg.getNotifications().then(function (list) {
        list.forEach(function (note) {
          var data = note.data || {};
          if (note.tag === 'alix-conv-' + id || data.conversationId === id || data.url === '/messages/' + id) {
            try { note.close(); } catch (e) {}
          }
        });
      });
    }).catch(function () {});
  }

  if ('serviceWorker' in navigator && navigator.serviceWorker.addEventListener) {
    navigator.serviceWorker.addEventListener('message', function (event) {
      if (event.data && event.data.type === 'ALIX_CHAT_NOTIFICATION' && event.data.conversationId === activeConversation()) {
        closeConversationTray(event.data.conversationId);
      }
    });
  }

  var badgeTotal = -1;
  function applyBadge(count) {
    if (count === badgeTotal) return;
    badgeTotal = count;
    try {
      var base = document.title.replace(/^\(\d+\+?\)\s*/, '');
      document.title = count > 0 ? '(' + (count > 99 ? '99+' : count) + ') ' + base : base;
    } catch (e) {}
    try {
      if (count > 0 && navigator.setAppBadge) navigator.setAppBadge(count);
      else if (count === 0 && navigator.clearAppBadge) navigator.clearAppBadge();
    } catch (e) { /* unsupported */ }
  }

  var badgeBusy = false;
  var badgeQueued = false;
  function syncBadge() {
    if (badgeBusy) { badgeQueued = true; return; }
    badgeBusy = true;
    fetch('/api/conversations', { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        badgeBusy = false;
        if (badgeQueued) { badgeQueued = false; setTimeout(syncBadge, 400); }
        if (!data || !Array.isArray(data.items)) return;
        applyBadge(data.items.reduce(function (sum, convo) {
          return sum + (Number(convo.unreadCount) || 0);
        }, 0));
      })
      .catch(function () { badgeBusy = false; });
  }

  function messageFromConversation(event) {
    if (!event || event.type !== 'message') return;
    if (meId && event.senderId === meId) return;
    syncBadge();
    pollConversations(true);
  }

  function startRealtimeFeed() {
    if (!window.AlixRealtime) { setTimeout(startRealtimeFeed, 800); return; }
    window.AlixRealtime.subscribe(function (event) {
      if (!event || !event.type) return;
      if (event.type === 'moderation_queue') {
        window.dispatchEvent(new Event('alix:moderation-queue'));
        return;
      }
      if (event.type === 'message') { messageFromConversation(event); return; }
      if (event.type === 'notification') {
        // Pull the new notification straight away so the card and badge appear
        // with the push instead of on the next 8s poll.
        if (document.visibilityState === 'visible') {
          if (event.notificationId) {
            if (liveIds.size >= 100) liveIds.clear();
            liveIds.add(event.notificationId);
          }
          poll(true);
          window.dispatchEvent(new CustomEvent('alix:notification-arrived', { detail: event.notificationId }));
        }
        syncBadge();
        return;
      }
      if (event.type === 'resync') {
        if (document.visibilityState === 'visible') { poll(); pollConversations(); }
        syncBadge();
        return;
      }
      if (event.type === 'read' || event.type === 'delivered') { syncBadge(); }
    });
  }

  function start() {
    inject();
    refreshMessageSession();
    setTimeout(poll, 1200);
    setTimeout(pollConversations, 1600);
    // These are fallbacks for the realtime socket: while it is open, pushes
    // refresh immediately, so the timers only need to catch a silently dead
    // connection and can run at a fraction of the request volume.
    var lastNotifyPoll = 0;
    var lastConvoPoll = 0;
    function due(last, base) {
      var live = window.AlixRealtime && window.AlixRealtime.status && window.AlixRealtime.status() === 'open';
      return Date.now() - last >= (live ? base * 4 : base);
    }
    setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      if (!due(lastNotifyPoll, 8000)) return;
      lastNotifyPoll = Date.now();
      poll();
    }, 2000);
    setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      if (!due(lastConvoPoll, 6000)) return;
      lastConvoPoll = Date.now();
      pollConversations();
    }, 2000);
    window.addEventListener('alix-route-rendered', didOpenChat);
    window.addEventListener('popstate', didOpenChat);
    document.addEventListener('visibilitychange', function () {
      didOpenChat();
      if (document.visibilityState === 'visible') {
        refreshMessageSession();
        poll();
        pollConversations();
      }
    });
    didOpenChat();
    syncBadge();
    setTimeout(syncBadge, 3000);
    setInterval(syncBadge, 30000);
    startRealtimeFeed();
    // Expose a tiny API so other scripts can raise the same card.
    window.AlixNotify = {
      show: show,
      showCard: showCard,
      syncBadge: syncBadge,
      notify: trayNote,
      incomingCall: function (info) {
        if (!info) return;
        try { if (navigator.setAppBadge) navigator.setAppBadge(1); } catch (e) {}
        if (document.visibilityState !== 'visible') {
          if (!window.AlixPwa?.pushActive()) trayNote({
            title: info.video ? 'Incoming video call' : 'Incoming voice call',
            body: info.name || 'Someone is calling',
            tag: 'alix-call',
            callId: info.id,
            url: '/?call=' + encodeURIComponent(info.id),
            requireInteraction: true,
            renotify: true,
          });
        }
      },
      endCall: function (id) {
        closeTray('alix-call');
        if (id) closeTray('alix-ring-' + id);
        syncBadge();
      },
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
