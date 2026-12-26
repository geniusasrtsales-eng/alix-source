/* ALIX service worker.
   1. Lets messages and calls reach the system tray (notifications).
   2. Revalidates published media and caches eligible images offline so they
      load without mobile data and stay available offline.
   3. Caches the app shell (HTML + versioned assets) so ALIX can open offline
      and use the media already stored on the device.
   Originals for chat media and videos live in IndexedDB (alix-media-store.js);
   this file only stores HTTP responses it has already fetched. */
var SHELL_CACHE = 'alix-shell-v27';
var MEDIA_CACHE = 'alix-media-http-v3';
var SHELL_ASSETS = ['/favicon-32.png', '/logo-192.png', '/logo-512.png', '/manifest.webmanifest', '/assets/alix-features.js?v=16'];

// A missing asset can receive an HTML fallback with status 200. Never store
// or reuse that response as a script or stylesheet after a refresh.
function usableShellAsset(url, response) {
  if (!response || response.status !== 200) return false;
  var path = new URL(url, self.location.origin).pathname;
  var type = String(response.headers.get('content-type') || '').toLowerCase();
  if (/\.(?:js|mjs)$/i.test(path)) return /^(?:text|application)\/(?:javascript|ecmascript)(?:;|$)/.test(type);
  if (/\.css$/i.test(path)) return /^text\/css(?:;|$)/.test(type);
  return true;
}

function precacheShell() {
  return caches.open(SHELL_CACHE).then(function (cache) {
    return fetch(new Request('/', { cache: 'no-store' })).then(function (res) {
      if (!res || res.status !== 200) return;
      return res.clone().text().then(function (html) {
        cache.put('/', res.clone()).catch(function () {});
        var assets = [];
        var re = /(?:src|href)="(\/assets\/[^"#]+)"/g;
        var m;
        while ((m = re.exec(html))) {
          if (m[1] && assets.indexOf(m[1]) === -1) assets.push(m[1]);
        }
        SHELL_ASSETS.forEach(function (u) { if (assets.indexOf(u) === -1) assets.push(u); });
        return Promise.all(assets.map(function (asset) {
          return cache.match(asset).then(function (hit) {
            if (usableShellAsset(asset, hit)) return null;
            return fetch(asset, { cache: "reload" }).then(function (r) {
              if (usableShellAsset(asset, r)) return cache.put(asset, r.clone());
              return null;
            }).catch(function () { return null; });
          });
        }));
      });
    }).catch(function () {});
  }).catch(function () {});
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    (typeof caches !== 'undefined' ? precacheShell() : Promise.resolve()).then(function () { self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(Promise.all([
    self.clients.claim(),
    (typeof caches !== 'undefined' ? caches.keys() : Promise.resolve([])).then(function (keys) {
      return Promise.all((keys || []).map(function (key) {
        if (key === SHELL_CACHE || key === MEDIA_CACHE) return null;
        if (/^alix-media-http/.test(key) || /^alix-shell/.test(key)) return caches.delete(key);
        return null;
      }));
    }),
  ]));
});

function isImageResponse(res) {
  if (!res) return false;
  var type = String(res.headers.get('content-type') || '').toLowerCase();
  return res.status === 200 && type.indexOf('image/') === 0;
}

function mediaCacheFirst(event, request) {
  return caches.open(MEDIA_CACHE).then(function (cache) {
    return cache.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (res) {
        if (isImageResponse(res)) {
          cache.put(request, res.clone()).catch(function () {});
        }
        return res;
      }).catch(function () {
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    });
  }).catch(function () { return fetch(request); });
}

