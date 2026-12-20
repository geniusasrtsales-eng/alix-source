/**
 * ALIX profile v2.
 *
 * Restyles the live profile route to the reference layout without replacing
 * any React data or handlers: avatar, stats, bio, working Edit / Share / Invite
 * actions, working Posts / Reels / Tagged tabs, and the fixed profile header.
 * Tapping the avatar opens the picture full screen. Only presentation and
 * small local additions.
 */
(function () {
  'use strict';
  if (window.__alixProfileV2) return;
  window.__alixProfileV2 = true;

  var STYLE_ID = 'alix-profile-v2-style';
  var TOP_ID = 'apv-top';
  var currentTab = 'posts';
  var observer = null;
  var timer = null;
  var lastPath = null;
  var hiddenNodes = [];

  var ICON = {
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-2.5 8-2.5 8h17S18 15 18 8Z"/><path d="M10.2 20a2 2 0 0 0 3.6 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4.2L20 8.2a2 2 0 0 0-2.8-2.8L5.4 17.2 4 20Z"/><path d="m14.8 7.2 2 2"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="17" cy="6" r="2.4"/><circle cx="6.5" cy="12" r="2.4"/><circle cx="17" cy="18" r="2.4"/><path d="m8.7 10.8 6-3.5M8.7 13.2l6 3.5"/></svg>',
    add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7.5" r="3.5"/><path d="M2.6 20a6.4 6.4 0 0 1 12.8 0"/><path d="M19 7v7M15.5 10.5h7"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="6.6" height="6.6" rx="1"/><rect x="14.4" y="3" width="6.6" height="6.6" rx="1"/><rect x="3" y="14.4" width="6.6" height="6.6" rx="1"/><rect x="14.4" y="14.4" width="6.6" height="6.6" rx="1"/></svg>',
    reels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4.2"/><path d="M3.2 8h17.6"/><path d="m8 3.4 2.5 4.6M14.8 3.4l2.5 4.6"/><path d="M10.6 11.5 15 14l-4.4 2.5z"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.3"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
  };

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
html.alix-profile-v2 .alix-topbar { display: none !important; }
html.alix-profile-v2 #alix-back-arrow { display: none !important; }
html.alix-profile-v2 main {
  max-width: 640px !important;
  padding-top: calc(54px + env(safe-area-inset-top, 0px)) !important;
}
html.alix-profile-v2 main > div.pb-6 { padding-bottom: 4px !important; }
html.alix-profile-v2 main > div.pb-6 > .overflow-x-auto { margin-inline: 0; }

/* Header */
#${TOP_ID} {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 42;
  display: none;
  align-items: center;
  gap: 8px;
  height: calc(54px + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) 14px 0;
  background: var(--bg, #fff);
  background: color-mix(in srgb, var(--bg, #fff) 92%, transparent);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--border, #e5e7eb);
}
html.alix-profile-v2 #${TOP_ID} { display: flex; }
#${TOP_ID} .apv-user {
  display: flex; align-items: center; gap: 5px; min-width: 0;
  font-size: 21px; font-weight: 750; letter-spacing: -0.02em; color: var(--text, #0f172a);
}
#${TOP_ID} .apv-user > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#${TOP_ID} .apv-verified { flex: 0 0 auto; }
#${TOP_ID} .apv-verified svg { width: 18px; height: 18px; display: block; }
#${TOP_ID} .apv-chev {
  display: grid; place-items: center; width: 26px; height: 26px; padding: 0;
  border: 0; background: none; color: var(--text-muted, #64748b); cursor: pointer;
}
#${TOP_ID} .apv-chev svg { width: 16px; height: 16px; }
#${TOP_ID} .apv-right { margin-left: auto; display: flex; align-items: center; gap: 2px; }
#${TOP_ID} .apv-iconbtn {
  display: grid; place-items: center; width: 38px; height: 38px; padding: 0;
  border: 0; border-radius: 999px; background: none; color: var(--text, #0f172a); cursor: pointer;
}
#${TOP_ID} .apv-iconbtn:active { background: var(--surface-2, #f1f5f9); }
#${TOP_ID} .apv-iconbtn svg { width: 22px; height: 22px; }
#${TOP_ID} .apv-back { width: 34px; }
#${TOP_ID} .apv-back svg { width: 21px; height: 21px; }

/* Popover under the username chevron */
#apv-pop {
  position: fixed; z-index: 46;
  top: calc(48px + env(safe-area-inset-top, 0px)); left: 14px;
  min-width: 184px; padding: 6px;
  border-radius: 14px; border: 1px solid var(--border, #e5e7eb);
  background: var(--elevated, var(--surface, #fff));
  box-shadow: 0 18px 44px rgba(15, 23, 42, .18);
  display: none;
}
#apv-pop.on { display: block; }
#apv-pop button {
  display: flex; width: 100%; align-items: center; gap: 9px;
  padding: 10px 10px; border: 0; border-radius: 9px; background: none;
  color: var(--text, #0f172a); font: inherit; font-size: 13.5px; text-align: left; cursor: pointer;
}
#apv-pop button:hover { background: var(--surface-2, #f1f5f9); }
#apv-pop button svg { width: 17px; height: 17px; }

/* Avatar + stats */
html.alix-profile-v2 main > div > section:first-of-type { padding: 6px 16px 0 !important; }
html.alix-profile-v2 main > div > section:first-of-type > div:first-child {
  align-items: center !important;
  gap: 18px !important;
}
html.alix-profile-v2 .apv-avatar {
  flex: 0 0 112px !important;
  width: 112px !important;
  height: 112px !important;
  padding: 0;
  border-radius: 50%;
  background: none;
}
html.alix-profile-v2 .apv-avatar > img,
html.alix-profile-v2 .apv-avatar > .alix-avatar,
html.alix-profile-v2 .apv-avatar > div,
html.alix-profile-v2 .apv-avatar > span {
  width: 112px !important;
  height: 112px !important;
  border-radius: 50% !important;
  border: 0;
  object-fit: cover;
}
html.alix-profile-v2 .apv-avatar button[aria-label="Change profile picture"] {
  right: -1px !important;
  bottom: -1px !important;
  width: 30px !important;
  height: 30px !important;
  border-radius: 50% !important;
  background: #2f6fed !important;
  color: #fff !important;
  border: 3px solid var(--bg, #fff) !important;
  box-shadow: 0 2px 8px rgba(15, 23, 42, .18);
}
html.alix-profile-v2 .apv-avatar button[aria-label="Change profile picture"] svg { display: none !important; }
html.alix-profile-v2 .apv-avatar button[aria-label="Change profile picture"]::after {
  content: "+"; font-size: 21px; line-height: 1; font-weight: 400; color: #fff;
}
html.alix-profile-v2 main section:first-of-type dl {
  display: flex !important;
  gap: 0 !important;
  justify-content: space-between;
  width: 100%;
  margin-top: 0 !important;
}
html.alix-profile-v2 main section:first-of-type dl > div { flex: 1 1 0; text-align: center; }
html.alix-profile-v2 main section:first-of-type dl dd {
  font-size: 13.5px !important;
  line-height: 1.4;
  color: var(--text, #0f172a) !important;
}
html.alix-profile-v2 main section:first-of-type dl dd > span {
  font-size: 21px !important;
  font-weight: 750 !important;
  letter-spacing: -0.02em;
  margin-bottom: 2px;
}
html.alix-profile-v2 main section:first-of-type h1,
html.alix-profile-v2 main section:first-of-type .apv-hide { display: none !important; }

/* Name, joined, bio */
html.alix-profile-v2 main section:first-of-type > div.mt-4 { margin-top: 16px !important; }
html.alix-profile-v2 main section:first-of-type > div.mt-4 > p:first-child {
  font-size: 17px !important;
  font-weight: 650 !important;
}
html.alix-profile-v2 main section:first-of-type > div.mt-4 > p.text-subtle {
  font-size: 15px !important;
  margin-top: 3px !important;
  color: var(--text-muted, #64748b) !important;
}
html.alix-profile-v2 main section:first-of-type > div.mt-4 > p.whitespace-pre-line {
  font-size: 15.5px !important;
  line-height: 1.45;
  margin-top: 7px !important;
  color: var(--text, #0f172a) !important;
}

/* Actions */
#apv-actions { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
#apv-actions .apv-btn {
  flex: 1 1 0; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  min-width: 0; height: 44px; padding: 0 12px;
  border: 0; border-radius: 14px; background: var(--surface-2, #f1f3f6);
  color: var(--text, #0f172a); font: inherit; font-size: 14px; font-weight: 650;
  white-space: nowrap; cursor: pointer;
}
#apv-actions .apv-btn:active { transform: scale(.985); }
#apv-actions .apv-btn svg { width: 18px; height: 18px; flex: 0 0 auto; }
#apv-actions .apv-sq {
  flex: 0 0 44px; width: 44px; height: 44px; padding: 0;
  display: inline-grid; place-items: center;
  border: 0; border-radius: 14px; background: var(--surface-2, #f1f3f6);
  color: var(--text, #0f172a); cursor: pointer;
}

/* Tabs */
#apv-tabs {
  display: flex; align-items: stretch; justify-content: space-around;
  margin-top: 16px;
  border-bottom: 1px solid var(--border, #e5e7eb);
}
#apv-tabs button {
  position: relative; display: grid; place-items: center;
  flex: 1 1 0; height: 46px; border: 0; background: none;
  color: var(--text-muted, #94a3b8); cursor: pointer;
}
#apv-tabs button svg { width: 24px; height: 24px; }
#apv-tabs button.is-active { color: var(--text, #0f172a); }
#apv-tabs button::after {
  content: ""; position: absolute; left: 50%; bottom: -1px;
  width: 100%; height: 2px; background: #1a73e8;
  transform: translateX(-50%) scaleX(0); opacity: 0;
  transition: transform .18s ease, opacity .16s ease;
}
#apv-tabs button.is-active::after { transform: translateX(-50%) scaleX(1); opacity: 1; }
#apv-empty {
  display: none; padding: 44px 16px 54px; text-align: center;
  color: var(--text-muted, #64748b); font-size: 14px;
}
#apv-empty.on { display: block; }

html.alix-profile-v2 main ul.grid {
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 2px !important;
  margin-top: 0 !important;
}
html.alix-profile-v2 main ul.grid > li { aspect-ratio: 1 / 1; border-radius: 0 !important; }

/* Fullscreen profile picture */
#apv-photo {
  position: fixed; inset: 0; z-index: 100;
  display: flex; align-items: center; justify-content: center;
  background: #000; opacity: 0;
  transition: opacity .16s ease;
}
#apv-photo.on { opacity: 1; }
#apv-photo img { width: 100%; height: 100%; object-fit: contain; }
#apv-photo .apv-photo-close {
  position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); right: 12px;
  display: grid; place-items: center; width: 40px; height: 40px; padding: 0;
  border: 0; border-radius: 50%; background: rgba(255, 255, 255, .16);
  color: #fff; cursor: pointer;
}
#apv-photo .apv-photo-close svg { width: 22px; height: 22px; }
html.alix-photo-open, html.alix-photo-open body { overflow: hidden; }

.apv-toast {
  position: fixed; left: 50%; bottom: calc(88px + env(safe-area-inset-bottom, 0px));
  z-index: 95; transform: translateX(-50%);
  padding: 10px 16px; border-radius: 999px;
  background: rgba(10, 18, 32, .92); color: #fff; font-size: 13px;
  box-shadow: 0 12px 30px rgba(2, 8, 20, .3);
}

/* Name and bio paint above the avatar; never tucked underneath it. */
html.alix-profile-v2 .apv-avatar { position: relative; z-index: 1; }
html.alix-profile-v2 main section:first-of-type > div.mt-4 { position: relative; z-index: 2; }

/* Narrow phones: shrink the picture, stack from the top, keep clear spacing. */
@media (max-width: 430px) {
  html.alix-profile-v2 main > div > section:first-of-type {
    padding-left: 14px !important;
    padding-right: 14px !important;
  }
  html.alix-profile-v2 main > div > section:first-of-type > div:first-child {
    align-items: flex-start !important;
    gap: 12px !important;
  }
  html.alix-profile-v2 .apv-avatar {
    flex: 0 0 92px !important;
    width: 92px !important;
    height: 92px !important;
  }
  html.alix-profile-v2 .apv-avatar > img,
  html.alix-profile-v2 .apv-avatar > .alix-avatar,
  html.alix-profile-v2 .apv-avatar > div,
  html.alix-profile-v2 .apv-avatar > span {
    width: 92px !important;
    height: 92px !important;
    display: block;
  }
  html.alix-profile-v2 main section:first-of-type dl dd > span { font-size: 18px !important; }
  html.alix-profile-v2 main section:first-of-type > div.mt-4 { margin-top: 22px !important; }
}
`;
    document.head.appendChild(style);
  }

  function isProfile() {
    return /^\/(u|profile)\/[^/?#]+/.test(location.pathname);
  }
  function username() {
    var m = location.pathname.match(/^\/(?:u|profile)\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function go(path) {
    if (typeof window.AlixNav === 'function') window.AlixNav(path);
    else location.assign(path);
  }
  function toast(text) {
    var el = document.createElement('div');
    el.className = 'apv-toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
  }

  function shareProfile() {
    var url = location.origin + '/u/' + encodeURIComponent(username());
    if (navigator.share) {
      navigator.share({ title: '@' + username(), text: 'Find @' + username() + ' on ALIX', url: url }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast('Profile link copied'); }).catch(function () { toast(url); });
    } else {
      toast(url);
    }
  }

  function hideNode(node) {
    if (!node || node.classList.contains('apv-hide')) return;
    hiddenNodes.push({ node: node, display: node.style.display });
    node.classList.add('apv-hide');
    node.style.display = 'none';
  }

  // Everything this layer adds lives outside the React tree. Leaving a route
  // must take all of it away, or the next screen inherits profile tabs, action
  // buttons and a fixed header that belong to the page that just left.
  function cleanup() {
    ['apv-top', 'apv-actions', 'apv-tabs', 'apv-empty', 'apv-pop', 'apv-photo'].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) node.remove();
    });
    document.documentElement.classList.remove('alix-photo-open');
    hiddenNodes.forEach(function (entry) {
      var node = entry.node;
      if (!node) return;
      node.classList.remove('apv-hide');
      node.style.display = entry.display || '';
    });
    hiddenNodes = [];
  }

  function buildTopbar(page, section, row) {
    var h1 = section.querySelector('h1');
    var user = username();
    // The badge lives next to the username, not inside an h1.
    var verified = section.querySelector('.alix-verified') || (h1 && h1.querySelector('.alix-verified'));
    var actionRow = row && row.querySelector('div.ml-auto');
    var isSelf = !!actionRow;
    hideNode(h1);
    hideNode(actionRow);

    var top = document.getElementById(TOP_ID);
    if (!top) {
      top = document.createElement('header');
      top.id = TOP_ID;
      document.body.appendChild(top);
    }
    var signature = user + '|' + (verified ? verified.className : '') + '|' + isSelf;
    if (top.dataset.sig === signature) return;
    top.dataset.sig = signature;
    top.innerHTML = '';

    if (!isSelf) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'apv-iconbtn apv-back';
      back.setAttribute('aria-label', 'Back');
      back.innerHTML = ICON.back;
      back.addEventListener('click', function () {
        if (history.length > 1) history.back();
        else go('/');
      });
      top.appendChild(back);
    }

    var userWrap = document.createElement('div');
    userWrap.className = 'apv-user';
    var name = document.createElement('span');
    name.textContent = user;
    userWrap.appendChild(name);
    if (verified) {
      var v = verified.cloneNode(true);
      v.classList.add('apv-verified');
      userWrap.appendChild(v);
    }
    var chev = document.createElement('button');
    chev.type = 'button';
    chev.className = 'apv-chev';
    chev.setAttribute('aria-label', 'Profile options');
    chev.innerHTML = ICON.chevron;
    chev.addEventListener('click', function (event) {
      event.stopPropagation();
      togglePop(section, isSelf);
    });
    userWrap.appendChild(chev);
    top.appendChild(userWrap);

    var right = document.createElement('div');
    right.className = 'apv-right';
    var bell = document.createElement('button');
    bell.type = 'button';
    bell.className = 'apv-iconbtn';
    bell.setAttribute('aria-label', 'Notifications');
    bell.innerHTML = ICON.bell;
    bell.addEventListener('click', function () { go('/notifications'); });
    var menu = document.createElement('button');
    menu.type = 'button';
    menu.className = 'apv-iconbtn';
    menu.setAttribute('aria-label', 'Settings and more');
    menu.innerHTML = ICON.menu;
    menu.addEventListener('click', function () { go('/settings'); });
    right.appendChild(bell);
    right.appendChild(menu);
    top.appendChild(right);
  }

  function togglePop(section, isSelf) {
    var pop = document.getElementById('apv-pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'apv-pop';
      document.body.appendChild(pop);
      document.addEventListener('click', function (event) {
        if (!pop.contains(event.target)) pop.classList.remove('on');
      });
    }
    pop.innerHTML = '';
    function item(icon, label, handler) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = icon + '<span></span>';
      b.querySelector('span').textContent = label;
      b.addEventListener('click', function () { pop.classList.remove('on'); handler(); });
      pop.appendChild(b);
    }
    item(ICON.share, 'Share profile', shareProfile);
    item(ICON.add, 'Invite people', shareProfile);
    if (isSelf) item(ICON.edit, 'Edit profile', function () { go('/settings/profile'); });
    item(ICON.menu, 'Settings', function () { go('/settings'); });
    pop.classList.toggle('on');
  }

  function openPhoto(src, alt) {
    if (!src) return;
    var previous = document.getElementById('apv-photo');
    if (previous) previous.remove();
    var view = document.createElement('div');
    view.id = 'apv-photo';
    view.setAttribute('role', 'dialog');
    view.setAttribute('aria-label', alt || 'Profile picture');
    view.innerHTML =
      '<button type="button" class="apv-photo-close" aria-label="Close">' + ICON.close + '</button>' +
      '<img alt="">';
    var img = view.querySelector('img');
    img.src = src;
    img.alt = alt || 'Profile picture';
    function close() {
      view.classList.remove('on');
      document.documentElement.classList.remove('alix-photo-open');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { view.remove(); }, 180);
    }
    function onKey(event) { if (event.key === 'Escape') close(); }
    view.addEventListener('click', function (event) {
      if (event.target === img) { close(); return; }
      if (event.target.closest && event.target.closest('.apv-photo-close')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(view);
    document.documentElement.classList.add('alix-photo-open');
    requestAnimationFrame(function () { view.classList.add('on'); });
  }

  function bindAvatarZoom(avatar) {
    if (!avatar || avatar.dataset.apvZoom === '1') return;
    avatar.dataset.apvZoom = '1';
    avatar.addEventListener('click', function (event) {
      // The change-picture control keeps its own behaviour.
      var control = event.target.closest && event.target.closest('button');
      if (control && control.getAttribute('aria-label') === 'Change profile picture') return;
      var img = avatar.querySelector('img');
      if (!img) return;
      var src = img.currentSrc || img.src;
      if (!src) return;
      event.preventDefault();
      event.stopPropagation();
      openPhoto(src, img.alt);
    }, true);
  }

  function ensureActions(section, nameBlock, isSelf) {
    if (!isSelf) return null;
    var actions = document.getElementById('apv-actions');
    if (actions) return actions;
    actions = document.createElement('div');
    actions.id = 'apv-actions';
    actions.innerHTML =
      '<button type="button" class="apv-btn apv-edit">' + ICON.edit + '<span>Edit profile</span></button>' +
      '<button type="button" class="apv-btn apv-share">' + ICON.share + '<span>Share profile</span></button>' +
      '<button type="button" class="apv-sq apv-invite" aria-label="Invite people">' + ICON.add + '</button>';
    actions.querySelector('.apv-edit').addEventListener('click', function () { go('/settings/profile'); });
    actions.querySelector('.apv-share').addEventListener('click', shareProfile);
    actions.querySelector('.apv-invite').addEventListener('click', shareProfile);
    if (nameBlock && nameBlock.parentNode) nameBlock.parentNode.insertBefore(actions, nameBlock.nextSibling);
    else section.appendChild(actions);
    return actions;
  }

  function ensureTabs(page) {
    var grid = page.querySelector('ul.grid');
    if (!grid) return null;
    var tabs = document.getElementById('apv-tabs');
    if (tabs) return tabs;
    tabs = document.createElement('div');
    tabs.id = 'apv-tabs';
    [['posts', ICON.grid, 'Posts'], ['reels', ICON.reels, 'Reels'], ['tagged', ICON.tag, 'Tagged']].forEach(function (def) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-tab', def[0]);
      b.setAttribute('aria-label', def[2]);
      b.innerHTML = def[1];
      b.addEventListener('click', function () { selectTab(def[0]); });
      tabs.appendChild(b);
    });
    var section = grid.closest('section') || grid.parentNode;
    if (section && section.parentNode) section.parentNode.insertBefore(tabs, section);
    else page.appendChild(tabs);
    return tabs;
  }

  function ensureEmpty(page) {
    var empty = document.getElementById('apv-empty');
    if (empty) return empty;
    empty = document.createElement('div');
    empty.id = 'apv-empty';
    empty.className = 'apv-empty';
    empty.textContent = 'No tagged posts yet.';
    var grid = page.querySelector('ul.grid');
    var section = grid && grid.closest('section');
    if (section) section.appendChild(empty);
    return empty;
  }

  function applyFilter() {
    var tabs = document.getElementById('apv-tabs');
    if (tabs) {
      tabs.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-tab') === currentTab);
      });
    }
    var page = document.querySelector('main div.pb-6');
    if (!page) return;
    var grid = page.querySelector('ul.grid');
    var empty = document.getElementById('apv-empty');
    if (!grid) return;
    var items = grid.querySelectorAll(':scope > li');
    var shown = 0;
    items.forEach(function (li) {
      var href = (li.querySelector('a[href]') || {}).getAttribute ? li.querySelector('a[href]').getAttribute('href') : '';
      var isReel = /^\/reels\//.test(href || '');
      var show = currentTab === 'posts' ? !isReel : currentTab === 'reels' ? isReel : false;
      li.style.display = show ? '' : 'none';
      if (show) shown += 1;
    });
    if (empty) empty.classList.toggle('on', (currentTab === 'reels' || currentTab === 'tagged') && shown === 0);
    if (currentTab === 'tagged' && empty) {
      if (empty.textContent !== 'No tagged posts yet.') empty.textContent = 'No tagged posts yet.';
      empty.classList.add('on');
    }
  }

  function selectTab(tab) {
    currentTab = tab;
    applyFilter();
  }

  var lastDecorated = 0;

  function decorate() {
    lastDecorated = Date.now();
    injectStyle();
    var on = isProfile();
    document.documentElement.classList.toggle('alix-profile-v2', on);
    if (!on) {
      cleanup();
      return;
    }
    var main = document.querySelector('main');
    if (!main) return;
    var page = main.querySelector('div.pb-6') || main;
    var section = page.querySelector('section');
    if (!section) return;
    var row = section.querySelector(':scope > div');
    if (!row) return;

    buildTopbar(page, section, row);

    var avatar = row.querySelector(':scope > div');
    if (avatar) {
      avatar.classList.add('apv-avatar');
      bindAvatarZoom(avatar);
    }
    var stats = row.querySelector('dl');
    if (stats) stats.classList.add('apv-stats');

    var nameBlock = section.querySelector(':scope > div.mt-4');
    if (nameBlock) {
      var joined = null;
      nameBlock.querySelectorAll('p').forEach(function (p) {
        if (/^Joined\b/.test((p.textContent || '').trim())) joined = p;
      });
      var bio = nameBlock.querySelector('p.whitespace-pre-line');
      if (joined && bio && joined.previousElementSibling !== nameBlock.firstElementChild) {
        nameBlock.insertBefore(joined, bio);
      }
    }

    var isSelf = !!row.querySelector('div.ml-auto');
    // The music row is retired; clean up anything a previous build inserted.
    var oldMusic = document.getElementById('apv-music');
    if (oldMusic) oldMusic.remove();
    var oldSheet = document.getElementById('apv-sheet');
    if (oldSheet) oldSheet.remove();
    if (isSelf) {
      ensureActions(section, nameBlock, true);
    } else {
      var oldActions = document.getElementById('apv-actions');
      if (oldActions) oldActions.remove();
    }

    if (ensureTabs(page)) {
      ensureEmpty(page);
      applyFilter();
    }
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; decorate(); }, 0);
  }

  function routeChanged() {
    // Route updates are synchronous now, so the injected profile chrome must
    // leave in the same task. Waiting for the debounce left it overlapping the
    // next screen (and the reverse delayed the profile header by a frame).
    if (!isProfile()) cleanup();
    schedule();
  }

  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      routeChanged();
      return result;
    };
  });
  window.addEventListener('popstate', routeChanged);
  setInterval(function () {
    if (lastPath !== location.pathname) { lastPath = location.pathname; routeChanged(); }
  }, 500);

  function boot() {
    schedule();
    if ('MutationObserver' in window) {
      observer = new MutationObserver(function () {
        // Decorate as soon as the profile DOM commits instead of waiting for
        // the route timer; the throttle stops the decoration's own mutations
        // from becoming a rebuild loop.
        if (isProfile() && Date.now() - lastDecorated > 200) decorate();
      });
      var main = document.querySelector('main');
      if (main) observer.observe(main, { childList: true, subtree: true });
      else observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
