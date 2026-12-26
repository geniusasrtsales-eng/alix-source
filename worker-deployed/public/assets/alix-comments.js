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
  var restoreFeed = null;

  var CSS = [
    'html.axc-open{overflow:hidden!important;overscroll-behavior:none;overflow-anchor:none}',
    '.alixc-layer{position:fixed;inset:0;z-index:99980;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}',
    '.alixc-scrim{position:absolute;inset:0;border:0;padding:0;background:transparent;cursor:default}',
    '.alixc-sheet{position:relative;z-index:1;width:100%;max-width:560px;background:#16181c;color:#fff;',
    'border-radius:16px 16px 0 0;height:min(78dvh,600px);max-height:78dvh;display:flex;flex-direction:column;overflow:hidden;',
    'padding-bottom:env(safe-area-inset-bottom);animation:alixc-up .22s ease}',

    '.alixc-head{display:flex;align-items:center;gap:12px;padding:14px 16px 10px;',
    'border-bottom:1px solid rgba(255,255,255,.08)}',
    '.alixc-head h3{margin:0;font-size:15px;font-weight:650;letter-spacing:-.01em}',
    '.alixc-sub{font-size:12px;color:rgba(255,255,255,.6);font-weight:500}',
    '.alixc-grow{flex:1}',
    '.alixc-close{border:0;background:rgba(255,255,255,.08);color:#fff;width:32px;height:32px;',
    'border-radius:50%;display:grid;place-items:center;cursor:pointer;flex:0 0 auto}',
    '.alixc-close:active{background:rgba(255,255,255,.16)}',

    '.alixc-list{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;',
    'overscroll-behavior:contain;padding:12px 16px 6px;display:flex;flex-direction:column;gap:14px}',
    '.alixc-row{display:flex;flex:none;gap:10px;align-items:flex-start}',
    '.alixc-av{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 auto;',
    'display:grid;place-items:center;font-size:12px;font-weight:700;color:#04231A;',
    'background:linear-gradient(135deg,#7BE3B4,#16C784);overflow:hidden}',
    '.alixc-av img{width:100%;height:100%;object-fit:cover}',
    '.alixc-body{min-width:0;flex:1}',
    '.alixc-meta{display:flex;align-items:baseline;gap:6px}',
    '.alixc-name{font-size:12.5px;font-weight:650;color:#fff;text-decoration:none;',
    'display:inline-flex;align-items:center;gap:4px}',
    '.alixc-verified{display:inline-flex;align-items:center;justify-content:center;flex:0 0 14px;width:14px;height:14px;line-height:0;color:#1d9bf0}',
    '.alixc-verified svg{display:block;width:14px;height:14px;flex:none}',
    '.alixc-time{font-size:11px;color:rgba(255,255,255,.5)}',
    '.alixc-text{margin:2px 0 4px;font-size:13.5px;line-height:1.35;overflow-wrap:anywhere;white-space:pre-wrap}',
    '.alixc-actions{display:flex;gap:14px;align-items:center;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.66)}',
    '.alixc-actions button{background:none;border:0;color:inherit;font:inherit;padding:0;cursor:pointer;',
    'transition:color .14s ease}',
    '.alixc-actions button.on{color:#16C784}',
    '.alixc-cempty{text-align:center;color:rgba(255,255,255,.6);font-size:13px;padding:30px 10px}',
    '.alixc-more{flex:none;align-self:center;border:0;border-radius:12px;padding:10px 16px;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}',

    '.alixc-composer{display:flex;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));',
    'border-top:1px solid rgba(255,255,255,.1);background:#16181c;flex:0 0 auto}',
    '.alixc-composer input{flex:1;min-width:0;background:rgba(255,255,255,.08);border:0;border-radius:20px;',
    'color:#fff;font:inherit;font-size:14px;padding:10px 14px;outline:none}',
    '.alixc-composer input::placeholder{color:rgba(255,255,255,.45)}',
    '.alixc-composer button[type=submit]{border:0;background:none;color:#16C784;display:grid;place-items:center;',
    'width:36px;height:36px;cursor:pointer;border-radius:50%;flex:0 0 auto}',
    '.alixc-composer button[type=submit]:disabled{color:rgba(255,255,255,.3);cursor:default}',

    '.alixc-toast{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 76px);',
    'transform:translateX(-50%);background:rgba(20,24,30,.96);color:#fff;font-size:12.5px;font-weight:500;',
    'padding:9px 15px;border-radius:22px;white-space:nowrap;pointer-events:none;max-width:86vw;',
    'z-index:2;animation:alixc-fade .16s ease}',

    '@keyframes alixc-up{from{transform:translateY(18px);opacity:.6}to{transform:translateY(0);opacity:1}}',
    '@keyframes alixc-fade{from{opacity:0}to{opacity:1}}',
    '@media (min-width:720px){.alixc-sheet{border-radius:14px;margin-bottom:4vh;height:min(72dvh,600px);max-height:72dvh}}'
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
    '<path stroke="rgba(255,255,255,.62)" stroke-width=".85" d="M12 2.2l2.4 1.8 3 .2 1 2.8 2.4 1.8-1 2.8 1 2.8-2.4 1.8-1 2.8-3 .2L12 21.8l-2.4-1.8-3-.2-1-2.8L3.2 15l1-2.8-1-2.8 2.4-1.8 1-2.8 3-.2Z"/>' +
    '<path d="m10.6 15.2-3-3 1.4-1.4 1.6 1.6 4-4 1.4 1.4Z" fill="var(--badge-ink,#fff)"/></svg>';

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
    box.className = 'alixc-av';
    if (a.avatarUrl) {
      var img = document.createElement('img');
      img.src = a.avatarUrl;
      img.alt = a.username || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', function () {
        if (img.parentNode === box) box.textContent = String(a.username || '?').charAt(0).toUpperCase();
      }, { once: true });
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
    if (restoreFeed) restoreFeed();
    restoreFeed = null;
    el.inert = true;
    el.style.opacity = '0';
    el.style.transition = 'opacity .16s ease';
    setTimeout(function () { el.remove(); }, 170);
  }

  function toast(sheet, message) {
    var old = sheet.querySelector('.alixc-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'alixc-toast';
    t.setAttribute('role', 'status');
    t.textContent = message;
    sheet.appendChild(t);
    setTimeout(function () { t.remove(); }, 2200);
  }

  function ownActions(actions, comment, path, onChange, onError) {
    var buttons = [];
    ['Edit', 'Delete'].forEach(function (label) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      buttons.push(button);
      actions.appendChild(button);
      button.addEventListener('click', function () {
        var editing = label === 'Edit';
        var updated = editing ? window.prompt('Edit comment', comment.body) : null;
        if (editing ? !updated || !updated.trim() || updated.trim() === comment.body : !window.confirm('Delete this comment?')) return;
        buttons.forEach(function (node) { node.disabled = true; });
        fetch(path, {
          method: editing ? 'PATCH' : 'DELETE', credentials: 'same-origin',
          headers: editing ? { 'content-type': 'application/json' } : undefined,
          body: editing ? JSON.stringify({ body: updated.trim() }) : undefined
        }).then(function (res) {
          if (!res.ok) throw new Error('Comment update failed');
          return res.json();
        }).then(function (data) {
          onChange(editing ? data.body : null, data.commentCount);
        }).catch(function () { onError('Could not ' + label.toLowerCase() + ' comment'); })
          .finally(function () { buttons.forEach(function (node) { node.disabled = false; }); });
      });
    });
  }
  function sortControl() {
    var select = document.createElement('select');
    select.className = 'alix-comment-sort';
    select.setAttribute('aria-label', 'Sort comments');
    [['', 'Thread order'], ['newest', 'Newest'], ['relevance', 'Most liked']].forEach(function (entry) {
      var option = document.createElement('option');
      option.value = entry[0];
      option.textContent = entry[1];
      select.appendChild(option);
    });
    return select;
  }
  window.AlixCommentActions = { own: ownActions, sort: sortControl };

  function open(target, trigger) {
    // Accept either { kind, item } or a bare post object.
    if (target && !target.item && target.id) target = { kind: 'post', item: target };
    var item = target && target.item;
    if (item && typeof target.onComment === 'function') item = Object.assign({}, item);
    var kind = (target && target.kind) || 'post';
    if (!item || !item.id) return;
    if (layer) close();
    injectStyle();
    var comments = [];
    var nextCursor = null;
    var loadingMore = false;

    var wrap = document.createElement('div');
    wrap.className = 'alixc-layer';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Comments');

    var scrim = document.createElement('button');
    scrim.className = 'alixc-scrim';
    scrim.type = 'button';
    scrim.setAttribute('aria-label', 'Close comments');

    var sheet = document.createElement('div');
    sheet.className = 'alixc-sheet';
    sheet.innerHTML =
      '<div class="alixc-head"><h3>Comments</h3><span class="alixc-sub"></span>' +
      '<span class="alixc-grow"></span>' +
      '<button class="alixc-close" type="button" aria-label="Close">' + CLOSE_ICON + '</button></div>' +
      '<div class="alixc-list" role="log" aria-live="polite" tabindex="0" aria-label="Comments list">' +
      '<div class="alixc-cempty">Loading comments…</div></div>' +
      '<form class="alixc-composer">' +
      '<input type="text" placeholder="Add a comment…" maxlength="500" aria-label="Add a comment">' +
      '<button type="submit" aria-label="Post comment" disabled>' + SEND_ICON + '</button></form>';

    wrap.appendChild(scrim);
    wrap.appendChild(sheet);
    document.body.appendChild(wrap);

    layer = wrap;
    var root = document.getElementById('root');
    var wasInert = root && root.inert;
    var returnFocus = trigger || document.activeElement;
    var openedAt = location.href;
    document.documentElement.classList.add('axc-open');
    if (root) root.inert = true;
    if (kind === 'reel' && root) root.querySelectorAll('.alix-feed-player video').forEach(function (video) { video.pause(); });
    restoreFeed = function () {
      document.documentElement.classList.remove('axc-open');
      if (root) root.inert = wasInert;
      if (location.href === openedAt && returnFocus && returnFocus.isConnected) {
        returnFocus.focus({ preventScroll: true });
      }
    };
    sheet.querySelector('.alixc-close').focus({ preventScroll: true });

    var list = sheet.querySelector('.alixc-list');
    var input = sheet.querySelector('input');
    if (window.AlixExpressions) window.AlixExpressions.attach(input);
    var composer = sheet.querySelector('.alixc-composer');
    var send = composer.querySelector('button[type=submit]');
    var submitting = false;
    var pending = null;
    var sub = sheet.querySelector('.alixc-sub');
    var sort = sortControl();
    sheet.querySelector('.alixc-grow').before(sort);
    var loadVersion = 0;
    sort.addEventListener('change', load);
    var replyTo = null;

    function setCount(n) {
      sub.textContent = n ? String(n) : 'Be the first';
    }
    setCount(item && item.commentCount);

    scrim.addEventListener('click', close);
    sheet.querySelector('.alixc-close').addEventListener('click', close);

    function syncSend() {
      send.disabled = submitting || !input.value.trim();
    }
    input.addEventListener('input', syncSend);
    composer.addEventListener('submit', function (event) {
      event.preventDefault();
      submit();
    });

    function commentsPath() {
      return (kind === 'reel' ? '/api/reels/' : '/api/posts/') +
        encodeURIComponent(item.id) + '/comments';
    }

    function submit() {
      var text = input.value.trim();
      if (!text || submitting) return;
      if (!item || !item.id) return;
      var payload = { body: text };
      if (replyTo && replyTo.id) {
        payload.body = '@' + replyTo.username + ' ' + text;
        payload.parentId = replyTo.id;
      }
      submitting = true;
      input.readOnly = true;
      pending = { id: 'pending', body: payload.body, author: { username: 'You' }, parentId: payload.parentId, createdAt: new Date().toISOString() };
      render();
      list.scrollTop = list.scrollHeight;
      syncSend();
      fetch(commentsPath(), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (res) {
        if (!res.ok) throw new Error('Could not post comment');
        return res.json().catch(function () { return {}; });
      }).then(function (data) {
        pending = null;
        input.value = '';
        item.commentCount = Number.isFinite(data?.commentCount) ? data.commentCount : (item.commentCount || 0) + 1;
        setCount(item.commentCount);
        if (typeof target.onComment === 'function') target.onComment(item.commentCount);
        replyTo = null;
        input.placeholder = 'Add a comment…';
        if (data.comment) {
          comments = comments.filter(function (row) { return row.id !== data.comment.id; });
          if (sort.value === 'newest') comments.unshift(data.comment);
          else comments.push(data.comment);
          render();
          list.scrollTop = sort.value === 'newest' ? 0 : list.scrollHeight;
        } else load();
      }).catch(function () {
        pending = null;
        render();
        toast(sheet, 'Could not post comment');
      }).finally(function () {
        submitting = false;
        input.readOnly = false;
        syncSend();
      });
    }

    function likeButton(comment) {
      var like = document.createElement('button');
      like.type = 'button';
      like.setAttribute('data-comment-id', comment.id);
      var on = !!comment.likedByMe;
      like.textContent = (on ? 'Liked' : 'Like') + (comment.likeCount ? ' ' + comment.likeCount : '');
      like.classList.toggle('on', on);
      like.setAttribute('aria-pressed', String(on));
      like.dataset.alixLikeButton = '';
      like.addEventListener('click', function () {
        if (like.disabled) return;
        like.disabled = true;
        var next = !like.classList.contains('on');
        var count = Number(comment.likeCount || 0) + (next ? 1 : -1);
        if (count < 0) count = 0;
        like.classList.toggle('on', next);
        like.setAttribute('aria-pressed', String(next));
        window.AlixEngagement?.press(like, next);
        like.textContent = (next ? 'Liked' : 'Like') + (count ? ' ' + count : '');
        var request;
        if (kind === 'reel') {
          request = fetch(commentsPath() + '/' + encodeURIComponent(comment.id) + '/like', {
            method: next ? 'POST' : 'DELETE',
            credentials: 'same-origin',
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
          like.setAttribute('aria-pressed', String(back));
          like.textContent = (back ? 'Liked' : 'Like') + (comment.likeCount ? ' ' + comment.likeCount : '');
          toast(sheet, 'Could not update like');
        }).finally(function () { like.disabled = false; });
      });
      return like;
    }

    function render() {
      list.innerHTML = '';
      if (!comments.length && !pending) {
        list.innerHTML = '<div class="alixc-cempty">No comments yet. Start the conversation.</div>';
        return;
      }
      function moreButton() {
        var more = document.createElement('button');
        more.type = 'button';
        more.className = 'alixc-more';
        more.textContent = 'Load more comments';
        more.addEventListener('click', loadMore);
        return more;
      }
      if (nextCursor && kind === 'reel' && !sort.value) list.appendChild(moreButton());
      comments.concat(pending ? [pending] : []).forEach(function (comment) {
        var a = comment.author || {};
        var row = document.createElement('div');
        row.className = 'alixc-row';
        row.dataset.comment = comment.id;
        if (comment.parentId) row.classList.add('alixc-reply');
        row.appendChild(avatar(comment));
        var body = document.createElement('div');
        body.className = 'alixc-body';
        var meta = document.createElement('div');
        meta.className = 'alixc-meta';
        var name = document.createElement('a');
        name.className = 'alixc-name';
        name.textContent = a.username || 'ALIX user';
        if (a.username && comment !== pending) name.href = '/u/' + encodeURIComponent(a.username);
        var badge = window.AlixMentions && window.AlixMentions.badge(a);
        if (badge) name.appendChild(badge);
        var time = document.createElement('span');
        time.className = 'alixc-time';
        time.textContent = comment === pending ? 'Sending…' : timeAgo(comment.createdAt);
        meta.appendChild(name);
        meta.appendChild(time);
        var text = document.createElement('p');
        text.className = 'alixc-text';
        if (window.AlixExpressions) window.AlixExpressions.render(text, comment.body);
        else text.textContent = comment.body || '';
        if (window.AlixMentions) window.AlixMentions.linkify(text);
        var actions = document.createElement('div');
        actions.className = 'alixc-actions';
        var like = likeButton(comment);
        var reply = document.createElement('button');
        reply.type = 'button';
        reply.textContent = 'Reply';
        reply.addEventListener('click', function () {
          replyTo = { id: comment.id, username: a.username || 'user' };
          input.placeholder = 'Reply to ' + (a.username || 'user') + '…';
          input.focus({ preventScroll: true });
        });
        actions.appendChild(like);
        actions.appendChild(reply);
        body.appendChild(meta);
        body.appendChild(text);
        if (comment !== pending) body.appendChild(actions);
        if (comment.isMine) {
          ownActions(actions, comment, kind === 'reel' ? commentsPath() + '/' + encodeURIComponent(comment.id) : '/api/comments/' + encodeURIComponent(comment.id), function (bodyText, total) {
            var scroll = list.scrollTop;
            if (bodyText == null) {
              comments = comments.filter(function (row) { return row.id !== comment.id; });
              item.commentCount = Number.isFinite(total) ? total : Math.max(0, Number(item.commentCount || 0) - 1);
              setCount(item.commentCount);
              if (typeof target.onComment === 'function') target.onComment(item.commentCount);
            } else comment.body = bodyText;
            render();
            list.scrollTop = scroll;
          }, function (message) { toast(sheet, message); });
        }
        row.appendChild(body);
        list.appendChild(row);
      });
      if (nextCursor && (kind !== 'reel' || sort.value)) list.appendChild(moreButton());
    }

    function loadMore() {
      if (!nextCursor || loadingMore) return;
      loadingMore = true;
      var button = list.querySelector('.alixc-more');
      if (button) { button.disabled = true; button.textContent = 'Loading…'; }
      var version = loadVersion;
      fetch(commentsPath() + '?cursor=' + encodeURIComponent(nextCursor) + '&sort=' + encodeURIComponent(sort.value), {
        credentials: 'same-origin', headers: { accept: 'application/json' }
      }).then(function (res) {
        if (!res.ok) throw new Error('failed');
        return res.json();
      }).then(function (data) {
        if (version !== loadVersion) return;
        var previousHeight = list.scrollHeight;
        var previousTop = list.scrollTop;
        var known = new Set(comments.map(function (c) { return c.id; }));
        var incoming = (data.items || []).filter(function (c) { return !known.has(c.id); });
        comments = kind === 'reel' && !sort.value ? incoming.concat(comments) : comments.concat(incoming);
        if (kind !== 'reel' && !sort.value) comments.sort(function (a, b) {
          return Date.parse(a.createdAt) - Date.parse(b.createdAt) || String(a.id).localeCompare(String(b.id));
        });
        nextCursor = data.nextCursor || null;
        render();
        list.scrollTop = kind === 'reel' && !sort.value ? previousTop + list.scrollHeight - previousHeight : previousTop;
      }).catch(function () {
        if (button) { button.disabled = false; button.textContent = 'Retry loading comments'; }
      }).finally(function () { loadingMore = false; });
    }

    function load() {
      if (!item || !item.id) {
        list.innerHTML = '<div class="alixc-cempty">Could not load comments.</div>';
        return;
      }
      var focus = new URLSearchParams(location.search).get('comment');
      var version = ++loadVersion;
      fetch(commentsPath() + '?sort=' + encodeURIComponent(sort.value) + (focus ? '&focus=' + encodeURIComponent(focus) : ''), {
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      }).then(function (res) {
        if (!res.ok) throw new Error('failed');
        return res.json();
      }).then(function (data) {
        if (version !== loadVersion) return;
        comments = (data && data.items) || [];
        nextCursor = data.nextCursor || null;
        if (!item.commentCount && comments.length) setCount(comments.length);
        render();
        list.scrollTop = 0;
        var named = focus && Array.from(list.querySelectorAll('[data-comment]')).find(function (row) { return row.dataset.comment === focus; });
        if (named) { named.classList.add('alix-comment-target'); named.scrollIntoView({ block: 'center' }); }
      }).catch(function () {
        if (version === loadVersion) list.innerHTML = '<div class="alixc-cempty">Could not load comments.</div>';
      });
    }

    load();

    /* Swipe down to close, but only when the list is already at the top. */
    var drag = null;
    sheet.querySelector('.alixc-head').addEventListener('touchstart', function (event) {
      if (event.target.closest('button')) { drag = null; return; }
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

  }

  window.addEventListener('popstate', close);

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
