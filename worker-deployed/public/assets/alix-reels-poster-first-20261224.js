/* ALIX Reels — full-screen viewer modelled on Facebook Reels.
 * Replaces the native reels screen on /reels only; existing app routes,
 * auth, API and navigation are untouched. */
(function () {
  'use strict';
  if (window.AlixReels && window.AlixReels.__v) return;

  var VERSION = '1';
  var ORIGIN = location.origin;
  var HIDDEN_KEY = 'alix.reels.hidden';

  /* ------------------------------------------------------------------ */
  /* small helpers                                                       */
  /* ------------------------------------------------------------------ */

  function el(tag, cls, attrs) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) node.setAttribute(k, attrs[k]);
    return node;
  }

  function svg(paths, size, extra) {
    var s = size || 24;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="' +
      (extra && extra.fill ? extra.fill : 'none') + '" stroke="' +
      (extra && extra.stroke ? extra.stroke : 'currentColor') + '" stroke-width="' +
      (extra && extra.width ? extra.width : 1.9) + '" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }

  var ICON = {
    back: svg('<path d="M15 18l-6-6 6-6"/>', 22),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>', 21),
    more: svg('<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>', 22),
    heart: svg('<path d="M12 20.3s-7.6-4.6-7.6-9.6a4.3 4.3 0 0 1 7.6-2.7 4.3 4.3 0 0 1 7.6 2.7c0 5-7.6 9.6-7.6 9.6Z"/>', 28),
    heartFill: svg('<path d="M12 20.3s-7.6-4.6-7.6-9.6a4.3 4.3 0 0 1 7.6-2.7 4.3 4.3 0 0 1 7.6 2.7c0 5-7.6 9.6-7.6 9.6Z"/>', 28, { fill: '#F0284A', stroke: '#F0284A' }),
    comment: svg('<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-3.1-.5L4 21l1.3-4.2A8.3 8.3 0 0 1 3.6 11.5 8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/>', 27),
    share: svg('<path d="M21.5 3.5 2.9 10.4c-.8.3-.8 1.5.1 1.7l7 2 2 7c.2.9 1.4.9 1.7.1L21.5 3.5Z"/><path d="M10.2 14.2 21.5 3.5"/>', 26),
    bookmark: svg('<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.3L5 21V4.5a1 1 0 0 1 1-1Z"/>', 26),
    bookmarkFill: svg('<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.3L5 21V4.5a1 1 0 0 1 1-1Z"/>', 26, { fill: '#fff', stroke: '#fff' }),
    music: svg('<circle cx="7" cy="18" r="2.6"/><circle cx="18" cy="16" r="2.6"/><path d="M9.6 18V7.5l11-2.2V16"/>', 15),
    sound: svg('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>', 20),
    soundOff: svg('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/>', 20),
    close: svg('<path d="M18 6 6 18M6 6l12 12"/>', 22),
    plus: svg('<path d="M12 5v14M5 12h14"/>', 14, { width: 2.6 }),
    check: svg('<path d="M20 6 9 17l-5-5"/>', 16, { width: 2.6 }),
    play: svg('<path d="M7 4.5v15l13-7.5-13-7.5Z" fill="currentColor" stroke="none"/>', 54),
    pause: svg('<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>', 54),
    link: svg('<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1L11 4.9"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1L13 19.1"/>', 22),
    send: svg('<path d="M21.5 3.5 2.9 10.4c-.8.3-.8 1.5.1 1.7l7 2 2 7c.2.9 1.4.9 1.7.1L21.5 3.5Z"/>', 22),
    chat: svg('<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-3.1-.5L4 21l1.3-4.2A8.3 8.3 0 0 1 3.6 11.5 8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z"/>', 22),
    mute: svg('<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M16 9l5 6"/><path d="M21 9l-5 6"/>', 20),
    unseen: svg('<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="2.6"/>', 20)
  };

  // Same seal badge the feed and profiles use, tinted by the account's badge colour.
  var BADGE_COLORS = {
    blue: '#57A8FF',
    gold: '#F5B62E',
    green: '#16C784',
    purple: '#9333EA',
    violet: '#8B5CF6',
    red: '#F87171',
    grey: '#9CA3AF',
    gray: '#9CA3AF'
  };
  function verifiedBadge(color) {
    var palette = window.AlixBadge;
    var tint = palette ? palette.color(color) : (BADGE_COLORS[String(color || '').toLowerCase()] || BADGE_COLORS.blue);
    var ink = palette ? palette.ink(tint) : (tint === BADGE_COLORS.gold || tint === BADGE_COLORS.green ? '#0b1526' : '#fff');
    return '<span class="axr-verified" role="img" aria-label="Verified account" title="Verified account">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path fill="' + tint + '" stroke="rgba(255,255,255,.62)" stroke-width=".85" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81C14.67 2.63 13.43 1.75 12 1.75s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34Z"/><path fill="' + ink + '" d="m10.59 15.58-3.09-3.09 1.41-1.41 1.68 1.68 4.56-4.56 1.41 1.41-5.97 5.97Z"/></svg></span>';
  }

  function fmt(n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.0', '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1).replace('.0', '') + 'K';
    return n > 0 ? String(n) : '';
  }

  function timeAgo(iso) {
    var then = new Date(iso).getTime();
    if (!then) return '';
    var s = Math.max(1, Math.round((Date.now() - then) / 1000));
    if (s < 60) return s + 's';
    var m = Math.round(s / 60);
    if (m < 60) return m + 'm';
    var h = Math.round(m / 60);
    if (h < 24) return h + 'h';
    var d = Math.round(h / 24);
    if (d < 7) return d + 'd';
    var w = Math.round(d / 7);
    if (w < 5) return w + 'w';
    var mo = Math.round(d / 30);
    if (mo < 12) return mo + 'mo';
    return Math.round(d / 365) + 'y';
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.body) headers['content-type'] = 'application/json';
    return fetch(path, {
      method: opts.method || (opts.body ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers: headers,
      signal: opts.signal,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var err = new Error((data && data.error && data.error.message) || 'Request failed');
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function hiddenIds() {
    try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')); } catch (e) { return new Set(); }
  }
  function hideId(id) {
    var set = hiddenIds(); set.add(id);
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(Array.from(set).slice(-200))); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* styles                                                              */
  /* ------------------------------------------------------------------ */

  var CSS = [
    '.axr-root{position:fixed;inset:0;z-index:99970;background:#000;color:#fff;font-family:inherit;overflow:hidden;display:flex;justify-content:center;overscroll-behavior:contain}',
    '.axr-root *{box-sizing:border-box}',
    '.axr-feed{position:relative;height:100%;width:100%;max-width:calc(100dvh * 0.5625);overflow-y:auto;overflow-x:hidden;overscroll-behavior-y:contain;scroll-snap-type:y mandatory;scroll-behavior:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;background:#000}',
    '.axr-feed.is-comments-open{overflow-y:hidden;overscroll-behavior:none}',
    '.axr-feed::-webkit-scrollbar{display:none}',
    '.axr-desktop-bg{pointer-events:none;position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 50%,#0c0c0c 0%,#000 70%)}',
    '@media (min-width:900px){.axr-root{background:#000}.axr-feed{max-width:calc(100dvh * 0.5625 + 140px);box-shadow:0 0 0 1px rgba(255,255,255,.05)}}',
    '.axr-slide{position:relative;height:100%;width:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;background:#000}',
    '.axr-stage{position:absolute;inset:0;overflow:hidden;background:#000}',
    '.axr-video:not(.ready){opacity:0}',
    '.axr-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:block}',
    '.axr-scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgba(0,0,0,.82) 0%,rgba(0,0,0,.68) 25%,rgba(0,0,0,0) 50%),linear-gradient(to left,rgba(0,0,0,.6) 0%,rgba(0,0,0,.35) 13%,rgba(0,0,0,0) 38%),linear-gradient(to bottom,rgba(0,0,0,.64) 0%,rgba(0,0,0,0) 24%)}',
    '.axr-meta,.axr-tabs{padding:8px 10px}',
    '.axr-count,.axr-rail-label{padding:2px 5px;color:#fff}',
    '.axr-root :is(.axr-meta,.axr-tabs,.axr-count,.axr-rail-label),.axr-root :is(.axr-meta,.axr-tabs) *{text-shadow:none;-webkit-text-stroke:0}',
    '.axr-rail-btn>svg{background-color:rgba(0,0,0,.72);border-radius:50%;padding:5px;box-sizing:content-box}',
    /* top bar */
    '.axr-top{position:absolute;top:0;left:0;right:0;z-index:6;padding:calc(env(safe-area-inset-top) + 6px) 8px 0;display:flex;align-items:center;gap:6px;max-width:calc(100dvh * 0.5625);width:100%;margin:0 auto;pointer-events:none}',
    '.axr-top>*{pointer-events:auto}',
    '.axr-iconbtn{width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.32);color:#fff;display:grid;place-items:center;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:background .16s}',
    '.axr-iconbtn:hover{background:rgba(0,0,0,.5)}.axr-iconbtn:active{transform:scale(.94)}',
    '.axr-tabs{flex:1;display:flex;justify-content:center;gap:26px;font-size:15px;font-weight:600;letter-spacing:-.01em}',
    '.axr-tab{position:relative;border:0;background:none;color:rgba(255,255,255,.68);font:inherit;padding:8px 2px;cursor:pointer}',
    '.axr-tab.is-active{color:#fff}',
    '.axr-tab.is-active::after{content:"";position:absolute;left:0;right:0;bottom:1px;height:3px;border-radius:2px;background:#16C784}',
    '.axr-topright{display:flex;gap:2px;align-items:center}',
    /* right rail */
    '.axr-rail{position:absolute;right:6px;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:5;display:flex;flex-direction:column;align-items:center;gap:16px;width:64px}',
    '.axr-rail-btn{display:flex;flex-direction:column;align-items:center;gap:4px;border:0;background:none;color:#fff;font:inherit;cursor:pointer;padding:2px;transition:transform .14s}',
    '.axr-rail-btn:active{transform:scale(.9)}',
    '.axr-rail-btn.liked svg{animation:axr-pop .34s ease}',
    '.axr-count{font-size:12.5px;font-weight:600;letter-spacing:-.01em;color:#fff}',
    '.axr-rail-label{font-size:11.5px;font-weight:600;color:rgba(255,255,255,.92)}',
    '.axr-avatar-wrap{position:relative;margin-bottom:2px}',
    '.axr-avatar{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.92);background:#243447;display:grid;place-items:center;font-weight:700;font-size:16px;color:#04231A;background:linear-gradient(135deg,#7BE3B4,#16C784);cursor:pointer;overflow:hidden}',
    '.axr-avatar img{width:100%;height:100%;object-fit:cover;display:block}',
    '.axr-follow-badge{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);width:22px;height:22px;border-radius:50%;background:#16C784;color:#04231A;display:grid;place-items:center;border:2px solid #000;cursor:pointer}',
    '.axr-follow-badge.is-following{background:rgba(255,255,255,.22);color:#fff}',
    /* audio disc */
    '.axr-disc{width:44px;height:44px;border-radius:50%;background:conic-gradient(#1b1b1b,#333,#1b1b1b,#333,#1b1b1b);display:grid;place-items:center;border:2px solid rgba(255,255,255,.85);box-shadow:0 2px 10px rgba(0,0,0,.45);cursor:pointer;animation:axr-spin 6s linear infinite;animation-play-state:paused}',
    '.axr-disc.is-playing{animation-play-state:running}',
    '.axr-disc .axr-disc-art{width:36px;height:36px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#101010;color:#fff}',
    '.axr-disc img{width:100%;height:100%;object-fit:cover}',
    /* bottom-left meta */
    '.axr-meta{position:absolute;left:12px;right:78px;bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:5;display:flex;flex-direction:column;gap:7px}',
    '.axr-byline{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.axr-public-globe{display:inline-flex;color:#fff;flex:none}',
    '.axr-user{font-size:14.5px;font-weight:700;letter-spacing:-.01em;color:#fff;text-decoration:none;display:inline-flex;align-items:center;gap:4px}',
    '.axr-sep{width:3px;height:3px;border-radius:50%;background:rgba(255,255,255,.7)}',
    '.axr-follow-link{background:none;border:0;color:#fff;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;padding:0}',
    '.axr-follow-link.is-following{color:rgba(255,255,255,.75);font-weight:600}',
    '.axr-views{font-size:12px;color:#fff;font-weight:600}',
    '.axr-caption{margin:0;font-size:13.5px;line-height:1.35;color:rgba(255,255,255,.96);white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.axr-caption.is-open{display:block;-webkit-line-clamp:unset;max-height:32vh;overflow:auto}',
    '.axr-more-link{background:none;border:0;color:rgba(255,255,255,.72);font:inherit;font-size:13px;font-weight:600;padding:0;cursor:pointer;align-self:flex-start}',
    '.axr-tag{color:#fff;font-weight:600;text-decoration:none}',
    '.axr-audio{display:flex;align-items:center;gap:6px;max-width:100%;color:#fff;border:0;background:none;padding:0;cursor:pointer;font:inherit}',
    '.axr-audio-text{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:12.5px;font-weight:500;color:rgba(255,255,255,.94);max-width:min(58vw,300px)}',
    '.axr-audio-text b{font-weight:600}',
    /* opacity helper */
    '.axr-muted{color:rgba(255,255,255,.7)}',
    /* video tap layers */
    '.axr-tap{position:absolute;inset:0;z-index:2;background:none;border:0;padding:0;cursor:pointer}',
    '.axr-playflash{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(.8);opacity:0;color:#fff;z-index:3;pointer-events:none;transition:opacity .18s,transform .18s;filter:drop-shadow(0 2px 10px rgba(0,0,0,.5))}',
    '.axr-playflash.show{opacity:.92;transform:translate(-50%,-50%) scale(1)}',
    /* per-video loading state */
    '.axr-loader{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:linear-gradient(180deg,rgba(6,10,20,.45),rgba(6,10,20,.7));pointer-events:none;opacity:1;transition:opacity .28s ease}',
    '.axr-video-error:not([hidden]){position:absolute;inset:0;z-index:4;display:grid;place-items:center;pointer-events:none}',
    '.axr-video-error button{pointer-events:auto;padding:.75rem 1rem;border-radius:12px;background:#152130;color:#fff;border:1px solid #ffffff70}',
    '.axr-loader.is-hidden{opacity:0;visibility:hidden}',
    '.axr-loader-ring{width:46px;height:46px;border-radius:50%;border:2.5px solid rgba(255,255,255,.18);border-top-color:#48e0b0;border-right-color:rgba(72,224,176,.45);animation:axr-spin .9s linear infinite;box-shadow:0 0 18px rgba(72,224,176,.25)}',
    '.axr-loader-text{font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.82)}',
    /* persistent paused control */
    '.axr-paused{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);z-index:5;display:none;flex-direction:column;align-items:center;gap:8px;border:0;background:none;color:#fff;cursor:pointer;padding:10px 14px;opacity:0;transition:opacity .2s ease,transform .24s cubic-bezier(.22,1,.36,1);pointer-events:none}',
    '.axr-paused.show{display:flex;opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}',
    '.axr-paused-icon{display:grid;place-items:center;width:74px;height:74px;border-radius:50%;background:rgba(8,12,22,.5);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 34px rgba(0,0,0,.45)}',
    '.axr-paused-icon svg{width:34px;height:34px}',
    '.axr-paused span{font-size:10.5px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.92)}',
    /* muted hint pointing at the sound button */
    '.axr-mutehint{position:absolute;top:46px;left:50%;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:2px;pointer-events:none;white-space:nowrap}',
    '.axr-root.is-muted .axr-mutehint{display:flex}',
    '.axr-mutehint-arrow{color:#48e0b0;animation:axr-bob 1.5s ease-in-out infinite;filter:drop-shadow(0 2px 6px rgba(0,0,0,.55))}',
    '.axr-mutehint-label{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:rgba(8,12,22,.62);border:1px solid rgba(72,224,176,.4);padding:3px 8px;border-radius:999px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
    '@keyframes axr-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}',
    '.axr-heartburst{position:absolute;z-index:4;pointer-events:none;color:#F0284A;opacity:0;transform:translate(-50%,-50%) scale(.4);filter:drop-shadow(0 3px 12px rgba(0,0,0,.4))}',
    '.axr-heartburst.go{animation:axr-burst .85s ease-out forwards}',
    '@keyframes axr-burst{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-12deg)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(4deg)}55%{opacity:1;transform:translate(-50%,-60%) scale(1)}100%{opacity:0;transform:translate(-50%,-120%) scale(.9)}}',
    '@keyframes axr-pop{0%{transform:scale(1)}45%{transform:scale(1.25)}100%{transform:scale(1)}}',
    '@keyframes axr-spin{to{transform:rotate(360deg)}}',
    /* progress */
    '.axr-progress{position:absolute;left:0;right:0;bottom:0;height:18px;z-index:8;opacity:0;transition:opacity .2s;cursor:pointer;touch-action:none;display:flex;align-items:flex-end}',
    '.axr-progress.show{opacity:1}',
    '.axr-progress .axr-track{position:relative;width:100%;height:3px;background:rgba(255,255,255,.24);overflow:visible}',
    '.axr-progress i{display:block;height:100%;width:0;background:#fff;border-radius:2px}',
    '.axr-progress .axr-knob{position:absolute;top:50%;left:0;width:11px;height:11px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 1px 4px rgba(0,0,0,.5);pointer-events:none}',
    '.axr-progress.is-dragging .axr-track{height:5px}',
    /* loading / empty */
    '.axr-state{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:32px;color:rgba(255,255,255,.8);z-index:1}',
    '.axr-state h3{margin:0 0 6px;font-size:16px;font-weight:650;color:#fff}',
    '.axr-state p{margin:0 0 14px;font-size:13px;line-height:1.4}',
    '.axr-state button{border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;border-radius:10px;padding:8px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}',
    '.axr-spinner{width:26px;height:26px;border:2.5px solid rgba(255,255,255,.22);border-top-color:#fff;border-radius:50%;animation:axr-spin .8s linear infinite;margin:0 auto 10px}',
    /* bottom sheets / panels */
    '.axr-scrim-layer{position:fixed;inset:0;z-index:99980;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}',
    '.axr-scrim-layer.is-center{align-items:center}',
    '.axr-sheet{width:100%;max-width:560px;background:#16181c;color:#fff;border-radius:16px 16px 0 0;max-height:78vh;display:flex;flex-direction:column;animation:axr-up .22s ease;overflow:hidden;padding-bottom:env(safe-area-inset-bottom)}',
    '@media (min-width:720px){.axr-sheet{border-radius:14px;margin-bottom:4vh;max-height:72vh}}',
    '@media (prefers-reduced-motion:reduce){.axr-sheet,.axr-disc,.axr-mutehint-arrow,.axr-spinner,.axr-loader-ring,.axr-heartburst.go,.axr-rail-btn.liked svg{animation:none}}',
    '@keyframes axr-up{from{transform:translateY(18px);opacity:.6}to{transform:translateY(0);opacity:1}}',
    '.axr-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px 10px;border-bottom:1px solid rgba(255,255,255,.08)}',
    '.axr-sheet-head h3{margin:0;font-size:15px;font-weight:650;letter-spacing:-.01em}',
    '.axr-sheet-head .axr-sub{font-size:12px;color:rgba(255,255,255,.6);font-weight:500}',
    '.axr-sheet-close{border:0;background:rgba(255,255,255,.08);color:#fff;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;cursor:pointer}',
    '.axr-sheet-body{overflow:auto;-webkit-overflow-scrolling:touch;flex:1;min-height:0}',
    '.axr-share-list{padding:6px;display:flex;flex-direction:column;gap:2px}',
    '.axr-share-item{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:10px;background:none;border:0;color:#fff;font:inherit;font-size:14px;text-align:left;cursor:pointer}',
    '.axr-share-item:hover{background:rgba(255,255,255,.07)}',
    '.axr-share-item .axr-share-ic{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.1);display:grid;place-items:center;flex:0 0 auto}',
    '.axr-share-item small{display:block;color:rgba(255,255,255,.55);font-size:11.5px;margin-top:1px}',
    '.axr-comments{display:flex;flex-direction:column;flex:1;min-height:0}',
    '.axr-comments-sheet{height:min(78dvh, 560px);max-height:min(78dvh, 560px)}',
    '.axr-comments-sheet .axr-sheet-body{overflow:hidden}',
    '.axr-comment-list{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:12px 16px 6px;display:flex;flex-direction:column;gap:14px}',
    '.axr-comment-more{flex:none;align-self:center;border:0;border-radius:12px;padding:10px 16px;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}',
    '.axr-comment{display:flex;flex:none;gap:10px;align-items:flex-start}',
    '.axr-comment .axr-cavatar{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#26333f;display:grid;place-items:center;font-size:12px;font-weight:700;color:#04231A;background:linear-gradient(135deg,#7BE3B4,#16C784);overflow:hidden}',
    '.axr-cavatar img{width:100%;height:100%;object-fit:cover}',
    '.axr-cbody{min-width:0;flex:1}',
    '.axr-cmeta{display:flex;align-items:baseline;gap:6px}',
    '.axr-cname{font-size:12.5px;font-weight:650;display:inline-flex;align-items:center;gap:4px}',
    '.axr-verified{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;line-height:0}',
    '.axr-cname .axr-verified{width:14px;height:14px;flex:0 0 14px}',
    '.axr-cname .axr-verified svg{display:block;width:14px;height:14px;flex:none}',
    '.axr-ctime{font-size:11px;color:rgba(255,255,255,.5)}',
    '.axr-ctext{margin:2px 0 4px;font-size:13.5px;line-height:1.35;overflow-wrap:anywhere}',
    '.axr-cactions{display:flex;gap:14px;align-items:center;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.66)}',
    '.axr-cactions button{background:none;border:0;color:inherit;font:inherit;padding:0;cursor:pointer}',
    '.axr-cactions button.on{color:#16C784}',
    '.axr-cempty{text-align:center;color:rgba(255,255,255,.6);font-size:13px;padding:30px 10px}',
    '.axr-composer{display:flex;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.1);background:#16181c}',
    '.axr-composer input{flex:1;min-width:0;background:rgba(255,255,255,.08);border:0;border-radius:20px;color:#fff;font:inherit;font-size:14px;padding:10px 14px;outline:none}',
    '.axr-composer input::placeholder{color:rgba(255,255,255,.45)}',
    '.axr-composer button{border:0;background:none;color:#16C784;display:grid;place-items:center;width:36px;height:36px;cursor:pointer;border-radius:50%}',
    '.axr-composer button:disabled{color:rgba(255,255,255,.3);cursor:default}',
    '.axr-audio-sheet .axr-audio-head{display:flex;align-items:center;gap:12px;padding:16px}',
    '.axr-audio-art{width:54px;height:54px;border-radius:8px;background:linear-gradient(135deg,#1f3d2f,#0d1f16);display:grid;place-items:center;color:#16C784;flex:0 0 auto}',
    '.axr-audio-head h4{margin:0;font-size:14.5px;font-weight:650}',
    '.axr-audio-head p{margin:2px 0 0;font-size:12px;color:rgba(255,255,255,.6)}',
    '.axr-audio-list{display:flex;flex-direction:column}',
    '.axr-audio-row{display:flex;gap:10px;align-items:center;padding:8px 16px;background:none;border:0;color:#fff;font:inherit;text-align:left;cursor:pointer}',
    '.axr-audio-row:hover{background:rgba(255,255,255,.06)}',
    '.axr-audio-row img,.axr-audio-row video{width:54px;height:72px;border-radius:6px;object-fit:cover;background:#000;flex:0 0 auto}',
    '.axr-audio-row span{font-size:13px;font-weight:600}',
    '.axr-menu{padding:6px;display:flex;flex-direction:column}',
    '.axr-menu-item{display:flex;align-items:center;gap:12px;padding:12px;border:0;background:none;color:#fff;font:inherit;font-size:14px;border-radius:10px;cursor:pointer;text-align:left}',
    '.axr-menu-item:hover{background:rgba(255,255,255,.07)}',
    /* toast */
    '.axr-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 92px);transform:translate(-50%,8px);background:rgba(20,24,30,.96);color:#fff;font-size:13px;font-weight:500;padding:10px 16px;border-radius:22px;z-index:99990;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;max-width:86vw;text-align:center}',
    '.axr-toast.show{opacity:1;transform:translate(-50%,0)}',
    /* desktop refinement */
    '@media (min-width:900px){',
    '.axr-top{max-width:calc(100dvh * 0.5625 + 140px)}',
    '.axr-rail{right:14px;bottom:calc(env(safe-area-inset-bottom) + 24px);gap:18px}',
    '.axr-meta{left:20px;right:92px;bottom:calc(env(safe-area-inset-bottom) + 22px)}',
    '.axr-caption{font-size:14px}',
    '}',
    '@media (max-height:560px){.axr-rail{gap:10px;bottom:calc(env(safe-area-inset-bottom) + 14px)}.axr-rail-btn svg{width:24px;height:24px}.axr-avatar{width:40px;height:40px}.axr-disc{width:38px;height:38px}}'
  ].join('\n');

  /* ------------------------------------------------------------------ */
  /* state                                                               */
  /* ------------------------------------------------------------------ */

  var st = {
    mounted: false,
    root: null,
    feed: null,
    me: null,
    items: [],
    cursor: null,
    loading: false,
    done: false,
    mode: 'foryou',
    active: -1,
    muted: false,
    following: {},
    requiredFollows: {},
    profiles: {},
    followingIds: null,
    filling: false,
    seen: readSeen(),
    comments: {},
    hidden: hiddenIds(),
    sheets: []
  };

  var io = null;
  var routeTimer = null;
  var urlTimer = null;
  var nativeHost = null;
  var loadToken = 0;
  var autoScroll = null;
  var interactionRevision = 0;

  function isReelsRoute() {
    return /^\/reels(\/[^/]+)?\/?$/.test(location.pathname);
  }

  function deepLinkId() {
    // The app rewrites /reels to /reels/<id> on load; following that id made the
    // feed jump a few reels on open. Only explicit signals jump: a shared #id,
    // or a pin stashed by "Watch reel" just before navigating here.
    var hash = /^#([0-9A-Z]{26})$/.exec(location.hash || '');
    if (hash) return hash[1];
    // The app rewrites /reels/<id> to its own id before this viewer mounts,
    // so the stashed pin (not the path) is the only trustworthy signal. It is
    // cleared once applied, and ignored if stale, so normal visits stay
    // algorithmic.
    var raw = null;
    try { raw = sessionStorage.getItem('alix.reel.pin'); } catch (e) { raw = null; }
    if (!raw) return null;
    var pin = null;
    try { pin = JSON.parse(raw); } catch (e) { pin = { id: raw, at: Date.now() }; }
    if (!pin || !pin.id) return null;
    if (pin.at && Date.now() - pin.at > 30000) {
      try { sessionStorage.removeItem('alix.reel.pin'); } catch (e) {}
      return null;
    }
    return pin.id;
  }

  function clearPin() {
    try { sessionStorage.removeItem('alix.reel.pin'); } catch (e) {}
  }

  // Remember which reel any /reels/<id> link points to before the app router
  // runs. That pin is the one ID signal the viewer trusts after mount, so a
  // click from search, a profile, a post or a shared card opens that exact reel.
  function pinFromHref(href) {
    var m = /^\/reels\/([0-9A-Za-z_-]{1,64})\/?(?:[?#].*)?$/.exec(String(href || ''));
    if (!m) return '';
    return decodeURIComponent(m[1]);
  }
  document.addEventListener('click', function (event) {
    var node = event.target;
    var anchor = node && node.closest ? node.closest('a[href]') : null;
    if (!anchor) return;
    var href = anchor.getAttribute('href') || '';
    if (href.indexOf('/reels/') !== 0) return;
    var id = pinFromHref(href);
    if (!id) return;
    try {
      sessionStorage.setItem('alix.reel.pin', JSON.stringify({ id: id, at: Date.now() }));
    } catch (e) {}
  }, true);

  // Also accept an explicit ?reel=<id> query on the reels route.
  try {
    var queryReel = new URLSearchParams(location.search).get('reel');
    if (queryReel && /^[0-9A-Za-z_-]{1,64}$/.test(queryReel)) {
      sessionStorage.setItem('alix.reel.pin', JSON.stringify({ id: queryReel, at: Date.now() }));
    }
  } catch (e) {}

  // Read the shared target once, as soon as this script runs, so a router
  // replaceState can never discard it before the reels screen mounts.
  var bootDeepId = deepLinkId();

  /* ------------------------------------------------------------------ */
  /* mount / unmount                                                     */
  /* ------------------------------------------------------------------ */

  function ensureStyles() {
    if (document.getElementById('axr-styles')) return;
    var style = document.createElement('style');
    style.id = 'axr-styles';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function hideNative() {
    var scroll = document.querySelector('.alix-reels-scroll');
    if (!scroll) return false;
    nativeHost = scroll.closest('div.relative.h-\\[100dvh\\]') || scroll;
    nativeHost.setAttribute('data-axr-hidden', '1');
    nativeHost.style.display = 'none';
    Array.prototype.forEach.call(document.querySelectorAll('.alix-reels-scroll video'), function (v) {
      try { v.pause(); } catch (e) {}
    });
    return true;
  }

  function showNative() {
    if (nativeHost) {
      nativeHost.style.display = '';
      nativeHost.removeAttribute('data-axr-hidden');
      nativeHost = null;
    }
    var hidden = document.querySelectorAll('[data-axr-hidden]');
    Array.prototype.forEach.call(hidden, function (n) { n.style.display = ''; n.removeAttribute('data-axr-hidden'); });
  }

  function mount() {
    if (st.mounted) return;
    ensureStyles();
    st.mounted = true;
    hideNative();
    var root = el('div', 'axr-root' + (st.muted ? ' is-muted' : ''), { role: 'application', 'aria-label': 'Reels' });
    // A touch, click or wheel action takes over from automatic scrolling.
    root.addEventListener('pointerdown', function () { interactionRevision++; cancelAutoScroll(true); }, true);
    root.addEventListener('touchstart', function () { interactionRevision++; cancelAutoScroll(true); }, { passive: true, capture: true });
    root.addEventListener('wheel', function () { interactionRevision++; cancelAutoScroll(true); }, { passive: true, capture: true });
    var gutterDelta = 0, lastWheel = 0, advanced = false;
    root.addEventListener('wheel', function (event) {
      // Desktop gutters sit outside the native scroll surface.
      if (event.target !== root || !st.feed || st.sheets.length || event.ctrlKey ||
          !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      var now = performance.now();
      if (now - lastWheel > 180 || gutterDelta * event.deltaY < 0) {
        gutterDelta = 0;
        advanced = false;
      }
      lastWheel = now;
      if (advanced) return;
      gutterDelta += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? st.feed.clientHeight : 1);
      if (Math.abs(gutterDelta) < 28) return;
      advanced = true;
      var step = Math.sign(gutterDelta);
      for (var index = st.active + step; index >= 0 && index < st.items.length; index += step) {
        var slide = st.feed.querySelector('.axr-slide[data-index="' + index + '"]');
        if (slide && slide.style.display !== 'none') { scrollToIndex(index); break; }
      }
    }, {passive:false});
    st.root = root;

    var top = el('div', 'axr-top');
    var back = iconButton(ICON.back, 'Go back', function () {
      if (history.length > 1) history.back();
      else location.href = '/';
    });
    var tabs = el('div', 'axr-tabs');
    ['foryou', 'following'].forEach(function (mode) {
      var b = el('button', 'axr-tab' + (mode === 'foryou' ? ' is-active' : ''), { type: 'button', 'data-mode': mode });
      b.textContent = mode === 'foryou' ? 'For You' : 'Following';
      b.addEventListener('click', function () { setMode(mode); });
      tabs.appendChild(b);
    });
    var right = el('div', 'axr-topright');
    var muteBtn = iconButton(st.muted ? ICON.soundOff : ICON.sound, st.muted ? 'Unmute' : 'Mute', toggleMute);
    muteBtn.setAttribute('data-axr', 'mute');
    st.muteHint = el('div', 'axr-mutehint');
    st.muteHint.innerHTML = '<svg class="axr-mutehint-arrow" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6"/><path d="m6 12 6-6 6 6"/></svg><span class="axr-mutehint-label">Tap for sound</span>';
    muteBtn.appendChild(st.muteHint);
    var searchBtn = iconButton(ICON.search, 'Search reels', function () { (window.AlixNav || function (p) { location.href = p; })('/search'); });
    right.appendChild(muteBtn);
    right.appendChild(searchBtn);
    top.appendChild(back);
    top.appendChild(tabs);
    top.appendChild(right);

    var feed = el('div', 'axr-feed');
    feed.setAttribute('role', 'feed');
    feed.setAttribute('aria-label', 'Reels feed');
    st.feed = feed;
    feed.addEventListener('scroll', onScroll, { passive: true });

    root.appendChild(el('div', 'axr-desktop-bg'));
    root.appendChild(feed);
    root.appendChild(top);
    document.body.appendChild(root);

    // Captured when the script evaluated, before the app router can rewrite
    // the address bar; mount() may happen a tick later.
    if (!st.pendingDeep) {
      st.pendingDeep = bootDeepId || deepLinkId();
      bootDeepId = null;
    }
    reader();
    initIntersection();
    var startupToken = loadToken;
    loadSession().then(function () {
      if (st.mounted && startupToken === loadToken) markViewed(st.items[st.active]);
    });
    // The signed-in feed already uses server view history. Session resolution
    // and playback setup can run in parallel with the single feed request.
    loadFeed(true).then(function (loaded) {
      if (!loaded || !st.mounted || startupToken !== loadToken) return;
      // Read the shared id before any URL rewrite: the default slide's
    // syncUrl() replaces the address (dropping the #id) within ~30ms, so
    // reading the hash after loadFeed resolved always lost the target and
    // every shared reel link opened the algorithmic first slide instead.
      var id = st.pendingDeep;
      if (id) openDeepLink(id);
    });

    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerup', retryBlockedReel);
    document.addEventListener('keydown', retryBlockedReel);
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    // The app router may rewrite /reels/<id> again after we mount; keep the
    // address bar on the reel actually being watched.
    if (urlTimer) clearInterval(urlTimer);
    urlTimer = setInterval(function () {
      if (st.mounted && st.active >= 0) syncUrl(st.items[st.active]);
    }, 1200);
  }

  function unmount() {
    if (!st.mounted) return;
    cancelAutoScroll(false);
    st.mounted = false;
    loadToken += 1;
    if (st.feedRequest) st.feedRequest.abort();
    st.feedRequest = null;
    st.feedFailed = false;
    st.filling = false;
    try { document.documentElement.classList.remove('axr-pending'); } catch (err) {}
    closeAllSheets();
    if (io) { io.disconnect(); io = null; }
    if (urlTimer) { clearInterval(urlTimer); urlTimer = null; }
    Array.prototype.forEach.call(document.querySelectorAll('.axr-root video'), function (v) {
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
    });
    if (st.root && st.root.parentNode) st.root.parentNode.removeChild(st.root);
    st.root = null; st.feed = null;
    st.items = []; st.cursor = null; st.done = false; st.loading = false; st.active = -1;
    st.comments = {};
    showNative();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerup', retryBlockedReel);
    document.removeEventListener('keydown', retryBlockedReel);
    blockedReel = null;
    window.removeEventListener('hashchange', onHashChange);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
  }

  // Release decoders while the app is in the background so Android WebView
  // does not run out of memory and close the app.
  function onVisibility() {
    if (!st.mounted) return;
    if (document.hidden) {
      cancelAutoScroll(true);
      Array.prototype.forEach.call(document.querySelectorAll('.axr-root video'), function (v) {
        try { v.pause(); } catch (e) {}
      });
    } else if (st.active >= 0 && !st.sheets.length) {
      var slide = st.feed && st.feed.querySelector('.axr-slide[data-index="' + st.active + '"]');
      var v = slide && slide.querySelector('video');
      if (v && v.dataset.manualPause !== "1") { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }
  }
  function onPageHide() {
    Array.prototype.forEach.call(document.querySelectorAll('.axr-root video'), function (v) {
      try { v.pause(); } catch (e) {}
    });
  }
  window.addEventListener('pageshow', function () { if (st.mounted) onVisibility(); });

  function reader() {
    var last = null;
    try { last = JSON.parse(localStorage.getItem('alix.reels.last') || 'null'); } catch (e) {}
    if (last && last.username) st.me = last;
  }

  function loadSession() {
    var token = loadToken;
    return api('/api/auth/session').then(function (data) {
      if (!st.mounted || token !== loadToken) return;
      st.me = (data && data.user) || null;
      try { localStorage.setItem('alix.reels.last', JSON.stringify(st.me)); } catch (e) {}
    }).catch(function () {});
  }

  /* ------------------------------------------------------------------ */
  /* feed                                                                */
  /* ------------------------------------------------------------------ */

  /* ---- unseen-first shuffle ----------------------------------------------
     Every opening puts reels this viewer has never played first, in a fresh
     random order, then recycles already-seen ones so the feed never runs dry. */
  var SEEN_KEY = 'alix.reels.seen';
  var SEEN_MAX = 800;

  function readSeen() {
    var set = {};
    try {
      var raw = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
      if (Array.isArray(raw)) raw.forEach(function (id) { if (typeof id === 'string') set[id] = 1; });
    } catch (err) {}
    return set;
  }

  function markSeen(id) {
    if (!id) return;
    if (st.seen[id]) return;
    st.seen[id] = 1;
    try {
      var list = Object.keys(st.seen).slice(-SEEN_MAX);
      st.seen = {};
      list.forEach(function (k) { st.seen[k] = 1; });
      localStorage.setItem(SEEN_KEY, JSON.stringify(list));
    } catch (err) {}
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  function rank(items) {
    var fresh = [];
    var old = [];
    items.forEach(function (item) { (st.seen[item.id] ? old : fresh).push(item); });
    return shuffle(fresh).concat(shuffle(old));
  }

  async function loadFeed(reset) {
    if (!st.feed || st.loading || (!reset && (st.done || !st.cursor || st.feedFailed))) return false;
    st.loading = true;
    if (reset) {
      st.feedFailed = false;
      st.items = []; st.cursor = null; st.done = false; st.active = -1;
      st.feed.innerHTML = '';
      st.feed.appendChild(stateBlock('loading'));
    }
    var token = loadToken;
    var request = new AbortController();
    st.feedRequest = request;
    var timeout = setTimeout(function () { request.abort(); }, 12000);
    var seenCursors = new Set();
    var existing = new Set(st.items.map(function (item) { return item.id; }));
    var incoming = [];
    try {
      // If all items on a page are hidden or duplicates, try a few more pages
      // without losing the startup state or looping on a bad cursor.
      for (var attempt = 0; attempt < 8; attempt++) {
        var cursor = st.cursor;
        if (cursor) seenCursors.add(cursor);
        var url = '/api/reels?mode=for_you&fresh=1&limit=' + (reset && !cursor ? 24 : 8) +
          (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
        var data = await api(url, { signal: request.signal });
        if (token !== loadToken || !st.mounted || !st.feed) return false;
        if (!data || !Array.isArray(data.items)) throw new Error('Could not read the Reels feed.');
        data.items.forEach(function (item) {
          if (!item || !item.id || !item.author || !item.media || st.hidden.has(item.id) || existing.has(item.id)) return;
          existing.add(item.id);
          incoming.push(item);
        });
        var next = typeof data.nextCursor === 'string' ? data.nextCursor : null;
        if (next && seenCursors.has(next)) throw new Error('Could not load the next page of Reels.');
        st.cursor = next;
        st.done = !next;
        if (incoming.length || st.done) break;
      }
      if (!incoming.length && !st.done) throw new Error('Could not find more Reels. Try again.');
      if (!incoming.some(function (item) { return item.recommendation; })) incoming = rank(incoming);
      var start = st.items.length;
      st.items = st.items.concat(incoming);
      if (reset) st.feed.innerHTML = '';
      incoming.forEach(function (item, i) { st.feed.appendChild(renderSlide(item, start + i)); });
      observeSlides();
      if (!st.items.length) {
        st.feed.appendChild(stateBlock('empty'));
        return true;
      }
    } catch (err) {
      if (token !== loadToken || !st.mounted || !st.feed) return false;
      st.feedFailed = true;
      if (!st.items.length) st.feed.innerHTML = '';
      st.feed.appendChild(stateBlock('error', request.signal.aborted ? 'Reels took too long to load. Check your connection and try again.' : err.message));
      return false;
    } finally {
      clearTimeout(timeout);
      if (st.feedRequest === request) {
        st.feedRequest = null;
        st.loading = false;
      }
    }
    if (reset && st.items.length) {
      st.feed.scrollTop = 0;
      setActive(0);
    }
    applyModeFilter();
    return true;
  }

  function stateBlock(kind, message) {
    var box = el('div', 'axr-state');
    if (kind === 'loading') {
      box.innerHTML = '<div><div class="axr-spinner"></div><p class="axr-muted">Loading reels…</p></div>';
    } else if (kind === 'empty') {
      box.innerHTML = '<div><h3>No reels yet</h3><p>Reels from people you follow will show up here.</p></div>';
      var b = el('button', '', { type: 'button' });
      b.textContent = 'Browse For You';
      b.addEventListener('click', function () { setMode('foryou'); });
      box.querySelector('div').appendChild(b);
    } else {
      box.innerHTML = '<div><h3>Could not load reels</h3><p>' + escapeHtml(message || 'Something went wrong.') + '</p></div>';
      var r = el('button', '', { type: 'button' });
      r.textContent = 'Try again';
      r.addEventListener('click', function () {
        box.remove();
        st.feedFailed = false;
        loadFeed(!st.items.length).then(function (loaded) {
          if (loaded && st.pendingDeep) openDeepLink(st.pendingDeep);
        });
      });
      box.querySelector('div').appendChild(r);
    }
    return box;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function linkifyCaption(text) {
    var safe = escapeHtml(text || '');
    var stash = [];
    // Pull full URLs out first so trailing punctuation and hashtags inside a
    // URL are not split into separate links.
    safe = safe.replace(/https?:\/\/[^\s<]+/gi, function (url) {
      var tail = '';
      while (/[.,!?;:)\]}]$/.test(url)) { tail = url.slice(-1) + tail; url = url.slice(0, -1); }
      var i = stash.push('<a class="axr-tag axr-url" href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>') - 1;
      return '\u0000' + i + '\u0000' + tail;
    });
    safe = safe.replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, function (m, pre, tag) {
      return pre + '<a class="axr-tag" href="/search?q=' + encodeURIComponent(tag) + '">' + tag + '</a>';
    }).replace(/(^|[^\w/])(@[A-Za-z0-9._]+)/g, function (m, pre, name) {
      return pre + '<a class="axr-tag" href="/u/' + encodeURIComponent(name.slice(1)) + '">' + name + '</a>';
    });
    safe = safe.replace(/\u0000(\d+)\u0000/g, function (m, i) { return stash[Number(i)] || m; });
    return safe;
  }

  // Pause the reel while a Story opened from its avatar is on screen.
  window.addEventListener('alix-story-open', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.axr-root video'), function (v) {
      try { v.pause(); } catch (e) {}
    });
  });

  function avatarNode(url, name, cls) {
    var box = el('span', cls || 'axr-avatar');
    if (name) {
      box.setAttribute('data-story-user', String(name));
      box.setAttribute('data-alix-story-avatar', '1');
    }
    if (url) {
      var img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', function () {
        if (img.parentNode === box) box.textContent = (name || '?').charAt(0).toUpperCase();
      }, { once: true });
      box.appendChild(img);
    } else {
      box.textContent = (name || '?').charAt(0).toUpperCase();
    }
    return box;
  }

  var profileUrl = function (u) { return '/u/' + encodeURIComponent(u); };

  function renderSlide(item, index) {
    var slide = el('article', 'axr-slide', {
      'data-id': item.id,
      'data-index': String(index),
      'aria-label': 'Reel by ' + item.author.username
    });

    var stage = el('div', 'axr-stage');
    var video = el('video', 'axr-video', {
      playsinline: '', preload: 'metadata', 'webkit-playsinline': ''
    });
    video.muted = st.muted;
    // Show the reel's own frame immediately instead of a blank/grey stage while
    // the video buffers; it fades away on the first rendered frame.
    var poster = videoPoster(item) || '';
    if (poster) setReelCover(video, stage, poster);
    var watchMs = 0, sentMs = 0, watchAt = null;
    video.addEventListener('seeking', function () { watchAt = null; });
    video.addEventListener('timeupdate', function () {
      if (st.active !== Number(slide.dataset.index) || document.hidden || video.paused || video.seeking) { watchAt = null; return; }
      var position = video.currentTime;
      if (watchAt !== null && position > watchAt && position - watchAt < 1.5) watchMs += (position - watchAt) * 1000;
      watchAt = position;
    });
    function reportWatch() {
      watchAt = null;
      if (!st.me || item.postId || watchMs - sentMs < 1000 || !Number.isFinite(video.duration)) return;
      sentMs = watchMs;
      fetch('/api/discovery/feedback', {
        method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'reel', id: item.id, action: 'watch', watchedMs: watchMs, durationMs: video.duration * 1000 })
      }).catch(function () {});
    }
    video.addEventListener('pause', reportWatch);
    video.addEventListener('ended', reportWatch);
    var firstFrame = false;
    function setLoader(show) {
      loader.classList.toggle('is-hidden', !show);
    }
    function setPaused(paused) {
      pausedBtn.classList.toggle('show', Boolean(paused));
      pausedBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    }
    video.addEventListener('play', function () {
      if (st.feed && st.feed.classList.contains('is-comments-open')) video.pause();
    });
    video.addEventListener('playing', function () {
      stage.classList.add('is-playing');
      stage.style.backgroundImage = 'none';
      firstFrame = true;
      video.classList.add('ready');
      loadError.hidden = true;
      setLoader(false);
      setPaused(false);
    });
    video.addEventListener('waiting', function () { setLoader(true); });
    video.addEventListener('stalled', function () { setLoader(true); });
    video.addEventListener('seeking', function () { setLoader(true); });
    video.addEventListener('canplay', function () { if (firstFrame) setLoader(false); });
    video.addEventListener('pause', function () {
      if (firstFrame) setPaused(true);
    });
    video.addEventListener('ended', function () {
      if (firstFrame) setPaused(true);
    });
    video.addEventListener('emptied', function () {
      firstFrame = false;
      video.classList.remove('ready');
      loadError.hidden = true;
      setLoader(true);
    });
    video.addEventListener('error', function () {
      video.classList.remove('ready');
      setLoader(false);
      loadError.hidden = !video.getAttribute('src');
    });
    stage.appendChild(video);
    stage.appendChild(el('div', 'axr-scrim'));

    var tap = el('button', 'axr-tap', { type: 'button', 'aria-label': 'Pause or play' });
    stage.appendChild(tap);

    var loader = el('div', 'axr-loader' + (item.media && item.media.url ? '' : ' is-hidden'), { role: 'status' });
    loader.innerHTML = '<span class="axr-loader-ring"></span><span class="axr-loader-text">Loading video</span>';
    stage.appendChild(loader);
    var loadError = el('div', 'axr-video-error');
    loadError.hidden = true;
    var retry = el('button', '', { type: 'button' });
    retry.textContent = 'Retry video';
    retry.addEventListener('click', function () {
      loadError.hidden = true;
      setLoader(true);
      video.load();
      if (Number(slide.dataset.index) === st.active) startReelPlayback(video);
    });
    loadError.appendChild(retry);
    stage.appendChild(loadError);

    var flash = el('div', 'axr-playflash');
    flash.innerHTML = ICON.pause;
    stage.appendChild(flash);

    var pausedBtn = el('button', 'axr-paused', { type: 'button', 'aria-label': 'Play video' });
    pausedBtn.innerHTML = '<span class="axr-paused-icon">' + ICON.play + '</span><span>Paused</span>';
    pausedBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      togglePlay(index);
    });
    stage.appendChild(pausedBtn);

    var progress = el('div', 'axr-progress', { role: 'slider', tabindex: '0', 'aria-label': 'Seek video', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
    var track = el('div', 'axr-track');
    var bar = document.createElement('i');
    var knob = el('span', 'axr-knob');
    track.appendChild(bar);
    track.appendChild(knob);
    progress.appendChild(track);
    stage.appendChild(progress);

    slide.appendChild(stage);

    /* right action rail */
    var rail = el('div', 'axr-rail');
    var avatarWrap = el('div', 'axr-avatar-wrap');
    var av = avatarNode(item.author.avatarUrl, item.author.username);
    av.setAttribute('role', 'button');
    av.setAttribute('tabindex', '0');
    av.setAttribute('aria-label', 'Open ' + item.author.username + "'s profile");
    av.addEventListener('click', function () { (window.AlixNav || function (p) { location.href = p; })(profileUrl(item.author.username)); });
    avatarWrap.appendChild(av);
    var followBadge = el('button', 'axr-follow-badge', { type: 'button', 'aria-label': 'Follow ' + item.author.username });
    followBadge.innerHTML = ICON.plus;
    followBadge.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFollow(item, index);
    });
    avatarWrap.appendChild(followBadge);
    rail.appendChild(avatarWrap);

    var likeBtn = railButton(ICON.heart, String(fmt(item.likeCount) || 'Like'), function () { toggleLike(item, index, likeBtn); }, 'Like');
    likeBtn.setAttribute('data-role', 'like');
    likeBtn.setAttribute('aria-pressed', String(!!item.likedByMe));
    likeBtn.dataset.alixLikeButton = '';
    if (item.likedByMe) { likeBtn.classList.add('liked'); likeBtn.querySelector('.axr-ic').innerHTML = ICON.heartFill; likeBtn.setAttribute('aria-pressed', 'true'); }
    rail.appendChild(likeBtn);

    var commentBtn = railButton(ICON.comment, String(fmt(item.commentCount) || 'Comment'), function () { openComments(item, index); }, 'Comments');
    commentBtn.setAttribute('data-role', 'comment');
    rail.appendChild(commentBtn);

    var shareBtn = railButton(ICON.share, 'Share', function () { openShare(item); }, 'Share');
    rail.appendChild(shareBtn);

    var saveBtn = railButton(item.savedByMe ? ICON.bookmarkFill : ICON.bookmark, 'Save', function () { toggleSave(item, index); }, 'Save');
    saveBtn.setAttribute('data-role', 'save');
    rail.appendChild(saveBtn);

    var moreBtn = railButton(ICON.more, 'More', function () { openReelMenu(item); }, 'More options');
    rail.appendChild(moreBtn);

    var disc = el('div', 'axr-disc', { role: 'button', tabindex: '0', 'aria-label': 'Audio' });
    var art = el('div', 'axr-disc-art');
    art.innerHTML = videoPoster(item) ? '<img alt="" src="' + videoPoster(item) + '">' : ICON.music;
    disc.appendChild(art);
    disc.addEventListener('click', function () { openAudio(item, index); });
    rail.appendChild(disc);

    slide.appendChild(rail);

    /* bottom-left meta */
    var meta = el('div', 'axr-meta');
    var byline = el('div', 'axr-byline');
    var user = el('a', 'axr-user', { href: profileUrl(item.author.username) });
    user.innerHTML = '<span>' + escapeHtml(item.author.username) + '</span>' +
      (item.author.isVerified ? verifiedBadge(item.author.badgeColor || item.author.verificationColor) : '');
    byline.appendChild(user);
    if (item.visibility === 'public') {
      var globe = el('span', 'axr-public-globe', { title: 'Public reel', role: 'img', 'aria-label': 'Public reel' });
      globe.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-4.8 3.6 2 2.2-.4 2.2 2.6.9 1.2 2.5-2 1.7-.2 4.2A8.1 8.1 0 0 1 7.2 5.6Zm9.3.3L14 7.8l.6 2.1 3.1.6 1.7 2.1a8 8 0 0 0-2.9-6.7Z"/></svg>';
      byline.appendChild(globe);
    }

    var followBtn = el('button', 'axr-follow-link', { type: 'button' });
    followBtn.textContent = 'Follow';
    followBtn.addEventListener('click', function () { toggleFollow(item, index); });
    byline.appendChild(followBtn);
    meta.appendChild(byline);
    var views = el('span', 'axr-views', { 'data-role': 'views' });
    var viewCount = Number(item.viewCount) || 0;
    views.textContent = (fmt(viewCount) || '0') + (viewCount === 1 ? ' view' : ' views');
    meta.appendChild(views);

    if (item.caption) {
      var cap = el('p', 'axr-caption');
      cap.innerHTML = linkifyCaption(item.caption);
      if (window.AlixMentions) window.AlixMentions.linkify(cap);
      meta.appendChild(cap);
      var more = el('button', 'axr-more-link', { type: 'button' });
      more.textContent = 'more';
      more.hidden = true;
      more.addEventListener('click', function () {
        cap.classList.toggle('is-open');
        more.textContent = cap.classList.contains('is-open') ? 'less' : 'more';
      });
      meta.appendChild(more);
      requestAnimationFrame(function () {
        if (cap.scrollHeight > cap.clientHeight + 4) more.hidden = false;
      });
    }

    var audio = el('button', 'axr-audio', { type: 'button', 'aria-label': 'Audio' });
    audio.innerHTML = ICON.music + '<span class="axr-audio-text"><b>' +
      escapeHtml(item.audioTitle || 'Original audio') + '</b> · ' + escapeHtml(item.author.username) + '</span>';
    audio.addEventListener('click', function () { openAudio(item, index); });
    meta.appendChild(audio);

    slide.appendChild(meta);

    /* gestures */
    var tapTimer = null;
    var lastTap = 0;
    tap.addEventListener('click', function (ev) {
      if (ev.target && ev.target !== tap && ev.target.closest && ev.target.closest('a, button')) return;
      var now = Date.now();
      if (now - lastTap < 300) {
        lastTap = 0;
        clearTimeout(tapTimer);
        if (window.AlixEngagement) window.AlixEngagement.burst('❤️', ev); else burstHeart(slide, ev);
        if (!item.likedByMe) toggleLike(item, index);
        return;
      }
      lastTap = now;
      tapTimer = setTimeout(function () { lastTap = 0; togglePlay(index); }, 280);
    });

    video.addEventListener('timeupdate', function () {
      if (index !== st.active || !video.duration) return;
      var pct = (video.currentTime / video.duration) * 100;
      bar.style.width = pct.toFixed(2) + '%';
      knob.style.left = pct.toFixed(2) + '%';
      progress.setAttribute('aria-valuenow', String(Math.round(pct)));
    });

    // Reels auto-advance: when one finishes, snap to the next one this tab can show.
    function nextVisible(from) {
      for (var i = from + 1; i < st.items.length; i++) {
        var s = st.feed && st.feed.querySelector('.axr-slide[data-index="' + i + '"]');
        if (s && s.style.display !== 'none') return i;
      }
      return -1;
    }
    video.addEventListener('ended', function () {
      if (index !== st.active || !st.mounted) return;
      var next = nextVisible(index);
      if (next >= 0) {
        animateAutoAdvance(next);
        return;
      }
      if (!st.done) {
        var revision = interactionRevision;
        loadFeed(false).then(function () {
          if (!st.mounted || index !== st.active || document.hidden || revision !== interactionRevision) return;
          var more = nextVisible(index);
          if (more >= 0) animateAutoAdvance(more);
        });
      } else {
        var first = st.feed && Array.prototype.find.call(st.feed.querySelectorAll('.axr-slide'), function (slide) { return slide.style.display !== 'none'; });
        if (first) animateAutoAdvance(Number(first.dataset.index));
      }
    });

    /* scrub bar: tap, drag or keyboard to seek */
    function seekTo(clientX) {
      if (!video.duration) return;
      var rect = track.getBoundingClientRect();
      var ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
      bar.style.width = (ratio * 100).toFixed(2) + '%';
      knob.style.left = (ratio * 100).toFixed(2) + '%';
      progress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }
    var wasPlaying = false;
    progress.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      e.preventDefault();
      progress.classList.add('is-dragging');
      wasPlaying = !video.paused;
      try { video.pause(); } catch (err) {}
      try { progress.setPointerCapture(e.pointerId); } catch (err) {}
      seekTo(e.clientX);
    });
    progress.addEventListener('pointermove', function (e) {
      if (!progress.classList.contains('is-dragging')) return;
      e.stopPropagation();
      seekTo(e.clientX);
    });
    function endDrag(e) {
      if (!progress.classList.contains('is-dragging')) return;
      progress.classList.remove('is-dragging');
      if (wasPlaying && isReelsRoute() && !document.hidden && video.dataset.manualPause !== "1") { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      if (e) e.stopPropagation();
    }
    progress.addEventListener('pointerup', endDrag);
    progress.addEventListener('pointercancel', endDrag);
    progress.addEventListener('click', function (e) { e.stopPropagation(); });
    progress.addEventListener('keydown', function (e) {
      if (!video.duration) return;
      if (e.key === 'ArrowRight') { video.currentTime = Math.min(video.duration, video.currentTime + 5); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { video.currentTime = Math.max(0, video.currentTime - 5); e.preventDefault(); }
    });

    var touchStartY = 0, touchStartX = 0, touchStartAt = 0;
    stage.addEventListener('touchstart', function (e) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartAt = Date.now();
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dy) < 12 && Math.abs(dx) < 12) progress.classList.add('show');
      // Swipe left opens the creator's profile.
      if (dx < -70 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - touchStartAt < 700) {
        var username = item && item.author && item.author.username;
        if (username) {
          var url = '/u/' + encodeURIComponent(username);
          if (typeof window.AlixNav === 'function') window.AlixNav(url);
          else location.href = url;
        }
      }
    }, { passive: true });

    return slide;
  }

  function railButton(icon, label, onClick, aria) {
    var b = el('button', 'axr-rail-btn', { type: 'button', 'aria-label': aria || label });
    var ic = el('span', 'axr-ic');
    ic.innerHTML = icon;
    b.appendChild(ic);
    var l = el('span', 'axr-count', { 'data-label': label });
    l.textContent = label;
    b.appendChild(l);
    b.addEventListener('click', onClick);
    return b;
  }

  function videoPoster(item) {
    return item.media && item.media.hasThumbnail !== false && item.media.thumbUrl ? item.media.thumbUrl : null;
  }
  function setReelCover(video, stage, url) {
    video.poster = url;
    stage.style.backgroundImage = 'url("' + url + '")';
    stage.style.backgroundSize = 'cover';
    stage.style.backgroundPosition = 'center';
  }
  function prepareReelPoster(item, video) {
    if (!item.media || !window.AlixThumbs || video.getAttribute('poster')) return;
    window.AlixThumbs.get(item.media).then(function (url) {
      if (video.isConnected && url && !video.getAttribute('poster')) setReelCover(video, video.parentElement, url);
    }).catch(function () {});
  }

  /* ------------------------------------------------------------------ */
  /* playback                                                            */
  /* ------------------------------------------------------------------ */

  function initIntersection() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      if (autoScroll) return;
      var best = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio >= 0.6)
        .sort((a,b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (best) {
        var index = Number(best.target.dataset.index);
        if (index !== st.active) setActive(index);
      }
    }, { root: st.feed, threshold: [0.6] });
    observeSlides();
  }

  function observeSlides() {
    if (!io || !st.feed) return;
    Array.prototype.forEach.call(st.feed.querySelectorAll('.axr-slide'), function (slide) {
      io.observe(slide);
    });
  }

  /* Keep the address bar pointing at the reel on screen: it is what people
     copy or share from the browser, and the app's own router writes a different
     id there (the one it happened to load first). */
  function syncUrl(item) {
    if (!item || !item.id) return;
    if (st.pendingDeep) return;
    if (!/^\/reels(\/|$)/.test(location.pathname)) return;
    var next = '/reels/' + item.id;
    if (location.pathname === next) return;
    try { history.replaceState(history.state, '', next); } catch (e) {}
  }

  function setActive(index) {
    if (!st.mounted || !isReelsRoute()) return;
    if (index < 0 || index >= st.items.length) return;
    var prev = st.active;
    st.active = index;
    syncUrl(st.items[index]);
    var slides = st.feed.querySelectorAll('.axr-slide');
    Array.prototype.forEach.call(slides, function (slide, i) {
      var vid = slide.querySelector('video');
      if (!vid) return;
      var conn = navigator.connection;
      var warmNext = !(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));
      var near = i === index || (warmNext && i === index + 1) || (i === index - 1 && vid.hasAttribute('src'));
      var src = st.items[i] && st.items[i].media ? st.items[i].media.url : null;
      if (near && src) {
        vid.preload = i === index ? 'auto' : 'metadata';
        if (!vid.getAttribute('src')) {
          vid.src = src;
          var poster = videoPoster(st.items[i]);
          if (!poster) prepareReelPoster(st.items[i], vid);
          vid.load();
        }
      } else if (!near && vid.getAttribute('src')) {
        try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) {}
      }
      if (i !== index) {
        try { vid.pause(); } catch (e) {}
        var d = slide.querySelector('.axr-disc');
        if (d) d.classList.remove('is-playing');
        var pr = slide.querySelector('.axr-progress');
        if (pr) pr.classList.remove('show');
      }
    });

    var slide = slides[index];
    if (!slide) return;
    var activeProgress = slide.querySelector('.axr-progress');
    if (activeProgress) activeProgress.classList.add('show');
    var v = slide.querySelector('video');
    if (v && !document.hidden && !st.feed.classList.contains("is-comments-open") && v.dataset.manualPause !== "1") {
      v.muted = st.muted;
      startReelPlayback(v);
      var disc = slide.querySelector('.axr-disc');
      if (disc) disc.classList.add('is-playing');
    }
    syncFollowUi();
    hydrateFollow(st.items[index], index);
    markViewed(st.items[index]);
    if (index >= st.items.length - 2) loadFeed(false);
    observeSlides();
    if (prev !== index && prev >= 0) {
      var pv = slides[prev] && slides[prev].querySelector('video');
      if (pv) try { pv.pause(); } catch (e) {}
    }
  }

  var viewed = {};
  function markViewed(item) {
    if (!item || viewed[item.id]) return;
    markSeen(item.id);
    if (!st.me) return;
    viewed[item.id] = true;
    api(engagementUrl(item, '/view'), { method: 'POST' }).then(function (data) {
      if (data && Number.isFinite(data.viewCount)) {
        item.viewCount = data.viewCount;
        var index = st.items.indexOf(item);
        if (index >= 0) updateRail(item, index);
      }
    }).catch(function () { delete viewed[item.id]; });
  }

  function togglePlay(index) {
    var slide = st.feed.querySelector('.axr-slide[data-index="' + index + '"]');
    if (!slide) return;
    var v = slide.querySelector('video');
    var flash = slide.querySelector('.axr-playflash');
    if (!v) return;
    if (v.paused) {
      delete v.dataset.manualPause;
      v.play().catch(function () {});
      flash.innerHTML = ICON.play;
    } else {
      v.dataset.manualPause = "1";
      v.pause();
      flash.innerHTML = ICON.pause;
    }
    flash.classList.add('show');
    setTimeout(function () { flash.classList.remove('show'); }, 420);
  }

  function burstHeart(slide, ev) {
    var heart = el('div', 'axr-heartburst');
    heart.innerHTML = ICON.heartFill;
    var rect = slide.getBoundingClientRect();
    var x = ev ? ev.clientX - rect.left : rect.width / 2;
    var y = ev ? ev.clientY - rect.top : rect.height / 2;
    heart.style.left = x + 'px';
    heart.style.top = y + 'px';
    slide.querySelector('.axr-stage').appendChild(heart);
    requestAnimationFrame(function () { heart.classList.add('go'); });
    setTimeout(function () { if (heart.parentNode) heart.parentNode.removeChild(heart); }, 900);
  }

  // Opening a second shared link while the reels screen is already mounted is
  // a same-document hash change: no remount happens, so handle it here.
  function onHashChange() {
    if (!st.mounted) return;
    var id = deepLinkId();
    if (id) openDeepLink(id);
  }

  function onKey(e) {
    interactionRevision++;
    cancelAutoScroll(true);
    if (st.sheets.length) { if (e.key === 'Escape') closeTopSheet(); return; }
    if (!st.mounted) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); scrollToIndex(st.active + 1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); scrollToIndex(st.active - 1); }
    else if (e.key === ' ') { e.preventDefault(); togglePlay(st.active); }
    else if (e.key === 'l' || e.key === 'L') { toggleLike(st.items[st.active], st.active); }
    else if (e.key === 'c' || e.key === 'C') { openComments(st.items[st.active], st.active); }
    else if (e.key === 'm' || e.key === 'M') { toggleMute(); }
    else if (e.key === 's' || e.key === 'S') { toggleSave(st.items[st.active], st.active); }
  }

  function scrollToIndex(index) {
    cancelAutoScroll(false);
    if (!st.feed || index < 0 || index >= st.items.length) return;
    var slide = st.feed.querySelector('.axr-slide[data-index="' + index + '"]');
    if (!slide) return;
    // Instant jump; offsetTop keeps this correct when some slides are hidden
    // by the Following filter. Smooth scrolling raced the snap points.
    st.feed.scrollTop = slide.offsetTop;
  }

  // Drive the transition ourselves while scroll snapping is disabled. Native
  // smooth scrolling can race the mandatory snap point and skip a reel.
  function animateAutoAdvance(index) {
    if (!st.mounted || !st.feed || index < 0 || index >= st.items.length) return;
    var target = st.feed.querySelector('.axr-slide[data-index="' + index + '"]');
    if (!target || target.style.display === 'none') return;
    cancelAutoScroll(false);
    var feed = st.feed;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var from = feed.scrollTop, to = target.offsetTop;
    if (reduced || Math.abs(to - from) < 1) {
      feed.scrollTop = to;
      setActive(index);
      return;
    }
    var state = { feed: feed, index: index, frame: 0, snap: feed.style.scrollSnapType, started: null };
    autoScroll = state;
    feed.style.scrollSnapType = 'none';
    function frame(now) {
      if (autoScroll !== state || !st.mounted || st.feed !== feed) return;
      if (state.started === null) state.started = now;
      var t = Math.min(1, Math.max(0, (now - state.started) / 360));
      var easing = 1 - Math.pow(1 - t, 3);
      feed.scrollTop = from + (to - from) * easing;
      if (t < 1) { state.frame = requestAnimationFrame(frame); return; }
      feed.scrollTop = to;
      feed.style.scrollSnapType = state.snap;
      if (io && io.takeRecords) io.takeRecords();
      autoScroll = null;
      setActive(index);
    }
    state.frame = requestAnimationFrame(frame);
  }

  function cancelAutoScroll(activateNearest) {
    var state = autoScroll;
    if (!state) return;
    autoScroll = null;
    cancelAnimationFrame(state.frame);
    state.feed.style.scrollSnapType = state.snap;
    if (io && io.takeRecords) io.takeRecords();
    if (!activateNearest || !st.mounted || st.feed !== state.feed) return;
    var nearest = -1, distance = Infinity;
    Array.prototype.forEach.call(state.feed.querySelectorAll('.axr-slide'), function (slide) {
      if (slide.style.display === 'none') return;
      var d = Math.abs(slide.offsetTop - state.feed.scrollTop);
      if (d < distance) { distance = d; nearest = Number(slide.dataset.index); }
    });
    if (nearest >= 0 && nearest !== st.active) setActive(nearest);
  }

  function onScroll() {
    if (feedScrollRaf) return;
    feedScrollRaf = requestAnimationFrame(function () {
      feedScrollRaf = 0;
      if (!st.feed) return;
      if (st.feed.scrollTop + st.feed.clientHeight >= st.feed.scrollHeight - st.feed.clientHeight * 0.8) loadFeed(false);
    });
  }
  var feedScrollRaf = 0;

  function onResize() {
    cancelAutoScroll(true);
    if (st.feed) st.feed.style.scrollSnapType = 'y mandatory';
  }

  var blockedReel = null;
  function startReelPlayback(video) {
    if (window.AlixCalls?.hasMediaFocus?.()) return;
    video.play().then(function () {
      if (blockedReel === video) blockedReel = null;
    }).catch(function (error) {
      if (error?.name === 'NotAllowedError') blockedReel = video;
    });
  }

  function retryBlockedReel(event) {
    if (!blockedReel || !st.mounted || !st.root || !st.feed || document.hidden || !isReelsRoute() ||
        st.feed.classList.contains('is-comments-open') || document.documentElement.classList.contains('alix-story-viewing') ||
        event.target?.closest?.('button, a, input, textarea, select, video')) return;
    var active = st.feed.querySelectorAll('.axr-slide')[st.active]?.querySelector('video');
    if (active === blockedReel && active.paused && active.dataset.manualPause !== '1') startReelPlayback(active);
  }

  function toggleMute() {
    st.muted = !st.muted;
    Array.prototype.forEach.call(document.querySelectorAll('.axr-root video'), function (v) { v.muted = st.muted; });
    var btn = st.root && st.root.querySelector('[data-axr="mute"]');
    if (btn) {
      btn.innerHTML = st.muted ? ICON.soundOff : ICON.sound;
      btn.setAttribute('aria-label', st.muted ? 'Unmute' : 'Mute');
      if (st.muteHint) btn.appendChild(st.muteHint);
    }
    if (st.root) st.root.classList.toggle('is-muted', st.muted);
    toast(st.muted ? 'Sound off' : 'Sound on');
  }

  /* ------------------------------------------------------------------ */
  /* modes                                                               */
  /* ------------------------------------------------------------------ */

  function setMode(mode) {
    if (st.mode === mode) return;
    st.mode = mode;
    Array.prototype.forEach.call(st.root.querySelectorAll('.axr-tab'), function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-mode') === mode);
    });
    if (mode === 'following') {
      ensureFollowing().then(function () { applyModeFilter(true); });
    } else {
      applyModeFilter(true);
    }
  }

  function ensureFollowing() {
    if (st.followingIds) return Promise.resolve(st.followingIds);
    if (!st.me) return Promise.resolve((st.followingIds = new Set()));
    return api('/api/users/' + encodeURIComponent(st.me.username) + '/following').then(function (data) {
      st.followingIds = new Set(((data && data.items) || []).map(function (u) { return u.id; }));
      return st.followingIds;
    }).catch(function () { st.followingIds = new Set(); return st.followingIds; });
  }

  function applyModeFilter(jump) {
    if (!st.feed) return;
    var slides = st.feed.querySelectorAll('.axr-slide');
    var firstVisible = -1;
    Array.prototype.forEach.call(slides, function (slide, i) {
      var item = st.items[i];
      if (!item) return;
      var isSelf = st.me && st.me.id === item.author.id;
      var show = st.mode === 'foryou'
        ? true
        : Boolean(!isSelf && st.followingIds && st.followingIds.has(item.author.id));
      slide.style.display = show ? '' : 'none';
      if (!show) {
        var hiddenVideo = slide.querySelector('video');
        if (hiddenVideo) try { hiddenVideo.pause(); } catch (err) {}
      }
      if (show && firstVisible === -1) firstVisible = i;
    });
    var oldEmpty = st.feed.querySelector('.axr-state');
    if (oldEmpty && !st.loading && !st.feedFailed && st.items.length) oldEmpty.parentNode.removeChild(oldEmpty);
    if (firstVisible === -1 && st.mode === 'following') {
      if (st.loading || st.feedFailed || st.filling) return;
      if (!st.done && st.cursor && st.followingIds && st.followingIds.size) {
        st.filling = true;
        var token = loadToken;
        loadFeed(false).then(function (loaded) {
          if (token !== loadToken || !st.mounted) return;
          st.filling = false;
          if (loaded) applyModeFilter(jump);
        }).catch(function () { st.filling = false; });
      } else if (!st.filling) {
        var empty = el('div', 'axr-state');
        empty.innerHTML = '<div><h3>No reels from people you follow</h3><p>Follow a few creators to fill this tab.</p></div>';
        var b = el('button', '', { type: 'button' });
        b.textContent = 'Browse For You';
        b.addEventListener('click', function () { setMode('foryou'); });
        empty.querySelector('div').appendChild(b);
        st.feed.appendChild(empty);
      }
    }
    if (jump && firstVisible !== -1) {
      // Snap to the first reel this tab can actually show, then make it the
      // playing slide so returning to For You never leaves a blank stage.
      scrollToIndex(firstVisible);
      setActive(firstVisible);
    }
  }

  /* ------------------------------------------------------------------ */
  /* actions                                                             */
  /* ------------------------------------------------------------------ */

  function updateRail(item, index) {
    var slide = st.feed.querySelector('.axr-slide[data-index="' + index + '"]');
    if (!slide) return;
    var viewLabel = slide.querySelector('[data-role="views"]');
    if (viewLabel) {
      var viewCount = Number(item.viewCount) || 0;
      viewLabel.textContent = (fmt(viewCount) || '0') + (viewCount === 1 ? ' view' : ' views');
    }
    var like = slide.querySelector('[data-role="like"]');
    if (like) {
      like.classList.toggle('liked', !!item.likedByMe);
      like.querySelector('.axr-ic').innerHTML = item.likedByMe ? ICON.heartFill : ICON.heart;
      like.querySelector('.axr-count').textContent = fmt(item.likeCount) || 'Like';
      like.setAttribute('aria-pressed', item.likedByMe ? 'true' : 'false');
    }
    var comment = slide.querySelector('[data-role="comment"]');
    if (comment) comment.querySelector('.axr-count').textContent = fmt(item.commentCount) || 'Comment';
    var save = slide.querySelector('[data-role="save"]');
    if (save) {
      save.querySelector('.axr-ic').innerHTML = item.savedByMe ? ICON.bookmarkFill : ICON.bookmark;
      save.querySelector('.axr-count').textContent = item.savedByMe ? 'Saved' : 'Save';
    }
  }

  function engagementUrl(item, suffix) {
    return (item && item.postId ? '/api/posts/' + item.postId : '/api/reels/' + item.id) + suffix;
  }

  function toggleLike(item, index, button) {
    if (!item || !st.me) { toast('Sign in to like reels'); return; }
    if (item.likeInFlight) return;
    item.likeInFlight = true;
    var liked = !item.likedByMe;
    item.likedByMe = liked;
    item.likeCount = Math.max(0, (item.likeCount || 0) + (liked ? 1 : -1));
    updateRail(item, index);
    if (button) {
      window.AlixEngagement?.press(button, liked);
      if (liked) window.AlixEngagement?.burst('❤️', { currentTarget: button });
    }
    // Posts expose like/unlike as separate verbs; reels toggle on POST.
    var method = item.postId ? (liked ? 'POST' : 'DELETE') : 'POST';
    api(engagementUrl(item, '/like'), { method: method }).then(function (data) {
      var landed = data && (typeof data.liked === 'boolean' ? data.liked : data.is_liked);
      if (typeof landed === 'boolean' && landed !== item.likedByMe) {
        item.likedByMe = landed;
        item.likeCount = Math.max(0, (item.likeCount || 0) + (landed ? 1 : -1));
        updateRail(item, index);
      }
    }).catch(function (err) {
      item.likedByMe = !liked;
      item.likeCount = Math.max(0, (item.likeCount || 0) + (liked ? -1 : 1));
      updateRail(item, index);
      toast(err.message || 'Could not like this reel');
    }).finally(function () { item.likeInFlight = false; });
  }

  function toggleSave(item, index) {
    if (!item || !st.me) { toast('Sign in to save reels'); return; }
    var saved = !item.savedByMe;
    item.savedByMe = saved;
    updateRail(item, index);
    api(engagementUrl(item, '/save'), { method: 'POST' }).then(function (data) {
      var landed = data && (typeof data.saved === 'boolean' ? data.saved : data.is_saved);
      if (typeof landed === 'boolean') {
        item.savedByMe = landed;
        updateRail(item, index);
      }
      toast(saved ? 'Saved to your collection' : 'Removed from saved');
    }).catch(function (err) {
      item.savedByMe = !saved;
      updateRail(item, index);
      toast(err.message || 'Could not save this reel');
    });
  }

  function ensureProfile(username) {
    if (st.profiles[username]) return Promise.resolve(st.profiles[username]);
    return api('/api/users/' + encodeURIComponent(username)).then(function (data) {
      st.profiles[username] = (data && data.profile) || null;
      return st.profiles[username];
    }).catch(function () { return null; });
  }

  function syncFollowUi() {
    Array.prototype.forEach.call(document.querySelectorAll('.axr-slide'), function (slide) {
      var idx = Number(slide.getAttribute('data-index'));
      var item = st.items[idx];
      if (!item) return;
      var isSelf = st.me && st.me.id === item.author.id;
      var state = isSelf ? 'self' : (st.following[item.author.id] || null);
      var link = slide.querySelector('.axr-follow-link');
      var badge = slide.querySelector('.axr-follow-badge');
      var required = !!st.requiredFollows[item.author.id] && state === 'following';
      if (link) {
        link.disabled = required;
        link.title = required ? 'Following official ALIX accounts is required' : '';
        link.style.display = isSelf ? 'none' : '';
        if (state === 'following') { link.textContent = 'Following'; link.classList.add('is-following'); }
        else if (state === 'requested') { link.textContent = 'Requested'; link.classList.add('is-following'); }
        else { link.textContent = 'Follow'; link.classList.remove('is-following'); }
      }
      if (badge) {
        var following = state === 'following' || state === 'requested';
        badge.style.display = isSelf ? 'none' : '';
        badge.disabled = required;
        badge.title = required ? 'Following official ALIX accounts is required' : '';
        badge.classList.toggle('is-following', following);
        badge.innerHTML = following ? ICON.check : ICON.plus;
        badge.setAttribute('aria-label', following ? 'Following ' + item.author.username : 'Follow ' + item.author.username);
      }
    });
  }

  function hydrateFollow(item, index) {
    if (!item || !st.me || st.me.id === item.author.id) return;
    if (Object.prototype.hasOwnProperty.call(st.following, item.author.id)) { syncFollowUi(); return; }
    ensureProfile(item.author.username).then(function (profile) {
      st.following[item.author.id] = (profile && profile.followState) || 'none';
      st.requiredFollows[item.author.id] = !!(profile && profile.requiredFollow);
      syncFollowUi();
    });
  }

  function toggleFollow(item, index) {
    if (!item) return;
    if (!st.me) { toast('Sign in to follow creators'); return; }
    var id = item.author.id;
    var current = st.following[id] || 'none';
    if (current === 'following' && st.requiredFollows[id]) return;
    var next = current === 'following' || current === 'requested' ? 'none' : 'following';
    st.following[id] = next;
    syncFollowUi();
    var req = next === 'none'
      ? api('/api/users/' + id + '/follow', { method: 'DELETE' })
      : api('/api/users/' + id + '/follow', { method: 'POST' });
    req.then(function (data) {
      if (data && data.followState) st.following[id] = data.followState;
      if (data && data.requiredFollow) st.requiredFollows[id] = true;
      syncFollowUi();
      toast(next === 'none' ? 'Unfollowed ' + item.author.username : 'Following ' + item.author.username);
    }).catch(function (err) {
      st.following[id] = current;
      syncFollowUi();
      toast(err.message || 'Could not update follow');
    });
  }

  /* ------------------------------------------------------------------ */
  /* sheets                                                              */
  /* ------------------------------------------------------------------ */

  function openSheet(content, opts) {
    opts = opts || {};
    var scrim = el('div', 'axr-scrim-layer' + (opts.center ? ' is-center' : ''));
    var sheet = el('div', 'axr-sheet' + (opts.cls ? ' ' + opts.cls : ''));
    sheet.appendChild(content);
    scrim.appendChild(sheet);
    scrim.addEventListener('mousedown', function (e) { if (e.target === scrim) closeSheet(scrim); });
    document.body.appendChild(scrim);
    st.sheets.push(scrim);
    return scrim;
  }

  function closeSheet(scrim) {
    if (scrim && scrim.parentNode) scrim.parentNode.removeChild(scrim);
    st.sheets = st.sheets.filter(function (s) { return s !== scrim; });
    if (scrim && scrim.unlockComments) scrim.unlockComments();
  }

  function closeTopSheet() {
    var top = st.sheets[st.sheets.length - 1];
    if (top) closeSheet(top);
  }

  function closeAllSheets() {
    st.sheets.slice().forEach(closeSheet);
    st.sheets = [];
  }

  function sheetHead(title, sub, onClose) {
    var head = el('div', 'axr-sheet-head');
    var h = el('h3');
    h.textContent = title;
    head.appendChild(h);
    if (sub) {
      var s = el('span', 'axr-sub');
      s.textContent = sub;
      head.appendChild(s);
    }
    var spacer = el('span');
    spacer.style.flex = '1';
    var close = el('button', 'axr-sheet-close', { type: 'button', 'aria-label': 'Close' });
    close.innerHTML = ICON.close;
    close.addEventListener('click', onClose);
    head.appendChild(spacer);
    head.appendChild(close);
    return head;
  }

  /* ---------------------------- comments ---------------------------- */

  function openComments(item, index, focusId) {
    if (!item) return;
    var wrap = el('div', 'axr-comments');
    var count = item.commentCount || 0;
    var scrim = null;
    wrap.appendChild(sheetHead('Comments', count ? String(count) : 'Be the first', function () { closeSheet(scrim); }));

    var list = el('div', 'axr-comment-list');
    list.tabIndex = 0;
    list.setAttribute('aria-label', 'Comments list');
    list.innerHTML = '<div class="axr-cempty">Loading comments…</div>';
    var body = el('div', 'axr-sheet-body');
    body.style.display = 'flex';
    body.style.flexDirection = 'column';
    body.appendChild(list);

    var composer = el('div', 'axr-composer');
    var input = el('input', '', { type: 'text', placeholder: 'Add a comment…', maxlength: '500', 'aria-label': 'Add a comment' });
    var send = el('button', '', { type: 'button', 'aria-label': 'Post comment' });
    send.innerHTML = ICON.send;
    send.disabled = true;
    composer.appendChild(input);
    if (window.AlixExpressions) window.AlixExpressions.attach(input);
    composer.appendChild(send);

    wrap.appendChild(body);
    wrap.appendChild(composer);

    var feed = st.feed;
    var focusTarget = document.activeElement;
    if (feed && feed.classList.contains('is-comments-open')) return;
    scrim = openSheet(wrap, { cls: 'axr-comments-sheet' });
    if (feed) {
      feed.classList.add('is-comments-open');
      feed.inert = true;
      var playing = feed.querySelector('.axr-slide[data-index="' + st.active + '"] video');
      var shouldResume = playing && !playing.paused && !playing.ended;
      feed.querySelectorAll('video').forEach(function (video) { video.pause(); });
      scrim.unlockComments = function () {
        feed.inert = false;
        feed.classList.remove('is-comments-open');
        if (shouldResume && st.mounted && isReelsRoute() && !document.hidden &&
            playing === feed.querySelector('.axr-slide[data-index="' + st.active + '"] video')) {
          playing.play().catch(function () {});
        }
        if (focusTarget && feed.contains(focusTarget)) focusTarget.focus({ preventScroll: true });
      };
    }
    var dialog = scrim.querySelector('.axr-sheet');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', 'Comments');
    dialog.querySelector('.axr-sheet-close').focus({ preventScroll: true });

    var sort = window.AlixCommentActions?.sort(), loadVersion = 0;
    function order() { return sort?.value || ''; }
    if (sort) {
      dialog.querySelector('.axr-sheet-close').before(sort);
      sort.addEventListener('change', loadComments);
    }
    var replyTo = null, pending = null;
    function syncSend() { send.disabled = !!pending || !input.value.trim(); }
    input.addEventListener('input', syncSend);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && input.value.trim() && !e.isComposing) { e.preventDefault(); submit(); }
    });
    send.addEventListener('click', submit);

    function submit() {
      var text = input.value.trim();
      if (!text || pending) return;
      var payload = replyTo ? { body: '@' + replyTo.author.username + ' ' + text, parentId: replyTo.id } : { body: text };
      pending = { id: 'pending', body: payload.body, author: { username: 'You' }, parentId: payload.parentId, createdAt: new Date().toISOString() };
      input.readOnly = true;
      syncSend();
      renderComments(commentItems);
      list.scrollTop = list.scrollHeight;
      api(engagementUrl(item, '/comments'), { body: payload }).then(function (data) {
        pending = null;
        input.value = '';
        item.commentCount = Number.isFinite(data?.commentCount) ? data.commentCount : (item.commentCount || 0) + 1;
        updateRail(item, index);
        var sub = wrap.querySelector('.axr-sub');
        if (sub) sub.textContent = String(item.commentCount);
        replyTo = null;
        input.placeholder = 'Add a comment…';
        if (data && data.comment) {
          commentItems = commentItems.filter(function (row) { return row.id !== data.comment.id; });
          if (order() === 'newest') commentItems.unshift(data.comment);
          else commentItems.push(data.comment);
          renderComments(commentItems);
          list.scrollTop = order() === 'newest' ? 0 : list.scrollHeight;
        } else loadComments();
      }).catch(function (err) {
        pending = null;
        renderComments(commentItems);
        toast(err.message || 'Could not post comment');
      }).finally(function () { input.readOnly = false; syncSend(); });
    }

    var commentItems = [];
    var nextCommentCursor = null;
    var loadingComments = false;
    var commentsArePost = !!item.postId;

    function loadComments() {
      var version = ++loadVersion;
      api(engagementUrl(item, '/comments') + '?sort=' + encodeURIComponent(order()) + (focusId ? '&focus=' + encodeURIComponent(focusId) : '')).then(function (data) {
        if (version !== loadVersion) return;
        commentItems = (data && data.items) || [];
        nextCommentCursor = (data && data.nextCursor) || null;
        renderComments(commentItems);
        if (focusId) {
          var target = Array.from(list.querySelectorAll('[data-comment]')).find(function (node) { return node.dataset.comment === focusId; });
          if (target) { target.classList.add('alix-comment-target'); target.scrollIntoView({ block: 'center' }); }
          focusId = null;
        }
      }).catch(function () {
        if (version === loadVersion) list.innerHTML = '<div class="axr-cempty">Could not load comments.</div>';
      });
    }

    function renderComments(items) {
      list.innerHTML = '';
      if (!items.length && !pending) {
        list.innerHTML = '<div class="axr-cempty">No comments yet. Start the conversation.</div>';
        return;
      }
      function moreButton() {
        var more = el('button', 'axr-comment-more', { type: 'button' });
        more.textContent = commentsArePost ? 'Load more comments' : 'Load older comments';
        more.addEventListener('click', loadOlderComments);
        return more;
      }
      if (nextCommentCursor && !commentsArePost && !order()) list.appendChild(moreButton());
      items.concat(pending ? [pending] : []).forEach(function (c) {
        var row = el('div', 'axr-comment', { 'data-comment': c.id });
        if (c.parentId) row.classList.add('alixc-reply');
        row.appendChild(avatarNode(c.author.avatarUrl, c.author.username, 'axr-cavatar'));
        var bodyEl = el('div', 'axr-cbody');
        var meta = el('div', 'axr-cmeta');
        var name = el('a', 'axr-cname', { href: profileUrl(c.author.username) });
        name.textContent = c.author.username;
        if (c === pending) name.removeAttribute('href');
        var commentBadge = window.AlixMentions && window.AlixMentions.badge(c.author);
        if (commentBadge) name.appendChild(commentBadge);
        var time = el('span', 'axr-ctime');
        time.textContent = c === pending ? "Sending…" : timeAgo(c.createdAt);
        meta.appendChild(name);
        meta.appendChild(time);
        var text = el('p', 'axr-ctext');
        if (window.AlixExpressions) window.AlixExpressions.render(text, c.body);
        else text.textContent = c.body;
        if (window.AlixMentions) window.AlixMentions.linkify(text);
        var actions = el('div', 'axr-cactions');
        var like = el('button', '', { type: 'button' });
        like.classList.toggle('on', !!c.likedByMe);
        like.setAttribute('aria-pressed', String(!!c.likedByMe));
        like.dataset.alixLikeButton = '';
        like.textContent = (c.likedByMe ? 'Liked' : 'Like') + (c.likeCount ? ' ' + fmt(c.likeCount) : '');
        var reply = el('button', '', { type: 'button' });
        reply.textContent = 'Reply';
        actions.appendChild(like);
        actions.appendChild(reply);
        bodyEl.appendChild(meta);
        bodyEl.appendChild(text);
        if (c !== pending) bodyEl.appendChild(actions);
        if (c.isMine && window.AlixCommentActions) {
          var path = commentsArePost ? '/api/comments/' + encodeURIComponent(c.id) : engagementUrl(item, '/comments/') + encodeURIComponent(c.id);
          window.AlixCommentActions.own(actions, c, path, function (body, total) {
            var scroll = list.scrollTop;
            if (body == null) {
              commentItems = commentItems.filter(function (row) { return row.id !== c.id; });
              item.commentCount = Number.isFinite(total) ? total : Math.max(0, Number(item.commentCount || 0) - 1);
              updateRail(item, index);
              var sub = wrap.querySelector('.axr-sub');
              if (sub) sub.textContent = String(item.commentCount);
            } else c.body = body;
            renderComments(commentItems);
            list.scrollTop = scroll;
          }, toast);
        }
        row.appendChild(bodyEl);
        list.appendChild(row);

        reply.addEventListener('click', function () {
          replyTo = c;
          input.placeholder = 'Reply to ' + c.author.username + '…';
          input.focus({ preventScroll: true });
        });

        like.addEventListener('click', function () {
          if (!st.me) { toast('Sign in to like comments'); return; }
          if (like.disabled) return;
          like.disabled = true;
          var old = !!c.likedByMe, oldCount = c.likeCount || 0;
          var on = !old;
          function update(liked, count) {
            c.likedByMe = liked;
            c.likeCount = count;
            like.classList.toggle('on', liked);
            like.setAttribute('aria-pressed', String(liked));
            like.textContent = (liked ? 'Liked' : 'Like') + (count ? ' ' + fmt(count) : '');
          }
          update(on, Math.max(0, oldCount + (on ? 1 : -1)));
          window.AlixEngagement?.press(like, on);
          var path = commentsArePost ? '/api/comments/' + encodeURIComponent(c.id) + '/like' : engagementUrl(item, '/comments/') + encodeURIComponent(c.id) + '/like';
          api(path, { method: on ? 'POST' : 'DELETE', body: on ? {} : undefined }).then(function (data) {
            if (Number.isFinite(data?.likeCount)) update(on, data.likeCount);
          }).catch(function () {
            update(old, oldCount);
            toast('Could not update like');
          }).finally(function () { like.disabled = false; });
        });
      });

      if (nextCommentCursor && (commentsArePost || order())) list.appendChild(moreButton());
    }

    function loadOlderComments() {
      if (!nextCommentCursor || loadingComments) return;
      loadingComments = true;
      var button = list.querySelector('.axr-comment-more');
      if (button) { button.disabled = true; button.textContent = 'Loading…'; }
      var version = loadVersion;
      api(engagementUrl(item, '/comments') + '?cursor=' + encodeURIComponent(nextCommentCursor) + '&sort=' + encodeURIComponent(order())).then(function (data) {
        if (version !== loadVersion) return;
        var oldHeight = list.scrollHeight;
        var oldTop = list.scrollTop;
        var seen = new Set(commentItems.map(function (c) { return c.id; }));
        var older = ((data && data.items) || []).filter(function (c) { return !seen.has(c.id); });
        commentItems = commentsArePost || order() ? commentItems.concat(older) : older.concat(commentItems);
        if (commentsArePost && !order()) commentItems.sort(function (a, b) {
          return Date.parse(a.createdAt) - Date.parse(b.createdAt) || String(a.id).localeCompare(String(b.id));
        });
        nextCommentCursor = (data && data.nextCursor) || null;
        renderComments(commentItems);
        list.scrollTop = commentsArePost || order() ? oldTop : oldTop + list.scrollHeight - oldHeight;
      }).catch(function () {
        if (button) { button.disabled = false; button.textContent = 'Retry loading comments'; }
      }).finally(function () { loadingComments = false; });
    }

    loadComments();
  }

  /* ------------------------------ share ----------------------------- */

  var SHARE_ORIGIN = 'https://alix.alphaandomegacollege.org';
  function shareUrl(item) {
    return SHARE_ORIGIN + '/reels#' + item.id;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  function openShare(item) {
    if (!item) return;
    var wrap = el('div');
    var scrim = null;
    wrap.appendChild(sheetHead('Share', null, function () { closeSheet(scrim); }));
    var list = el('div', 'axr-share-list');

    list.appendChild(shareRow(ICON.link, 'Copy link', 'Copy this reel’s link', function () {
      copyText(shareUrl(item)).then(function () {
        closeSheet(scrim);
        toast('Link copied');
      });
    }));

    list.appendChild(shareRow(ICON.chat, 'Send in Messages', 'Share the link with a chat', function () {
      copyText(shareUrl(item)).then(function () {
        closeSheet(scrim);
        toast('Link copied — choose a chat');
        setTimeout(function () { (window.AlixNav || function (p) { location.href = p; })('/messages'); }, 350);
      });
    }));

    if (navigator.share) {
      list.appendChild(shareRow(ICON.send, 'Share to…', 'WhatsApp, Mail and more', function () {
        navigator.share({
          title: 'Reel by @' + item.author.username,
          text: item.caption || 'Watch this reel on ALIX',
          url: shareUrl(item)
        }).then(function () { closeSheet(scrim); }).catch(function () {});
      }));
    }

    list.appendChild(shareRow(ICON.bookmark, item.savedByMe ? 'Remove from saved' : 'Save reel', 'Keep it in your collection', function () {
      toggleSave(item, st.active);
      closeSheet(scrim);
    }));

    wrap.appendChild(list);
    scrim = openSheet(wrap);
  }

  function shareRow(icon, title, sub, onClick) {
    var b = el('button', 'axr-share-item', { type: 'button' });
    var ic = el('span', 'axr-share-ic');
    ic.innerHTML = icon;
    var t = el('span');
    t.innerHTML = '<span>' + escapeHtml(title) + '</span><small>' + escapeHtml(sub) + '</small>';
    b.appendChild(ic);
    b.appendChild(t);
    b.addEventListener('click', onClick);
    return b;
  }

  /* ------------------------------ audio ----------------------------- */

  function openAudio(item, index) {
    if (!item) return;
    var wrap = el('div', 'axr-audio-sheet');
    var scrim = null;
    wrap.appendChild(sheetHead('Audio', null, function () { closeSheet(scrim); }));
    var head = el('div', 'axr-audio-head');
    var art = el('div', 'axr-audio-art');
    art.innerHTML = ICON.music;
    var info = el('div');
    info.innerHTML = '<h4>' + escapeHtml(item.audioTitle || 'Original audio') + '</h4><p>@' + escapeHtml(item.author.username) + '</p>';
    head.appendChild(art);
    head.appendChild(info);
    wrap.appendChild(head);

    var same = st.items.filter(function (x) {
      return x.audioTitle === item.audioTitle && x.author.id === item.author.id;
    }).slice(0, 12);
    if (same.length) {
      var label = el('div', 'axr-sheet-head');
      label.innerHTML = '<h3>Reels with this audio</h3>';
      wrap.appendChild(label);
      var list = el('div', 'axr-audio-list');
      same.forEach(function (x) {
        var row = el('button', 'axr-audio-row', { type: 'button' });
        if (videoPoster(x)) {
          var img = document.createElement('img');
          img.src = videoPoster(x);
          img.alt = '';
          row.appendChild(img);
        }
        var span = el('span');
        span.textContent = x.caption ? x.caption.slice(0, 60) : 'Reel by @' + x.author.username;
        row.appendChild(span);
        row.addEventListener('click', function () {
          closeSheet(scrim);
          var target = st.items.findIndex(function (y) { return y.id === x.id; });
          if (target >= 0) scrollToIndex(target);
        });
        list.appendChild(row);
      });
      wrap.appendChild(list);
    }
    scrim = openSheet(wrap);
  }

  /* ------------------------------ menu ------------------------------ */

  function openReelMenu(item) {
    item = item || st.items[st.active];
    if (!item) return;
    var wrap = el('div');
    var scrim = null;
    wrap.appendChild(sheetHead('Options', null, function () { closeSheet(scrim); }));
    var list = el('div', 'axr-menu');

    list.appendChild(menuRow(ICON.link, 'Copy link', function () {
      copyText(shareUrl(item)).then(function () { toast('Link copied'); closeSheet(scrim); });
    }));
    list.appendChild(menuRow(ICON.bookmark, item.savedByMe ? 'Remove from saved' : 'Save reel', function () {
      toggleSave(item, st.active); closeSheet(scrim);
    }));
    if (st.me && st.me.id !== item.author.id) {
      list.appendChild(menuRow(ICON.unseen, 'Report', function () {
        closeSheet(scrim);
        window.AlixModeration.report(item.postId ? 'post' : 'reel', item.postId || item.id, function () {
          removeItem(item.id);
        });
      }));
    }
    list.appendChild(menuRow(ICON.unseen, 'Not interested', function () {
      closeSheet(scrim);
      if (!st.me) { hideId(item.id); removeItem(item.id); return; }
      api('/api/discovery/feedback', { body: { kind: item.postId ? 'post' : 'reel', id: item.postId || item.id, action: 'hide' } }).then(function () {
        hideId(item.id); removeItem(item.id);
      }).catch(function () { toast('Could not hide this item'); });
    }));
    list.appendChild(menuRow(ICON.sound, st.muted ? 'Turn sound on' : 'Turn sound off', function () {
      toggleMute(); closeSheet(scrim);
    }));
    list.appendChild(menuRow(ICON.check, 'Open @' + item.author.username, function () {
      closeSheet(scrim); (window.AlixNav || function (p) { location.href = p; })(profileUrl(item.author.username));
    }));

    wrap.appendChild(list);
    scrim = openSheet(wrap);
  }

  function menuRow(icon, label, onClick) {
    var b = el('button', 'axr-menu-item', { type: 'button' });
    b.innerHTML = '<span style="display:grid;place-items:center">' + icon + '</span><span>' + escapeHtml(label) + '</span>';
    b.addEventListener('click', onClick);
    return b;
  }

  function removeItem(id) {
    var idx = st.items.findIndex(function (x) { return x.id === id; });
    if (idx === -1) return;
    var slide = st.feed.querySelector('.axr-slide[data-id="' + id + '"]');
    if (slide) {
      var wasActive = idx === st.active;
      slide.parentNode.removeChild(slide);
      st.items.splice(idx, 1);
      Array.prototype.forEach.call(st.feed.querySelectorAll('.axr-slide'), function (s, i) {
        s.setAttribute('data-index', String(i));
      });
      if (wasActive && st.items.length) {
        st.active = -1;
        scrollToIndex(Math.min(idx, st.items.length - 1));
        setTimeout(function () { setActive(Math.min(idx, st.items.length - 1)); }, 60);
      }
    }
    toast('Hidden — you’ll see fewer like this');
  }

  /* ------------------------------------------------------------------ */
  /* deep link                                                           */
  /* ------------------------------------------------------------------ */

  // A video that only exists as a post has no reel row; adapt the post so it
  // can still open here, and keep its engagement on the post endpoints.
  function fetchPinned(id) {
    return api('/api/reels/' + id).then(function (data) {
      return (data && data.reel) || null;
    }).catch(function () {
      return api('/api/posts/' + id).then(function (data) {
        var post = data && data.post;
        if (!post) return null;
        var list = post.media || [];
        var video = list.filter(function (m) { return m.kind === 'video'; })[0] || list[0];
        if (!video) return null;
        return {
          id: post.id,
          postId: post.id,
          author: post.author,
          media: video,
          caption: post.caption,
          audioTitle: post.music ? post.music.title : null,
          music: post.music || null,
          likeCount: post.likeCount || 0,
          viewCount: post.viewCount || 0,
          commentCount: post.commentCount || 0,
          likedByMe: !!post.likedByMe,
          savedByMe: !!post.savedByMe,
          createdAt: post.createdAt
        };
      }).catch(function () { return null; });
    });
  }

  function openDeepLink(id) {
    var comment = new URLSearchParams(location.search).get('comment');
    var token = loadToken;
    fetchPinned(id).then(function (item) {
      if (!st.mounted || token !== loadToken) return;
      clearPin();
      if (!item) { st.pendingDeep = null; return; }
      var existing = st.items.findIndex(function (x) { return x.id === item.id; });
      if (existing > 0) {
        // Pull it out of the algorithmic order and make it the opening slide.
        st.items.splice(existing, 1);
        var old = st.feed.querySelector('.axr-slide[data-id="' + item.id + '"]');
        if (old) old.parentNode.removeChild(old);
        existing = -1;
      }
      if (existing === -1) {
        st.items.unshift(item);
        var first = st.feed.querySelector('.axr-slide');
        st.feed.insertBefore(renderSlide(item, 0), first || null);
        Array.prototype.forEach.call(st.feed.querySelectorAll('.axr-slide'), function (s, i) {
          s.setAttribute('data-index', String(i));
        });
        st.active = -1;
        observeSlides();
      }
      st.pendingDeep = null;
      syncUrl(item);
      setTimeout(function () {
        if (!st.mounted || token !== loadToken) return;
        scrollToIndex(0); setActive(0);
        if (comment) openComments(st.items[0], 0, comment);
      }, 80);
    }).catch(function () {
      st.pendingDeep = null;
    });
  }

  /* ------------------------------------------------------------------ */
  /* toast                                                               */
  /* ------------------------------------------------------------------ */

  var toastTimer = null;
  function toast(message) {
    if (!st.root) return;
    var node = st.root.querySelector('.axr-toast');
    if (!node) {
      node = el('div', 'axr-toast', { role: 'status', 'aria-live': 'polite' });
      st.root.appendChild(node);
    }
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('show'); }, 2200);
  }

  /* ------------------------------------------------------------------ */
  /* boot + route watching                                               */
  /* ------------------------------------------------------------------ */

  function iconButton(icon, label, onClick) {
    var b = el('button', 'axr-iconbtn', { type: 'button', 'aria-label': label });
    b.innerHTML = icon;
    b.addEventListener('click', onClick);
    return b;
  }

  function sync() {
    var onRoute = isReelsRoute();
    if (onRoute && !st.mounted) {
      if (!hideNative()) {
        // The native screen mounts a tick later.
        setTimeout(function () { if (isReelsRoute() && !st.mounted) mount(); }, 120);
        return;
      }
      mount();
    } else if (!onRoute && st.mounted) {
      unmount();
    }
    if (st.mounted) {
      if (!document.querySelector('.axr-root')) document.body.appendChild(st.root);
      if (!nativeHost || !nativeHost.isConnected || nativeHost.style.display !== 'none') hideNative();
    }
  }

  function start() {
    // Paint black the moment /reels loads so the native skeleton (grey blocks)
    // never flashes before our viewer takes over.
    if (isReelsRoute()) {
      try {
        var boot = document.createElement('style');
        boot.id = 'axr-boot';
        boot.textContent = 'html.axr-pending,html.axr-pending body{background:#000!important}' +
          'html.axr-pending .alix-reels-scroll,html.axr-pending .alix-immersive main,html.axr-pending .alix-immersive .animate-pulse{visibility:hidden!important}';
        document.head.appendChild(boot);
        document.documentElement.classList.add('axr-pending');
      } catch (err) {}
    }
    sync();
    ['pushState', 'replaceState'].forEach(function (fn) {
      var orig = history[fn];
      history[fn] = function () {
        var out = orig.apply(this, arguments);
        setTimeout(sync, 40);
        return out;
      };
    });
    window.addEventListener('popstate', function () { setTimeout(sync, 40); });
    routeTimer = setInterval(sync, 800);
    var mo = new MutationObserver(function () { if (isReelsRoute() && !st.mounted) sync(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  window.AlixReels = {
    __v: VERSION,
    open: function () { if (isReelsRoute()) sync(); },
    state: function () { return { mounted: st.mounted, count: st.items.length, active: st.active, mode: st.mode, muted: st.muted, ids: st.items.map(function (i) { return i.id; }) }; },
    close: unmount
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
