/* An optional handoff for mobile visitors; installed apps keep their own UI. */
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var nativeApp = /\bALIXApp\//i.test(ua) || !!window.AlixApp;
  var standalone = navigator.standalone === true ||
    (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
  if ((!android && !ios) || nativeApp || standalone || /^\/download(?:\/|$)/.test(location.pathname)) return;
  var storageKey = 'alix.installPrompt.dismissedUntil';
  try { if (Number(localStorage.getItem(storageKey)) > Date.now()) return; } catch (_) {}

  function androidIntent() {
    if (!android || location.protocol !== 'https:' || location.hostname.toLowerCase() !== 'alix.alphaandomegacollege.org' || !/Chrome\//i.test(ua)) return '';
    var url = new URL(location.href);
    // The auth guard remembers protected links while the visitor signs in.
    if (url.pathname === '/login') {
      try {
        var saved = sessionStorage.getItem('alix.returnTo');
        if (saved && saved.charAt(0) === '/' && saved.charAt(1) !== '/') {
          var destination = new URL(saved, url.origin);
          if (destination.origin === url.origin) url = destination;
        }
      } catch (_) {}
    }
    var fallback = new URL('/download/', url.origin).href;
    var fragment = url.hash ? ';S.alix_link_fragment=' + encodeURIComponent(url.hash.slice(1)) : '';
    return 'intent://' + url.host + url.pathname + url.search + '#Intent;scheme=https;package=com.alix.app' + fragment + ';S.browser_fallback_url=' + encodeURIComponent(fallback) + ';end';
  }
  function show() {
    if (!document.body || document.getElementById('alix-install-prompt')) return;
    var prompt = document.createElement('aside');
    prompt.id = 'alix-install-prompt';
    prompt.className = 'alix-install-prompt';
    prompt.setAttribute('aria-label', 'Use ALIX on your phone');
    prompt.innerHTML = '<img src="/logo-192.png" alt="" width="44" height="44"><div class="alix-install-copy"><strong>Take ALIX with you</strong><p></p><div class="alix-install-actions"><a class="alix-install-open" hidden>Open ALIX</a><a class="alix-install-get" href="/download/">Get ALIX</a></div></div><button type="button" aria-label="Dismiss app prompt">×</button>';
    var open = prompt.querySelector('.alix-install-open');
    var intent = androidIntent();
    prompt.querySelector('p').textContent = ios
      ? 'Open in Safari, then use Share → Add to Home Screen. Turn on Open as Web App if shown.'
      : intent ? 'Open the app or get it for your phone.' : 'Get the ALIX app for your phone.';
    if (intent) {
      open.href = intent;
      open.hidden = false;
      open.addEventListener('click', function () { open.href = androidIntent(); });
    }
    window.addEventListener('appinstalled', function () { prompt.remove(); }, { once: true });
    prompt.querySelector('button').addEventListener('click', function () {
      try { localStorage.setItem(storageKey, String(Date.now() + 7 * 24 * 60 * 60 * 1000)); } catch (_) {}
      prompt.remove();
    });
    document.body.appendChild(prompt);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, { once: true });
  else show();
})();
