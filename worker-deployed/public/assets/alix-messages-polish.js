/**
 * One composer entry point for the messages screen.
 *
 * Previously three controls started a conversation: the rail's "New" chip,
 * the header pencil, and a floating "New group" pill. They are collapsed into
 * a single FAB that offers New chat and New group; both trigger the app's
 * existing, unmodified flows so no behaviour is reimplemented.
 */
(function () {
  'use strict';
  if (window.__alixMessagesPolish) return;
  window.__alixMessagesPolish = true;

  var FAB_ID = 'alix-msg-fab';

  function onMessages() {
    return location.pathname === '/messages' || location.pathname === '/messages/';
  }

  function originalGroupButton() {
    var buttons = document.querySelectorAll('body > button');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if (/^\s*New group\s*$/.test(b.textContent || '') && getComputedStyle(b).position === 'fixed') return b;
    }
    return null;
  }

  function headerCompose() {
    return document.querySelector('main header button[aria-label="New message"]');
  }

  function hide(el) {
    if (el && !el.hasAttribute('data-amx-hidden')) {
      el.setAttribute('data-amx-hidden', '1');
      el.style.display = 'none';
    }
  }

  function closeSheet() {
    var sheet = document.querySelector('.alix-msg-sheet');
    if (sheet) sheet.remove();
  }

  function openSheet() {
    closeSheet();
    var sheet = document.createElement('div');
    sheet.className = 'alix-msg-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Start a conversation');
    var card = document.createElement('div');
    card.className = 'alix-msg-sheet-card';
    card.innerHTML =
      '<div class="alix-msg-sheet-head">Start a conversation</div>' +
      '<button type="button" data-new="chat">' +
        '<span class="alix-msg-sheet-ic"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span>' +
        '<span>New chat<small>Message one person</small></span>' +
      '</button>' +
      '<button type="button" data-new="group">' +
        '<span class="alix-msg-sheet-ic"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></span>' +
        '<span>New group<small>Bring several people together</small></span>' +
      '</button>';
    card.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-new]');
      if (!btn) return;
      var kind = btn.getAttribute('data-new');
      closeSheet();
      if (kind === 'group') {
        var group = originalGroupButton();
        if (group) group.click();
        return;
      }
      // A real page, not an inline account list inside the inbox.
      location.assign('/messages/new/');
    });
    sheet.appendChild(card);
    sheet.addEventListener('click', function (event) {
      if (event.target === sheet) closeSheet();
    });
    document.body.appendChild(sheet);
  }

  function makeFab() {
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = FAB_ID;
    fab.className = 'alix-msg-fab';
    fab.setAttribute('aria-label', 'New message or group');
    fab.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h8"/><path d="M16.6 3.7a2.1 2.1 0 0 1 3 3L8.2 18.1 3.8 19.3l1.2-4.4Z"/></svg>';
    fab.addEventListener('click', openSheet);
    document.body.appendChild(fab);
  }

  function sync() {
    if (!onMessages()) {
      var fab = document.getElementById(FAB_ID);
      if (fab) fab.remove();
      closeSheet();
      return;
    }
    // Collapse the three old entry points.
    hide(originalGroupButton());
    hide(headerCompose());
    var oldChip = Array.prototype.slice.call(document.querySelectorAll('.amx-rail .amx-person')).filter(function (el) {
      return /^\s*New\s*$/.test(el.textContent || '');
    })[0];
    if (oldChip) oldChip.remove();
    if (!document.getElementById(FAB_ID)) makeFab();
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      try { sync(); } catch (e) { /* keep the inbox usable */ }
    }, 120);
  }

  function boot() {
    sync();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('popstate', schedule);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
