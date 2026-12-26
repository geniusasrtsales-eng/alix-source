/**
 * ALIX settings v2.
 *
 * Replaces the /settings surface with the reference layout: a scrolling list of
 * ten sections, each opening a working panel, plus the Referral Code action.
 *
 * Referrals: every account gets a unique code (name-based with a suffix). A
 * referral link carries ?ref=CODE; after sign-up the code is claimed once and
 * counted for the referrer. Sixteen referrals unlocks an emerald tint.
 */
(function () {
  'use strict';
  if (window.__alixSettingsV2) return;
  window.__alixSettingsV2 = true;

  var REF_PENDING = 'alix.ref.pending';
  var THEME_KEY = 'alix.theme';
  var GOAL = 16;
  var REF_ORIGIN = 'https://alix.alphaandomegacollege.org';
  var page = null;
  var panel = null;
  var panelFocus = null;
  var panelInert = null;
  var claimTriedAt = 0;
  var pendingPanel = null;

  var ICON = {
    user: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7.6" r="4.1"/><path d="M3.6 20.4a8.4 8.4 0 0 1 16.8 0 .6.6 0 0 1-.6.6H4.2a.6.6 0 0 1-.6-.6Z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6a4.9 4.9 0 0 0-4.9 4.9v2.1h-.4A2.3 2.3 0 0 0 4.4 11.9v7.2a2.3 2.3 0 0 0 2.3 2.3h10.6a2.3 2.3 0 0 0 2.3-2.3v-7.2a2.3 2.3 0 0 0-2.3-2.3h-.4V7.5A4.9 4.9 0 0 0 12 2.6Zm2.9 7H9.1V7.5a2.9 2.9 0 1 1 5.8 0v2.1Z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4 4.4 5.5v6.2c0 4.7 3.2 8.6 7.6 9.9 4.4-1.3 7.6-5.2 7.6-9.9V5.5L12 2.4Zm3.7 7.1-4.3 4.3a1 1 0 0 1-1.4 0l-2-2 1.4-1.4 1.3 1.3 3.6-3.6 1.4 1.4Z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4a6.3 6.3 0 0 0-6.3 6.3c0 5.9-2.1 7.5-2.1 7.5a1 1 0 0 0 .6 1.8h15.6a1 1 0 0 0 .6-1.8s-2.1-1.6-2.1-7.5A6.3 6.3 0 0 0 12 2.4Z"/><path d="M9.7 19.2a2.5 2.5 0 0 0 4.6 0H9.7Z"/></svg>',
    palette: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4a9.6 9.6 0 0 0 0 19.2c1.2 0 1.9-.9 1.9-1.9 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.2 0-1 .9-1.8 1.9-1.8h1.5a5.9 5.9 0 0 0 5.9-5.9c0-4-4.5-7.1-10.2-7.1Zm-5 9.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm3.6-4.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm5.4 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm3.2 3.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2C6.6 3.2 2.6 6.5 2.6 10.6c0 2.3 1.3 4.4 3.4 5.7-.2 1.3-.9 2.6-1.9 3.6-.2.2 0 .6.3.6 2.1-.2 3.9-1 5.2-2 .8.2 1.6.3 2.4.3 5.4 0 9.4-3.3 9.4-7.4S17.4 3.2 12 3.2Z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.4"/><path d="M2.6 19.3a6.5 6.5 0 0 1 12.8 0 .5.5 0 0 1-.5.6H3.1a.5.5 0 0 1-.5-.6Z"/><circle cx="17.2" cy="9" r="2.6"/><path d="M15 14.6a5.6 5.6 0 0 1 6.5 4.4.5.5 0 0 1-.5.6h-3.4a7.7 7.7 0 0 0-2.6-5Z"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="5.6" rx="7.4" ry="3"/><path d="M4.6 8.4c1.5 1.4 4.2 2.2 7.4 2.2s5.9-.8 7.4-2.2v3c0 1.7-3.3 3-7.4 3s-7.4-1.3-7.4-3v-3Z"/><path d="M4.6 13.6c1.5 1.4 4.2 2.2 7.4 2.2s5.9-.8 7.4-2.2v3c0 1.7-3.3 3-7.4 3s-7.4-1.3-7.4-3v-3Z"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2Zm-.1 15.2a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8Zm2.2-5.3c-.7.6-.9.9-.9 1.6h-2.4c0-1.6.4-2.2 1.5-3.1.9-.7 1.2-1 1.2-1.7 0-.7-.6-1.2-1.5-1.2s-1.6.5-1.9 1.4l-2.2-.9c.6-1.7 2.1-2.7 4.2-2.7 2.4 0 4 1.3 4 3.3 0 1.3-.6 2.1-2 3.3Z"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4a9.6 9.6 0 1 0 0 19.2 9.6 9.6 0 0 0 0-19.2Zm0 4.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm2.1 11h-4.2v-1.7h1.1v-4h-1.1v-1.7h3.1v5.7h1.1v1.7Z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.4 2.6a3.1 3.1 0 0 0-2.6 4.7H3.4A1.4 1.4 0 0 0 2 8.7v2.5h9V7.3H9.4a1.1 1.1 0 1 1 0-2.2c1.2 0 2 1.3 2.5 2.3h.2c.5-1 1.3-2.3 2.5-2.3a1.1 1.1 0 1 1 0 2.2h-1.6v3.9h9V8.7a1.4 1.4 0 0 0-1.4-1.4h-3.4a3.1 3.1 0 0 0-2.6-4.7c-1.3 0-2.2.9-2.6 1.8-.4-.9-1.3-1.8-2.6-1.8Z"/><path d="M11 12.8H2.4v6.5a2 2 0 0 0 2 2H11v-8.5Zm2 8.5h6.6a2 2 0 0 0 2-2v-6.5H13v8.5Z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.4"/><path d="M16 8V6.4A2.4 2.4 0 0 0 13.6 4H6.4A2.4 2.4 0 0 0 4 6.4v7.2A2.4 2.4 0 0 0 6.4 16H8"/></svg>',
  };

  function req(path, options) {
    var opts = Object.assign({}, options || {});
    var timeoutMs = opts.timeoutMs;
    delete opts.timeoutMs;
    opts.credentials = 'include';
    if (opts.body && typeof opts.body !== 'string') {
      opts.body = JSON.stringify(opts.body);
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    }
    var controller = timeoutMs && typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) opts.signal = controller.signal;
    var timer;
    var network = fetch(path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { ok: res.ok, status: res.status, body: body || {} };
      });
    }).catch(function () {
      return { ok: false, status: 0, body: {} };
    });
    if (!timeoutMs) return network;
    var timeout = new Promise(function (resolve) {
      timer = setTimeout(function () {
        if (controller) controller.abort();
        resolve({ ok: false, status: 0, timedOut: true, body: {} });
      }, timeoutMs);
    });
    return Promise.race([network, timeout]).finally(function () { clearTimeout(timer); });
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html) node.innerHTML = html;
    return node;
  }

  function go(path) {
    if (typeof window.AlixNav === 'function') window.AlixNav(path);
    else location.assign(path);
  }

  function toast(text) {
    var old = document.getElementById('axs-toast');
    if (old) old.remove();
    var node = el('div', 'axs-toast');
    node.id = 'axs-toast';
    node.textContent = text;
    document.body.appendChild(node);
    requestAnimationFrame(function () { node.classList.add('on'); });
    setTimeout(function () {
      node.classList.remove('on');
      setTimeout(function () { node.remove(); }, 220);
    }, 2400);
  }

  function isSettingsRoute() {
    return /^\/settings\/?$/.test(location.pathname);
  }

  /* ---------------------------------------------------------------- page --- */

  var ROWS = [
    { id: 'account', title: 'Account Settings', sub: 'Manage your personal information', icon: ICON.user },
    { id: 'privacy', title: 'Privacy', sub: 'Control who can see your content', icon: ICON.lock },
    { id: 'security', title: 'Security', sub: 'Keep your account safe', icon: ICON.shield },
    { id: 'notifications', title: 'Notifications', sub: 'Manage your notifications', icon: ICON.bell },
    { id: 'sounds', title: 'Sounds & haptics', sub: 'App sounds and vibration', icon: ICON.palette },
    { id: 'appearance', title: 'Appearance', sub: 'Choose theme and display options', icon: ICON.palette },
    { id: 'messaging', title: 'Messaging', sub: 'Chat and message preferences', icon: ICON.chat },
    { id: 'connections', title: 'Connections', sub: 'Manage followers and following', icon: ICON.users },
    { id: 'storage', title: 'Data & Storage', sub: 'Manage your data and storage', icon: ICON.database },
    { id: 'help', title: 'Help & Support', sub: 'Get help or report a problem', icon: ICON.help },
    { id: 'about', title: 'About', sub: 'Learn more about our platform', icon: ICON.info },
  ];

  function buildPage() {
    var root = el('div', 'axs-page');
    root.id = 'axs-page';

    var head = el('header', 'axs-head');
    var back = el('button', 'axs-back', ICON.back);
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.addEventListener('click', function () {
      if (history.length > 1) history.back();
      else go('/');
    });
    var title = el('h1', 'axs-title');
    title.textContent = 'Settings';
    var refBtn = el('button', 'axs-ref', ICON.gift + '<span>Referral Code</span>');
    refBtn.type = 'button';
    refBtn.addEventListener('click', openReferrals);
    head.appendChild(back);
    head.appendChild(title);
    head.appendChild(refBtn);
    root.appendChild(head);

    var scroll = el('div', 'axs-scroll');
    var list = el('ul', 'axs-list');
    ROWS.forEach(function (row) {
      var li = el('li');
      var btn = el('button', 'axs-row');
      btn.type = 'button';
      btn.appendChild(el('span', 'axs-tile', row.icon));
      var text = el('span', 'axs-row-text');
      text.appendChild(el('span', 'axs-row-title')).textContent = row.title;
      text.appendChild(el('span', 'axs-row-sub')).textContent = row.sub;
      btn.appendChild(text);
      btn.appendChild(el('span', 'axs-row-chev', ICON.chev));
      btn.addEventListener('click', function () { openSection(row.id); });
      li.appendChild(btn);
      list.appendChild(li);
    });
    scroll.appendChild(list);
    var foot = el('p', 'axs-foot');
    foot.textContent = 'ALIX v1.0';
    scroll.appendChild(foot);
    root.appendChild(scroll);
    return root;
  }

  function ensurePage() {
    if (page && page.isConnected) return;
    page = buildPage();
    document.body.appendChild(page);
  }

  /* -------------------------------------------------------------- panels --- */

  function closePanel() {
    if (!panel) return;
    var node = panel;
    panel = null;
    node.remove();
    if (panelInert) {
      panelInert.forEach(function (entry) { entry.node.inert = entry.value; });
      panelInert = null;
    }
    if (panelFocus && panelFocus.isConnected && isSettingsRoute()) panelFocus.focus({ preventScroll: true });
    panelFocus = null;
  }

  function openPanel(title, build) {
    closePanel();
    panelFocus = document.activeElement;
    panelInert = [page].filter(Boolean).map(function (node) {
      var entry = { node: node, value: node.inert };
      node.inert = true;
      return entry;
    });
    var node = el('section', 'axs-panel');
    node.setAttribute('role', 'dialog');
    node.setAttribute('aria-modal', 'true');
    node.setAttribute('aria-label', title);
    var head = el('header', 'axs-panel-head');
    var back = el('button', 'axs-back', ICON.back);
    back.type = 'button';
    back.setAttribute('aria-label', 'Back');
    back.addEventListener('click', closePanel);
    var h = el('h2', 'axs-panel-title');
    h.textContent = title;
    head.appendChild(back);
    head.appendChild(h);
    var body = el('div', 'axs-panel-body');
    node.appendChild(head);
    node.appendChild(body);
    panel = node;
    document.body.appendChild(node);
    node.classList.add('on');
    build(body);
    back.focus({ preventScroll: true });
    node.addEventListener('keydown', function (event) {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') { event.preventDefault(); closePanel(); return; }
      if (event.key !== 'Tab') return;
      var items = Array.from(node.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')).filter(function (item) {
        return !item.disabled && item.tabIndex >= 0 && item.getClientRects().length;
      });
      if (!items.length) { event.preventDefault(); back.focus(); return; }
      var first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    return body;
  }

  function group(title) {
    var wrap = el('section', 'axs-group');
    if (title) {
      var h = el('h3', 'axs-group-title');
      h.textContent = title;
      wrap.appendChild(h);
    }
    return wrap;
  }

  function controlRow(label, desc, control) {
    var row = el('div', 'axs-ctl');
    var text = el('div', 'axs-ctl-text');
    var t = el('span', 'axs-ctl-label');
    t.textContent = label;
    text.appendChild(t);
    if (desc) {
      var d = el('span', 'axs-ctl-desc');
      d.textContent = desc;
      text.appendChild(d);
    }
    row.appendChild(text);
    if (control) {
      var field = control.matches('input, select, textarea') ? control : control.querySelector('input, select, textarea');
      if (field && !field.hasAttribute('aria-label') && !field.hasAttribute('aria-labelledby')) field.setAttribute('aria-label', label);
      row.appendChild(control);
    }
    return row;
  }

  function toggle(checked, onChange) {
    var label = el('label', 'axs-switch');
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!checked;
    input.addEventListener('change', function () { onChange(input.checked); });
    label.appendChild(input);
    label.appendChild(el('span', 'axs-switch-track'));
    return label;
  }

  function selectRow(label, value, options, onChange) {
    var select = el('select', 'axs-select');
    options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt[0];
      o.textContent = opt[1];
      if (opt[0] === value) o.selected = true;
      select.appendChild(o);
    });
    select.addEventListener('change', function () { onChange(select.value); });
    return controlRow(label, '', select);
  }

  function action(label, handler, opts) {
    var o = opts || {};
    var btn = el('button', 'axs-action' + (o.danger ? ' is-danger' : '') + (o.primary ? ' is-primary' : ''));
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', function () { handler(btn); });
    return btn;
  }

  function loading(host) {
    host.appendChild(el('p', 'axs-note', 'Loading…'));
  }

  function note(host, text) {
    var p = el('p', 'axs-note');
    p.textContent = text;
    host.appendChild(p);
  }

  function openSection(id) {
    if (id === 'account') return openAccount();
    if (id === 'privacy') return openPrivacy();
    if (id === 'security') return openSecurity();
    if (id === 'notifications') return openNotifications();
    if (id === 'sounds') return openSounds();
    if (id === 'appearance') return openAppearance();
    if (id === 'messaging') return openMessaging();
    if (id === 'connections') return openConnections();
    if (id === 'storage') return openStorage();
    if (id === 'help') return openHelp();
    if (id === 'about') return openAbout();
  }

  /* ------------------------------------------------------------- account --- */

  function openAccount() {
    openPanel('Account Settings', function (body) {
      var host = group();
      body.appendChild(host);
      loading(host);
      req('/api/users/me').then(function (res) {
        host.innerHTML = '';
        var p = (res.body && res.body.profile) || {};
        var card = el('div', 'axs-profile');
        if (p.avatarUrl) {
          var img = document.createElement('img');
          img.src = p.avatarUrl;
          img.alt = '';
          card.appendChild(img);
        } else {
          card.appendChild(el('span', 'axs-profile-fallback', (p.fullName || p.username || '?').slice(0, 1).toUpperCase()));
        }
        var meta = el('div', 'axs-profile-meta');
        var name = el('strong');
        name.textContent = p.fullName || p.username || 'Your account';
        var handle = el('span');
        handle.textContent = '@' + (p.username || '');
        meta.appendChild(name);
        meta.appendChild(handle);
        card.appendChild(meta);
        host.appendChild(card);

        var accountsHost = group('Signed in accounts');
        body.appendChild(accountsHost);
        renderAccounts(accountsHost);

        // Kept directly under the account list so the add-account button is
        // reachable without scrolling past the info and sign-out actions.
        var addHost = group('Add an account');
        body.appendChild(addHost);
        renderAddAccount(addHost);

        var info = group('Personal information');
        body.appendChild(info);
        info.appendChild(controlRow('Username', '@' + (p.username || '')));
        info.appendChild(controlRow('Email', p.email || '—'));

        var buttons = el('div', 'axs-actions');
        buttons.appendChild(action('Edit profile', function () { go('/settings/profile'); }, { primary: true }));
        buttons.appendChild(action('Sign out other devices', function (btn) {
          btn.disabled = true;
          req('/api/auth/logout-other-devices', { method: 'POST' }).then(function (r) {
            btn.disabled = false;
            toast(r.ok ? 'Other devices signed out' : 'Could not sign out other devices');
          });
        }));
        buttons.appendChild(action('Log out', function () {
          req('/api/auth/logout', { method: 'POST' }).then(function () { go('/login'); });
        }));
        buttons.appendChild(action('Deactivate account', function (btn) {
          if (!window.confirm('Deactivate this account? You will be signed out until you log in again.')) return;
          btn.disabled = true;
          req('/api/settings/deactivate', { method: 'POST' }).then(function (r) {
            if (r.ok) go('/login');
            else { btn.disabled = false; toast('Could not deactivate the account'); }
          });
        }, { danger: true }));
        host.appendChild(buttons);
      });
    });
  }

  function accountAvatar(item, cls) {
    if (item.avatarUrl) {
      var img = document.createElement('img');
      img.src = item.avatarUrl;
      img.alt = '';
      return img;
    }
    return el('span', cls || 'axs-person-fallback', (item.fullName || item.username || '?').slice(0, 1).toUpperCase());
  }

  function renderAccounts(host) {
    host.innerHTML = '';
    var list = el('div', 'axs-accounts');
    host.appendChild(list);
    loading(list);
    req('/api/auth/accounts/remember', { method: 'POST' }).then(function () {
      return req('/api/auth/accounts');
    }).then(function (res) {
      list.innerHTML = '';
      var items = (res.body && res.body.items) || [];
      if (!items.length) { note(list, 'No accounts yet.'); return; }
      items.forEach(function (item) {
        var row = el('div', 'axs-account' + (item.active ? ' is-active' : ''));
        var main = el('button', 'axs-account-main');
        main.type = 'button';
        main.appendChild(accountAvatar(item, 'axs-account-fallback'));
        var text = el('span', 'axs-account-text');
        var n = el('strong');
        n.textContent = item.fullName || item.username;
        var u = el('span');
        u.textContent = '@' + item.username;
        text.appendChild(n);
        text.appendChild(u);
        main.appendChild(text);
        if (item.active) {
          main.appendChild(el('span', 'axs-account-badge', 'Active'));
        } else {
          main.addEventListener('click', function () {
            main.disabled = true;
            req('/api/auth/accounts/switch', { method: 'POST', body: { userId: item.userId } }).then(function (r) {
              if (r.ok) location.assign('/settings');
              else { main.disabled = false; toast((r.body && r.body.error) || 'Could not switch accounts'); }
            });
          });
        }
        row.appendChild(main);
        var remove = el('button', 'axs-account-remove', 'Sign out');
        remove.type = 'button';
        remove.addEventListener('click', function () {
          if (!window.confirm('Sign out of @' + item.username + ' on this device?')) return;
          remove.disabled = true;
          req('/api/auth/accounts/remove', { method: 'POST', body: { userId: item.userId } }).then(function (r) {
            if (!r.ok) { remove.disabled = false; toast('Could not sign that account out'); return; }
            if (r.body && r.body.next) location.assign('/settings');
            else if (r.body && r.body.active === false) location.assign('/login');
            else renderAccounts(host);
          });
        });
        row.appendChild(remove);
        list.appendChild(row);
      });
      note(list, 'Switch instantly without typing a password. Up to 5 accounts on this device.');
    });
  }

  function renderAddAccount(host) {
    host.innerHTML = '';
    var tabs = el('div', 'axs-tabs');
    var signTab = el('button', 'axs-tab is-active');
    signTab.type = 'button';
    signTab.textContent = 'Sign in';
    var createTab = el('button', 'axs-tab');
    createTab.type = 'button';
    createTab.textContent = 'Create account';
    tabs.appendChild(signTab);
    tabs.appendChild(createTab);
    host.appendChild(tabs);
    var formHost = el('div', 'axs-add-form');
    host.appendChild(formHost);

    function select(mode) {
      signTab.classList.toggle('is-active', mode === 'signin');
      createTab.classList.toggle('is-active', mode === 'create');
      formHost.innerHTML = '';
      if (mode === 'signin') buildSignIn(formHost);
      else buildCreate(formHost);
    }
    signTab.addEventListener('click', function () { select('signin'); });
    createTab.addEventListener('click', function () { select('create'); });
    select('signin');
  }

  function accountError(result, fallback) {
    if (!result || result.status === 0) return 'Cannot reach ALIX. Check your connection and try again.';
    var body = result.body || {};
    var error = body.error;
    var fields = error && typeof error === 'object' && error.fields;
    if (fields) {
      var keys = Object.keys(fields);
      if (keys.length && typeof fields[keys[0]] === 'string') return fields[keys[0]];
    }
    return (typeof error === 'string' ? error : error && error.message) || body.message || fallback;
  }

  function showAccountError(status, message) {
    status.textContent = message;
    status.setAttribute('data-state', 'error');
    if (typeof status.scrollIntoView === 'function') status.scrollIntoView({ block: 'nearest' });
  }

  function rememberAccount() {
    return req('/api/auth/accounts/remember', { method: 'POST', timeoutMs: 15000 });
  }

  function addAccount(path, body, btn, status, success) {
    if (btn.disabled) return;
    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = path === '/api/auth/register' ? 'Creating…' : 'Adding…';
    status.setAttribute('data-state', 'pending');
    status.textContent = 'Checking saved accounts…';
    function fail(message, reason) {
      if (path === '/api/auth/register' && reason && window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', reason, []);
      showAccountError(status, message);
    }
    // Fetch first so expired saved sessions are removed before checking the limit.
    req('/api/auth/accounts', { timeoutMs: 15000 }).then(function (initial) {
      if (!initial.ok || !Array.isArray(initial.body.items)) {
        fail(accountError(initial, 'Could not check saved accounts. Try again.'), 'account_check');
        return;
      }
      return rememberAccount().then(function (previous) {
        if (!previous.ok) { fail(accountError(previous, 'Could not save your current account'), 'account_check'); return; }
        return req('/api/auth/accounts', { timeoutMs: 15000 }).then(function (accounts) {
          if (!accounts.ok || !Array.isArray(accounts.body.items)) {
            fail(accountError(accounts, 'Could not check saved accounts. Try again.'), 'account_check');
            return;
          }
          var maximum = Number(accounts.body.max) || 5;
          if (accounts.body.items.length >= maximum) {
            fail('You have reached the account limit. Sign out of an account on this device first.', 'account_limit');
            return;
          }
          status.textContent = path === '/api/auth/register' ? 'Creating account…' : 'Signing in…';
          return req(path, {
            method: 'POST',
            headers: { 'X-Alix-Add-Account': '1' },
            body: body,
            // MFA sign-in can wait for the person to enter a code.
            timeoutMs: path === '/api/auth/register' ? 20000 : 0
          }).then(function (result) {
            if (!result.ok || !result.body.user) {
              if (path === '/api/auth/register' && result.status === 0) {
                fail('Could not confirm account creation. Try signing in with the details you entered.', 'connection');
              } else {
                fail(accountError(result, 'Could not add account'));
              }
              return;
            }
            // Authentication already changed the active session. Reload even if
            // saving it fails, so the page never displays the previous account.
            return rememberAccount().then(function (saved) {
              var notice = saved.ok ? success : 'Signed in, but this account could not be saved on this device.';
              try { sessionStorage.setItem('alix.account.notice', notice); } catch (e) {}
              location.assign('/settings');
            });
          });
        });
      });
    }).catch(function () {
      fail('Could not add the account. Check your connection and try again.', 'connection');
    }).finally(function () { btn.disabled = false; btn.textContent = label; });
  }

  function accountForm(host, label, onSubmit) {
    var form = el('form', 'axs-account-form');
    form.noValidate = true;
    var actions = el('div', 'axs-actions');
    var button = el('button', 'axs-action is-primary', label);
    button.type = 'button';
    var status = el('p', 'axs-note');
    status.setAttribute('role', 'alert');
    function submit() {
      if (!button.disabled) onSubmit(button, status);
    }
    button.addEventListener('click', submit);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submit();
    });
    form.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
      if (!event.target || event.target.tagName !== 'INPUT') return;
      event.preventDefault();
      submit();
    });
    host.appendChild(form);
    return { form: form, actions: actions, button: button, status: status };
  }

  function buildSignIn(host) {
    var form = accountForm(host, 'Add account', function (btn, status) {
      if (!identifier.input.value.trim() || !password.input.value) { showAccountError(status, 'Enter your email or username and password.'); return; }
      addAccount('/api/auth/login', { identifier: identifier.input.value.trim(), password: password.input.value, remember: true },
        btn, status, 'Account added');
    });
    var identifier = input('Email or username', 'text');
    var password = input('Password', 'password');
    identifier.input.autocomplete = 'username';
    password.input.autocomplete = 'current-password';
    form.form.appendChild(identifier.wrap);
    form.form.appendChild(password.wrap);
    form.actions.appendChild(form.button);
    form.form.appendChild(form.status);
    form.form.appendChild(form.actions);
  }

  function buildCreate(host) {
    var form = accountForm(host, 'Create and add account', function (btn, status) {
      if (!fullName.input.value.trim()) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['fullName'], ['name_required']); showAccountError(status, 'Enter your full name.'); return; }
      if (!username.input.value.trim()) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['username'], ['username_invalid']); showAccountError(status, 'Choose a username.'); return; }
      if (!email.input.value.trim() || !email.input.checkValidity()) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['email'], ['email_invalid']); showAccountError(status, 'Enter a valid email address.'); return; }
      if (!password.input.value) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['password']); showAccountError(status, 'Choose a password.'); return; }
      if (password.input.value !== confirm.input.value) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['confirmPassword'], ['password_mismatch']); showAccountError(status, 'Passwords do not match.'); return; }
      if (!box.checked) { if (window.AlixRegistrationDiagnostics) window.AlixRegistrationDiagnostics.record('additional_account', 'validation', ['acceptTerms'], ['terms_required']); showAccountError(status, 'Accept the terms to continue.'); return; }
      addAccount('/api/auth/register', {
        fullName: fullName.input.value.trim(),
        username: username.input.value.trim().toLowerCase(),
        email: email.input.value.trim(),
        password: password.input.value,
        confirmPassword: confirm.input.value,
        acceptTerms: true
      }, btn, status, 'Account created and added');
    });
    var fullName = input('Full name', 'text');
    var username = input('Username', 'text');
    var email = input('Email', 'email');
    var password = input('Password', 'password');
    var confirm = input('Confirm password', 'password');
    fullName.input.autocomplete = 'name';
    username.input.autocomplete = 'username';
    username.input.autocapitalize = 'none';
    email.input.autocomplete = 'email';
    password.input.autocomplete = confirm.input.autocomplete = 'new-password';
    [fullName, username, email, password, confirm].forEach(function (f) { form.form.appendChild(f.wrap); });
    var terms = el('label', 'axs-check');
    var box = document.createElement('input');
    box.type = 'checkbox';
    terms.appendChild(box);
    terms.appendChild(document.createTextNode(' I agree to the Terms of Use'));
    form.form.appendChild(terms);
    form.actions.appendChild(form.button);
    form.form.appendChild(form.status);
    form.form.appendChild(form.actions);
  }

  /* ------------------------------------------------------------- privacy --- */

  function renderBlockedAccounts(host) {
    var status = el('p', 'axs-note');
    status.setAttribute('role', 'status');
    var rows = el('div');
    host.append(status, rows);
    function load() {
      rows.replaceChildren();
      status.textContent = 'Loading blocked accounts…';
      req('/api/users/me/blocked', { cache: 'no-store', timeoutMs: 8000 }).then(function (result) {
        if (!host.isConnected) return;
        if (!result.ok || !Array.isArray(result.body.items)) {
          status.textContent = 'Could not load blocked accounts.';
          rows.appendChild(action('Retry', load));
          return;
        }
        status.textContent = result.body.items.length ? '' : 'No blocked accounts.';
        result.body.items.forEach(function (person) {
          var row;
          var button = action('Unblock', async function (btn) {
            if (btn.disabled) return;
            btn.disabled = true;
            btn.textContent = 'Unblocking…';
            status.textContent = '';
            var response = await req('/api/users/' + encodeURIComponent(person.id) + '/block', {
              method: 'DELETE', timeoutMs: 8000
            });
            if (!host.isConnected) return;
            if (!response.ok || response.body.blocked !== false) {
              btn.disabled = false;
              btn.textContent = 'Unblock';
              status.textContent = 'Could not unblock @' + person.username + '. Try again.';
              return;
            }
            row.remove();
            status.textContent = 'Unblocked @' + person.username + '.';
            if (!rows.childElementCount) status.textContent += ' No blocked accounts.';
            (rows.querySelector('button') || status).focus();
          });
          status.tabIndex = -1;
          button.setAttribute('aria-label', 'Unblock @' + person.username);
          row = controlRow(person.fullName || person.username, '@' + person.username, button);
          rows.appendChild(row);
        });
      });
    }
    load();
  }

  function openPrivacy() {
    openPanel('Privacy', function (body) {
      var host = group();
      body.appendChild(host);
      loading(host);
      var blocked = group('Blocked accounts');
      body.appendChild(blocked);
      renderBlockedAccounts(blocked);
      Promise.all([req('/api/settings'), req('/api/settings/privacy'), req('/api/contacts/settings').catch(function () { return { ok: false, body: {} }; })]).then(function (all) {
        host.innerHTML = '';
        var settings = (all[0].body && all[0].body.settings) || {};
        var privacy = (all[1].body && all[1].body.privacy) || {};
        var contacts = (all[2].body && all[2].body) || {};
        function patchContacts(bodyData) {
          return req('/api/contacts/settings', { method: 'PATCH', body: bodyData }).then(function (r) {
            if (!r.ok) toast('Could not save that setting');
          });
        }
        function patch(bodyData) {
          return req('/api/settings', { method: 'PATCH', body: bodyData }).then(function (r) {
            if (!r.ok) toast('Could not save that setting');
          });
        }
        function patchPrivacy(bodyData) {
          return req('/api/settings/privacy', { method: 'PATCH', body: bodyData }).then(function (r) {
            if (!r.ok) toast('Could not save that setting');
          });
        }
        host.appendChild(controlRow('Private account', 'Only approved followers can see your posts and stories.', toggle(settings.isPrivate, function (v) {
          patch({ isPrivate: v }).then(function () { toast(v ? 'Account is now private' : 'Account is now public'); });
        })));
        host.appendChild(selectRow('Story visibility', settings.storyVisibility, [
          ['everyone', 'Everyone'], ['followers', 'Followers'], ['close_friends', 'Close friends'],
        ], function (v) { patch({ storyVisibility: v }).then(function () { toast('Story visibility updated'); }); }));
        host.appendChild(selectRow('Show online status', privacy.showOnline, [
          ['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody'],
        ], function (v) { patchPrivacy({ showOnline: v }); }));
        host.appendChild(selectRow('Show last seen', privacy.showLastSeen, [
          ['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'Nobody'],
        ], function (v) { patchPrivacy({ showLastSeen: v }); }));
        host.appendChild(controlRow('Read receipts', 'Let people know when you have read their messages.', toggle(privacy.readReceipts, function (v) {
          patchPrivacy({ readReceipts: v });
        })));
        host.appendChild(selectRow('Who can find me by phone', contacts.discoverByPhone || 'everyone', [
          ['everyone', 'Everyone'], ['nobody', 'Nobody'],
        ], function (v) { patchContacts({ discoverByPhone: v }).then(function () { toast('Phone discoverability updated'); }); }));
        host.appendChild(controlRow('Contact discovery', 'Find friends from your phone contacts using scrambled phone numbers. Your address book is not uploaded.', toggle(contacts.contactDiscoveryEnabled !== false, function (v) {
          patchContacts({ contactDiscoveryEnabled: v }).then(function () { toast(v ? 'Contact discovery turned on' : 'Contact discovery turned off'); });
        })));
        host.appendChild(controlRow('Phone number for contact matching', 'Add or remove your number in Contacts privacy settings. Numbers are stored only as secure hashes.', action('Open Contacts', function () { if (window.AlixNav) window.AlixNav('/contacts'); else location.href = '/contacts'; })));
      });
    });
  }

  /* ------------------------------------------------------------ security --- */

  function openSecurity() {
    openPanel('Security', function (body) {
      var pw = group('Change password');
      body.appendChild(pw);
      var current = input('Current password', 'password');
      var next = input('New password', 'password');
      var confirm = input('Confirm new password', 'password');
      pw.appendChild(current.wrap);
      pw.appendChild(next.wrap);
      pw.appendChild(confirm.wrap);
      var save = action('Update password', function (btn) {
        if (!current.input.value || !next.input.value) { toast('Fill in both password fields'); return; }
        if (next.input.value !== confirm.input.value) { toast('New passwords do not match'); return; }
        btn.disabled = true;
        req('/api/auth/change-password', {
          method: 'POST',
          body: {
            currentPassword: current.input.value,
            newPassword: next.input.value,
            confirmPassword: confirm.input.value,
          },
        }).then(function (r) {
          btn.disabled = false;
          if (r.ok) {
            current.input.value = next.input.value = confirm.input.value = '';
            toast('Password updated');
          } else {
            toast((r.body && r.body.message) || 'Could not update the password');
          }
        });
      }, { primary: true });
      var pwActions = el('div', 'axs-actions');
      pwActions.appendChild(save);
      pw.appendChild(pwActions);

      var sessions = group();
      body.appendChild(sessions);
      sessions.appendChild(action('Sign out other devices', function (btn) {
        btn.disabled = true;
        req('/api/auth/logout-other-devices', { method: 'POST' }).then(function (r) {
          btn.disabled = false;
          toast(r.ok ? 'Other devices signed out' : 'Could not sign out other devices');
        });
      }));

      var verify = group('Verification');
      body.appendChild(verify);
      loading(verify);
      req('/api/verification/status').then(function (res) {
        verify.innerHTML = '';
        var v = res.body || {};
        if (v.isVerified) {
          note(verify, 'Your account is verified' + (v.badgeColor ? ' (' + v.badgeColor + ' badge)' : '') + '.');
          return;
        }
        if (v.request && v.request.status === 'pending') {
          note(verify, 'Your verification request is under review.');
          return;
        }
        note(verify, 'Gather 16 referrals to earn an emerald verification badge, or tell us why your account should be verified.');
        var reason = el('textarea', 'axs-textarea');
        reason.placeholder = 'Tell us about your account (at least 10 characters)';
        reason.maxLength = 500;
        verify.appendChild(reason);
        var links = input('Links (optional)', 'text');
        verify.appendChild(links.wrap);
        var send = action('Request verification', function (btn) {
          var text = reason.value.trim();
          if (text.length < 10) { toast('Add a short reason first'); return; }
          btn.disabled = true;
          req('/api/verification/request', {
            method: 'POST',
            body: { reason: text, links: links.input.value.trim() },
          }).then(function (r) {
            btn.disabled = false;
            if (r.ok) { verify.innerHTML = ''; note(verify, 'Request sent. We will review it shortly.'); }
            else toast((r.body && r.body.message) || 'Could not send the request');
          });
        }, { primary: true });
        var wrapActions = el('div', 'axs-actions');
        wrapActions.appendChild(send);
        verify.appendChild(wrapActions);
      });
    });
  }

  function input(label, type) {
    var wrap = el('label', 'axs-field');
    var span = el('span', 'axs-field-label');
    span.textContent = label;
    var node = document.createElement('input');
    node.className = 'axs-input';
    node.type = type || 'text';
    wrap.appendChild(span);
    wrap.appendChild(node);
    return { wrap: wrap, input: node };
  }

  /* ------------------------------------------------------- notifications --- */

  function openNotifications() {
    openPanel('Notifications', function (body) {
      if (window.AlixPwa) {
        var browser = group('Install & browser alerts');
        body.appendChild(browser);
        window.AlixPwa.render(browser);
      }
      var host = group();
      body.appendChild(host);
      loading(host);
      req('/api/settings').then(function (res) {
        host.innerHTML = '';
        var n = (res.body && res.body.notifications) || {};
        function patch(key, value) {
          req('/api/settings', { method: 'PATCH', body: key }).then(function (r) {
            if (!r.ok) toast('Could not save that preference');
          });
        }
        var items = [
          ['Likes', 'likes', 'notifyLikes'],
          ['Comments', 'comments', 'notifyComments'],
          ['New followers', 'follows', 'notifyFollows'],
          ['Messages', 'messages', 'notifyMessages'],
        ];
        items.forEach(function (it) {
          host.appendChild(controlRow(it[0], '', toggle(n[it[1]], function (v) {
            var patchBody = {};
            patchBody[it[2]] = v;
            patch(patchBody, v);
          })));
        });
      });
    });
  }

  /* ------------------------------------------------------------- sounds --- */

  function openSounds() {
    openPanel('Sounds & haptics', function (body) {
      var snd = window.AlixSound;
      if (!snd) {
        note(body, 'Sound settings are not available in this browser.');
        return;
      }
      var p = snd.prefs();

      var master = group('Sound effects');
      body.appendChild(master);
      master.appendChild(controlRow('All sounds', 'Cues across the app', toggle(p.enabled, function (v) {
        snd.set({ enabled: v });
      })));
      master.appendChild(controlRow('Haptics', 'Light vibration on taps and calls', toggle(p.haptics, function (v) {
        snd.set({ haptics: v });
      })));
      master.appendChild(selectRow('Volume', String(p.volume), [
        ['0', 'Off'], ['0.35', 'Low'], ['0.7', 'Medium'], ['1', 'High'],
      ], function (v) {
        snd.set({ volume: Number(v) });
        snd.play('messageIn', { force: true });
      }));

      var cats = group('Which sounds');
      body.appendChild(cats);
      snd.categories.forEach(function (item) {
        var row = controlRow(item.label, '', toggle(p[item.key] !== false, function (v) {
          var patch = {};
          patch[item.key] = v;
          snd.set(patch);
          if (v) snd.play(item.cue, { force: true });
        }));
        var preview = action('Preview', function () { snd.play(item.cue, { force: true }); });
        preview.style.marginLeft = 'auto';
        row.appendChild(preview);
        cats.appendChild(row);
      });

      note(body, 'Silent mode and media volume are controlled by your device. ALIX never plays sound when the tab is hidden.');
    });
  }

  /* ---------------------------------------------------------- appearance --- */

  function applyTheme(mode) {
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
  }

  function openAppearance() {
    openPanel('Appearance', function (body) {
      var host = group('Theme');
      body.appendChild(host);
      var current = 'system';
      try { current = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
      [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].forEach(function (opt) {
        var btn = el('button', 'axs-theme' + (opt[0] === current ? ' is-active' : ''));
        btn.type = 'button';
        btn.textContent = opt[1];
        btn.addEventListener('click', function () {
          applyTheme(opt[0]);
          host.querySelectorAll('.axs-theme').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          req('/api/settings', { method: 'PATCH', body: { theme: opt[0] } }).then(function (r) {
            if (!r.ok) toast('Theme saved on this device only');
          });
        });
        host.appendChild(btn);
      });
      note(body, 'System follows your device setting.');
    });
  }

  /* ----------------------------------------------------------- messaging --- */

  function openMessaging() {
    openPanel('Messaging', function (body) {
      var host = group('Chat preferences');
      body.appendChild(host);
      loading(host);
      Promise.all([req('/api/settings'), req('/api/settings/privacy')]).then(function (all) {
        host.innerHTML = '';
        var n = (all[0].body && all[0].body.notifications) || {};
        var p = (all[1].body && all[1].body.privacy) || {};
        host.appendChild(controlRow('Message notifications', 'Get notified when someone messages you.', toggle(n.messages, function (v) {
          req('/api/settings', { method: 'PATCH', body: { notifyMessages: v } });
        })));
        host.appendChild(controlRow('Read receipts', 'Show others when you have read their messages.', toggle(p.readReceipts, function (v) {
          req('/api/settings/privacy', { method: 'PATCH', body: { readReceipts: v } });
        })));
        note(body, 'Message requests and archived chats live in your inbox.');
        var actions = el('div', 'axs-actions');
        actions.appendChild(action('Open messages', function () { go('/messages'); }, { primary: true }));
        body.appendChild(actions);
      });
    });
  }

  /* --------------------------------------------------------- connections --- */

  function openConnections() {
    openPanel('Connections', function (body) {
      var host = group();
      body.appendChild(host);
      loading(host);
      req('/api/users/me').then(function (res) {
        host.innerHTML = '';
        var p = (res.body && res.body.profile) || {};
        var stats = p.stats || {};
        var counts = el('div', 'axs-counts');
        [['Followers', stats.followers || 0, 'followers'], ['Following', stats.following || 0, 'following']].forEach(function (item) {
          var card = el('button', 'axs-count');
          card.type = 'button';
          var n = el('strong');
          n.textContent = item[1];
          var l = el('span');
          l.textContent = item[0];
          card.appendChild(n);
          card.appendChild(l);
          card.addEventListener('click', function () {
            openConnectionsList(item[2], p.username);
          });
          counts.appendChild(card);
        });
        host.appendChild(counts);
        note(body, 'Tap a list to see who you are connected to.');
      });
    });
  }

  function openConnectionsList(kind, username) {
    openPanel(kind === 'followers' ? 'Followers' : 'Following', function (body) {
      var host = group();
      body.appendChild(host);
      loading(host);
      req('/api/users/' + encodeURIComponent(username) + '/' + kind + '?limit=50').then(function (res) {
        host.innerHTML = '';
        var items = (res.body && res.body.items) || [];
        if (!items.length) { note(host, 'No ' + kind + ' yet.'); return; }
        items.forEach(function (item) {
          var row = el('button', 'axs-person');
          row.type = 'button';
          if (item.avatarUrl) {
            var img = document.createElement('img');
            img.src = item.avatarUrl;
            img.alt = '';
            row.appendChild(img);
          } else {
            row.appendChild(el('span', 'axs-person-fallback', (item.fullName || item.username || '?').slice(0, 1).toUpperCase()));
          }
          var text = el('span', 'axs-person-text');
          var n = el('strong');
          n.textContent = item.fullName || item.username;
          var u = el('span');
          u.textContent = '@' + item.username;
          text.appendChild(n);
          text.appendChild(u);
          row.appendChild(text);
          row.addEventListener('click', function () { go('/u/' + encodeURIComponent(item.username)); });
          host.appendChild(row);
        });
      });
    });
  }

  /* ------------------------------------------------------------- storage --- */

  function openStorage() {
    openPanel('Data & Storage', function (body) {
      var media = window.AlixMedia;
      function formatBytes(n) {
        if (media && media.formatBytes) return media.formatBytes(n);
        n = Number(n) || 0;
        if (n > 1048576) return (n / 1048576).toFixed(1) + ' MB';
        if (n > 1024) return Math.round(n / 1024) + ' KB';
        return n + ' B';
      }

      /* ---- offline media + temporary cache ---- */
      var host = group('Media on this device');
      body.appendChild(host);
      var summary = el('p', 'axs-note', 'Checking stored media…');
      host.appendChild(summary);
      var estimateLine = el('p', 'axs-note', '');
      host.appendChild(estimateLine);

      if (media && media.getSettings) {
        var limit = media.getSettings().limitMB;
        var limitOptions = [
          ['50', '50 MB'], ['100', '100 MB'], ['150', '150 MB'], ['300', '300 MB'], ['500', '500 MB'], ['1000', '1 GB'],
        ];
        if (!limitOptions.some(function (o) { return Number(o[0]) === limit; })) {
          limitOptions.push([String(limit), limit + ' MB']);
        }
        host.appendChild(selectRow('Temporary media limit', String(limit), limitOptions, function (value) {
          media.setLimitMB(Number(value)).then(function () {
            toast('Media limit updated');
            render();
          }).catch(function () { toast('Could not update the limit'); });
        }));
      }

      var actions = el('div', 'axs-actions');
      actions.appendChild(action('Clear temporary media', function (btn) {
        btn.disabled = true;
        var work = media && media.clearTemp ? media.clearTemp() : Promise.resolve();
        var keys = window.caches && caches.keys ? caches.keys() : Promise.resolve([]);
        Promise.all([
          work,
          keys.then(function (list) {
            return Promise.all((list || []).map(function (key) {
              return /^alix-media/i.test(key) ? caches.delete(key) : null;
            }));
          }).catch(function () {}),
        ]).then(function () {
          btn.disabled = false;
          toast('Temporary media cleared');
          render();
        }).catch(function () {
          btn.disabled = false;
          toast('Could not clear the cache');
        });
      }));
      actions.appendChild(action('Remove all offline media', function (btn) {
        if (!window.confirm('Remove all media you saved for offline viewing?')) return;
        btn.disabled = true;
        var work = media && media.clearAllOffline ? media.clearAllOffline() : Promise.resolve();
        work.then(function () {
          btn.disabled = false;
          toast('Offline media removed');
          render();
        }).catch(function () {
          btn.disabled = false;
          toast('Could not remove offline media');
        });
      }, { danger: true }));
      host.appendChild(actions);

      var savedHost = group('Saved for offline');
      body.appendChild(savedHost);
      var savedNote = el('p', 'axs-note', '');
      savedHost.appendChild(savedNote);
      var savedList = el('div', 'axs-offline-list');
      savedHost.appendChild(savedList);

      function renderSaved(items) {
        savedList.innerHTML = '';
        if (!items || !items.length) {
          savedNote.textContent = 'No media saved offline yet. Open a photo or video in a chat and tap the bookmark button to keep it on this device.';
          return;
        }
        savedNote.textContent = 'These items stay on this device until you remove them. They are never cleared automatically.';
        items.forEach(function (item) {
          var row = el('div', 'axs-offline-item');
          var info = el('div', 'axs-offline-info');
          var name = el('span', 'axs-offline-name');
          name.textContent = item.name || 'Media';
          var meta = el('span', 'axs-offline-meta');
          var kind = item.kind === 'video' ? 'Video' : (item.kind === 'image' ? 'Photo' : 'File');
          var size = formatBytes(item.size || 0);
          meta.textContent = kind + ' \u00B7 ' + size + (item.hasOriginal ? '' : ' \u00B7 preview only');
          info.appendChild(name);
          info.appendChild(meta);
          var remove = el('button', 'axs-offline-remove', 'Remove');
          remove.type = 'button';
          remove.addEventListener('click', function () {
            remove.disabled = true;
            var work = media && media.remove ? media.remove(item.mediaId) : Promise.resolve();
            work.then(function () {
              toast('Removed from offline media');
              render();
            }).catch(function () {
              remove.disabled = false;
              toast('Could not remove that item');
            });
          });
          row.appendChild(info);
          row.appendChild(remove);
          savedList.appendChild(row);
        });
      }

      function render() {
        if (!media || !media.stats) {
          summary.textContent = 'Media storage is not available in this browser.';
          return;
        }
        Promise.all([media.stats(), media.listSaved()]).then(function (all) {
          if (!document.body.contains(host)) return;
          var st = all[0] || {};
          summary.textContent = 'Offline media: ' + formatBytes(st.savedBytes || 0) + ' (' + (st.savedCount || 0) + ' item' + ((st.savedCount || 0) === 1 ? '' : 's') + ') \u00B7 Temporary cache: ' + formatBytes(st.tempBytes || 0);
          renderSaved(all[1] || []);
          var est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve({});
          est.then(function (e) {
            if (!document.body.contains(host)) return;
            var used = (e && (e.usage || e.quota)) ? formatBytes(e.usage || 0) : '';
            estimateLine.textContent = used ? ('Browser storage used: ' + used + (e.quota ? ' of ' + formatBytes(e.quota) : '')) : '';
          }).catch(function () {});
        }).catch(function () {
          summary.textContent = 'Could not read media storage.';
        });
      }

      render();
      function onMediaChange() {
        if (!document.body.contains(host)) {
          window.removeEventListener('alix-media-change', onMediaChange);
          return;
        }
        render();
      }
      window.addEventListener('alix-media-change', onMediaChange);

      note(body, 'Drafts and your account stay untouched. Temporary media is loaded again as you browse. Offline media is kept until you remove it.');
    });
  }

  /* ---------------------------------------------------------------- help --- */

  function openHelp() {
    openPanel('Help & Support', function (body) {
      var host = group('Common questions');
      body.appendChild(host);
      [
        ['How do referrals work?', 'Share your referral code. When someone joins with it, the referral is counted on your account. Sixteen referrals unlock an emerald verification badge.'],
        ['Who can see my posts?', 'Public accounts share posts with everyone. A private account only shares with approved followers. You can change this in Privacy.'],
        ['How do I delete a post?', 'Open the post, tap the menu in its header, and choose Delete.'],
      ].forEach(function (item) {
        var d = document.createElement('details');
        d.className = 'axs-faq';
        var s = document.createElement('summary');
        s.textContent = item[0];
        var p = el('p');
        p.textContent = item[1];
        d.appendChild(s);
        d.appendChild(p);
        host.appendChild(d);
      });
      var actions = el('div', 'axs-actions');
      var support = document.createElement('a');
      support.className = 'axs-action is-primary';
      support.href = '/support/';
      support.textContent = 'Open Help & Support Centre';
      actions.appendChild(support);
      if (window.AlixOnboarding) {
        var tour = el('button', 'axs-action', 'Replay the Alix tour');
        tour.type = 'button';
        tour.addEventListener('click', function () { window.AlixOnboarding.replay(); });
        actions.appendChild(tour);
      }
      body.appendChild(actions);
    });
  }

  /* --------------------------------------------------------------- about --- */

  function openAbout() {
    openPanel('About', function (body) {
      var host = group();
      body.appendChild(host);
      var name = el('p', 'axs-about-name', 'ALIX');
      host.appendChild(name);
      note(host, 'Version 1.0 · A private social network for our community, built on Cloudflare Workers, D1 and R2.');
      var links = el('div', 'axs-actions');
      var terms = document.createElement('a');
      terms.className = 'axs-action';
      terms.href = '/terms';
      terms.textContent = 'Terms of Use';
      var privacy = document.createElement('a');
      privacy.className = 'axs-action';
      privacy.href = '/privacy';
      privacy.textContent = 'Privacy Policy';
      links.appendChild(terms);
      links.appendChild(privacy);
      body.appendChild(links);
    });
  }

  /* ----------------------------------------------------------- referrals --- */

  function openReferrals() {
    openPanel('Referral Code', function (body) {
      var host = group();
      body.appendChild(host);
      loading(host);
      req('/api/referrals').then(function (res) {
        host.innerHTML = '';
        if (!res.ok) {
          note(host, 'Sign in to see your referral code.');
          return;
        }
        var d = res.body || {};
        var codeBox = el('div', 'axs-code');
        var code = el('strong');
        code.textContent = d.code || '—';
        codeBox.appendChild(code);
        var copy = el('button', 'axs-copy', ICON.copy);
        copy.type = 'button';
        copy.setAttribute('aria-label', 'Copy referral code');
        copy.addEventListener('click', function () {
          copyText(d.code || '');
        });
        codeBox.appendChild(copy);
        host.appendChild(codeBox);
        note(host, 'Anyone who joins ALIX with this code is counted as your referral.');

        var count = Number(d.count) || 0;
        var goal = Number(d.goal) || GOAL;
        var progress = el('div', 'axs-progress');
        var bar = el('span', 'axs-progress-bar');
        bar.style.width = Math.min(100, Math.round(count / goal * 100)) + '%';
        progress.appendChild(bar);
        host.appendChild(progress);
        var stat = el('p', 'axs-progress-label');
        stat.textContent = count + ' of ' + goal + ' referrals' + (count >= goal ? ' · emerald verification unlocked' : '');
        host.appendChild(stat);

        var actions = el('div', 'axs-actions');
        actions.appendChild(action('Share referral link', function () {
          var url = REF_ORIGIN + '/signup/' + encodeURIComponent(d.code || '');
          if (navigator.share) {
            navigator.share({ title: 'Join ALIX', text: 'Join me on ALIX with my referral code', url: url }).catch(function () {});
          } else {
            copyText(url);
          }
        }, { primary: true }));
        host.appendChild(actions);

        if (!d.claimed) {
          var claim = group('Have a referral code?');
          body.appendChild(claim);
          var field = input('Referral code', 'text');
          claim.appendChild(field.wrap);
          var claimActions = el('div', 'axs-actions');
          claimActions.appendChild(action('Apply code', function (btn) {
            var value = field.input.value.trim();
            if (!value) { toast('Enter a referral code'); return; }
            btn.disabled = true;
            req('/api/referrals/claim', { method: 'POST', body: { code: value } }).then(function (r) {
              btn.disabled = false;
              if (r.ok) {
                toast('Referral applied');
                closePanel();
                setTimeout(openReferrals, 260);
              } else {
                toast((r.body && r.body.error) || 'Could not apply that code');
              }
            });
          }, { primary: true }));
          claim.appendChild(claimActions);
        } else {
          note(body, 'You joined with a referral code. Thanks for supporting the community.');
        }
      });
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Copied'); }).catch(function () { toast(text); });
      return;
    }
    toast(text);
  }

  /* ---------------------------------------------------------- attribution --- */

  function readPending() {
    try {
      var raw = localStorage.getItem(REF_PENDING);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.code) return null;
      if (Date.now() - (parsed.at || 0) > 30 * 24 * 60 * 60 * 1000) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function rememberRef(code) {
    if (!code) return;
    try {
      localStorage.setItem(REF_PENDING, JSON.stringify({ code: String(code).trim(), at: Date.now() }));
    } catch (e) {}
  }

  function captureRef() {
    try {
      var params = new URLSearchParams(location.search);
      var ref = params.get('ref');
      if (!ref) return;
      rememberRef(ref);
      params.delete('ref');
      var query = params.toString();
      history.replaceState(history.state, '', location.pathname + (query ? '?' + query : '') + location.hash);
    } catch (e) {}
  }

  /**
   * /signup/<code> and /download/<code> are the shareable referral entry
   * points. They stash the code and land on the registration form; the code is
   * claimed automatically once the new account is signed in.
   */
  function handleReferralLink() {
    var path = location.pathname;
    var match = /^\/(?:signup|download)\/([A-Za-z0-9._-]{2,80})\/?$/.exec(path);
    // Bare /download is the APK download page — only the /download/<code>
    // referral links belong here.
    if (!match && !/^\/signup\/?$/.test(path)) return false;
    if (match) rememberRef(decodeURIComponent(match[1]));
    if (typeof window.AlixNav === 'function') window.AlixNav('/register');
    else location.replace('/register');
    return true;
  }

  function tryClaim() {
    var pending = readPending();
    if (!pending) return;
    if (Date.now() - claimTriedAt < 60 * 1000) return;
    req('/api/referrals').then(function (res) {
      if (!res.ok) return; // not signed in yet; retry on the next route
      claimTriedAt = Date.now();
      if (res.body && res.body.claimed) {
        try { localStorage.removeItem(REF_PENDING); } catch (e) {}
        return;
      }
      return req('/api/referrals/claim', { method: 'POST', body: { code: pending.code } }).then(function (r) {
        if (r.ok) {
          try { localStorage.removeItem(REF_PENDING); } catch (e) {}
          toast('Referral applied');
        } else if (r.status === 409 || r.status === 400) {
          try { localStorage.removeItem(REF_PENDING); } catch (e) {}
        }
      });
    });
  }

  /* --------------------------------------------------------------- route --- */

  /* Admins get an "Admin" row at the top of the settings list, so moderation
     is reachable on a phone without typing /admin. */
  var adminProbe = 0;
  function syncAdminRow() {
    if (adminProbe) return;
    if (!page || !page.isConnected || page.querySelector('.axs-admin-row')) return;
    adminProbe = 1;
    req('/api/verification/status').then(function (res) {
      adminProbe = 0;
      if (!res.ok || !res.body || !res.body.isAdmin) return;
      if (!page || !page.isConnected) return;
      var list = page.querySelector('.axs-list');
      if (!list || list.querySelector('.axs-admin-row')) return;
      var li = el('li', 'axs-admin-row');
      var row = el('a', 'axs-row');
      row.href = '/admin';
      row.setAttribute('data-discover', 'true');
      row.style.textDecoration = 'none';
      row.appendChild(el('span', 'axs-tile', ICON.shield));
      var text = el('span', 'axs-row-text');
      text.appendChild(el('span', 'axs-row-title')).textContent = 'Admin';
      text.appendChild(el('span', 'axs-row-sub')).textContent = 'Moderation, verification and account management';
      row.appendChild(text);
      row.appendChild(el('span', 'axs-row-chev', ICON.chev));
      li.appendChild(row);
      list.insertBefore(li, list.children[1] || null);
    });
  }

  function applyPanelAlias() {
    var path = location.pathname.replace(/\/+$/, '') || '/';
    var target = null;
    if (path === '/referrals' || path === '/settings/referrals') target = openReferrals;
    else if (path === '/settings/security' || path === '/security') target = openSecurity;
    else if (path === '/settings/notifications' || path === '/notifications/settings') target = openNotifications;
    if (!target) return false;
    pendingPanel = target;
    try { history.replaceState(history.state, '', '/settings'); } catch (e) {}
    return true;
  }

  function decorate() {
    if (handleReferralLink()) return;
    applyPanelAlias();
    var on = isSettingsRoute();
    document.documentElement.classList.toggle('alix-settings-v2', on);
    if (on) {
      ensurePage();
      try {
        var accountNotice = sessionStorage.getItem('alix.account.notice');
        if (accountNotice) { sessionStorage.removeItem('alix.account.notice'); toast(accountNotice); }
      } catch (e) {}
      syncAdminRow();
      if (pendingPanel) {
        var open = pendingPanel;
        pendingPanel = null;
        open();
      }
    } else {
      closePanel();
      if (page) {
        var leaving = page;
        page = null;
        // Remove after React commits the next route, so nothing flashes.
        requestAnimationFrame(function () { leaving.remove(); });
      }
    }
    // Claiming runs on every route so the code lands right after sign-up.
    tryClaim();
  }

  // Lets other surfaces (e.g. the feed announcement banner) open
  // Settings → Referral Code directly from another route.
  window.AlixOpenReferrals = function () {
    if (isSettingsRoute()) {
      ensurePage();
      openReferrals();
      return;
    }
    pendingPanel = openReferrals;
    go('/settings');
  };

  captureRef();
  handleReferralLink();
  decorate();
  ['pushState', 'replaceState'].forEach(function (name) {
    var original = history[name];
    if (typeof original !== 'function') return;
    history[name] = function () {
      var result = original.apply(this, arguments);
      decorate();
      setTimeout(decorate, 30);
      return result;
    };
  });
  window.addEventListener('popstate', function () {
    decorate();
    setTimeout(decorate, 30);
  });
})();