function isShellAsset(url) {
  return url.pathname.indexOf('/assets/') === 0 ||
    url.pathname === '/favicon-32.png' ||
    url.pathname === '/logo-192.png' || url.pathname === '/logo-512.png' ||
    url.pathname === '/manifest.webmanifest';
}
function isImmutableAsset(url) {
  if (/[?&]v=\d+/.test(url.search)) return true;
  if (/^\/assets\/(index|create|vendor|chunk)-[A-Za-z0-9_-]{6,}\.(js|css)$/.test(url.pathname)) return true;
  return /\.(png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (!req || req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (typeof caches === 'undefined') return;
  // An APK must never fall back to the offline HTML shell and appear to have downloaded.
  if (/^\/download\/[^/]+\.apk$/i.test(url.pathname)) return;

  // Chat attachments retain their separate offline policy.
  var isChatMedia = /^\/api\/chat\/attachment\/[0-9A-Z]{26}$/.test(url.pathname);
  var isMedia = /^\/media\/[0-9A-Z]{26}$/.test(url.pathname);
  // Revalidate published media while online so a cached image cannot override a review.
  if (isMedia) {
    if (req.headers.get('range') || url.searchParams.has('circlePost') || url.searchParams.has('groupStory')) return;
    // Avatar URLs are versioned by media ID. Let the browser reuse the
    // server's public lifetime; private group photos still return no-store.
    var browserCache = url.searchParams.get('variant') === 'avatar' ? 'default' : 'no-cache';
    event.respondWith(fetch(req,{cache:browserCache}).then(async res => {
      const cache = await caches.open(MEDIA_CACHE).catch(()=>null);
      if (cache && isImageResponse(res) && !/private|no-store/i.test(res.headers.get('cache-control') || '')) {
        cache.put(req,res.clone()).catch(()=>{});
      } else if (cache && [403,404].includes(res.status)) await cache.delete(req).catch(()=>{});
      return res;
    }).catch(()=>caches.match(req).then(hit=>hit || new Response('',{status:504}))));
    return;
  }
  if (isChatMedia) {
    // Range requests (video streaming/seeking) pass through; cached videos are
    // served from IndexedDB by alix-offline-media.js as local blob URLs.
    if (req.headers.get('range') || url.searchParams.has('circlePost') || url.searchParams.has('groupStory')) return;
    event.respondWith(mediaCacheFirst(event, req));
    return;
  }

  // Never intercept API calls, notifications or websockets.
  if (url.pathname.indexOf('/api/') === 0) return;
  if (req.headers.get('upgrade')) return;

  var isNavigate = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') !== -1;

  if (isNavigate) {
    // Network-first so new releases load immediately; fall back to the saved
    // shell when the device is offline.
    event.respondWith(
      fetch(req, { cache: 'reload' }).then(function (res) {
        // Standalone documents must never replace the offline SPA shell.
        if (url.pathname === '/' && !url.search && res && !res.redirected && res.status === 200) {
          var copy = res.clone();
          caches.open(SHELL_CACHE).then(function (cache) {
            cache.put('/', copy).catch(function () {});
          }).catch(function () {});
        }
        return res;
      }).catch(function () {
        return caches.open(SHELL_CACHE).then(function (cache) {
          return cache.match('/').then(function (hit) {
            if (hit) return hit;
            return cache.match(req).then(function (exact) {
              return exact || new Response(
                '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALIX offline</title><body style="font-family:system-ui;padding:32px;text-align:center;color:#101b35"><h1>You are offline</h1><p>Open ALIX once while online so your feed and media can be saved for offline use.</p></body>',
                { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }
              );
            });
          });
        });
      })
    );
    return;
  }

  if (isShellAsset(url)) {
    var immutable = isImmutableAsset(url);
    event.respondWith(
      caches.open(SHELL_CACHE).then(function (cache) {
        var fromNetwork = function (reload) {
          return (reload ? fetch(req, { cache: "reload" }) : fetch(req)).then(function (res) {
            if (usableShellAsset(req.url, res)) cache.put(req, res.clone()).catch(function () {});
            return res;
          }).catch(function () {
            return cache.match(req).then(function (hit) {
              return usableShellAsset(req.url, hit) ? hit : new Response('', { status: 504, statusText: 'Offline' });
            });
          });
        };
        if (!immutable) {
          // Unversioned scripts/styles stay fresh online and fall back to the
          // last cached copy only when offline.
          return fromNetwork();
        }
        // Versioned/hashed assets are immutable: cache-first saves mobile data
        // and makes the app shell available offline.
        return cache.match(req).then(function (hit) {
          if (usableShellAsset(req.url, hit)) return hit;
          return fromNetwork(Boolean(hit));
        });
      }).catch(function () { return fetch(req); })
    );
    return;
  }
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'ALIX_MEDIA_PURGE') {
    event.waitUntil(caches.delete(MEDIA_CACHE).catch(function () {}));
  }
});

