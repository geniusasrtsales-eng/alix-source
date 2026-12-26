(function () {
  'use strict';
  var STYLE_HREF = '/assets/alix-launch.css?v=3';
  var LOGO = '/logo-mark.png';
  var DEFAULT_LAUNCH = '2026-12-21T07:55:00Z';
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var state = {
    launchMs: Date.parse(DEFAULT_LAUNCH),
    serverOffset: 0,
    launched: false,
    celebrationKey: null,
    exempt: false,
    overlay: null,
    particlesRaf: 0,
    fireworksRaf: 0,
    tickTimer: 0,
    transitioned: false,
    destroyed: false
  };

  function loadStyle() {
    if (document.querySelector('link[href*="alix-launch.css"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = STYLE_HREF;
    document.head.appendChild(link);
  }

  function parseLaunch(data) {
    if (data && data.launchAt) {
      var ms = Date.parse(data.launchAt);
      if (isFinite(ms)) state.launchMs = ms;
    }
    if (data && typeof data.now === 'number') state.serverOffset = data.now - Date.now();
    state.exempt = !!(data && data.exempt);
    state.launched = state.exempt || !!(data && data.launched) || (Date.now() + state.serverOffset >= state.launchMs);
    var since = nowServer() - state.launchMs;
    if (data && data.launched && since >= 0 && since < 24 * 60 * 60 * 1000) {
      state.celebrationKey = 'alix.launch.celebrated.' + state.launchMs;
    }
    if (state.exempt && state.overlay && !state.celebrationKey) removeOverlay();
  }

  function fetchLaunch() {
    return fetch('/api/launch', { credentials: 'include', cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { parseLaunch(data || null); })
      .catch(function () { parseLaunch(null); });
  }

  function nowServer() { return Date.now() + state.serverOffset; }

  function pad(n) { n = Math.max(0, Math.floor(n)); return n < 10 ? '0' + n : String(n); }

  function formatCountdown(ms) {
    if (ms < 0) ms = 0;
    var total = Math.ceil(ms / 1000);
    var days = Math.floor(total / 86400);
    var hours = Math.floor((total % 86400) / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
  }

  function buildOverlay() {
    var root = document.createElement('div');
    root.id = 'alix-launch';
    root.className = 'alix-launch';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'ALIX launch');

    var bg = document.createElement('div');
    bg.className = 'alix-launch-bg';
    root.appendChild(bg);

    var canvas = document.createElement('canvas');
    canvas.className = 'alix-launch-canvas';
    root.appendChild(canvas);

    var content = document.createElement('div');
    content.className = 'alix-launch-content';
    content.innerHTML =
      '<img class="alix-launch-logo" src="' + LOGO + '" alt="ALIX" />' +
      '<p class="alix-launch-label">SOMETHING NEW IS COMING</p>' +
      '<h1 class="alix-launch-title">A NEW CHAPTER<br>BEGINS HERE.</h1>' +
      '<p class="alix-launch-sub">We\'ve been building something special. A new ALIX experience is almost ready. Get ready to connect, share and experience your world differently.</p>' +
      '<div class="alix-launch-countdown" aria-live="polite">' +
        '<div><span data-unit="days">00</span><small>Days</small></div>' +
        '<div><span data-unit="hours">00</span><small>Hours</small></div>' +
        '<div><span data-unit="minutes">00</span><small>Minutes</small></div>' +
        '<div><span data-unit="seconds">00</span><small>Seconds</small></div>' +
      '</div>' +
      '<p class="alix-launch-date">21 DECEMBER 2026, 07:55 UTC</p>' +
      '<a class="alix-launch-signin" href="/login">Sign in</a>';
    root.appendChild(content);

    var fireworksCanvas = document.createElement('canvas');
    fireworksCanvas.className = 'alix-launch-canvas';
    var fwWrap = document.createElement('div');
    fwWrap.className = 'alix-launch-fireworks';
    fwWrap.appendChild(fireworksCanvas);
    root.appendChild(fwWrap);

    var live = document.createElement('div');
    live.className = 'alix-launch-live';
    live.innerHTML =
      '<img class="alix-launch-logo" src="' + LOGO + '" alt="ALIX" />' +
      '<h1>ALIX IS NOW LIVE.</h1>' +
      '<p>The wait is over. Welcome to the new ALIX.</p>' +
      '<button type="button" class="alix-launch-enter">ENTER ALIX</button>';
    root.appendChild(live);

    var enterBtn = live.querySelector('.alix-launch-enter');
    enterBtn.addEventListener('click', destroy);

    return { root: root, canvas: canvas, fireworksCanvas: fireworksCanvas, content: content };
  }

  function startParticles(canvas) {
    if (reducedMotion) return function () {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return function () {};
    var particles = [];
    var count = 34;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        a: 0.12 + Math.random() * 0.22
      });
    }
    var running = true;
    function frame() {
      if (!running || state.destroyed) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = window.innerWidth + 10;
        if (p.x > window.innerWidth + 10) p.x = -10;
        if (p.y < -10) p.y = window.innerHeight + 10;
        if (p.y > window.innerHeight + 10) p.y = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(35, 192, 141, ' + p.a + ')';
        ctx.fill();
      }
      state.particlesRaf = requestAnimationFrame(frame);
    }
    state.particlesRaf = requestAnimationFrame(frame);
    return function () { running = false; window.removeEventListener('resize', resize); };
  }

  function runFireworks(canvas) {
    if (reducedMotion) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    var sparks = [];
    var colors = ['#23c08d', '#16a34a', '#48e0b0', '#7dd3fc', '#fbbf24', '#f472b6'];
    function burst(x, y) {
      var color = colors[Math.floor(Math.random() * colors.length)];
      var n = 56;
      for (var i = 0; i < n; i++) {
        var angle = (Math.PI * 2 * i) / n;
        var speed = 1.6 + Math.random() * 2.6;
        sparks.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: 0.012 + Math.random() * 0.01,
          color: color,
          r: 1.4 + Math.random() * 1.2
        });
      }
    }
    var launches = 0;
    var launchTimer = setInterval(function () {
      if (state.destroyed || !state.overlay) { clearInterval(launchTimer); return; }
      launches++;
      var x = 0.15 * window.innerWidth + Math.random() * 0.7 * window.innerWidth;
      var y = 0.18 * window.innerHeight + Math.random() * 0.35 * window.innerHeight;
      burst(x, y);
      if (launches >= 6) clearInterval(launchTimer);
    }, 420);
    burst(window.innerWidth * 0.5, window.innerHeight * 0.32);

    var running = true;
    function frame() {
      if (!running || state.destroyed) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (var i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.035;
        s.vx *= 0.985;
        s.life -= s.decay;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (sparks.length > 0 || launches < 6) {
        state.fireworksRaf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }
    state.fireworksRaf = requestAnimationFrame(frame);
    return function () { running = false; clearInterval(launchTimer); };
  }

  function updateCountdown(root) {
    var remaining = state.launchMs - nowServer();
    var parts = formatCountdown(remaining);
    var map = { days: parts.days, hours: parts.hours, minutes: parts.minutes, seconds: parts.seconds };
    Object.keys(map).forEach(function (k) {
      var el = root.querySelector('[data-unit="' + k + '"]');
      if (el) el.textContent = map[k];
    });
  }

  function transition() {
    if (state.transitioned || !state.overlay) return;
    state.transitioned = true;
    if (state.celebrationKey) {
      try { window.localStorage.setItem(state.celebrationKey, '1'); } catch (e) {}
    }
    state.overlay.root.classList.add('is-launching');
    if (state.overlay.stopParticles) state.overlay.stopParticles();
    state.overlay.stopFireworks = runFireworks(state.overlay.fireworksCanvas);
    // Remove the takeover automatically after the live message has been shown.
    setTimeout(destroy, 8000);
  }

  function scheduleTick() {
    if (state.destroyed || !state.overlay) return;
    if (state.tickTimer) clearTimeout(state.tickTimer);
    state.tickTimer = setTimeout(tick, 250);
  }

  function tick() {
    if (state.destroyed || !state.overlay) return;
    updateCountdown(state.overlay.root);
    var remaining = state.launchMs - nowServer();
    if (remaining <= 0) {
      state.celebrationKey = 'alix.launch.celebrated.' + state.launchMs;
      transition();
      return;
    }
    scheduleTick();
  }

  function removeOverlay() {
    if (state.tickTimer) clearTimeout(state.tickTimer);
    if (state.overlay && state.overlay.stopParticles) state.overlay.stopParticles();
    if (state.overlay && state.overlay.stopFireworks) state.overlay.stopFireworks();
    if (state.particlesRaf) cancelAnimationFrame(state.particlesRaf);
    if (state.fireworksRaf) cancelAnimationFrame(state.fireworksRaf);
    if (state.overlay && state.overlay.root && state.overlay.root.parentNode) {
      state.overlay.root.parentNode.removeChild(state.overlay.root);
    }
    state.overlay = null;
    document.documentElement.classList.remove('alix-launch-active');
    document.body.style.overflow = '';
  }

  function destroy() {
    state.destroyed = true;
    removeOverlay();
  }

  function celebrateOrMount() {
    if (state.celebrationKey && !isAuthPage()) {
      try {
        if (window.localStorage.getItem(state.celebrationKey)) { destroy(); return; }
      } catch (e) {}
      if (state.overlay) transition();
      else mount(true);
      return;
    }
    if (!state.launched) mount(false);
  }

  function mount(celebrate) {
    if ((!celebrate && state.launched) || state.destroyed || isAuthPage() || document.getElementById('alix-launch')) return;
    loadStyle();
    var built = buildOverlay();
    state.overlay = built;
    built.root.canvas = built.canvas;
    built.root.fireworksCanvas = built.fireworksCanvas;
    if (celebrate) built.root.classList.add('is-launching');
    document.body.appendChild(built.root);
    document.documentElement.classList.add('alix-launch-active');
    document.body.style.overflow = 'hidden';
    if (celebrate) { transition(); return; }
    var stopParticles = startParticles(built.canvas);
    updateCountdown(built.root);
    tick();
    // Keep a reference to cleanup if needed.
    built.stopParticles = stopParticles;
  }

  function isAuthPage() {
    return /^\/(?:login|register)\/?$/.test(location.pathname);
  }

  function init() {
    fetchLaunch().then(celebrateOrMount);
  }

  // Authentication can change the route without reloading the page. Check the
  // session again as soon as the user leaves the sign-in or registration page.
  var lastSignInRoute = isAuthPage();
  setInterval(function () {
    if (state.destroyed) return;
    var onSignIn = isAuthPage();
    if (onSignIn === lastSignInRoute) return;
    lastSignInRoute = onSignIn;
    if (onSignIn) {
      if (state.overlay) removeOverlay();
      return;
    }
    fetchLaunch().then(celebrateOrMount);
  }, 300);

  // Re-check launch state occasionally so long-open tabs transition too.
  setInterval(function () {
    if (state.destroyed) return;
    fetchLaunch().then(function () {
      if (state.celebrationKey) { celebrateOrMount(); return; }
      if (state.exempt && state.overlay) { removeOverlay(); return; }
      if (state.launched && state.overlay && !state.transitioned) transition();
      if (!state.launched && !state.overlay && !isAuthPage()) mount();
    });
  }, 30000);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
