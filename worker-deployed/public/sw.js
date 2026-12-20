/* ALIX service worker.
   1. Lets messages and calls reach the system tray (notifications).
   2. Caches seen images/media variants in Cache Storage (cache-first) so they
      load without mobile data and stay available offline.
   3. Caches the app shell (HTML + versioned assets) so ALIX can open offline
      and use the media already stored on the device.
   Originals for chat media and videos live in IndexedDB (alix-media-store.js);
   this file only stores HTTP responses it has already fetched. */
var SHELL_CACHE = 'alix-shell-v14';
var MEDIA_CACHE = 'alix-media-http-v2';
var SHELL_ASSETS = ['/favicon-32.png', '/logo-192.png', '/assets/alix-features.js?v=16'];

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
            if (hit) return null;
            return fetch(asset).then(function (r) {
              if (r && r.status === 200) return cache.put(asset, r.clone());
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
    url.pathname === '/logo-192.png' ||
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

  // Media: images are served cache-first (offline + zero repeat data).
  var isChatMedia = /^\/api\/chat\/attachment\/[0-9A-Z]{26}$/.test(url.pathname);
  var isMedia = /^\/media\/[0-9A-Z]{26}$/.test(url.pathname);
  if (isChatMedia || isMedia) {
    // Range requests (video streaming/seeking) pass through; cached videos are
    // served from IndexedDB by alix-offline-media.js as local blob URLs.
    if (req.headers.get('range')) return;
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
      fetch(req).then(function (res) {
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
        var fromNetwork = function () {
          return fetch(req).then(function (res) {
            if (res && res.status === 200) cache.put(req, res.clone()).catch(function () {});
            return res;
          }).catch(function () {
            return cache.match(req).then(function (hit) {
              return hit || new Response('', { status: 504, statusText: 'Offline' });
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
          if (hit) return hit;
          return fromNetwork();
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

self.addEventListener('notificationclick', function (event) {
  var note = event.notification;
  note.close();
  var url = (note.data && note.data.url) || '/messages';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i += 1) {
        var client = list[i];
        if ('focus' in client) {
          try { client.navigate(url); } catch (e) { /* same-origin only */ }
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
