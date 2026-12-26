/* Keep the card lookup in the same order returned by the feed API. */
(function () {
  'use strict';
  if (window.__alixFeedTracking) return;
  window.__alixFeedTracking = true;
  window.AlixFeed = window.AlixFeed || { items: [] };
  var nativeFetch = window.fetch;
  if (typeof nativeFetch !== 'function') return;
  window.fetch = function (input) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var pending = nativeFetch.apply(this, arguments);
    if (!/\/api\/posts\/feed(\?|$)/.test(url)) return pending;
    return pending.then(function (response) {
      if (!response || !response.ok) return response;
      return response.clone().json().then(function (data) {
        var list = Array.isArray(data) ? data : data && data.items;
        if (!Array.isArray(list)) return response;
        if (!/[?&](cursor|offset|page|before)=/.test(url)) window.AlixFeed.items = [];
        window.AlixFeed.items = window.AlixFeed.items.concat(list);
        return response;
      }).catch(function () { return response; });
    });
  };
})();
