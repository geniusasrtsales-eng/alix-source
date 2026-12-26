/**
 * ALIX Messenger v4 — chat UI enhancer.
 *
 * Upgrades the existing conversation layer without replacing messaging logic:
 *   - real voice-message cards with waveforms from the actual audio,
 *     play/pause, seek and one-player-at-a-time playback
 *   - audio cached locally (IndexedDB via AlixMedia) and waveforms cached
 *   - recording composer: live mic waveform, red indicator, timer, slide to
 *     cancel and a clear confirm button
 *   - emoji button + picker, mic/send swap while typing
 *   - date separators wrapped into pill + hairlines
 *   - image bubbles keep their real aspect ratio
 */
(function () {
  'use strict';
  if (window.__alixChatV4) return;
  window.__alixChatV4 = true;

  var ROOT_ID = 'alix-chat-v2';
  var PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>';
  var PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>';
  var X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  var CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.6 4.4 4.4L19 7.2"/></svg>';
  var SEND_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12 20 4.5l-4 15.5-5-6.5-6.5-1.5Z"/></svg>';
  var EMOJI_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2a4.4 4.4 0 0 0 7.2 0"/><path d="M9 9.6h.012M15 9.6h.012"/></svg>';
  var EMOJIS = ['😀','😁','😂','🤣','😊','😍','🥰','😘','😎','🤩','🥳','😇','🙂','😉','😌','😋','😜','🤪','🤗','🤭','🤔','🫶','👍','👎','👏','🙏','💪','🔥','✨','💯','❤️','🧡','💛','💚','💙','💜','🖤','💔','💕','💖','🎉','🎊','🎁','☕','🍕','🍔','🍟','🍰','⚽','🏀','🎮','🎵','🎧','📷','📱','💻','🚀','🌈','🌟','🌸','🌍','🌙','☀️','⚡','💬'];

  function root() { return document.getElementById(ROOT_ID); }

  /* -------------------------------------------------------- date pills ---- */
  function wrapDays(el) {
    Array.prototype.forEach.call(el.querySelectorAll('.cv2-day'), function (d) {
      if (d.querySelector('.cv2-day-pill')) return;
      var t = (d.textContent || '').trim();
      if (!t) return;
      d.textContent = '';
      var s = document.createElement('span');
      s.className = 'cv2-day-pill';
      s.textContent = t;
      d.appendChild(s);
    });
  }

  /* ----------------------------------------------------------- composer --- */
  var emojiPop = null;

  function buildEmojiPop(r) {
    if (emojiPop && emojiPop.isConnected) return emojiPop;
    emojiPop = document.createElement('div');
    emojiPop.className = 'cv2-emoji-pop';
    emojiPop.setAttribute('role', 'dialog');
    emojiPop.setAttribute('aria-label', 'Choose an emoji');
    if (window.AlixExpressions) {
      window.AlixExpressions.populate(emojiPop, EMOJIS, function (value) {
        closeEmoji();
        var input = r.querySelector('.cv2-input');
        if (input) insertEmoji(input, value);
      });
    } else EMOJIS.forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = ch;
      b.setAttribute('aria-label', 'Emoji ' + ch);
      b.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var input = r.querySelector('.cv2-input');
        closeEmoji();
        if (input) insertEmoji(input, ch);
      });
      emojiPop.appendChild(b);
    });
    r.appendChild(emojiPop);
    return emojiPop;
  }

  function closeEmoji() {
    if (!emojiPop || !emojiPop.classList.contains('is-open')) return;
    emojiPop.classList.remove('is-open');
    var trigger = emojiPop.parentElement && emojiPop.parentElement.querySelector('.cv2-emoji');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    return trigger;
  }

  function insertEmoji(input, ch) {
    var start = input.selectionStart == null ? input.value.length : input.selectionStart;
    var end = input.selectionEnd == null ? start : input.selectionEnd;
    input.value = input.value.slice(0, start) + ch + input.value.slice(end);
    var pos = start + ch.length;
    try { input.focus(); input.setSelectionRange(pos, pos); } catch (e) {}
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function enhanceComposer(r) {
    var bar = r.querySelector('.cv2-bar');
    if (!bar) return;
    var field = bar.querySelector('.cv2-field');
    var input = bar.querySelector('textarea.cv2-input');
    if (field && input && !field.querySelector('.cv2-emoji')) {
      var emojiBtn = document.createElement('button');
      emojiBtn.type = 'button';
      emojiBtn.className = 'cv2-emoji';
      emojiBtn.setAttribute('aria-label', 'Insert emoji or sticker');
      emojiBtn.setAttribute('aria-expanded', 'false');
      emojiBtn.innerHTML = EMOJI_ICON;
      emojiBtn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var pop = buildEmojiPop(r);
        var open = !pop.classList.contains('is-open');
        pop.classList.toggle('is-open', open);
        emojiBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      field.insertBefore(emojiBtn, input);
    }
    if (input) bar.classList.toggle('has-text', input.value.trim().length > 0);
  }

  document.addEventListener('input', function (event) {
    var t = event.target;
    if (!t || !t.classList || !t.classList.contains('cv2-input')) return;
    var bar = t.closest('.cv2-bar');
    if (bar) bar.classList.toggle('has-text', t.value.trim().length > 0);
  }, true);
  document.addEventListener('keyup', function (event) {
    var t = event.target;
    if (!t || !t.classList || !t.classList.contains('cv2-input')) return;
    var bar = t.closest('.cv2-bar');
    if (bar) bar.classList.toggle('has-text', t.value.trim().length > 0);
  }, true);

  document.addEventListener('click', function (event) {
    var row = event.target && event.target.closest ? event.target : null;
    if (row && row.closest('.cv2-send')) {
      // Sending clears the textarea without firing "input"; resync the swap.
      setTimeout(function () {
        var inp = document.querySelector('#alix-chat-v2 .cv2-input');
        if (!inp) return;
        var b = inp.closest('.cv2-bar');
        if (b) b.classList.toggle('has-text', inp.value.trim().length > 0);
      }, 30);
    }
    if (!emojiPop || !emojiPop.classList.contains('is-open')) return;
    if (event.target.closest && (event.target.closest('.cv2-emoji-pop') || event.target.closest('.cv2-emoji'))) return;
    closeEmoji();
  }, true);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && emojiPop && emojiPop.classList.contains('is-open')) {
      event.preventDefault();
      event.stopPropagation();
      var trigger = closeEmoji();
      if (trigger) trigger.focus();
    }
  }, true);

  /* ---------------------------------------------------------- media fit --- */
  function fitImages(r) {
    Array.prototype.forEach.call(r.querySelectorAll('.cv2-attach-media'), function (btn) {
      if (btn.classList.contains('is-video')) return;
      if (btn.dataset.c4fit === '1') return;
      var img = btn.querySelector('img');
      if (!img) return;
      var apply = function () {
        if (!img.naturalWidth || !img.naturalHeight || btn.dataset.c4fit === '1') return;
        btn.dataset.c4fit = '1';
        var ratio = img.naturalWidth / img.naturalHeight;
        var maxW = Math.max(190, Math.min(252, (r.clientWidth || 390) * 0.66));
        var w = Math.round(Math.min(maxW, Math.max(140, 320 * ratio)));
        btn.style.width = w + 'px';
        btn.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
      };
      if (img.complete && img.naturalWidth) apply();
      else img.addEventListener('load', apply);
    });
  }

  /* -------------------------------------------------- voice message card -- */
  var activePlayer = null;

  function fmtTime(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }

  function peaksKey(mediaId) { return 'alix.voice.peaks.' + mediaId; }
  function loadPeaks(mediaId) {
    if (!mediaId) return null;
    try {
      var d = JSON.parse(localStorage.getItem(peaksKey(mediaId)) || 'null');
      if (d && Array.isArray(d.p) && d.p.length >= 12) {
        // Peaks are stored as 0..100 integers to save space.
        d.p = d.p.map(function (v) { return (Number(v) || 0) / 100; });
        return d;
      }
    } catch (e) {}
    return null;
  }
  function savePeaks(mediaId, peaks, duration) {
    if (!mediaId) return;
    try {
      localStorage.setItem(peaksKey(mediaId), JSON.stringify({
        d: Math.round(duration * 100) / 100,
        p: peaks.map(function (v) { return Math.round(v * 100); }),
      }));
    } catch (e) {}
  }

  function computePeaks(buffer, count) {
    var data = buffer.getChannelData(0);
    if (buffer.numberOfChannels > 1) {
      var d2 = buffer.getChannelData(1);
      var mixed = new Float32Array(data.length);
      for (var m = 0; m < data.length; m++) mixed[m] = (data[m] + d2[m]) / 2;
      data = mixed;
    }
    var step = Math.max(1, Math.floor(data.length / count));
    var peaks = [];
    for (var i = 0; i < count; i++) {
      var start = i * step;
      var end = Math.min(data.length, start + step);
      var sum = 0;
      for (var j = start; j < end; j++) sum += data[j] * data[j];
      peaks.push(Math.sqrt(sum / Math.max(1, end - start)));
    }
    var max = Math.max.apply(null, peaks) || 1;
    return peaks.map(function (p) { return Math.max(0.12, Math.min(1, Math.pow(p / max, 0.8))); });
  }

  function decodePeaks(blob) {
    return new Promise(function (resolve) {
      if (!blob || !blob.arrayBuffer) return resolve(null);
      blob.arrayBuffer().then(function (buf) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return resolve(null);
        var ctx;
        try { ctx = new AC(); } catch (e) { return resolve(null); }
        var runDecode = function () {
          ctx.decodeAudioData(buf.slice(0), function (decoded) {
            try { if (ctx.state !== 'closed') ctx.close(); } catch (e) {}
            resolve(decoded);
          }, function () {
            try { if (ctx.state !== 'closed') ctx.close(); } catch (e) {}
            resolve(null);
          });
        };
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().then(runDecode).catch(function () { runDecode(); });
        } else {
          runDecode();
        }
      }).catch(function () { resolve(null); });
    });
  }

  function upgradeAudio(audioEl, r) {
    if (!audioEl || audioEl.dataset.c4 === '1') return;
    audioEl.dataset.c4 = '1';
    var src = audioEl.getAttribute('src') || '';
    var match = /\/api\/chat\/attachment\/([0-9A-Z]{26})/.exec(src);
    var mediaId = match ? match[1] : null;
    var spec = mediaId ? { id: mediaId, kind: 'audio', url: '/api/chat/attachment/' + mediaId, thumbUrl: '', previewUrl: '' } : null;

    var wrap = document.createElement('div');
    wrap.className = 'cv2-voice is-loading';
    wrap.innerHTML =
      '<button type="button" class="cv2-voice-play" aria-label="Play voice message">' + PLAY_ICON + '</button>' +
      '<div class="cv2-voice-main">' +
        '<div class="cv2-voice-wave" role="slider" tabindex="0" aria-label="Seek voice message" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>' +
        '<div class="cv2-voice-meta"><span class="cv2-voice-cur">0:00</span><span class="cv2-voice-dur"></span></div>' +
      '</div>';
    var playBtn = wrap.querySelector('.cv2-voice-play');
    var waveEl = wrap.querySelector('.cv2-voice-wave');
    var curEl = wrap.querySelector('.cv2-voice-cur');
    var durEl = wrap.querySelector('.cv2-voice-dur');
    var bars = [];
    var BAR_COUNT = 34;
    for (var i = 0; i < BAR_COUNT; i++) {
      var b = document.createElement('span');
      b.className = 'cv2-voice-bar';
      b.style.height = '22%';
      waveEl.appendChild(b);
      bars.push(b);
    }
    audioEl.parentNode.replaceChild(wrap, audioEl);

    var st = { audio: null, duration: 0, peaks: null, ready: false, directTried: false, url: '' };
    var me = { element: wrap, pause: function () { if (st.audio && !st.audio.paused) st.audio.pause(); } };

    function setDuration(d) {
      if (!d || !isFinite(d) || d <= 0) return;
      st.duration = d;
      durEl.textContent = fmtTime(d);
    }

    function applyPeaks(peaks) {
      st.peaks = peaks;
      wrap.classList.remove('is-fallback');
      bars.forEach(function (bar, idx) {
        var p = peaks[idx] != null ? peaks[idx] : peaks[Math.min(peaks.length - 1, Math.floor(idx * peaks.length / bars.length))];
        bar.style.height = Math.round(16 + Math.max(0.1, Math.min(1, p || 0.2)) * 84) + '%';
      });
    }

    function paintProgress() {
      var a = st.audio;
      var t = a ? a.currentTime || 0 : 0;
      var p = st.duration ? Math.max(0, Math.min(1, t / st.duration)) : 0;
      curEl.textContent = fmtTime(t);
      if (st.peaks) {
        var on = Math.round(p * bars.length);
        for (var k = 0; k < bars.length; k++) bars[k].classList.toggle('is-on', k < on);
      } else {
        waveEl.style.setProperty('--c4-progress', Math.round(p * 100) + '%');
      }
      waveEl.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    }

    function fail() {
      wrap.classList.remove('is-loading');
      wrap.classList.add('is-fallback');
      st.failed = true;
      durEl.textContent = 'Could not play · tap to retry';
      playBtn.setAttribute('aria-label', 'Retry voice message');
    }

    function setupPlayer(url, blob) {
      if (!wrap.isConnected) return;
      if (!url) return fail();
      if (st.audio) st.audio.pause();
      st.failed = false;
      st.ready = false;
      durEl.textContent = '';
      wrap.classList.add('is-loading');
      st.url = url;
      var a = new Audio();
      a.preload = 'auto';
      a.src = url;
      st.audio = a;

      a.addEventListener('loadedmetadata', function () {
        if (isFinite(a.duration) && a.duration > 0) setDuration(a.duration);
      });
      a.addEventListener('canplay', function () {
        if (st.ready) return;
        st.ready = true;
        wrap.classList.remove('is-loading');
        if (isFinite(a.duration) && a.duration > 0) setDuration(a.duration);
        paintProgress();
      });
      a.addEventListener('timeupdate', paintProgress);
      a.addEventListener('play', function () {
        if (activePlayer && activePlayer !== me) activePlayer.pause();
        activePlayer = me;
        wrap.classList.add('is-playing');
        playBtn.innerHTML = PAUSE_ICON;
        playBtn.setAttribute('aria-label', 'Pause voice message');
      });
      a.addEventListener('pause', function () {
        wrap.classList.remove('is-playing');
        playBtn.innerHTML = PLAY_ICON;
        playBtn.setAttribute('aria-label', 'Play voice message');
      });
      a.addEventListener('ended', function () {
        try { a.currentTime = 0; } catch (e) {}
        paintProgress();
        wrap.classList.remove('is-playing');
        playBtn.innerHTML = PLAY_ICON;
        playBtn.setAttribute('aria-label', 'Play voice message');
        if (activePlayer === me) activePlayer = null;
      });
      a.addEventListener('error', function () {
        if (st.audio !== a || !wrap.isConnected) return;
        if (blob && !st.directTried && src) {
          st.directTried = true;
          try { a.pause(); } catch (e) {}
          wrap.classList.add('is-loading');
          setupPlayer(src, null);
        } else {
          fail();
        }
      });

      // Real waveform + reliable duration from the decoded audio bytes.
      var cached = loadPeaks(mediaId);
      if (cached) {
        applyPeaks(cached.p);
        if (cached.d) setDuration(cached.d);
      } else if (blob) {
        decodePeaks(blob).then(function (buffer) {
          if (!buffer || st.audio !== a || !wrap.isConnected) return;
          var peaks = computePeaks(buffer, BAR_COUNT);
          applyPeaks(peaks);
          if (buffer.duration && isFinite(buffer.duration)) setDuration(buffer.duration);
          savePeaks(mediaId, peaks, buffer.duration || st.duration);
          paintProgress();
        });
      } else if (!cached) {
        wrap.classList.add('is-fallback');
      }

      setTimeout(function () {
        if (st.audio === a && !st.ready && a.readyState >= 1) {
          st.ready = true;
          wrap.classList.remove('is-loading');
          if (isFinite(a.duration) && a.duration > 0) setDuration(a.duration);
        }
      }, 1800);
    }

    function begin() {
      if (mediaId && window.AlixMedia && typeof window.AlixMedia.loadVariant === 'function') {
        window.AlixMedia.loadVariant(spec, 'original').then(function (res) {
          if (st.audio) return;
          if (res && res.url) {
            setupPlayer(res.url, res.blob || null);
          } else {
            setupPlayer(src, null);
          }
        }).catch(function () { if (!st.audio) setupPlayer(src, null); });
      } else if (/^blob:/.test(src)) {
        // Fresh recording preview: read the local bytes for peaks + duration.
        fetch(src).then(function (res) { return res.ok ? res.blob() : null; })
          .then(function (blob) { if (!st.audio) setupPlayer(src, blob || null); })
          .catch(function () { if (!st.audio) setupPlayer(src, null); });
      } else {
        setupPlayer(src, null);
      }
    }

    playBtn.addEventListener('click', function () {
      // Play in the user gesture even if the cached download is still pending.
      if (!st.audio || st.failed) setupPlayer(src, null);
      var a = st.audio;
      if (!a) return;
      if (a.paused) {
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function (error) {
          if (st.audio === a && error.name !== 'AbortError') fail();
        });
      } else {
        a.pause();
      }
    });

    function seekTo(clientX) {
      if (!st.duration || !st.audio) return;
      var rect = waveEl.getBoundingClientRect();
      if (!rect.width) return;
      var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      try { st.audio.currentTime = ratio * st.duration; } catch (e) {}
      paintProgress();
    }
    var dragging = false;
    waveEl.addEventListener('pointerdown', function (e) {
      if (!st.audio) return;
      dragging = true;
      try { waveEl.setPointerCapture(e.pointerId); } catch (err) {}
      seekTo(e.clientX);
      e.preventDefault();
    });
    waveEl.addEventListener('pointermove', function (e) { if (dragging) seekTo(e.clientX); });
    waveEl.addEventListener('pointerup', function () { dragging = false; });
    waveEl.addEventListener('pointercancel', function () { dragging = false; });
    waveEl.addEventListener('keydown', function (e) {
      if (!st.audio) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); try { st.audio.currentTime = Math.min(st.duration || st.audio.currentTime, st.audio.currentTime + 2); } catch (err) {} paintProgress(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); try { st.audio.currentTime = Math.max(0, st.audio.currentTime - 2); } catch (err) {} paintProgress(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playBtn.click(); }
    });

    begin();
  }

  /* ------------------------------------------------ recording composer ---- */
  var liveRaf = 0;
  var liveCtx = null;
  var liveAnalyser = null;
  var liveSource = null;

  function stopLiveWave() {
    if (liveRaf) { cancelAnimationFrame(liveRaf); liveRaf = 0; }
    try { if (liveSource) liveSource.disconnect(); } catch (e) {}
    try {
      if (liveCtx && liveCtx.state !== 'closed') {
        var closing = liveCtx.close();
        if (closing && closing.catch) closing.catch(function () {});
      }
    } catch (e) {}
    liveCtx = null; liveAnalyser = null; liveSource = null;
  }

  function startLiveWave(wave, recbar) {
    stopLiveWave();
    var stream = recbar._alixVoiceStream;
    wave.classList.add('is-fallback');
    var canvas = wave.querySelector('canvas');
    var AC = window.AudioContext || window.webkitAudioContext;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function fallback() {
      stopLiveWave();
      wave.classList.add('is-fallback');
    }
    // The decorative bars remain still for reduced-motion preferences.
    if (!stream || !AC || !canvas || reduceMotion) { fallback(); return; }
    var context;
    try {
      context = liveCtx = new AC();
      liveSource = context.createMediaStreamSource(stream);
      liveAnalyser = context.createAnalyser();
      liveAnalyser.fftSize = 256;
      liveAnalyser.smoothingTimeConstant = 0.7;
      liveSource.connect(liveAnalyser);
    } catch (e) {
      fallback();
      return;
    }
    var analyser = liveAnalyser;
    var data = new Uint8Array(analyser.fftSize);
    var levels = [];
    var lastDraw = 0;
    function draw(now) {
      if (liveCtx !== context) return;
      if (!wave.isConnected || recbar._alixVoiceStream !== stream) { stopLiveWave(); return; }
      if (now - lastDraw < 50) { liveRaf = requestAnimationFrame(draw); return; }
      lastDraw = now;
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      if (!w || !h) { liveRaf = requestAnimationFrame(draw); return; }
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      var ctx = canvas.getContext('2d');
      if (!ctx) { fallback(); return; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      try { analyser.getByteTimeDomainData(data); } catch (e) { fallback(); return; }
      var sum = 0;
      for (var j = 0; j < data.length; j++) {
        var sample = (data[j] - 128) / 128;
        sum += sample * sample;
      }
      levels.push(Math.min(1, Math.sqrt(sum / data.length) * 4));
      var count = Math.max(1, Math.min(48, Math.floor(w / 5)));
      if (levels.length > count) levels.splice(0, levels.length - count);
      var gap = 2;
      var bw = Math.max(2, (w - gap * (count - 1)) / count);
      for (var i = 0; i < levels.length; i++) {
        var amp = levels[i];
        var bh = Math.max(3, amp * (h - 4));
        var x = (count - levels.length + i) * (bw + gap);
        var y = (h - bh) / 2;
        ctx.globalAlpha = 0.55 + 0.45 * amp;
        ctx.fillStyle = '#8bf0ff';
        if (ctx.roundRect) {
          ctx.beginPath();
          ctx.roundRect(x, y, bw, bh, Math.min(bw / 2, 2));
          ctx.fill();
        } else {
          ctx.fillRect(x, y, bw, bh);
        }
      }
      ctx.globalAlpha = 1;
      liveRaf = requestAnimationFrame(draw);
    }
    function begin() {
      if (liveCtx !== context || !wave.isConnected) return;
      if (context.state !== 'running') { fallback(); return; }
      wave.classList.remove('is-fallback');
      liveRaf = requestAnimationFrame(draw);
    }
    if (context.state === 'suspended' && context.resume) {
      context.resume().then(begin).catch(function () {
        if (liveCtx === context) fallback();
      });
    } else begin();
  }

  function bindSlideCancel(recbar) {
    if (recbar.dataset.c4Slide === '1') return;
    recbar.dataset.c4Slide = '1';
    var startX = 0;
    var active = false;
    var distance = 0;
    function reset() {
      active = false;
      recbar.classList.remove('is-dragging');
      recbar.style.removeProperty('--slide');
      var hint = recbar.querySelector('.cv2-slidehint');
      if (hint) hint.textContent = '‹ Slide to cancel';
    }
    recbar.addEventListener('pointerdown', function (e) {
      if (recbar.dataset.recordLocked === '1' || (e.target && e.target.closest && e.target.closest('button'))) return;
      distance = 0;
      active = true;
      startX = e.clientX;
      try { recbar.setPointerCapture(e.pointerId); } catch (err) {}
    });
    recbar.addEventListener('pointermove', function (e) {
      if (!active) return;
      var dx = distance = Math.min(0, e.clientX - startX);
      recbar.classList.toggle('is-dragging', dx < -8);
      recbar.style.setProperty('--slide', Math.max(-96, dx) + 'px');
      var hint = recbar.querySelector('.cv2-slidehint');
      if (hint) hint.textContent = dx < -72 ? 'Release to cancel' : '‹ Slide to cancel';
    });
    recbar.addEventListener('pointerup', function () {
      var cancel = active && distance < -72;
      reset();
      if (cancel) recbar.querySelector('[data-rec="cancel"]')?.click();
    });
    recbar.addEventListener('pointercancel', reset);
  }

  function enhanceRecbar(r) {
    var recbar = r.querySelector('.cv2-recbar');
    if (!recbar || recbar.hidden) {
      r.classList.remove('cv2-rec-active', 'cv2-recording', 'cv2-rec-preview', 'cv2-rec-busy');
      if (recbar) recbar.dataset.c4Mode = '';
      stopLiveWave();
      return;
    }
    r.classList.add('cv2-rec-active');
    var isPreview = !!recbar.querySelector('[data-rec="send"]');
    var isRec = !!recbar.querySelector('[data-rec="stop"]') && !!recbar.querySelector('.cv2-recdot');
    var mode = isRec ? 'rec' : (isPreview ? 'preview' : 'busy');
    r.classList.toggle('cv2-recording', mode === 'rec');
    r.classList.toggle('cv2-rec-preview', mode === 'preview');
    r.classList.toggle('cv2-rec-busy', mode === 'busy');

    if (mode !== 'rec') stopLiveWave();
    if (mode === 'preview') {
      var prevAudio = recbar.querySelector('audio');
      if (prevAudio) upgradeAudio(prevAudio, r);
      var discard = recbar.querySelector('[data-rec="discard"]');
      var send = recbar.querySelector('[data-rec="send"]');
      if (recbar.dataset.c4Mode !== 'preview') {
        recbar.dataset.c4Mode = 'preview';
        if (discard) { discard.innerHTML = X_ICON; discard.setAttribute('aria-label', 'Discard voice note'); }
        if (send) { send.innerHTML = SEND_ICON; send.setAttribute('aria-label', 'Send voice note'); }
      }
      return;
    }
    if (mode === 'busy') {
      recbar.dataset.c4Mode = 'busy';
      return;
    }
    if (recbar.dataset.c4Mode === 'rec') return;
    recbar.dataset.c4Mode = 'rec';

    var cancelBtn = recbar.querySelector('[data-rec="cancel"]');
    var stopBtn = recbar.querySelector('[data-rec="stop"]');
    if (cancelBtn) {
      cancelBtn.innerHTML = X_ICON;
      cancelBtn.setAttribute('aria-label', 'Cancel recording');
      recbar.insertBefore(cancelBtn, recbar.firstChild);
    }
    if (stopBtn) {
      stopBtn.innerHTML = CHECK_ICON;
      stopBtn.classList.add('primary');
      stopBtn.setAttribute('aria-label', 'Finish recording');
    }
    var wave = document.createElement('div');
    wave.className = 'cv2-livewave';
    wave.setAttribute('aria-hidden', 'true');
    wave.innerHTML = '<canvas></canvas><span class="cv2-wave-fallback">' +
      '<i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
    recbar.insertBefore(wave, stopBtn || null);
    var hint = document.createElement('div');
    hint.className = 'cv2-slidehint';
    hint.textContent = '‹ Slide to cancel';
    recbar.appendChild(hint);
    recbar.dataset.recordLocked = '0';
    var lock = document.createElement('button');
    lock.type = 'button';
    lock.className = 'cv2-rec-lock';
    lock.textContent = 'Lock';
    lock.setAttribute('aria-pressed', 'false');
    lock.addEventListener('click', function () {
      var locked = recbar.dataset.recordLocked !== '1';
      recbar.dataset.recordLocked = locked ? '1' : '0';
      lock.textContent = locked ? 'Locked' : 'Lock';
      lock.setAttribute('aria-pressed', String(locked));
      hint.textContent = locked ? 'Recording locked' : '‹ Slide to cancel';
    });
    recbar.insertBefore(lock, stopBtn || null);
    bindSlideCancel(recbar);
    startLiveWave(wave, recbar);
  }

  /* -------------------------------------------------------- orchestration -- */
  var pending = false;
  function enhance() {
    pending = false;
    try {
      if (activePlayer && !activePlayer.element.isConnected) {
        activePlayer.pause();
        activePlayer = null;
      }
      var r = root();
      if (!r) {
        stopLiveWave();
        return;
      }
      wrapDays(r);
      enhanceComposer(r);
      enhanceRecbar(r);
      fitImages(r);
      Array.prototype.forEach.call(r.querySelectorAll('audio.cv2-attach-audio'), function (a) {
        upgradeAudio(a, r);
      });
    } catch (err) {
      // Never take the chat screen down.
    }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(enhance);
  }

  if ('MutationObserver' in window) {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener('popstate', function () { setTimeout(schedule, 100); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
})();
