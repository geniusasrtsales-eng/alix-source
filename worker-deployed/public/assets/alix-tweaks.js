/**
 * ALIX tweaks — route tagging + chat background editor.
 *
 * Loaded after the app bundle and after alix-ui.js. The bundle is not in the
 * repo, so this patch only works from structure the app exposes:
 *   - <div class="alix-chat" id="alix-chat-<conversationId>">
 *   - <main> is the routed content area
 * It is idempotent and safe under repeated client-side navigation.
 */
(function () {
  'use strict';
  if (window.AlixTweaks) return;

  var BG_KEY = 'alix.chatbg.';

  /* -------------------------------------------------- route tagging */

  function routeName() {
    var p = location.pathname;
    if (p === '/' || p === '') return 'home';
    if (/^\/u\//.test(p) || /^\/profile\//.test(p)) return 'profile';
    if (/^\/notifications\/?$/.test(p)) return 'notifications';
    if (/^\/messages\//.test(p)) return 'chat';
    if (/^\/reels/.test(p)) return 'reels';
    return '';
  }

  function tagRoute() {
    var name = routeName();
    ['home', 'profile', 'notifications', 'chat', 'reels'].forEach(function (key) {
      document.body.classList.toggle('route-' + key, key === name);
    });
  }

  /* Desktop keyboard control for the reels viewer. */
  function reelsScroller() {
    return document.querySelector('[class*="snap-y"]');
  }

  document.addEventListener('keydown', function (event) {
    if (routeName() !== 'reels') return;
    var scroller = reelsScroller();
    if (!scroller) return;
    var tag = (event.target && event.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.key === 'ArrowDown' || event.key === 'PageDown') {
      event.preventDefault();
      scroller.scrollBy({ top: scroller.clientHeight, behavior: 'smooth' });
    } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
      event.preventDefault();
      scroller.scrollBy({ top: -scroller.clientHeight, behavior: 'smooth' });
    } else if (event.key === ' ' || event.key === 'Spacebar') {
      // Toggle the reel nearest the centre of the viewport.
      var videos = scroller.querySelectorAll('video');
      var best = null;
      var bestDistance = Infinity;
      var middle = window.innerHeight / 2;
      for (var i = 0; i < videos.length; i += 1) {
        var box = videos[i].getBoundingClientRect();
        var distance = Math.abs(box.top + box.height / 2 - middle);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = videos[i];
        }
      }
      if (!best) return;
      event.preventDefault();
      if (best.paused) best.play().catch(function () {});
      else best.pause();
    }
  });

  /* ------------------------------------------- chat background editor */

  function readBg(id) {
    try {
      return localStorage.getItem(BG_KEY + id) || '';
    } catch (e) {
      return '';
    }
  }

  function writeBg(id, value) {
    try {
      if (value) localStorage.setItem(BG_KEY + id, value);
      else localStorage.removeItem(BG_KEY + id);
    } catch (e) {
      /* storage full or blocked: keep this session only */
    }
  }

  function applyBg(el, id) {
    var value = readBg(id);
    var display = el.querySelector('[data-alix-bg-layer]');

    if (!value) {
      el.style.backgroundImage = '';
      el.removeAttribute('data-alix-bg');
      if (display) display.remove();
      return;
    }
    // A dedicated layer keeps the photo from tinting message bubbles and
    // avoids fighting the theme's own background on the container.
    el.setAttribute('data-alix-bg', value.indexOf('photo:') === 0 ? 'photo' : 'pattern');
    el.style.backgroundImage = '';
    if (!display) {
      display = document.createElement('div');
      display.setAttribute('data-alix-bg-layer', '');
      display.style.cssText = [
        'position:absolute',
        'inset:0',
        'z-index:0',
        'pointer-events:none',
        'background-size:cover',
        'background-position:center',
        'opacity:1',
      ].join(';');
      el.insertBefore(display, el.firstChild);
    }
    var css = value.indexOf('photo:') === 0 ? 'url("' + value.slice(6) + '")' : value;
    display.style.backgroundImage = css;
    // Keep the app's own children above the layer.
    for (var i = 0; i < el.children.length; i += 1) {
      var child = el.children[i];
      if (child === display) continue;
      if (!child.style.position) child.style.position = 'relative';
      if (!child.style.zIndex) child.style.zIndex = '1';
    }
    if (!el.style.position) el.style.position = 'relative';
  }

  var PRESETS = [
    { id: 'plain', label: 'Plain', css: '' },
    { id: 'dots', label: 'Dots', css: 'radial-gradient(rgba(120,140,170,.35) 1px, transparent 1px) 0 0/18px 18px' },
    { id: 'dusk', label: 'Dusk', css: 'linear-gradient(160deg,#101b35,#17325c 60%,#0a1122)' },
    { id: 'mint', label: 'Mint', css: 'linear-gradient(160deg,#0f2a24,#14493a)' },
  ];

  function closeSheet() {
    var sheet = document.getElementById('alix-bg-sheet');
    if (sheet) sheet.remove();
  }

  function openSheet(el, id) {
    closeSheet();
    var current = readBg(id);

    var sheet = document.createElement('div');
    sheet.id = 'alix-bg-sheet';
    sheet.className = 'alix-bg-sheet';

    var card = document.createElement('div');
    card.className = 'alix-bg-card';

    var title = document.createElement('h3');
    title.textContent = 'Chat background';
    var sub = document.createElement('p');
    sub.textContent = 'Only you see this background. It stays on this device.';
    card.appendChild(title);
    card.appendChild(sub);

    var grid = document.createElement('div');
    grid.className = 'alix-bg-grid';
    PRESETS.forEach(function (preset) {
      var swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'alix-bg-swatch' + (current === preset.css ? ' is-on' : '');
      swatch.title = preset.label;
      swatch.style.background = preset.css || 'var(--surface-2)';
      swatch.addEventListener('click', function () {
        writeBg(id, preset.css);
        applyBg(el, id);
        closeSheet();
      });
      grid.appendChild(swatch);
    });
    card.appendChild(grid);

    var actions = document.createElement('div');
    actions.className = 'alix-bg-actions';

    var file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    file.hidden = true;
    file.addEventListener('change', function () {
      var picked = file.files && file.files[0];
      if (picked) shrinkImage(picked, function (dataUrl) {
        writeBg(id, 'photo:' + dataUrl);
        applyBg(el, id);
        closeSheet();
      });
    });

    var choose = document.createElement('button');
    choose.type = 'button';
    choose.className = 'alix-bg-btn primary';
    choose.textContent = 'Choose photo';
    choose.addEventListener('click', function () { file.click(); });

    var reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'alix-bg-btn';
    reset.textContent = 'Remove';
    reset.addEventListener('click', function () {
      writeBg(id, '');
      applyBg(el, id);
      closeSheet();
    });

    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'alix-bg-btn';
    cancel.textContent = 'Close';
    cancel.addEventListener('click', closeSheet);

    actions.appendChild(choose);
    actions.appendChild(reset);
    actions.appendChild(cancel);
    card.appendChild(actions);
    card.appendChild(file);
    sheet.appendChild(card);
    sheet.addEventListener('click', function (event) {
      if (event.target === sheet) closeSheet();
    });

    document.body.appendChild(sheet);
  }

  /** Downscale to a phone-sized JPEG so the data URL fits localStorage. */
  function shrinkImage(file, done) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var max = 1440;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      try {
        done(canvas.toDataURL('image/jpeg', 0.78));
      } catch (e) {
        done('');
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      done('');
    };
    img.src = url;
  }

  function paletteIcon() {
    var span = document.createElement('span');
    span.style.cssText = 'display:grid;place-items:center;width:20px;height:20px';
    span.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/>' +
      '<circle cx="15.5" cy="10" r="1"/><circle cx="12" cy="16" r="1"/></svg>';
    return span;
  }

  function ensureChat(el) {
    var id = el.id.replace('alix-chat-', '');
    if (!id) return;
    applyBg(el, id);
    if (el.querySelector('[data-alix-bg-btn]')) return;

    var header = el.querySelector('header');
    if (!header) return;
    var controls = header.lastElementChild;

    var button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('data-alix-bg-btn', '');
    button.setAttribute('aria-label', 'Edit chat background');
    button.title = 'Edit chat background';
    button.style.cssText =
      'display:grid;place-items:center;width:40px;height:40px;border-radius:999px;' +
      'border:0;background:transparent;color:var(--text);cursor:pointer';
    button.appendChild(paletteIcon());
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      openSheet(el, id);
    });

    if (controls) controls.insertBefore(button, controls.firstChild);
    else header.appendChild(button);
  }

  function ensureChatBackground() {
    var chats = document.querySelectorAll('.alix-chat[id^="alix-chat-"]');
    for (var i = 0; i < chats.length; i += 1) ensureChat(chats[i]);
  }

  /* ------------------------------------------------------------ wiring */

  function apply() {
    tagRoute();
    ensureChatBackground();
  }

  ['pushState', 'replaceState'].forEach(function (method) {
    var original = history[method];
    history[method] = function () {
      var result = original.apply(this, arguments);
      setTimeout(apply, 0);
      return result;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(apply, 0); });
  window.addEventListener('resize', function () { setTimeout(apply, 120); });

  var queued = false;
  var observer = new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      apply();
    });
  });

  function start() {
    apply();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.AlixTweaks = { apply: apply };
})();
