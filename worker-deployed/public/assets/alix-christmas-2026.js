/* Show this year's Christmas decorations through December 25, local time. */
(function () {
  var timer;

  function update() {
    var now = Date.now();
    var start = new Date(2026, 11, 1).getTime();
    var end = new Date(2026, 11, 26).getTime();
    document.documentElement.classList.toggle('alix-christmas-2026', now >= start && now < end);
    clearTimeout(timer);
    // Recheck on the hour as well as at midnight in case the device clock changes.
    var next = now < start ? start - now : now < end ? end - now : 3600000;
    timer = setTimeout(update, Math.max(1, Math.min(next, 3600000)));
  }

  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  window.addEventListener('focus', update);
  update();
})();
