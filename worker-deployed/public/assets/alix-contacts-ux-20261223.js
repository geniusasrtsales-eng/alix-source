/* ALIX Contacts page: search, phone contact matching, invites, chat launch, privacy. */
(function () {
  'use strict';
  if (window.__alixContactsInit) return;
  window.__alixContactsInit = true;

  var ROOT_ID = 'alix-contacts-page';
  var CACHE_KEY = 'alix.contacts.cache.v1';
  var INVITE_KEY = 'alix.contacts.inviteMessage';
  var COUNTRY_KEY = 'alix.contacts.countryCode';
  var REF_ORIGIN = 'https://alix.alphaandomegacollege.org';
  var DEFAULT_INVITE = 'Join me on ALIX — our private community app. {name}, come find me there!';
  var COUNTRIES = [
    ['254', 'Kenya (+254)'], ['256', 'Uganda (+256)'], ['255', 'Tanzania (+255)'],
    ['250', 'Rwanda (+250)'], ['234', 'Nigeria (+234)'], ['27', 'South Africa (+27)'],
    ['233', 'Ghana (+233)'], ['1', 'United States / Canada (+1)'], ['44', 'United Kingdom (+44)'],
    ['91', 'India (+91)'], ['971', 'UAE (+971)'], ['61', 'Australia (+61)'],
    ['49', 'Germany (+49)'], ['33', 'France (+33)'], ['31', 'Netherlands (+31)'],
    ['39', 'Italy (+39)'], ['34', 'Spain (+34)'], ['55', 'Brazil (+55)'],
    ['86', 'China (+86)'], ['81', 'Japan (+81)'], ['63', 'Philippines (+63)'],
    ['254', 'Other — use +country code']
  ];

  var state = {
    root: null,
    content: null,
    searchInput: null,
    searchTimer: null,
    active: false,
    loaded: false,
    loading: false,
    offline: false,
    error: '',
    meId: '',
    settings: null,
    privacy: { showOnline: 'everyone', showLastSeen: 'everyone' },
    settingsReady: false,
    privacyReady: false,
    conversations: [],
    convByUser: {},
    conversationContacts: [],
    suggestions: [],
    phoneMatches: [],
    inviteContacts: [],
    localContacts: [],
    presence: {},
    presenceTimer: null,
    search: '',
    searchResults: [],
    searchLoading: false,
    searchError: '',
    searchCache: {},
    permission: 'idle',
    permissionNote: '',
    busyOpen: false,
    inviteMessage: DEFAULT_INVITE,
    countryCode: '254',
    referral: { code: '', link: REF_ORIGIN + '/register' },
    sheet: null,
    sheetFocus: null,
    sheetBackground: []
  };

  function h(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }
  function svg(markup, cls) {
    var span = document.createElement('span');
    if (cls) span.className = cls;
    span.innerHTML = markup;
    return span;
  }
  var ICONS = {
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.75" cy="10.75" r="6.25"/><path d="m15.5 15.5 4 4"/></svg>',
    people: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    circle: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
    message: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3 3.4 10.4l6.9 2.7 2.7 6.9L21 3Z"/><path d="m10.3 13.1 5.1-5.1"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.7-.3-3.9-.9L3 21l1.4-5.3A8.5 8.5 0 1 1 21 12Z"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="#1d9bf0" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81C14.67 2.63 13.43 1.75 12 1.75s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34Z"/><path fill="#fff" d="m10.59 15.58-3.09-3.09 1.41-1.41 1.68 1.68 4.56-4.56 1.41 1.41-5.97 5.97Z"/></svg>'
  };
  function verifiedBadge(color) {
    var colors = { blue: '#1D9BF0', gold: '#E8A800', green: '#00A878', violet: '#8B5CF6' };
    var wrap = svg(ICONS.check, 'ac-verified');
    var path = wrap.querySelector('path');
    if (path && color && colors[color]) path.setAttribute('fill', colors[color]);
    return wrap;
  }

  function req(path, options) {
    options = options || {};
    var opts = {
      method: options.method || 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    };
    if (options.body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(options.body);
    }
    return fetch(path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error && data.error.message) || (data && data.error) || 'Request failed');
          err.status = res.status;
          err.code = data && data.error && data.error.code;
          throw err;
        }
        return data;
      });
    });
  }

  function loadLocal(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function saveLocal(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  function guessCountry() {
    var saved = loadLocal(COUNTRY_KEY, '');
    if (saved) return saved;
    var lang = '';
    try { lang = (navigator.languages && navigator.languages[0]) || navigator.language || 'en-KE'; } catch (e) { lang = 'en-KE'; }
    var m = /[-_]([A-Za-z]{2})$/.exec(lang);
    var region = m ? m[1].toUpperCase() : 'KE';
    var map = { US: '1', CA: '1', GB: '44', KE: '254', UG: '256', TZ: '255', RW: '250', NG: '234', ZA: '27', GH: '233', IN: '91', AE: '971', AU: '61', DE: '49', FR: '33', NL: '31', IT: '39', ES: '34', BR: '55', CN: '86', JP: '81', PH: '63' };
    return map[region] || '254';
  }

  function normalizePhone(raw, cc) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return null;
    s = s.replace(/[^\d+]/g, '');
    if (!s) return null;
    if (s.indexOf('+') === 0) {
      s = '+' + s.slice(1).replace(/\D/g, '');
    } else if (s.indexOf('00') === 0) {
      s = '+' + s.slice(2).replace(/\D/g, '');
    } else {
      s = s.replace(/\D/g, '');
      if (!s) return null;
      if (s.charAt(0) === '0') {
        s = '+' + cc + s.slice(1);
      } else if (s.indexOf(cc) === 0 && s.length >= cc.length + 8) {
        s = '+' + s;
      } else {
        s = '+' + cc + s;
      }
    }
    if (!/^\+[1-9]\d{6,14}$/.test(s)) return null;
    // Avoid placeholder / repeated-digit false matches.
    var digits = s.slice(1);
    if (/^(\d)\1+$/.test(digits)) return null;
    return s;
  }

  function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) return Promise.resolve(null);
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }).catch(function () { return null; });
  }

  function hashing(rawContacts) {
    var cc = state.countryCode || '254';
    var seenNumbers = {};
    var contacts = [];
    rawContacts.forEach(function (raw) {
      if (!raw) return;
      var name = '';
      if (Array.isArray(raw.name)) name = raw.name.filter(Boolean).join(' ').trim();
      else if (typeof raw.name === 'string') name = raw.name.trim();
      var phones = [];
      if (Array.isArray(raw.phones)) phones = raw.phones;
      else if (Array.isArray(raw.tel)) phones = raw.tel;
      else if (typeof raw.phone === 'string') phones = [raw.phone];
      var normalized = [];
      phones.forEach(function (p) {
        var e164 = normalizePhone(p && typeof p === 'object' ? (p.value || p.number || '') : p, cc);
        if (!e164) return;
        if (seenNumbers[e164]) return;
        seenNumbers[e164] = 1;
        normalized.push(e164);
      });
      if (!normalized.length) return;
      var display = name || normalized[0];
      contacts.push({ name: display, numbers: normalized, hashes: [] });
    });
    // Hash all unique numbers in one pass; cached per E.164.
    var allNumbers = [];
    var seenHash = {};
    contacts.forEach(function (c) { c.numbers.forEach(function (n) { if (!seenHash[n]) { seenHash[n] = 1; allNumbers.push(n); } }); });
    return Promise.all(allNumbers.map(function (n) {
      return sha256Hex('alix-phone-v1:' + n).then(function (hash) { return { number: n, hash: hash }; });
    })).then(function (pairs) {
      var map = {};
      pairs.forEach(function (p) { if (p.hash) map[p.number] = p.hash; });
      contacts.forEach(function (c) {
        c.hashes = c.numbers.map(function (n) { return map[n]; }).filter(Boolean);
      });
      return contacts.filter(function (c) { return c.hashes.length > 0; });
    });
  }

  function formatLastSeen(iso) {
    var then = new Date(iso).getTime();
    if (!then) return '';
    var diff = Math.max(0, Date.now() - then);
    if (diff < 60000) return 'Last seen just now';
    var mins = Math.floor(diff / 60000);
    if (mins < 60) return 'Last seen ' + mins + (mins === 1 ? ' minute ago' : ' minutes ago');
    var d = new Date(then);
    var now = new Date();
    var yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    var clock = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (d.toDateString() === now.toDateString()) return 'Last seen today at ' + clock;
    if (d.toDateString() === yest.toDateString()) return 'Last seen yesterday at ' + clock;
    return 'Last seen ' + d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }

  function presenceLine(userId) {
    var p = state.presence && state.presence[userId];
    if (!p) return '';
    if (p.online) return 'Online';
    if (p.lastSeenAt) return formatLastSeen(p.lastSeenAt);
    return '';
  }

  function getInviteLink() {
    if (state.referral && state.referral.link) return state.referral.link;
    return REF_ORIGIN + '/register';
  }
  function inviteText(name) {
    var msg = String(state.inviteMessage || DEFAULT_INVITE);
    msg = msg.replace(/\{name\}/g, name || 'there');
    return msg + '\n' + getInviteLink();
  }
  function shareInvite(name) {
    var text = inviteText(name);
    var url = getInviteLink();
    var payload = { title: 'Join ALIX', text: text, url: '' };
    // Avoid duplicating the URL: inviteText already includes it.
    if (window.AlixApp && typeof window.AlixApp.shareText === 'function') {
      try { window.AlixApp.shareText(text); toastMsg('Opening share menu…'); return; } catch (e) {}
    }
    if (navigator.share) {
      navigator.share({ title: 'Join ALIX', text: text }).then(function () {}).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (window.AlixLinks && window.AlixLinks.copyText) window.AlixLinks.copyText(text).then(function () { toastMsg('Invite copied'); });
      });
      return;
    }
    if (window.AlixLinks && window.AlixLinks.copyText) {
      window.AlixLinks.copyText(text).then(function () { toastMsg('Invite copied'); });
    } else {
      toastMsg('Copy this link: ' + url);
    }
  }

  function toastMsg(message) {
    var root = state.root;
    if (!root) return;
    var old = root.querySelector('.ac-toast');
    if (old) old.remove();
    var t = h('div', 'ac-toast', message);
    root.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2800);
  }

  function saveCache() {
    try {
      var payload = {
        savedAt: Date.now(),
        alixContacts: state.phoneMatches.concat(state.conversationContacts).map(function (c) {
          return { user: c.user, localName: '', source: c.source || '' };
        }),
        suggestions: state.suggestions,
        referral: state.referral
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }
  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      return d && typeof d === 'object' ? d : null;
    } catch (e) { return null; }
  }

  function allAlixContacts() {
    var seen = {};
    var out = [];
    function add(item) {
      if (!item || !item.user || !item.user.id) return;
      if (seen[item.user.id]) return;
      seen[item.user.id] = 1;
      out.push(item);
    }
    state.phoneMatches.forEach(add);
    state.conversationContacts.forEach(add);
    return out;
  }

  function matchesQuery(item, q) {
    if (!q) return true;
    var u = item.user || {};
    var hay = [u.fullName, u.username, item.localName, u.full_name].filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function userDisplayName(user) {
    return (user && (user.fullName || user.full_name || user.username)) || 'ALIX user';
  }

  function avatarNode(user, size) {
    var name = userDisplayName(user);
    var box;
    if (user && user.avatarUrl) {
      box = document.createElement('img');
      box.src = user.avatarUrl;
      box.alt = '';
      box.loading = 'lazy';
      box.className = 'ac-avatar';
      box.style.width = size + 'px';
      box.style.height = size + 'px';
      box.addEventListener('error', function () {
        var ph = h('span', 'ac-avatar ac-avatar-ph', initials(name));
        ph.style.width = size + 'px'; ph.style.height = size + 'px';
        if (box.parentNode) box.parentNode.replaceChild(ph, box);
      });
    } else {
      box = h('span', 'ac-avatar ac-avatar-ph', initials(name));
      box.style.width = size + 'px';
      box.style.height = size + 'px';
    }
    return box;
  }
  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join('') || '?';
  }

  function openChat(user) {
    if (!user || !user.id || state.busyOpen) return;
    var existing = state.convByUser[user.id];
    if (existing) { go('/messages/' + existing); return; }
    state.busyOpen = true;
    var openedFrom = location.href;
    req('/api/conversations', { method: 'POST', body: { userId: user.id } }).then(function (data) {
      var cid = data && (data.id || (data.conversation && data.conversation.id));
      if (!cid) throw new Error('Could not open conversation');
      state.convByUser[user.id] = cid;
      state.busyOpen = false;
      if (location.href === openedFrom) go('/messages/' + cid);
    }).catch(function (err) {
      state.busyOpen = false;
      toastMsg(err && err.message ? err.message : 'Could not open conversation');
    });
  }
  function go(path) {
    if (!path) return;
    if (window.AlixNav) { window.AlixNav(path); return; }
    location.href = path;
  }

  function baseDataLoaded(results) {
    var session = results[0];
    var settingsRes = results[1];
    var privacyRes = results[2];
    var convRes = results[3];
    var suggRes = results[4];
    var refRes = results[5];
    var me = session && session.user ? session.user : session;
    if (me && me.id) state.meId = me.id;
    state.settingsReady = !!settingsRes;
    state.privacyReady = !!(privacyRes && privacyRes.privacy);
    if (state.settingsReady) state.settings = settingsRes;
    if (state.privacyReady) state.privacy = privacyRes.privacy;
    if (refRes && refRes.code) state.referral = { code: refRes.code, link: REF_ORIGIN + '/signup/' + encodeURIComponent(refRes.code) };
    var items = (convRes && convRes.items) || [];
    state.conversations = items;
    state.convByUser = {};
    state.conversationContacts = [];
    items.forEach(function (item) {
      if (!item || item.isGroup) return;
      (item.participants || []).forEach(function (p) {
        if (!p || !p.id || p.id === state.meId) return;
        if (!state.convByUser[p.id]) state.convByUser[p.id] = item.id;
        state.conversationContacts.push({ user: p, source: 'conversation' });
      });
    });
    state.suggestions = (suggRes && suggRes.items) || [];
    state.loaded = true;
    state.offline = false;
    state.error = '';
    saveCache();
  }

  function loadBase() {
    state.loading = true;
    state.error = '';
    render();
    var all = [
      req('/api/auth/session').catch(function () { return null; }),
      req('/api/contacts/settings').catch(function () { return null; }),
      req('/api/settings/privacy').catch(function () { return null; }),
      req('/api/conversations').catch(function () { return null; }),
      req('/api/search/suggestions').catch(function () { return null; }),
      req('/api/referrals').catch(function () { return null; })
    ];
    return Promise.all(all).then(function (results) {
      state.loading = false;
      var cache = readCache();
      state.settingsReady = !!results[1];
      state.privacyReady = !!(results[2] && results[2].privacy);
      // Not signed in: hide the overlay so the app's login redirect is visible.
      if (!results[0] && !cache) {
        state.active = false;
        state.root.hidden = true;
        document.documentElement.classList.remove('alix-contacts-open');
        stopPresenceTimer();
        return;
      }
      var anyOk = results.some(function (r) { return r !== null; });
      if (!anyOk) {
        if (cache) {
          state.offline = true;
          state.referral = cache.referral || state.referral;
          state.suggestions = cache.suggestions || [];
          state.conversationContacts = (cache.alixContacts || []).filter(function (c) { return c.source === 'conversation'; });
          state.phoneMatches = (cache.alixContacts || []).filter(function (c) { return c.source !== 'conversation'; });
          state.loaded = true;
        } else {
          state.error = 'Could not load contacts. Check your connection and try again.';
        }
        render();
        return;
      }
      baseDataLoaded(results);
      render();
      refreshPresence();
    }).catch(function () {
      state.loading = false;
      state.error = 'Could not load contacts. Check your connection and try again.';
      render();
    });
  }

  function refreshPresence() {
    var contacts = allAlixContacts();
    var ids = [];
    contacts.forEach(function (c) { if (c.user && c.user.id && ids.indexOf(c.user.id) === -1) ids.push(c.user.id); });
    if (!ids.length) return;
    req('/api/presence?user_ids=' + encodeURIComponent(ids.slice(0, 100).join(','))).then(function (data) {
      state.presence = (data && data.users) || {};
      if (state.active) render();
    }).catch(function () {});
  }

  /* ------------------------------------------------------------- contacts permission */
  function hasBridge() {
    return !!(window.AlixContactsBridge && typeof window.AlixContactsBridge.requestContacts === 'function');
  }
  function hasPicker() {
    return !!(navigator.contacts && typeof navigator.contacts.select === 'function');
  }

  function requestContacts() {
    if (!state.settingsReady) {
      toastMsg('Contact settings are unavailable. Try Refresh.');
      return;
    }
    if (!state.settings || !state.settings.contactDiscoveryEnabled) {
      toastMsg('Contact discovery is turned off');
      openPrivacySheet();
      return;
    }
    if (hasBridge()) {
      state.permission = 'requesting';
      state.permissionNote = '';
      render();
      var done = false;
      window.AlixContactsCallback = function (payload) {
        if (done) return;
        done = true;
        var data = payload;
        if (typeof payload === 'string') {
          try { data = JSON.parse(payload); } catch (e) { data = null; }
        }
        if (!data || data.ok === false || data.error) {
          state.permission = (data && data.error === 'denied') ? 'denied' : 'error';
          state.permissionNote = state.permission === 'denied'
            ? 'Contacts permission was denied. Allow it in Android settings, then try again.'
            : 'Could not read contacts. Try again.';
          render();
          return;
        }
        handleRawContacts(data.contacts || []);
      };
      try {
        window.AlixContactsBridge.requestContacts();
      } catch (e) {
        state.permission = 'error';
        state.permissionNote = 'Could not open contacts.';
        render();
        return;
      }
      setTimeout(function () {
        if (done) return;
        done = true;
        if (state.permission === 'requesting') {
          state.permission = 'error';
          state.permissionNote = 'Contacts access timed out. Try again.';
          render();
        }
      }, 25000);
      return;
    }
    if (hasPicker()) {
      state.permission = 'requesting';
      state.permissionNote = '';
      render();
      navigator.contacts.select(['name', 'tel'], { multiple: true }).then(function (rows) {
        handleRawContacts(rows || []);
      }).catch(function (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError' || /denied|permission|user gesture/i.test(String(err.message || '')))) {
          state.permission = 'denied';
          state.permissionNote = 'Contacts permission was denied. Allow it to find friends on ALIX.';
        } else if (err && err.name === 'AbortError') {
          state.permission = 'idle';
          state.permissionNote = 'Contact selection was cancelled.';
        } else {
          state.permission = 'error';
          state.permissionNote = 'Could not read contacts on this device.';
        }
        render();
      });
      return;
    }
    state.permission = 'unsupported';
    state.permissionNote = 'Contact sync works in the ALIX Android app and supported mobile browsers.';
    render();
  }

  function handleRawContacts(rawContacts) {
    state.permission = 'granted';
    state.permissionNote = '';
    hashing(rawContacts || []).then(function (contacts) {
      state.localContacts = contacts;
      if (!contacts.length) {
        state.phoneMatches = [];
        state.inviteContacts = [];
        state.permissionNote = 'No usable phone numbers were found in your contacts.';
        render();
        return;
      }
      matchContacts(contacts);
    }).catch(function () {
      state.permission = 'error';
      state.permissionNote = 'Could not prepare contacts for matching.';
      render();
    });
  }

  function matchContacts(contacts) {
    var hashes = [];
    var seen = {};
    contacts.forEach(function (c) {
      (c.hashes || []).forEach(function (hash) {
        if (hash && !seen[hash]) { seen[hash] = 1; hashes.push(hash); }
      });
    });
    if (!hashes.length) { render(); return; }
    if (hashes.length > 2000) hashes = hashes.slice(0, 2000);
    state.permissionNote = 'Checking which contacts are on ALIX…';
    render();
    req('/api/contacts/match', { method: 'POST', body: { hashes: hashes } }).then(function (data) {
      var hashToUser = {};
      var matchedUsers = {};
      var matches = (data && data.matches) || [];
      matches.forEach(function (m) {
        if (!m || !m.hash || !m.user) return;
        hashToUser[m.hash] = m.user;
        matchedUsers[m.user.id] = m.user;
      });
      var matched = [];
      var seenUsers = {};
      var invites = [];
      contacts.forEach(function (c) {
        var users = [];
        (c.hashes || []).forEach(function (hash) {
          var u = hashToUser[hash];
          if (u && !users.some(function (x) { return x.id === u.id; })) users.push(u);
        });
        if (users.length) {
          users.forEach(function (u) {
            if (seenUsers[u.id]) return;
            seenUsers[u.id] = 1;
            matched.push({ user: u, localName: c.name, source: 'phone' });
          });
        } else {
          invites.push({ name: c.name, phone: (c.numbers && c.numbers[0]) || '' });
        }
      });
      state.phoneMatches = matched;
      state.inviteContacts = invites;
      state.permissionNote = '';
      render();
      refreshPresence();
    }).catch(function (err) {
      if (err && (err.code === 'discovery_disabled' || err.status === 403)) {
        state.permissionNote = 'Contact discovery is turned off. Turn it on in Privacy to find friends.';
        if (state.settings) state.settings.contactDiscoveryEnabled = false;
        state.inviteContacts = [];
      } else {
        state.permissionNote = 'Could not check contact matches right now. Try Refresh.';
      }
      render();
    });
  }

  function refreshAll() {
    if (!state.settings) { loadBase(); return; }
    loadBase().then(function () {
      if (state.permission === 'granted' && (hasBridge() || hasPicker())) {
        // Re-read contacts only after a user gesture (this click).
        requestContacts();
      } else {
        toastMsg('Contacts refreshed');
      }
    });
  }

  /* ------------------------------------------------------------- directory search */
  function runSearch(q) {
    var key = q.toLowerCase();
    var cached = state.searchCache[key];
    if (cached && Date.now() - cached.ts < 2 * 60 * 1000) {
      state.searchResults = cached.items;
      state.searchLoading = false;
      state.searchError = '';
      render();
      return;
    }
    state.searchLoading = true;
    render();
    req('/api/people?query=' + encodeURIComponent(q) + '&limit=20').then(function (data) {
      var items = (data && data.items) || [];
      state.searchCache[key] = { ts: Date.now(), items: items };
      if (state.search.trim().toLowerCase() === key) {
        state.searchResults = items;
        state.searchLoading = false;
        state.searchError = '';
        render();
      }
    }).catch(function () {
      if (state.search.trim().toLowerCase() === key) {
        state.searchResults = [];
        state.searchLoading = false;
        state.searchError = 'Could not search ALIX right now. Check your connection and try again.';
        render();
      }
    });
  }

  /* ------------------------------------------------------------- rendering */
  function sectionTitle(text, sub) {
    var wrap = h('div', 'ac-section-head');
    wrap.appendChild(h('h2', 'ac-section-title', text));
    if (sub) wrap.appendChild(h('p', 'ac-section-sub', sub));
    return wrap;
  }

  function contactRow(item, opts) {
    opts = opts || {};
    var user = item.user || item;
    var row = h('button', 'ac-row');
    row.type = 'button';
    row.setAttribute('aria-label', 'Message ' + userDisplayName(user));
    row.appendChild(avatarNode(user, 44));
    var main = h('span', 'ac-row-main');
    var nameLine = h('span', 'ac-row-name');
    nameLine.appendChild(h('span', 'ac-row-name-text', userDisplayName(user)));
    if (user.isVerified) nameLine.appendChild(verifiedBadge(user.badgeColor));
    main.appendChild(nameLine);
    main.appendChild(h('span', 'ac-row-user', '@' + (user.username || '')));
    if (item.localName && item.source === 'phone' && String(item.localName).toLowerCase() !== userDisplayName(user).toLowerCase()) {
      main.appendChild(h('span', 'ac-row-local', 'Saved as ' + item.localName));
    }
    var status = presenceLine(user.id);
    if (status) {
      var st = h('span', 'ac-row-status' + (status === 'Online' ? ' is-online' : ''), status);
      if (status === 'Online') {
        var dot = h('span', 'ac-online-dot');
        st.insertBefore(dot, st.firstChild);
      }
      main.appendChild(st);
    }
    row.appendChild(main);
    row.appendChild(svg(ICONS.chat, 'ac-row-action'));
    row.addEventListener('click', function () { openChat(user); });
    return row;
  }

  function renderAlphabeticalList(container, items) {
    var sorted = items.slice().sort(function (a, b) {
      var an = userDisplayName(a.user).toLowerCase();
      var bn = userDisplayName(b.user).toLowerCase();
      return an.localeCompare(bn);
    });
    var currentLetter = '';
    var group = null;
    sorted.forEach(function (item) {
      var name = userDisplayName(item.user);
      var letter = (name.charAt(0) || '#').toUpperCase();
      if (!/[A-Z]/.test(letter)) letter = '#';
      if (letter !== currentLetter) {
        currentLetter = letter;
        group = h('div', 'ac-letter-group');
        group.appendChild(h('div', 'ac-letter', letter));
        container.appendChild(group);
      }
      group.appendChild(contactRow(item));
    });
  }

  function privacyChip(label, value, onClick) {
    var b = h('button', 'ac-chip');
    b.type = 'button';
    b.appendChild(h('span', 'ac-chip-label', label));
    b.appendChild(h('span', 'ac-chip-value', value));
    b.addEventListener('click', onClick);
    return b;
  }

  function renderSyncCard(container) {
    if (!state.settingsReady || !state.settings) return;
    if (!state.settings.contactDiscoveryEnabled) {
      var off = h('div', 'ac-card ac-sync-card');
      off.appendChild(svg(ICONS.phone, 'ac-card-icon'));
      var offBody = h('div', 'ac-card-body');
      offBody.appendChild(h('strong', null, 'Contact discovery is off'));
      offBody.appendChild(h('p', null, 'Turn it on in Privacy to find friends from your phone contacts.'));
      off.appendChild(offBody);
      var onBtn = h('button', 'ac-btn ac-btn-primary', 'Turn on');
      onBtn.type = 'button';
      onBtn.addEventListener('click', function () { openPrivacySheet(); });
      off.appendChild(onBtn);
      container.appendChild(off);
      return;
    }
    if (state.permission === 'granted' && state.localContacts.length) {
      var synced = h('div', 'ac-card ac-sync-card is-done');
      synced.appendChild(svg(ICONS.phone, 'ac-card-icon'));
      var syncedBody = h('div', 'ac-card-body');
      syncedBody.appendChild(h('strong', null, 'Phone contacts synced'));
      syncedBody.appendChild(h('p', null, state.phoneMatches.length
        ? state.phoneMatches.length + ' contact' + (state.phoneMatches.length === 1 ? '' : 's') + ' already on ALIX.'
        : 'No contacts matched on ALIX yet. You can invite them below.'));
      synced.appendChild(syncedBody);
      var refreshBtn = h('button', 'ac-btn', 'Refresh');
      refreshBtn.type = 'button';
      refreshBtn.addEventListener('click', refreshAll);
      synced.appendChild(refreshBtn);
      container.appendChild(synced);
      if (state.permissionNote) container.appendChild(h('p', 'ac-note', state.permissionNote));
      return;
    }
    var card = h('div', 'ac-card ac-sync-card');
    card.appendChild(svg(ICONS.phone, 'ac-card-icon'));
    var body = h('div', 'ac-card-body');
    body.appendChild(h('strong', null, 'Find friends on ALIX'));
    if (hasBridge() || hasPicker()) {
      body.appendChild(h('p', null, 'Allow ALIX to check which of your phone contacts are already here. Only scrambled phone numbers are matched on the server. Your address book is never uploaded and phone numbers are never shown to other users.'));
      var countryRow = h('label', 'ac-country-row');
      countryRow.appendChild(h('span', null, 'Your country'));
      var select = h('select', 'ac-select');
      var cc = state.countryCode || '254';
      COUNTRIES.forEach(function (pair) {
        var opt = document.createElement('option');
        opt.value = pair[0];
        opt.textContent = pair[1];
        if (pair[0] === cc) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', function () {
        state.countryCode = select.value;
        saveLocal(COUNTRY_KEY, state.countryCode);
      });
      countryRow.appendChild(select);
      body.appendChild(countryRow);
    } else {
      body.appendChild(h('p', null, 'Contact sync works in the ALIX Android app and supported mobile browsers. You can still search people and share an invite link below.'));
    }
    card.appendChild(body);
    if (hasBridge() || hasPicker()) {
      var actions = h('div', 'ac-card-actions');
      var btn = h('button', 'ac-btn ac-btn-primary', state.permission === 'requesting' ? 'Opening contacts…' : (state.permission === 'denied' || state.permission === 'error' ? 'Try again' : 'Allow contacts'));
      btn.type = 'button';
      btn.disabled = state.permission === 'requesting';
      btn.addEventListener('click', requestContacts);
      actions.appendChild(btn);
      card.appendChild(actions);
    }
    container.appendChild(card);
    if (state.permissionNote) container.appendChild(h('p', 'ac-note', state.permissionNote));
  }

  function renderQuickActions(container) {
    var grid = h('div', 'ac-quick');
    function quick(icon, title, sub, path) {
      var b = h('button', 'ac-quick-btn');
      b.type = 'button';
      b.appendChild(svg(icon, 'ac-quick-icon'));
      var text = h('span', 'ac-quick-text');
      text.appendChild(h('strong', null, title));
      text.appendChild(h('span', null, sub));
      b.appendChild(text);
      b.addEventListener('click', function () { go(path); });
      grid.appendChild(b);
    }
    quick(ICONS.people, 'Profile discovery', 'Find people by username', '/search');
    quick(ICONS.circle, 'New Circle', 'Start a Circle', '/circles');
    quick(ICONS.message, 'Messages', 'Open your chats', '/messages');
    container.appendChild(grid);
  }

  function renderInviteSection(container) {
    var wrap = h('section', 'ac-section');
    wrap.appendChild(sectionTitle('Invite to ALIX', 'Share an invitation link. Invitations are never sent automatically.'));
    var msgLabel = h('label', 'ac-invite-msg-label', 'Invitation message');
    var msgInput = h('input', 'ac-input');
    msgInput.type = 'text';
    msgInput.value = state.inviteMessage;
    msgInput.placeholder = DEFAULT_INVITE;
    msgInput.setAttribute('aria-label', 'Invitation message');
    msgInput.addEventListener('input', function () {
      state.inviteMessage = msgInput.value || DEFAULT_INVITE;
      saveLocal(INVITE_KEY, state.inviteMessage);
    });
    msgLabel.appendChild(msgInput);
    wrap.appendChild(msgLabel);
    wrap.appendChild(h('p', 'ac-invite-hint', 'Use {name} to insert the person’s name. The invite link is added automatically.'));

    if (state.inviteContacts.length) {
      var list = h('div', 'ac-invite-list');
      state.inviteContacts.forEach(function (contact) {
        var row = h('div', 'ac-invite-row');
        row.appendChild(h('span', 'ac-avatar ac-avatar-ph', initials(contact.name)));
        var info = h('span', 'ac-invite-info');
        info.appendChild(h('strong', null, contact.name));
        if (contact.phone) info.appendChild(h('span', 'ac-invite-phone', contact.phone));
        row.appendChild(info);
        var btn = h('button', 'ac-btn ac-btn-invite', 'Invite');
        btn.type = 'button';
        btn.addEventListener('click', function () { shareInvite(contact.name); });
        row.appendChild(btn);
        list.appendChild(row);
      });
      wrap.appendChild(list);
    }

    var generic = h('div', 'ac-invite-generic');
    if (!state.inviteContacts.length) {
      generic.appendChild(h('p', 'ac-note', state.localContacts.length ? 'All matched contacts are already on ALIX.' : 'Invite friends who are not on ALIX yet.'));
    }
    var shareBtn = h('button', 'ac-btn ac-btn-primary');
    shareBtn.type = 'button';
    shareBtn.appendChild(svg(ICONS.share, 'ac-btn-icon'));
    shareBtn.appendChild(h('span', null, 'Share invite link'));
    shareBtn.addEventListener('click', function () { shareInvite(''); });
    generic.appendChild(shareBtn);
    var copyBtn = h('button', 'ac-btn', 'Copy link');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      var text = inviteText('');
      if (window.AlixLinks && window.AlixLinks.copyText) window.AlixLinks.copyText(text).then(function () { toastMsg('Invite copied'); });
    });
    generic.appendChild(copyBtn);
    wrap.appendChild(generic);
    container.appendChild(wrap);
  }

  function renderSearch(container) {
    var q = state.search.trim().toLowerCase();
    var contacts = allAlixContacts();
    var localMatched = contacts.filter(function (c) { return matchesQuery(c, q); });
    var directory = state.searchResults || [];
    var seen = {};
    var grouped = [];
    localMatched.forEach(function (c) { seen[c.user.id] = 1; grouped.push(c); });
    directory.forEach(function (u) {
      if (!u || !u.id || seen[u.id] || u.id === state.meId) return;
      seen[u.id] = 1;
      grouped.push({ user: u, source: 'directory' });
    });
    var inviteMatches = state.inviteContacts.filter(function (c) { return String(c.name || '').toLowerCase().indexOf(q) !== -1; });
    if (state.searchLoading && !grouped.length) {
      container.appendChild(h('p', 'ac-empty', 'Searching…'));
    }
    if (grouped.length) {
      var sec = h('section', 'ac-section');
      sec.appendChild(sectionTitle('Search results', grouped.length + ' found'));
      renderAlphabeticalList(sec, grouped);
      container.appendChild(sec);
    }
    if (inviteMatches.length) {
      var inv = h('section', 'ac-section');
      inv.appendChild(sectionTitle('Phone contacts', 'Not on ALIX yet'));
      inviteMatches.forEach(function (contact) {
        var row = h('div', 'ac-invite-row');
        row.appendChild(h('span', 'ac-avatar ac-avatar-ph', initials(contact.name)));
        var info = h('span', 'ac-invite-info');
        info.appendChild(h('strong', null, contact.name));
        if (contact.phone) info.appendChild(h('span', 'ac-invite-phone', contact.phone));
        row.appendChild(info);
        var btn = h('button', 'ac-btn ac-btn-invite', 'Invite');
        btn.type = 'button';
        btn.addEventListener('click', function () { shareInvite(contact.name); });
        row.appendChild(btn);
        inv.appendChild(row);
      });
      container.appendChild(inv);
    }
    if (state.searchError) {
      var searchError = h('div', 'ac-banner ac-banner-error');
      searchError.setAttribute('role', 'status');
      searchError.appendChild(h('span', null, state.searchError));
      var retrySearch = h('button', 'ac-btn ac-btn-small', 'Retry search');
      retrySearch.type = 'button';
      retrySearch.addEventListener('click', function () { state.searchError = ''; runSearch(state.search.trim()); });
      searchError.appendChild(retrySearch);
      container.appendChild(searchError);
    }
    if (!grouped.length && !inviteMatches.length && !state.searchLoading && !state.searchError) {
      var empty = h('div', 'ac-empty-state');
      empty.appendChild(h('strong', null, q.length < 2 ? 'Type at least 2 characters to search ALIX' : 'No results for “' + state.search.trim() + '”'));
      empty.appendChild(h('p', null, q.length < 2 ? 'You can also search your contacts by name.' : 'Check the spelling, try a username, or invite them to ALIX.'));
      if (state.suggestions.length) {
        empty.appendChild(h('p', 'ac-empty-sub', 'People you may know'));
        state.suggestions.slice(0, 4).forEach(function (u) {
          if (!u || !u.id || seen[u.id]) return;
          seen[u.id] = 1;
          var row = contactRow({ user: u, source: 'suggestion' });
          row.className += ' ac-row-suggestion';
          empty.appendChild(row);
        });
      }
      container.appendChild(empty);
    }
  }

  function render() {
    var content = state.content;
    if (!content) return;
    clear(content);
    if (state.loading && !state.loaded) {
      content.appendChild(h('p', 'ac-empty', 'Loading contacts…'));
      return;
    }
    if (state.offline) {
      content.appendChild(h('div', 'ac-banner ac-banner-offline', 'You are offline. Showing saved contacts; some details may be out of date.'));
    }
    if (state.error) {
      var err = h('div', 'ac-banner ac-banner-error');
      err.appendChild(h('span', null, state.error));
      var retry = h('button', 'ac-btn ac-btn-small', 'Retry');
      retry.type = 'button';
      retry.addEventListener('click', loadBase);
      err.appendChild(retry);
      content.appendChild(err);
    }
    if (!state.loaded && !state.error) return;

    var q = state.search.trim();
    if (q) {
      renderSearch(content);
      return;
    }

    var phoneCard = h('div', 'ac-card ac-number-card');
    phoneCard.appendChild(svg(ICONS.phone, 'ac-card-icon'));
    var numberText = h('div', 'ac-card-body');
    numberText.appendChild(h('strong', null, 'Your phone number'));
    numberText.appendChild(h('p', null, !state.settingsReady
      ? 'Phone settings are unavailable. Refresh to try again.' : state.settings?.hasPhone
      ? 'Saved number ending in ' + (state.settings.phoneLast4 || '••••')
      : 'Add a number to help contacts find you. It is never shown on your profile.'));
    phoneCard.appendChild(numberText);
    var editPhone = h('button', 'ac-btn ac-btn-primary ac-card-actions', !state.settingsReady ? 'Refresh' : state.settings?.hasPhone ? 'Edit number' : 'Add number');
    editPhone.type = 'button';
    editPhone.addEventListener('click', function () { if (state.settingsReady) openPrivacySheet(true); else loadBase(); });
    phoneCard.appendChild(editPhone);
    content.appendChild(phoneCard);
    renderSyncCard(content);
    renderQuickActions(content);

    var contacts = allAlixContacts();
    var section = h('section', 'ac-section');
    if (contacts.length) {
      section.appendChild(sectionTitle('Contacts on ALIX', contacts.length + ' contact' + (contacts.length === 1 ? '' : 's')));
      renderAlphabeticalList(section, contacts);
    } else {
      section.appendChild(sectionTitle('Contacts on ALIX', 'Connect your phone contacts or start a chat to add people.'));
      if (state.suggestions.length) {
        var sug = h('div', 'ac-letter-group');
        sug.appendChild(h('div', 'ac-letter', 'Suggested'));
        state.suggestions.slice(0, 8).forEach(function (u) {
          if (!u || !u.id || u.id === state.meId) return;
          sug.appendChild(contactRow({ user: u, source: 'suggestion' }));
        });
        section.appendChild(sug);
      } else {
        section.appendChild(h('p', 'ac-empty', 'No contacts yet. Find people with Profile discovery above.'));
      }
    }
    content.appendChild(section);

    if (contacts.length && state.suggestions.length) {
      var extras = state.suggestions.filter(function (u) {
        if (!u || !u.id || u.id === state.meId) return false;
        return !contacts.some(function (c) { return c.user.id === u.id; });
      }).slice(0, 5);
      if (extras.length) {
        var extraSec = h('section', 'ac-section');
        extraSec.appendChild(sectionTitle('People you may know', 'Suggested on ALIX'));
        renderAlphabeticalList(extraSec, extras.map(function (u) { return { user: u, source: 'suggestion' }; }));
        content.appendChild(extraSec);
      }
    }

    renderInviteSection(content);

    var privacyLink = h('button', 'ac-privacy-link');
    privacyLink.type = 'button';
    privacyLink.appendChild(svg(ICONS.shield, 'ac-privacy-link-icon'));
    privacyLink.appendChild(h('span', null, 'Contact privacy settings'));
    privacyLink.addEventListener('click', function () { openPrivacySheet(); });
    content.appendChild(privacyLink);
  }

  /* ------------------------------------------------------------- privacy sheet */
  function closeSheet(restoreFocus) {
    if (!state.sheet) return;
    if (state.sheet && state.sheet.parentNode) state.sheet.parentNode.removeChild(state.sheet);
    state.sheet = null;
    state.sheetBackground.forEach(function (entry) { entry.node.inert = entry.value; });
    state.sheetBackground = [];
    if (restoreFocus !== false && state.active) {
      var target = state.sheetFocus && state.sheetFocus.isConnected ? state.sheetFocus : state.root.querySelector('.ac-header [aria-label="Contact privacy settings"]');
      if (target) target.focus({ preventScroll: true });
    }
    state.sheetFocus = null;
  }

  function saveContactSettings(patch) {
    return req('/api/contacts/settings', { method: 'PATCH', body: patch }).then(function (data) {
      state.settings = data;
      return data;
    }).catch(function (err) {
      toastMsg(err && err.message ? err.message : 'Could not save that setting');
      throw err;
    });
  }
  function savePrivacy(patch) {
    return req('/api/settings/privacy', { method: 'PATCH', body: patch }).then(function () {
      if (patch.showOnline) state.privacy.showOnline = patch.showOnline;
      if (patch.showLastSeen) state.privacy.showLastSeen = patch.showLastSeen;
    }).catch(function (err) {
      toastMsg(err && err.message ? err.message : 'Could not save that setting');
      throw err;
    });
  }

  function selectControl(label, value, options, onChange) {
    var wrap = h('label', 'ac-sheet-row ac-sheet-select');
    var textWrap = h('span', 'ac-sheet-row-text');
    textWrap.appendChild(h('strong', null, label));
    wrap.appendChild(textWrap);
    var sel = h('select', 'ac-select');
    options.forEach(function (pair) {
      var opt = document.createElement('option');
      opt.value = pair[0];
      opt.textContent = pair[1];
      if (pair[0] === value) opt.selected = true;
      sel.appendChild(opt);
    });
    var savedValue = value;
    sel.addEventListener('change', function () {
      var nextValue = sel.value;
      sel.disabled = true;
      Promise.resolve().then(function () { return onChange(nextValue); }).then(function () {
        savedValue = nextValue;
      }).catch(function () {
        sel.value = savedValue;
      }).finally(function () { sel.disabled = false; });
    });
    wrap.appendChild(sel);
    return wrap;
  }

  function toggleControl(label, sub, checked, onChange) {
    var row = h('div', 'ac-sheet-row');
    var textWrap = h('span', 'ac-sheet-row-text');
    textWrap.appendChild(h('strong', null, label));
    if (sub) textWrap.appendChild(h('span', 'ac-sheet-sub', sub));
    row.appendChild(textWrap);
    var btn = h('button', 'ac-switch' + (checked ? ' is-on' : ''));
    btn.type = 'button';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.appendChild(h('span', 'ac-switch-knob'));
    btn.addEventListener('click', function () { onChange(!checked); });
    row.appendChild(btn);
    return row;
  }

  function openPrivacySheet(focusPhone = false) {
    if (!state.active) return;
    var returnFocus = state.sheet ? state.sheetFocus : document.activeElement;
    closeSheet(false);
    state.sheetFocus = returnFocus;
    var overlay = h('div', 'ac-sheet-overlay');
    var sheet = h('div', 'ac-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'Contact privacy settings');
    var head = h('div', 'ac-sheet-head');
    head.appendChild(h('h3', null, 'Contact privacy'));
    var close = h('button', 'ac-icon-btn');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close privacy settings');
    close.appendChild(svg(ICONS.close));
    close.addEventListener('click', closeSheet);
    head.appendChild(close);
    sheet.appendChild(head);
    var body = h('div', 'ac-sheet-body');

    function mountSheet(initialFocus) {
      sheet.appendChild(body);
      overlay.appendChild(sheet);
      state.sheetBackground = Array.from(state.root.children).map(function (node) {
        var entry = { node: node, value: node.inert };
        node.inert = true;
        return entry;
      });
      state.root.appendChild(overlay);
      state.sheet = overlay;
      overlay.addEventListener('click', function (ev) { if (ev.target === overlay) closeSheet(); });
      sheet.addEventListener('keydown', function (event) {
        if (event.defaultPrevented) return;
        if (event.key === 'Escape') { event.preventDefault(); closeSheet(); return; }
        if (event.key !== 'Tab') return;
        var items = Array.from(sheet.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')).filter(function (item) {
          return !item.disabled && item.tabIndex >= 0 && item.getClientRects().length;
        });
        if (!items.length) { event.preventDefault(); close.focus(); return; }
        var first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
      (initialFocus || close).focus({ preventScroll: true });
    }

    if (!state.settingsReady || !state.privacyReady) {
      var unavailable = h('p', 'ac-sheet-note', 'Privacy settings could not be loaded. Refresh and try again.');
      unavailable.setAttribute('role', 'status');
      body.appendChild(unavailable);
      var retryPrivacy = h('button', 'ac-btn ac-btn-primary', 'Retry');
      retryPrivacy.type = 'button';
      retryPrivacy.addEventListener('click', function () {
        retryPrivacy.disabled = true;
        loadBase().then(function () {
          if (!state.active) { closeSheet(false); return; }
          if (state.sheet === overlay && state.settingsReady && state.privacyReady) openPrivacySheet(focusPhone);
        }).finally(function () { retryPrivacy.disabled = false; });
      });
      body.appendChild(retryPrivacy);
      mountSheet(close);
      return;
    }

    var settings = state.settings || { discoverByPhone: 'everyone', contactDiscoveryEnabled: true, hasPhone: false, phoneLast4: null };
    body.appendChild(toggleControl('Use contact discovery', 'Allow ALIX to find your contacts on ALIX using scrambled phone numbers.', !!settings.contactDiscoveryEnabled, function (v) {
      saveContactSettings({ contactDiscoveryEnabled: v }).then(function (data) {
        state.settings = data;
        if (!v) { state.permission = 'idle'; state.localContacts = []; state.phoneMatches = []; state.inviteContacts = []; state.permissionNote = ''; }
        if (state.sheet === overlay) closeSheet();
        render();
        toastMsg(v ? 'Contact discovery turned on' : 'Contact discovery turned off');
      }).catch(function () { if (state.sheet === overlay) openPrivacySheet(); });
    }));
    body.appendChild(selectControl('Who can find me by phone', settings.discoverByPhone || 'everyone', [
      ['everyone', 'Everyone'], ['nobody', 'Nobody']
    ], function (v) {
      return saveContactSettings({ discoverByPhone: v }).then(function (data) {
        state.settings = data;
        toastMsg('Phone discoverability updated');
      });
    }));

    var phoneRow = h('div', 'ac-sheet-row ac-sheet-phone');
    var phoneText = h('span', 'ac-sheet-row-text');
    phoneText.appendChild(h('strong', null, 'Your phone number'));
    phoneText.appendChild(h('span', 'ac-sheet-sub', settings.hasPhone
      ? 'Your number is saved, ending in ' + (settings.phoneLast4 || '••••') + '. It is stored as a secure hash.'
      : 'Add your number so contacts can find you on ALIX. It is stored as a secure hash and never shown to other users.'));
    phoneRow.appendChild(phoneText);
    body.appendChild(phoneRow);
    var phoneInputWrap = h('form', 'ac-phone-input-wrap');
    var phoneInput = h('input', 'ac-input');
    phoneInput.type = 'tel';
    phoneInput.inputMode = 'tel';
    phoneInput.placeholder = '+' + (state.countryCode || '254') + '712345678';
    phoneInput.setAttribute('aria-label', 'Your phone number');
    phoneInput.autocomplete = 'tel';
    phoneInput.setAttribute('aria-describedby', 'ac-phone-error');
    var phoneError = h('p', 'ac-phone-error');
    phoneError.id = 'ac-phone-error';
    phoneError.setAttribute('role', 'status');
    phoneInput.addEventListener('input', function () {
      phoneError.textContent = '';
      phoneInput.removeAttribute('aria-invalid');
    });
    var phoneSave = h('button', 'ac-btn ac-btn-primary', 'Save number');
    phoneSave.type = 'submit';
    phoneInput.required = true;
    phoneInputWrap.addEventListener('submit', function (event) {
      event.preventDefault();
      if (phoneSave.disabled) return;
      var input = phoneInput.value.trim();
      var val = /^[+0-9().\s-]+$/.test(input) && normalizePhone(input, state.countryCode);
      if (!val || !/^\+[1-9]\d{7,14}$/.test(val)) {
        phoneError.textContent = 'Enter a valid phone number with its country code.';
        phoneInput.setAttribute('aria-invalid', 'true');
        phoneInput.focus();
        return;
      }
      phoneSave.disabled = true;
      saveContactSettings({ phone: val }).then(function (data) {
        state.settings = data;
        phoneInput.value = '';
        toastMsg('Phone number saved');
        if (state.sheet === overlay) openPrivacySheet();
        render();
      }).catch(function () {
        phoneError.textContent = 'Could not save your number. Check your connection and try again.';
      }).finally(function () { phoneSave.disabled = false; });
    });
    phoneInputWrap.appendChild(phoneInput);
    phoneInputWrap.appendChild(phoneSave);
    body.appendChild(phoneInputWrap);
    body.appendChild(phoneError);
    if (settings.hasPhone) {
      var removePhone = h('button', 'ac-btn ac-btn-small ac-btn-danger', 'Remove phone number');
      removePhone.type = 'button';
      removePhone.addEventListener('click', function () {
        saveContactSettings({ phone: '' }).then(function (data) {
          state.settings = data;
          toastMsg('Phone number removed');
          if (state.sheet === overlay) openPrivacySheet();
          render();
        }).catch(function () {});
      });
      body.appendChild(removePhone);
    }

    body.appendChild(h('div', 'ac-sheet-divider'));
    body.appendChild(h('p', 'ac-sheet-note', 'Online status and last seen are controlled by your ALIX privacy settings.'));
    body.appendChild(selectControl('Who can see my online status', state.privacy.showOnline || 'everyone', [
      ['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody']
    ], function (v) {
      return savePrivacy({ showOnline: v }).then(function () { toastMsg('Online status updated'); });
    }));
    body.appendChild(selectControl('Who can see my last seen', state.privacy.showLastSeen || 'everyone', [
      ['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody']
    ], function (v) {
      return savePrivacy({ showLastSeen: v }).then(function () { toastMsg('Last seen updated'); });
    }));

    mountSheet(focusPhone ? phoneInput : close);
  }

  /* ------------------------------------------------------------- shell */
  function buildShell() {
    var root = h('div');
    root.id = ROOT_ID;
    root.hidden = true;

    var header = h('header', 'ac-header');
    var back = h('button', 'ac-icon-btn');
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.appendChild(svg(ICONS.back));
    back.addEventListener('click', function () {
      if (history.length > 1) history.back();
      else go('/messages');
    });
    header.appendChild(back);
    header.appendChild(h('h1', 'ac-title', 'Contacts'));
    var actions = h('div', 'ac-header-actions');
    var calls = h('a', 'ac-icon-btn');
    calls.href = '/calls?from=contacts';
    calls.setAttribute('aria-label', 'Call history');
    calls.title = 'Calls';
    calls.appendChild(svg(ICONS.phone));
    actions.appendChild(calls);
    var refresh = h('button', 'ac-icon-btn');
    refresh.type = 'button';
    refresh.setAttribute('aria-label', 'Refresh contacts');
    refresh.title = 'Refresh contacts';
    refresh.appendChild(svg(ICONS.refresh));
    refresh.addEventListener('click', refreshAll);
    actions.appendChild(refresh);
    var privacy = h('button', 'ac-icon-btn');
    privacy.type = 'button';
    privacy.setAttribute('aria-label', 'Contact privacy settings');
    privacy.title = 'Privacy';
    privacy.appendChild(svg(ICONS.shield));
    privacy.addEventListener('click', function () { openPrivacySheet(); });
    actions.appendChild(privacy);
    header.appendChild(actions);
    root.appendChild(header);

    var searchWrap = h('div', 'ac-search-wrap');
    var searchBox = h('div', 'ac-search-box');
    searchBox.appendChild(svg(ICONS.search, 'ac-search-icon'));
    var input = h('input', 'ac-search-input');
    input.type = 'search';
    input.placeholder = 'Search contacts or people on ALIX';
    input.setAttribute('aria-label', 'Search contacts or people on ALIX');
    input.autocomplete = 'off';
    input.addEventListener('input', function () {
      state.search = input.value || '';
      if (state.searchTimer) clearTimeout(state.searchTimer);
      var q = state.search.trim();
      state.searchResults = [];
      state.searchError = '';
      state.searchLoading = q.length >= 2;
      render();
      if (q.length >= 2) {
        state.searchTimer = setTimeout(function () {
          if (state.search.trim().length >= 2) runSearch(state.search.trim());
        }, 300);
      }
    });
    searchBox.appendChild(input);
    var clearBtn = h('button', 'ac-search-clear', '✕');
    clearBtn.type = 'button';
    clearBtn.setAttribute('aria-label', 'Clear search');
    clearBtn.hidden = true;
    clearBtn.addEventListener('click', function () {
      input.value = '';
      state.search = '';
      state.searchResults = [];
      state.searchLoading = false;
      state.searchError = '';
      clearBtn.hidden = true;
      render();
      input.focus();
    });
    input.addEventListener('input', function () { clearBtn.hidden = !input.value; });
    searchBox.appendChild(clearBtn);
    searchWrap.appendChild(searchBox);
    root.appendChild(searchWrap);

    var content = h('main', 'ac-content');
    root.appendChild(content);

    document.body.appendChild(root);
    state.root = root;
    state.content = content;
    state.searchInput = input;
    state.inviteMessage = loadLocal(INVITE_KEY, DEFAULT_INVITE) || DEFAULT_INVITE;
    state.countryCode = guessCountry();
  }

  function syncRoute() {
    var onContacts = location.pathname === '/contacts' || location.pathname === '/contacts/';
    if (!state.root) return;
    if (onContacts && !state.active) {
      state.active = true;
      state.root.hidden = false;
      document.documentElement.classList.add('alix-contacts-open');
      if (!state.loaded) loadBase();
      else { render(); refreshPresence(); }
      startPresenceTimer();
    } else if (!onContacts && state.active) {
      state.active = false;
      state.root.hidden = true;
      closeSheet();
      document.documentElement.classList.remove('alix-contacts-open');
      stopPresenceTimer();
    }
  }
  function startPresenceTimer() {
    stopPresenceTimer();
    state.presenceTimer = setInterval(function () {
      if (!state.active) return;
      if (!document.hidden) refreshPresence();
    }, 30000);
  }
  function stopPresenceTimer() {
    if (state.presenceTimer) { clearInterval(state.presenceTimer); state.presenceTimer = null; }
  }

  function init() {
    buildShell();
    ['pushState', 'replaceState'].forEach(function (key) {
      var orig = history[key];
      history[key] = function () {
        var result = orig.apply(this, arguments);
        try { syncRoute(); } catch (e) {}
        return result;
      };
    });
    window.addEventListener('popstate', function () { syncRoute(); });
    var lastPath = location.pathname;
    setInterval(function () {
      if (location.pathname !== lastPath) {
        lastPath = location.pathname;
        syncRoute();
      }
    }, 350);
    syncRoute();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
