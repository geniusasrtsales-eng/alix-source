/**
 * ALIX runtime safety net.
 *
 * Loaded first in index.html, before the React bundle. It adds four things the
 * patch layer was missing:
 *
 *   1. A global error listener. If the bundle fails before React paints, the
 *      screen would stay blank; instead a small recovery card offers Reload and
 *      Home. Nothing renders while the app is healthy.
 *   2. One-shot recovery for a failed module/script load, which is what a phone
 *      sees when a deploy changes asset hashes while the WebView still holds the
 *      old index.html.
 *   3. An offline/online pill, so a dropped connection is explained instead of
 *      leaving dead buttons.
 *   4. A single retry for same-origin API GETs that fail at the network level
 *      (mobile handoff, DNS blip). Aborted and non-2xx responses are never
 *      retried, and POST/PUT/PATCH/DELETE are never replayed.
 *
 * Errors are also kept in a small in-memory + sessionStorage ring buffer and
 * exposed as window.AlixDiagnostics for debugging.
 */
(function () {
  'use strict';
  if (window.__alixRuntime) return;
  window.__alixRuntime = true;

  var LOG_KEY = 'alix.errlog';
  var RELOAD_KEY = 'alix.chunk.reload';
  var MAX_LOG = 20;
  var errors = [];
  var loadErrors = [];

  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  /* ---------------------------------------------------------------- styles */

  var STYLE_ID = 'alix-runtime-style';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#alix-net-pill{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);',
      'transform:translate(-50%,-140%);z-index:2147483000;display:flex;align-items:center;gap:8px;',
      'padding:8px 14px;border-radius:999px;background:rgba(16,27,53,.95);color:#fff;',
      'font:600 12.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;',
      'box-shadow:0 10px 30px rgba(2,8,20,.3);opacity:0;pointer-events:none;',
      'max-width:calc(100vw - 24px);white-space:nowrap;',
      'transition:transform .28s cubic-bezier(.22,1,.36,1),opacity .2s ease}',
      '#alix-net-pill.on{transform:translate(-50%,0);opacity:1}',
      '#alix-net-pill .anp-dot{width:7px;height:7px;border-radius:50%;background:#f59e0b;',
      'box-shadow:0 0 0 3px rgba(245,158,11,.18);flex:0 0 auto}',
      '#alix-net-pill.ok .anp-dot{background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.2)}',

      '#alix-recovery{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;',
      'justify-content:center;padding:24px;background:var(--bg,#f6f8fb);color:var(--text,#101b35);',
      'font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}',
      '#alix-recovery .arx-card{width:100%;max-width:340px;text-align:center;padding:26px 22px;',
      'background:var(--surface,#fff);border:1px solid var(--border,#e6ebf2);border-radius:20px;',
      'box-shadow:0 18px 48px -20px rgba(16,27,53,.35)}',
      '#alix-recovery .arx-mark{width:46px;height:46px;margin:0 auto 14px;border-radius:14px;',
      'display:grid;place-items:center;background:#e8f7f1;color:#0b7a57;',
      'font:800 20px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}',
      '#alix-recovery h2{margin:0 0 6px;font-size:17px;font-weight:700;letter-spacing:-.01em}',
      '#alix-recovery p{margin:0 0 18px;font-size:13px;line-height:1.5;color:var(--text-muted,#61708c)}',
      '#alix-recovery .arx-btn{display:flex;align-items:center;justify-content:center;width:100%;',
      'height:42px;border-radius:12px;border:0;cursor:pointer;font:600 14px/1 ui-sans-serif,system-ui,sans-serif}',
      '#alix-recovery .arx-primary{background:#00a878;color:#fff;margin-bottom:9px}',
      '#alix-recovery .arx-close{position:absolute;top:14px;right:14px;width:34px;height:34px;border:0;border-radius:50%;background:var(--surface-2,#f1f4f8);color:inherit;font:600 18px/1 sans-serif}',
      '#alix-recovery .arx-primary:active{transform:scale(.985)}',
      '#alix-recovery .arx-ghost{background:var(--surface-2,#f1f4f8);color:inherit}',
      '#alix-recovery .arx-detail{margin-top:14px;font-size:11px;line-height:1.45;',
      'color:var(--text-subtle,#93a0b4);word-break:break-word;max-height:54px;overflow:hidden}',
      '@media (prefers-reduced-motion: reduce){#alix-net-pill{transition:none}}'
    ].join('');
    (document.head || document.documentElement).appendChild(style);
  }

  /* ------------------------------------------------------------ diagnostics */

  function describe(value) {
    if (!value) return 'Unknown error';
    if (typeof value === 'string') return value;
    if (value.message) return String(value.message);
    try { return String(value); } catch (e) { return 'Unknown error'; }
  }

  function record(kind, message, source, line) {
    var entry = {
      t: Date.now(),
      kind: kind,
      message: String(message || '').slice(0, 300),
      where: String(source || '').slice(0, 160) + (line ? ':' + line : ''),
      path: String(location.pathname || '').slice(0, 120)
    };
    errors.push(entry);
    if (errors.length > MAX_LOG) errors.shift();
    loadErrors.push(entry);
    if (loadErrors.length > MAX_LOG) loadErrors.shift();
    try {
      sessionStorage.setItem(LOG_KEY, JSON.stringify(errors.slice(-MAX_LOG)));
    } catch (e) {}
    return entry;
  }

  try {
    var saved = JSON.parse(sessionStorage.getItem(LOG_KEY) || '[]');
    if (Array.isArray(saved)) errors = saved.slice(-MAX_LOG);
  } catch (e) {}

  window.AlixDiagnostics = {
    errors: function () { return errors.slice(); },
    clear: function () {
      errors = [];
      try { sessionStorage.removeItem(LOG_KEY); } catch (e) {}
    },
    summary: function () {
      if (!errors.length) return 'No errors recorded.';
      return errors.map(function (e) {
        return new Date(e.t).toISOString() + ' [' + e.kind + '] ' + e.message +
          (e.where ? ' @ ' + e.where : '') + ' (' + e.path + ')';
      }).join('\n');
    }
  };

  /* --------------------------------------------------------- recovery panel */

  var recoveryShown = false;
  var recoveryObserver = null;
  var recoveryPoll = null;
  var recoveryTimer = null;

  function rootLooksEmpty() {
    var root = document.getElementById('root');
    if (!root) return true;
    return root.children.length === 0 && !root.textContent.trim();
  }

  // Login / password / standalone pages render outside the main app flow; a
  // blank #root there is not necessarily a crash.
  function isAuthSurface() {
    if (document.querySelector('script[data-alix-entry]')) return false;
    return /^\/(auth|login|signup|register|forgot-password|reset-password|verify-email|download)(\/|$)/.test(
      location.pathname
    );
  }

  function hideRecovery() {
    if (recoveryObserver) recoveryObserver.disconnect();
    recoveryObserver = null;
    if (recoveryPoll) clearInterval(recoveryPoll);
    recoveryPoll = null;
    if (recoveryTimer) clearTimeout(recoveryTimer);
    recoveryTimer = null;
    var el = document.getElementById('alix-recovery');
    if (el && el.parentNode) el.parentNode.removeChild(el);
    recoveryShown = false;
  }
  window.AlixHideRecovery = hideRecovery;

  function showRecovery(detail) {
    if (recoveryShown || document.hidden || isAuthSurface()) return;
    // Never cover a healthy, painted app. The recovery card is only for a
    // blank screen (bundle/script failure), not for a stray runtime error.
    if (!rootLooksEmpty()) return;
    recoveryShown = true;
    injectStyle();
    var el = document.createElement('div');
    el.id = 'alix-recovery';
    el.setAttribute('role', 'alert');
    el.innerHTML =
      '<div class="arx-card" style="position:relative">' +
      '<button type="button" class="arx-close" data-arx="close" aria-label="Dismiss">×</button>' +
      '<div class="arx-mark">A</div>' +
      '<h2>ALIX hit a snag</h2>' +
      '<p>Something went wrong while loading this screen. Your account and posts are safe.</p>' +
      '<button type="button" class="arx-btn arx-primary" data-arx="reload">Reload</button>' +
      '<button type="button" class="arx-btn arx-ghost" data-arx="home">Go to home</button>' +
      '<div class="arx-detail"></div>' +
      '</div>';
    var detailEl = el.querySelector('.arx-detail');
    if (detailEl) detailEl.textContent = String(detail || '').slice(0, 160);
    el.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('[data-arx]') : null;
      if (!button) return;
      if (button.getAttribute('data-arx') === 'close') {
        hideRecovery();
        return;
      }
      if (button.getAttribute('data-arx') === 'home') {
        try { location.assign('/'); } catch (e) { location.href = '/'; }
        return;
      }
      try {
        sessionStorage.removeItem(LOG_KEY);
      } catch (e) {}
      location.reload();
    });
    (document.body || document.documentElement).appendChild(el);
    // An unrelated script can fail while React is still starting. Remove the
    // panel as soon as the app renders, while retaining it for a truly blank root.
    var root = document.getElementById('root');
    function dismissWhenRendered() {
      if (!rootLooksEmpty()) hideRecovery();
    }
    if (root && typeof MutationObserver === 'function') {
      recoveryObserver = new MutationObserver(dismissWhenRendered);
      recoveryObserver.observe(root, { childList: true, subtree: true, characterData: true });
    } else {
      recoveryPoll = setInterval(dismissWhenRendered, 1000);
    }
    dismissWhenRendered();
  }

  function scheduleRecovery(detail) {
    if (recoveryTimer || recoveryShown) return;
    recoveryTimer = setTimeout(function () {
      recoveryTimer = null;
      if (rootLooksEmpty()) showRecovery(detail);
    }, 1500);
  }

  /* ------------------------------------------------------- chunk-load repair */

  function looksLikeChunkFailure(message) {
    return /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|loading chunk \d+ failed|unable to preload css/i.test(
      String(message || '')
    );
  }

  function reloadOnceForChunk() {
    // Never reload a page whose network is down: it would just lose state.
    if (navigator.onLine === false) return false;
    try {
      var last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
      if (Date.now() - last < 60000) return false;
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    } catch (e) {
      return false;
    }
    location.reload();
    return true;
  }

  /* --------------------------------------------------------------- listeners */

  window.addEventListener('error', function (event) {
    // Asset (script/link/img) failures arrive here with a target, not a message.
    var target = event.target;
    if (target && target !== window) {
      var tag = String(target.tagName || '').toLowerCase();
      var src = target.src || target.href || '';
      record('asset', 'Failed to load ' + (src || '<' + tag + '>'), src, 0);
      // A failed app script leaves a blank page. Try one automatic reload for
      // a stale/failed asset; if that already happened this minute, explain it.
      if (tag === 'script' && target.hasAttribute('data-alix-entry') && rootLooksEmpty()) {
        if (reloadOnceForChunk()) return;
        showRecovery('Could not load ' + String(src).split('/').pop());
      }
      return;
    }

    var message = event.message || describe(event.error);
    record('error', message, event.filename, event.lineno);

    // Cross-origin "Script error." carries no detail; don't act on it.
    if (!message || message === 'Script error.') return;

    // Harmless noise from WebView/media/layout that must never interrupt the UI.
    if (/ResizeObserver loop|play\(\) request was interrupted|The operation was aborted|AbortError|Java object is gone|WebView|Script error|Load failed/i.test(message)) return;

    if (rootLooksEmpty() && looksLikeChunkFailure(message)) {
      if (reloadOnceForChunk()) return;
    }

    // Only a blank root is treated as fatal. Runtime errors on a working screen
    // are recorded for diagnostics and do not replace the app with a recovery card.
    if (rootLooksEmpty()) scheduleRecovery(message);
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason;
    var message = describe(reason);
    var name = reason && reason.name;
    // Benign: aborted requests and interrupted media playback.
    if (name === 'AbortError' || /play\(\) request was interrupted|The operation was aborted/i.test(message)) return;
    record('rejection', message, '', 0);
  });

  /* ------------------------------------------------------------ offline pill */

  var pill = null;
  var pillText = null;
  var pillTimer = null;

  function ensurePill() {
    if (pill) return pill;
    injectStyle();
    pill = document.createElement('div');
    pill.id = 'alix-net-pill';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    var dot = document.createElement('span');
    dot.className = 'anp-dot';
    pillText = document.createElement('span');
    pillText.className = 'anp-text';
    pillText.textContent = 'No internet connection';
    pill.appendChild(dot);
    pill.appendChild(pillText);
    (document.body || document.documentElement).appendChild(pill);
    return pill;
  }

  function showPill(text, ok, autoHide) {
    var el = ensurePill();
    if (pillText) pillText.textContent = text;
    el.classList.toggle('ok', !!ok);
    // Force a frame so the transition runs even when toggling quickly.
    requestAnimationFrame(function () { el.classList.add('on'); });
    if (pillTimer) clearTimeout(pillTimer);
    if (autoHide) {
      pillTimer = setTimeout(function () {
        el.classList.remove('on');
      }, 1400);
    }
  }

  function syncNetwork() {
    if (navigator.onLine === false) {
      showPill('No internet connection', false, false);
    } else if (pill && pill.classList.contains('on')) {
      showPill('Back online', true, true);
    }
  }

  window.addEventListener('popstate', hideRecovery);
  window.addEventListener('hashchange', hideRecovery);
  window.addEventListener('alix-soft-refresh', hideRecovery);

  window.addEventListener('online', syncNetwork);
  window.addEventListener('offline', syncNetwork);

  /* ------------------------------------------------- transient GET retry */

  var nativeFetch = window.fetch;
  if (typeof nativeFetch === 'function') {
    window.fetch = function (input, init) {
      var args = arguments;
      var url = '';
      try {
        url = typeof input === 'string' ? input : (input && input.url) || '';
      } catch (e) {}
      var method = (init && init.method) || (input && input.method) || 'GET';
      var signal = init && init.signal;
      var retryable =
        String(method).toUpperCase() === 'GET' &&
        (/^\/api\//.test(url) || /^https?:\/\/[^/]+\/api\//.test(url));

      return nativeFetch.apply(this, args).catch(function (error) {
        if (!retryable) throw error;
        var name = error && error.name;
        if (name === 'AbortError' || name === 'TimeoutError') throw error;
        if (signal && signal.aborted) throw error;
        return new Promise(function (resolve) { setTimeout(resolve, 700); }).then(function () {
          if (signal && signal.aborted) throw error;
          return nativeFetch.apply(this, args);
        }.bind(this));
      });
    };
  }

  /* ---------------------------------------------------------------- start-up */

  var startupDeadline = Date.now() + 15000;
  function checkStartup() {
    if (Date.now() < startupDeadline || recoveryShown || document.hidden || isAuthSurface() || !rootLooksEmpty()) return;
    var fatal = loadErrors.filter(function (e) {
      return e.kind === 'error' || e.kind === 'rejection';
    });
    if (fatal.length || document.querySelector('script[data-alix-entry]')) {
      showRecovery(fatal.length ? fatal[fatal.length - 1].message : 'ALIX took too long to start. Check your connection and reload.');
    }
  }
  // A pending deferred script can delay DOMContentLoaded indefinitely.
  // Start the watchdog as soon as this small runtime script executes.
  setTimeout(checkStartup, 15000);
  document.addEventListener('visibilitychange', checkStartup);
  function boot() {
    injectStyle();
    if (navigator.onLine === false) showPill('No internet connection', false, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