self.addEventListener('pushsubscriptionchange', function (event) {
  event.waitUntil(Promise.resolve().then(async function () {
    var next = event.newSubscription;
    // Do not ask for permission or create a subscription without a user gesture.
    if (!next) return;
    var response = await fetch('/api/push/subscriptions', {
      method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(next.toJSON())
    });
    if (!response.ok) throw new Error('Subscription could not be refreshed');
    if (event.oldSubscription && event.oldSubscription.endpoint !== next.endpoint) {
      await fetch('/api/push/subscriptions', { method:'DELETE', credentials:'same-origin',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({endpoint:event.oldSubscription.endpoint}) });
    }
  }).catch(async function () {
    // Retry when the browser supports background sync; Settings remains a
    // manual recovery path on platforms without it.
    if (self.registration?.sync) {
      try { await self.registration.sync.register('alix-push-renewal'); } catch (e) {}
    }
  }));
});

self.addEventListener('sync', function (event) {
  if (event.tag !== 'alix-push-renewal') return;
  event.waitUntil(self.registration.pushManager.getSubscription().then(function (sub) {
    if (!sub) return;
    return fetch('/api/push/subscriptions', { method:'POST', credentials:'same-origin',
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(sub.toJSON()) })
      .then(function (response) { if (!response.ok) throw new Error('Subscription could not be refreshed'); });
  }));
});

async function updatePushBadge() {
  if (!self.navigator || typeof self.navigator.setAppBadge !== 'function') return;
  try {
    var requests = await Promise.all([
      fetch('/api/notifications', { credentials:'same-origin', cache:'no-store' }),
      fetch('/api/conversations', { credentials:'same-origin', cache:'no-store' })
    ]);
    if (!requests.every(function (response) { return response.ok; })) return;
    var results = await Promise.all(requests.map(function (response) { return response.json(); }));
    var unread = Math.max(0, Number(results[0].unread) || 0);
    unread += (results[1].items || []).reduce(function (sum, item) { return sum + Math.max(0, Number(item.unreadCount) || 0); }, 0);
    if (unread) await self.navigator.setAppBadge(Math.min(unread, 9999));
    else if (self.navigator.clearAppBadge) await self.navigator.clearAppBadge();
  } catch (e) { /* The next notification or app launch updates the badge. */ }
}

