/* ALIX notification worker: lets messages and calls reach the system tray
   (Android Chrome only allows notifications through a service worker). */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });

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
