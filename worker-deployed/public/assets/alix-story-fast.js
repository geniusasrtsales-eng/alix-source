/**
 * ALIX faster stories.
 *
 *  - Warms the next story image or video poster after the current media is ready.
 *  - Warms up the first story images of the tray in the background.
 *  - Shows the small thumbnail behind the full image until it finishes loading,
 *    and asks the browser to load the current story with high priority.
 *  - Loads the first story avatars in the tray eagerly.
 */
(function () {
  'use strict';
  if (window.__alixStoryFast) return;
  window.__alixStoryFast = true;

  function groups() {
    var state = window.AlixStoryState;
    if (state && Array.isArray(state.groups) && state.groups.length) return state.groups;
    return Array.isArray(window.AlixStoryGroups) ? window.AlixStoryGroups : [];
  }

  function flatStories() {
    var out = [];
    groups().forEach(function (group) {
      if (!group || !Array.isArray(group.stories)) return;
      group.stories.forEach(function (story) {
        if (story && story.media) out.push(story);
      });
    });
    return out;
  }

  function mediaKey(url) {
    try { return new URL(url, location.origin).href; } catch (_) { return ''; }
  }

  var preloadedImages = new Map();
  function mayPrefetch() {
    return !document.hidden && !navigator.connection?.saveData &&
      !/^(slow-)?2g$/.test(navigator.connection?.effectiveType || '');
  }

  function preloadImage(url) {
    if (!url || !mayPrefetch()) return;
    var key = mediaKey(url);
    if (!key || preloadedImages.has(key)) return;
    var img = new Image();
    img.fetchPriority = 'low';
    img.decoding = 'async';
    preloadedImages.set(key, img);
    img.onerror = function () {
      if (preloadedImages.get(key) === img) preloadedImages.delete(key);
    };
    img.src = url;
    if (preloadedImages.size > 12) preloadedImages.delete(preloadedImages.keys().next().value);
  }

  function preloadStory(story) {
    var media = story?.media;
    if (!media) return;
    // Never start a competing speculative video download.
    preloadImage(media.kind === 'video' ? (media.thumbUrl || media.posterUrl) : media.url);
  }

  function preloadNext(currentUrl) {
    if (!mayPrefetch()) return;
    var list = flatStories();
    var key = mediaKey(currentUrl);
    var idx = key ? list.findIndex(story => mediaKey(story.media.url) === key) : -1;
    if (idx >= 0) preloadStory(list[idx + 1]);
  }

  function findStoryByMediaUrl(url) {
    var list = flatStories();
    var id = mediaKey(url);
    if (!id) return null;
    for (var i = 0; i < list.length; i++) {
      if (mediaKey(list[i].media.url) === id) return list[i];
    }
    return null;
  }

  function revealImage(img, stage) {
    img.style.opacity = '1';
    stage.style.backgroundImage = '';
  }

  function decorateViewer() {
    var viewer = document.querySelector('.alix-story-viewer');
    if (!viewer) {
      if (warmTimer) { clearTimeout(warmTimer); warmTimer = null; }
      return;
    }
    var stage = viewer.querySelector('.alix-story-stage');
    if (!stage) return;

    var img = stage.querySelector('img[data-alix-story-media]');
    if (img) {
      var src = img.getAttribute('src') || '';
      if (src && stage.getAttribute('data-axsf-src') !== src) {
        stage.setAttribute('data-axsf-src', src);
        stage.style.backgroundImage = '';
        img.style.opacity = '';
        img.style.transition = '';
        img.setAttribute('loading', 'eager');
        img.setAttribute('decoding', 'async');
        try { img.fetchPriority = 'high'; } catch (e) {}

        var story = findStoryByMediaUrl(src);
        var thumb = story && story.media ? story.media.thumbUrl : '';
        if (thumb && src.indexOf('variant=thumb') === -1) {
          stage.style.backgroundImage = 'url("' + thumb + '")';
          stage.style.backgroundSize = 'cover';
          stage.style.backgroundPosition = 'center';
          if (!(img.complete && img.naturalWidth)) {
            img.style.transition = 'opacity .22s ease';
            img.style.opacity = '0';
            img.addEventListener('load', function () { revealImage(img, stage); }, { once: true });
            img.addEventListener('error', function () { revealImage(img, stage); }, { once: true });
          }
        }
        if (img.complete && img.naturalWidth) preloadNext(src);
        else img.addEventListener('load', function () {
          if (img.isConnected && img.getAttribute('src') === src) preloadNext(src);
        }, { once: true });
      }
    }

    var video = stage.querySelector('video[data-alix-story-media]');
    if (video) {
      var vsrc = video.getAttribute('src') || video.currentSrc || '';
      if (vsrc && stage.getAttribute('data-axsf-vsrc') !== vsrc) {
        stage.setAttribute('data-axsf-vsrc', vsrc);
        if (video.readyState >= 2) preloadNext(vsrc);
        else video.addEventListener('loadeddata', function () {
          if (video.isConnected && video.getAttribute('src') === vsrc) preloadNext(vsrc);
        }, { once: true });
      }
    }
  }

  function decorateTray() {
    var items = document.querySelectorAll('.alix-stories-track .alix-story-item img');
    for (var i = 0; i < items.length && i < 6; i++) {
      var img = items[i];
      if (img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager');
      if (!img.hasAttribute('fetchpriority')) img.setAttribute('fetchpriority', 'high');
    }
  }

  // Warm the first story image of the first few groups so the first tap
  // opens without a black frame.
  var warmTimer = null;
  function warmFirstStories() {
    if (warmTimer) return;
    warmTimer = setTimeout(function () {
      warmTimer = null;
      if (document.querySelector('.alix-story-viewer') || !document.querySelector('.alix-stories-track') || !mayPrefetch()) return;
      var count = 0;
      groups().forEach(function (group) {
        if (count >= 2) return;
        var list = (group && group.stories) || [];
        if (!list.length) return;
        count += 1;
        preloadStory(list[0]);
      });
    }, 1200);
  }

  var queued = false;
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      decorateViewer();
      decorateTray();
    });
  }

  window.addEventListener('alix-stories-updated', function () {
    queue();
    warmFirstStories();
  });

  if (window.MutationObserver && document.body) {
    new MutationObserver(queue).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src']
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue, { once: true });
  else queue();
  warmFirstStories();
})();