function describeActivity(item) {
  if (!item || !item.actor || !/^[a-z0-9_.]{1,30}$/i.test(item.actor.username || '')) return null;
  var name = '@' + item.actor.username;
  var kind = item.entityType, entity = typeof item.entityId === 'string' && /^[0-9A-Z]{26}$/.test(item.entityId) ? item.entityId : '';
  var subject = kind === 'reel' ? 'reel' : kind === 'story' ? 'story' : 'post';
  var preview = typeof item.preview === 'string' ? item.preview.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  var body, url = '/notifications';
  if (item.type === 'like') body = name + ' liked your ' + subject + '.';
  else if (item.type === 'comment') body = name + ' commented on your ' + subject + (preview ? ': “' + preview + '”' : '.');
  else if (item.type === 'comment_like') body = name + ' liked your comment.';
  else if (item.type === 'repost') body = name + ' reposted your post.';
  else if (item.type === 'follow') body = name + ' started following you.';
  else if (item.type === 'follow_request') body = name + ' requested to follow you.';
  else if (item.type === 'follow_accepted') body = name + ' accepted your follow request.';
  else if (item.type === 'message_reaction') body = name + ' reacted ' + (preview || '') + ' to your message.';
  else if (item.type === 'mention' || item.type === 'group_mention') body = name + ' mentioned you' + (preview ? ': “' + preview + '”' : '.');
  else if (item.type === 'story_reaction') body = name + ' reacted to your story' + (preview ? ': ' + preview : '.');
  else if (item.type === 'group' || item.type === 'circle' || item.type === 'group_invitation' || item.type === 'circle_invite') body = name + ' · ' + (preview || 'Community activity');
  else if (item.type === 'support' || item.type === 'moderation' || item.type === 'system' || item.type === 'announcement') body = preview || 'You have an update from ALIX.';
  else return null;
  var comment = typeof item.commentId === 'string' && /^[0-9A-Z]{26}$/.test(item.commentId) ? item.commentId : '';
  if (item.type === 'comment_like' && comment && /^[0-9A-Z]{26}$/.test(item.postId || '')) url = '/p/' + item.postId + '?comments=1&comment=' + comment;
  else if (entity && kind === 'post') url = '/p/' + entity + (item.type === 'comment' || comment ? '?comments=1' : '') + (comment ? '&comment=' + comment : '');
  else if (entity && kind === 'reel') url = '/reels/' + entity + (comment ? '?comment=' + comment : '');
  else if (entity && item.type === 'circle') url = '/circles/' + entity;
  else if (item.type === 'circle_invite') url = '/circles';
  else if (item.type === 'group_invitation') url = '/messages';
  else if (entity && item.type === 'support') url = '/support/?' + (kind === 'support_staff' ? 'view=staff&' : '') + 'ticket=' + entity;
  else if (entity && kind === 'story') url = '/stories/' + entity;
  else if (entity && kind === 'conversation') url = '/messages/' + entity;
  else if (kind === 'user') url = '/u/' + encodeURIComponent(item.actor.username);
  return { body: body, url: url, conversationId: kind === 'conversation' ? entity : '' };
}

