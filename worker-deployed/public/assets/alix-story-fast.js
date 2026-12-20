/**
 * ALIX faster stories.
 *
 *  - Preloads the next story media (image or video) while you watch the
 *    current one, so moving forward is instant.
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

  function mediaId(url) {
    var m = /\/media\/([0-9A-Z]{26})/.exec(String(url || ''));
    return m ? m[1] : '';
  }

  var preloadedImages = [];
  function preloadImage(url) {
    if (!url) return;
    try {
      var img = new Image();
      img.decoding = 'async';
      img.src = url;
      preloadedImages.push(img);
      if (preloadedImages.length > 6) preloadedImages.shift();
    } catch (e) {}
  }

  var preloadedVideos = [];
  function preloadVideo(url) {
    if (!url) return;
    try {
      for (var i = 0; i < preloadedVideos.length; i++) {
        if (preloadedVideos[i].__axsfUrl === url) return;
      }
      var v = document.createElement('video');
      v.__axsfUrl = url;
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.src = url;
      v.load();
      preloadedVideos.push(v);
      if (preloadedVideos.length > 3) {
        var old = preloadedVideos.shift();
        try { old.removeAttribute('src'); old.load(); } catch (e) {}
      }
    } catch (e) {}
  }

  function preloadStory(story) {
    if (!story || !story.media || !story.media.url) return;
    if (story.media.kind === 'video') preloadVideo(story.media.url);
    else preloadImage(story.media.url);
  }

  function preloadNext(currentUrl) {
    var list = flatStories();
    var id = mediaId(currentUrl);
    if (!id || !list.length) return;
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (mediaId(list[i].media.url) === id) { idx = i; break; }
    }
    if (idx < 0) return;
    for (var k = 1; k <= 2; k++) preloadStory(list[idx + k]);
  }

  function findStoryByMediaUrl(url) {
    var list = flatStories();
    var id = mediaId(url);
    if (!id) return null;
    for (var i = 0; i < list.length; i++) {
      if (mediaId(list[i].media.url) === id) return list[i];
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

    var img = stage.querySelector('img');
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
      }
      preloadNext(src);
    }

    var video = stage.querySelector('video');
    if (video) {
      var vsrc = video.getAttribute('src') || video.currentSrc || '';
      if (vsrc && stage.getAttribute('data-axsf-vsrc') !== vsrc) {
        stage.setAttribute('data-axsf-vsrc', vsrc);
        preloadNext(vsrc);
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
      if (document.querySelector('.alix-story-viewer')) return;
      var count = 0;
      groups().forEach(function (group) {
        if (count >= 3) return;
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
