/**
 * Home feed tabs use title case: "For You" / "Following".
 * The bundled label strings are uppercase; normalise the text node instead of
 * restyling with CSS so it stays correct after React re-renders the tabs.
 */
(function () {
  'use strict';
  if (window.__alixHomeTabs) return;
  window.__alixHomeTabs = true;

  var LABELS = { 'FOR YOU': 'For You', FOLLOWING: 'Following' };

  function fix() {
    var buttons = document.querySelectorAll('.alix-feed-filter');
    for (var i = 0; i < buttons.length; i++) {
      var el = buttons[i];
      var current = (el.textContent || '').trim();
      var next = LABELS[current.toUpperCase()];
      if (!next || current === next) continue;
      var textNode = null;
      for (var j = 0; j < el.childNodes.length; j++) {
        if (el.childNodes[j].nodeType === 3 && el.childNodes[j].nodeValue.trim()) {
          textNode = el.childNodes[j];
          break;
        }
      }
      if (textNode) textNode.nodeValue = next;
      else el.textContent = next;
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      fix();
    });
  }

  // Only watch structural changes under body; label swaps come from React
  // replacing nodes, and watching text edits would be needless work.
  new MutationObserver(schedule).observe(document.body, {
    childList: true,
    subtree: true
  });
  schedule();
})();