self.addEventListener('push', function (event) {
  var data;
  try { data = event.data && event.data.json(); } catch (e) {}
  data = data || {};
  var id = typeof data.id === 'string' && /^[0-9A-Z]{26}$/.test(data.id) ? data.id : '';
  var title = 'ALIX';
  var options = { body: 'You have new activity.', tag: 'alix-activity', icon: '/logo-192.png', requireInteraction: true,
    badge: '/favicon-32.png', data: { url: '/notifications' } };
  if (data.silent === true) options.silent = true;
  var cleanup = Promise.resolve();
  var identity = data.accountId ? fetch('/api/auth/session', { credentials:'same-origin', cache:'no-store' })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (payload) { return !!payload && payload.user?.id === data.accountId; })
    .catch(function () { return false; }) : Promise.resolve(true);
  var detail = Promise.resolve();
  if (id && data.kind === 'message') {
    options.body = 'You have a new message.';
    options.tag = 'alix-conv-' + id;
    options.data = { url: '/messages/' + id, conversationId: id };
    options.actions = [{ action: 'reply', title: 'Reply' }];
    if (data.previews === true) {
      // Fetch content only with the current authenticated session and opt-in.
      // The push payload itself carries no message text.
      detail = identity.then(function (matches) {
        if (!matches) return null;
        return fetch('/api/push/preferences', { credentials:'same-origin', cache:'no-store' });
      }).then(function (response) { return response && response.ok ? response.json() : null; })
        .then(function (prefs) {
          if (!prefs || !prefs.preferences || !prefs.preferences.messagePreviews) return null;
          return fetch('/api/conversations/' + id + '/messages?limit=1', { credentials:'same-origin', cache:'no-store' });
        }).then(function (response) { return response && response.ok ? response.json() : null; })
        .then(function (payload) {
          var latest = payload && Array.isArray(payload.items) && payload.items[0];
          if (latest && !latest.isMine && typeof latest.body === 'string' && latest.body.trim()) {
            options.body = latest.body.replace(/\s+/g, ' ').trim().slice(0, 120);
          }
        }).catch(function () {});
    }
  } else if (id && data.kind === 'notification') {
    options.tag = 'alix-activity-' + id;
    // The push contains an opaque ID only. Resolve the detail using the
    // currently signed-in account; failures keep the generic notification.
    detail = identity.then(function (matches) {
      if (!matches) return null;
      var init = { credentials: 'same-origin', cache: 'no-store' };
      if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) init.signal = AbortSignal.timeout(3000);
      return fetch('/api/notifications', init);
    }).then(function (response) { return response && response.ok ? response.json() : null; }).then(function (payload) {
      var item = payload && Array.isArray(payload.items) && payload.items.find(function (n) { return n.id === id; });
      var activity = describeActivity(item);
      if (activity) {
        options.body = activity.body; options.data.url = activity.url;
        if (activity.conversationId) {
          options.data.conversationId = activity.conversationId;
          options.actions = [{ action: 'reply', title: 'Reply' }];
        }
      }
    }).catch(function () {});
  } else if (id && data.kind === 'incoming_call') {
    title = data.video ? 'Incoming video call' : 'Incoming voice call';
    options.body = 'Open ALIX to see who is calling.';
    options.tag = 'alix-ring-' + id;
    options.data = { url: '/?call=' + id, callId: id };
  } else if (id && data.kind === 'missed_call') {
    title = 'Missed call';
    options.body = 'Open your call history in ALIX.';
    options.tag = 'alix-missed-' + id;
    options.data = { url: '/calls?filter=missed' };
    cleanup = self.registration.getNotifications({ tag: 'alix-ring-' + id }).then(function (notes) {
      notes.forEach(function (note) { note.close(); });
    }).catch(function () {});
  }
  event.waitUntil(Promise.all([cleanup, identity.then(function (matches) { if (matches) return updatePushBadge(); }), detail.then(function () {
    return identity.then(function (matches) {
      if (!matches) {
        title = 'ALIX';
        options.body = 'Open ALIX to see your notifications.';
        options.tag = 'alix-activity';
        options.data = { url:'/notifications' };
        delete options.actions;
      }
      return self.registration.showNotification(title, options);
    }).catch(function () {
      delete options.actions;
      return self.registration.showNotification(title, options);
    }).then(function () {
      if (!options.data.conversationId) return;
      return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clients) {
        clients.forEach(function (client) { client.postMessage({ type: 'ALIX_CHAT_NOTIFICATION', conversationId: options.data.conversationId }); });
      }).catch(function () {});
    });
  })]));
});

function openNotificationUrl(path) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async function (list) {
    for (var client of list) {
      if (!client.navigate || !client.focus) continue;
      try {
        var opened = await client.navigate(path);
        if (opened) return await opened.focus();
      } catch (e) { /* Try another client or open a new window. */ }
    }
    return self.clients.openWindow(path);
  });
}

self.addEventListener('notificationclick', function (event) {
  var note = event.notification;
  var data = note.data || {};
  var callId = typeof data.callId === 'string' && /^[0-9A-Z]{26}$/.test(data.callId) ? data.callId : '';
  note.close();
  if (callId && event.action === 'decline') {
    event.waitUntil(fetch('/api/calls/' + encodeURIComponent(callId) + '/decline', {
      method: 'POST', credentials: 'same-origin'
    }).then(function (res) {
      if (!res.ok && res.status !== 404) throw new Error('Decline failed');
    }).catch(function () {
      // If the decline could not be delivered, show the call so it can be retried.
      return openNotificationUrl('/?call=' + encodeURIComponent(callId));
    }));
    return;
  }
  var path = '/messages';
  var conversationId = typeof data.conversationId === 'string' && /^[0-9A-Z]{26}$/.test(data.conversationId)
    ? data.conversationId : '';
  try {
    var target = new URL(data.url || path, self.location.origin);
    if (target.origin === self.location.origin) path = target.pathname + target.search + target.hash;
  } catch (e) {}
  if (conversationId && event.action === 'reply') path = '/messages/' + conversationId + '?reply=1';
  if (callId && event.action === 'answer') path = '/?call=' + encodeURIComponent(callId) + '&answer=1';
  event.waitUntil(openNotificationUrl(path));
});
