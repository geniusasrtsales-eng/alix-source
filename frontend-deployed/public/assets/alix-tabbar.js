/**
 * ALIX main tab bar.
 *
 * A fixed five-destination bar matching the product reference: Home, Search,
 * Reels, Messages, Profile. Light theme uses blue for the active tab, dark
 * theme uses orange. The bundled nav lacks Profile and includes Create /
 * Notifications, so this renders the intended bar instead and keeps the
 * bundle's nav hidden.
 */
(function () {
  'use strict';
  if (window.__alixTabbar) return;
  window.__alixTabbar = true;

  var NAV_ID = 'alix-tabbar';
  var STYLE_ID = 'alix-tabbar-style';

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3.25l8.5 7.25"/><path d="M5.75 9.5V19a1.5 1.5 0 0 0 1.5 1.5h9.5a1.5 1.5 0 0 0 1.5-1.5V9.5"/><path d="M9.5 20.5v-5.25h5v5.25"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.75" cy="10.75" r="6.25"/><path d="m15.5 15.5 4 4"/></svg>',
    reels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="3.25" width="17.5" height="17.5" rx="4.4"/><path d="M3.5 8.25h17"/><path d="m8 3.5 2.4 4.75M14.6 3.5l2.4 4.75"/><path d="M10.6 11.6 15 14.2l-4.4 2.6z"/></svg>',
    messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3 3.4 10.4l6.9 2.7 2.7 6.9L21 3Z"/><path d="m10.3 13.1 5.1-5.1"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"/></svg>',
  };

  var TABS = [
    { key: 'home', label: 'Home', href: '/', match: function (p) { return p === '/' || p === ''; } },
    { key: 'search', label: 'Search', href: '/search', match: function (p) { return /^\/search(\/|$)/.test(p); } },
    { key: 'reels', label: 'Reels', href: '/reels', match: function (p) { return /^\/reels(\/|$)/.test(p); } },
    { key: 'messages', label: 'Messages', href: '/messages', match: function (p) { return /^\/messages(\/|$)/.test(p); } },
    { key: 'profile', label: 'Profile', href: '/u/', match: function (p) { return /^\/(u|profile)\//.test(p); } },
  ];

  var me = null;
  var nav = null;
  var profileLink = null;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* The bundle's tab bar is replaced by the five-tab bar below. */
nav.alix-bottom-nav { display: none !important; }
#alix-back-arrow { display: none !important; }

#${NAV_ID} {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  padding: 0 10px calc(9px + env(safe-area-inset-bottom, 0px));
  opacity: 0;
  visibility: hidden;
  transform: translateY(12px);
  transition:
    opacity .18s ease,
    transform .22s cubic-bezier(.22, 1, .36, 1),
    visibility .22s;
  pointer-events: none;
  will-change: transform, opacity;
}
#${NAV_ID}.is-visible {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
#alix-create-fab {
  position: fixed;
  left: 8px;
  top: calc(7px + env(safe-area-inset-top, 0px));
  z-index: 41;
  display: grid;
  width: 38px;
  height: 38px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text, currentColor);
  box-shadow: none;
  -webkit-tap-highlight-color: transparent;
  cursor: pointer;
  opacity: 0;
  transform: scale(.82);
  pointer-events: none;
  transition:
    opacity .16s ease,
    transform .2s cubic-bezier(.22, 1, .36, 1);
}
#alix-create-fab.on {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}
#alix-create-fab:active { transform: scale(.88); }
#alix-create-fab svg { width: 24px; height: 24px; }

#${NAV_ID} .atb-pill {
  pointer-events: auto;
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid #e4e9f1;
  box-shadow:
    0 14px 34px -14px rgba(16, 24, 40, 0.22),
    0 3px 10px -4px rgba(16, 24, 40, 0.10);
}
#${NAV_ID} .atb-list {
  display: flex;
  align-items: stretch;
  height: 54px;
  padding: 4px 6px 4px;
  margin: 0;
  list-style: none;
}
#${NAV_ID} .atb-cell { flex: 1 1 0; min-width: 0; display: flex; }
#${NAV_ID} .atb-item {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 2px;
  padding-top: 2px;
  color: #44546a;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  transition: color .18s ease, transform .12s ease;
}
#${NAV_ID} .atb-item:active { transform: scale(.94); }
#${NAV_ID} .atb-icon {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  color: currentColor;
}
#${NAV_ID} .atb-icon svg { width: 21px; height: 21px; display: block; }
#${NAV_ID} .atb-label {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.01em;
}
#${NAV_ID} .atb-mark {
  display: block;
  width: 18px;
  height: 2.5px;
  border-radius: 999px;
  background: #22c55e;
  opacity: 0;
  transform: scaleX(0.4);
  transition: opacity .16s ease, transform .18s cubic-bezier(.22,1,.36,1);
}
#${NAV_ID} .atb-item.is-active { color: #16a34a; }
#${NAV_ID} .atb-item.is-active .atb-mark { opacity: 1; transform: scaleX(1); }
#${NAV_ID} .atb-item.is-active .atb-icon svg { stroke-width: 2.15; }

.dark #${NAV_ID} .atb-pill {
  background: #0b1220;
  border-color: rgba(255, 255, 255, 0.06);
  box-shadow:
    0 20px 44px -18px rgba(0, 0, 0, 0.85),
    0 2px 8px -3px rgba(0, 0, 0, 0.6);
}
.dark #${NAV_ID} .atb-item { color: #eef2f8; }
.dark #${NAV_ID} .atb-item.is-active { color: #34d399; }

