/* ALIX shared link utilities: detection, safe rendering, internal routing,
 * external opening and cached link previews. */
(function () {
  'use strict';
  if (window.AlixLinks) return;

  var INTERNAL_HOST = 'alix.alphaandomegacollege.org';
  var STORE_KEY = 'alix.linkPreviews.v1';
  var STORE_MAX = 160;
  var memory = {};
  var inflight = {};
  var storeLoaded = false;

  function internalHosts() {
    var hosts = [INTERNAL_HOST, 'www.' + INTERNAL_HOST];
    try {
      var h = String(location.hostname || '').toLowerCase();
      if (h && h !== 'localhost' && h !== '127.0.0.1') hosts.push(h);
    } catch (e) {}
    return hosts;
  }

  function loadStore() {
    if (storeLoaded) return;
    storeLoaded = true;
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw) || {};
      Object.keys(parsed).forEach(function (k) {
        var entry = parsed[k];
        if (entry && entry.preview && typeof entry.ts === 'number') {
          memory[k] = entry;
        }
      });
    } catch (e) {}
  }

  function saveStore() {
    try {
      var keys = Object.keys(memory).sort(function (a, b) {
        return (memory[b].ts || 0) - (memory[a].ts || 0);
      });
      var out = {};
      keys.slice(0, STORE_MAX).forEach(function (k) { out[k] = memory[k]; });
      localStorage.setItem(STORE_KEY, JSON.stringify(out));
    } catch (e) {}
  }

  function trimTrailing(raw) {
    var s = String(raw || '');
    var changed = true;
    while (changed && s) {
      changed = false;
      var last = s.charAt(s.length - 1);
      if ('.,;:!?\'"…'.indexOf(last) !== -1) { s = s.slice(0, -1); changed = true; continue; }
      if (last === ')' || last === ']' || last === '}') {
        var open = last === ')' ? '(' : (last === ']' ? '[' : '{');
        var opens = s.split(open).length - 1;
        var closes = s.split(last).length - 1;
        if (closes > opens) { s = s.slice(0, -1); changed = true; }
      }
    }
    return s;
  }

  function parseLink(raw, base, relative) {
    var candidate = trimTrailing(String(raw || '').trim());
    if (!candidate) return null;
    if (!relative && /^www\./i.test(candidate)) candidate = 'https://' + candidate;
    var u;
    try { u = new URL(candidate, base || location.href); } catch (e) { return null; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    var host = String(u.hostname || '').toLowerCase();
    if (!host) return null;
    // Require a real public-looking hostname, so "https://" or "http://foo" is not linkified.
    if (host.indexOf('.') === -1 && !/^\[?[0-9a-f:]+\]?$/i.test(host)) return null;
    if (/\.\./.test(host) || host.charAt(0) === '.' || host.charAt(host.length - 1) === '.') return null;
    var internal = internalHosts().indexOf(host) !== -1;
    return {
      raw: raw,
      text: trimTrailing(String(raw || '').trim()),
      href: u.href,
      url: u,
      internal: internal,
      path: internal ? (u.pathname + u.search + u.hash) : null
    };
  }

  /**
   * Extract all links from text, supporting multiple URLs and ALIX deep-link paths.
   * Each item: {start, end, raw, text, href, url, internal, path}
   */
  function extractLinks(text) {
    text = String(text || '');
    var found = [];
    var seen = {};
    // Absolute http(s) and www links.
    var absRe = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
    var m;
    while ((m = absRe.exec(text))) {
      var raw = m[0];
      var trimmed = trimTrailing(raw);
      if (!trimmed) continue;
      var start = m.index;
      var end = start + trimmed.length;
      // Trim matching trailing punctuation from the end index too.
      end = start + raw.length;
      while (end > start) {
        var ch = text.charAt(end - 1);
        if ('.,;:!?\'"…'.indexOf(ch) !== -1) { end--; continue; }
        if (ch === ')' || ch === ']' || ch === '}') {
          var open = ch === ')' ? '(' : (ch === ']' ? '[' : '{');
          var token = text.slice(start, end);
          if (token.split(ch).length > token.split(open).length) { end--; continue; }
        }
        break;
      }
      var parsed = parseLink(text.slice(start, end), undefined, false);
      if (!parsed) continue;
      var key = start + ':' + end;
      if (seen[key]) continue;
      seen[key] = 1;
      parsed.start = start;
      parsed.end = end;
      found.push(parsed);
    }
    // Recognize ordinary domains in messages without treating email addresses
    // or a fragment inside an already-detected URL as a separate link.
    var bareRe = /(^|[\s([{])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#][^\s<>"'`]*)?)/gi;
    while ((m = bareRe.exec(text))) {
      var bareStart = m.index + m[1].length;
      var bareText = trimTrailing(m[2]);
      var bareEnd = bareStart + bareText.length;
      if (found.some(function (f) { return bareStart < f.end && bareEnd > f.start; })) continue;
      var parsedBare = parseLink('https://' + bareText, undefined, false);
      if (!parsedBare) continue;
      parsedBare.start = bareStart;
      parsedBare.end = bareEnd;
      parsedBare.text = bareText;
      found.push(parsedBare);
    }
    // Relative ALIX deep links: /u/name, /p/id, /reels/id, /circles/..., /stories/...
    var relRe = /(^|[\s(])(\/(?:u|p|reels|circles|stories)\/[A-Za-z0-9_\-\.\/]+(?:\?[^\s<>"'`]*)?(?:#[^\s<>"'`]*)?)/g;
    while ((m = relRe.exec(text))) {
      var lead = m[1] || '';
      var rawRel = m[2] || '';
      var startRel = m.index + lead.length;
      var endRel = startRel + rawRel.length;
      // Trim trailing punctuation.
      while (endRel > startRel && '.,;:!?\'"…'.indexOf(text.charAt(endRel - 1)) !== -1) endRel--;
      rawRel = text.slice(startRel, endRel);
      var parsedRel = parseLink(rawRel, location.origin, true);
      if (!parsedRel) continue;
      var overlaps = found.some(function (f) { return startRel < f.end && endRel > f.start; });
      if (overlaps) continue;
      parsedRel.start = startRel;
      parsedRel.end = endRel;
      parsedRel.internal = true;
      parsedRel.path = parsedRel.url.pathname + parsedRel.url.search + parsedRel.url.hash;
      found.push(parsedRel);
    }
    found.sort(function (a, b) { return a.start - b.start; });
    return found;
  }

  function safeParse(url) {
    if (!url) return null;
    if (url && url.url) return url;
    return parseLink(url, undefined, false);
  }

  function isInternal(url) {
    var p = safeParse(url);
    if (!p) return false;
    if (p.internal) return true;
    return internalHosts().indexOf(String(p.url.hostname || '').toLowerCase()) !== -1;
  }

  function openExternal(href) {
    var p = safeParse(href);
    if (!p) return;
    var target = p.url.href;
    if (window.AlixApp && typeof window.AlixApp.openExternal === 'function') {
      try { window.AlixApp.openExternal(target); return; } catch (e) {}
    }
    // A direct navigation lets mobile operating systems resolve verified links
    // to their installed apps, with the ordinary web URL as the fallback.
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      try { location.assign(target); return; } catch (e) {}
    }
    var win = null;
    try { win = window.open(target, '_blank', 'noopener,noreferrer'); } catch (e) {}
    if (!win) {
      try { location.href = target; } catch (e) {}
    }
  }

  function openLink(href) {
    var p = safeParse(href);
    if (!p) return;
    if (p.internal) {
      var path = p.path || (p.url.pathname + p.url.search + p.url.hash);
      var currentPath = location.pathname + location.search + location.hash;
      if (path === currentPath) return;
      if (window.AlixNav) {
        try { window.AlixNav(path); return; } catch (e) {}
      }
      try { history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); return; } catch (e) {}
      location.href = p.url.href;
      return;
    }
    openExternal(p.url.href);
  }

  function renderText(container, text, opts) {
    opts = opts || {};
    while (container.firstChild) container.removeChild(container.firstChild);
    text = String(text || '');
    var links = extractLinks(text);
    var pos = 0;
    links.forEach(function (link) {
      if (link.start > pos) container.appendChild(document.createTextNode(text.slice(pos, link.start)));
      var a = document.createElement('a');
      a.className = 'alix-chat-link';
      a.href = link.internal ? link.href : link.href;
      a.textContent = text.slice(link.start, link.end);
      a.setAttribute('data-alix-link', '1');
      if (link.internal) {
        a.setAttribute('data-internal', '1');
        a.setAttribute('aria-label', 'Open ' + link.text + ' in ALIX');
      } else {
        a.target = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? '_self' : '_blank';
        a.rel = 'noopener noreferrer nofollow ugc';
        a.setAttribute('data-external', '1');
      }
      a.addEventListener('click', function (event) {
        if (opts.onClick && opts.onClick(link, event) === false) return;
        event.stopPropagation();
        // Native anchor navigation gives the browser an opportunity to resolve
        // external links to installed apps; the Android bridge uses ACTION_VIEW.
        if (!link.internal && !(window.AlixApp && typeof window.AlixApp.openExternal === 'function')) return;
        event.preventDefault();
        openLink(link.href);
      });
      container.appendChild(a);
      pos = link.end;
    });
    if (pos < text.length) container.appendChild(document.createTextNode(text.slice(pos)));
    return links;
  }

  /* ------------------------------------------------------------- previews */
  function canonical(url) {
    try {
      var u = new URL(url, location.href);
      u.hash = '';
      return u.href;
    } catch (e) { return String(url || ''); }
  }

  function domainOf(url) {
    try {
      var host = new URL(url, location.href).hostname.toLowerCase().replace(/^www\./, '');
      return host;
    } catch (e) { return ''; }
  }

  function internalFallback(url) {
    var p = safeParse(url);
    if (!p || !p.internal) return null;
    var path = p.path || p.url.pathname;
    var title = 'ALIX link';
    var desc = 'Open on ALIX';
    var m;
    if ((m = /^\/u\/([^\/?#]+)/.exec(path))) {
      title = '@' + decodeURIComponent(m[1]) + ' on ALIX';
      desc = 'View this profile on ALIX';
    } else if (/^\/p\//.test(path)) {
      title = 'Post on ALIX';
      desc = 'View this post on ALIX';
    } else if (/^\/reels\//.test(path)) {
      title = 'Reel on ALIX';
      desc = 'Watch this reel on ALIX';
    } else if (/^\/circles\//.test(path)) {
      title = 'Circle on ALIX';
      desc = 'Open this Circle on ALIX';
    } else if (/^\/stories\//.test(path)) {
      title = 'Story on ALIX';
      desc = 'View this story on ALIX';
    } else if (/^\/contacts/.test(path)) {
      title = 'Contacts on ALIX';
      desc = 'Open Contacts on ALIX';
    }
    return {
      url: canonical(p.href),
      finalUrl: canonical(p.href),
      title: title,
      description: desc,
      imageUrl: null,
      siteName: 'ALIX',
      domain: 'alix',
      faviconUrl: '/favicon-32.png',
      ok: true,
      internal: true
    };
  }

  function peekPreview(url) {
    loadStore();
    var key = canonical(url);
    var entry = memory[key];
    if (!entry) return null;
    var age = Date.now() - (entry.ts || 0);
    var ttl = entry.preview && entry.preview.ok ? 60 * 60 * 1000 : 5 * 60 * 1000;
    if (age > ttl) return null;
    return entry.preview;
  }

  function getPreview(url) {
    var key = canonical(url);
    var internal = internalFallback(key);
    if (internal) return Promise.resolve(internal);
    var cached = peekPreview(key);
    if (cached) return Promise.resolve(cached);
    if (inflight[key]) return inflight[key];
    inflight[key] = fetch('/api/link-preview?url=' + encodeURIComponent(key), {
      credentials: 'include',
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error((data && data.error && data.error.message) || 'preview failed');
        var preview = data && data.preview;
        if (!preview) throw new Error('preview failed');
        preview.url = key;
        memory[key] = { preview: preview, ts: Date.now() };
        saveStore();
        return preview;
      });
    }).catch(function () {
      var fallback = {
        url: key,
        finalUrl: key,
        title: '',
        description: '',
        imageUrl: null,
        siteName: domainOf(key),
        domain: domainOf(key),
        faviconUrl: null,
        ok: false
      };
      // Do not cache temporary failures for long.
      memory[key] = { preview: fallback, ts: Date.now() - 55 * 60 * 1000 };
      saveStore();
      return fallback;
    }).then(function (result) {
      delete inflight[key];
      return result;
    });
    return inflight[key];
  }

  function copyText(text) {
    text = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function shareText(opts) {
    opts = opts || {};
    var text = opts.text || '';
    var url = opts.url || '';
    var title = opts.title || 'ALIX';
    if (window.AlixApp && typeof window.AlixApp.shareText === 'function') {
      try {
        window.AlixApp.shareText(text + (url ? (text ? '\n' : '') + url : ''));
        return Promise.resolve('native');
      } catch (e) {}
    }
    if (navigator.share) {
      var payload = { title: title, text: text };
      if (url) payload.url = url;
      return navigator.share(payload).then(function () { return 'share'; }).catch(function (err) {
        if (err && err.name === 'AbortError') return 'cancelled';
        return copyText((text ? text + '\n' : '') + url).then(function () { return 'copied'; });
      });
    }
    return copyText((text ? text + '\n' : '') + url).then(function () { return 'copied'; });
  }

  window.AlixLinks = {
    extractLinks: extractLinks,
    renderText: renderText,
    openLink: openLink,
    openExternal: openExternal,
    isInternal: isInternal,
    canonical: canonical,
    domainOf: domainOf,
    getPreview: getPreview,
    peekPreview: peekPreview,
    internalFallback: internalFallback,
    copyText: copyText,
    shareText: shareText,
    parseLink: parseLink
  };
})();
