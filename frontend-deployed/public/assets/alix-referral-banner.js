/**
 * ALIX referral announcement banner.
 *
 * Shown once per account at the top of the home feed: it slides in, stays for
 * five seconds, then leaves and is never shown again (the "seen" mark is stored
 * per user id, so a shared device still shows it once to each account).
 * Tapping it opens Settings → Referral Code.
 */
(function () {
  'use strict';
  if (window.__alixRefBanner) return;
  window.__alixRefBanner = true;

  var KEY = 'alix.refbanner.';
  var SHOW_MS = 5000;
  var HIDE_MS = 340;
  var ID = 'alix-ref-banner';
  var CSS_ID = 'alix-ref-banner-css';

  var identity = null;      // resolved storage suffix ('u.<id>' | 'guest')
  var identityDone = false;
  var identityWaiters = [];
  var mounted = false;
  var timer = null;
  var guard = null;
  var observer = null;
  var scheduled = false;

  function isFeed() {
    return location.pathname === '/' || location.pathname === '';
  }

  function seenKey() {
    return KEY + (identity || 'guest');
  }

  function hasSeen() {
    try { return localStorage.getItem(seenKey()) === '1'; } catch (e) { return false; }
  }

  function markSeen() {
    try { localStorage.setItem(seenKey(), '1'); } catch (e) {}
  }

  function resolveIdentity() {
    if (identityDone) return;
    fetch('/api/users/me', { credentials: 'include' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var d = data || {};
        var profile = d.profile || d.user || d;
        var id = profile && (profile.id || profile.username);
        identity = id ? 'u.' + id : 'guest';
      })
      .catch(function () { identity = 'guest'; })
      .then(function () {
        identityDone = true;
        identityWaiters.splice(0).forEach(function (fn) { fn(); });
      });
  }

  function whenIdentity(fn) {
    if (identityDone) { fn(); return; }
    identityWaiters.push(fn);
  }

  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var style = document.createElement('style');
    style.id = CSS_ID;
    style.textContent =
      '.alix-ref-banner{display:block;width:100%;margin:0 0 14px;padding:0;border:0;' +
      'border-radius:16px;overflow:hidden;background:transparent;cursor:pointer;' +
      '-webkit-tap-highlight-color:transparent;appearance:none;' +
      'opacity:0;transform:translateY(-14px) scale(.985);' +
      'transition:opacity .34s ease,transform .34s ease;}' +
      '.alix-ref-banner.on{opacity:1;transform:none;}' +
      '.alix-ref-banner.out{opacity:0;transform:translateY(-10px) scale(.99);}' +
      '.alix-ref-banner img{display:block;width:100%;height:auto;}' +
      '.alix-ref-banner:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:3px;}' +
      '@media (prefers-reduced-motion: reduce){.alix-ref-banner{transition:none;transform:none;}}';
    document.head.appendChild(style);
  }

  function openReferrals() {
    if (typeof window.AlixOpenReferrals === 'function') {
      window.AlixOpenReferrals();
      return;
    }
    if (typeof window.AlixNav === 'function') window.AlixNav('/settings');
    else location.assign('/settings');
  }

  function hide() {
    var node = document.getElementById(ID);
    mounted = false;
    if (timer) { clearTimeout(timer); timer = null; }
    if (guard) { clearInterval(guard); guard = null; }
    if (!node) return;
    node.classList.remove('on');
    node.classList.add('out');
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, HIDE_MS);
  }

  function show(host) {
    if (mounted || document.getElementById(ID)) return;
    mounted = true;
    markSeen();
    injectCss();

    var wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.id = ID;
    wrap.className = 'alix-ref-banner';
    wrap.setAttribute('aria-label', 'Introducing Referrals — open your referral page');
    wrap.innerHTML =
      '<picture>' +
      '<source srcset="/assets/alix-referral-banner.webp" type="image/webp">' +
      '<img src="/assets/alix-referral-banner.png" width="1200" height="400" ' +
      'alt="Introducing Referrals: refer 16 people and get a verification badge">' +
      '</picture>';
    wrap.addEventListener('click', function (event) {
      event.preventDefault();
      hide();
      openReferrals();
    });

    host.parentElement.insertBefore(wrap, host);
    requestAnimationFrame(function () { wrap.classList.add('on'); });
    // React can re-render the feed column while the banner is up; put it back
    // for the rest of the five seconds instead of losing it early.
    guard = setInterval(function () {
      if (!mounted) { clearInterval(guard); guard = null; return; }
      if (document.hidden) return;
      if (document.getElementById(ID)) return;
      var feed = document.querySelector('.alix-home-posts');
      if (feed && feed.parentElement) feed.parentElement.insertBefore(wrap, feed);
    }, 400);
    timer = setTimeout(hide, SHOW_MS);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () {
      scheduled = false;
      whenIdentity(function () {
        if (mounted || hasSeen()) return;
        if (!isFeed()) return;
        var host = document.querySelector('.alix-home-posts');
        if (!host || !host.parentElement) return;
        show(host);
      });
    }, 120);
  }

  resolveIdentity();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule);
  } else {
    schedule();
  }

  // The feed is client-rendered and can arrive after this script runs, and the
  // route can change without a page load: watch for the feed either way.
  observer = new MutationObserver(function () {
    if (!mounted && !hasSeen()) schedule();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      schedule();
      return result;
    };
  });
  window.addEventListener('popstate', schedule);
})();