/* Pages that show the bar (including profile and search) reserve its space,
   even where the immersive layout normally gives it back. */
html.alix-tabbar-on #root > .min-h-full {
  padding-bottom: calc(6.2rem + env(safe-area-inset-bottom, 0px)) !important;
}

@media (min-width: 768px) {
  #${NAV_ID} { display: none !important; }
}
@media (max-width: 359px) {
  #${NAV_ID} .atb-list { height: 56px; padding: 5px 2px 4px; }
  #${NAV_ID} .atb-item { gap: 2px; padding-top: 3px; }
  #${NAV_ID} .atb-label { font-size: 9.5px; }
  #${NAV_ID} .atb-icon svg { width: 21px; height: 21px; }
}
@media (prefers-reduced-motion: reduce) {
  #${NAV_ID} .atb-item, #${NAV_ID} .atb-mark { transition: none; }
}
`;
    document.head.appendChild(style);
  }

  function isVisible(path) {
    if (/^\/messages\/[^/]+/.test(path)) return false;   // open chat + keyboard
    if (/^\/(settings|reels)(\/|$)/.test(path)) return false;
    return true;
  }

  function sync() {
    if (!nav) return;
    // Nothing to update while the WebView is backgrounded; the interval runs
    // again as soon as it is foregrounded.
    if (document.hidden) return;
    var path = location.pathname || '/';
    var visible = isVisible(path);
    nav.classList.toggle('is-visible', visible);
    var fab = document.getElementById('alix-create-fab');
    // Top-left create shortcut: feed, search, notifications. Profile pages
    // have their own header controls, and messages has "New group" already.
    var showFab = visible && !/^\/(u|profile|messages|reels|create|settings|search)(\/|$)/.test(path);
    if (fab) fab.classList.toggle('on', showFab);
    document.documentElement.classList.toggle('alix-tabbar-on', visible);
    document.documentElement.classList.toggle('alix-on-profile', /^\/(u|profile)\//.test(path));
    TABS.forEach(function (tab) {
      var link = nav.querySelector('[data-tab="' + tab.key + '"]');
      if (link) link.classList.toggle('is-active', tab.match(path));
    });
  }

  function setProfile(target) {
    var link = nav && nav.querySelector('[data-tab="profile"]');
    if (!link) return;
    profileLink = link;
    var username = target && target.username;
    if (username) link.setAttribute('href', '/u/' + encodeURIComponent(username));
  }

  function loadMe() {
    return fetch('/api/auth/session', { credentials: 'include', headers: { accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var user = (data && (data.user || data)) || null;
        if (user && (user.username || user.id)) {
          me = user;
          setProfile(user);
        }
        return me;
      })
      .catch(function () { return null; });
  }

  function go(path) {
    if (typeof window.AlixNav === 'function') window.AlixNav(path);
    else location.assign(path);
  }

  function toast(message) {
    var oldToast = document.getElementById('alix-tabbar-toast');
    if (oldToast) oldToast.remove();
    var el = document.createElement('div');
    el.id = 'alix-tabbar-toast';
    el.textContent = message;
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:95;transform:translateX(-50%);padding:10px 15px;border-radius:999px;background:rgba(10,18,32,.92);color:#fff;font:inherit;font-size:13px;box-shadow:0 12px 30px rgba(2,8,20,.3)';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
  }

  function build() {
    if (document.getElementById(NAV_ID)) { nav = document.getElementById(NAV_ID); return; }
    injectStyle();
    nav = document.createElement('nav');
    nav.id = NAV_ID;
    nav.setAttribute('aria-label', 'Primary');
    var pill = document.createElement('div');
    pill.className = 'atb-pill';
    var list = document.createElement('ul');
    list.className = 'atb-list';
    TABS.forEach(function (tab) {
      var cell = document.createElement('li');
      cell.className = 'atb-cell';
      var link = document.createElement('a');
      link.className = 'atb-item';
      link.href = tab.href;
      link.setAttribute('data-tab', tab.key);
      link.setAttribute('aria-label', tab.label);
      var icon = document.createElement('span');
      icon.className = 'atb-icon';
      icon.innerHTML = ICONS[tab.key];
      var label = document.createElement('span');
      label.className = 'atb-label';
      label.textContent = tab.label;
      var mark = document.createElement('span');
      mark.className = 'atb-mark';
      mark.setAttribute('aria-hidden', 'true');
      link.appendChild(icon);
      link.appendChild(mark);
      link.appendChild(label);
      link.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (tab.key === 'profile') {
          if (me && me.username) {
            go('/u/' + encodeURIComponent(me.username));
            return;
          }
          loadMe().then(function (user) {
            if (user && user.username) go('/u/' + encodeURIComponent(user.username));
            else toast('Could not open your profile');
          }).catch(function () { toast('Could not open your profile'); });
          return;
        }
        go(link.getAttribute('href') || tab.href);
      });
      cell.appendChild(link);
      list.appendChild(cell);
    });
    pill.appendChild(list);
    nav.appendChild(pill);
    document.body.appendChild(nav);

    var fab = document.createElement('button');
    fab.id = 'alix-create-fab';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Create a post');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    fab.addEventListener('click', function (event) {
      event.preventDefault();
      go('/create');
    });
    document.body.appendChild(fab);

    sync();
    loadMe();
  }

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      setTimeout(sync, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(sync, 0); });
  setInterval(sync, 700);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
