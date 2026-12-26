(function () {
  'use strict';

  var supportsPush = window.isSecureContext && 'serviceWorker' in navigator &&
    'PushManager' in window && 'Notification' in window;
  var appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var installEvent;
  var config;
  var registration;
  var subscription;
  var active = false;
  var currentDevice = null;
  var browserPreferences = null;
  var offeredAccounts = new Set();
  var offerPending = false;
  function standalone() {
    return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  }
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installEvent = event;
  });

  function request(path, options) {
    return fetch('/api/push/' + path, Object.assign({
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/json' }
    }, options)).then(function (response) {
      if (!response.ok) throw new Error('Browser notifications could not be updated. Try again.');
      return response.status === 204 ? null : response.json();
    });
  }

  function appKey(value) {
    var raw = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '=');
    return Uint8Array.from(raw, function (character) { return character.charCodeAt(0); });
  }

  function refresh() {
    if (!supportsPush || (appleMobile && !standalone())) return Promise.resolve();
    var preferences = request('preferences').then(function (data) {
      browserPreferences = data.preferences;
    }).catch(function () {});
    return Promise.all([request('config'), navigator.serviceWorker.getRegistration('/'), preferences]).then(function (values) {
      config = values[0];
      registration = values[1];
      return registration?.active ? registration.pushManager.getSubscription() : null;
    }).then(async function (sub) {
      subscription = sub;
      currentDevice = null;
      active = false;
      if (!sub || Notification.permission !== 'granted') return;
      var result = await request('status', { method: 'POST', body: JSON.stringify({ endpoint: sub.endpoint }) });
      currentDevice = result.deviceId;
      active = !!result.active;
    }).catch(function () { active = false; });
  }

  async function enable() {
    var expectedAccount = config?.accountId;
    if (!config?.publicKey) throw new Error('Browser notifications are unavailable right now. Try reopening Settings.');
    // Ask directly from the click handler; waiting for the worker can lose the
    // user activation required by installed Home Screen web apps.
    var permission = Notification.permission;
    if (permission === 'default') permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Allow notifications for ALIX in your device or browser settings.');
    var deadline;
    try {
      registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise(function (_, reject) {
          deadline = setTimeout(function () { reject(new Error('Still getting browser alerts ready. Tap Enable to try again.')); }, 5000);
        })
      ]);
    } finally { clearTimeout(deadline); }
    config = await request('config');
    if (config.accountId !== expectedAccount || !config.publicKey) throw new Error('The active account changed. Reopen Settings.');
    subscription = await registration.pushManager.getSubscription();
    var key = appKey(config.publicKey);
    if (subscription && subscription.options?.applicationServerKey) {
      var previous = new Uint8Array(subscription.options?.applicationServerKey);
      if (key.length !== previous.length || key.some(function (byte, i) { return previous[i] !== byte; })) {
        await subscription.unsubscribe();
        subscription = null;
      }
    }
    subscription = subscription || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await request('subscriptions', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Alix-Account': config.accountId },
      body: JSON.stringify(subscription.toJSON()) });
    var status = await request('status', { method: 'POST', body: JSON.stringify({ endpoint: subscription.endpoint }) });
    currentDevice = status.deviceId;
    active = !!status.active;
    window.AlixNotify?.syncBadge();
  }

  async function disable() {
    if (!subscription) return;
    await request('subscriptions', { method: 'DELETE', body: JSON.stringify({ endpoint: subscription.endpoint }) });
    active = false;
    await subscription.unsubscribe();
    subscription = null;
    currentDevice = null;
  }

  function render(host) {
    var label = document.createElement('p');
    label.className = 'axs-note';
    label.setAttribute('role', 'status');
    label.textContent = 'Checking browser notifications…';
    var enableButton = document.createElement('button');
    enableButton.type = 'button';
    enableButton.className = 'axs-action is-primary';
    enableButton.hidden = true;
    var actions = document.createElement('div');
    actions.className = 'axs-actions';
    host.append(label, actions);
    actions.appendChild(enableButton);
    var preferences = document.createElement('div');
    preferences.className = 'alix-push-preferences';
    host.appendChild(preferences);

    async function renderPreferences() {
      if (!host.isConnected) return;
      preferences.replaceChildren();
      try {
        var values = await Promise.all([request('preferences'), request('browser-devices')]);
        if (!host.isConnected) return;
        browserPreferences = values[0].preferences;
        var heading = document.createElement('h3');
        heading.textContent = 'Browser alert preferences';
        preferences.appendChild(heading);
        var categories = [
          ['messages', 'Messages and calls'], ['likes', 'Likes and reactions'],
          ['comments', 'Comments and replies'], ['stories', 'Story interactions'],
          ['mentions', 'Mentions and tags'], ['follows', 'Followers and requests'],
          ['communities', 'Groups and Circles'], ['announcements', 'Announcements and account updates'],
          ['sound', 'Notification sound'], ['messagePreviews', 'Show message previews']
        ];
        categories.forEach(function (item) {
          var row = document.createElement('label'); row.className = 'alix-push-setting';
          var name = document.createElement('span'); name.textContent = item[1];
          var box = document.createElement('input'); box.type = 'checkbox'; box.checked = !!values[0].preferences[item[0]];
          box.addEventListener('change', async function () {
            var next = box.checked; box.disabled = true;
            try { await request('preferences', { method: 'PATCH', body: JSON.stringify({ [item[0]]: next }) }); browserPreferences[item[0]] = next; }
            catch (error) { box.checked = !next; update('Could not save that preference. Try again.'); }
            finally { box.disabled = false; }
          });
          row.append(name, box); preferences.appendChild(row);
        });
        var note = document.createElement('p'); note.className = 'axs-note';
        note.textContent = 'Message previews appear on your lock screen when enabled. Sound also depends on your device settings.';
        preferences.appendChild(note);
        var devices = document.createElement('h3'); devices.textContent = 'Browser devices';
        preferences.appendChild(devices);
        if (!values[1].items.length) {
          var empty = document.createElement('p'); empty.className = 'axs-note'; empty.textContent = 'No browser devices registered.';
          preferences.appendChild(empty);
        }
        values[1].items.forEach(function (device) {
          var row = document.createElement('div'); row.className = 'alix-push-setting';
          var name = document.createElement('span');
          var when = new Date(device.lastUpdated).toLocaleDateString();
          name.textContent = device.device + (device.id === currentDevice ? ' · This device' : '') + ' · ' + when;
          var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'axs-action';
          remove.textContent = 'Remove'; remove.setAttribute('aria-label', 'Remove ' + name.textContent);
          remove.addEventListener('click', async function () {
            remove.disabled = true;
            try {
              if (device.id === currentDevice && subscription) await disable();
              else await request('browser-devices/' + encodeURIComponent(device.id), { method:'DELETE' });
              update(); await renderPreferences();
            } catch (error) { remove.disabled = false; update('Could not remove this device. Try again.'); }
          });
          row.append(name, remove); preferences.appendChild(row);
        });
      } catch (error) {
        var failed = document.createElement('p'); failed.className = 'axs-note';
        failed.textContent = 'Could not load alert preferences or devices. Reopen this page to retry.';
        preferences.appendChild(failed);
      }
    }

    function update(message) {
      enableButton.disabled = false;
      enableButton.textContent = active ? 'Turn off on this device' : 'Enable browser notifications';
      enableButton.hidden = !supportsPush || !config?.publicKey || (appleMobile && !standalone());
      if (message) label.textContent = message;
      else if (appleMobile && !standalone()) {
        label.textContent = 'On iPhone or iPad, open ALIX in Safari, tap Share → Add to Home Screen, and turn on Open as Web App if shown. Open ALIX from its icon and return here to enable alerts (iOS/iPadOS 16.4 or later).';
      } else if (!supportsPush) label.textContent = 'This browser does not support background alerts. In-app notifications still work.';
      else if (Notification.permission === 'denied') label.textContent = 'Notifications are blocked. Allow ALIX in your device or browser notification settings, then return here.';
      else if (active) label.textContent = 'Browser alerts are on for this account. Manage lock screen previews below.';
      else if (!config?.publicKey) label.textContent = 'Browser alerts are unavailable right now. In-app notifications still work.';
      else label.textContent = 'Get alerts for messages, missed calls and activity when ALIX is closed.';
    }

    if (installEvent && !standalone()) {
      var install = document.createElement('button');
      install.className = 'axs-action';
      install.type = 'button';
      install.textContent = 'Install ALIX';
      install.addEventListener('click', async function () {
        if (!installEvent) return;
        var prompt = installEvent;
        installEvent = null;
        install.hidden = true;
        await prompt.prompt().catch(function () {});
      });
      actions.appendChild(install);
    }
    enableButton.addEventListener('click', async function () {
      enableButton.disabled = true;
      try {
        if (active) await disable();
        else await enable();
        update();
        renderPreferences();
      } catch (error) {
        update(error?.message || 'Could not update browser notifications.');
      }
    });
    refresh().then(function () { update(); renderPreferences(); });
  }

  async function offer(accountId) {
    if (!accountId || offerPending || offeredAccounts.has(accountId) || !supportsPush ||
        (appleMobile && !standalone()) || Notification.permission !== 'default') return;
    var key = 'alix.push-offer.v1.' + accountId;
    try { if (localStorage.getItem(key)) return; } catch (e) {}
    offerPending = true;
    try { await refresh(); } finally { offerPending = false; }
    if (location.pathname !== '/' || document.querySelector('dialog[open]') ||
        !config?.publicKey || config.accountId !== accountId || Notification.permission !== 'default') return;
    offeredAccounts.add(accountId);
    var node = document.createElement('dialog'); node.className = 'alix-push-offer';
    node.setAttribute('aria-labelledby', 'alix-push-offer-title');
    var panel = document.createElement('div');
    var title = document.createElement('h2'); title.id = 'alix-push-offer-title'; title.textContent = 'Stay in the loop';
    var copy = document.createElement('p');
    copy.textContent = 'Get alerts for messages, replies and activity, even when ALIX is closed. Choose what you receive in Settings.';
    var actions = document.createElement('div'); actions.className = 'alix-push-offer-actions';
    var later = document.createElement('button'); later.type='button'; later.textContent='Not now';
    var yes = document.createElement('button'); yes.type='button'; yes.textContent='Enable notifications';
    var status = document.createElement('p'); status.setAttribute('role','status');
    actions.append(later, yes); panel.append(title, copy, status, actions); node.append(panel);
    function dismiss() {
      try { localStorage.setItem(key,'done'); } catch (e) {}
      node.close(); node.remove();
    }
    later.onclick = dismiss;
    node.addEventListener('cancel', function (event) { event.preventDefault(); dismiss(); });
    yes.onclick = async function () {
      yes.disabled = true;
      try { await enable(); dismiss(); }
      catch (error) { status.textContent = error?.message || 'Could not enable alerts. Try again in Settings.'; yes.disabled = false; }
    };
    document.body.appendChild(node); node.showModal();
  }
  window.AlixPwa = { render: render, offer: offer, pushActive: function () { return active; }, notificationPrefs: function () { return browserPreferences; } };
  if (supportsPush && Notification.permission === 'granted') refresh();
})();
