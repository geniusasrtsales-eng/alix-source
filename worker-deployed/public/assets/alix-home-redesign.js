/**
 * ALIX homepage experience layer.
 *
 * Progressively enhances the shipped home feed without touching the React
 * bundle: warmer header/greeting, persisted For You / Following tabs, comment
 * previews, double-tap likes, lightweight skeletons, an empty Following state
 * and two community modules built only from real feed/API data.
 */
(function () {
  'use strict';
  if (window.__alixHomeRedesign) return;
  window.__alixHomeRedesign = true;

  var isHome = function () {
    return location.pathname === '/' || location.pathname === '';
  };
  var me = null;
  var followingIds = null;
  var followingList = [];
  var followingPromise = null;
  var followStates = {};
  var suggestedCreators = [];
  var suggestionsTried = false;
  var suggestionsLoading = false;
  var commentsCache = {};
  var cardObserver = null;
  var seenModules = {};
  var lastTap = { card: null, at: 0 };
  var greetedFor = '';

  function api(path, options) {
    return fetch(path, Object.assign({ credentials: 'include', headers: { accept: 'application/json' } }, options || {}));
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function timeAgo(value) {
    var t = Date.parse(value);
    if (!t) return '';
    var mins = Math.round((Date.now() - t) / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return mins + 'm';
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + 'h';
    var days = Math.round(hrs / 24);
    if (days < 7) return days + 'd';
    return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  // The bundle replaces window.AlixFeed.items with a filtered subset when the
  // tab changes, which would starve comment previews and modules. Keep our own
  // snapshot of the feed, refreshed when it goes stale.
  var cachedItems = null;
  var cacheAt = 0;
  var fetching = false;
  var retryAfter = 0;

  function items() {
    var live = (window.AlixFeed && window.AlixFeed.items) || [];
    if (live.length >= 3) {
      cachedItems = live;
      window.AlixFeedSnapshot = cachedItems;
      cacheAt = Date.now();
      return live;
    }
    if (cachedItems && cachedItems.length) {
      if (Date.now() - cacheAt > 120000) fetchItems();
      return cachedItems;
    }
    fetchItems();
    return live;
  }

  function fetchItems() {
    if (fetching || Date.now() < retryAfter) return;
    fetching = true;
    api('/api/posts/feed?limit=30')
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.items)) {
          cachedItems = data.items;
          window.AlixFeedSnapshot = cachedItems;
          cacheAt = Date.now();
        }
      })
      .catch(function () {})
      .then(function () {
        // An empty feed or failed request must not trigger a render/fetch loop.
        retryAfter = Date.now() + 15000;
        fetching = false;
        seenModules.sig = '';
        schedule();
      });
  }

  function cardMediaPath(card) {
    var media = card.querySelector('.alix-feed-media img, .alix-feed-media video, .alix-feed-image, .alix-feed-video-el');
    var src = media && (media.getAttribute('src') || media.currentSrc);
    return src ? src.split('?')[0] : '';
  }

  // Exact post id behind a card, read off the React tree that rendered it.
  // An earlier version matched cards to the item list by position, which put
  // the comments of one post under a different post after the feed shuffled.
  function fiberPostId(card) {
    var keys = Object.keys(card);
    var key = null;
    for (var i = 0; i < keys.length; i += 1) {
      if (/^__reactFiber\$|^__reactInternalInstance\$/.test(keys[i])) { key = keys[i]; break; }
    }
    if (!key) return null;
    var fiber = card[key];
    var depth = 0;
    while (fiber && depth < 40) {
      var props = fiber.memoizedProps;
      if (props && props.post && props.post.id) return props.post.id;
      fiber = fiber.return;
      depth += 1;
    }
    return null;
  }

  function postForCard(card) {
    var list = items();
    var find = function (id) {
      for (var i = 0; i < list.length; i += 1) {
        if (String(list[i].id) === String(id)) return list[i];
      }
      return null;
    };
    // 1. The exact id from the React props that rendered this card.
    var fid = fiberPostId(card);
    if (fid) {
      var byFiber = find(fid);
      if (byFiber) return byFiber;
      // Card is not in our snapshot: still use the right id and read the
      // comment count from the card's own Comments button.
      var cbtn = card.querySelector('.alix-post-actions button[aria-label="Comments"]');
      var n = cbtn ? parseInt(String(cbtn.textContent || '').replace(/\D+/g, ''), 10) : 0;
      return { id: fid, commentCount: isNaN(n) ? 0 : n };
    }
    // 2. A link to the post inside the card.
    var plink = card.querySelector('a[href*="/p/"]');
    if (plink) {
      var m = /\/p\/([^/?#]+)/.exec(plink.getAttribute('href') || '');
      if (m) {
        var byLink = find(m[1]);
        if (byLink) return byLink;
      }
    }
    // 3. Media URL match.
    var path = cardMediaPath(card);
    if (path) {
      for (var i = 0; i < list.length; i += 1) {
        var media = list[i].media || [];
        for (var j = 0; j < media.length; j += 1) {
          var url = String(media[j].url || media[j].thumbUrl || '').split('?')[0];
          if (url && url === path) return list[i];
        }
      }
    }
    return null;
  }

  /* ---------- header + greeting ---------- */

  function greetingContext() {
    var hour = new Date().getHours();
    var day = new Date().getDay();
    var morning = hour >= 5 && hour < 12;
    var evening = hour >= 18 || hour < 5;
    var lines = morning
      ? ['Here’s what’s happening around you.', 'Your friends are sharing new moments.', 'Start the day with your community.']
      : evening
        ? ['Here’s what’s happening around you.', 'Catch up on today’s moments.', 'Join the conversation tonight.']
        : ['Here’s what’s happening around you.', 'Your friends are sharing new moments.', 'Join the conversation.'];
    return lines[day % lines.length];
  }

  function enhanceHeader() {
    var header = document.querySelector('.alix-home-header');
    if (!header) return;
    // Search lives in the bottom navigation; the home header keeps messages
    // and notifications, as the design calls for.
    header.querySelectorAll('.alix-topbar-actions > a[aria-label="Search"]').forEach(function (a) {
      a.setAttribute('aria-hidden', 'true');
      a.tabIndex = -1;
    });
  }

  function enhanceGreeting() {
    var intro = document.querySelector('.alix-home-intro');
    if (!intro) return;
    var nameNode = intro.querySelector('h1');
    if (!nameNode) return;
    var name = (nameNode.textContent || '').replace(/^hey\s+/i, '').trim() || 'there';
    var key = name + ':' + new Date().getDate() + ':' + new Date().getHours();
    if (greetedFor === key) return;
    greetedFor = key;
    var hour = new Date().getHours();
    var time = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    if (nameNode.textContent.trim() !== time) nameNode.textContent = time + ' 👋';
    var kicker = intro.querySelector('.alix-home-intro p, p');
    if (kicker && kicker !== nameNode) {
      kicker.textContent = greetingContext();
      kicker.classList.add('alixx-kicker');
    }
    var sub = intro.querySelector('.alixx-sub');
    if (!sub) {
      sub = document.createElement('p');
      sub.className = 'alixx-sub';
      sub.textContent = 'Welcome back, ' + name + '.';
      nameNode.insertAdjacentElement('afterend', sub);
    }
  }

  /* ---------- feed tabs ---------- */

  var TABS_KEY = 'alix.home.tab';
  function filterButtons() {
    return Array.prototype.slice.call(document.querySelectorAll('.alix-feed-filter'));
  }

  function activeFilter() {
    var active = document.querySelector('.alix-feed-filter.is-active');
    return active ? active.textContent.trim() : '';
  }

  function setFilter(label) {
    var target = filterButtons().filter(function (btn) {
      return btn.textContent.trim().toLowerCase() === label.toLowerCase();
    })[0];
    if (target && !target.classList.contains('is-active')) target.click();
  }

  function enhanceTabs() {
    var buttons = filterButtons();
    if (!buttons.length) return;
    buttons.forEach(function (btn) {
      btn.classList.add('alixx-tab');
      var label = btn.textContent.trim();
      var upper = /^for you$/i.test(label) ? 'FOR YOU' : /^following$/i.test(label) ? 'FOLLOWING' : '';
      if (upper && label !== upper) btn.textContent = upper;
      if (!btn.dataset.alixxBound) {
        btn.dataset.alixxBound = '1';
        btn.addEventListener('click', function () {
          try { localStorage.setItem(TABS_KEY, /following/i.test(btn.textContent) ? 'following' : 'foryou'); } catch (e) {}
          setTimeout(enhanceAll, 120);
        });
      }
    });
    if (!window.__alixTabRestored) {
      window.__alixTabRestored = true;
      var saved = null;
      try { saved = localStorage.getItem(TABS_KEY); } catch (e) {}
      if (saved === 'following' && !/following/i.test(activeFilter())) {
        setTimeout(function () { setFilter('FOLLOWING'); }, 700);
      }
    }
  }

  /* ---------- comment previews ---------- */

  function openComments(card) {
    // Open the sheet directly: the bundle's button label is an implementation
    // detail and has changed before, which silently broke "View all comments".
    var post = postForCard(card);
    if (post && post.id && window.AlixComments) {
      window.AlixComments.open(post, card);
      return;
    }
    var btn = card.querySelector('.alix-post-actions button[aria-label="Comments"]');
    if (btn) btn.click();
  }

  function renderComments(card, post) {
    if (!card.isConnected) return;
    var actions = card.querySelector('.alix-post-actions');
    if (!actions || !actions.isConnected || !post) return;
    var existing = card.querySelector('.alixx-comments');
    if (!post.commentCount) {
      if (existing) existing.remove();
      return;
    }
    var box = existing;
    if (!box) {
      box = document.createElement('div');
      box.className = 'alixx-comments';
      if (!actions.parentNode) return;
      actions.insertAdjacentElement('afterend', box);
    }
    var cached = commentsCache[post.id];
    if (!cached) {
      box.innerHTML = '<button type="button" class="alixx-comments-more">View all ' + post.commentCount + ' comments</button>';
      bindCommentsMore(box, card, post);
      loadComments(post).then(function () { renderComments(card, post); });
      return;
    }
    var rows = cached.slice(0, 2).map(function (c) {
      var who = (c.author && (c.author.username || c.author.fullName)) || 'someone';
      return '<p class="alixx-comment"><strong>' + esc(who) + '</strong> ' + esc(c.body) + '</p>';
    }).join('');
    var html = rows + '<button type="button" class="alixx-comments-more">' +
      (post.commentCount > 2 ? 'View all ' + post.commentCount + ' comments' : 'Add a comment') + '</button>';
    if (box.innerHTML !== html) box.innerHTML = html;
    bindCommentsMore(box, card, post);
  }

  function bindCommentsMore(box, card, post) {
    var btn = box.querySelector('.alixx-comments-more');
    if (!btn) return;
    btn.addEventListener('click', function (event) {
      event.preventDefault();
      openComments(card);
    });
  }

  function loadComments(post) {
    if (commentsCache[post.id]) return Promise.resolve(commentsCache[post.id]);
    return api('/api/posts/' + encodeURIComponent(post.id) + '/comments?limit=2')
      .then(function (res) { return res.ok ? res.json() : { items: [] }; })
      .then(function (data) {
        commentsCache[post.id] = (data && data.items) || [];
        return commentsCache[post.id];
      })
      .catch(function () {
        commentsCache[post.id] = [];
        return [];
      });
  }

  /* ---------- double-tap like ---------- */

  function likeButton(card) {
    return card.querySelector('.alix-post-actions button[aria-label="Like"], .alix-post-actions button[aria-label="Unlike"]');
  }

  function heartBurst(card) {
    var media = card.querySelector('.alix-feed-media, .alix-feed-reel-media');
    if (!media) return;
    var heart = document.createElement('span');
    heart.className = 'alixx-heart';
    heart.innerHTML = '<svg viewBox="0 0 24 24" width="96" height="96" aria-hidden="true"><path fill="#fff" d="M12 21s-7.5-4.6-9.5-9A5.4 5.4 0 0 1 12 5.7 5.4 5.4 0 0 1 21.5 12c-2 4.4-9.5 9-9.5 9Z"/></svg>';
    media.appendChild(heart);
    setTimeout(function () { heart.remove(); }, 700);
  }

  var pendingNav = null;

  function cancelPendingNav() {
    if (pendingNav) {
      clearTimeout(pendingNav);
      pendingNav = null;
    }
  }

  function bindDoubleTap(card) {
    if (card.dataset.alixxTap) return;
    card.dataset.alixxTap = '1';
    var media = card.querySelector('.alix-feed-media, .alix-feed-reel-media');
    if (!media) return;
    var handler = function (event) {
      if (event.target.closest('button')) return;
      var now = Date.now();
      var anchor = event.target.closest('a[href]');
      if (lastTap.card === card && now - lastTap.at < 320) {
        lastTap.at = 0;
        cancelPendingNav();
        if (anchor) event.preventDefault();
        var btn = likeButton(card);
        if (btn && btn.getAttribute('aria-label') === 'Like') btn.click();
        heartBurst(card);
        return;
      }
      lastTap.card = card;
      lastTap.at = now;
      // Card media can be a link (reels). Hold navigation briefly so a second
      // tap can register as a like instead of leaving the feed. Only real taps
      // reach this handler (click); scroll gestures must never navigate.
      if (anchor && anchor.getAttribute('href')) {
        var href = anchor.getAttribute('href');
        event.preventDefault();
        cancelPendingNav();
        pendingNav = setTimeout(function () {
          pendingNav = null;
          if (lastTap.card === card && Date.now() - lastTap.at >= 300) {
            if (typeof window.AlixNav === 'function') window.AlixNav(href);
            else window.location.assign(href);
          }
        }, 300);
      }
    };
    media.addEventListener('click', handler);
  }

  // Navigation is queued from a real click only. Do not cancel it from scroll
  // or touchmove: mobile browsers emit those during normal tap/layout settling
  // and they were swallowing the tap that opens a reel.

  /* ---------- community + discovery modules ---------- */

  function removeModules() {
    document.querySelectorAll('.alixx-modules').forEach(function (el) { el.remove(); });
  }

  function communityModule() {
    var list = items().filter(function (p) { return p.commentCount > 0; }).slice(0, 3);
    if (!list.length) return null;
    var el = document.createElement('section');
    el.className = 'alixx-module alixx-community';
    el.innerHTML = '<div class="alixx-module-head"><span class="alixx-module-kicker">Community</span>' +
      '<h2>Active conversations</h2><p>Posts your community is talking about.</p></div>' +
      list.map(function (p) {
        var author = (p.author && (p.author.fullName || p.author.username)) || 'ALIX';
        var caption = p.caption || 'Shared a moment';
        var thumb = (p.media && p.media[0] && (p.media[0].thumbUrl || p.media[0].url)) || '';
        return '<a class="alixx-community-row" href="/p/' + encodeURIComponent(p.id) + '">' +
          (thumb ? '<img src="' + esc(thumb) + '" alt="" loading="lazy" />' : '<span class="alixx-avatar-fallback">' + esc(author.charAt(0)) + '</span>') +
          '<span class="alixx-community-main"><strong>' + esc(caption.length > 64 ? caption.slice(0, 61) + '…' : caption) + '</strong>' +
          '<span>' + esc(author) + ' · ' + p.commentCount + (p.commentCount === 1 ? ' comment' : ' comments') + '</span></span>' +
          '<span class="alixx-community-go" aria-hidden="true">›</span></a>';
      }).join('');
    return el;
  }

  function loadFollowing() {
    if (followingIds) return Promise.resolve(followingIds);
    if (followingPromise) return followingPromise;
    followingPromise = (me
      ? api('/api/users/' + encodeURIComponent(me.username) + '/following')
        .then(function (res) { return res.ok ? res.json() : { items: [] }; })
        .then(function (data) { return (data && data.items) || []; })
        .catch(function () { return []; })
      : Promise.resolve([])
    ).then(function (list) {
      followingIds = {};
      followingList = list || [];
      list.forEach(function (u) { followingIds[u.id] = u; });
      return list;
    });
    return followingPromise;
  }

  // No suggestions endpoint exists, so discover through real relationships:
  // people who follow the accounts you already follow.
  function loadSuggestions() {
    if (suggestionsTried || suggestionsLoading) return;
    var seeds = followingList.slice(0, 3);
    if (!seeds.length) return;
    suggestionsLoading = true;
    Promise.all(seeds.map(function (u) {
      return api('/api/users/' + encodeURIComponent(u.username) + '/followers')
        .then(function (res) { return res.ok ? res.json() : { items: [] }; })
        .catch(function () { return { items: [] }; });
    })).then(function (lists) {
      var seen = {};
      lists.forEach(function (data) {
        (data.items || []).forEach(function (u) {
          if (!u || !u.id || seen[u.id]) return;
          seen[u.id] = true;
          suggestedCreators.push(u);
        });
      });
    }).then(function () {
      suggestionsLoading = false;
      suggestionsTried = true;
      seenModules.sig = '';
      schedule();
    });
  }

  function discoveryModule() {
    var list = items();
    if (!list.length) return null;
    var seen = {};
    var picks = [];
    list.forEach(function (p) {
      var a = p.author;
      if (!a || !a.id || seen[a.id]) return;
      if (followingIds && followingIds[a.id]) return;
      if (me && a.id === me.id) return;
      seen[a.id] = true;
      picks.push(a);
    });
    suggestedCreators.forEach(function (a) {
      if (!a || !a.id || seen[a.id]) return;
      if (followingIds && followingIds[a.id]) return;
      if (me && (a.id === me.id || a.username === me.username)) return;
      seen[a.id] = true;
      picks.push(a);
    });
    picks = picks.slice(0, 8);
    if (!picks.length) {
      loadSuggestions();
      return null;
    }
    var el = document.createElement('section');
    el.className = 'alixx-module alixx-discover';
    el.innerHTML = '<div class="alixx-module-head"><span class="alixx-module-kicker">Discover</span>' +
      '<h2>People in this community</h2><p>Creators sharing moments you might enjoy.</p></div>' +
      '<div class="alixx-discover-track">' +
      picks.map(function (a) {
        var name = a.fullName || a.username;
        return '<article class="alixx-creator" data-id="' + esc(a.id) + '">' +
          '<a class="alixx-creator-link" href="/u/' + encodeURIComponent(a.username) + '">' +
          (a.avatarUrl ? '<img src="' + esc(a.avatarUrl) + '" alt="' + esc(name) + '" loading="lazy" />' : '<span class="alixx-avatar-fallback">' + esc(String(name).charAt(0)) + '</span>') +
          '<strong>' + esc(a.username) + (a.isVerified ? ' <span class="alixx-verified" aria-label="Verified">✓</span>' : '') + '</strong>' +
          '<span>' + esc(name) + '</span></a>' +
          '<button type="button" class="alixx-follow' + (followStates[a.id] === 'following' || followStates[a.id] === 'requested' ? ' is-on' : '') + '" data-follow="' + esc(a.id) + '">' +
          (followStates[a.id] === 'following' ? 'Following' : followStates[a.id] === 'requested' ? 'Requested' : 'Follow') + '</button>' +
          '</article>';
      }).join('') + '</div>';
    el.querySelectorAll('[data-follow]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-follow');
        var active = followStates[id] === 'following' || followStates[id] === 'requested';
        btn.disabled = true;
        api('/api/users/' + encodeURIComponent(id) + '/follow', { method: active ? 'DELETE' : 'POST' })
          .then(function (res) {
            if (!res.ok) throw new Error('follow failed');
            return res.json().catch(function () { return {}; });
          })
          .then(function (data) {
            var state = (data && data.followState) || (active ? 'none' : 'following');
            followStates[id] = state;
            btn.textContent = state === 'following' ? 'Following' : state === 'requested' ? 'Requested' : 'Follow';
            btn.classList.toggle('is-on', state === 'following' || state === 'requested');
          })
          .catch(function () { btn.textContent = 'Try again'; })
          .then(function () { btn.disabled = false; });
      });
    });
    return el;
  }

  // The modules belong under the feed, never above the stories. React can
  // re-create the feed column inside <main>, which used to leave an existing
  // module wrapper as the first child; keep moving it back behind the feed.
  function ensureModuleOrder() {
    if (!isHome()) return;
    var main = document.querySelector('main');
    var list = document.querySelector('.alix-home-posts');
    var wrap = document.querySelector('.alixx-modules');
    if (!main || !list || !wrap || wrap.parentElement !== main) return;
    var followsFeed = list.compareDocumentPosition(wrap) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (!followsFeed || main.lastElementChild !== wrap) main.appendChild(wrap);
  }

  var modulePlacing = false;
  function placeModules() {
    if (modulePlacing || !isHome()) return;
    var posts = document.querySelector('.alix-home-posts');
    if (!posts) return;
    var cards = Array.prototype.slice.call(posts.querySelectorAll('.alix-feed-card'));
    if (cards.length < 3) return;
    var sig = items().map(function (p) { return p.id; }).join(',') + '|' +
      (followingIds ? Object.keys(followingIds).length : 'x') + '|' + (me ? me.id : '');
    // Mounted at the end of the page shell, outside the feed column React
    // re-renders, so switching tabs does not remove it.
    if (seenModules.sig === sig && document.querySelector('.alixx-modules')) return;
    if (seenModules.sig === sig && seenModules.emptySig === sig) return;
    modulePlacing = true;
    loadFollowing().then(function () {
      if (!isHome()) return;
      var list = document.querySelector('.alix-home-posts');
      if (!list || !list.isConnected) return;
      var host = list.parentElement;
      if (!host) return;
      var liveCards = Array.prototype.slice.call(list.querySelectorAll('.alix-feed-card'));
      if (liveCards.length < 3) return;
      var shell = document.querySelector('main') || host;
      if (shell !== host && !shell.contains(list)) return;
      removeModules();
      var wrap = document.createElement('div');
      wrap.className = 'alixx-modules';
      var community = communityModule();
      if (community) wrap.appendChild(community);
      var discovery = discoveryModule();
      if (discovery) wrap.appendChild(discovery);
      // Append after the feed so the block can never become the leading item
      // of the home page if React replaces the feed column mid-navigation.
      if (wrap.children.length) shell.appendChild(wrap);
      seenModules.sig = sig;
      seenModules.emptySig = wrap.children.length ? '' : sig;
      ensureModuleOrder();
    }).then(function () { modulePlacing = false; });
  }

  /* ---------- skeletons + empty states ---------- */

  // The placeholders hold the feed's footprint from the first paint, so the
  // cards land where the grey blocks were instead of the page jumping.
  function showSkeletons() {
    var posts = document.querySelector('.alix-home-posts');
    if (!posts || posts.querySelector('.alix-feed-card') || posts.querySelector('.alixx-skeleton')) return;
    for (var i = 0; i < 2; i += 1) {
      var sk = document.createElement('div');
      sk.className = 'alixx-skeleton';
      sk.innerHTML = '<div class="alixx-sk-row"><span class="alixx-sk-avatar"></span><span class="alixx-sk-lines"><i></i><i></i></span></div>' +
        '<div class="alixx-sk-media"></div><div class="alixx-sk-line"></div><div class="alixx-sk-line short"></div>';
      posts.appendChild(sk);
    }
  }

  function clearSkeletons() {
    document.querySelectorAll('.alixx-skeleton').forEach(function (el) { el.remove(); });
  }

  function emptyState() {
    var posts = document.querySelector('.alix-home-posts');
    if (!posts) return;
    var following = /following/i.test(activeFilter());
    var hasCards = posts.querySelector('.alix-feed-card');
    var existing = posts.querySelector('.alixx-empty');
    if (!following || hasCards) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var el = document.createElement('div');
    el.className = 'alixx-empty';
    el.innerHTML = '<svg viewBox="0 0 120 90" width="120" height="90" aria-hidden="true">' +
      '<circle cx="60" cy="45" r="34" fill="none" stroke="currentColor" stroke-width="2" opacity=".25"/>' +
      '<circle cx="46" cy="40" r="7" fill="currentColor" opacity=".35"/>' +
      '<circle cx="74" cy="40" r="7" fill="currentColor" opacity=".35"/>' +
      '<path d="M46 58c4 4 8 6 14 6s10-2 14-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".5"/></svg>' +
      '<h3>Your Following feed is quiet</h3>' +
      '<p>Follow people you care about and their new moments will appear here.</p>' +
      '<button type="button" class="alixx-empty-cta">Explore For You</button>';
    el.querySelector('.alixx-empty-cta').addEventListener('click', function () { setFilter('FOR YOU'); });
    posts.appendChild(el);
    clearSkeletons();
  }

  /* ---------- orchestration ---------- */

  var lastSession = 0;
  function loadMe() {
    if (me || Date.now() - lastSession < 60000) return;
    lastSession = Date.now();
    api('/api/auth/session')
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) { me = (data && data.user) || null; })
      .catch(function () {});
  }

  function enhanceCard(card) {
    if (!card.isConnected) return;
    bindDoubleTap(card);
    addWatchReel(card);
    var post = postForCard(card);
    if (!post) return;
    renderComments(card, post);
  }

  /* ---------- watch this exact reel ---------- */

  // The exact id behind a card, read off the React tree that rendered it.
  // Media-URL matching alone can pick the wrong card once reels and posts are
  // interleaved, and a wrong id here would open the wrong video.
  function cardIdentity(card) {
    var keys = Object.keys(card);
    var key = null;
    for (var i = 0; i < keys.length; i += 1) {
      if (/^__reactFiber\$|^__reactInternalInstance\$/.test(keys[i])) { key = keys[i]; break; }
    }
    if (key) {
      var fiber = card[key];
      var depth = 0;
      while (fiber && depth < 40) {
        var props = fiber.memoizedProps;
        if (props) {
          if (props.post && props.post.id) return { kind: 'post', id: props.post.id };
          if (props.reel && props.reel.id) return { kind: 'reel', id: props.reel.id };
        }
        fiber = fiber.return;
        depth += 1;
      }
    }
    var link = card.querySelector('a[href^="/reels/"]');
    if (link) {
      var match = /\/reels\/([^/?#]+)/.exec(link.getAttribute('href') || '');
      if (match) return { kind: 'reel', id: match[1] };
    }
    var post = postForCard(card);
    return post && post.id ? { kind: 'post', id: post.id } : null;
  }

  function addWatchReel(card) {
    var media = card.querySelector('.alix-feed-media');
    if (!media || !card.querySelector('video')) return;
    var identity = cardIdentity(card);
    if (!identity || !identity.id) return;
    var id = identity.id;

    function openPin(event) {
      event.preventDefault();
      event.stopPropagation();
      // The app strips the hash on its own route rewrite, so remember the pin
      // for the reels viewer which reads it once on mount.
      try { sessionStorage.setItem('alix.reel.pin', JSON.stringify({ id: id, at: Date.now() })); } catch (err) {}
      location.href = '/reels/' + encodeURIComponent(id);
    }

    // Reel cards already paint a "Watch reel" pill: make it the button.
    var pill = null;
    Array.prototype.forEach.call(media.querySelectorAll('span'), function (node) {
      if (!pill && /watch reel/i.test(node.textContent || '')) pill = node;
    });
    if (pill) {
      if (pill.dataset.alixWatch) return;
      pill.dataset.alixWatch = '1';
      pill.classList.remove('pointer-events-none');
      pill.classList.add('alixx-watch-reel', 'is-inline');
      pill.setAttribute('role', 'button');
      pill.setAttribute('tabindex', '0');
      pill.setAttribute('aria-label', 'Watch this reel');
      pill.addEventListener('click', openPin);
      pill.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') openPin(event);
      });
      return;
    }
    if (media.querySelector('.alixx-watch-reel')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'alixx-watch-reel';
    btn.setAttribute('aria-label', 'Watch this reel');
    btn.innerHTML = '<span class="alixx-watch-reel-icon" aria-hidden="true">&#9654;</span> Watch reel';
    btn.addEventListener('click', openPin);
    media.appendChild(btn);
  }

  // Media posts carry their own author over the media frame, the way reels
  // do. Video posts additionally get the full reel treatment.
  function markMediaCards() {
    var cards = document.querySelectorAll('.alix-home-posts .alix-feed-card');
    Array.prototype.forEach.call(cards, function (card) {
      var video = card.querySelector('.alix-feed-media video, .alix-feed-reel-media video');
      var media = card.querySelector('.alix-feed-media');
      card.classList.toggle('alix-reel-card', !!video);
      card.classList.toggle('alix-overlay-card', !!media);
      var header = card.querySelector('header');
      if (!media || !header) return;
      // Anchor the overlay to the media frame: reposted cards carry a banner
      // above the video, so the author line must start below it.
      var top = Math.round(media.getBoundingClientRect().top - card.getBoundingClientRect().top);
      header.style.top = Math.max(0, top) + 'px';
    });
  }

  function syncFollowButtons() {
    document.querySelectorAll('.alixx-follow[data-follow]').forEach(function (btn) {
      var state = followStates[btn.getAttribute('data-follow')];
      var following = state === 'following' || state === 'requested';
      var label = state === 'following' ? 'Following' : state === 'requested' ? 'Requested' : 'Follow';
      if (btn.textContent !== label) btn.textContent = label;
      btn.classList.toggle('is-on', following);
    });
  }

  function enhanceAll() {
    if (!isHome()) {
      removeModules();
      return;
    }
    // The page can become Home after client-side navigation (e.g. right after
    // sign-in), so the gesture binds from here as well as from start().
    bindPullToRefresh();
    loadMe();
    enhanceHeader();
    enhanceGreeting();
    enhanceTabs();
    var cards = document.querySelectorAll('.alix-home-posts .alix-feed-card');
    if (cards.length) clearSkeletons();
    markMediaCards();
    Array.prototype.forEach.call(cards, enhanceCard);
    syncFollowButtons();
    emptyState();
    if (cards.length >= 3) placeModules();
    ensureModuleOrder();
  }

  /* ---------- resistive pull-to-refresh ---------- */

  // Deliberately heavy resistance: a short flick never reaches the trigger,
  // only a long, intentional drag from the very top of the feed does.
  var PULL_MAX = 96;
  var PULL_TRIGGER = 78;
  var PULL = { start: null, dist: 0, busy: false, el: null, bound: false };

  function pullNode() {
    if (PULL.el && PULL.el.isConnected) return PULL.el;
    var node = document.createElement('div');
    node.className = 'alixx-pull';
    node.setAttribute('role', 'status');
    node.setAttribute('aria-live', 'polite');
    node.innerHTML = '<span class="alixx-pull-dot" aria-hidden="true"></span>' +
      '<span class="alixx-pull-label">Pull to refresh</span>';
    document.body.appendChild(node);
    PULL.el = node;
    return node;
  }

  function paintPull(dist) {
    var node = pullNode();
    var label = node.querySelector('.alixx-pull-label');
    node.style.opacity = dist > 2 ? '1' : '0';
    node.style.transform = 'translate(-50%, ' + Math.round(dist - 62) + 'px)';
    var ready = dist >= PULL_TRIGGER;
    node.classList.toggle('is-ready', ready);
    if (label) label.textContent = ready ? 'Release to refresh' : 'Pull to refresh';
  }

  function resetPull() {
    PULL.start = null;
    PULL.dist = 0;
    if (PULL.el) {
      PULL.el.style.opacity = '0';
      PULL.el.style.transform = 'translate(-50%, -62px)';
      PULL.el.classList.remove('is-ready');
    }
  }

  function runPullRefresh() {
    var node = pullNode();
    var label = node.querySelector('.alixx-pull-label');
    PULL.busy = true;
    node.classList.add('is-busy');
    node.style.opacity = '1';
    node.style.transform = 'translate(-50%, 6px)';
    if (label) label.textContent = 'Refreshing…';
    // Poking the in-app refresh control only re-renders what is already
    // cached, so a deliberate pull reloads the feed from the server.
    setTimeout(function () {
      try { location.reload(); } catch (err) {}
    }, 420);
  }

  function bindPullToRefresh() {
    if (PULL.bound) return;
    PULL.bound = true;
    document.addEventListener('touchstart', function (event) {
      if (!isHome() || PULL.busy || event.touches.length !== 1) { PULL.start = null; return; }
      if (window.scrollY > 0 || window.__alixStoryOpen) { PULL.start = null; return; }
      PULL.start = event.touches[0].clientY;
      PULL.dist = 0;
    }, { passive: true });

    document.addEventListener('touchmove', function (event) {
      if (PULL.start === null || PULL.busy) return;
      var dy = event.touches[0].clientY - PULL.start;
      if (dy <= 0 || window.scrollY > 0) { resetPull(); return; }
      // Exponential damping: most of the finger travel is swallowed, so the
      // sheet barely moves until the gesture is clearly intentional.
      PULL.dist = PULL_MAX * (1 - Math.exp(-dy / (PULL_MAX * 2.4)));
      if (PULL.dist > 4 && event.cancelable) event.preventDefault();
      paintPull(PULL.dist);
    }, { passive: false });

    document.addEventListener('touchend', function () {
      if (PULL.start === null || PULL.busy) return;
      var hit = PULL.dist >= PULL_TRIGGER;
      if (hit) runPullRefresh();
      else resetPull();
      PULL.start = null;
      PULL.dist = 0;
    }, { passive: true });

    document.addEventListener('touchcancel', function () {
      if (!PULL.busy) resetPull();
    }, { passive: true });
  }

  function start() {
    if (!isHome()) {
      removeModules();
      return;
    }
    showSkeletons();
    bindPullToRefresh();
    setTimeout(enhanceAll, 250);
    setTimeout(enhanceAll, 900);
    setTimeout(placeModules, 1600);
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      enhanceAll();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  window.addEventListener('popstate', function () { setTimeout(start, 300); });

  var mo = new MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true });

  // If a feed re-render removes the community block after the final mutation,
  // put it back once the DOM settles.
  setInterval(function () {
    if (document.hidden) return;
    if (!isHome() || modulePlacing) return;
    if (document.querySelectorAll('.alix-home-posts .alix-feed-card').length < 3) return;
    if (!document.querySelector('.alixx-modules')) {
      seenModules.sig = '';
      seenModules.emptySig = '';
      placeModules();
      return;
    }
    ensureModuleOrder();
  }, 3000);
})();
