/* Bottom-sheet ergonomics for the bundled comments/reactions dialogs:
   drag down (from the top of the list) or press Escape to close them. */
(function () {
  'use strict';
  if (window.__alixSheets) return;
  window.__alixSheets = true;

  function sheetFor(node) {
    var dialog = node && node.closest ? node.closest('[role="dialog"]') : null;
    if (!dialog || dialog.className.indexOf('items-end') === -1) return null;
    var sheet = dialog.querySelector('div.relative');
    return sheet ? { dialog: dialog, sheet: sheet } : null;
  }

  function close(sheet) {
    var btn = sheet.querySelector('header button');
    if (btn) {
      btn.setAttribute('aria-label', btn.getAttribute('aria-label') || 'Close');
      btn.click();
      return true;
    }
    var backdrop = sheet.parentElement && sheet.parentElement.querySelector('button');
    if (backdrop) {
      backdrop.click();
      return true;
    }
    return false;
  }

  var drag = null;

  document.addEventListener('touchstart', function (event) {
    var found = sheetFor(event.target);
    if (!found) return;
    var list = found.sheet.querySelector('.overflow-y-auto');
    if (list && list.scrollTop > 0) return;
    drag = { sheet: found.sheet, y: event.touches[0].clientY, dy: 0, active: false };
  }, { passive: true });

  document.addEventListener('touchmove', function (event) {
    if (!drag) return;
    var dy = event.touches[0].clientY - drag.y;
    if (dy <= 0) {
      if (drag.active) {
        drag.sheet.style.transform = '';
        drag.sheet.style.transition = '';
        drag.active = false;
      }
      return;
    }
    if (dy < 8) return;
    drag.active = true;
    drag.dy = dy;
    if (event.cancelable) event.preventDefault();
    drag.sheet.style.transition = 'none';
    drag.sheet.style.transform = 'translateY(' + Math.round(dy) + 'px)';
  }, { passive: false });

  function finish() {
    if (!drag) return;
    var state = drag;
    drag = null;
    if (!state.active) return;
    state.sheet.style.transition = 'transform 0.22s ease-out';
    if (state.dy > 90) {
      close(state.sheet);
    } else {
      state.sheet.style.transform = '';
    }
    setTimeout(function () {
      state.sheet.style.transition = '';
      state.sheet.style.transform = '';
    }, 260);
  }

  document.addEventListener('touchend', finish, { passive: true });
  document.addEventListener('touchcancel', finish, { passive: true });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var dialogs = document.querySelectorAll('[role="dialog"]');
    var last = dialogs[dialogs.length - 1];
    if (!last) return;
    var sheet = last.querySelector('div.relative');
    if (sheet) close(sheet);
  });
})();
