/**
 * ALIX motion layer — one small, dependency-free enhancement for the chat
 * surface. It only adds motion and press feedback; all sending, delivery,
 * receipts, typing and swipe-to-reply behaviour stays in alix-chat-v2.js.
 */
(function () {
  'use strict';
  if (window.__alixMotion) return;
  window.__alixMotion = true;

  var CSS_ID = 'alix-motion-style';
  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function inject() {
    if (document.getElementById(CSS_ID)) return;
    var style = document.createElement('style');
    style.id = CSS_ID;
    style.textContent = `
:root{
  --ax-spring:cubic-bezier(.22,1.18,.36,1);
  --ax-out:cubic-bezier(.22,.7,.3,1);
  --ax-micro:130ms;
  --ax-msg:200ms;
  --ax-screen:260ms;
}
#alix-chat-v2{animation:axChatIn var(--ax-screen) var(--ax-out) both}
@keyframes axChatIn{from{opacity:.55;transform:translate3d(0,7px,0)}to{opacity:1;transform:none}}

/* New message rows only — the initial transcript and older pages never animate. */
#alix-chat-v2 .cv2-row-enter{animation:axMsgIn var(--ax-msg) var(--ax-spring) both;will-change:transform,opacity}
#alix-chat-v2 .cv2-row-enter.me{--ax-from-x:14px}
#alix-chat-v2 .cv2-row-enter.them{--ax-from-x:-14px}
@keyframes axMsgIn{
  0%{opacity:0;transform:translate3d(var(--ax-from-x,0),9px,0) scale(.982)}
  70%{opacity:1;transform:translate3d(0,-1px,0) scale(1.002)}
  100%{opacity:1;transform:none}
}

/* Press feedback on bubbles (swipe logic is untouched: this is the bubble only). */
#alix-chat-v2 .cv2-row .cv2-bubble{transition:transform var(--ax-micro) var(--ax-out),box-shadow .16s ease}
#alix-chat-v2 .cv2-row.ax-press .cv2-bubble{transform:scale(.982)}

/* Ticks: sent → delivered → read */
#alix-chat-v2 .cv2-ticks svg{transform-origin:center}
#alix-chat-v2 .cv2-ticks.cv2-tick-pop svg{animation:axTick .24s var(--ax-out) both}
@keyframes axTick{
  0%{opacity:.2;transform:translateY(1px) scale(.78)}
  55%{opacity:1;transform:translateY(-.5px) scale(1.1)}
  100%{opacity:1;transform:none}
}

/* Reactions: selectable chips with a pop-and-settle */
#alix-chat-v2 .cv2-rx-chip{transition:transform .16s var(--ax-spring),background .16s ease,box-shadow .16s ease;will-change:transform}
#alix-chat-v2 .cv2-rx-chip:active{transform:scale(.9)}
#alix-chat-v2 .cv2-rx-chip.ax-rx-pop{animation:axRx .27s var(--ax-spring) both}
@keyframes axRx{
  0%{transform:scale(.62);opacity:.35}
  55%{transform:scale(1.1);opacity:1}
  80%{transform:scale(.98)}
  100%{transform:scale(1)}
}

/* Typing indicator: soft arrival, existing staggered dots stay untouched */
#alix-chat-v2 .cv2-typing{animation:axTypingIn .18s var(--ax-out) both}
@keyframes axTypingIn{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
#alix-chat-v2 .cv2-sub{transition:opacity .18s ease}

/* Composer + send */
#alix-chat-v2 .cv2-input{transition:height .12s var(--ax-out)}
#alix-chat-v2 .cv2-send{transition:transform var(--ax-micro) var(--ax-out),box-shadow .2s ease,filter .2s ease}
#alix-chat-v2 .cv2-send.ax-tap{animation:axSend .28s var(--ax-spring)}
@keyframes axSend{0%{transform:scale(1)}32%{transform:scale(.86)}100%{transform:scale(1)}}

/* Media should fade in, never flash white */
#alix-chat-v2 .cv2-bubble img{transition:opacity .22s ease,transform .22s ease}
#alix-chat-v2 .cv2-bubble img.ax-img-pending{opacity:0}
#alix-chat-v2 .cv2-bubble img.ax-img-in{animation:axImg .24s var(--ax-out) both}
@keyframes axImg{from{opacity:0;transform:scale(1.015)}to{opacity:1;transform:none}}

/* Attachment sheet */
#alix-chat-v2 .cv2-sheet-card,#alix-chat-v2 .cv2-sheet{animation:axSheet .22s var(--ax-out) both}
@keyframes axSheet{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

@media (prefers-reduced-motion: reduce){
  #alix-chat-v2,#alix-chat-v2 *{animation:none !important;transition:none !important}
}
`;
    document.head.appendChild(style);
  }

  function root() {
    var el = document.getElementById('alix-chat-v2');
    return el && document.body.contains(el) ? el : null;
  }

  function markImages(scope) {
    var imgs = (scope || document).querySelectorAll('#alix-chat-v2 .cv2-bubble img');
    imgs.forEach(function (img) {
      if (img.dataset.axImgSeen) return;
      img.dataset.axImgSeen = '1';
      if (!img.complete) {
        img.classList.add('ax-img-pending');
        img.addEventListener('load', function () {
          img.classList.remove('ax-img-pending');
          img.classList.add('ax-img-in');
          setTimeout(function () { img.classList.remove('ax-img-in'); }, 260);
        }, { once: true });
        img.addEventListener('error', function () {
          img.classList.remove('ax-img-pending');
        }, { once: true });
      }
    });
  }

  var imgObserver = null;
  function watchImages() {
    if (imgObserver || !('MutationObserver' in window)) return;
    imgObserver = new MutationObserver(function (records) {
      var chat = root();
      if (!chat) return;
      var touched = false;
      for (var i = 0; i < records.length; i += 1) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j += 1) {
          var node = added[j];
          if (node.nodeType !== 1) continue;
          if (node.matches && (node.matches('img') || node.querySelector('img'))) { touched = true; break; }
        }
        if (touched) break;
      }
      if (touched) markImages(chat);
    });
    imgObserver.observe(document.body, { childList: true, subtree: true });
  }

  var pressRow = null;
  function clearPress() {
    if (pressRow) pressRow.classList.remove('ax-press');
    pressRow = null;
  }

  document.addEventListener('pointerdown', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var chat = target.closest('#alix-chat-v2');
    if (chat) {
      var bubble = target.closest('.cv2-bubble');
      if (bubble) {
        clearPress();
        var row = bubble.closest('.cv2-row');
        if (row) { row.classList.add('ax-press'); pressRow = row; }
      }
      var send = target.closest('.cv2-send');
      if (send) {
        send.classList.remove('ax-tap');
        void send.offsetWidth;
        send.classList.add('ax-tap');
        try { if (navigator.vibrate && !reduce) navigator.vibrate(6); } catch (e) {}
      }
      var chip = target.closest('.cv2-rx-chip');
      if (chip) {
        chip.classList.remove('ax-rx-pop');
        void chip.offsetWidth;
        chip.classList.add('ax-rx-pop');
      }
      markImages(chat);
    }
  }, true);

  document.addEventListener('pointerup', clearPress, true);
  document.addEventListener('pointercancel', clearPress, true);

  document.addEventListener('focusin', function (event) {
    var chat = root();
    if (!chat || !event.target || !event.target.closest) return;
    if (event.target.closest('.cv2-input')) chat.classList.add('ax-composer-focus');
  }, true);
  document.addEventListener('focusout', function (event) {
    var chat = root();
    if (!chat || !event.target || !event.target.closest) return;
    if (event.target.closest('.cv2-input')) chat.classList.remove('ax-composer-focus');
  }, true);

  function boot() {
    inject();
    watchImages();
    var chat = root();
    if (chat) markImages(chat);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
