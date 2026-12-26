/**
 * ALIX app updates.
 *
 * Updates are found automatically (quietly, at most every few hours) and from
 * Settings on demand. Nothing in the app reloads itself: when a newer build is
 * published the check shows an update card and an in-app notification with a
 * link to the download page.
 */
(function () {
  'use strict';
  if (window.__alixUpdates) return;
  window.__alixUpdates = true;

  var CARD_ID = 'alix-updates-card';
  var CHECK_KEY = 'alix.update.checkedAt';
  var SEEN_KEY = 'alix.update.seenCode';
  var WEB_SEEN_KEY = 'alix.update.seenWeb';
  var HOME_ID = 'alix-home-update';
  var CACHE_KEY = 'alix.update.latest';
  var homeUpdate = null;
  var lastAutoCheck = 0;
  var autoChecking = null;
  var wasHome = false;
  var AUTO_EVERY_MS = 6 * 60 * 60 * 1000;

  function appVersion() {
    try {
      if (window.AlixApp && typeof window.AlixApp.versionName === 'function') {
        var name = String(window.AlixApp.versionName() || '');
        var code = Number(window.AlixApp.versionCode() || 0);
        if (name) return { name: name, code: code, native: true };
      }
    } catch (error) {}
    return { name: null, code: 0, native: false };
  }

  function aboutSection() {
    var headings = document.querySelectorAll('h2, h3');
    for (var i = 0; i < headings.length; i += 1) {
      if (/^about$/i.test(headings[i].textContent.trim())) {
        return headings[i].closest('section') || headings[i].parentElement;
      }
    }
    return null;
  }

  function latestBuild() {
    return fetch('/download/version.json?ts=' + Date.now(), {
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    }).then(function (res) {
      if (!res.ok) throw new Error('Check failed');
      return res.json();
    }).then(function (latest) {
      var code = Number(latest && latest.versionCode) || 0;
      var name = String((latest && latest.version) || '');
      if (!code || !name) throw new Error('Update info unavailable');
      return { code: code, name: name, url: (latest && latest.url) || '/download' };
    });
  }

  /** Build number of the bundle this page loaded (index-ALIX.js?v=N). */
  function webBuild() {
    var scripts = document.querySelectorAll('script[src*="index-ALIX.js"]');
    for (var i = 0; i < scripts.length; i += 1) {
      var match = /[?&]v=(\d+)/.exec(scripts[i].getAttribute('src') || '');
      if (match) return Number(match[1]) || 0;
    }
    return 0;
  }

  /** Build number currently published, read from the live index.html. */
  function latestWebBuild() {
    return fetch('/?ts=' + Date.now(), {
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { accept: 'text/html' },
    }).then(function (res) {
      if (!res.ok) throw new Error('Check failed');
      return res.text();
    }).then(function (html) {
      var match = /index-ALIX\.js\?v=(\d+)/.exec(html || '');
      var code = match ? Number(match[1]) || 0 : 0;
      if (!code) throw new Error('Update info unavailable');
      return { code: code, name: 'web ' + code };
    });
  }

  function announce(latest, current) {
    if (!current.native || latest.code <= current.code) return;
    var seen = 0;
    try { seen = Number(localStorage.getItem(SEEN_KEY)) || 0; } catch (error) {}
    if (seen >= latest.code) return;
    try { localStorage.setItem(SEEN_KEY, String(latest.code)); } catch (error) {}
    var nativeShown = false;
    try {
      if (window.AlixApp && typeof window.AlixApp.notifyUpdate === 'function') {
        nativeShown = !!window.AlixApp.notifyUpdate(latest.name, latest.code);
      }
    } catch (error) {}
    if (!nativeShown && window.AlixNotify && window.AlixNotify.notify) {
      window.AlixNotify.notify({ title: 'ALIX update available', body: 'Version ' + latest.name + ' is ready to install.',
        tag: 'alix-update-' + latest.code, url: '/download/', requireInteraction: true });
    }
    if (window.AlixNotify && window.AlixNotify.showCard) {
      window.AlixNotify.showCard({
        identity: 'ALIX update',
        preview: 'Version ' + latest.name + ' is ready to install.',
        href: '/download',
        round: false,
      });
    }
  }

  function notifyUpdate(text, href) {
    if (!window.AlixNotify || !window.AlixNotify.showCard) return;
    window.AlixNotify.showCard({ identity: 'ALIX update', preview: text, href: href || '/settings', round: false });
  }

  // The Home notice must be restored on a fresh page even if the transient
  // notification was already seen. Keep the result for this page's lifetime.
  function setHomeUpdate(latest, current) {
    homeUpdate = current.native && latest.code > current.code ? latest : null;
    syncHomeUpdate();
  }

  function syncHomeUpdate() {
    var banner = document.getElementById(HOME_ID);
    var onHome = location.pathname === '/' || location.pathname === '';
    var intro = onHome && document.querySelector('.alix-home-intro');
    if (!intro || !intro.parentNode || !homeUpdate) {
      if (banner) banner.remove();
      return;
    }
    if (banner && banner.dataset.version === String(homeUpdate.code) && banner.previousElementSibling === intro) return;
    if (banner) banner.remove();
    ensureStyle();
    banner = document.createElement('section');
    banner.id = HOME_ID;
    banner.dataset.version = String(homeUpdate.code);
    banner.setAttribute('aria-label', 'App update available');
    var info = document.createElement('div');
    var title = document.createElement('strong');
    title.textContent = 'ALIX update available';
    var detail = document.createElement('span');
    detail.textContent = 'Version ' + homeUpdate.name + ' is ready to install.';
    info.appendChild(title);
    info.appendChild(detail);
    var link = document.createElement('a');
    link.href = '/download';
    link.textContent = 'Update';
    banner.appendChild(info);
    banner.appendChild(link);
    intro.insertAdjacentElement('afterend', banner);
  }

  function rememberBuild(latest, current) {
    lastAutoCheck = Date.now();
    try {
      localStorage.setItem(CHECK_KEY, String(lastAutoCheck));
      localStorage.setItem(CACHE_KEY, JSON.stringify({ at: lastAutoCheck, code: latest.code, name: latest.name }));
    } catch (error) {}
    setHomeUpdate(latest, current);
  }

  function restoreBuild() {
    if (!appVersion().native) return;
    try {
      var saved = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (!saved || typeof saved.code !== 'number' || !isFinite(saved.code) || saved.code <= 0 ||
          typeof saved.name !== 'string' || !saved.name || typeof saved.at !== 'number' ||
          !isFinite(saved.at) || saved.at <= 0 || saved.at > Date.now()) return;
      lastAutoCheck = saved.at;
      setHomeUpdate(saved, appVersion());
    } catch (error) {}
  }

  function autoCheck() {
    var current = appVersion();
    if (!current.native) return Promise.resolve();
    if (autoChecking) return autoChecking;
    if (lastAutoCheck && Date.now() - lastAutoCheck < AUTO_EVERY_MS) return Promise.resolve();
    autoChecking = latestBuild().then(function (latest) {
      rememberBuild(latest, appVersion());
      announce(latest, current);
    }).catch(function () {}).finally(function () { autoChecking = null; });
    return autoChecking;
  }

  var CSS = [
    '#alix-home-update{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 16px;padding:14px 16px;border:1px solid var(--border,#d8e4df);border-radius:14px;background:var(--surface,#fff);color:var(--text,#101b35);}',
    '#alix-home-update div{min-width:0;} #alix-home-update strong,#alix-home-update span{display:block;font-size:.8125rem;line-height:1.4;} #alix-home-update span{margin-top:3px;color:var(--text-muted,#5b6980);}',
    '#alix-home-update a{flex-shrink:0;border-radius:10px;background:#087852;color:#fff;padding:10px 14px;font-size:.8125rem;font-weight:700;text-decoration:none;}',
    '#alix-home-update a:focus-visible{outline:3px solid #349fe4;outline-offset:3px;}',
    '#alix-updates-card{margin-top:14px;padding:14px;border:1px solid var(--border,#e2e8f0);border-radius:14px;background:var(--surface,#fff);}',
    '#alix-updates-card .au-row{display:flex;align-items:center;gap:10px;}',
    '#alix-updates-card .au-info{flex:1;min-width:0;}',
    '#alix-updates-card .au-title{font-size:.8125rem;font-weight:700;color:var(--text,#101b35);}',
    '#alix-updates-card .au-version{font-size:.75rem;color:var(--text-muted,#5b6980);margin-top:2px;}',
    '#alix-updates-card button{border:0;border-radius:10px;background:var(--accent,#16c784);color:#fff;font:inherit;font-size:.75rem;font-weight:700;padding:9px 12px;cursor:pointer;}',
    '#alix-updates-card button[disabled]{opacity:.55;cursor:default;}',
    '#alix-updates-card .au-status{font-size:.75rem;line-height:1.4;color:var(--text-muted,#5b6980);margin-top:10px;}',
    '#alix-updates-card .au-status.is-ok{color:var(--accent-strong,#0b7a57);}',
    '#alix-updates-card .au-status.is-new{color:#8a5a00;font-weight:600;}',
    '#alix-updates-card .au-link{display:inline-block;margin-top:8px;font-size:.75rem;font-weight:800;color:var(--accent-strong,#0b7a57);text-decoration:underline;}',
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById('alix-updates-style')) return;
    var style = document.createElement('style');
    style.id = 'alix-updates-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function addLink(parent, url) {
    var link = document.createElement('a');
    link.className = 'au-link';
    link.href = url;
    link.textContent = 'Open download page';
    parent.appendChild(document.createElement('br'));
    parent.appendChild(link);
  }

  function buildCard() {
    var card = document.createElement('div');
    card.id = CARD_ID;
    var current = appVersion();

    var row = document.createElement('div');
    row.className = 'au-row';
    var info = document.createElement('div');
    info.className = 'au-info';
    var title = document.createElement('div');
    title.className = 'au-title';
    title.textContent = 'App updates';
    var version = document.createElement('div');
    version.className = 'au-version';
    version.textContent = current.native
      ? 'Installed: ALIX ' + current.name
      : 'Installed: ALIX for web';
    info.appendChild(title);
    info.appendChild(version);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Check for updates';
    row.appendChild(info);
    row.appendChild(btn);

    var status = document.createElement('div');
    status.className = 'au-status';
    status.textContent = 'Updates are checked automatically and never reload the app.';

    card.appendChild(row);
    card.appendChild(status);

    function addRefresh(parent, latest) {
      var refresh = document.createElement('button');
      refresh.type = 'button';
      refresh.textContent = 'Refresh now';
      refresh.style.marginTop = '10px';
      refresh.addEventListener('click', function () {
        try { localStorage.setItem(WEB_SEEN_KEY, String(latest.code)); } catch (error) {}
        location.reload();
      });
      parent.appendChild(refresh);
    }

    function check(quiet) {
      btn.disabled = true;
      btn.textContent = 'Checking…';
      status.className = 'au-status';
      if (!quiet) status.textContent = '';
      Promise.all([
        latestBuild().catch(function () { return null; }),
        current.native ? Promise.resolve(null) : latestWebBuild().catch(function () { return null; }),
      ])
        .then(function (results) {
          var latest = results[0];
          var latestWeb = results[1];
          try { localStorage.setItem(CHECK_KEY, String(Date.now())); } catch (error) {}

          if (current.native) {
            if (!latest) throw new Error('Update info unavailable');
            rememberBuild(latest, appVersion());
            if (latest.code > current.code) {
              status.className = 'au-status is-new';
              status.textContent = 'Version ' + latest.name + ' is available.';
              addLink(status, latest.url);
              announce(latest, current);
            } else {
              status.className = 'au-status is-ok';
              status.textContent = 'You are on the latest version (' + current.name + ').';
            }
            return;
          }

          // Web build: compare the bundle this page runs with the published one.
          var running = webBuild();
          if (latestWeb && running && latestWeb.code > running) {
            status.className = 'au-status is-new';
            status.textContent = 'A new version of ALIX is available.';
            addRefresh(status, latestWeb);
            return;
          }
          status.className = 'au-status is-ok';
          status.textContent = latest
            ? 'You are on the latest web build. Latest Android version: ' + latest.name + '.'
            : 'You are on the latest web build.';
          if (latest) addLink(status, latest.url);
        })
        .catch(function () {
          if (quiet) return;
          status.className = 'au-status';
          status.textContent = 'Could not check for updates. Try again in a moment.';
        })
        .then(function () {
          btn.disabled = false;
          btn.textContent = 'Check for updates';
        });
    }

    btn.addEventListener('click', function () { check(false); });
    // Opening Settings checks quietly in the background.
    setTimeout(function () { check(true); }, 500);

    return card;
  }

  function sync() {
    var onHome = location.pathname === '/' || location.pathname === '';
    if (onHome && !wasHome) autoCheck();
    wasHome = onHome;
    syncHomeUpdate();
    if (location.pathname !== '/settings') {
      var stale = document.getElementById(CARD_ID);
      if (stale) stale.remove();
      return;
    }
    if (document.getElementById(CARD_ID)) return;
    var about = aboutSection();
    if (!about) return;
    ensureStyle();
    about.appendChild(buildCard());
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      sync();
    });
  }

  restoreBuild();
  window.addEventListener('popstate', schedule);
  document.addEventListener('DOMContentLoaded', schedule);
  if (document.readyState !== 'loading') schedule();
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });

  // Recheck after launch, on return to the app, and while it stays open.
  setTimeout(autoCheck, 4000);
  setInterval(autoCheck, AUTO_EVERY_MS);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') autoCheck();
  });

  window.AlixUpdates = { check: sync, autoCheck: autoCheck, version: appVersion };
})();
