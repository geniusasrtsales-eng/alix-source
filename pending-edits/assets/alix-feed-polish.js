/**
 * Feed control labels.
 *
 * The bundle renders icon-only media controls with no accessible name. This
 * layer names them from their Lucide glyph and marks the current feed tab, so
 * the larger touch targets are also understandable to screen readers.
 */
(function () {
  'use strict';
  if (window.__alixFeedPolish) return;
  window.__alixFeedPolish = true;

  var ICON_LABELS = {
    'lucide-volume-x': 'Unmute video',
    'lucide-volume-2': 'Mute video',
    'lucide-volume-1': 'Mute video',
    'lucide-play': 'Play video',
    'lucide-pause': 'Pause video',
    'lucide-chevron-left': 'Previous media',
    'lucide-chevron-right': 'Next media',
    'lucide-maximize': 'Full screen',
    'lucide-ellipsis': 'More options',
    'lucide-heart': 'Like',
    'lucide-message-circle': 'Comments',
    'lucide-repeat-2': 'Repost',
    'lucide-send': 'Share',
    'lucide-bookmark': 'Save'
  };

  function labelButton(button) {
    if (!button || button.getAttribute('aria-label')) return;
    var icon = button.querySelector('svg');
    if (!icon) return;
    var cls = String(icon.getAttribute('class') || '');
    for (var key in ICON_LABELS) {
      if (cls.indexOf(key) !== -1) {
        button.setAttribute('aria-label', ICON_LABELS[key]);
        button.setAttribute('title', ICON_LABELS[key]);
        return;
      }
    }
  }

  function scan(root) {
    var scope = root || document;
    var buttons = scope.querySelectorAll(
      '.alix-home-posts .alix-feed-card button, .alix-feed-filters button'
    );
    Array.prototype.forEach.call(buttons, labelButton);
    var active = scope.querySelector('.alix-feed-filters .alixx-tab.is-active');
    if (active) active.setAttribute('aria-current', 'page');
    Array.prototype.forEach.call(
      scope.querySelectorAll('.alix-feed-filters .alixx-tab:not(.is-active)'),
      function (tab) { tab.removeAttribute('aria-current'); }
    );
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      try { scan(document); } catch (e) { /* never break the feed */ }
    }, 80);
  }

  function boot() {
    scan(document);
    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
