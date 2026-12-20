/* Feed comments, pixel-matched to the Reels comments panel.
 *
 * Same dark sheet (#16181c), header (title + count + round close), thread rows
 * (32px avatar, like/reply actions, verified tick), and dark composer. The
 * bundled dialog is rendered inside a feed card, so its composer was clipped;
 * this sheet lives on <body> and stays above the keyboard.
 *
 * Functionality: loads real comments, posts, likes (POST/DELETE
 * /api/comments/:id/like), replies (parentId), and closes from X, the scrim,
 * Escape or a downward swipe. */
(function () {
  'use strict';
  if (window.__alixComments) return;
  window.__alixComments = true;

  var layer = null;
  var active = null;

  var CSS = [
    '.axc-layer{position:fixed;inset:0;z-index:99980;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}',
    '.axc-scrim{position:absolute;inset:0;border:0;padding:0;background:transparent;cursor:default}',
    '.axc-sheet{position:relative;z-index:1;width:100%;max-width:560px;background:#16181c;color:#fff;',
    'border-radius:16px 16px 0 0;max-height:78vh;display:flex;flex-direction:column;overflow:hidden;',
    'padding-bottom:env(safe-area-inset-bottom);animation:axc-up .22s ease}',

    '.axc-head{display:flex;align-items:center;gap:12px;padding:14px 16px 10px;',
    'border-bottom:1px solid rgba(255,255,255,.08)}',
    '.axc-head h3{margin:0;font-size:15px;font-weight:650;letter-spacing:-.01em}',
    '.axc-sub{font-size:12px;color:rgba(255,255,255,.6);font-weight:500}',
    '.axc-grow{flex:1}',
    '.axc-close{border:0;background:rgba(255,255,255,.08);color:#fff;width:32px;height:32px;',
    'border-radius:50%;display:grid;place-items:center;cursor:pointer;flex:0 0 auto}',
    '.axc-close:active{background:rgba(255,255,255,.16)}',

    '.axc-list{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;',
    'overscroll-behavior:contain;padding:12px 16px 6px;display:flex;flex-direction:column;gap:14px}',
    '.axc-row{display:flex;gap:10px;align-items:flex-start}',
    '.axc-av{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 auto;',
    'display:grid;place-items:center;font-size:12px;font-weight:700;color:#04231A;',
    'background:linear-gradient(135deg,#7BE3B4,#16C784);overflow:hidden}',
    '.axc-av img{width:100%;height:100%;object-fit:cover}',
    '.axc-body{min-width:0;flex:1}',
    '.axc-meta{display:flex;align-items:baseline;gap:6px}',
    '.axc-name{font-size:12.5px;font-weight:650;color:#fff;text-decoration:none;',
    'display:inline-flex;align-items:center;gap:4px}',
    '.axc-verified{display:inline-flex;align-items:center;flex:0 0 auto;line-height:0;color:#16C784}',
    '.axc-time{font-size:11px;color:rgba(255,255,255,.5)}',
    '.axc-text{margin:2px 0 4px;font-size:13.5px;line-height:1.35;overflow-wrap:anywhere;white-space:pre-wrap}',
    '.axc-actions{display:flex;gap:14px;align-items:center;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.66)}',
    '.axc-actions button{background:none;border:0;color:inherit;font:inherit;padding:0;cursor:pointer;',
    'transition:color .14s ease}',
    '.axc-actions button.on{color:#16C784}',
    '.axc-cempty{text-align:center;color:rgba(255,255,255,.6);font-size:13px;padding:30px 10px}',

    '.axc-composer{display:flex;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));',
    'border-top:1px solid rgba(255,255,255,.1);background:#16181c;flex:0 0 auto}',
    '.axc-composer input{flex:1;min-width:0;background:rgba(255,255,255,.08);border:0;border-radius:20px;',
    'color:#fff;font:inherit;font-size:14px;padding:10px 14px;outline:none}',
    '.axc-composer input::placeholder{color:rgba(255,255,255,.45)}',
    '.axc-composer button{border:0;background:none;color:#16C784;display:grid;place-items:center;',
    'width:36px;height:36px;cursor:pointer;border-radius:50%;flex:0 0 auto}',
    '.axc-composer button:disabled{color:rgba(255,255,255,.3);cursor:default}',

    '.axc-toast{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 76px);',
    'transform:translateX(-50%);background:rgba(20,24,30,.96);color:#fff;font-size:12.5px;font-weight:500;',
    'padding:9px 15px;border-radius:22px;white-space:nowrap;pointer-events:none;max-width:86vw;',
    'z-index:2;animation:axc-fade .16s ease}',

    '@keyframes axc-up{from{transform:translateY(18px);opacity:.6}to{transform:translateY(0);opacity:1}}',
    '@keyframes axc-fade{from{opacity:0}to{opacity:1}}',
    '@media (min-width:720px){.axc-sheet{border-radius:14px;margin-bottom:4vh;max-height:72vh}}'
  ].join('\n');

  var CLOSE_ICON =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var SEND_ICON =
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';
  var VERIFIED_ICON =
    '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2.2l2.4 1.8 3 .2 1 2.8 2.4 1.8-1 2.8 1 2.8-2.4 1.8-1 2.8-3 .2L12 21.8l-2.4-1.8-3-.2-1-2.8L3.2 15l1-2.8-1-2.8 2.4-1.8 1-2.8 3-.2Z"/>' +
    '<path d="m10.6 15.2-3-3 1.4-1.4 1.6 1.6 4-4 1.4 1.4Z" fill="#16181c"/></svg>';

  function injectStyle() {
    if (document.getElementById('alix-comments-css')) return;
    var s = document.createElement('style');
    s.id = 'alix-comments-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function timeAgo(value) {
    var then = Date.parse(value) || 0;
    if (!then) return '';
    var secs = Math.max(1, Math.floor((Date.now() - then) / 1000));
    if (secs < 60) return secs + 's';
    if (secs < 3600) return Math.floor(secs / 60) + 'm';
    if (secs < 86400) return Math.floor(secs / 3600) + 'h';
    if (secs < 604800) return Math.floor(secs / 86400) + 'd';
    return Math.floor(secs / 604800) + 'w';
  }

  function avatar(comment) {
    var a = (comment && comment.author) || {};
    var box = document.createElement('span');
    box.className = 'axc-av';
    if (a.avatarUrl) {
      var img = document.createElement('img');
      img.src = a.avatarUrl;
      img.alt = a.username || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      box.appendChild(img);
    } else {
      box.textContent = String(a.username || '?').charAt(0).toUpperCase();
    }
    return box;
  }

  function close() {
    if (!layer) return;
    var el = layer;
    layer = null;
    active = null;
    el.style.opacity = '0';
    el.style.transition = 'opacity .16s ease';
    setTimeout(function () { el.remove(); }, 170);
  }

  function toast(sheet, message) {
    var old = sheet.querySelector('.axc-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'axc-toast';
    t.setAttribute('role', 'status');
    t.textContent = message;
    sheet.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }

  function open(target, card) {
    // Accept either { kind, item } or a bare post object.
    if (target && !target.item && target.id) target = { kind: 'post', item: target };
    var item = target && target.item;
    var kind = (target && target.kind) || 'post';
    if (!item || !item.id) return;
    if (layer) close();
    injectStyle();
    var comments = [];

    var wrap = document.createElement('div');
    wrap.className = 'axc-layer';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Comments');

    var scrim = document.createElement('button');
    scrim.className = 'axc-scrim';
    scrim.type = 'button';
    scrim.setAttribute('aria-label', 'Close comments');

    var sheet = document.createElement('div');
    sheet.className = 'axc-sheet';
    sheet.innerHTML =
      '<div class="axc-head"><h3>Comments</h3><span class="axc-sub"></span>' +
      '<span class="axc-grow"></span>' +
      '<button class="axc-close" type="button" aria-label="Close">' + CLOSE_ICON + '</button></div>' +
      '<div class="axc-list" role="log" aria-live="polite">' +
      '<div class="axc-cempty">Loading comments…</div></div>' +
      '<div class="axc-composer">' +
      '<input type="text" placeholder="Add a comment…" maxlength="500" aria-label="Add a comment">' +
      '<button type="button" aria-label="Post comment" disabled>' + SEND_ICON + '</button></div>';

    wrap.appendChild(scrim);
    wrap.appendChild(sheet);
    document.body.appendChild(wrap);

    layer = wrap;
    active = { item: item, sheet: sheet };

    var list = sheet.querySelector('.axc-list');
    var input = sheet.querySelector('input');
    var send = sheet.querySelector('.axc-composer button');
    var sub = sheet.querySelector('.axc-sub');
    var replyTo = null;

    function setCount(n) {
      sub.textContent = n ? String(n) : 'Be the first';
    }
    setCount(item && item.commentCount);

    scrim.addEventListener('click', close);
    sheet.querySelector('.axc-close').addEventListener('click', close);

    input.addEventListener('input', function () {
      send.disabled = !input.value.trim();
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && input.value.trim()) {
        event.preventDefault();
        submit();
      }
    });
    send.addEventListener('click', submit);

    function commentsPath() {
      return (kind === 'reel' ? '/api/reels/' : '/api/posts/') +
        encodeURIComponent(item.id) + '/comments';
    }

    function submit() {
      var text = input.value.trim();
      if (!text) return;
      if (!item || !item.id) return;
      var payload = { body: text };
      if (replyTo && replyTo.id) {
        payload.body = '@' + replyTo.username + ' ' + text;
        payload.parentId = replyTo.id;
      }
      send.disabled = true;
      input.value = '';
      fetch(commentsPath(), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (res) {
        if (!res.ok) throw new Error('Could not post comment');
        return res.json().catch(function () { return {}; });
      }).then(function () {
        item.commentCount = (item.commentCount || 0) + 1;
        setCount(item.commentCount);
        replyTo = null;
        input.placeholder = 'Add a comment…';
        load();
      }).catch(function () {
        toast(sheet, 'Could not post comment');
        input.value = text;
        send.disabled = false;
      });
    }

    function likeButton(comment) {
      var like = document.createElement('button');
      like.type = 'button';
      like.setAttribute('data-comment-id', comment.id);
      var on = !!comment.likedByMe;
      like.textContent = (on ? 'Liked' : 'Like') + (comment.likeCount ? ' ' + comment.likeCount : '');
      like.classList.toggle('on', on);
      like.addEventListener('click', function () {
        var next = !like.classList.contains('on');
        var count = Number(comment.likeCount || 0) + (next ? 1 : -1);
        if (count < 0) count = 0;
        like.classList.toggle('on', next);
        like.textContent = (next ? 'Liked' : 'Like') + (count ? ' ' + count : '');
        var request;
        if (kind === 'reel') {
          // Reel comments use the legacy like endpoint (no DELETE variant).
          request = fetch('/api/reel-comments/like', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ commentId: comment.id, like: next }),
          });
        } else {
          request = fetch('/api/comments/' + encodeURIComponent(comment.id) + '/like', {
            method: next ? 'POST' : 'DELETE',
            credentials: 'same-origin',
            headers: { accept: 'application/json' },
          });
        }
        request.then(function (res) {
          if (!res.ok) throw new Error('failed');
          comment.likedByMe = next;
          comment.likeCount = count;
        }).catch(function () {
          var back = !next;
          like.classList.toggle('on', back);
          like.textContent = (back ? 'Liked' : 'Like') + (comment.likeCount ? ' ' + comment.likeCount : '');
          toast(sheet, 'Could not update like');
        });
      });
      return like;
    }

    // Reel comments come back with zeroed like counts; hydrate them after paint.
    function loadReelLikes() {
      if (kind !== 'reel' || !comments.length) return;
      var ids = comments.map(function (c) { return c.id; });
      fetch('/api/reel-comments/likes?ids=' + encodeURIComponent(ids.join(',')), {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      }).then(function (res) { return res.ok ? res.json() : null; }).then(function (data) {
        if (!data) return;
        var counts = data.counts || {};
        var liked = {};
        (data.liked || []).forEach(function (id) { liked[id] = true; });
        list.querySelectorAll('[data-comment-id]').forEach(function (btn) {
          var id = btn.getAttribute('data-comment-id');
          var n = Number(counts[id] || 0);
          var isOn = !!liked[id];
          btn.classList.toggle('on', isOn);
          btn.textContent = (isOn ? 'Liked' : 'Like') + (n ? ' ' + n : '');
        });
      }).catch(function () {});
    }

    function render() {
      list.innerHTML = '';
      if (!comments.length) {
        list.innerHTML = '<div class="axc-cempty">No comments yet. Start the conversation.</div>';
        return;
      }
      comments.forEach(function (comment) {
        var a = comment.author || {};
        var row = document.createElement('div');
        row.className = 'axc-row';
        row.appendChild(avatar(comment));
        var body = document.createElement('div');
        body.className = 'axc-body';
        var meta = document.createElement('div');
        meta.className = 'axc-meta';
        var name = document.createElement('a');
        name.className = 'axc-name';
        name.textContent = a.username || 'ALIX user';
        if (a.username) name.href = '/u/' + encodeURIComponent(a.username);
        if (a.isVerified) {
          var tick = document.createElement('span');
          tick.className = 'axc-verified';
          tick.innerHTML = VERIFIED_ICON;
          name.appendChild(tick);
        }
        var time = document.createElement('span');
        time.className = 'axc-time';
        time.textContent = timeAgo(comment.createdAt);
        meta.appendChild(name);
        meta.appendChild(time);
        var text = document.createElement('p');
        text.className = 'axc-text';
        text.textContent = comment.body || '';
        var actions = document.createElement('div');
        actions.className = 'axc-actions';
        var like = likeButton(comment);
        var reply = document.createElement('button');
        reply.type = 'button';
        reply.textContent = 'Reply';
        reply.addEventListener('click', function () {
          replyTo = { id: comment.id, username: a.username || 'user' };
          input.placeholder = 'Reply to ' + (a.username || 'user') + '…';
          input.focus();
        });
        actions.appendChild(like);
        actions.appendChild(reply);
        body.appendChild(meta);
        body.appendChild(text);
        body.appendChild(actions);
        row.appendChild(body);
        list.appendChild(row);
      });
      if (kind === 'reel') loadReelLikes();
    }

    function load() {
      if (!item || !item.id) {
        list.innerHTML = '<div class="axc-cempty">Could not load comments.</div>';
        return;
      }
      fetch(commentsPath(), {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      }).then(function (res) {
        if (!res.ok) throw new Error('failed');
        return res.json();
      }).then(function (data) {
        comments = (data && data.items) || [];
        if (!item.commentCount && comments.length) setCount(comments.length);
        render();
        list.scrollTop = 0;
      }).catch(function () {
        list.innerHTML = '<div class="axc-cempty">Could not load comments.</div>';
      });
    }

    load();

    /* Swipe down to close, but only when the list is already at the top. */
    var drag = null;
    sheet.addEventListener('touchstart', function (event) {
      if (list.scrollTop > 0) { drag = null; return; }
      drag = { y: event.touches[0].clientY, dy: 0 };
    }, { passive: true });
    sheet.addEventListener('touchmove', function (event) {
      if (!drag) return;
      var dy = event.touches[0].clientY - drag.y;
      if (dy <= 0) { sheet.style.transform = ''; return; }
      drag.dy = dy;
      if (event.cancelable) event.preventDefault();
      sheet.style.transition = 'none';
      sheet.style.transform = 'translateY(' + Math.round(dy) + 'px)';
    }, { passive: false });
    function endDrag() {
      if (!drag) return;
      var dy = drag.dy;
      drag = null;
      sheet.style.transition = 'transform .2s ease-out';
      if (dy > 90) close();
      else sheet.style.transform = '';
      setTimeout(function () { sheet.style.transform = ''; sheet.style.transition = ''; }, 230);
    }
    sheet.addEventListener('touchend', endDrag, { passive: true });
    sheet.addEventListener('touchcancel', endDrag, { passive: true });

    setTimeout(function () { input.focus(); }, 250);
  }

  function mediaKey(url) {
    var value = String(url || '').split('?')[0].split('#')[0];
    var match = /\/media\/([^/]+)/.exec(value);
    return match ? match[1] : value;
  }

  function cardMediaKeys(card) {
    var keys = {};
    var nodes = card.querySelectorAll('img, video, source');
    Array.prototype.forEach.call(nodes, function (node) {
      var src = node.getAttribute('src') || node.getAttribute('poster') || node.currentSrc || '';
      if (!src || /variant=avatar/.test(src)) return;
      var key = mediaKey(src);
      if (key) keys[key] = true;
    });
    return Object.keys(keys);
  }

  // The id the React card was actually rendered with. This is the only source
  // that does not depend on our feed snapshots being in sync, so it is tried
  // first — media/caption matching stays as the fallback.
  //
  // The home feed interleaves reels with posts, and reel cards are rendered
  // with a `reel` prop instead of a `post` prop. Both are real content with
  // their own comment endpoints, so both are resolved here.
  function fromFiber(card) {
    var keys = Object.keys(card);
    var key = null;
    for (var i = 0; i < keys.length; i += 1) {
      if (/^__reactFiber\$|^__reactInternalInstance\$/.test(keys[i])) { key = keys[i]; break; }
    }
    if (!key) return null;
    var fiber = card[key];
    var depth = 0;
    while (fiber && depth < 60) {
      var props = fiber.memoizedProps;
      if (props) {
        if (props.post && props.post.id) return { kind: 'post', item: props.post };
        if (props.reel && props.reel.id) return { kind: 'reel', item: props.reel };
        if (props.item && props.item.id && (props.item.commentCount !== undefined || props.item.media)) {
          return { kind: 'post', item: props.item };
        }
      }
      fiber = fiber.return;
      depth += 1;
    }
    return null;
  }

  function targetFor(card) {
    var target = fromFiber(card);
    if (target) return target;
    var post = postIdFor(card);
    return post ? { kind: 'post', item: post } : null;
  }

  function postIdFor(card) {
    // A tab switch can shrink the router's item list; prefer the fuller feed
    // snapshot kept by the home layer so the right post always opens.
    var live = (window.AlixFeed && window.AlixFeed.items) || [];
    var snapshot = window.AlixFeedSnapshot || [];
    var items = snapshot.length > live.length ? snapshot : live;
    if (!items.length) return null;
    // Match by media, never by card position: the home feed mixes reels into
    // the post list, so a positional fallback opens comments for another post.
    var keys = cardMediaKeys(card);
    if (keys.length) {
      for (var i = 0; i < items.length; i += 1) {
        var list = (items[i] && items[i].media) || [];
        for (var m = 0; m < list.length; m += 1) {
          var entry = list[m] || {};
          var candidates = [entry.url, entry.thumbUrl, entry.posterUrl];
          for (var c = 0; c < candidates.length; c += 1) {
            if (candidates[c] && keys.indexOf(mediaKey(candidates[c])) !== -1) return items[i];
          }
        }
      }
      return null;
    }
    // Text-only posts have no media. Match their caption and author instead;
    // never guess from position because reels shift the post card indexes.
    var body = (card.innerText || '').replace(/\s+/g, ' ').trim();
    var authorLink = card.querySelector('a[href^="/u/"]');
    var cardAuthor = authorLink ? (authorLink.textContent || '').trim() : '';
    for (var t = 0; t < items.length; t += 1) {
      var caption = String((items[t] && items[t].caption) || '').replace(/\s+/g, ' ').trim();
      if (!caption || body.indexOf(caption) === -1) continue;
      var itemAuthor = items[t].author || {};
      var handle = itemAuthor.username || '';
      if (!cardAuthor || !handle || cardAuthor.indexOf(handle) !== -1) return items[t];
    }
    // Last resort only when the DOM is exactly the post list (no reels).
    var cards = Array.prototype.slice.call(document.querySelectorAll('.alix-feed-card'));
    if (cards.length !== items.length) return null;
    return items[cards.indexOf(card)] || null;
  }

  document.addEventListener('click', function (event) {
    var btn = event.target && event.target.closest
      ? event.target.closest('.alix-feed-card button') : null;
    if (!btn) return;
    var label = (btn.getAttribute('aria-label') || '') + ' ' + (btn.getAttribute('title') || '');
    if (!/comment/i.test(label)) return;
    var card = btn.closest('.alix-feed-card');
    var target = targetFor(card);
    if (!target || !target.item || !target.item.id) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    open(target, card);
  }, true);

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && layer) close();
  });

  // Keep the composer above the on-screen keyboard.
  if (window.visualViewport) {
    var fit = function () {
      if (!layer) return;
      var vv = window.visualViewport;
      layer.style.height = vv.height + 'px';
      layer.style.top = vv.offsetTop + 'px';
      layer.style.bottom = 'auto';
    };
    window.visualViewport.addEventListener('resize', fit);
    window.visualViewport.addEventListener('scroll', fit);
  }

  window.AlixComments = { open: open, close: close };
})();
