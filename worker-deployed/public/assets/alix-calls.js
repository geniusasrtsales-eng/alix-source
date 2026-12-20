/**
 * ALIX calls — voice and video over Cloudflare Realtime (SFU).
 *
 * Media goes straight from the browser to Cloudflare's SFU; the ALIX API only
 * carries call state. Per call each side opens two sessions on the SFU:
 *
 *   publish   local mic/camera  -> POST /api/calls/:id/publish
 *   subscribe peers' tracks     -> POST /api/calls/:id/subscribe
 *
 * The API hides the Realtime app secret and answers ring/accept/end events on
 * the presence socket, so a call can be answered from any page of the app.
 */
(function () {
  'use strict';

  if (window.__alixCallsLoaded) return;
  window.__alixCallsLoaded = true;

  var ICE = {
    iceServers: [
      { urls: 'stun:stun.cloudflare.com:3478' },
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
    // Pre-gather a few candidates so the first offer already has a usable
    // route instead of waiting for a second STUN pass.
    iceCandidatePoolSize: 4,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
  };
  var RING_TIMEOUT_MS = 75000;
  // STUN alone only works when at least one side is reachable. Mobile carriers
  // put both ends behind symmetric NAT, so the API hands us short-lived TURN
  // credentials to relay through.
  var iceConfig = ICE;
  var icePromise = null;
  function loadIce() {
    if (icePromise) return icePromise;
    icePromise = api('/api/calls/ice').then(function (data) {
      var list = (data && data.iceServers) || [];
      if (list.length) {
        iceConfig = {
          iceServers: list,
          iceCandidatePoolSize: 4,
          bundlePolicy: 'max-bundle',
          rtcpMuxPolicy: 'require',
        };
      }
      return iceConfig;
    }).catch(function () {
      icePromise = null;
      return iceConfig;
    });
    return icePromise;
  }
  // Fetch TURN credentials while the phone is still ringing, so answering only
  // has to create the SFU sessions instead of waiting on this round-trip too.
  function prefetchIce() { loadIce().catch(function () {}); }

  // The call payload already lists every published track. Reusing it right
  // after answering skips a GET /api/calls/:id round-trip before the first
  // subscribe, which is what made the join feel slow.
  var knownTracks = null;
  function seedTracks(payload) {
    if (!payload || !payload.id) return;
    knownTracks = { id: payload.id, at: Date.now(), tracks: payload.tracks || [] };
  }
  function freshTracks() {
    if (!call || !knownTracks || knownTracks.id !== call.id) return null;
    if (Date.now() - knownTracks.at > 4000) { knownTracks = null; return null; }
    var tracks = knownTracks.tracks;
    knownTracks = null;
    return tracks;
  }
  // The 600ms state poll already fetched the call. Reusing that payload for
  // the subscribe step avoids a second GET, and on a slow mobile connection
  // that round-trip was costing well over a second.
  var lastServerCall = null;
  function recentServerCall() {
    if (!call || !lastServerCall || lastServerCall.call.id !== call.id) return null;
    if (Date.now() - lastServerCall.at > 1500) return null;
    var value = lastServerCall.call;
    lastServerCall = null;
    return value;
  }

  var me = null;
  var socket = null;
  var socketRetry = 0;
  var realtimeDead = false;
  var statePoll = null;
  var lastRemoteUsers = null;
  var subGen = 0;
  var subRetry = 0;
  var subRetryTimer = null;
  var subscribing = null;
  var resetAt = 0;
  var resetBusy = false;
  var resetCount = 0;
  var republishBusy = false;
  var republishCount = 0;
  var lastRepublishAt = 0;
  var pubDownAt = 0;
  var mediaQuality = '';  // last adaptation level applied to the video sender
  var lastNet = null;     // latest RTT/loss/path sample, for AlixCallsDebug
  var debugLog = [];

  function dbg(step, detail) {
    try {
      debugLog.push({ at: Date.now(), step: step, detail: detail });
      if (debugLog.length > 60) debugLog.shift();
    } catch (e) {}
  }
  var call = null;          // { id, callType, peer, status }
  // Central call state machine. The server stays the source of truth; this
  // keeps local transitions explicit and visible to the UI and debug tools.
  var CALL_STATES = ['idle', 'initiating', 'ringing', 'negotiating', 'connecting', 'connected', 'reconnecting', 'ending', 'ended', 'declined', 'missed', 'failed'];
  var callState = 'idle';
  function setCallState(next, detail) {
    if (CALL_STATES.indexOf(next) === -1 || callState === next) return;
    dbg('state', { from: callState, to: next, detail: detail || '' });
    callState = next;
  }
  var pcPub = null;
  var pcSub = null;
  var localStream = null;
  var remoteStream = null;
  var pubSession = null;
  var subSession = null;
  var localMids = [];       // transceiver mids of the tracks we publish
  var pubTransceivers = {}; // kind -> RTCRtpTransceiver used for publishing
  var facingFront = true;
  var sharingScreen = false;
  var swapped = false;
  var subscribed = {};      // trackName -> true
  var midMap = {};          // transceiver mid -> { userId, kind }
  var muted = false;
  var speakerMuted = false;
  var cameraOff = false;
  var startedAt = 0;
  var timer = null;
  var ringTimer = null;
  var ringtone = null;
  var opQueue = Promise.resolve();
  var ui = {};

  /* ---------------------------------------------------------------- */
  /* helpers                                                          */
  /* ---------------------------------------------------------------- */

  function api(path, options) {
    options = options || {};
    var headers = options.body ? { 'content-type': 'application/json' } : {};
    return fetch(path, {
      method: options.method || (options.body ? 'POST' : 'GET'),
      credentials: 'same-origin',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var msg = (data && data.error && data.error.message) || 'Something went wrong';
          throw new Error(msg);
        }
        return data;
      });
    });
  }

  /** SFU mutations on one session must never overlap. */
  function serial(fn) {
    opQueue = opQueue.then(fn, fn);
    return opQueue;
  }

  function initials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join('');
  }

  // Gathering every candidate can take a second on a slow mobile network. The
  // SFU only needs one reachable candidate to start sending media, so resolve
  // shortly after the first server-reflexive candidate appears and use the
  // full gather only as an upper bound.
  function waitForIce(pc, cap) {
    if (!pc) return Promise.resolve();
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    // Gathering used to stop at the first STUN candidate after 1s. On a phone
    // that is often before the TURN relay candidate exists, so the SDP left
    // without a usable path and the call sat on "Connecting". Wait for a relay
    // when one is coming, and give slow networks more time overall.
    var maxWait = typeof cap === 'number' ? cap : 2500;
    return new Promise(function (resolve) {
      var done = false;
      var settle = null;
      function finish() {
        if (done) return;
        done = true;
        pc.removeEventListener('icegatheringstatechange', check);
        pc.removeEventListener('icecandidate', onCandidate);
        if (settle) clearTimeout(settle);
        resolve();
      }
      function sdp() {
        try {
          return (pc.localDescription && pc.localDescription.sdp) || '';
        } catch (e) {
          return '';
        }
      }
      function settleSoon(ms) {
        if (settle) return;
        settle = setTimeout(finish, ms);
      }
      function check() {
        if (pc.iceGatheringState === 'complete') return finish();
        if (/typ relay/.test(sdp())) settleSoon(120);
        else if (/typ srflx/.test(sdp())) settleSoon(450);
      }
      function onCandidate(event) {
        var c = event && event.candidate;
        if (!c) return;
        var line = ' ' + c.candidate + ' ';
        if (/ typ relay /.test(line)) settleSoon(120);
        else if (/ typ srflx /.test(line)) settleSoon(450);
      }
      pc.addEventListener('icegatheringstatechange', check);
      pc.addEventListener('icecandidate', onCandidate);
      // Candidates may already be present before the listener is attached.
      check();
      setTimeout(finish, maxWait);
    });
  }

  function toast(message) {
    var el = document.createElement('div');
    el.className = 'axcall-toast';
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3800);
  }

  /* ---------------------------------------------------------------- */
  /* styles                                                           */
  /* ---------------------------------------------------------------- */

  // Nature backgrounds from Unsplash (free to use under the Unsplash license).
  var NATURE_BGS = [
    { id: '1506905925346-21bda4d32df4', label: 'Misty peaks' },
    { id: '1441974231531-c6227db76b6e', label: 'Forest light' },
    { id: '1470071459604-3b5ec3a7fe05', label: 'Foggy ridge' },
    { id: '1501785888041-af3ef285b470', label: 'Lake bluffs' },
    { id: '1469474968028-56623f02e42e', label: 'Golden valley' },
    { id: '1472214103451-9374bd1c798e', label: 'Waterfall' },
    { id: '1433086966358-54859d0ed716', label: 'Blue river' },
    { id: '1447752875215-b2761acb3c5d', label: 'Pine woods' },
    { id: '1519681393784-d120267933ba', label: 'Night range' },
    { id: '1500530855697-b586d89ba3ee', label: 'Soft dunes' },
    { id: '1490750967868-88aa4486c946', label: 'Wild meadow' },
    { id: '1505142468610-359e7d316be0', label: 'Ocean cliff' },
    { id: '1472396961693-142e6e269027', label: 'Autumn trail' },
    { id: '1418065460487-3e41a6c84dc5', label: 'Snow forest' },
  ];
  var BG_KEY = 'alix.callbg';
  function bgFull(id) {
    return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=1600&q=80';
  }
  function bgThumb(id) {
    return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=400&q=60';
  }
  var bgChoice = (function () {
    try {
      var saved = localStorage.getItem(BG_KEY);
      if (saved === null || saved === undefined) return '';
      if (saved === 'none') return '';
      return saved;
    } catch (e) { return bgFull(NATURE_BGS[0].id); }
  })();
  var CALL_BG = '';


  function injectStyles() {
    if (document.getElementById('axcall-styles')) return;
    var style = document.createElement('style');
    style.id = 'axcall-styles';
    style.textContent = `
:root{
  --axc-ink:#0f1f1c;--axc-ink-2:#33413d;--axc-teal:#0b8f76;--axc-cyan:#48e0b0;
  --axc-white:#ffffff;--axc-line:#e3e8ee;--axc-glass:rgba(255,255,255,.9);
  --axc-red:#e5484d;--axc-green:#0b8f76;--axc-muted:#6b7874;--axc-surface:#f4f6f8;--axc-surface-2:#eef2f6;
}
.axcall-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:100050;background:rgba(15,31,28,.94);color:#fff;padding:12px 18px;border-radius:16px;font-size:14px;border:1px solid rgba(255,255,255,.08);box-shadow:0 16px 44px rgba(15,31,28,.22);max-width:88vw;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.axcall-layer{position:fixed;inset:0;z-index:99990;color:var(--axc-ink);display:flex;flex-direction:column;overflow:hidden;font-family:inherit;background:var(--axc-surface);-webkit-tap-highlight-color:transparent;overscroll-behavior:contain}
.axcall-layer.axcall-minimized{opacity:0;pointer-events:none;visibility:hidden}
.axcall-layer.axcall-minimized video{visibility:visible}
.axc-backdrop{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(42px) saturate(1.05) brightness(1.08);transform:scale(1.12);z-index:0;opacity:.32;transition:background-image .4s ease}
.axc-scrim{position:absolute;inset:0;z-index:0;background:linear-gradient(180deg,rgba(244,246,248,.9) 0%,rgba(244,246,248,.55) 36%,rgba(244,246,248,.88) 70%,rgba(244,246,248,.98) 100%)}
.axc-top{position:relative;z-index:4;display:flex;align-items:center;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;transition:opacity .28s ease,transform .28s ease}
.axc-brand{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:800;letter-spacing:.16em;color:var(--axc-ink);flex:0 0 auto}
.axc-brand img{height:22px;width:auto;display:block}
.axc-title{min-width:0;display:flex;flex-direction:column;gap:1px;flex:1}
.axc-head-name{font-size:14.5px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em;color:var(--axc-ink)}
.axc-head-sub{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--axc-muted);white-space:nowrap}
.axc-head-sub .axc-live{width:6px;height:6px;border-radius:50%;background:var(--axc-teal);box-shadow:0 0 0 3px rgba(11,143,118,.14)}
.axc-time{font-variant-numeric:tabular-nums;color:var(--axc-ink)}
.axc-top-actions{margin-left:auto;display:flex;align-items:center;gap:8px;flex:0 0 auto}
.axc-net{display:flex;align-items:flex-end;gap:2.5px;height:15px;padding:4px 7px;border-radius:999px;background:#fff;border:1px solid var(--axc-line);box-shadow:0 2px 8px rgba(15,31,28,.05);cursor:default}
.axc-net i{display:block;width:2.5px;border-radius:2px;background:#d5dde4;height:4px}
.axc-net i:nth-child(2){height:6px}.axc-net i:nth-child(3){height:8px}.axc-net i:nth-child(4){height:10px}
.axc-net.q1 i:nth-child(1){background:#e5484d}
.axc-net.q2 i:nth-child(-n+2){background:#e0a23c}
.axc-net.q3 i:nth-child(-n+3){background:#3aa7c9}
.axc-net.q4 i{background:var(--axc-teal)}
.axc-iconbtn{width:42px;height:42px;border-radius:14px;border:1px solid var(--axc-line);background:#fff;color:var(--axc-ink);display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 10px rgba(15,31,28,.05);transition:background .18s ease,transform .12s ease}
.axc-iconbtn:active{transform:scale(.94)}
.axc-iconbtn svg{width:18px;height:18px}
.axc-iconbtn:hover{background:#f4f6f8}
.axc-stage{position:relative;z-index:2;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:filter .3s ease}
.axc-remote{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#0b1210;display:none;z-index:1}
.axc-hero{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px 26px 8px;gap:2px;width:100%;max-width:560px;transition:opacity .3s ease,transform .35s ease}
.axc-avatar-rings{position:relative;width:clamp(132px,38vw,188px);height:clamp(132px,38vw,188px);display:grid;place-items:center;margin-bottom:18px}
.axc-avatar-rings .ring{position:absolute;inset:0;border-radius:50%;border:1.5px solid rgba(11,143,118,.28);opacity:0}
.axcall-layer[data-mode="incoming"] .axc-avatar-rings .ring,.axcall-layer[data-mode="outgoing"] .axc-avatar-rings .ring{animation:axc-ring 2.6s cubic-bezier(.22,.61,.36,1) infinite}
.axc-avatar-rings .ring:nth-child(2){animation-delay:.85s}
.axc-avatar-rings .ring:nth-child(3){animation-delay:1.7s}
@keyframes axc-ring{0%{transform:scale(.86);opacity:0}12%{opacity:.9}70%{transform:scale(1.34);opacity:0}100%{opacity:0}}
.axc-avatar{position:relative;width:clamp(112px,32vw,154px);height:clamp(112px,32vw,154px);border-radius:50%;overflow:hidden;display:grid;place-items:center;font-size:clamp(34px,9vw,46px);font-weight:750;color:#0b3b31;background:linear-gradient(150deg,#d9f5ec,#9fe6d2);box-shadow:0 18px 50px rgba(15,31,28,.12),0 0 0 4px #fff}
.axc-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none}
.axc-avatar.has-photo img{display:block}
.axc-avatar.has-photo .txt{display:none}
.axc-name{display:flex;align-items:center;justify-content:center;gap:6px;font-size:clamp(22px,6vw,28px);font-weight:700;letter-spacing:-.02em;color:var(--axc-ink);max-width:92%}
.axc-name .txt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.axcall-verified{display:inline-grid;place-items:center;width:21px;height:21px;flex:0 0 auto}
.axcall-verified svg{width:21px;height:21px}
.axc-username{font-size:13px;color:var(--axc-muted);letter-spacing:.01em}
.axc-status{font-size:13.5px;color:var(--axc-muted);margin-top:7px;letter-spacing:.01em;min-height:18px}
.axc-duration{font-size:15px;font-variant-numeric:tabular-nums;color:var(--axc-ink);font-weight:600;margin-top:3px}
.axc-wave{display:flex;align-items:center;justify-content:center;gap:4px;height:26px;margin-top:12px;opacity:.9}
.axc-wave i{display:block;width:3.5px;height:22px;border-radius:3px;background:linear-gradient(180deg,#48e0b0,#0b8f76);transform:scaleY(.22);transform-origin:center;transition:transform .12s ease;opacity:.85}
.axc-wave.is-animated i{animation:axc-wave 1s ease-in-out infinite}
.axc-wave.is-animated i:nth-child(2){animation-delay:.1s}.axc-wave.is-animated i:nth-child(3){animation-delay:.2s}
.axc-wave.is-animated i:nth-child(4){animation-delay:.3s}.axc-wave.is-animated i:nth-child(5){animation-delay:.4s}
.axc-wave.is-animated i:nth-child(6){animation-delay:.5s}.axc-wave.is-animated i:nth-child(7){animation-delay:.6s}
@keyframes axc-wave{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(1)}}
.axcall-layer[data-mode="incoming"] .axc-wave,.axcall-layer[data-mode="incoming"] .axc-duration,.axcall-layer[data-mode="outgoing"] .axc-wave,.axcall-layer[data-mode="outgoing"] .axc-duration{display:none}
.axc-pip{position:absolute;right:14px;top:82px;width:clamp(98px,26vw,132px);aspect-ratio:3/4;border-radius:20px;overflow:hidden;background:#0b1210;border:2px solid #fff;box-shadow:0 12px 34px rgba(15,31,28,.18);display:none;z-index:5;touch-action:none;cursor:grab;transition:box-shadow .2s ease}
.axc-pip.dragging{cursor:grabbing;box-shadow:0 16px 40px rgba(15,31,28,.22),0 0 0 2px rgba(11,143,118,.35)}
.axc-pip video{width:100%;height:100%;object-fit:cover;display:block;transform:scaleX(-1);pointer-events:none}
.axc-pip-resize{position:absolute;right:5px;bottom:5px;width:24px;height:24px;border-radius:9px;background:rgba(255,255,255,.9);border:1px solid var(--axc-line);display:grid;place-items:center;cursor:nwse-resize;touch-action:none;backdrop-filter:blur(8px)}
.axc-pip-resize::before{content:"";width:8px;height:8px;border-right:2px solid #33413d;border-bottom:2px solid #33413d;transform:translate(-1px,-1px);border-radius:1px}
.axcall-layer.axcall-swapped .axc-pip{left:10px;right:10px;top:76px;width:auto;aspect-ratio:auto;bottom:auto;height:52%;border-radius:18px}
.axc-nameplate{position:absolute;left:12px;bottom:12px;display:none;align-items:center;gap:7px;max-width:70%;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.9);border:1px solid var(--axc-line);box-shadow:0 4px 14px rgba(15,31,28,.08);backdrop-filter:blur(14px);font-size:12.5px;font-weight:600;color:var(--axc-ink);z-index:4}
.axc-nameplate .state{display:inline-grid;place-items:center;color:var(--axc-muted)}
.axc-nameplate .state svg{width:14px;height:14px}
.axc-nameplate .state.off{color:#d93a40}
.axc-reconnect{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#fff7e8;border:1px solid #f0dcb8;color:#7a5418;font-size:12px;font-weight:600;box-shadow:0 4px 14px rgba(15,31,28,.08);backdrop-filter:blur(14px)}
.axc-reconnect[hidden]{display:none}
.axc-reconnect .spin{width:12px;height:12px;border-radius:50%;border:2px solid rgba(122,84,24,.25);border-top-color:#b07a2a;animation:axc-spin .8s linear infinite}
.axc-vwait{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(244,246,248,.94);color:var(--axc-ink);font:600 13px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;letter-spacing:.01em}
.axc-vwait[hidden]{display:none}
.axc-vwait .ring{width:34px;height:34px;border-radius:50%;border:2.5px solid rgba(11,143,118,.2);border-top-color:var(--axc-teal);animation:axc-spin .9s linear infinite}
@media (prefers-reduced-motion: reduce){.axc-vwait .ring{animation:none;border-color:rgba(11,143,118,.5)}}
@keyframes axc-spin{to{transform:rotate(360deg)}}
.axc-replies{position:relative;z-index:4;display:none;gap:8px;padding:0 16px 10px;overflow-x:auto;scrollbar-width:none}
.axc-replies::-webkit-scrollbar{display:none}
.axcall-layer[data-mode="incoming"] .axc-replies{display:flex}
.axc-chip{flex:0 0 auto;border:1px solid var(--axc-line);background:#fff;color:var(--axc-ink);font:inherit;font-size:12.5px;font-weight:600;padding:10px 14px;border-radius:999px;cursor:pointer;box-shadow:0 2px 8px rgba(15,31,28,.04);transition:background .18s ease,transform .12s ease}
.axc-chip:active{transform:scale(.96)}
.axc-chip:hover{background:#f4f6f8}
.axc-dock{position:relative;z-index:4;display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px 12px calc(16px + env(safe-area-inset-bottom));transition:opacity .28s ease,transform .28s ease}
.axc-hint{margin:0;text-align:center;font-size:12.5px;color:var(--axc-muted);display:none;max-width:86vw}
.axc-controls{display:flex;align-items:flex-start;justify-content:center;gap:8px;flex-wrap:nowrap;padding:9px 12px;border-radius:28px;border:1px solid var(--axc-line);background:rgba(255,255,255,.94);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);box-shadow:0 14px 36px rgba(15,31,28,.1);width:min(100%,520px)}
.axc-ctl{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;color:var(--axc-ink);cursor:pointer;padding:0;font:inherit;transition:opacity .2s ease}
.axc-ctl .ring{width:54px;height:54px;border-radius:19px;display:grid;place-items:center;background:var(--axc-surface-2);border:1px solid var(--axc-line);transition:background .18s ease,transform .12s ease,border-color .18s ease}
.axc-ctl:hover .ring{background:#e6ecf1}
.axc-ctl:active .ring{transform:scale(.93)}
.axc-ctl svg{width:22px;height:22px}
.axc-ctl .lbl{font-size:10px;letter-spacing:.01em;color:var(--axc-muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.axc-ctl.on .ring{background:rgba(11,143,118,.12);border-color:rgba(11,143,118,.35);color:var(--axc-teal)}
.axc-ctl.off .ring{background:rgba(229,72,77,.1);border-color:rgba(229,72,77,.3);color:#c93a3f}
.axc-ctl.danger{flex:0 0 auto;min-width:80px;padding:0 6px;margin-left:5px}
.axc-ctl.danger .ring{width:62px;height:62px;min-width:0;padding:0;border-radius:50%;background:var(--axc-red);border:1px solid transparent;color:#fff;box-shadow:0 8px 20px rgba(229,72,77,.28);transition:transform .16s cubic-bezier(.22,.7,.3,1),box-shadow .2s ease,background .2s ease}
.axc-ctl.danger .ring svg{width:25px;height:25px;transform:rotate(135deg);transform-origin:50% 50%;stroke-width:2}
.axc-ctl.danger:hover .ring{background:#d93a40;box-shadow:0 10px 24px rgba(229,72,77,.32)}
.axc-ctl.danger:active .ring{transform:scale(.92)}
.axc-ctl.danger .lbl{color:#c93a3f;font-weight:650;letter-spacing:.01em;margin-top:2px;font-size:10px;white-space:nowrap}
.axc-ctl.danger[disabled]{opacity:1}
.axcall-layer.axcall-exit{opacity:0;transform:scale(.986);transition:opacity .22s ease,transform .22s ease;pointer-events:none}
.axcall-layer.axcall-ending .axc-stage{opacity:.32;transform:scale(.985);filter:blur(1.5px);transition:opacity .42s ease,transform .42s ease,filter .42s ease}
.axcall-layer.axcall-ending .axc-top,.axcall-layer.axcall-ending .axc-dock{opacity:0;transform:translateY(12px);transition:opacity .32s ease,transform .32s ease}
.axc-ctl.accept{flex:0 0 auto}
.axc-ctl.accept .ring{width:64px;height:64px;border-radius:50%;background:var(--axc-green);border-color:transparent;color:#fff;box-shadow:0 8px 20px rgba(11,143,118,.3)}
.axc-ctl.accept .lbl{color:var(--axc-teal)}
.axc-ctl.accept.is-busy{opacity:.7;pointer-events:none}
.axc-ctl.accept.is-busy .ring{animation:axc-pulse 1s ease-in-out infinite}
@keyframes axc-pulse{0%,100%{transform:scale(1)}50%{transform:scale(.94)}}
.axc-ctl.decline .ring{width:64px;height:64px;border-radius:50%;background:var(--axc-red);border-color:transparent;color:#fff;box-shadow:0 8px 20px rgba(229,72,77,.28)}
.axc-ctl.decline .lbl{color:#c93a3f}
.axcall-layer[data-mode="incoming"] .axc-controls{gap:34px;background:transparent;border:0;box-shadow:none;backdrop-filter:none;padding:4px 0 8px}
.axcall-layer[data-mode="incoming"] .axc-ctl .lbl{font-size:11.5px}
.axcall-layer.axc-chrome-hidden .axc-top,.axcall-layer.axc-chrome-hidden .axc-dock,.axcall-layer.axc-chrome-hidden .axc-replies{opacity:0;transform:translateY(16px);pointer-events:none}
.axcall-layer.axc-chrome-hidden .axc-nameplate{opacity:0}
.axc-nameplate{transition:opacity .25s ease}
.axc-sheet{position:fixed;inset:0;z-index:100020;display:flex;flex-direction:column;justify-content:flex-end;background:rgba(15,31,28,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:axc-fade .18s ease}
.axc-sheet[hidden]{display:none}
.axc-sheet-panel{background:#fff;border-radius:26px 26px 0 0;border-top:1px solid var(--axc-line);padding:14px 16px calc(20px + env(safe-area-inset-bottom));max-height:78vh;overflow:auto;color:var(--axc-ink);animation:axc-sheet-up .26s cubic-bezier(.22,.7,.3,1)}
@keyframes axc-sheet-up{from{transform:translateY(26px);opacity:.4}to{transform:translateY(0);opacity:1}}
@keyframes axc-fade{from{opacity:0}to{opacity:1}}
.axc-sheet-head{display:flex;align-items:center;justify-content:space-between;margin:2px 2px 14px}
.axc-sheet-head h3{margin:0;font-size:16px;font-weight:700;letter-spacing:-.01em;color:var(--axc-ink)}
.axc-sheet-close{width:36px;height:36px;border-radius:50%;border:1px solid var(--axc-line);background:#fff;color:var(--axc-ink);font-size:20px;line-height:1;cursor:pointer}
.axc-sheet-list{display:flex;flex-direction:column;gap:4px}
.axc-sheet-section-title{font-size:10.5px;font-weight:750;letter-spacing:.12em;text-transform:uppercase;color:var(--axc-muted);margin:18px 4px 6px}
.axc-sheet-empty{margin:14px 4px 6px;font-size:13px;line-height:1.5;color:var(--axc-muted)}
.axc-add-people{background:rgba(11,143,118,.1);border-color:rgba(11,143,118,.25);color:var(--axc-teal)}
.axc-sheet-row .axc-add-ico{background:rgba(11,143,118,.12);color:var(--axc-teal);margin-left:auto}
.axc-sheet-row.is-busy{opacity:.5;pointer-events:none}
.axc-sheet-row{display:flex;align-items:center;gap:12px;padding:11px 8px;border-radius:14px;border:0;background:none;color:var(--axc-ink);font:inherit;text-align:left;cursor:pointer;width:100%}
.axc-sheet-row:hover{background:var(--axc-surface)}
.axc-sheet-row .ico{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--axc-surface-2);flex:0 0 auto}
.axc-sheet-row .ico svg{width:19px;height:19px}
.axc-sheet-row .meta{display:flex;flex-direction:column;min-width:0;flex:1}
.axc-sheet-row .meta b{font-size:14px;font-weight:600}
.axc-sheet-row .meta small{font-size:11.5px;color:var(--axc-muted)}
.axc-sheet-row.on .ico{background:rgba(11,143,118,.12);color:var(--axc-teal)}
.axc-bg-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.axc-bg-tile{position:relative;aspect-ratio:3/4;border-radius:15px;overflow:hidden;border:2px solid transparent;padding:0;cursor:pointer;background:#eef2f6;color:var(--axc-ink);font:inherit}
.axc-bg-tile img{width:100%;height:100%;object-fit:cover;display:block}
.axc-bg-tile.on{border-color:var(--axc-teal);box-shadow:0 0 0 3px rgba(11,143,118,.16)}
.axc-bg-tile b{position:absolute;left:0;right:0;bottom:0;padding:16px 8px 7px;font-size:10.5px;font-weight:600;text-align:left;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.78))}
.axc-bg-tile.none{display:grid;place-items:center;font-size:12px;color:var(--axc-muted)}
.axc-mini{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:100000;display:flex;align-items:center;gap:10px;padding:9px 10px 9px 9px;border-radius:20px;background:#fff;border:1px solid var(--axc-line);box-shadow:0 14px 36px rgba(15,31,28,.14);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);color:var(--axc-ink);max-width:min(300px,84vw);animation:axc-mini-in .24s ease}
.axc-mini[hidden]{display:none}
@keyframes axc-mini-in{from{transform:translateY(14px);opacity:0}to{transform:translateY(0);opacity:1}}
.axc-mini-avatar{width:42px;height:42px;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(150deg,#d9f5ec,#9fe6d2);color:#0b3b31;font-weight:750;font-size:13px;flex:0 0 auto;position:relative}
.axc-mini-avatar img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.axc-mini-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;cursor:pointer}
.axc-mini-meta b{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.axc-mini-meta small{font-size:11px;color:var(--axc-muted);font-variant-numeric:tabular-nums}
.axc-mini-btn{width:36px;height:36px;border-radius:12px;border:1px solid var(--axc-line);background:var(--axc-surface-2);color:var(--axc-ink);display:grid;place-items:center;cursor:pointer;flex:0 0 auto}
.axc-mini-btn svg{width:16px;height:16px}
.axc-mini-btn.end{background:rgba(229,72,77,.1);border-color:rgba(229,72,77,.3);color:#c93a3f}
.axc-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
button{font-family:inherit}
button:focus-visible,[role="button"]:focus-visible{outline:2px solid var(--axc-teal);outline-offset:2px}
@media (max-width:560px){
  .axc-controls{gap:4px;padding:8px 6px;border-radius:24px}
  .axc-ctl .ring{width:50px;height:50px;border-radius:17px}
  .axc-ctl.danger .ring{width:58px;height:58px;padding:0}
  .axc-ctl.danger{min-width:74px;margin-left:3px}
  .axc-ctl.danger .lbl{font-size:10px}
  .axc-ctl .lbl{font-size:9.5px}
  .axc-brand span{display:none}
  .axc-pip{width:96px;top:76px}
  .axcall-layer[data-mode="incoming"] .axc-controls{gap:28px}
}
@media (max-height:560px) and (orientation:landscape){
  .axc-top{padding-top:8px}
  .axc-avatar-rings{width:96px;height:96px;margin-bottom:8px}
  .axc-avatar{width:84px;height:84px;font-size:28px}
  .axc-name{font-size:20px}
  .axc-wave{display:none}
  .axc-dock{padding-bottom:8px}
  .axc-ctl .ring{width:44px;height:44px}
  .axc-ctl .lbl{display:none}
}
@media (prefers-reduced-motion:reduce){
  .axcall-layer *{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}
}
`;
    document.head.appendChild(style);
  }

  /* ---------------------------------------------------------------- */
  /* ringtone                                                         */
  /* ---------------------------------------------------------------- */

  function startTone(kind) {
    stopTone();
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.connect(ctx.destination);
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = kind === 'incoming' ? 520 : 440;
      osc.connect(gain);
      osc.start();
      ringtone = { ctx: ctx, osc: osc, gain: gain, kind: kind, timer: null };
      var pattern = function () {
        if (!ringtone) return;
        var now = ctx.currentTime;
        var vol = kind === 'incoming' ? 0.14 : 0.05;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
        if (kind === 'incoming') {
          gain.gain.setValueAtTime(0.0001, now + 0.7);
          gain.gain.exponentialRampToValueAtTime(vol, now + 0.75);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
        }
      };
      pattern();
      ringtone.timer = setInterval(pattern, kind === 'incoming' ? 2000 : 3000);
      if (kind === 'incoming' && navigator.vibrate) navigator.vibrate([400, 250, 400, 900]);
    } catch (err) {
      /* audio is a nicety, never a blocker */
    }
  }

  function stopTone() {
    if (!ringtone) return;
    try {
      clearInterval(ringtone.timer);
      ringtone.gain.gain.cancelScheduledValues(ringtone.ctx.currentTime);
      ringtone.osc.stop();
      ringtone.ctx.close();
    } catch (err) { /* already closed */ }
    ringtone = null;
    if (navigator.vibrate) navigator.vibrate(0);
  }

  /* ---------------------------------------------------------------- */
  /* UI                                                               */
  /* ---------------------------------------------------------------- */


  var ICONS = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>',
    micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M9 9v2a3 3 0 0 0 4.6 2.6"/><path d="M15 10V5a3 3 0 0 0-5.7-1.3"/><path d="M19 10v1a7 7 0 0 1-10.7 5.9"/><path d="M5 10v1a7 7 0 0 0 3 5.7"/><path d="M12 18v4"/><path d="m2 2 20 20"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2.4"/></svg>',
    camOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2.4"/><path d="m2 2 20 20"/></svg>',
    end: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10.7 13.3a11.4 11.4 0 0 1-3.3-1.2l-2.1 2.1a1 1 0 0 0-.2 1.1c.5 1.1 2.2 3.8 6.9 3.8s6.4-2.7 6.9-3.8a1 1 0 0 0-.2-1.1l-2.1-2.1c-1 .6-2.1 1-3.3 1.2a1 1 0 0 1-1-.4l-1.3-1.7a1 1 0 0 0-1.6 0l-1.3 1.7a1 1 0 0 1-1 .4Z"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 7h11a4 4 0 0 1 4 4v1"/><path d="m6 4-3 3 3 3"/><path d="M21 17H10a4 4 0 0 1-4-4v-1"/><path d="m18 20 3-3-3-3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2.5" y="4" width="19" height="13" rx="2.4"/><path d="M8 21h8M12 17v4"/><path d="M9.5 12.5 12 8l2.5 4.5"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="13" height="10" rx="2"/><rect x="10" y="11" width="11" height="9" rx="2" fill="currentColor" fill-opacity=".22"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    minimize: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M9 4v5H4"/><path d="M15 20v-5h5"/><path d="M4 9l5 5"/><path d="M20 15l-5-5"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 17 4.8-4.6a2 2 0 0 1 2.7 0L21 20"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    speakerOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    bluetooth: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="m7 7 10 10-5 4V3l5 4L7 17"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M18 20a6 6 0 0 0-2.5-4.9"/></svg>',
    personAdd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7.5" r="3.4"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><path d="M19 7v7M15.5 10.5h7"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6.6 3h2.5l1.6 4-2 1.3a12 12 0 0 0 6.9 6.9l1.3-2 4 1.6v2.5A2.7 2.7 0 0 1 18 20C10.8 19.4 4.6 13.2 4 6a2.7 2.7 0 0 1 2.6-3Z"/></svg>',
    message: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.9 8.9 0 0 1-3.5-.7L3 21l1.8-3.9A8.4 8.4 0 1 1 21 11.5Z"/></svg>',
    hangup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
  };

  var CHROME_HIDE_MS = 4200;
  var chromeTimer = null;
  var netTimer = null;
  var waveCtx = null;
  var waveTimer = null;
  var waveAnalysers = [];
  var tapTimer = null;
  var lastTapAt = 0;
  var callEnding = false;
  var callWasActive = false;

  function makeEl(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html) node.innerHTML = html;
    return node;
  }

  function buildUI(mode) {
    teardownUI();
    callEnding = false;
    var layer = makeEl('div', 'axcall-layer');
    layer.dataset.mode = mode === 'incoming' ? 'incoming' : mode === 'live' ? 'active' : 'outgoing';
    layer.dataset.type = call && call.callType === 'video' ? 'video' : 'voice';

    var backdrop = makeEl('div', 'axc-backdrop');
    backdrop.setAttribute('aria-hidden', 'true');

    var top = makeEl('header', 'axc-top');
    var brand = makeEl('div', 'axc-brand', '<img src="/logo-mark.png" alt=""><span>ALIX</span>');
    var title = makeEl('div', 'axc-title');
    var headName = makeEl('strong', 'axc-head-name');
    headName.textContent = 'ALIX call';
    var headSub = makeEl('span', 'axc-head-sub');
    var liveDot = makeEl('i', 'axc-live');
    var headStatus = makeEl('span', 'axc-head-status');
    var headTime = makeEl('span', 'axc-time');
    headSub.appendChild(liveDot);
    headSub.appendChild(headStatus);
    headSub.appendChild(headTime);
    title.appendChild(headName);
    title.appendChild(headSub);

    var topActions = makeEl('div', 'axc-top-actions');
    var net = makeEl('div', 'axc-net q4', '<i></i><i></i><i></i><i></i>');
    net.title = 'Connection quality';
    net.setAttribute('aria-label', 'Connection quality: good');
    var menuBtn = makeEl('button', 'axc-iconbtn', ICONS.more);
    menuBtn.type = 'button';
    menuBtn.setAttribute('aria-label', 'Call options');
    menuBtn.addEventListener('click', openMenu);
    var minBtn = makeEl('button', 'axc-iconbtn', ICONS.minimize);
    minBtn.type = 'button';
    minBtn.setAttribute('aria-label', 'Minimise call');
    minBtn.title = 'Minimise call';
    minBtn.addEventListener('click', minimizeCall);
    if (mode !== 'live') minBtn.style.display = 'none';
    var addBtn = makeEl('button', 'axc-iconbtn axc-add-people', ICONS.personAdd);
    addBtn.type = 'button';
    addBtn.setAttribute('aria-label', 'Add people to this call');
    addBtn.title = 'Add people';
    addBtn.style.display = 'none';
    addBtn.addEventListener('click', openInviteSheet);
    topActions.appendChild(net);
    topActions.appendChild(addBtn);
    topActions.appendChild(menuBtn);
    topActions.appendChild(minBtn);
    top.appendChild(brand);
    top.appendChild(title);
    top.appendChild(topActions);

    var stage = makeEl('main', 'axc-stage');

    var remote = makeEl('video', 'axc-remote');
    remote.autoplay = true;
    remote.playsInline = true;
    remote.setAttribute('playsinline', '');
    remote.setAttribute('webkit-playsinline', '');
    remote.addEventListener('canplay', function () {
      if (!remote.srcObject) return;
      var p = remote.play();
      if (p && p.catch) p.catch(function () {});
    });
    remote.addEventListener('loadedmetadata', function () {
      if (!remote.srcObject) return;
      remote.muted = false;
      remote.volume = 1;
      var p = remote.play();
      if (p && p.catch) p.catch(function () {});
    });
    ['playing', 'loadeddata'].forEach(function (name) {
      remote.addEventListener(name, function () {
        if (!remote.srcObject) return;
        setVideoWaiting(false);
      });
    });

    var hero = makeEl('section', 'axc-hero');
    var rings = makeEl('div', 'axc-avatar-rings', '<span class="ring"></span><span class="ring"></span><span class="ring"></span>');
    var circle = makeEl('div', 'axc-avatar');
    var photo = makeEl('img', '');
    photo.alt = '';
    photo.decoding = 'async';
    var initialsText = makeEl('span', 'txt');
    circle.appendChild(photo);
    circle.appendChild(initialsText);
    rings.appendChild(circle);

    var nameRow = makeEl('div', 'axc-name');
    var nameText = makeEl('span', 'txt');
    var verified = makeEl('span', 'axcall-verified');
    verified.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" fill="#0b8f76"/><path d="M7.5 12.4 10.4 15.3 16.5 9.2" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    verified.style.display = 'none';
    nameRow.appendChild(nameText);
    nameRow.appendChild(verified);

    var username = makeEl('div', 'axc-username');
    var status = makeEl('div', 'axc-status');
    var duration = makeEl('div', 'axc-duration');
    var wave = makeEl('div', 'axc-wave', '<i></i><i></i><i></i><i></i><i></i><i></i><i></i>');

    hero.appendChild(rings);
    hero.appendChild(wave);
    hero.appendChild(nameRow);
    hero.appendChild(username);
    hero.appendChild(status);
    hero.appendChild(duration);

    var pip = makeEl('div', 'axc-pip');
    var localVideo = makeEl('video', '');
    localVideo.autoplay = true;
    localVideo.playsInline = true;
    localVideo.muted = true;
    localVideo.setAttribute('playsinline', '');
    var pipResize = makeEl('span', 'axc-pip-resize');
    pipResize.setAttribute('aria-hidden', 'true');
    pip.appendChild(localVideo);
    pip.appendChild(pipResize);

    var nameplate = makeEl('div', 'axc-nameplate');
    var plateName = makeEl('span');
    var plateState = makeEl('span', 'state');
    nameplate.appendChild(plateName);
    nameplate.appendChild(plateState);

    var reconnect = makeEl('div', 'axc-reconnect', '<i class="spin"></i><span>Reconnecting…</span>');
    reconnect.hidden = true;

    // Video-specific loading state: shown the moment a video call is accepted
    // and hidden on the first painted remote frame, so the screen never looks
    // like a dead black rectangle while tracks are negotiated.
    var vwait = makeEl('div', 'axc-vwait');
    vwait.hidden = true;
    vwait.innerHTML = '<i class="ring"></i><span>Connecting video…</span>';

    stage.appendChild(remote);
    stage.appendChild(hero);
    stage.appendChild(pip);
    stage.appendChild(nameplate);
    stage.appendChild(reconnect);
    stage.appendChild(vwait);

    var replies = makeEl('div', 'axc-replies');
    [['Can’t talk right now', 'Can’t talk right now'], ['Call you back', 'I’ll call you back'], ['On my way', 'On my way']].forEach(function (pair) {
      var chip = makeEl('button', 'axc-chip');
      chip.type = 'button';
      chip.textContent = pair[0];
      chip.addEventListener('click', function () { sendQuickReply(pair[1]); });
      replies.appendChild(chip);
    });

    var dock = makeEl('footer', 'axc-dock');
    var hint = makeEl('p', 'axc-hint');
    var controls = makeEl('div', 'axc-controls');
    dock.appendChild(hint);
    dock.appendChild(controls);

    layer.appendChild(backdrop);
    layer.appendChild(top);
    layer.appendChild(stage);
    layer.appendChild(replies);
    layer.appendChild(dock);
    document.body.appendChild(layer);

    var mini = makeEl('div', 'axc-mini');
    mini.hidden = true;
    var miniAvatar = makeEl('div', 'axc-mini-avatar');
    var miniMeta = makeEl('div', 'axc-mini-meta');
    var miniName = makeEl('b');
    var miniTime = makeEl('small', '', 'In call');
    miniMeta.appendChild(miniName);
    miniMeta.appendChild(miniTime);
    var miniReturn = makeEl('button', 'axc-mini-btn', ICONS.expand);
    miniReturn.type = 'button';
    miniReturn.setAttribute('aria-label', 'Return to call');
    miniReturn.addEventListener('click', restoreCall);
    var miniEnd = makeEl('button', 'axc-mini-btn end', ICONS.end);
    miniEnd.type = 'button';
    miniEnd.setAttribute('aria-label', 'End call');
    miniEnd.addEventListener('click', endCall);
    mini.appendChild(miniAvatar);
    mini.appendChild(miniMeta);
    mini.appendChild(miniReturn);
    mini.appendChild(miniEnd);
    document.body.appendChild(mini);

    ui = {
      layer: layer, bg: backdrop, stage: stage, primary: stage,
      head: top, top: top, headName: headName, headStatus: headStatus, headTime: headTime,
      time: duration, label: headName, name: nameText,
      avatar: hero, circle: circle, photo: photo, initialsText: initialsText,
      username: username, verified: verified, status: status,
      remote: remote, localWrap: pip, localVideo: localVideo,
      nameplate: nameplate, plateName: plateName, plateState: plateState,
      hint: hint, controls: controls, dock: dock, wave: wave, net: net, reconnect: reconnect,
      vwait: vwait,
      replies: replies, mini: mini, miniAvatar: miniAvatar, miniName: miniName, miniTime: miniTime,
      addBtn: addBtn,
      sideOpen: false
    };
    if (mode === 'incoming') layer.classList.add('axc-incoming-anim');
    ui.miniMeta = miniMeta;
    miniMeta.addEventListener('click', restoreCall);

    var person = (call && call.peer) || {};
    setAvatar(person);
    if (call) {
      var display = person.fullName || person.username || 'ALIX call';
      headName.textContent = display;
      nameText.textContent = display;
      if (person.isVerified || person.is_verified) verified.style.display = '';
    }

    makePipInteractive();
    stage.addEventListener('pointerup', onStageTap);
    if (mode === 'active') armChromeTimer(0);
    return ui;
  }

  function teardownUI() {
    if (chromeTimer) { clearTimeout(chromeTimer); chromeTimer = null; }
    if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
    stopNetworkMonitor();
    stopWaveform();
    var mini = document.querySelector('.axc-mini');
    if (mini) mini.remove();
    if (ui.onFsChange) document.removeEventListener('fullscreenchange', ui.onFsChange);
    var leaving = ui.layer;
    if (leaving) {
      // Ending a call fades the screen out; rebuilding the UI swaps instantly.
      if (!call) {
        leaving.classList.add('axcall-exit');
        setTimeout(function () { if (leaving.parentNode) leaving.remove(); }, 240);
      } else {
        leaving.remove();
      }
    }
    ui = {};
  }

  function setAvatar(person) {
    if (!ui.circle) return;
    person = person || {};
    var url = person.avatarUrl || person.avatar_url || '';
    ui.initialsText.textContent = initials(person.fullName || person.username || '');
    if (url) {
      ui.photo.src = url;
      ui.circle.classList.add('has-photo');
    } else {
      ui.photo.removeAttribute('src');
      ui.circle.classList.remove('has-photo');
    }
    if (ui.bg) {
      var custom = bgChoice || '';
      ui.bg.style.backgroundImage = custom ? 'url("' + custom + '")' : (url ? 'url("' + url + '")' : 'none');
    }
    if (ui.username) {
      ui.username.textContent = person.username ? '@' + person.username : '';
      ui.username.style.display = person.username ? '' : 'none';
    }
    if (ui.miniAvatar) {
      ui.miniAvatar.textContent = initials(person.fullName || person.username || '');
      if (url) {
        var img = ui.miniAvatar.querySelector('img');
        if (!img) { img = document.createElement('img'); img.alt = ''; ui.miniAvatar.appendChild(img); }
        img.src = url;
      }
    }
    if (ui.miniName) ui.miniName.textContent = person.fullName || person.username || 'ALIX call';
  }

  function showAvatar() {
    if (!ui.avatar) return;
    ui.avatar.style.display = 'flex';
    if (ui.remote) ui.remote.style.display = 'none';
    if (ui.localWrap) ui.localWrap.style.display = 'none';
    if (ui.nameplate) ui.nameplate.style.display = 'none';
    ui.stage.classList.remove('has-remote-video');
  }

  function showVideo() {
    if (!ui.avatar) return;
    ui.avatar.style.display = 'none';
    if (ui.remote) {
      ui.remote.style.display = 'block';
      if (ui.remote.srcObject) {
        var p = ui.remote.play();
        if (p && p.catch) p.catch(function () { armAudioUnlock(); });
      }
    }
    ui.stage.classList.add('has-remote-video');
    if (ui.localWrap && localStream && localStream.getVideoTracks().length && !cameraOff) {
      ui.localWrap.style.display = 'block';
    }
    if (ui.nameplate) ui.nameplate.style.display = 'flex';
    updateNameplate();
    startWaveform();
  }

  function showWaiting() {
    if (!ui.avatar) return;
    ui.avatar.style.display = 'flex';
    if (ui.remote) ui.remote.style.display = 'none';
    var hasCamera = localStream && localStream.getVideoTracks().length && !cameraOff;
    if (ui.localWrap) ui.localWrap.style.display = hasCamera ? 'block' : 'none';
    if (ui.nameplate) ui.nameplate.style.display = 'none';
    ui.stage.classList.remove('has-remote-video');
    if (call && call.callType === 'video') setVideoWaiting(true);
  }

  function setVideoWaiting(on) {
    if (!ui || !ui.vwait) return;
    ui.vwait.hidden = !on;
  }

  function setStatus(text) {
    if (ui.status) ui.status.textContent = text || '';
    if (ui.headStatus) ui.headStatus.textContent = text || '';
  }

  function setHint(text) {
    if (!ui.hint) return;
    ui.hint.textContent = text || '';
    ui.hint.style.display = text ? 'block' : 'none';
  }

  function updateNameplate() {
    if (!ui.plateName) return;
    var peer = (call && call.peer) || {};
    ui.plateName.textContent = peer.fullName || peer.username || 'Guest';
    if (ui.plateState) {
      ui.plateState.className = 'state' + (muted ? ' off' : '');
      ui.plateState.innerHTML = muted ? ICONS.micOff : ICONS.mic;
    }
  }

  function setMode(mode) {
    if (!ui.layer) return;
    ui.layer.dataset.mode = mode;
    ui.layer.dataset.type = call && call.callType === 'video' ? 'video' : 'voice';
    if (mode === 'active') {
      if (!callWasActive) {
        callWasActive = true;
        if (window.AlixSound) window.AlixSound.play('callConnect');
      }
      ui.layer.classList.remove('axc-chrome-hidden');
      armChromeTimer(0);
    } else {
      if (chromeTimer) { clearTimeout(chromeTimer); chromeTimer = null; }
      ui.layer.classList.remove('axc-chrome-hidden');
    }
    renderPeople();
  }

  function renderPeople() {
    if (!ui.peopleList) return;
    var list = (call && call.participants) || [];
    var selfId = me && me.id;
    ui.peopleList.innerHTML = '';
    list.forEach(function (p) {
      var person = p.user || {};
      var isSelf = selfId && p.userId === selfId;
      var row = makeEl('div', 'axc-sheet-row');
      var av = makeEl('span', 'ico');
      if (person.avatarUrl) {
        var img = document.createElement('img');
        img.src = person.avatarUrl;
        img.alt = '';
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:12px';
        av.appendChild(img);
      } else {
        av.textContent = initials(person.fullName || person.username || '?');
      }
      var meta = makeEl('span', 'meta');
      var strong = makeEl('b');
      strong.textContent = isSelf ? 'You' : person.fullName || person.username || 'Guest';
      var small = makeEl('small');
      small.textContent = p.status === 'joined' ? 'In call' : p.status === 'invited' ? 'Ringing' : p.status === 'declined' ? 'Declined' : p.status === 'left' ? 'Left' : 'In call';
      meta.appendChild(strong);
      meta.appendChild(small);
      row.appendChild(av);
      row.appendChild(meta);
      if (isSelf && muted) {
        var mic = makeEl('span', 'ico', ICONS.micOff);
        mic.style.background = 'rgba(229,72,77,.12)';
        mic.style.color = '#c93a3f';
        row.appendChild(mic);
      }
      ui.peopleList.appendChild(row);
    });
  }

  function openSheet(title, build) {
    if (!ui.layer) return Promise.resolve(null);
    var existing = ui.layer.querySelector('.axc-sheet');
    if (existing) existing.remove();
    var sheet = makeEl('div', 'axc-sheet');
    var panel = makeEl('div', 'axc-sheet-panel');
    var head = makeEl('div', 'axc-sheet-head');
    var h = makeEl('h3');
    h.textContent = title;
    var close = makeEl('button', 'axc-sheet-close', '&times;');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', function () { sheet.remove(); });
    head.appendChild(h);
    head.appendChild(close);
    panel.appendChild(head);
    var body = makeEl('div');
    panel.appendChild(body);
    sheet.appendChild(panel);
    sheet.addEventListener('click', function (ev) { if (ev.target === sheet) sheet.remove(); });
    ui.layer.appendChild(sheet);
    if (build) build(body, sheet);
    return sheet;
  }

  function sheetRow(icon, title, subtitle, onClick, on) {
    var row = makeEl('button', 'axc-sheet-row' + (on ? ' on' : ''));
    row.type = 'button';
    var ico = makeEl('span', 'ico', icon);
    var meta = makeEl('span', 'meta');
    var b = makeEl('b');
    b.textContent = title;
    meta.appendChild(b);
    if (subtitle) {
      var small = makeEl('small');
      small.textContent = subtitle;
      meta.appendChild(small);
    }
    row.appendChild(ico);
    row.appendChild(meta);
    if (on) {
      var check = makeEl('span', 'ico');
      check.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m5 12 4.5 4.5L19 7"/></svg>';
      check.style.background = 'rgba(11,143,118,.12)';
      check.style.color = '#0b8f76';
      row.appendChild(check);
    }
    if (onClick) row.addEventListener('click', onClick);
    return row;
  }

  function openPeopleSheet() {
    openSheet('People', function (body) {
      var list = makeEl('div', 'axc-sheet-list');
      body.appendChild(list);
      ui.peopleList = list;
      renderPeople();
      var addWrap = makeEl('div');
      body.appendChild(addWrap);
      loadInvitable(addWrap);
    });
  }

  function openInviteSheet() {
    openSheet('Add people', function (body) {
      var wrap = makeEl('div');
      body.appendChild(wrap);
      loadInvitable(wrap, 'Everyone in this conversation is already in the call.');
    });
  }

  function loadInvitable(container, emptyText) {
    if (!call) return;
    var detail = call.conversationId
      ? api('/api/conversations/' + call.conversationId).catch(function () { return null; })
      : Promise.resolve(null);
    Promise.all([detail, api('/api/conversations').catch(function () { return null; })]).then(function (results) {
      if (!call || !container.parentNode) return;
      var people = [];
      var seen = {};
      function add(person) {
        if (!person || !person.id || seen[person.id]) return;
        if (me && person.id === me.id) return;
        seen[person.id] = true;
        people.push(person);
      }
      var data = results[0];
      ((data && data.conversation && data.conversation.participants) || []).forEach(add);
      ((results[1] && results[1].items) || []).forEach(function (item) {
        (item.participants || []).forEach(add);
      });
      var inCall = {};
      (call.participants || []).forEach(function (p) { inCall[p.userId] = true; });
      var eligible = people.filter(function (m) { return !inCall[m.id]; });
      if (!eligible.length) {
        if (emptyText) {
          var empty = makeEl('p', 'axc-sheet-empty');
          empty.textContent = emptyText;
          container.appendChild(empty);
        }
        return;
      }
      var title = makeEl('div', 'axc-sheet-section-title');
      title.textContent = 'Add to call';
      container.appendChild(title);
      var list = makeEl('div', 'axc-sheet-list');
      container.appendChild(list);
      eligible.forEach(function (person) {
        var row = makeEl('button', 'axc-sheet-row');
        row.type = 'button';
        var av = makeEl('span', 'ico');
        if (person.avatarUrl) {
          var img = document.createElement('img');
          img.src = person.avatarUrl;
          img.alt = '';
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:12px';
          av.appendChild(img);
        } else {
          av.textContent = initials(person.fullName || person.username || '?');
        }
        var meta = makeEl('span', 'meta');
        var b = makeEl('b');
        b.textContent = person.fullName || person.username || 'Guest';
        var small = makeEl('small');
        small.textContent = person.username ? '@' + person.username : 'Add to this call';
        meta.appendChild(b);
        meta.appendChild(small);
        var add = makeEl('span', 'ico axc-add-ico', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>');
        row.appendChild(av);
        row.appendChild(meta);
        row.appendChild(add);
        row.addEventListener('click', function () { invitePerson(person, row); });
        list.appendChild(row);
      });
    }).catch(function () {});
  }

  function invitePerson(person, row) {
    if (!call || !person || !person.id) return;
    row.disabled = true;
    row.classList.add('is-busy');
    api('/api/calls/' + call.id + '/invite', { body: { participantIds: [person.id] } })
      .then(function (res) {
        if (res && res.call) call.participants = res.call.participants || call.participants;
        renderPeople();
        renderLiveControls();
        toast('Added ' + (person.fullName || person.username || 'them') + ' to the call');
        row.remove();
      })
      .catch(function (err) {
        row.disabled = false;
        row.classList.remove('is-busy');
        toast((err && err.message) || 'Could not add to the call');
      });
  }

  function toggleSidebar() {
    openPeopleSheet();
  }

  function toggleSpeaker() {
    speakerMuted = !speakerMuted;
    if (ui.remote) ui.remote.muted = speakerMuted;
    if (ui.localVideo) ui.localVideo.muted = true;
    try {
      if (window.AlixApp && window.AlixApp.setSpeakerphone) window.AlixApp.setSpeakerphone(!speakerMuted);
    } catch (e) {}
    renderLiveControls();
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        if (ui.layer && ui.layer.requestFullscreen) ui.layer.requestFullscreen();
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    } catch (e) {}
  }

  function openMenu() {
    openSheet('Call options', function (body) {
      var list = makeEl('div', 'axc-sheet-list');
      list.appendChild(sheetRow(ICONS.users, 'People', (call && call.participants || []).length + ' in this call', function () { var s = ui.layer.querySelector('.axc-sheet'); if (s) s.remove(); openPeopleSheet(); }));
      list.appendChild(sheetRow(ICONS.speaker, 'Audio output', 'Speaker, earpiece or Bluetooth', function () { var s = ui.layer.querySelector('.axc-sheet'); if (s) s.remove(); openAudioSheet(); }));
      list.appendChild(sheetRow(ICONS.image, 'Call background', 'Personalise your call screen', function () { var s = ui.layer.querySelector('.axc-sheet'); if (s) s.remove(); openBgPicker(); }));
      list.appendChild(sheetRow(ICONS.expand, 'Full screen', document.fullscreenElement ? 'Exit full screen' : 'Use the whole display', function () { toggleFullscreen(); }));
      list.appendChild(sheetRow(ICONS.minimize, 'Minimise call', 'Keep talking while you use ALIX', function () { minimizeCall(); }));
      body.appendChild(list);
    });
  }

  function openAudioSheet() {
    openSheet('Audio output', function (body) {
      var list = makeEl('div', 'axc-sheet-list');
      body.appendChild(list);
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
        list.appendChild(sheetRow(ICONS.speaker, 'Speaker', 'Output selection is not available here', null, !speakerMuted));
        return;
      }
      navigator.mediaDevices.enumerateDevices().then(function (devices) {
        var outputs = devices.filter(function (d) { return d.kind === 'audiooutput'; });
        var add = function (label, deviceId, active) {
          list.appendChild(sheetRow(ICONS.speaker, label, active ? 'Selected' : 'Tap to use', function () {
            setAudioOutput(deviceId);
            speakerMuted = false;
            if (ui.remote) ui.remote.muted = false;
            var s = ui.layer.querySelector('.axc-sheet');
            if (s) s.remove();
            renderLiveControls();
          }, active));
        };
        add('Speaker', 'default', true);
        outputs.forEach(function (d) {
          if (!d.deviceId || d.deviceId === 'default' || d.deviceId === 'communications') return;
          add(d.label || 'Audio device', d.deviceId, false);
        });
        if (outputs.length === 0) {
          list.appendChild(sheetRow(ICONS.speaker, 'System default', 'Use your phone’s audio route', function () { setAudioOutput('default'); }, false));
        }
      }).catch(function () {
        list.appendChild(sheetRow(ICONS.speaker, 'System default', 'Use your phone’s audio route', function () { setAudioOutput('default'); }, true));
      });
    });
  }

  function setAudioOutput(deviceId) {
    [ui.remote, ui.localVideo].forEach(function (video) {
      if (!video || typeof video.setSinkId !== 'function') return;
      video.setSinkId(deviceId).catch(function () {});
    });
    try {
      if (window.AlixApp && window.AlixApp.setSpeakerphone) {
        window.AlixApp.setSpeakerphone(deviceId === 'default' || deviceId === 'speaker');
      }
    } catch (e) {}
    if (deviceId !== 'default') toast('Audio output switched');
  }

  function button(icon, label, extra, onClick) {
    var btn = makeEl('button', 'axc-ctl' + (extra ? ' ' + extra : ''));
    btn.type = 'button';
    btn.setAttribute('aria-label', label);
    btn.title = label;
    var ring = makeEl('span', 'ring', icon);
    var txt = makeEl('span', 'lbl');
    txt.textContent = label;
    btn.appendChild(ring);
    btn.appendChild(txt);
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  function applyBg(url) {
    bgChoice = url || '';
    try { localStorage.setItem(BG_KEY, url ? url : 'none'); } catch (e) {}
    if (ui.bg) ui.bg.style.backgroundImage = url ? 'url("' + url + '")' : 'none';
    var sheet = ui.layer && ui.layer.querySelector('.axc-sheet');
    if (sheet) sheet.remove();
  }

  function openBgPicker() {
    openSheet('Call background', function (body) {
      var grid = makeEl('div', 'axc-bg-grid');
      var tile = function (label, thumb, value, isNone) {
        var btn = makeEl('button', 'axc-bg-tile' + (isNone ? ' none' : '') + (bgChoice === value ? ' on' : ''));
        btn.type = 'button';
        btn.setAttribute('aria-label', label);
        if (!isNone) {
          var img = document.createElement('img');
          img.loading = 'lazy';
          img.src = thumb;
          img.alt = '';
          btn.appendChild(img);
        }
        var cap = makeEl('b');
        cap.textContent = label;
        btn.appendChild(cap);
        btn.addEventListener('click', function () { applyBg(value); });
        return btn;
      };
      grid.appendChild(tile('None', '', '', true));
      NATURE_BGS.forEach(function (item) {
        grid.appendChild(tile(item.label, bgThumb(item.id), bgFull(item.id), false));
      });
      body.appendChild(grid);
    });
  }

  function sendQuickReply(text) {
    if (!call) return;
    var conv = call.conversationId;
    var done = function () { declineCall(true); toast('Reply sent'); };
    if (!conv) { done(); return; }
    api('/api/conversations/' + conv + '/messages', { body: { body: text, clientId: 'call-' + call.id + '-' + Date.now() } })
      .then(done)
      .catch(function () { declineCall(true); toast('Declined'); });
  }

  function armChromeTimer(delay) {
    if (chromeTimer) clearTimeout(chromeTimer);
    if (!ui.layer || ui.layer.dataset.mode !== 'active') return;
    chromeTimer = setTimeout(function () {
      if (!ui.layer || !call || call.status === 'ringing' || document.visibilityState !== 'visible') return;
      if (ui.layer.querySelector('.axc-sheet')) return;
      ui.layer.classList.add('axc-chrome-hidden');
    }, delay === 0 ? 4200 : delay);
  }

  function toggleChrome() {
    if (!ui.layer || ui.layer.dataset.mode !== 'active') return;
    if (ui.layer.classList.contains('axc-chrome-hidden')) {
      ui.layer.classList.remove('axc-chrome-hidden');
      armChromeTimer(0);
    } else {
      ui.layer.classList.add('axc-chrome-hidden');
      if (chromeTimer) clearTimeout(chromeTimer);
    }
  }

  function onStageTap(ev) {
    if (ev.target.closest('.axc-pip,button,.axc-sheet,.axc-replies')) return;
    var now = Date.now();
    if (now - lastTapAt < 300) {
      lastTapAt = 0;
      if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
      if (call && call.callType === 'video' && !sharingScreen) toggleFacing();
      return;
    }
    lastTapAt = now;
    if (tapTimer) clearTimeout(tapTimer);
    tapTimer = setTimeout(function () { tapTimer = null; toggleChrome(); }, 270);
  }

  function makePipInteractive() {
    var pip = ui.localWrap;
    var stage = ui.stage;
    if (!pip || !stage) return;
    var drag = null;
    var resize = null;

    function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

    pip.addEventListener('pointerdown', function (ev) {
      if (ev.target === pip.querySelector('.axc-pip-resize')) return;
      if (ev.button != null && ev.button !== 0) return;
      var rect = pip.getBoundingClientRect();
      var host = stage.getBoundingClientRect();
      drag = { id: ev.pointerId, dx: ev.clientX - rect.left, dy: ev.clientY - rect.top, host: host };
      pip.classList.add('dragging');
      try { pip.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    pip.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var w = pip.offsetWidth, h = pip.offsetHeight;
      var left = clamp(ev.clientX - drag.dx - drag.host.left, 8, drag.host.width - w - 8);
      var top = clamp(ev.clientY - drag.dy - drag.host.top, 8, drag.host.height - h - 8);
      pip.style.left = left + 'px';
      pip.style.top = top + 'px';
      pip.style.right = 'auto';
    });
    function endDrag(ev) {
      if (!drag || (ev && ev.pointerId !== drag.id)) return;
      drag = null;
      pip.classList.remove('dragging');
    }
    pip.addEventListener('pointerup', endDrag);
    pip.addEventListener('pointercancel', endDrag);

    var handle = pip.querySelector('.axc-pip-resize');
    if (handle) {
      handle.addEventListener('pointerdown', function (ev) {
        var rect = pip.getBoundingClientRect();
        var host = stage.getBoundingClientRect();
        resize = { id: ev.pointerId, startX: ev.clientX, startY: ev.clientY, w: rect.width, left: rect.left - host.left, top: rect.top - host.top, host: host };
        try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
        ev.stopPropagation();
      });
      handle.addEventListener('pointermove', function (ev) {
        if (!resize || ev.pointerId !== resize.id) return;
        var maxW = Math.min(240, resize.host.width - resize.left - 8);
        var w = clamp(resize.w + (ev.clientX - resize.startX), 88, maxW);
        pip.style.width = w + 'px';
        pip.style.height = (w * 4 / 3) + 'px';
        pip.style.aspectRatio = 'auto';
        pip.style.right = 'auto';
      });
      var endResize = function (ev) {
        if (!resize || (ev && ev.pointerId !== resize.id)) return;
        resize = null;
      };
      handle.addEventListener('pointerup', endResize);
      handle.addEventListener('pointercancel', endResize);
    }
  }

  function setNetwork(quality) {
    if (!ui.net) return;
    var q = Math.max(1, Math.min(4, quality || 4));
    ui.net.className = 'axc-net q' + q;
    ui.net.title = 'Connection: ' + (q >= 4 ? 'excellent' : q === 3 ? 'good' : q === 2 ? 'fair' : 'poor');
    ui.net.setAttribute('aria-label', 'Connection quality: ' + (q >= 4 ? 'excellent' : q === 3 ? 'good' : q === 2 ? 'fair' : 'poor'));
  }

  function refreshConnection() {
    if (!ui.reconnect) return;
    var bad = null;
    [pcPub, pcSub].forEach(function (pc) {
      if (!pc) return;
      if (pc.connectionState === 'failed') bad = 'failed';
      else if (pc.connectionState === 'disconnected' && !bad) bad = 'disconnected';
    });
    if (call && call.status !== 'ringing' && bad) {
      ui.reconnect.hidden = false;
      var label = ui.reconnect.querySelector('span');
      if (label) label.textContent = bad === 'failed' ? 'Reconnecting the call…' : 'Keeping you connected…';
    } else {
      ui.reconnect.hidden = true;
    }
  }

  function startNetworkMonitor() {
    stopNetworkMonitor();
    setNetwork(4);
    refreshConnection();
    netTimer = setInterval(function () {
      refreshConnection();
      var pc = pcPub || pcSub;
      if (!pc || !pc.getStats) return;
      pc.getStats(null).then(function (stats) {
        var rtt = null, lost = 0, recv = 0;
        stats.forEach(function (r) {
          if (r.type === 'candidate-pair' && r.state === 'succeeded' && typeof r.currentRoundTripTime === 'number') rtt = r.currentRoundTripTime * 1000;
          if ((r.type === 'remote-inbound-rtp' || r.type === 'inbound-rtp') && typeof r.packetsLost === 'number') {
            lost += r.packetsLost;
            recv += r.packetsReceived || 0;
          }
        });
        var q = 4;
        if (rtt != null) {
          if (rtt > 350) q = 1;
          else if (rtt > 200) q = 2;
          else if (rtt > 120) q = 3;
        }
        if (lost > 0 && recv > 0) {
          var ratio = lost / (lost + recv);
          if (ratio > 0.08) q = 1;
          else if (ratio > 0.03) q = Math.min(q, 2);
        }
        var selected = null;
        var candidates = {};
        stats.forEach(function (r) {
          if (r.type === 'local-candidate' || r.type === 'remote-candidate') candidates[r.id] = r;
          if (r.type === 'candidate-pair' && r.selected && r.state === 'succeeded') selected = r;
        });
        var localType = selected && candidates[selected.localCandidateId]
          ? candidates[selected.localCandidateId].candidateType : null;
        var remoteType = selected && candidates[selected.remoteCandidateId]
          ? candidates[selected.remoteCandidateId].candidateType : null;
        lastNet = {
          rtt: rtt == null ? null : Math.round(rtt),
          lost: lost,
          received: recv,
          localCandidate: localType,
          remoteCandidate: remoteType,
        };
        setNetwork(q);
        adaptVideo(q);
      }).catch(function () {});
    }, 2500);
  }

  // Keep the uplink inside the TURN allocation and keep weak links usable:
  // drop bitrate/resolution/framerate a step at a time instead of letting the
  // encoder starve and the picture freeze. Only the sender is touched, so the
  // local preview stays sharp. Screen shares are left alone so text stays
  // readable.
  function adaptVideo(q) {
    if (!call || call.callType !== 'video' || sharingScreen) return;
    var level = q >= 4 ? 'high' : q === 3 ? 'medium' : 'low';
    if (level === mediaQuality) return;
    var caps = level === 'high'
      ? { bitrate: 2500000, scale: 1, fps: 30 }
      : level === 'medium'
        ? { bitrate: 900000, scale: 1.5, fps: 24 }
        : { bitrate: 300000, scale: 2, fps: 15 };
    var sender = pubTransceivers.video && pubTransceivers.video.sender;
    if (!sender || !sender.getParameters || !sender.setParameters) return;
    try {
      var params = sender.getParameters();
      if (!params.encodings || !params.encodings.length) params.encodings = [{}];
      params.encodings[0].maxBitrate = caps.bitrate;
      params.encodings[0].scaleResolutionDownBy = caps.scale;
      params.encodings[0].maxFramerate = caps.fps;
      var result = sender.setParameters(params);
      if (result && result.catch) result.catch(function () {});
      mediaQuality = level;
      dbg('video-quality', level);
    } catch (e) { /* older browser: keep the default encoder */ }
  }

  function stopNetworkMonitor() {
    if (netTimer) clearInterval(netTimer);
    netTimer = null;
  }

  function startWaveform() {
    stopWaveform();
    if (!ui.wave) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { ui.wave.classList.add('is-animated'); return; }
      waveCtx = new Ctx();
      var add = function (stream) {
        if (!stream) return;
        try {
          var src = waveCtx.createMediaStreamSource(stream);
          var analyser = waveCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          waveAnalysers.push(analyser);
        } catch (e) {}
      };
      add(localStream);
      add(remoteStream);
      if (!waveAnalysers.length) { ui.wave.classList.add('is-animated'); return; }
      var data = new Uint8Array(128);
      waveTimer = setInterval(function () {
        if (!ui.wave) return;
        var bars = ui.wave.querySelectorAll('i');
        var energy = 0;
        waveAnalysers.forEach(function (analyser) {
          analyser.getByteFrequencyData(data);
          var sum = 0;
          for (var i = 0; i < data.length; i += 1) sum += data[i];
          energy = Math.max(energy, sum / data.length);
        });
        var level = Math.min(1, energy / 90);
        for (var b = 0; b < bars.length; b += 1) {
          var factor = 0.18 + level * (0.45 + Math.random() * 0.55);
          bars[b].style.transform = 'scaleY(' + factor.toFixed(2) + ')';
        }
      }, 140);
    } catch (e) {
      if (ui.wave) ui.wave.classList.add('is-animated');
    }
  }

  function stopWaveform() {
    if (waveTimer) clearInterval(waveTimer);
    waveTimer = null;
    waveAnalysers = [];
    if (waveCtx) {
      try { waveCtx.close(); } catch (e) {}
      waveCtx = null;
    }
    if (ui.wave) ui.wave.classList.remove('is-animated');
  }

  function startTimer() {
    stopTimer();
    startedAt = Date.now();
    startNetworkMonitor();
    startWaveform();
    timer = setInterval(function () {
      var secs = Math.floor((Date.now() - startedAt) / 1000);
      var text = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
      if (ui.time) ui.time.textContent = text;
      if (ui.headTime) ui.headTime.textContent = '· ' + text;
      if (ui.miniTime) ui.miniTime.textContent = text;
    }, 1000);
    if (ui.time) ui.time.textContent = '00:00';
    if (ui.headTime) ui.headTime.textContent = '· 00:00';
    if (ui.miniTime) ui.miniTime.textContent = 'In call';
  }

  function stopTimer() {
    if (timer) clearInterval(timer);
    timer = null;
    stopNetworkMonitor();
  }

  function minimizeCall() {
    if (!ui.layer || !call || call.status === 'ringing') return;
    try {
      if (call.callType === 'video' && ui.remote && ui.remote.requestPictureInPicture && document.pictureInPictureEnabled && !document.pictureInPictureElement) {
        ui.remote.requestPictureInPicture().catch(function () {});
      }
    } catch (e) {}
    ui.layer.classList.add('axcall-minimized');
    if (ui.mini) ui.mini.hidden = false;
    if (chromeTimer) { clearTimeout(chromeTimer); chromeTimer = null; }
  }

  function restoreCall() {
    if (!ui.layer) return;
    ui.layer.classList.remove('axcall-minimized');
    if (ui.mini) ui.mini.hidden = true;
    try {
      if (document.pictureInPictureElement && document.exitPictureInPicture) document.exitPictureInPicture().catch(function () {});
    } catch (e) {}
    armChromeTimer(0);
  }

  function gracefulEnd(message) {
    if (!call || callEnding) return;
    callEnding = true;
    setCallState('ending', message || 'remote');
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
    stopTone();
    setStatus('Call ended');
    if (ui.layer) ui.layer.classList.add('axcall-ending');
    setTimeout(function () {
      cleanup('ended');
      callEnding = false;
    }, 520);
  }

  function endCall() {
    if (callEnding || !call) return;
    callEnding = true;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    if (ui.controls) {
      var btn = ui.controls.querySelector('.axc-ctl.danger');
      if (btn) { btn.disabled = true; btn.setAttribute('aria-disabled', 'true'); }
    }
    hangUp('ended');
    setTimeout(function () { callEnding = false; }, 1200);
  }

  function renderLiveControls() {
    if (!ui.controls || !call) return;
    ui.controls.innerHTML = '';
    var video = call.callType === 'video';
    var active = call.status === 'active';
    var many = (call.participants || []).length > 2;

    ui.controls.appendChild(button(muted ? ICONS.micOff : ICONS.mic, muted ? 'Unmute' : 'Mute', muted ? 'off' : '', toggleMute));

    if (video) {
      ui.controls.appendChild(button(cameraOff ? ICONS.camOff : ICONS.cam, cameraOff ? 'Camera on' : 'Camera off', cameraOff ? 'off' : '', toggleCamera));
      ui.controls.appendChild(button(ICONS.flip, 'Flip', '', toggleFacing));
      if (active && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        ui.controls.appendChild(button(ICONS.share, sharingScreen ? 'Stop' : 'Share', sharingScreen ? 'on' : '', toggleShare));
      }
    } else {
      ui.controls.appendChild(button(speakerMuted ? ICONS.speakerOff : ICONS.speaker, speakerMuted ? 'Sound on' : 'Speaker', speakerMuted ? 'off' : '', toggleSpeaker));
      ui.controls.appendChild(button(ICONS.bluetooth, 'Audio', '', openAudioSheet));
    }

    if (many) {
      ui.controls.appendChild(button(ICONS.users, 'People', '', toggleSidebar));
    } else {
      ui.controls.appendChild(button(ICONS.users, 'People', '', openPeopleSheet));
    }

    ui.controls.appendChild(button(ICONS.hangup, active ? 'End call' : 'Cancel', 'danger', endCall));

    if (ui.addBtn) {
      ui.addBtn.style.display = (call.status === 'ringing' || !call.conversationId) ? 'none' : '';
    }
    if (ui.localVideo) ui.localVideo.style.transform = sharingScreen ? 'none' : 'scaleX(-1)';
    updateNameplate();
  }

  function renderIncomingControls() {
    if (!ui.controls || !call) return;
    ui.controls.innerHTML = '';
    var video = call.callType === 'video';
    ui.controls.appendChild(button(ICONS.end, 'Decline', 'decline', function () { declineCall(); }));
    ui.controls.appendChild(button(video ? ICONS.cam : ICONS.phone, 'Answer', 'accept', function () { answerCall(); }));
  }

  /* ---------------------------------------------------------------- */
  /* call state sync (server is the source of truth)                  */
  /* ---------------------------------------------------------------- */

  function startStateSync() {
    stopStateSync();
    if (!call) return;
    // Poll fast while the call is still being set up so the second person
    // appears almost immediately, then back off once audio is flowing.
    (function tick() {
      syncCallState();
      var settled = call && call.status === 'active' && remoteStream && remoteStream.getAudioTracks().length;
      statePoll = setTimeout(tick, settled ? 2500 : 600);
    })();
  }
  function stopStateSync() {
    if (statePoll) clearTimeout(statePoll);
    statePoll = null;
  }

  // Mobile networks drop and return constantly. Reconnect on the way back
  // instead of waiting for the watchdog, and never alarm the user while the
  // radio is off.
  window.addEventListener('online', function () {
    if (!call) return;
    setStatus(call.callType === 'video' ? 'Connected' : 'Connected');
    if (call.status === 'ringing') return;
    try { scheduleRepublish(); } catch (e) {}
    if (!resetBusy && resetCount < 6) {
      resetCount += 1;
      restartSubscriber();
    }
  });
  window.addEventListener('offline', function () {
    if (!call) return;
    setStatus('Waiting for network…');
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || !call) return;
    if (call.status === 'ringing') return;
    if (pcSub) serial(function () { return syncSubscriptions(); });
    if (remoteStream && remoteStream.getAudioTracks().length && ui && ui.remote) {
      ui.remote.muted = false;
      var p = ui.remote.play();
      if (p && p.catch) p.catch(function () { armAudioUnlock(); });
    }
  });

  function syncCallState() {
    if (!call) { stopStateSync(); return; }
    var id = call.id;
    api('/api/calls/' + id).then(function (data) {
      if (!call || call.id !== id || !data || !data.call) return;
      var server = data.call;
      call.participants = server.participants || [];
      lastServerCall = { at: Date.now(), call: server };
      if (server.tracks && server.tracks.length) seedTracks(server);
      if (server.status === 'ended') {
        if (call.status !== 'ended' && !callEnding) {
          call.status = 'ended';
          gracefulEnd('Call ended');
        }
        return;
      }
      var others = (server.participants || []).filter(function (p) { return !me || p.userId !== me.id; });
      var peerJoined = others.some(function (p) { return p.status === 'joined'; });
      var peerPublished = (server.tracks || []).some(function (t) { return !me || t.userId !== me.id; });

      // A new participant publishing mid-call is rebuilt as one clean
      // subscribe session. Incremental renegotiation could leave an existing
      // participant's tracks stranded, which looked like people being dropped.
      var remoteUsers = (server.tracks || [])
        .filter(function (t) { return !me || t.userId !== me.id; })
        .map(function (t) { return t.userId; })
        .sort();
      var newPeer = lastRemoteUsers !== null && lastRemoteUsers.length > 0 && remoteUsers.some(function (uid) {
        return lastRemoteUsers.indexOf(uid) === -1;
      });
      if (lastRemoteUsers === null || remoteUsers.join('|') !== lastRemoteUsers.join('|')) {
        lastRemoteUsers = remoteUsers;
        if (newPeer && call.status !== 'ringing' && pcSub) restartSubscriber();
      }

      // Sending side self-heal: if our uplink dies the other person hears
      // nothing while we still look "connected". Rebuild the publish session.
      if (call.status !== 'ringing' && pcPub) {
        var pubState = pcPub.connectionState;
        if (pubState === 'failed' || pubState === 'closed') {
          scheduleRepublish();
        } else if (pubState === 'disconnected') {
          if (!pubDownAt) pubDownAt = Date.now();
          else if (Date.now() - pubDownAt > 5000) scheduleRepublish();
        } else if (pubState === 'connected') {
          pubDownAt = 0;
          if (!republishBusy) republishCount = 0;
        }
      }
      // Receiving side: a failed transport never recovers on its own, but a
      // fast retry storm made the joining side look like it kept "reconnecting"
      // while the other one was already live. Rebuild with a grace period.
      if (pcSub && pcSub.connectionState === 'failed' && !resetBusy && resetCount < 6) {
        if (!resetAt) resetAt = Date.now();
        if (Date.now() - resetAt > 6000) {
          resetCount += 1;
          resetSubscriber();
        }
      }

      // The callee may have accepted from the Android notification before the
      // answer POST reached the server (or before this WebView loaded). Move
      // from ringing to the live call instead of ringing forever.
      var mine = (server.participants || []).find(function (p) { return me && p.userId === me.id; });
      if (call.role === 'callee' && (call.status === 'ringing' || call.status === 'answering') &&
          (server.status === 'active' || server.status === 'ended' || (mine && mine.status === 'joined'))) {
        if (server.status !== 'ended') {
          clearTimeout(ringTimer);
          stopTone();
          call.status = 'active';
          setCallState('connecting', 'callee-accepted');
          setMode('active');
          renderLiveControls();
          if (ui.remote && remoteStream) {
            ui.remote.muted = false;
            ui.remote.volume = 1;
            try {
              var preJoin = ui.remote.play();
              if (preJoin && preJoin.catch) preJoin.catch(function () { armAudioUnlock(); });
            } catch (e) { armAudioUnlock(); }
          }
          call.mediaPromise = call.mediaPromise || getMedia(call.callType);
          connectMedia(call.mediaPromise).catch(function () {});
        }
      }

      // The caller learns the answer here even when the socket is down.
      if (call.role === 'caller' && call.status === 'ringing' && (server.status === 'active' || peerJoined)) {
        call.status = 'accepted';
        stopTone();
        setStatus(call.callType === 'video' ? 'Connecting video…' : 'Connecting…');
        connectMedia();
      }

      // Never count time before the other side actually joined.
      if (call.status === 'active' && peerJoined && !timer) startTimer();
      // Keep subscribing until the peer's audio actually arrives. The call
      // timer is not a reliable signal here: it starts as soon as the other
      // person joins, which can be before their tracks exist.
      // A subscribed track can still be silent: if the publisher rebuilt its
      // session the old subscription stays "live" but never delivers audio.
      // Treat a muted or ended remote audio track as missing so the watchdog
      // rebuilds the receive side instead of leaving one person unable to hear.
      var audioTracks = remoteStream ? remoteStream.getAudioTracks() : [];
      var hasRemoteAudio = audioTracks.some(function (t) {
        return !t.muted && t.readyState === 'live';
      });
      if (call.status !== 'ringing' && pcSub && !hasRemoteAudio) {
        serial(function () { return syncSubscriptions(); });
        if (!resetAt) resetAt = Date.now();
        // Wait for the peer to publish before judging the subscriber stale; the
        // first rebuild gets 9s, later ones 14s. This keeps the side that is
        // still joining from tearing down a session the other side just filled.
        var grace = resetCount === 0 ? 9000 : 14000;
        var stale = pcSub.connectionState === 'failed' || pcSub.connectionState === 'disconnected';
        if (Date.now() - resetAt > grace && !resetBusy && resetCount < 6 && (peerPublished || stale)) {
          resetCount += 1;
          resetSubscriber();
        }
      } else if (hasRemoteAudio) {
        resetAt = 0;
        resetCount = 0;
      }
    }).catch(function () {});
  }

  /* ---------------------------------------------------------------- */
  /* presence socket (rings + call state)                             */
  /* ---------------------------------------------------------------- */

  var realtimeUnsub = null;
  function connectSocket() {
    if (realtimeDead) return;
    // Use the app-wide realtime manager when present. Opening a second socket
    // for calls duplicated the connection and doubled reconnect attempts.
    if (window.AlixRealtime && typeof window.AlixRealtime.subscribe === 'function') {
      if (realtimeUnsub) return;
      realtimeUnsub = window.AlixRealtime.subscribe(function (data) {
        if (data && data.type === 'call') handleCallEvent(data);
      });
      socket = null;
      return;
    }
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
    var scheme = location.protocol === 'https:' ? 'wss://' : 'ws://';
    try {
      socket = new WebSocket(scheme + location.host + '/api/realtime');
    } catch (err) {
      return;
    }
    socket.addEventListener('open', function () { socketRetry = 0; });
    socket.addEventListener('message', function (event) {
      var data;
      try { data = JSON.parse(event.data); } catch (err) { return; }
      if (data && data.type === 'call') handleCallEvent(data);
    });
    socket.addEventListener('close', function () {
      socketRetry += 1;
      if (socketRetry > 2) { realtimeDead = true; socket = null; return; }
      setTimeout(connectSocket, socketRetry * 4000);
    });
    socket.addEventListener('error', function () { try { socket.close(); } catch (e) {} });
  }
  function realtimeOpen() {
    if (window.AlixRealtime && typeof window.AlixRealtime.isOpen === 'function') return window.AlixRealtime.isOpen();
    return !!(socket && socket.readyState === 1);
  }
  function ensureRealtime() {
    if (window.AlixRealtime && typeof window.AlixRealtime.reconnect === 'function') {
      if (!window.AlixRealtime.isOpen()) window.AlixRealtime.reconnect();
      return;
    }
    connectSocket();
  }

  function handleCallEvent(event) {
    if (event.event === 'incoming' && !me) {
      // Socket opened before the session resolved (fast sign-in): retry shortly.
      loadSession().then(function (user) {
        me = user;
        if (me) handleCallEvent(event);
      });
      return;
    }

    if (event.event === 'incoming') {
      if (call && call.id === event.callId) return;
      if (call) {
        // Already busy: let the caller know instead of stacking rings.
        api('/api/calls/' + event.callId + '/decline', { method: 'POST' }).catch(function () {});
        return;
      }
      if (event.call && event.call.status !== 'ringing' && !event.invite) return;
      ring(event.call);
      return;
    }

    if (!call || call.id !== event.callId) return;

    if (event.event === 'accepted') {
      if (call.role === 'caller') {
        dbg('accepted-event');
        if (call.status === 'ringing') call.status = 'accepted';
        setStatus(call.callType === 'video' ? 'Connecting video…' : 'Connecting…');
        stopTone();
        // The accept event carries the callee's published tracks; subscribing
        // straight from it avoids waiting for the next poll.
        if (event.call) seedTracks(event.call);
        connectMedia();
      }
      return;
    }

    if (event.event === 'declined') {
      if (call.role === 'caller') {
        var who = null;
        (call.participants || []).some(function (p) {
          if (p.userId === event.userId) { who = p.user || null; return true; }
          return false;
        });
        toast(((who && (who.fullName || who.username)) || 'Someone') + ' declined');
        // The server ends the call when nobody is left; otherwise just refresh
        // the roster. One invitee declining must never drop the whole group.
        syncCallState();
      }
      return;
    }

    if (event.event === 'ended') {
      gracefulEnd('Call ended');
      return;
    }

    if (event.event === 'participants') {
      if (event.call) {
        call.participants = event.call.participants || call.participants;
        renderPeople();
        if (call.status !== 'ringing' && call.status !== 'answering') renderLiveControls();
      }
      return;
    }

    if (event.event === 'left') {
      var id = call.id;
      serial(function () {
        return api('/api/calls/' + id).then(function (data) {
          if (!call || call.id !== id) return;
          call.participants = data.call.participants;
          var others = (data.call.participants || []).filter(function (p) {
            return me && p.userId !== me.id && p.status === 'joined';
          });
          if (data.call.status === 'ended' || others.length === 0) {
            gracefulEnd('The other person left the call');
          }
        });
      });
      return;
    }

    if (event.event === 'tracks') {
      serial(function () { return syncSubscriptions(); });
    }
  }

  /* ---------------------------------------------------------------- */
  /* ringing                                                          */
  /* ---------------------------------------------------------------- */

  function currentUserName() {
    return (me && (me.fullName || me.username)) || '';
  }

  function ring(incoming) {
    if (!incoming || !incoming.id) return;
    pauseAllMedia();
    prefetchIce();
    seedTracks(incoming);
    var others = (incoming.participants || []).filter(function (p) { return p.userId !== incoming.callerId; });
    var mine = (incoming.participants || []).find(function (p) { return p.userId === incoming.callerId; });
    call = {
      id: incoming.id,
      callType: incoming.callType,
      status: 'ringing',
      role: 'callee',
      conversationId: incoming.conversationId,
      participants: incoming.participants || [],
      callerId: incoming.callerId,
      peer: (mine && mine.user) || { fullName: 'Someone', username: '' },
      others: others,
    };

    injectStyles();
    buildUI('incoming');
    setMode('incoming');
    setAvatar(call.peer);
    ui.name.textContent = call.peer.fullName || call.peer.username || 'Someone';
    if (ui.verified) ui.verified.style.display = (call.peer.isVerified || call.peer.is_verified) ? '' : 'none';
    setStatus(incoming.status === 'active' ? 'Added to a group call' : (call.callType === 'video' ? 'Incoming video call' : 'Incoming voice call'));
    ui.label.textContent = call.peer.fullName || call.peer.username || 'Someone';
    renderIncomingControls();
    startTone('incoming');
    startStateSync();
    setCallState('ringing', 'incoming');
    warmSessions();
    // Pre-call negotiation: open the receive transport while the phone rings
    // and pull the caller's tracks, but keep remote audio muted and never
    // touch the microphone or camera until the user answers.
    warmSessions().then(function () {
      if (call && call.id === incoming.id && call.status === 'ringing' && call.role === 'callee') {
        return startSubscribing();
      }
    }).catch(function () {});
    // System-tray alert + app badge, so a call is visible even when ALIX is in
    // the background.
    if (window.AlixNotify && window.AlixNotify.incomingCall) {
      window.AlixNotify.incomingCall({
        id: call.id,
        name: call.peer.fullName || call.peer.username || 'Someone',
        video: call.callType === 'video',
        avatar: call.peer.avatarUrl || call.peer.avatar_url || null,
      });
    }

    clearTimeout(ringTimer);
    ringTimer = setTimeout(function () {
      if (call && call.status === 'ringing') {
        if (call.role === 'caller') {
          toast('No answer');
          hangUp('missed');
        } else {
          declineCall(true);
        }
      }
    }, RING_TIMEOUT_MS);
  }

  function pauseAllMedia() {
    try {
      var nodes = document.querySelectorAll('video,audio');
      for (var i = 0; i < nodes.length; i += 1) {
        var node = nodes[i];
        if (ui && ui.layer && ui.layer.contains(node)) continue;
        try { node.pause(); } catch (e) {}
      }
    } catch (e) {}
  }

  function answerCall() {
    if (!call || call.role !== 'callee') return;
    // Ignore double taps while the answer request or permission prompt runs.
    if (call.status !== 'ringing') return;
    dbg('answer-tap');
    clearTimeout(ringTimer);
    stopTone();
    pauseAllMedia();
    call.status = 'answering';
    setCallState('negotiating', 'answer');
    setStatus('Answering…');
    var answerBtn = ui.controls && ui.controls.querySelector('.axc-ctl.accept');
    if (answerBtn) {
      answerBtn.disabled = true;
      answerBtn.setAttribute('aria-disabled', 'true');
      answerBtn.classList.add('is-busy');
      var lbl = answerBtn.querySelector('.lbl');
      if (lbl) lbl.textContent = 'Answering…';
    }
    // The receive transport may already be live from the ringing phase. Unmute
    // it now so the caller is heard the moment the call is accepted.
    if (ui.remote && remoteStream) {
      ui.remote.muted = false;
      ui.remote.volume = 1;
      try {
        var prePlay = ui.remote.play();
        if (prePlay && prePlay.catch) prePlay.catch(function () { armAudioUnlock(); });
      } catch (e) { armAudioUnlock(); }
    }

    // Ask for the microphone/camera immediately on the tap, in parallel with
    // the answer request. This is the biggest win for join time on mobile.
    call.mediaPromise = getMedia(call.callType);
    call.mediaPromise.catch(function () {});

    var attempts = 0;
    function sendAnswer() {
      api('/api/calls/' + call.id + '/answer', { method: 'POST' })
        .then(function (res) {
          if (!call || !res || !res.call) return;
          call.status = 'active';
          call.participants = res.call.participants || call.participants;
          seedTracks(res.call);
          setMode('active');
          renderLiveControls();
          // Media failures are handled inside connectMedia (toast + end), so
          // do not treat them as an answer-request failure and re-POST.
          connectMedia(call.mediaPromise).catch(function () {});
        })
        .catch(function (err) {
          if (!call) return;
          attempts += 1;
          // A blip on the answer request must not kill a ringing call.
          if (attempts < 3) {
            setStatus('Answering…');
            setTimeout(sendAnswer, 900 * attempts);
            return;
          }
          // Still ringing on the server: give the controls back so the user
          // can try again instead of dropping the call.
          call.status = 'ringing';
          setCallState('ringing', 'answer-failed');
          setStatus(call.callType === 'video' ? 'Incoming video call' : 'Incoming voice call');
          renderIncomingControls();
          toast(err.message || 'Could not answer the call');
        });
    }
    sendAnswer();
  }

  function declineCall(silent) {
    if (!call) return;
    clearTimeout(ringTimer);
    stopTone();
    var id = call.id;
    cleanup('declined');
    api('/api/calls/' + id + '/decline', { method: 'POST' }).catch(function () {});
    if (!silent) toast('Call declined');
  }

  /* ---------------------------------------------------------------- */
  /* starting a call                                                  */
  /* ---------------------------------------------------------------- */

  function startCall(conversationId, callType) {
    if (call) { toast('You are already in a call'); return; }
    setCallState('initiating', 'outgoing');
    pauseAllMedia();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('This browser cannot make calls');
      return;
    }

    // Warm the camera/mic while the call record is being created so the
    // caller is publishing the instant the other side accepts.
    prefetchIce();
    var warmMedia = getMedia(callType === 'voice' ? 'voice' : 'video');
    warmMedia.catch(function () {});

    api('/api/conversations/' + conversationId)
      .then(function (data) {
        var conversation = data.conversation;
        var others = (conversation.participants || []).filter(function (p) { return me && p.id !== me.id; });
        if (!others.length) throw new Error('Nobody to call here');
        if (conversation.isGroup && others.length > 1) {
          if (!window.confirm('Start a group call with ' + others.length + ' people?')) return null;
        }
        return api('/api/calls', {
          body: {
            participantIds: others.map(function (p) { return p.id; }),
            callType: callType === 'voice' ? 'voice' : 'video',
            conversationId: conversationId,
          },
        }).then(function (res) {
          var c = res.call;
          call = {
            id: c.id,
            callType: c.callType,
            status: 'ringing',
            role: 'caller',
            conversationId: conversationId,
            participants: c.participants,
            peer: others[0],
            others: others,
            mediaPromise: warmMedia,
          };
          setCallState('ringing', 'outgoing');
          injectStyles();
          buildUI('live');
          setMode('outgoing');
          setAvatar(call.peer);
          ui.name.textContent = call.peer.fullName || call.peer.username;
          if (ui.verified) ui.verified.style.display = (call.peer.isVerified || call.peer.is_verified) ? '' : 'none';
          ui.label.textContent = call.peer.fullName || call.peer.username;
          setStatus(call.callType === 'video' ? 'Ringing…' : 'Calling…');
          ui.localWrap.style.display = 'none';
          renderLiveControls();
          startTone('outgoing');
          setHint('Waiting for ' + (call.peer.fullName || call.peer.username) + ' to answer');
          startStateSync();
          // Both SFU sessions are created while the phone rings, and the
          // receive session connects now. When the other side accepts, their
          // first track is pulled with one subscribe call instead of four.
          warmSessions();
          // Publish while ringing: by the time the other side answers their
          // subscribe already has our tracks, instead of waiting on our SFU
          // session to be created after the accept. The receive session is
          // NOT opened yet — an unnegotiated subscriber session expires while
          // the phone is still ringing.
          warmMedia.then(function (stream) {
            if (!call || call.role !== 'caller' || call.status !== 'ringing' || pubSession) return;
            localStream = stream;
            return ensurePublishing();
          }).catch(function (err) {
            dbg('prepublish-failed', String(err && err.message || err));
          });
        });
      })
      .catch(function (err) { toast(err.message); });
  }

  /* ---------------------------------------------------------------- */
  /* media                                                            */
  /* ---------------------------------------------------------------- */

  function getMedia(callType) {
    var audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: { ideal: 1 },
      sampleRate: { ideal: 48000 },
    };
    var constraints = callType === 'video'
      ? { audio: audioConstraints, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' } }
      : { audio: audioConstraints, video: false };
    return navigator.mediaDevices.getUserMedia(constraints).catch(function (err) {
      // Video unavailable (no camera / permission)? Fall back to voice only.
      if (callType === 'video' && (err.name === 'NotFoundError' || err.name === 'NotReadableError' || err.name === 'OverconstrainedError')) {
        toast('Camera unavailable — joining with voice only');
        return navigator.mediaDevices.getUserMedia({ audio: audioConstraints, video: false });
      }
      // Over-constrained audio? Retry with basic audio.
      if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
        return navigator.mediaDevices.getUserMedia({ audio: true, video: callType === 'video' ? { facingMode: 'user' } : false });
      }
      throw err;
    });
  }

  function ensurePublishing() {
    if (!call) return Promise.resolve();
    if (pubSession && pcPub) return Promise.resolve();
    if (call.publishing) return call.publishing;
    call.publishing = publishLocalTracks().catch(function (err) {
      call.publishing = null;
      pubSession = null;
      if (pcPub) { try { pcPub.close(); } catch (e) {} }
      pcPub = null;
      throw err;
    });
    return call.publishing;
  }

  function connectMedia(prewarmedMedia) {
    if (!call) return Promise.resolve();
    if (call.connecting) return call.connecting;
    dbg('connect-media');

    // Media acquisition starts on the tap (see answerCall/startCall) so the
    // camera/mic is already warm by the time the SDP is ready.
    var media = prewarmedMedia || call.mediaPromise || getMedia(call.callType);
    call.connecting = media
      .then(function (stream) {
        localStream = stream;
        if (!stream.getVideoTracks().length) call.callType = 'voice';
        // Show the local preview the moment the camera is warm. Making it wait
        // for the SFU round-trips was what made video calls feel slow to open.
        if (ui && ui.localVideo) ui.localVideo.srcObject = stream;
        if (stream.getVideoTracks().length) {
          if (ui && ui.localWrap) ui.localWrap.style.display = 'block';
          showWaiting();
        }
        // Publish and subscribe sessions are independent — set both up at once.
        return Promise.all([ensurePublishing(), startSubscribing()]);
      })
      .then(function () {
        call.status = 'active';
        setCallState('connected', 'media-ready');
        syncNativeCallState(call.callType === 'video');
        stopTone();
        setMode('active');
        if (ui.remote && remoteStream) {
          ui.remote.muted = false;
          ui.remote.volume = 1;
          try {
            var p = ui.remote.play();
            if (p && p.catch) p.catch(function () { armAudioUnlock(); });
          } catch (e) { armAudioUnlock(); }
        }
        renderLiveControls();
        // Timer starts only once the other side joins (see syncCallState).
        syncCallState();
        if (ui.localVideo) ui.localVideo.srcObject = localStream;
        if (localStream && localStream.getVideoTracks().length) {
          ui.localWrap.style.display = 'block';
          if (remoteStream && remoteStream.getVideoTracks().length) showVideo();
          else showWaiting();
        } else {
          ui.localWrap.style.display = 'none';
          showAvatar();
          // Publishing our own mic is not the same as hearing the other side.
          // Do not call this connected until their audio actually arrives.
          if (remoteStream && remoteStream.getAudioTracks().length) {
            setStatus('Connected · voice');
            setHint('');
          } else {
            setStatus('Connecting…');
            setHint('Joining audio… tap the screen if you cannot hear');
            armAudioUnlock();
          }
        }
        if (ui.time) ui.time.textContent = '00:00';
      })
      .catch(function (err) {
        if (call) {
          call.connecting = null;
          call.mediaPromise = null;
        }
        var name = err && err.name;
        var message = err && err.message ? err.message : 'Could not start media';
        if (name === 'NotAllowedError') message = 'Microphone/camera permission was blocked';
        if (name === 'NotFoundError') message = 'No microphone or camera found';
        toast(message);
        hangUp('ended');
      });

    return call.connecting;
  }

  // Create both SFU sessions while the phone is still ringing. Session setup is
  // the slowest round-trip on join, so answering only has to gather ICE and
  // publish instead of waiting for two /session calls first.
  var warmedSessions = null;
  var warmedSessionsAt = 0;
  // The SFU expires a session that is created but never negotiated (or sits
  // idle). A call that rings for a while must not answer onto a dead session.
  var SESSION_FRESH_MS = 20000;
  function warmSessions() {
    if (warmedSessions && Date.now() - warmedSessionsAt < SESSION_FRESH_MS) return warmedSessions;
    warmedSessions = null;
    var id = call.id;
    warmedSessionsAt = Date.now();
    warmedSessions = Promise.all([
      api('/api/calls/' + id + '/session', { method: 'POST' }),
      api('/api/calls/' + id + '/session', { method: 'POST' }),
    ]).then(function (list) {
      if (!call || call.id !== id) return [null, null];
      warmedSessionsAt = Date.now();
      return list;
    }).catch(function () {
      warmedSessions = null;
      return [null, null];
    });
    return warmedSessions;
  }
  function takeSession(index) {
    if (!warmedSessions || Date.now() - warmedSessionsAt > SESSION_FRESH_MS) {
      // Too old to trust: the SFU would answer 410 and the call would end
      // right after the other person accepted.
      warmedSessions = null;
      return api('/api/calls/' + call.id + '/session', { method: 'POST' });
    }
    return warmedSessions.then(function (list) {
      var res = list && list[index];
      if (res && res.sessionId) return res;
      return api('/api/calls/' + call.id + '/session', { method: 'POST' });
    });
  }

  function publishLocalTracks() {
    return loadIce()
      .then(function () { return takeSession(0); })
      .then(function (res) {
        pubSession = res.sessionId;
        pcPub = new RTCPeerConnection(iceConfig);
        pcPub.onconnectionstatechange = function () {
          var st = pcPub.connectionState;
          // An ICE restart alone does nothing here: the new offer would never
          // reach the SFU, so the uplink stayed dead. Rebuild the publisher.
          if (st === 'failed') scheduleRepublish();
        };
        var tracks = [];
        pubTransceivers = {};
        localStream.getTracks().forEach(function (track) {
          var transceiver = pcPub.addTransceiver(track, { direction: 'sendonly', streams: [localStream] });
          pubTransceivers[track.kind] = transceiver;
          tracks.push({ transceiver: transceiver, kind: track.kind });
        });
        localMids = [];

        return pcPub.createOffer()
          .then(function (offer) { return pcPub.setLocalDescription(offer); })
          .then(function () { return waitForIce(pcPub); })
          .then(function () {
            var payload = localStream.getTracks().map(function (track, index) {
              var mid = tracks[index] && tracks[index].transceiver.mid;
              if (mid) localMids.push(mid);
              return { mid: mid, kind: track.kind };
            }).filter(function (t) { return t.mid; });

            return api('/api/calls/' + call.id + '/publish', {
              body: {
                sessionId: pubSession,
                sessionDescription: { type: 'offer', sdp: pcPub.localDescription.sdp },
                tracks: payload,
              },
            });
          })
          .then(function (published) {
            dbg('publish', {
              mids: localMids.slice(),
              sdp: Boolean(published && published.sessionDescription),
              accepted: (published && published.tracks || []).length,
            });
            if (published.sessionDescription) return pcPub.setRemoteDescription(published.sessionDescription);
          })
          .catch(function (err) { dbg('publish-failed', String(err && err.message || err)); throw err; });
      });
  }

  // Tell the native Android shell whether a video call is live, so leaving the
  // app can collapse into picture-in-picture instead of pausing the call.
  function syncNativeCallState(active) {
    try {
      if (window.AlixApp && window.AlixApp.setInCall) window.AlixApp.setInCall(!!active);
    } catch (e) { /* plain browser */ }
  }

  // Some mobile browsers block autoplay of a remote stream until a gesture; the
  // first tap anywhere re-plays it so audio is never silently muted.
  var audioUnlockArmed = false;
  function armAudioUnlock() {
    if (audioUnlockArmed) return;
    audioUnlockArmed = true;
    var tryPlay = function () {
      if (!ui.remote || !ui.remote.srcObject) return;
      ui.remote.muted = false;
      ui.remote.volume = 1;
      var p = ui.remote.play();
      if (p && p.catch) p.catch(function () {});
    };
    document.addEventListener('pointerdown', tryPlay, { once: true, capture: true });
    document.addEventListener('touchstart', tryPlay, { once: true, capture: true });
  }

  function startSubscribing() {
    // Already connected (for example a warm subscribe during ringing): only
    // pull any new tracks instead of replacing the working session.
    if (pcSub && subSession) return syncSubscriptions();
    dbg('subscribe-session-start');
    return loadIce()
      .then(function () { return takeSession(1); })
      .then(function (res) {
        dbg('subscribe-session-ready');
        subSession = res.sessionId;
        subGen += 1;
        pcSub = new RTCPeerConnection(iceConfig);
        pcSub.onconnectionstatechange = function () {
          var st = pcSub.connectionState;
          if (st === 'failed') {
            // Rebuild instead of restartIce: the SFU needs a fresh answer to
            // accept new candidates.
            if (!resetBusy && resetCount < 6) { resetCount += 1; resetSubscriber(); }
          } else if (st === 'disconnected') {
            // Transient mobile blips recover on their own. Stay quiet and let
            // the watchdog decide; announcing it made every hiccup feel broken.
            setTimeout(function () {
              if (pcSub && pcSub.connectionState !== 'connected' && !resetBusy) {
                if (!remoteStream || !remoteStream.getAudioTracks().length) {
                  if (resetCount < 6) { resetCount += 1; resetSubscriber(); }
                }
              }
            }, 2800);
          } else if (st === 'connected') {
            if (!call || call.status !== 'ringing') {
              setStatus('Connected');
              setHint('');
            }
            resetCount = 0;
          }
        };
        remoteStream = new MediaStream();

        pcSub.addEventListener('track', function (event) {
          var transceiver = event.transceiver;
          var mid = transceiver && transceiver.mid;
          var meta = midMap[mid];
          if (meta) event.track.alexKind = meta.kind;

          // Ask the receiver for the lowest sensible buffer. Audio is small
          // and benefits most: the default jitter buffer is the main reason
          // one side hears the other noticeably later.
          try {
            var receiver = transceiver && transceiver.receiver;
            if (receiver) {
              if ('playoutDelayHint' in receiver) receiver.playoutDelayHint = event.track.kind === 'audio' ? 0.05 : 0.12;
              if ('jitterBufferTarget' in receiver) receiver.jitterBufferTarget = event.track.kind === 'audio' ? 60 : 120;
            }
          } catch (e) {}

          if (event.track.kind === 'audio') {
            remoteStream.addTrack(event.track);
            // Pre-call: transport is ready, but stay silent until the call is
            // answered. The stream is attached muted so answering only has to
            // unmute it.
            if (call && call.status === 'ringing') {
              if (ui.remote) {
                ui.remote.srcObject = remoteStream;
                ui.remote.muted = true;
                try {
                  var pre = ui.remote.play();
                  if (pre && pre.catch) pre.catch(function () {});
                } catch (e) {}
              }
              return;
            }
            // The peer's audio arriving is the real "connected" moment.
            if (!timer) startTimer();
            setMode('active');
            setStatus('Connected');
            setHint('');
            resetCount = 0;
            subRetry = 0;
            if (subRetryTimer) { clearTimeout(subRetryTimer); subRetryTimer = null; }
            renderLiveControls();
          } else {
            // Video may be replaced later (camera switched on); keep the newest.
            remoteStream.getVideoTracks().forEach(function (t) {
              if (t !== event.track) remoteStream.removeTrack(t);
            });
            remoteStream.addTrack(event.track);
          }
          if (ui.remote) {
            ui.remote.srcObject = remoteStream;
            if (call && call.status === 'ringing') {
              // Keep the incoming preview hidden and silent until answered.
              ui.remote.muted = true;
              return;
            }
            ui.remote.muted = false;
            ui.remote.volume = 1;
            try {
              var played = ui.remote.play();
              if (played && played.catch) played.catch(function () { armAudioUnlock(); });
            } catch (e) { armAudioUnlock(); }
            if (event.track.kind === 'video') showVideo();
          }
        });

        return syncSubscriptions();
      });
  }

  /** Rebuild the sending side when the uplink fails (peer hears silence). */
  function scheduleRepublish() {
    if (!call || republishBusy || republishCount >= 6 || call.status === 'ringing') return;
    if (Date.now() - lastRepublishAt < 6000) return;
    lastRepublishAt = Date.now();
    republishBusy = true;
    republishCount += 1;
    pubDownAt = 0;
    setCallState('reconnecting', 'publish');
    setStatus('Reconnecting…');
    if (call) call.publishing = null;
    if (pcPub) { try { pcPub.close(); } catch (e) {} }
    pcPub = null;
    localMids = [];
    pubTransceivers = {};
    dbg('republish', { count: republishCount });
    publishLocalTracks()
      .then(function () {
        republishBusy = false;
        setStatus('Connected');
        setHint('');
        dbg('republish-ok');
      })
      .catch(function (err) {
        republishBusy = false;
        dbg('republish-failed', String(err && err.message || err));
        if (call) setTimeout(scheduleRepublish, 4000);
      });
  }

  /** Rebuild the receive side when another participant joins mid-call. */
  function restartSubscriber() {
    if (!call || resetBusy) return;
    resetBusy = true;
    resetAt = 0;
    subscribing = null;
    subscribed = {};
    midMap = {};
    if (pcSub) { try { pcSub.close(); } catch (e) {} }
    pcSub = null;
    subSession = null;
    remoteStream = null;
    if (ui.remote) ui.remote.srcObject = null;
    setStatus('Connecting…');
    startSubscribing()
      .catch(function (err) { dbg('restart-subscribe-failed', String(err && err.message || err)); })
      .then(function () { resetBusy = false; });
  }

  /** Rebuild the receive side from scratch when no media ever arrives. */
  function resetSubscriber() {
    if (!call || resetBusy) return;
    resetBusy = true;
    resetAt = 0;
    subscribing = null;
    subscribed = {};
    midMap = {};
    if (pcSub) { try { pcSub.close(); } catch (e) {} }
    pcSub = null;
    remoteStream = null;
    if (ui.remote) ui.remote.srcObject = null;
    setCallState('reconnecting', 'subscribe');
    setStatus('Reconnecting…');
    setHint('Reconnecting audio… tap the screen if you still cannot hear');
    armAudioUnlock();
    dbg('reset-subscribe', { count: resetCount });
    startSubscribing()
      .catch(function () {})
      .then(function () { resetBusy = false; });
  }

  /** Pull every peer track we have not subscribed to yet. */
  function scheduleSubscribeRetry() {
    if (!call || !pcSub || subRetry >= 6) return;
    if (subRetryTimer) clearTimeout(subRetryTimer);
    subRetry += 1;
    subRetryTimer = setTimeout(function () {
      subRetryTimer = null;
      if (call && pcSub) syncSubscriptions();
    }, subRetry === 1 ? 220 : Math.min(1000, 220 * subRetry));
  }

  function syncSubscriptions() {
    if (!call || !pcSub || !subSession) return Promise.resolve();
    // Never run two subscribe offers at once: overlapping SDP breaks the PC.
    if (subscribing) return subscribing;
    var gen = subGen;
    dbg('sync-start');
    // A track list that just arrived with the ring/answer payload is newer than
    // anything a second GET would return, and saves a full round-trip.
    var snapshot = freshTracks();
    var recent = snapshot ? null : recentServerCall();
    var run = (snapshot
      ? Promise.resolve({ call: { participants: call.participants || [], tracks: snapshot } })
      : recent
        ? Promise.resolve({ call: recent })
        : api('/api/calls/' + call.id))
      .then(function (data) {
        if (!data || !data.call) return null;
        call.participants = data.call.participants || call.participants;
        renderPeople();
        dbg('sync-tracks', { snapshot: !!snapshot, n: (data.call.tracks || []).length });
        var wanted = (data.call.tracks || []).filter(function (track) {
          // Key on the track name *and* the publisher session. A rebuilt
          // publisher reuses the same track name with a new session id; keying
          // on the name alone marked it as done and left that side silent.
          var key = track.trackName + '|' + track.sessionId;
          return track.userId !== (me && me.id) && !subscribed[key];
        });
        if (!wanted.length) {
          // The other side has not published yet. Ask again quickly instead of
          // waiting for the next slow state poll; subscribing the moment their
          // track exists is what makes the join feel instant.
          if (call) scheduleSubscribeRetry();
          return null;
        }

        return api('/api/calls/' + call.id + '/subscribe', {
          body: {
            sessionId: subSession,
            tracks: wanted.map(function (t) { return { sessionId: t.sessionId, trackName: t.trackName }; }),
          },
        }).then(function (result) {
          dbg('subscribe', {
            wanted: wanted.map(function (t) { return t.trackName; }),
            got: (result && result.tracks || []).length,
            sdp: Boolean(result && result.sessionDescription),
          });
          // Only mark tracks as subscribed once the SDP actually applied,
          // otherwise a failed handshake silently drops the peer's media.
          if (gen !== subGen || !pcSub) return null;
          if (!result || !result.sessionDescription) return null;

          (result.tracks || []).forEach(function (track) {
            var match = wanted.find(function (t) { return t.trackName === track.trackName; });
            if (match && track.mid) midMap[track.mid] = { userId: match.userId, kind: match.kind };
          });

          return pcSub.setRemoteDescription(result.sessionDescription)
            .then(function () { return pcSub.createAnswer(); })
            .then(function (answer) { return pcSub.setLocalDescription(answer); })
            // The SFU can only send media once it has our ICE candidates;
            // without this the answering side receives nothing at all.
            .then(function () { return waitForIce(pcSub); })
            .then(function () {
              if (gen !== subGen || !pcSub) return null;
              return api('/api/calls/' + call.id + '/renegotiate', {
                method: 'PUT',
                body: {
                  sessionId: subSession,
                  sessionDescription: { type: 'answer', sdp: pcSub.localDescription.sdp },
                },
              });
            })
            .then(function () {
              if (gen !== subGen) return;
              wanted.forEach(function (track) { subscribed[track.trackName + '|' + track.sessionId] = true; });
            });
        });
      })
      .catch(function (err) {
        var message = String(err && err.message || err);
        dbg('subscribe-failed', message);
        console.error('alix calls: subscribe failed', err);
        // 410 / "session not found" means the SFU dropped the warmed session.
        // Retrying the same id can never work: build a new subscriber now.
        if (/session|expired|not found|410/i.test(message) && !resetBusy && resetCount < 8) {
          resetCount += 1;
          resetSubscriber();
          return;
        }
        scheduleSubscribeRetry();
      });
    subscribing = run.then(function (value) { subscribing = null; return value; }, function (err) { subscribing = null; throw err; });
    return subscribing;
  }

  /** Replace the outgoing video track, keeping the same SFU transceiver. */
  function replaceVideoTrack(track) {
    var transceiver = pubTransceivers.video;
    if (transceiver && transceiver.sender) transceiver.sender.replaceTrack(track);
    if (localStream) {
      localStream.getVideoTracks().forEach(function (old) {
        if (old !== track) { localStream.removeTrack(old); old.stop(); }
      });
      localStream.addTrack(track);
    }
    if (ui.localVideo) ui.localVideo.srcObject = localStream;
  }

  function toggleFacing() {
    if (!call || call.callType !== 'video' || !localStream) return;
    if (sharingScreen) { toast('Stop sharing your screen first'); return; }
    var next = !facingFront;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: next ? 'user' : 'environment' }, audio: false })
      .then(function (stream) {
        facingFront = next;
        replaceVideoTrack(stream.getVideoTracks()[0]);
        if (cameraOff) { cameraOff = false; renderLiveControls(); }
        showVideo();
      })
      .catch(function () { toast('This device has only one camera'); });
  }

  function toggleShare() {
    if (!call || call.callType !== 'video') return;
    if (sharingScreen) { stopScreenShare(); return; }
    if (!navigator.mediaDevices.getDisplayMedia) { toast('Screen sharing is not available here'); return; }

    navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      .then(function (stream) {
        var track = stream.getVideoTracks()[0];
        if (!track) throw new Error('no screen track');
        sharingScreen = true;
        replaceVideoTrack(track);
        track.addEventListener('ended', stopScreenShare);
        showVideo();
        renderLiveControls();
        toast('Sharing your screen');
      })
      .catch(function (err) {
        sharingScreen = false;
        if (err && err.name !== 'NotAllowedError') toast('Could not share the screen');
      });
  }

  function stopScreenShare() {
    if (!sharingScreen) return;
    sharingScreen = false;
    // Back to the camera so the other side keeps seeing something.
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facingFront ? 'user' : 'environment' }, audio: false })
      .then(function (stream) { replaceVideoTrack(stream.getVideoTracks()[0]); showVideo(); })
      .catch(function () {})
      .then(function () { renderLiveControls(); });
  }

  function toggleSwap() {
    if (!ui.layer) return;
    swapped = !swapped;
    ui.layer.classList.toggle('axcall-swapped', swapped);
    renderLiveControls();
  }

  function toggleMute() {
    if (!localStream) return;
    muted = !muted;
    localStream.getAudioTracks().forEach(function (t) { t.enabled = !muted; });
    renderLiveControls();
    renderPeople();
  }

  function toggleCamera() {
    if (!localStream || !call || call.callType !== 'video') return;
    cameraOff = !cameraOff;
    localStream.getVideoTracks().forEach(function (t) { t.enabled = !cameraOff; });
    if (ui.localWrap) ui.localWrap.style.display = cameraOff ? 'none' : 'block';
    if (!cameraOff) showVideo();
    renderLiveControls();
    renderPeople();
  }

  /* ---------------------------------------------------------------- */
  /* teardown                                                         */
  /* ---------------------------------------------------------------- */

  function cleanup(status, keepOverlay) {
    setCallState(status === 'declined' ? 'declined' : status === 'missed' ? 'missed' : 'ended', status || 'cleanup');
    var wasLive = callWasActive || Boolean(call && call.status === 'active');
    callWasActive = false;
    if (wasLive && window.AlixSound) window.AlixSound.play('callEnd');
    syncNativeCallState(false);
    stopTimer();
    stopStateSync();
    stopTone();
    clearTimeout(ringTimer);
    warmedSessions = null;
    mediaQuality = '';
    lastNet = null;
    if (window.AlixNotify && window.AlixNotify.endCall) window.AlixNotify.endCall();

    try {
      if (call && pubSession) {
        var tracks = localMids.map(function (mid) { return { mid: mid }; });
        if (tracks.length) {
          api('/api/calls/' + call.id + '/close', { method: 'PUT', body: { sessionId: pubSession, tracks: tracks } }).catch(function () {});
        }
      }
    } catch (err) { /* best effort */ }

    if (pcPub) { try { pcPub.close(); } catch (e) {} }
    if (pcSub) { try { pcSub.close(); } catch (e) {} }
    if (localStream) localStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });

    pcPub = null; pcSub = null; localStream = null; remoteStream = null;
    pubSession = null; subSession = null;
    localMids = [];
    pubTransceivers = {};
    facingFront = true;
    sharingScreen = false;
    swapped = false;
    subscribed = {}; midMap = {};
    muted = false; cameraOff = false;
    call = null;

    if (!keepOverlay) teardownUI();
  }

  function hangUp(status) {
    var id = call && call.id;
    var role = call && call.role;
    cleanup(status || 'ended');
    if (!id) return;
    var path = role === 'caller' ? '/end' : '/leave';
    api('/api/calls/' + id + path, { method: 'POST' }).catch(function () {});
  }

  /* ---------------------------------------------------------------- */
  /* entry points in the app shell                                    */
  /* ---------------------------------------------------------------- */

  function conversationIdFromUrl() {
    var match = location.pathname.match(/^\/messages\/([A-Za-z0-9]+)/);
    return match ? match[1] : null;
  }

  /**
   * The bundled chat header ships the call buttons disabled and hidden behind
   * utility classes that React re-applies on every render (theme switch, new
   * message, resize), so visibility is enforced in CSS rather than by editing
   * the element, and clicks are handled by one delegated listener.
   */
  function injectButtonStyles() {
    if (document.getElementById('axcall-button-styles')) return;
    var style = document.createElement('style');
    style.id = 'axcall-button-styles';
    style.textContent = [
      'button[aria-label^="Voice calls"],button[aria-label^="Video calls"],',
      'button[aria-label="Start voice call"],button[aria-label="Start video call"]{',
      'display:inline-grid !important;opacity:1 !important;cursor:pointer !important;',
      'pointer-events:auto !important;visibility:visible !important;}',
      'button[aria-label^="Voice calls"]:hover,button[aria-label^="Video calls"]:hover,',
      'button[aria-label="Start voice call"]:hover,button[aria-label="Start video call"]:hover{',
      'background:rgba(37,99,235,.12) !important}'
    ].join('');
    document.head.appendChild(style);
  }

  function isCallButton(node) {
    if (!node || node.tagName !== 'BUTTON') return null;
    var label = node.getAttribute('aria-label') || '';
    if (/^(Voice|Video) calls/.test(label) || label === 'Start voice call' || label === 'Start video call') {
      return /^Voice/.test(label) || label === 'Start voice call' ? 'voice' : 'video';
    }
    return null;
  }

  /** Cosmetic tidy-up only; CSS above is what actually keeps them visible. */
  function enableHeaderButtons() {
    var buttons = document.querySelectorAll('button[aria-label^="Voice calls"], button[aria-label^="Video calls"]');
    Array.prototype.forEach.call(buttons, function (btn) {
      var isVoice = btn.getAttribute('aria-label').indexOf('Voice') === 0;
      var label = isVoice ? 'Start voice call' : 'Start video call';
      btn.classList.remove('hidden', 'cursor-not-allowed');
      btn.classList.add('inline-grid');
      btn.removeAttribute('disabled');
      btn.removeAttribute('aria-disabled');
      btn.style.opacity = '1';
      btn.style.cursor = 'pointer';
      btn.style.display = 'inline-grid';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }

  function bindCallButtons() {
    injectButtonStyles();
    enableHeaderButtons();

    document.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('button') : null;
      var kind = isCallButton(button);
      if (!kind) return;
      event.preventDefault();
      event.stopPropagation();
      var conversationId = conversationIdFromUrl();
      if (!conversationId) { toast('Open a conversation first'); return; }
      if (!me) { toast('Still signing you in — try again in a second'); return; }
      startCall(conversationId, kind);
    }, true);
  }

  function watchForButtons() {
    bindCallButtons();
    // React swaps the header on navigation and re-styles it on theme changes:
    // watch attributes as well as the child list so the tidy-up keeps up.
    var observer = new MutationObserver(function () { enableHeaderButtons(); });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-label', 'style'],
    });

    // The SPA swaps routes without reloads; re-check on navigation.
    var push = history.pushState;
    history.pushState = function () {
      var result = push.apply(this, arguments);
      setTimeout(enableHeaderButtons, 120);
      return result;
    };
    window.addEventListener('popstate', function () { setTimeout(enableHeaderButtons, 120); });
  }

  function loadSession() {
    return api('/api/auth/session').then(function (data) {
      me = data.user;
      return me;
    }).catch(function () { return null; });
  }

  function resumeActiveCall() {
    api('/api/calls/active').then(function (data) {
      if (!data.call || call) return;
      var mine = (data.call.participants || []).find(function (p) { return me && p.userId === me.id; });
      if (data.call.status === 'ringing' && data.call.callerId !== (me && me.id) && mine && mine.status === 'invited') {
        ring(data.call);
      } else if (data.call.status === 'active' && data.call.callerId === (me && me.id)) {
        // Reloaded mid-call as the caller: rebuild the overlay and media.
        resumeAsCaller(data.call);
      } else if (data.call.status === 'active' && mine && mine.status === 'joined') {
        // Receiver rejoined from a notification or reopened the app mid-call.
        resumeAsCallee(data.call);
      }
    }).catch(function () {});
  }

  /** Notification deep link: /?call=<id> (also accepts #call=<id>). */
  function callIdFromUrl() {
    try {
      var id = new URLSearchParams(location.search).get('call');
      if (!id) {
        var hash = (location.hash || '').replace(/^#/, '');
        if (hash.indexOf('call=') === 0) id = hash.slice(5);
      }
      return id || null;
    } catch (e) {
      return null;
    }
  }

  function stripCallParam() {
    try {
      var url = new URL(location.href);
      if (url.searchParams.has('call') || url.searchParams.has('answer')) {
        url.searchParams.delete('call');
        url.searchParams.delete('answer');
        history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
      }
    } catch (e) {}
  }

  /** True when the deep link came from an Answer tap (already accepted). */
  function answerRequestedFromUrl() {
    try {
      return new URLSearchParams(location.search).get('answer') === '1';
    } catch (e) {
      return false;
    }
  }

  /** Opens the call screen directly for a call id from a notification tap. */
  function resumeCallById(id) {
    if (!id || call) return;
    api('/api/calls/' + id).then(function (data) {
      var incoming = data && data.call;
      if (!incoming || call) return;
      var mine = (incoming.participants || []).find(function (p) { return me && p.userId === me.id; });
      if (!mine) return;
      var isCaller = incoming.callerId === (me && me.id);
      if (isCaller && (incoming.status === 'ringing' || incoming.status === 'active')) {
        resumeAsCaller(incoming);
        stripCallParam();
      } else if (!isCaller && (incoming.status === 'active' || mine.status === 'joined')) {
        // Answer was tapped on the Android notification while the app was
        // closed: the call is already accepted, so join media directly
        // instead of showing a dead "Calling…" screen.
        resumeAsCallee(incoming);
        stripCallParam();
      } else if (incoming.status === 'ringing' && !isCaller && (mine.status === 'invited' || mine.status === 'joined')) {
        if (mine.status === 'joined') {
          resumeAsCallee(incoming);
          stripCallParam();
        } else if (answerRequestedFromUrl()) {
          stripCallParam();
          api('/api/calls/' + id + '/answer', { method: 'POST' })
            .then(function () { return api('/api/calls/' + id); })
            .then(function (res) {
              if (res && res.call && !call) resumeAsCallee(res.call);
              else if (!call) ring(incoming);
            })
            .catch(function () { if (!call) ring(incoming); });
        } else {
          ring(incoming);
          stripCallParam();
        }
      }
    }).catch(function () {});
  }

  /** Re-attach the caller's overlay after a reload, deep link or reconnect. */
  function resumeAsCaller(incoming) {
    if (!incoming || call) return false;
    var others = (incoming.participants || []).filter(function (p) { return p.userId !== incoming.callerId; });
    var peerUser = (others[0] && others[0].user) || { fullName: 'Someone', username: '' };
    call = {
      id: incoming.id,
      callType: incoming.callType,
      status: incoming.status === 'active' ? 'accepted' : 'ringing',
      role: 'caller',
      conversationId: incoming.conversationId,
      participants: incoming.participants || [],
      peer: peerUser,
      others: others.map(function (p) { return p.user; }).filter(Boolean),
    };
    injectStyles();
    buildUI('live');
    setMode(incoming.status === 'active' ? 'active' : 'outgoing');
    setAvatar(call.peer);
    ui.name.textContent = call.peer.fullName || call.peer.username || 'Call';
    if (ui.verified) ui.verified.style.display = (call.peer.isVerified || call.peer.is_verified) ? '' : 'none';
    ui.label.textContent = call.peer.fullName || call.peer.username || 'Call';
    setStatus(incoming.status === 'active' ? 'Connecting…' : (call.callType === 'video' ? 'Ringing…' : 'Calling…'));
    ui.localWrap.style.display = 'none';
    renderLiveControls();
    if (incoming.status === 'active') {
      connectMedia();
    } else {
      startTone('outgoing');
      setHint('Waiting for ' + (call.peer.fullName || call.peer.username || 'them') + ' to answer');
    }
    startStateSync();
    return true;
  }

  /** Rebuild the receiver overlay for a call that is already accepted. */
  function resumeAsCallee(incoming) {
    if (!incoming || call) return false;
    seedTracks(incoming);
    var caller = (incoming.participants || []).find(function (p) { return p.userId === incoming.callerId; });
    var peer = (caller && caller.user) || { fullName: 'Someone', username: '' };
    var others = (incoming.participants || []).filter(function (p) { return p.userId !== incoming.callerId; });
    call = {
      id: incoming.id,
      callType: incoming.callType,
      status: 'accepted',
      role: 'callee',
      conversationId: incoming.conversationId,
      participants: incoming.participants || [],
      callerId: incoming.callerId,
      peer: peer,
      others: others.map(function (p) { return p.user; }).filter(Boolean),
    };
    injectStyles();
    buildUI('live');
    setMode('active');
    setAvatar(peer);
    ui.name.textContent = peer.fullName || peer.username || 'Call';
    if (ui.verified) ui.verified.style.display = (peer.isVerified || peer.is_verified) ? '' : 'none';
    ui.label.textContent = peer.fullName || peer.username || 'Call';
    setStatus('Connecting…');
    ui.localWrap.style.display = 'none';
    renderLiveControls();
    // Do not start the outgoing ring-back tone: this side accepted the call.
    startStateSync();
    connectMedia();
    return true;
  }

  /** Called after the app boots so it never races the session cookie. */
  function boot() {
    injectStyles();
    watchForButtons();

    var attempts = 0;
    var started = false;

    function tryBoot() {
      loadSession().then(function (user) {
        if (!user) {
          // Signing in happens client-side, so keep polling until the cookie is there.
          if (attempts++ < 30) setTimeout(tryBoot, 2000);
          return;
        }
        if (started) return;
        started = true;
        // The app-wide realtime manager owns the socket. Probe only when it is
        // absent (older shells) so we never open a duplicate connection.
        if (window.AlixRealtime && typeof window.AlixRealtime.subscribe === 'function') {
          window.__alixRealtimeOk = true;
          connectSocket();
        } else {
          fetch('/api/realtime', { credentials: 'include', headers: { accept: 'application/json' } })
            .then(function (res) {
              window.__alixRealtimeOk = res.status !== 404;
              if (res.status !== 404) connectSocket();
              else realtimeDead = true;
            })
            .catch(function () { window.__alixRealtimeOk = false; realtimeDead = true; });
        }
        setTimeout(resumeActiveCall, 1200);
        // A notification tap / cold open can carry the call id in the URL.
        setTimeout(function () { resumeCallById(callIdFromUrl()); }, 1400);
        // Returning to the app (backgrounded tab or notification tap) should
        // re-check for a ringing call the socket may have missed while asleep.
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState !== 'visible') return;
          ensureRealtime();
          resumeActiveCall();
          resumeCallById(callIdFromUrl());
        });
        window.addEventListener('focus', function () { resumeActiveCall(); });
        // Poll for a ringing call so the second person hears it even when the
        // realtime socket is unavailable. 2.5s keeps the ring feeling instant
        // without depending on push delivery.
        var lastActiveProbe = 0;
        setInterval(function () {
          ensureRealtime();
          if (document.visibilityState !== 'visible' || call) return;
          // Ring events arrive on the socket; this probe only recovers a call
          // missed while asleep, so it can be far less frequent when live.
          var live = realtimeOpen();
          if (live && Date.now() - lastActiveProbe < 12000) return;
          lastActiveProbe = Date.now();
          resumeActiveCall();
        }, 2500);
      });
    }

    tryBoot();
  }

  window.AlixCallsDebug = function () {
    return {
      call: call && { id: call.id, status: call.status, role: call.role },
      state: callState,
      realtime: {
        state: window.AlixRealtime && window.AlixRealtime.status ? window.AlixRealtime.status() : (socket ? socket.readyState : null),
        shared: !!(window.AlixRealtime && window.AlixRealtime.subscribe),
        retries: socketRetry,
        dead: realtimeDead
      },
      publish: { session: pubSession, pc: pcPub && pcPub.connectionState, mids: localMids.slice() },
      activeSubscribeSession: subSession,
      subscribePc: pcSub && pcSub.connectionState,
      network: lastNet,
      videoQuality: mediaQuality || 'default',
      subscribed: Object.keys(subscribed),
      resets: resetCount,
      remoteTracks: remoteStream ? remoteStream.getTracks().map(function (t) { return t.kind + ':' + t.readyState + ':muted=' + t.muted; }) : [],
      log: debugLog.slice(-30),
    };
  };

  /* ---------------------------------------------------------------- */
  /* recent calls                                                     */
  /* ---------------------------------------------------------------- */

  function whenLabel(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    var now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (d.toDateString() === new Date(now.getTime() - 86400000).toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }

  function durLabel(sec) {
    sec = Math.max(0, Number(sec) || 0);
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function injectHistoryStyles() {
    if (document.getElementById('axc-history-styles')) return;
    var style = document.createElement('style');
    style.id = 'axc-history-styles';
    style.textContent = [
      '.axc-hist-list{display:flex;flex-direction:column;padding-bottom:8px}',
      '.axc-hist-row{display:flex;align-items:center;gap:12px;padding:10px 2px;border-bottom:1px solid #e3e8ee}',
      '.axc-hist-row:last-child{border-bottom:0}',
      '.axc-hist-av{width:42px;height:42px;flex:0 0 42px;border-radius:50%;overflow:hidden;background:#eef2f6;display:grid;place-items:center;font-weight:800;font-size:14px;color:#0f1f1c}',
      '.axc-hist-av img{width:100%;height:100%;object-fit:cover;display:block}',
      '.axc-hist-main{flex:1;min-width:0}',
      '#axc-history .axc-sheet-head h3{color:#0f1f1c}',
      '.axc-hist-name{font-size:14px;font-weight:650;color:#0f1f1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.axc-hist-meta{font-size:11.5px;color:#6b7874;margin-top:2px}',
      '.axc-hist-meta.is-missed{color:#c93a3f}',
      '.axc-hist-call{width:40px;height:40px;flex:0 0 40px;border-radius:50%;border:1px solid #e3e8ee;background:#fff;color:#0f1f1c;display:grid;place-items:center;cursor:pointer}',
      '.axc-hist-call svg{width:18px;height:18px}',
    ].join('\n');
    document.head.appendChild(style);
  }

  function openHistory() {
    injectStyles();
    injectHistoryStyles();
    var old = document.getElementById('axc-history');
    if (old) old.remove();
    var sheet = makeEl('div', 'axc-sheet');
    sheet.id = 'axc-history';
    var panel = makeEl('div', 'axc-sheet-panel');
    var head = makeEl('div', 'axc-sheet-head');
    head.appendChild(makeEl('h3', '', 'Recent calls'));
    var close = makeEl('button', 'axc-sheet-close', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close call history');
    close.addEventListener('click', function () { sheet.remove(); });
    head.appendChild(close);
    panel.appendChild(head);
    var body = makeEl('div', 'axc-hist-list');
    body.appendChild(makeEl('p', 'axc-sheet-empty', 'Loading calls…'));
    panel.appendChild(body);
    sheet.appendChild(panel);
    sheet.addEventListener('click', function (event) { if (event.target === sheet) sheet.remove(); });
    document.body.appendChild(sheet);

    api('/api/calls/history?limit=40').then(function (data) {
      body.innerHTML = '';
      var items = (data && data.items) || [];
      if (!items.length) {
        body.appendChild(makeEl('p', 'axc-sheet-empty', 'No calls yet. Your voice and video calls will appear here.'));
        return;
      }
      items.forEach(function (item) {
        var others = (item.participants || []).filter(function (p) { return !me || p.userId !== me.id; });
        var peer = (others[0] || (item.participants || [])[0] || {}).user || {};
        var row = makeEl('div', 'axc-hist-row');
        var av = makeEl('div', 'axc-hist-av');
        if (peer.avatarUrl) {
          var img = document.createElement('img');
          img.src = peer.avatarUrl;
          img.alt = '';
          av.appendChild(img);
        } else {
          av.textContent = initials(peer.fullName || peer.username || '?');
        }
        row.appendChild(av);
        var main = makeEl('div', 'axc-hist-main');
        var name = makeEl('div', 'axc-hist-name');
        name.textContent = peer.fullName || peer.username || 'ALIX user';
        main.appendChild(name);
        var missed = item.direction === 'incoming' && item.myStatus === 'invited' && !item.durationSeconds;
        var meta = makeEl('div', 'axc-hist-meta' + (missed ? ' is-missed' : ''));
        var line = item.direction === 'outgoing' ? 'Outgoing' : 'Incoming';
        if (item.myStatus === 'declined') line = 'Declined';
        else if (missed) line = 'Missed';
        else if (item.durationSeconds) line += ' · ' + durLabel(item.durationSeconds);
        meta.textContent = line + ' · ' + whenLabel(item.createdAt);
        main.appendChild(meta);
        row.appendChild(main);
        if (item.conversationId) {
          var callBtn = makeEl('button', 'axc-hist-call');
          callBtn.type = 'button';
          callBtn.setAttribute('aria-label', 'Call back');
          callBtn.title = 'Call back';
          callBtn.innerHTML = item.callType === 'video' ? ICONS.cam : ICONS.phone;
          callBtn.addEventListener('click', function () {
            sheet.remove();
            startCall(item.conversationId, item.callType === 'video' ? 'video' : 'voice');
          });
          row.appendChild(callBtn);
        }
        body.appendChild(row);
      });
    }).catch(function (err) {
      body.innerHTML = '';
      body.appendChild(makeEl('p', 'axc-sheet-empty', err.message || 'Could not load your calls.'));
    });
  }

  window.AlixCalls = {
    start: startCall,
    openHistory: openHistory,
    startWithUser: function (peer, callType) {
      if (!peer || !peer.conversationId) return;
      startCall(peer.conversationId, callType);
    },
    version: '1.0.0',
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 800); });
  } else {
    setTimeout(boot, 800);
  }
})();
