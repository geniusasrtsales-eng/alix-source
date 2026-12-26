/* Reports only predefined reasons and field names, never registration values. */
(function () {
  'use strict';
  var key = 'alix.registration.diagnostics.v1';
  var allowedFields = ['fullName', 'username', 'email', 'password', 'confirmPassword', 'acceptTerms', '_'];
  var allowedIssues = ['name_required', 'username_short', 'username_invalid', 'username_reserved', 'username_taken', 'email_invalid', 'email_taken', 'password_short', 'password_mismatch', 'terms_required', 'invalid_json'];
  var allowedReasons = ['validation', 'account_limit', 'account_check', 'connection'];
  var queue = [];
  var sending = false;
  var retryTimer = null;
  try {
    var stored = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(stored)) queue = stored.filter(valid).slice(-30).map(function (item) { return { source: item.source, reason: item.reason, fields: item.fields.slice(), issues: item.issues.slice() }; });
  } catch (e) {}
  function valid(item) {
    return item && ['registration_form', 'additional_account'].indexOf(item.source) !== -1 &&
      allowedReasons.indexOf(item.reason) !== -1 && Array.isArray(item.fields) &&
      item.fields.length <= allowedFields.length && item.fields.every(function (f) { return allowedFields.indexOf(f) !== -1; }) &&
      Array.isArray(item.issues) && item.issues.length <= allowedIssues.length && item.issues.every(function (issue) { return allowedIssues.indexOf(issue) !== -1; });
  }
  function save() { try { localStorage.setItem(key, JSON.stringify(queue)); } catch (e) {} }
  function flush() {
    if (sending || !queue.length || !navigator.onLine) return;
    sending = true;
    fetch('/api/auth/register-failure', {
      method: 'POST', credentials: 'same-origin', keepalive: true,
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(queue[0])
    }).then(function (response) {
      if (!response.ok) throw new Error('Diagnostic unavailable');
      queue.shift(); save(); sending = false; flush();
    }).catch(function () {
      sending = false;
      if (!retryTimer) retryTimer = setTimeout(function () { retryTimer = null; flush(); }, 60000);
    });
  }
  window.AlixRegistrationDiagnostics = {
    codes: function (fields) {
      return Object.keys(fields || {}).map(function (field) {
        var msg = String(fields[field]).toLowerCase();
        if (field === 'fullName' && /required/.test(msg)) return 'name_required';
        if (field === 'username') return /taken/.test(msg) ? 'username_taken' : /reserved/.test(msg) ? 'username_reserved' : /at least/.test(msg) ? 'username_short' : 'username_invalid';
        if (field === 'email') return /already exists|already in use/.test(msg) ? 'email_taken' : 'email_invalid';
        if (field === 'password' && /at least/.test(msg)) return 'password_short';
        if (field === 'confirmPassword' && /match/.test(msg)) return 'password_mismatch';
        if (field === 'acceptTerms') return 'terms_required';
        return null;
      }).filter(Boolean);
    },
    record: function (source, reason, fields, issues) {
      var item = { source: source, reason: reason, fields: Array.isArray(fields) ? fields.filter(function (f, i, a) { return allowedFields.indexOf(f) !== -1 && a.indexOf(f) === i; }) : [], issues: Array.isArray(issues) ? issues.filter(function (f, i, a) { return allowedIssues.indexOf(f) !== -1 && a.indexOf(f) === i; }) : [] };
      if (!valid(item)) return;
      queue.push(item); queue = queue.slice(-30); save(); flush();
    }
  };
  window.addEventListener('online', flush);
  flush();
})();
