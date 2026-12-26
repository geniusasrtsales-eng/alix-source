/**
 * Make the For You feed complete.
 *
 * The bundled For You request asks for mode=recommended, which the API builds
 * by excluding your own posts and every creator you follow. That leaves real
 * posts out of the feed. Route that tab to the ranked home mode instead: every visible post
 * from every public account (plus followed private accounts), newest first,
 * paginated normally. The Following tab uses the same tie breakers.
 */
(function () {
  'use strict';
  if (window.__alixFeedAll) return;
  window.__alixFeedAll = true;

  var nativeFetch = window.fetch;
  if (typeof nativeFetch !== 'function') return;

  window.fetch = function (input, init) {
    var url = '';
    try {
      url = typeof input === 'string' ? input : (input && input.url) || '';
    } catch (err) {}

    if (/\/api\/posts\/feed(\?|$)/.test(url) && /[?&]mode=(recommended|following)(&|$)/.test(url)) {
      var nextUrl = url.replace(/([?&])mode=(recommended|following)(?=&|$)/, function (_, prefix, mode) {
        return prefix + 'mode=' + (mode === 'recommended' ? 'rotate' : 'rotate_following');
      });
      if (typeof input === 'string') return nativeFetch.call(this, nextUrl, init);
      try { return nativeFetch.call(this, new Request(nextUrl, input)); } catch (err) {}
    }
    return nativeFetch.apply(this, arguments);
  };
})();
