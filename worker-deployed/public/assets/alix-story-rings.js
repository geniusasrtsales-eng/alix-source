/* ALIX story indicator rings: shared story state + avatar decorator. */
(function () {
  'use strict';
  if (window.__alixStoryRingsInit) return;
  window.__alixStoryRingsInit = true;

  function usernameFromHref(href) {
    var m = /^\/u\/([^\/?#]+)/.exec(String(href || ''));
    if (!m) {
      try {
        var u = new URL(href, location.href);
        m = /^\/u\/([^\/?#]+)/.exec(u.pathname);
      } catch (e) {}
    }
    if (!m) return '';
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  var state = {
    groups: [],
    byUsername: {},
    byId: {},
    byGroupId: {},
    meUsername: '',
    loaded: false,
    set: function (groups) {
      state.groups = Array.isArray(groups) ? groups : [];
      var byUsername = {};
      var byId = {};
      var byGroupId = {};
      var now = Date.now();
      state.groups.forEach(function (group) {
        if (!group || !group.author) return;
        var stories = (group.stories || []).filter(function (st) {
          if (!st) return false;
          if (st.expiresAt) {
            var exp = Date.parse(st.expiresAt);
            if (isFinite(exp) && exp <= now) return false;
          }
          return true;
        });
        if (!stories.length) return;
        var username = String(group.author.username || '');
        if (group.communityGroup && group.communityGroup.id) {
          byGroupId[group.communityGroup.id] = { group: group.communityGroup, stories: stories };
          return;
        }
        if (!username) return;
        var hasUnseen = group.hasUnseen;
        if (typeof hasUnseen !== 'boolean') {
          hasUnseen = stories.some(function (st) { return !st.viewedByMe; });
        } else if (!hasUnseen) {
          hasUnseen = stories.some(function (st) { return !st.viewedByMe; });
        }
        var entry = {
          username: username,
          userId: group.author.id || '',
          author: group.author,
          stories: stories,
          hasUnseen: hasUnseen
        };
        byUsername[username.toLowerCase()] = entry;
        if (entry.userId) byId[entry.userId] = entry;
      });
      state.byUsername = byUsername;
      state.byId = byId;
      state.byGroupId = byGroupId;
      state.loaded = true;
      updateAllDecorated();
      try { window.dispatchEvent(new CustomEvent('alix-stories-updated')); } catch (e) {}
    },
    find: function (username, userId) {
      if (username) {
        var entry = state.byUsername[String(username).toLowerCase()];
        if (entry) return entry;
      }
      if (userId && state.byId[userId]) return state.byId[userId];
      return null;
    },
    statusForGroup: function (groupId) {
      var entry = state.byGroupId[groupId];
      if (!entry) return null;
      var active = entry.stories.filter(function (story) { return !story.expiresAt || Date.parse(story.expiresAt) > Date.now(); });
      if (!active.length) return null;
      return active.some(function (story) { return !story.viewedByMe; }) ? 'unseen' : 'seen';
    },
    statusFor: function (username, userId) {
      var entry = state.find(username, userId);
      if (!entry) return null;
      var active = entry.stories.filter(function (story) { return !story.expiresAt || Date.parse(story.expiresAt) > Date.now(); });
      if (!active.length) return null;
      var own = state.meUsername && String(entry.username).toLowerCase() === state.meUsername;
      if (own) return 'unseen';
      return active.some(function(story) { return !story.viewedByMe; }) ? 'unseen' : 'seen';
    }
  };
  window.AlixStoryState = state;

  if (!window.AlixStories) window.AlixStories = {};
  window.AlixStories.open = function (detail) {
    try {
      window.dispatchEvent(new CustomEvent('alix-story-open', { detail: detail || {} }));
    } catch (e) {}
  };
  window.AlixStories.getGroups = function () { return state.groups; };
  window.AlixStories.getStatus = function (username, userId) { return state.statusFor(username, userId); };

  function applyStatus(el, username) {
    if (!el || !username) return;
    applyRing(el, state.statusFor(username), 'data-story-user', username);
  }
  function applyRing(el, status, attribute, value) {
    var prev = el.getAttribute('data-alix-story-status') || '';
    if (status) {
      if (el.getAttribute(attribute) !== value) el.setAttribute(attribute, value);
      if (!el.hasAttribute('data-alix-story-avatar')) el.setAttribute('data-alix-story-avatar', '1');
      if (!el.classList.contains('alix-story-avatar')) el.classList.add('alix-story-avatar');
      if (status === 'unseen') {
        if (!el.classList.contains('is-unseen')) el.classList.add('is-unseen');
        if (el.classList.contains('is-seen')) el.classList.remove('is-seen');
      } else {
        if (!el.classList.contains('is-seen')) el.classList.add('is-seen');
        if (el.classList.contains('is-unseen')) el.classList.remove('is-unseen');
      }
      if (prev !== status) el.setAttribute('data-alix-story-status', status);
    } else {
      // Keep the binding marker, but remove every ring style so the avatar behaves normally.
      if (el.classList.contains('alix-story-avatar')) el.classList.remove('alix-story-avatar');
      if (el.classList.contains('is-unseen')) el.classList.remove('is-unseen');
      if (el.classList.contains('is-seen')) el.classList.remove('is-seen');
      if (prev) el.removeAttribute('data-alix-story-status');
    }
  }

  function pickAvatarInside(container) {
    if (!container) return null;
    if (container.matches && (container.tagName === 'IMG' || container.hasAttribute('data-alix-story-avatar'))) return container;
    var marked = container.querySelector('[data-alix-story-avatar]');
    if (marked) return marked;
    var img = container.querySelector('img.rounded-full, img[class*="rounded-full"]');
    if (img) return img;
    img = container.querySelector('img');
    if (img) {
      var cls = String(img.className || '');
      if (cls.indexOf('axr-avatar') !== -1 || cls.indexOf('rounded-full') !== -1) return img;
    }
    var span = container.querySelector('span[aria-hidden="true"]');
    if (span && String(span.className || '').indexOf('rounded-full') !== -1) return span;
    return null;
  }

  function decorate(root) {
    if (!root || !root.querySelectorAll) return;
    // Explicitly marked avatars (React Ke with storyUser, reels, chat story cards).
    var marked = root.querySelectorAll('[data-alix-story-avatar], [data-story-user]');
    Array.prototype.forEach.call(marked, function (node) {
      var username = node.getAttribute('data-story-user') || '';
      if (!username) {
        var link = node.closest ? node.closest('a[href^="/u/"]') : null;
        if (link) username = usernameFromHref(link.getAttribute('href'));
      }
      if (!username) return;
      var avatar = pickAvatarInside(node);
      if (avatar) applyStatus(avatar, username);
      if (avatar !== node && node.classList && node.classList.contains('alix-story-avatar')) {
        node.classList.remove('alix-story-avatar', 'is-unseen', 'is-seen');
      }
    });
    root.querySelectorAll('[data-story-group]').forEach(function (node) {
      var groupId = node.getAttribute('data-story-group');
      if (groupId) applyRing(node, state.statusForGroup(groupId), 'data-story-group', groupId);
    });
    root.querySelectorAll('[data-alix-message-group-story]').forEach(function (button) {
      var groupId = button.dataset.alixMessageGroupStory;
      var entry = state.byGroupId[groupId];
      var status = state.statusForGroup(groupId);
      var name = (entry && entry.group.title) || button.dataset.alixGroupName || 'group';
      var label = status ? 'View ' + (status === 'unseen' ? 'new ' : '') + name + ' story' : 'Preview group ' + name;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    });
    root.querySelectorAll('[data-alix-message-story]').forEach(function (button) {
      var username = button.dataset.alixMessageStory;
      var status = state.statusFor(username);
      var label = status ? 'View ' + (status === 'unseen' ? 'new ' : '') + 'story by ' + username : 'Preview profile of ' + username;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    });
    // Profile links: the avatar inside an anchor to /u/<username>.
    var anchors = root.querySelectorAll('a[href^="/u/"]');
    Array.prototype.forEach.call(anchors, function (anchor) {
      var username = usernameFromHref(anchor.getAttribute('href'));
      if (!username) return;
      var avatar = pickAvatarInside(anchor);
      if (!avatar) return;
      applyStatus(avatar, username);
    });
  }

  function updateAllDecorated() {
    if (!document.body) return;
    decorate(document);
  }

  var scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      updateAllDecorated();
    });
  }

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var target = event.target;
    if (!target || !target.closest) return;
    var groupButton = target.closest('[data-alix-message-group-story]');
    var groupAvatar = target.closest('[data-story-group]');
    var groupId = groupButton ? groupButton.dataset.alixMessageGroupStory : groupAvatar && groupAvatar.dataset.storyGroup;
    if (groupId && state.statusForGroup(groupId)) {
      event.preventDefault(); event.stopPropagation();
      if (event.stopImmediatePropagation) event.stopImmediatePropagation();
      window.AlixStories.open({ groupId: groupId });
      return;
    }
    var button = target.closest('[data-alix-message-story]');
    var avatar = target.closest('.alix-story-avatar');
    if (!button && !avatar) return;
    var username = button ? button.dataset.alixMessageStory : avatar.getAttribute('data-story-user') || '';
    if (!username) {
      var link = avatar.closest('a[href^="/u/"]');
      if (link) username = usernameFromHref(link.getAttribute('href'));
    }
    if (!username) return;
    var entry = state.find(username);
    if (!entry || !state.statusFor(username)) return; // normal avatar behaviour
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    window.AlixStories.open({ username: entry.username, userId: entry.userId });
  }, true);

  if (!state.meUsername) {
    fetch('/api/auth/session', { credentials: 'include', headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var user = data && (data.user || data);
        if (user && user.username) {
          state.meUsername = String(user.username).toLowerCase();
          updateAllDecorated();
        }
      })
      .catch(function () {});
  }

  function startObserver() {
    if (!document.documentElement) return;
    var initial = window.AlixStoryGroups;
    if (Array.isArray(initial) && initial.length && !state.loaded) state.set(initial);
    if (window.MutationObserver) {
      var observer = new MutationObserver(function () {
        scheduleScan();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href', 'class', 'style', 'data-story-user', 'data-story-group']
      });
    }
    // Also rescan when navigation happens or story state changes.
    window.addEventListener('popstate', scheduleScan);
    window.addEventListener('alix-stories-updated', function () { /* state.set already updated */ });
    if (document.body) updateAllDecorated();
    else document.addEventListener('DOMContentLoaded', updateAllDecorated, { once: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserver, { once: true });
  else startObserver();
  // Observe immediately for elements React renders before DOMContentLoaded fires.
  document.addEventListener('DOMContentLoaded', scheduleScan, { once: true });
})();
