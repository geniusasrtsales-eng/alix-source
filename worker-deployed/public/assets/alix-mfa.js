/**
 * ALIX two-factor authentication.
 *
 * - Intercepts the password login response and asks for the second factor
 *   before the app can continue.
 * - Adds a Security card to Settings for email codes and authenticator apps.
 */
(function () {
  'use strict';
  if (window.__alixMfa) return;
  window.__alixMfa = true;

  var nativeFetch = window.fetch.bind(window);

  function api(path, options) {
    var opts = options || {};
    opts.credentials = 'include';
    opts.headers = Object.assign({ accept: 'application/json' }, opts.headers || {});
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    return nativeFetch(path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      });
    });
  }

  /* ------------------------------------------------------------- UI helpers */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function modal(title, body, actions) {
    var host = el('div', 'alix-mfa-modal');
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    var sheet = el('div', 'alix-mfa-sheet');
    var head = el('div', 'alix-mfa-sheet-head');
    head.appendChild(el('h2', 'alix-mfa-sheet-title', title));
    var close = el('button', 'alix-mfa-close', 'Close');
    close.type = 'button';
    close.addEventListener('click', function () { host.remove(); });
    head.appendChild(close);
    sheet.appendChild(head);
    sheet.appendChild(body);
    if (actions && actions.length) {
      var row = el('div', 'alix-mfa-actions');
      actions.forEach(function (a) { row.appendChild(a); });
      sheet.appendChild(row);
    }
    host.appendChild(sheet);
    document.body.appendChild(host);
    return { host: host, close: function () { host.remove(); } };
  }

  function button(label, variant, onClick) {
    var b = el('button', 'alix-mfa-btn' + (variant ? ' is-' + variant : ''), label);
    b.type = 'button';
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }

  function codeInput() {
    var input = el('input', 'alix-mfa-code');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'one-time-code';
    input.maxLength = 11;
    input.placeholder = '000000';
    return input;
  }

  function note(text, cls) {
    return el('p', 'alix-mfa-note' + (cls ? ' ' + cls : ''), text);
  }

  /* --------------------------------------------------------- login challenge */

  function showChallenge(data, finish, cancel) {
    var methods = data.methods || [];
    var code = codeInput();
    var error = note('', 'is-error');
    var body = el('div');
    body.appendChild(note(
      methods.indexOf('totp') !== -1
        ? 'Enter the 6-digit code from Google Authenticator, or use a recovery code.'
        : 'We emailed you a 6-digit code. Enter it below.'
    ));
    body.appendChild(code);
    body.appendChild(error);

    var verifyBtn = button('Verify', 'primary', submit);
    var emailBtn = null;
    if (methods.indexOf('email') !== -1) {
      emailBtn = button('Email me a code', 'ghost', function () {
        emailBtn.disabled = true;
        api('/api/auth/2fa/email/send', { method: 'POST', body: { challengeId: data.challengeId } })
          .then(function (r) {
            if (!r.ok) {
              error.textContent = r.data.error || 'Could not send the email.';
              emailBtn.disabled = false;
              return;
            }
            error.textContent = '';
            body.querySelector('.alix-mfa-hint') && body.querySelector('.alix-mfa-hint').remove();
            body.insertBefore(note('Code sent. It expires in 10 minutes.', 'alix-mfa-hint'), code);
          })
          .catch(function () { error.textContent = 'Network error.'; emailBtn.disabled = false; });
      });
    }

    var view = modal('Two-step verification', body, emailBtn ? [emailBtn, verifyBtn] : [verifyBtn]);
    if (cancel) view.host.querySelector(".alix-mfa-close").addEventListener("click", cancel);
    code.focus();

    function submit() {
      var value = code.value.trim();
      if (!value) return;
      verifyBtn.disabled = true;
      api('/api/auth/2fa/verify', { method: 'POST', body: { challengeId: data.challengeId, code: value } })
        .then(function (r) {
          if (!r.ok) {
            error.textContent = r.data.error || 'That code is not correct.';
            verifyBtn.disabled = false;
            code.select();
            return;
          }
          view.close();
          if (finish) finish();
          else location.replace('/');
        })
        .catch(function () {
          error.textContent = 'Network error. Try again.';
          verifyBtn.disabled = false;
        });
    }

    code.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') submit();
    });
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!/\/api\/auth\/login(?:\?|$)/.test(url)) return nativeFetch(input, init);
    return nativeFetch(input, init).then(function (res) {
      if (!res.ok) return res;
      return res.clone().json().then(function (data) {
        if (!data || !data.mfaRequired) return res;
        if (new Headers(init?.headers).get('X-Alix-Add-Account') === '1') {
          return new Promise(function (resolve) {
            showChallenge(data, function () {
              resolve(new Response(JSON.stringify({ user: true }), { status: 200 }));
            }, function () {
              resolve(new Response(JSON.stringify({ error: { message: 'Verification cancelled' } }), { status: 400 }));
            });
          });
        }
        showChallenge(data);
        // Keep the app's login button pending behind the challenge sheet.
        return new Promise(function () {});
      }).catch(function () { return res; });
    });
  };

  /* --------------------------------------------------------- settings card */

  var status = null;
  var busy = false;

  function refreshStatus() {
    return api('/api/2fa/status').then(function (r) {
      if (r.ok) status = r.data;
      return status;
    });
  }

  function refreshCard() {
    var card = document.querySelector('.alix-mfa-card');
    if (!card || !status) return;
    var emailBtn = card.querySelector('[data-mfa="email"]');
    var totpBtn = card.querySelector('[data-mfa="totp"]');
    var emailState = card.querySelector('[data-mfa-state="email"]');
    var totpState = card.querySelector('[data-mfa-state="totp"]');
    if (!emailBtn || !totpBtn) return;
    emailState.textContent = status.emailEnabled ? 'On' : 'Off';
    totpState.textContent = status.totpEnabled
      ? 'On' + (status.recoveryCount ? ' · ' + status.recoveryCount + ' recovery codes' : '')
      : 'Off';
    emailBtn.textContent = status.emailEnabled ? 'Turn off' : 'Turn on';
    totpBtn.textContent = status.totpEnabled ? 'Manage' : 'Set up';
  }

  function toggleEmail() {
    if (busy) return;
    busy = true;
    api(status.emailEnabled ? '/api/2fa/email/disable' : '/api/2fa/email/enable', { method: 'POST' })
      .then(refreshStatus)
      .then(refreshCard)
      .catch(function () {})
      .then(function () { busy = false; });
  }

  function showRecoveryCodes(codes, view) {
    var body = el('div');
    body.appendChild(note('Save these now. Each code works once and will not be shown again.'));
    var list = el('div', 'alix-mfa-recovery');
    codes.forEach(function (code) { list.appendChild(el('code', '', code)); });
    body.appendChild(list);
    var done = button('I saved these codes', 'primary', function () { view.close(); });
    view.close();
    modal('Recovery codes', body, [done]);
  }

  function setupTotp() {
    if (busy) return;
    busy = true;
    api('/api/2fa/totp/start', { method: 'POST' }).then(function (r) {
      busy = false;
      if (!r.ok) return;
      var body = el('div');
      body.appendChild(note('Add this key in Google Authenticator (or any TOTP app), then enter the 6-digit code it shows.'));
      var secret = el('code', 'alix-mfa-secret', r.data.secret.replace(/(.{4})/g, '$1 ').trim());
      body.appendChild(secret);
      var open = el('a', 'alix-mfa-link', 'Open in authenticator app');
      open.href = r.data.uri;
      body.appendChild(open);
      var code = codeInput();
      var error = note('', 'is-error');
      body.appendChild(code);
      body.appendChild(error);
      var save = button('Turn on', 'primary', function () {
        var value = code.value.trim();
        if (!value) return;
        save.disabled = true;
        api('/api/2fa/totp/enable', { method: 'POST', body: { code: value } }).then(function (res) {
          if (!res.ok) {
            error.textContent = res.data.error || 'That code is not correct.';
            save.disabled = false;
            return;
          }
          view.close();
          refreshStatus().then(refreshCard);
          if (res.data.recoveryCodes) showRecoveryCodes(res.data.recoveryCodes);
        }).catch(function () { error.textContent = 'Network error.'; save.disabled = false; });
      });
      var view = modal('Set up authenticator', body, [save]);
      code.focus();
    }).catch(function () { busy = false; });
  }

  function manageTotp() {
    if (busy) return;
    var body = el('div');
    body.appendChild(note('Enter a current authenticator code or a recovery code to turn off two-step verification.'));
    var code = codeInput();
    var error = note('', 'is-error');
    body.appendChild(code);
    body.appendChild(error);
    var off = button('Turn off', 'danger', function () {
      var value = code.value.trim();
      if (!value) return;
      off.disabled = true;
      api('/api/2fa/totp/disable', { method: 'POST', body: { code: value } }).then(function (res) {
        if (!res.ok) {
          error.textContent = res.data.error || 'That code is not correct.';
          off.disabled = false;
          return;
        }
        view.close();
        refreshStatus().then(refreshCard);
      }).catch(function () { error.textContent = 'Network error.'; off.disabled = false; });
    });
    var view = modal('Authenticator app', body, [off]);
    code.focus();
  }

  function buildCard() {
    var section = el('section', 'alix-card overflow-hidden alix-mfa-card');
    var header = el('header', 'flex items-center gap-2 px-4 py-3');
    header.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9.5 12 1.8 1.8 3.4-3.6"/></svg>';
    header.appendChild(el('h2', 'text-sm font-semibold text-ink', 'Security'));
    section.appendChild(header);

    var rows = el('div', 'divide-y divide-[var(--border)] px-4');

    function row(key, title, sub) {
      var wrap = el('div', 'alix-mfa-row');
      var copy = el('div', 'alix-mfa-copy');
      copy.appendChild(el('p', 'alix-mfa-title', title));
      copy.appendChild(el('p', 'alix-mfa-sub', sub));
      var state = el('span', 'alix-mfa-state');
      state.setAttribute('data-mfa-state', key);
      copy.appendChild(state);
      var btn = button('', 'small');
      btn.setAttribute('data-mfa', key);
      if (key === 'email') btn.addEventListener('click', toggleEmail);
      else btn.addEventListener('click', function () {
        if (status && status.totpEnabled) manageTotp();
        else setupTotp();
      });
      wrap.appendChild(copy);
      wrap.appendChild(btn);
      rows.appendChild(wrap);
      return wrap;
    }

    row('email', 'Email verification codes', 'A 6-digit code sent to your account email on every sign-in.');
    row('totp', 'Authenticator app', 'Google Authenticator or any TOTP app, required on every sign-in.');
    section.appendChild(rows);
    section.appendChild(note('Two-step verification is optional. Turning it on protects your account even if your password is leaked.', 'alix-mfa-foot'));
    return section;
  }

  function ensureCard() {
    if (!/^\/settings\/?$/.test(location.pathname)) return;
    if (!status) return;
    // Never re-render an existing card here: the observer watches the whole
    // body, and rewriting text from inside it would loop on mobile.
    if (document.querySelector('.alix-mfa-card')) return;
    var main = document.querySelector('main');
    if (!main) return;
    var sections = main.querySelectorAll('section.alix-card');
    if (!sections.length) return;
    var card = buildCard();
    // Place Security after Privacy (the first card) and before the rest.
    var anchor = sections[0].nextSibling;
    if (anchor) sections[0].parentNode.insertBefore(card, anchor);
    else sections[0].parentNode.appendChild(card);
    refreshCard();
  }

  function openSecuritySheet() {
    api('/api/2fa/status').then(function (r) {
      if (r.ok) status = r.data;
      var body = el('div', 'alix-mfa-security-sheet');
      var rows = el('div', 'alix-mfa-rows');

      function addRow(key, title, sub, onClick) {
        var row = el('div', 'alix-mfa-row');
        var copy = el('div', 'alix-mfa-copy');
        copy.appendChild(el('p', 'alix-mfa-title', title));
        copy.appendChild(el('p', 'alix-mfa-sub', sub));
        var state = el('span', 'alix-mfa-state');
        state.setAttribute('data-mfa-state', key);
        copy.appendChild(state);
        var btn = button('', 'small', onClick);
        btn.setAttribute('data-mfa', key);
        row.appendChild(copy);
        row.appendChild(btn);
        rows.appendChild(row);
      }

      addRow('email', 'Email verification codes', 'A 6-digit code sent to your account email on every sign-in.', function () {
        toggleEmail();
        setTimeout(function () { view.close(); openSecuritySheet(); }, 500);
      });
      addRow('totp', 'Authenticator app', 'Google Authenticator or any TOTP app, required on every sign-in.', function () {
        view.close();
        if (status && status.totpEnabled) manageTotp(); else setupTotp();
      });
      body.appendChild(rows);
      body.appendChild(note('Two-step verification is optional. Turning it on protects your account even if your password is leaked.', 'alix-mfa-foot-sheet'));
      var view = modal('Security', body, []);
      var card = view.host;
      var emailState = card.querySelector('[data-mfa-state="email"]');
      var totpState = card.querySelector('[data-mfa-state="totp"]');
      var emailBtn = card.querySelector('[data-mfa="email"]');
      var totpBtn = card.querySelector('[data-mfa="totp"]');
      emailState.textContent = status && status.emailEnabled ? 'On' : 'Off';
      totpState.textContent = status && status.totpEnabled ? 'On' : 'Off';
      emailBtn.textContent = status && status.emailEnabled ? 'Turn off' : 'Turn on';
      totpBtn.textContent = status && status.totpEnabled ? 'Manage' : 'Set up';
    }).catch(function () {});
  }

  // The mobile Settings screen uses its own row list; its Security row has no
  // screen behind it yet, so open the real controls from there.
  document.addEventListener('click', function (event) {
    var row = event.target && event.target.closest ? event.target.closest('.axs-row') : null;
    if (!row || !/security/i.test(row.textContent || '')) return;
    if (row.querySelector('.alix-mfa-state')) return;
    event.preventDefault();
    event.stopPropagation();
    openSecuritySheet();
  }, true);

  var kicked = false;
  function bootSettings() {
    if (!/^\/settings\/?$/.test(location.pathname)) {
      kicked = false;
      return;
    }
    if (kicked) return;
    kicked = true;
    refreshStatus().then(function () { ensureCard(); }).catch(function () {});
  }

  bootSettings();
  new MutationObserver(function () {
    if (!/^\/settings\/?$/.test(location.pathname)) return;
    if (!status) { bootSettings(); return; }
    ensureCard();
  }).observe(document.body, { childList: true, subtree: true });
})();
