/**
 * ALIX sound engine.
 *
 * One tiny WebAudio graph for the whole app. Every cue is synthesised (no
 * downloads, no decode delay) and deliberately quiet; sounds only play after
 * the first user gesture, never when the tab is hidden, and duplicates from
 * two realtime channels are collapsed.
 *
 *   AlixSound.play('messageIn')
 *   AlixSound.prefs()          // current settings
 *   AlixSound.set({ calls: false, volume: 0.6 })
 *   AlixSound.categories       // list for the settings screen
 */
(function () {
  'use strict';
  if (window.AlixSound) return;

  var KEY = 'alix.sound.v1';
  var DEFAULTS = {
    enabled: true,
    messageIn: true,
    messageOut: true,
    recording: true,
    notifications: true,
    interactions: true,
    calls: true,
    haptics: true,
    volume: 0.7,
  };

  function read() {
    var stored = {};
    try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { stored = {}; }
    var out = {};
    for (var k in DEFAULTS) out[k] = DEFAULTS[k];
    for (var j in out) {
      if (typeof stored[j] === 'boolean') out[j] = stored[j];
      else if (j === 'volume' && typeof stored[j] === 'number') out[j] = Math.max(0, Math.min(1, stored[j]));
    }
    return out;
  }

  var prefs = read();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ }
  }

  /* ---------------------------------------------------------------- audio */

  var ac = null;
  var master = null;
  var lastPlayed = {};
  var lastGesture = 0;

  function ensureAudio() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(function () {});
      return ac;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      ac = new Ctx();
      master = ac.createGain();
      master.gain.value = 0.9;
      master.connect(ac.destination);
    } catch (e) {
      ac = null;
      return null;
    }
    if (ac.state === 'suspended') ac.resume().catch(function () {});
    return ac;
  }

  function unlock() {
    lastGesture = Date.now();
    ensureAudio();
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (type) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  });

  var TAU = Math.PI * 2;

  function note(freq, at, dur, type, gain, bendTo) {
    if (!ac || !master) return;
    var osc = ac.createOscillator();
    var amp = ac.createGain();
    var t0 = ac.currentTime + at;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (bendTo) osc.frequency.exponentialRampToValueAtTime(bendTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.012, dur / 3));
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
    osc.onended = function () {
      try { osc.disconnect(); amp.disconnect(); } catch (e) {}
    };
  }

  function mix(parts) {
    var t = 0;
    parts.forEach(function (p) {
      note(p[0], t, p[1], p[2] || 'sine', p[3] || 0.035, p[4]);
      t += p[1] * (p[5] || 0.72);
    });
  }

  var CUES = {
    messageIn:   [[720, 0.075, 'sine', 0.045], [960, 0.10, 'sine', 0.032]],
    messageOut:  [[540, 0.06, 'sine', 0.026]],
    error:       [[220, 0.10, 'triangle', 0.04], [170, 0.12, 'triangle', 0.03]],
    recordStart: [[420, 0.07, 'sine', 0.035, 620]],
    recordStop:  [[640, 0.09, 'sine', 0.035, 420]],
    recordCancel:[[300, 0.11, 'triangle', 0.03, 190]],
    notification:[[784, 0.09, 'sine', 0.075], [1046, 0.12, 'sine', 0.06]],
    like:        [[880, 0.06, 'sine', 0.028]],
    save:        [[660, 0.07, 'sine', 0.03], [990, 0.09, 'sine', 0.026]],
    follow:      [[560, 0.07, 'sine', 0.03], [840, 0.09, 'sine', 0.026]],
    success:     [[523, 0.08, 'sine', 0.032], [659, 0.08, 'sine', 0.03], [784, 0.12, 'sine', 0.03]],
    callConnect: [[540, 0.08, 'sine', 0.04], [810, 0.12, 'sine', 0.035]],
    callEnd:     [[520, 0.10, 'sine', 0.035], [390, 0.17, 'sine', 0.03]],
    nav:         [[420, 0.035, 'sine', 0.018]],
  };

  var CATEGORY = {
    messageIn: 'messageIn',
    messageOut: 'messageOut',
    recordStart: 'recording',
    recordStop: 'recording',
    recordCancel: 'recording',
    notification: 'notifications',
    like: 'interactions',
    save: 'interactions',
    follow: 'interactions',
    success: 'interactions',
    callConnect: 'calls',
    callEnd: 'calls',
    nav: 'interactions',
    error: 'messageOut',
  };

  function allowed(name) {
    if (!prefs.enabled) return false;
    var key = CATEGORY[name];
    if (key && prefs[key] === false) return false;
    return true;
  }

  function play(name, options) {
    var opts = options || {};
    var cue = CUES[name];
    if (!cue || !allowed(name)) return false;
    if (document.visibilityState === 'hidden') return false;
    var now = Date.now();
    if (!opts.force && lastPlayed[name] && now - lastPlayed[name] < 160) return true;
    lastPlayed[name] = now;
    // Never produce audio before the user has touched the page.
    if (!ac && now - lastGesture > 12000) return false;
    if (!ensureAudio()) return false;
    var volume = typeof opts.volume === 'number' ? opts.volume : prefs.volume;
    if (master) master.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), ac.currentTime, 0.01);
    mix(cue);
    return true;
  }

  function haptic(pattern) {
    if (!prefs.enabled || !prefs.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(pattern || 8); } catch (e) {}
  }

  window.AlixSound = {
    play: play,
    haptic: haptic,
    prefs: function () { return read(); },
    set: function (patch) {
      var next = read();
      for (var k in patch) {
        if (k === 'volume' && typeof patch[k] === 'number') next.volume = Math.max(0, Math.min(1, patch[k]));
        else if (typeof patch[k] === 'boolean') next[k] = patch[k];
      }
      prefs = next;
      save();
      return prefs;
    },
    categories: [
      { key: 'messageIn', label: 'Incoming messages', cue: 'messageIn' },
      { key: 'messageOut', label: 'Sent messages', cue: 'messageOut' },
      { key: 'recording', label: 'Voice recording', cue: 'recordStop' },
      { key: 'notifications', label: 'Notifications', cue: 'notification' },
      { key: 'interactions', label: 'Likes & follows', cue: 'like' },
      { key: 'calls', label: 'Calls', cue: 'callConnect' },
    ],
  };
})();
