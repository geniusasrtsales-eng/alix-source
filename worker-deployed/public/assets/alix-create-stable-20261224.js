import { filters, filterCss, frameImage } from "./alix-media-edit.mjs?v=1";
import { musicCatalog } from "./alix-studio-music-cc0-20261223.mjs";
/**
 * ALIX Create studio controller.
 * Real flows only: uploads, image editing, drafts and publishing all use the
 * live API. No placeholder buttons.
 */
(function () {
  'use strict';

  var root = document.getElementById('cs-root');
  if (!root) return;
  var mediaInput = document.getElementById('cs-file');
  var pickerMedia = null;

  var API = '/api';
  var MAX_IMAGES = 10;
  var TEXT_BG = [
    { name: 'Navy', bg: '#0b1b33', color: '#ffffff' },
    { name: 'ALIX blue', bg: '#1463e0', color: '#ffffff' },
    { name: 'Green', bg: '#0e9f76', color: '#ffffff' },
    { name: 'Sunset', bg: '#b23a48', color: '#ffffff' },
    { name: 'Amber', bg: '#b7791f', color: '#ffffff' },
    { name: 'Purple', bg: '#7c3aed', color: '#ffffff' },
    { name: 'Pink', bg: '#db2777', color: '#ffffff' },
    { name: 'Teal', bg: '#0f766e', color: '#ffffff' },
    { name: 'Black', bg: '#111827', color: '#ffffff' },
    { name: 'Soft', bg: '#eef2f7', color: '#0b1b33' }
  ];
  var TAG_SUGGESTIONS = ['#alix', '#community', '#campus', '#today', '#news', '#creators'];

  var FORMATS = [
    { id: 'post', title: 'Post', desc: 'Share photos or a video with a caption.' },
    { id: 'carousel', title: 'Carousel', desc: 'Swipe through up to 10 photos or videos.' },
    { id: 'story', title: 'Story', desc: 'A photo or video that lasts 24 hours.' },
    { id: 'reel', title: 'Reel', desc: 'A short vertical video with sound.' },
    { id: 'text', title: 'Text post', desc: 'Write an update without media.' }
  ];

  var state = {
    user: null,
    view: 'dashboard',
    drafts: [],
    draftsLoading: true,
    draftsError: '',
    type: 'post',
    draftId: null,
    caption: '',
    circles: [], visibility: 'public',
    location: '',
    overlayText: '',
    audioTitle: '',
    altText: '',
    musicId: '',
    musicSearch: '',
    textBg: 0,
    media: [],
    publishing: false,
    savingDraft: false,
    saveState: '',
    saveKind: '',
    dirty: false,
    success: null,
    edit: null,
    uid: 0
  };

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function svg(path, extra) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + path + '</svg>';
  }

  var ICON = {
    back: svg('<path d="M21 12H4m7-7-7 7 7 7"/>'),
    pin: svg('<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'),
    music: svg('<path d="M9 18V5l11-2v13M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0ZM20 16a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18m0-18a15 15 0 0 0 0 18"/>'),
    settings: svg('<path d="m9 3 1 2h4l1-2 3 2v3l2 1 1 3-2 2v3l-3 2-2-1h-4l-2 1-3-2v-3l-2-2 1-3 2-1V5z"/><circle cx="12" cy="11.5" r="2.8"/>'),
    camera: svg('<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>'),
    stack: svg('<rect x="3" y="3" width="13" height="13" rx="3"/><path d="M20 8v9a3 3 0 0 1-3 3H8"/>'),
    next: svg('<path d="m9 5 7 7-7 7"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    image: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.6"/><path d="m21 15-5-5L5 21"/>'),
    video: svg('<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3z"/>'),
    layers: svg('<path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>'),
    story: svg('<circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="3"/>'),
    reel: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m10 8 6 4-6 4z"/>'),
    text: svg('<path d="M5 6h14M12 6v13M8 19h8"/>'),
    trash: svg('<path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/>'),
    edit: svg('<path d="M4 20h4L20 8l-4-4L4 16z"/>'),
    up: svg('<path d="m6 15 6-6 6 6"/>'),
    down: svg('<path d="m6 9 6 6 6-6"/>'),
    pause: svg('<path d="M8 5v14M16 5v14"/>'),
    check: svg('<path d="m5 12 5 5L20 7"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    upload: svg('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
    rotate: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    flip: svg('<path d="M12 3v18M7 7 3 12l4 5M17 7l4 5-4 5"/>'),
    draft: svg('<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>')
  };

  function formatFor(id) {
    for (var i = 0; i < FORMATS.length; i++) if (FORMATS[i].id === id) return FORMATS[i];
    return FORMATS[0];
  }

  function formatIcon(id) {
    return ICON[id] || ICON.image;
  }

  function toast(text, kind) {
    var host = document.getElementById('cs-toasts');
    if (!host) {
      host = document.createElement('div');
      host.id = 'cs-toasts';
      host.className = 'cs-toasts';
      document.body.appendChild(host);
    }
    var t = document.createElement('div');
    t.className = 'cs-toast' + (kind ? ' is-' + kind : '');
    t.innerHTML = '<span>' + esc(text) + '</span>';
    host.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3800);
  }

  async function api(path, options) {
    var opts = Object.assign({ credentials: 'include', headers: { accept: 'application/json' } }, options || {});
    if (opts.body && typeof opts.body !== 'string' && !(opts.body instanceof FormData)) {
      opts.headers = Object.assign({ 'content-type': 'application/json' }, opts.headers);
      opts.body = JSON.stringify(opts.body);
    }
    var res = await fetch(API + path, opts);
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      var msg = (data && data.error && (data.error.message || data.error)) || ('Request failed (' + res.status + ')');
      throw new Error(typeof msg === 'string' ? msg : 'Request failed');
    }
    return data;
  }

  function timeAgo(value) {
    var t = typeof value === 'number' ? value : Date.parse(value);
    if (!t) return '';
    var sec = Math.max(1, Math.round((Date.now() - t) / 1000));
    if (sec < 60) return 'just now';
    var min = Math.round(sec / 60);
    if (min < 60) return min + 'm ago';
    var hr = Math.round(min / 60);
    if (hr < 24) return hr + 'h ago';
    var d = Math.round(hr / 24);
    if (d < 30) return d + 'd ago';
    return new Date(t).toLocaleDateString();
  }

  function isSingleType(type) {
    return type === 'story' || type === 'reel';
  }

  function acceptsFor(type) {
    if (type === 'reel') return 'video/mp4,video/webm,video/quicktime,.mov';
    return 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif,video/mp4,video/webm,video/quicktime,.mov';
  }

  function purposeFor(type) {
    if (type === 'story') return 'story';
    if (type === 'reel') return 'reel';
    return 'post';
  }

  function openMediaPicker(camera) {
    if (!mediaInput || state.view !== 'editor' || state.publishing || state.type === 'text') return;
    pickerMedia = state.media;
    mediaInput.accept = camera ? (state.type==='reel'?'video/*':'image/*') : acceptsFor(state.type);
    if (camera) mediaInput.setAttribute('capture','environment');
    else mediaInput.removeAttribute?.('capture');
    mediaInput.multiple = !camera && !isSingleType(state.type);
    mediaInput.value = '';
    mediaInput.click();
  }

  if (mediaInput) mediaInput.addEventListener('change', function () {
    var media = pickerMedia;
    pickerMedia = null;
    if (state.view === 'editor' && media === state.media && !state.publishing) {
      addFiles(mediaInput.files);
    }
    mediaInput.value = '';
  });

  function allUploaded() {
    if (state.type === 'text') return true;
    if (!state.media.length) return false;
    for (var i = 0; i < state.media.length; i++) {
      if (state.media[i].status !== 'done' || !state.media[i].mediaId) return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* data                                                                */
  /* ------------------------------------------------------------------ */

  async function loadSession() {
    try {
      var data = await api('/auth/session');
      state.user = (data && data.user) || null;
    } catch (e) {
      state.user = null;
    }
  }

  async function loadDrafts() {
    if (!state.user) { state.draftsLoading = false; return; }
    state.draftsLoading = true;
    state.draftsError = '';
    render();
    try {
      var data = await api('/studio/drafts');
      state.drafts = (data && data.items) || [];
    } catch (e) {
      state.drafts = [];
      state.draftsError = e.message || 'Could not load drafts';
    } finally {
      state.draftsLoading = false;
      render();
    }
  }

  function resetEditor() {
    state.media.forEach(function (m) {
      if (m.conversionController) m.conversionController.abort();
      if (m.previewUrl && m.previewUrl.indexOf('blob:') === 0) {
        try { URL.revokeObjectURL(m.previewUrl); } catch (e) {}
      }
    });
    state.type = 'post';
    state.draftId = null;
    state.caption = '';
    state.musicId = '';
    state.visibility = 'public';
    state.location = '';
    state.overlayText = '';
    state.audioTitle = '';
    state.altText = '';
    state.textBg = 0;
    state.media = [];
    state.dirty = false;
    state.saveState = '';
    state.saveKind = '';
    state.publishing = false;
    state.savingDraft = false;
    state.success = null;
    state.edit = null;
  }

  function startFormat(type) {
    if (type === 'story') { window.location.assign('/?create=story'); return; }
    resetEditor();
    state.type = type;
    state.view = 'editor';
    render();
    window.scrollTo(0, 0);
  }

  function openDraft(id) {
    var draft = null;
    for (var i = 0; i < state.drafts.length; i++) if (state.drafts[i].id === id) draft = state.drafts[i];
    if (!draft) return;
    resetEditor();
    var p = draft.payload || {};
    state.type = ['post', 'carousel', 'story', 'reel', 'text'].indexOf(draft.type) !== -1 ? draft.type : 'post';
    state.draftId = draft.id;
    state.caption = p.caption || '';
    state.musicId = musicCatalog.some(m=>m.id===p.musicId)?p.musicId:'';
    state.visibility = /^circle:[A-Z0-9]{26}$/.test(p.visibility) || ['public','followers','private'].includes(p.visibility) ? p.visibility : 'private';
    state.location = p.location || '';
    state.overlayText = p.overlayText || '';
    state.audioTitle = p.audioTitle || '';
    state.textBg = typeof p.textBg === 'number' ? p.textBg : 0;
    state.media = (Array.isArray(p.media) ? p.media : []).map(function (m) {
      return {
        localId: 'd' + (++state.uid),
        file: null,
        kind: m.kind || 'image',
        name: m.name || 'media',
        previewUrl: m.url || m.previewUrl || '',
        width: m.width || null,
        height: m.height || null,
        durationMs: m.durationMs || null,
        status: m.mediaId && m.url ? 'done' : 'error',
        progress: m.mediaId && m.url ? 100 : 0,
        mediaId: m.mediaId || '',
        uploadedUrl: m.url || '',
        error: m.mediaId && m.url ? '' : 'This file is not uploaded. Add it again.',
        altText: m.altText || ''
      };
    });
    state.view = 'editor';
    render();
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ */
  /* media uploads                                                       */
  /* ------------------------------------------------------------------ */

  var FILE_TYPES = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    gif: 'image/gif', heic: 'image/heic', heif: 'image/heif', mp4: 'video/mp4',
    webm: 'video/webm', mov: 'video/quicktime'
  };

  function fileMime(file) {
    var mime = (file.type || '').toLowerCase();
    if (mime && mime !== 'application/octet-stream') return mime;
    var ext = (file.name || '').split('.').pop().toLowerCase();
    return Object.prototype.hasOwnProperty.call(FILE_TYPES, ext) ? FILE_TYPES[ext] : '';
  }

  function convertPhoto(item) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var settled = false;
      function finish(blob) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        img.onload = img.onerror = null;
        if (!blob || blob.type !== 'image/jpeg') {
          reject(new Error('This HEIC photo could not be opened. Try sharing it as a JPG and adding it again.'));
        } else if (blob.size > 10 * 1024 * 1024) {
          reject(new Error('The converted photo is larger than 10 MB. Try a smaller photo.'));
        } else {
          resolve(new File([blob], (item.name.replace(/\.[^.]+$/, '') || 'photo') + '.jpg', { type: 'image/jpeg' }));
        }
      }
      var timer = setTimeout(function () { finish(null); }, 6000);
      img.onerror = function () { finish(null); };
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          var scale = Math.min(1, 2560 / Math.max(img.naturalWidth, img.naturalHeight));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(finish, 'image/jpeg', 0.88);
        } catch (e) { finish(null); }
      };
      img.src = item.previewUrl;
    });
  }

  function updateTileProgress(localId, pct, label) {
    var tile = root.querySelector('.cs-tile[data-tile="' + localId + '"]');
    if (!tile) return;
    var status = tile.querySelector('.cs-tile-status');
    if (!status) return;
    var bar = status.querySelector('.cs-progress i');
    if (bar) bar.style.width = Math.max(0, Math.min(100, pct || 0)) + '%';
    var text = status.querySelector('.cs-status-text');
    if (text && label) text.textContent = label;
  }

  function probe(item) {
    return new Promise(function (resolve) {
      if (item.kind === 'image') {
        var img = new Image();
        function done() {
          clearTimeout(timer);
          img.onload = img.onerror = null;
          resolve();
        }
        var timer = setTimeout(done, 4000);
        img.onload = function () {
          item.width = img.naturalWidth || null;
          item.height = img.naturalHeight || null;
          done();
        };
        img.onerror = done;
        img.src = item.previewUrl;
      } else {
        var v = document.createElement('video');
        var settled = false;
        function done() {
          if (settled) return;
          settled = true;
          item.width = v.videoWidth || null;
          item.height = v.videoHeight || null;
          item.durationMs = v.duration && isFinite(v.duration) ? Math.round(v.duration * 1000) : null;
          resolve();
        }
        v.preload = 'metadata';
        v.onloadedmetadata = done;
        v.onerror = done;
        setTimeout(done, 4000);
        v.src = item.previewUrl;
      }
    });
  }

  function uploadItem(item) {
    if (!item || !item.file) return;
    item.status = 'uploading';
    item.progress = 0;
    item.error = '';
    updateTileProgress(item.localId, 0, 'Uploading…');
    var form = new FormData();
    form.append('file', item.file, item.name || 'upload');
    form.append('purpose', purposeFor(state.type));
    form.append('kind', item.kind);
    if (item.thumbnail) form.append('thumbnail', item.thumbnail, 'thumbnail.jpg');
    if (item.width) form.append('width', String(item.width));
    if (item.height) form.append('height', String(item.height));
    if (item.durationMs) form.append('durationMs', String(item.durationMs));
    if (state.type === 'post' || state.type === 'carousel') {
      if (state.altText && state.media.length === 1) form.append('altText', state.altText);
    }
    var xhr = new XMLHttpRequest();
    xhr.open('POST', API + '/media/upload');
    xhr.withCredentials = true;
    xhr.timeout = 180000;
    xhr.upload.onprogress = function (ev) {
      if (!ev.lengthComputable) return;
      item.progress = Math.round((ev.loaded / ev.total) * 100);
      updateTileProgress(item.localId, item.progress, 'Uploading ' + item.progress + '%');
    };
    xhr.onload = function () {
      var body = null;
      try { body = JSON.parse(xhr.responseText || '{}'); } catch (e) { body = null; }
      var record = body && (body.media || (body.data && (body.data.media || body.data)) || body);
      if (xhr.status >= 200 && xhr.status < 300 && record && record.id) {
        item.mediaId = record.id;
        item.uploadedUrl = record.url || '';
        item.thumbUrl = record.thumbUrl || '';
        item.status = 'done';
        item.progress = 100;
        item.error = '';
        if (state.media.indexOf(item) === -1) return;
        state.dirty = true;
        render();
      } else {
        item.status = 'error';
        item.error = (body && body.error && (body.error.message || body.error)) || ('Upload failed (' + xhr.status + ')');
        render();
      }
    };
    xhr.onerror = function () {
      item.status = 'error';
      item.error = 'Network error. Check your connection and retry.';
      render();
    };
    xhr.ontimeout = function () {
      if (!state.media.includes(item)) return;
      item.status = 'error';
      item.error = 'The upload timed out. Check your connection and try again.';
      render();
    };
    xhr.send(form);
  }

  async function startItem(item) {
    if (item.needsConversion) {
      try {
        var converted;
        if (item.conversionType === 'video') {
          item.conversionController = new AbortController();
          var converter = await import('/assets/alix-mov-converter-stable-20261224.mjs');
          if (!state.media.includes(item)) return;
          converted = await converter.convertMovToMp4(item.file, {
            signal: item.conversionController.signal,
            onProgress: function (progress, label) {
              if (!state.media.includes(item)) return;
              item.prepareLabel = label + (progress == null ? '' : ' ' + progress + '%');
              updateTileProgress(item.localId, progress, item.prepareLabel);
            }
          });
        } else {
          converted = await convertPhoto(item);
        }
        if (!state.media.includes(item)) return;
        URL.revokeObjectURL(item.previewUrl);
        item.file = converted;
        item.name = converted.name;
        item.previewUrl = URL.createObjectURL(converted);
        item.needsConversion = false;
      } catch (e) {
        if (!state.media.includes(item)) return;
        item.status = 'error';
        item.error = e.message;
        render();
        return;
      } finally {
        item.conversionController = null;
      }
    }
    var thumbnail = item.kind === 'video' && window.AlixThumbs && window.AlixThumbs.extractFromFile
      ? Promise.race([
          window.AlixThumbs.extractFromFile(item.file).catch(function () { return null; }),
          new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 3000); })
        ])
      : Promise.resolve(null);
    var results = await Promise.all([probe(item), thumbnail]);
    item.thumbnail = results[1];
    if (state.media.indexOf(item) === -1) return;
    uploadItem(item);
  }

  function addFiles(fileList) {
    if (state.type === 'text') return;
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var single = isSingleType(state.type);
    if (single) {
      files = [files[files.length - 1]];
    } else if (state.media.length + files.length > MAX_IMAGES) {
      files = files.slice(0, Math.max(0, MAX_IMAGES - state.media.length));
      toast('You can add up to ' + MAX_IMAGES + ' items.');
    }
    var added = [];
    files.forEach(function (file) {
      var mime = fileMime(file);
      var heic = /^image\/(heic|heif)$/.test(mime);
      var mov = mime === 'video/quicktime' || /\.mov$/i.test(file.name || '');
      var kind = mov || /^video\/(mp4|webm)$/.test(mime) ? 'video' :
        heic || /^image\/(jpeg|png|webp|gif)$/.test(mime) ? 'image' : '';
      if (!kind) { toast('Use MP4 or WebM video, or a JPG, PNG, WebP, GIF or HEIC image.'); return; }
      if (state.type === 'reel' && kind !== 'video') { toast('Reels need an MP4 or WebM video.'); return; }
      if (kind === 'video' && file.size > 100 * 1024 * 1024) { toast('Videos must be 100 MB or smaller.'); return; }
      if (kind === 'image' && file.size > 10 * 1024 * 1024) { toast('Images must be 10 MB or smaller.'); return; }
      if (mime !== file.type) file = new File([file], file.name, { type: mime });
      if (single) {
        state.media.forEach(function (m) {
          if (m.conversionController) m.conversionController.abort();
          if (m.previewUrl && m.previewUrl.indexOf('blob:') === 0) URL.revokeObjectURL(m.previewUrl);
        });
        state.media = [];
      }
      var item = {
        localId: 'm' + (++state.uid),
        file: file,
        needsConversion: heic || mov,
        conversionType: mov ? 'video' : heic ? 'photo' : '',
        kind: kind,
        name: file.name || (kind === 'video' ? 'video.mp4' : 'photo.jpg'),
        previewUrl: URL.createObjectURL(file),
        width: null,
        height: null,
        durationMs: null,
        status: 'probing',
        progress: 0,
        mediaId: '',
        uploadedUrl: '',
        error: '',
        altText: ''
      };
      state.media.push(item);
      added.push(item);
    });
    if (!added.length) return;
    state.dirty = true;
    render();
    added.forEach(function (item) { startItem(item); });
  }

  function removeMedia(id) {
    for (var i = 0; i < state.media.length; i++) {
      if (state.media[i].localId === id) {
        var m = state.media[i];
        if (m.conversionController) m.conversionController.abort();
        if (m.previewUrl && m.previewUrl.indexOf('blob:') === 0) {
          try { URL.revokeObjectURL(m.previewUrl); } catch (e) {}
        }
        state.media.splice(i, 1);
        break;
      }
    }
    state.dirty = true;
    render();
  }

  function moveMedia(id, dir) {
    var i = -1;
    for (var k = 0; k < state.media.length; k++) if (state.media[k].localId === id) i = k;
    var j = i + (dir === 'up' ? -1 : 1);
    if (i < 0 || j < 0 || j >= state.media.length) return;
    var tmp = state.media[i];
    state.media[i] = state.media[j];
    state.media[j] = tmp;
    state.dirty = true;
    render();
  }

  /* ------------------------------------------------------------------ */
  /* image editor                                                        */
  /* ------------------------------------------------------------------ */

  function openImageEditor(id) {
    var item = null;
    for (var i = 0; i < state.media.length; i++) if (state.media[i].localId === id) item = state.media[i];
    if (!item || item.kind !== 'image') return;
    var img = new Image();
    img.onload = function () {
      state.edit = {
        localId: id,
        img: img,
        rotation: 0,
        flip: false,
        filter: 'Normal', aspect: '',
        brightness: 100,
        contrast: 100,
        saturate: 100
      };
      render();
      drawEditor();
    };
    img.onerror = function () { toast('Could not open that image.', 'err'); };
    img.src = item.previewUrl;
  }

  function drawEditor() {
    var edit = state.edit;
    var canvas = document.getElementById('cs-edit-canvas');
    if (!edit || !canvas || !edit.img) return;
    var img = edit.img;
    var maxSide = 1400;
    var scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    var sw = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    var sh = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    var tmp = document.createElement('canvas');
    var rot = ((edit.rotation % 360) + 360) % 360;
    tmp.width = rot === 90 || rot === 270 ? sh : sw;
    tmp.height = rot === 90 || rot === 270 ? sw : sh;
    var tctx = tmp.getContext('2d');
    tctx.translate(tmp.width / 2, tmp.height / 2);
    tctx.rotate((rot * Math.PI) / 180);
    if (edit.flip) tctx.scale(-1, 1);
    tctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    var aspect = Number(edit.aspect);
    canvas.width = aspect ? Math.min(tmp.width, Math.round(tmp.height * aspect)) : tmp.width;
    canvas.height = aspect ? Math.min(tmp.height, Math.round(tmp.width / aspect)) : tmp.height;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    try {
      ctx.filter = [filterCss(edit.filter), 'brightness(' + edit.brightness + '%) contrast(' + edit.contrast + '%) saturate(' + edit.saturate + '%)'].filter(value=>value!=='none').join(' ');
    } catch (e) {}
    var frame = frameImage(tmp.width,tmp.height,canvas.width,canvas.height,'cover');
    ctx.drawImage(tmp,frame.x,frame.y,frame.width,frame.height);
    ctx.filter = 'none';
  }

  function closeImageEditor() {
    state.edit = null;
    render();
  }

  function applyImageEditor() {
    var edit = state.edit;
    var canvas = document.getElementById('cs-edit-canvas');
    if (!edit || !canvas) return;
    var item = null;
    for (var i = 0; i < state.media.length; i++) if (state.media[i].localId === edit.localId) item = state.media[i];
    if (!item) { closeImageEditor(); return; }
    var localId = edit.localId;
    canvas.toBlob(function (blob) {
      if (!blob) { toast('Could not save that edit.', 'err'); return; }
      var filename = (item.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
      var file = new File([blob], filename, { type: 'image/jpeg' });
      if (item.previewUrl && item.previewUrl.indexOf('blob:') === 0) {
        try { URL.revokeObjectURL(item.previewUrl); } catch (e) {}
      }
      item.file = file;
      item.name = filename;
      item.kind = 'image';
      item.previewUrl = URL.createObjectURL(blob);
      item.width = canvas.width;
      item.height = canvas.height;
      item.status = 'uploading';
      item.progress = 0;
      item.mediaId = '';
      item.uploadedUrl = '';
      item.error = '';
      state.edit = null;
      state.dirty = true;
      render();
      uploadItem(item);
      toast('Edited image saved. Uploading the new copy…');
    }, 'image/jpeg', 0.92);
    state.edit = null;
    render();
    // Keep localId reference used above; the upload starts from the callback.
    void localId;
  }

  /* ------------------------------------------------------------------ */
  /* drafts                                                              */
  /* ------------------------------------------------------------------ */

  function draftTitle() {
    var t = state.caption.trim() || state.overlayText.trim() || state.audioTitle.trim();
    if (!t) t = formatFor(state.type).title;
    return t.slice(0, 80);
  }

  async function saveDraft(showToast) {
    if (!state.user) return;
    if (state.savingDraft) return;
    state.savingDraft = true;
    state.saveKind = '';
    state.saveState = 'Saving…';
    render();
    var payload = {
      musicId: state.musicId,
      caption: state.caption,
      visibility: state.visibility,
      location: state.location,
      overlayText: state.overlayText,
      audioTitle: state.audioTitle,
      textBg: state.textBg,
      media: state.media.filter(function (m) { return m.uploadedUrl && m.mediaId; }).map(function (m) {
        return {
          mediaId: m.mediaId,
          url: m.uploadedUrl,
          kind: m.kind,
          name: m.name,
          width: m.width,
          height: m.height,
          durationMs: m.durationMs,
          altText: m.altText || ''
        };
      })
    };
    var first = state.media[0];
    var thumb = first && first.uploadedUrl ? first.uploadedUrl : '';
    try {
      var data = await api('/studio/drafts', {
        method: 'POST',
        body: {
          id: state.draftId || undefined,
          type: state.type,
          title: draftTitle(),
          thumbUrl: thumb || null,
          payload: payload
        }
      });
      if (data && data.draft && data.draft.id) state.draftId = data.draft.id;
      state.dirty = false;
      state.saveState = 'Saved';
      state.saveKind = 'ok';
      if (showToast !== false) toast('Draft saved', 'ok');
    } catch (e) {
      state.saveState = e.message || 'Could not save draft';
      state.saveKind = 'err';
      toast(e.message || 'Could not save draft', 'err');
    } finally {
      state.savingDraft = false;
      render();
    }
  }

  async function deleteDraft(id) {
    if (!window.confirm('Delete this draft?')) return;
    try {
      await api('/studio/drafts/' + encodeURIComponent(id), { method: 'DELETE' });
      state.drafts = state.drafts.filter(function (d) { return d.id !== id; });
      if (state.draftId === id) state.draftId = null;
      toast('Draft deleted');
      render();
    } catch (e) {
      toast(e.message || 'Could not delete draft', 'err');
    }
  }

  /* ------------------------------------------------------------------ */
  /* publish                                                             */
  /* ------------------------------------------------------------------ */

  function validatePublish() {
    var caption = state.caption.trim();
    if (state.type === 'text') {
      if (!caption) return 'Write something before posting.';
      return '';
    }
    if (!state.media.length) {
      if (state.type === 'story') return 'Add a photo or video for your story.';
      if (state.type === 'reel') return 'Add a video for your reel.';
      if (state.type === 'carousel') return 'Add at least two photos or videos, or use Post for one.';
      return 'Add at least one photo or video.';
    }
    if (state.type === 'carousel' && state.media.length < 2) return 'A carousel needs at least two items.';
    for (var i = 0; i < state.media.length; i++) {
      var m = state.media[i];
      if (m.status === 'error') return 'Retry or remove the failed upload before publishing.';
      if (m.status !== 'done') return 'Wait for all uploads to finish.';
      if (!m.mediaId) return 'Wait for all uploads to finish.';
      if (state.type === 'reel' && m.kind !== 'video') return 'Reels must be a video.';
    }
    if (state.type === 'story' && state.media.length !== 1) return 'Stories take one photo or video.';
    if (state.type === 'reel' && state.media.length !== 1) return 'Reels take one video.';
    if (caption.length > 2200) return 'Caption is too long (2200 characters max).';
    return '';
  }

  async function publish() {
    if (state.publishing) return;
    var problem = validatePublish();
    if (problem) { toast(problem, 'err'); return; }
    state.publishing = true;
    render();
    try {
      var caption = state.caption.trim();
      var result = null;
      var href = '/';
      var successTitle = 'Shared';
      var circle = state.visibility.startsWith('circle:') ? state.visibility.slice(7) : null;
      var postPath = circle ? '/circles/' + encodeURIComponent(circle) + '/posts' : '/posts';
      if (state.type === 'post' || state.type === 'carousel') {
        var ids = state.media.map(function (m) { return m.mediaId; });
        result = await api(postPath, {
          method: 'POST',
          body: {
            caption: caption,
            visibility: state.visibility,
            location: state.location.trim() || undefined,
            mediaIds: ids,
            musicId: state.media.length && state.media.every(item=>item.kind==='image') ? state.musicId || undefined : undefined,
            mediaAlt: state.media.map(m=>m.altText||null),
            media: state.media.map(function (m, index) {
              return {
                mediaId: m.mediaId,
                media_url: m.uploadedUrl,
                media_type: m.kind,
                alt_text: m.altText || null,
                width: m.width || null,
                height: m.height || null,
                aspect_ratio: m.width && m.height ? m.width + ':' + m.height : null,
                order_index: index
              };
            }),
            hashtags: (caption.match(/#[\w]+/g) || []).map(function (t) { return t.slice(1); })
          }
        });
        var postId = result && (result.id || (result.post && result.post.id));
        if (postId) href = '/p/' + encodeURIComponent(postId);
        successTitle = state.type === 'carousel' ? 'Carousel posted' : 'Post published';
      } else if (state.type === 'text') {
        var tb = TEXT_BG[state.textBg] || TEXT_BG[0];
        result = await api(postPath, { method: 'POST', body: { caption: caption, mediaIds: [], textBg: tb.bg, textColor: tb.color, visibility: state.visibility } });
        var textId = result && (result.id || (result.post && result.post.id) || (result.data && result.data.id));
        if (textId) href = '/p/' + encodeURIComponent(textId);
        successTitle = 'Update posted';
      } else if (state.type === 'story') {
        var storyItem = state.media[0];
        var overlay = state.overlayText.trim() ? { text: state.overlayText.trim().slice(0, 200) } : undefined;
        result = await api('/stories', {
          method: 'POST',
          body: { mediaId: storyItem.mediaId, caption: caption, overlay: overlay }
        });
        href = '/';
        successTitle = 'Story shared';
      } else if (state.type === 'reel') {
        var reelItem = state.media[0];
        result = await api('/reels', {
          method: 'POST',
          body: { mediaId: reelItem.mediaId, caption: caption, audioTitle: state.audioTitle.trim() || undefined }
        });
        var reelId = result && (result.id || (result.reel && result.reel.id));
        if (reelId) href = '/reels/' + encodeURIComponent(reelId);
        successTitle = 'Reel shared';
      }
      if (state.draftId) {
        api('/studio/drafts/' + encodeURIComponent(state.draftId), { method: 'DELETE' }).catch(function () {});
        state.draftId = null;
      }
      state.publishing = false;
      state.dirty = false;
      state.success = { type: state.type, title: successTitle, href: href };
      render();
      loadDrafts();

    } catch (e) {
      state.publishing = false;
      render();
      toast(e.message || 'Could not publish. Try again.', 'err');
    }
  }

  /* ------------------------------------------------------------------ */
  /* rendering                                                           */
  /* ------------------------------------------------------------------ */

  function topBar() {
    var user = state.user;
    var avatar = '';
    if (user) {
      var name = user.fullName || user.username || 'ALIX user';
      var initial = name.trim().charAt(0).toUpperCase() || 'A';
      avatar = '<div class="cs-user">' +
        (user.avatarUrl ? '<span class="cs-avatar"><img src="' + esc(user.avatarUrl) + '" alt=""></span>' : '<span class="cs-avatar">' + esc(initial) + '</span>') +
        '<span class="cs-user-name">' + esc(name) + '</span></div>';
    }
    return '<header class="cs-top">' +
      '<a class="cs-brand" href="/" aria-label="Back to ALIX home">' +
      '<img src="/icons/icon-192.png" alt="" onerror="this.style.display=\'none\'">' +
      '<span><span class="cs-brand-name">ALIX</span><br><span class="cs-brand-sub">Create studio</span></span></a>' +
      '<div class="cs-top-spacer"></div>' +
      (state.view === 'editor'
        ? '<button class="cs-btn cs-btn--ghost cs-btn--sm" type="button" data-action="back-dash">' + ICON.back + ' Studio</button>'
        : '') +
      '<a class="cs-btn cs-btn--ghost cs-btn--sm" href="/">' + ICON.arrow + ' Home</a>' +
      avatar +
      '</header>';
  }

  function skeleton() {
    return '<main class="cs-main"><div class="cs-hero"><p class="cs-eyebrow">Create</p><h1 class="cs-h1">Your studio</h1><p class="cs-lede">Loading your studio…</p></div><div class="cs-drafts"><div class="cs-skel"></div><div class="cs-skel"></div><div class="cs-skel"></div></div></main>';
  }

  function signInView() {
    return '<main class="cs-main">' +
      '<div class="cs-hero"><p class="cs-eyebrow">Create</p><h1 class="cs-h1">Sign in to create</h1>' +
      '<p class="cs-lede">Sign in to your ALIX account to upload media, save drafts and publish posts, stories and reels.</p></div>' +
      '<a class="cs-btn cs-btn--primary cs-btn--lg" href="/login?next=' + encodeURIComponent(location.pathname + location.search) + '">Sign in</a> ' +
      '<a class="cs-btn cs-btn--lg" href="/">Go home</a>' +
      '</main>';
  }

  function dashboard() {
    var html = '<main class="cs-main">' +
      '<div class="cs-hero"><p class="cs-eyebrow">Create</p><h1 class="cs-h1">What do you want to share?</h1>' +
      '<p class="cs-lede">Start a new post, carousel, story, reel or text update. Media uploads run as soon as you pick a file.</p></div>' +
      '<div class="cs-section-head"><h2 class="cs-h2">Choose a format</h2><span class="cs-hint">All formats publish to ALIX</span></div>' +
      '<div class="cs-formats">';
    FORMATS.forEach(function (f) {
      html += '<button class="cs-format" type="button" data-format="' + f.id + '">' +
        '<span class="cs-format-ic">' + formatIcon(f.id) + '</span>' +
        '<b>' + esc(f.title) + '</b><span>' + esc(f.desc) + '</span></button>';
    });
    html += '</div>';

    html += '<div class="cs-section-head"><h2 class="cs-h2">Your drafts</h2><span class="cs-hint" id="cs-draft-count">' +
      (state.draftsLoading ? '' : state.drafts.length + (state.drafts.length === 1 ? ' draft' : ' drafts')) + '</span></div>';
    if (state.draftsLoading) {
      html += '<div class="cs-drafts"><div class="cs-skel"></div><div class="cs-skel"></div><div class="cs-skel"></div></div>';
    } else if (state.draftsError) {
      html += '<div class="cs-empty">' + esc(state.draftsError) + ' <button type="button" class="cs-btn cs-btn--soft cs-btn--sm" data-action="reload-drafts">Try again</button></div>';
    } else if (!state.drafts.length) {
      html += '<div class="cs-empty">No drafts yet. Start a format above and press <b>Save draft</b> to keep it here.</div>';
    } else {
      html += '<div class="cs-drafts">';
      state.drafts.forEach(function (d) {
        var type = formatFor(d.type);
        var thumb = d.thumbUrl
          ? '<span class="cs-draft-thumb"><img src="' + esc(d.thumbUrl) + '" alt="" loading="lazy"></span>'
          : '<span class="cs-draft-thumb">' + formatIcon(type.id) + '</span>';
        html += '<div class="cs-draft" role="button" tabindex="0" data-action="open-draft" data-id="' + esc(d.id) + '" style="cursor:pointer">' +
          thumb +
          '<div class="cs-draft-main">' +
          '<div class="cs-draft-title">' + esc(d.title || type.title) + '</div>' +
          '<div class="cs-draft-meta">' + esc(type.title) + ' · ' + esc(timeAgo(d.updatedAt || d.createdAt)) + '</div>' +
          '<div class="cs-draft-actions">' +
          '<button class="cs-btn cs-btn--soft cs-btn--sm" type="button" data-action="open-draft" data-id="' + esc(d.id) + '">Continue</button>' +
          '<button class="cs-btn cs-btn--danger cs-btn--sm" type="button" data-action="delete-draft" data-id="' + esc(d.id) + '">' + ICON.trash + ' Delete</button>' +
          '</div></div></div>';
      });
      html += '</div>';
    }
    html += '<div class="cs-soon"><b>How publishing works:</b> photos, videos, stories and reels upload to your ALIX media library first. Text updates post straight to your profile. If a draft is saved, it stays private to your account until you publish or delete it.</div>';
    html += '</main>';
    return html;
  }

  function tileHtml(item, index) {
    var media = item.kind === 'video'
      ? '<video class="cs-tile-media" src="' + esc(item.previewUrl) + '" muted playsinline preload="metadata"></video>'
      : '<img class="cs-tile-media" src="' + esc(item.previewUrl) + '" alt="' + esc(item.altText || item.name || '') + '" loading="lazy">';
    var canReorder = state.media.length > 1 && state.type !== 'story' && state.type !== 'reel';
    var actions = '';
    if (canReorder) {
      actions += '<button class="cs-tile-btn" type="button" data-action="move-media" data-id="' + esc(item.localId) + '" data-dir="up" aria-label="Move left"' + (index === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>';
      actions += '<button class="cs-tile-btn" type="button" data-action="move-media" data-id="' + esc(item.localId) + '" data-dir="down" aria-label="Move right"' + (index === state.media.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>';
    }
    if (item.kind === 'image' && item.status === 'done') {
      actions += '<button class="cs-tile-btn" type="button" data-action="edit-media" data-id="' + esc(item.localId) + '">' + ICON.edit + ' Edit</button>';
    }
    var status = '';
    if (item.status === 'uploading' || item.status === 'probing') {
      var label = item.status === 'probing' ? (item.prepareLabel || 'Preparing…') : 'Uploading ' + (item.progress || 0) + '%';
      status = '<div class="cs-tile-status"><span class="cs-status-text">' + esc(label) + '</span>' +
        '<span class="cs-progress"><i style="width:' + (item.progress || 0) + '%"></i></span></div>';
    } else if (item.status === 'error') {
      status = '<div class="cs-tile-status is-failed"><span class="cs-status-text">' + esc(item.error || 'Upload failed') + '</span>' +
        '<button class="cs-btn cs-btn--sm" type="button" data-action="retry-media" data-id="' + esc(item.localId) + '">Retry</button></div>';
    }
    return '<div class="cs-tile" data-tile="' + esc(item.localId) + '">' +
      media +
      '<span class="cs-order-badge">' + (index + 1) + '</span>' +
      '<div class="cs-tile-shade"></div>' +
      '<div class="cs-tile-top"><span class="cs-tile-badge">' + (item.kind === 'video' ? 'Video' : 'Photo') + '</span>' +
      '<button class="cs-tile-remove" type="button" data-action="remove-media" data-id="' + esc(item.localId) + '" aria-label="Remove media">' + ICON.close + '</button></div>' +
      (actions ? '<div class="cs-tile-bottom">' + actions + '</div>' : '') +
      status +
      '</div>';
  }

  function previewHtml() {
    var first = state.media[0];
    var user = state.user || {};
    var name = user.fullName || user.username || 'You';
    var handle = '@' + (user.username || 'you');
    var avatar = user.avatarUrl
      ? '<span class="cs-avatar"><img src="' + esc(user.avatarUrl) + '" alt=""></span>'
      : '<span class="cs-avatar">' + esc(name.charAt(0).toUpperCase() || 'A') + '</span>';
    var mediaPreview = '';
    if (first && first.previewUrl) {
      mediaPreview = first.kind === 'video'
        ? '<video class="cs-phone-media" src="' + esc(first.previewUrl) + '" muted loop autoplay playsinline preload="metadata"></video>'
        : '<img class="cs-phone-media" src="' + esc(first.previewUrl) + '" alt="">';
    }
    if (state.type === 'text') {
      var bg = TEXT_BG[state.textBg] || TEXT_BG[0];
      return '<div class="cs-phone"><div class="cs-phone-screen">' +
        '<div class="cs-phone-text" id="cs-preview-text" style="background:' + esc(bg.bg) + ';color:' + esc(bg.color) + '">' +
        esc(state.caption || 'Your text appears here') + '</div></div></div>';
    }
    if (state.type === 'story') {
      var overlay = state.overlayText.trim();
      return '<div class="cs-phone"><div class="cs-phone-screen">' +
        '<div class="cs-phone-dots"><i class="is-on"></i><i></i><i></i></div>' +
        (mediaPreview || '<div class="cs-phone-empty">Add a photo or video to preview your story</div>') +
        '<div class="cs-phone-shade"></div>' +
        (overlay ? '<div class="cs-phone-overlay" id="cs-preview-overlay" style="color:#fff">' + esc(overlay) + '</div>' : '') +
        '</div></div>';
    }
    if (state.type === 'reel') {
      return '<div class="cs-phone"><div class="cs-phone-screen">' +
        (mediaPreview || '<div class="cs-phone-empty">Add a vertical video to preview your reel</div>') +
        '<div class="cs-phone-shade"></div>' +
        '<div class="cs-phone-cap"><b>' + esc(handle) + '</b><br><span id="cs-preview-caption">' + esc(state.caption || '') + '</span>' +
        '<span id="cs-preview-audio" style="display:block;color:rgba(255,255,255,.75);font-size:11px;margin-top:4px">' + esc(state.audioTitle.trim()) + '</span></div>' +
        '</div></div>';
    }
    // post / carousel preview card
    var media = first && first.previewUrl
      ? (first.kind === 'video'
        ? '<video class="cs-prev-media" src="' + esc(first.previewUrl) + '" muted playsinline controls preload="metadata"></video>'
        : '<img class="cs-prev-media" src="' + esc(first.previewUrl) + '" alt="">')
      : '';
    var countMeta = state.media.length > 1 ? '1 / ' + state.media.length + ' · ' : '';
    return '<div class="cs-prev-card">' +
      '<div class="cs-prev-head">' + avatar + '<div><b>' + esc(name) + '</b><small>' + esc(handle) + ' · now</small></div></div>' +
      media +
      '<div class="cs-prev-body" id="cs-preview-caption">' + esc(state.caption || 'Your caption appears here.') + '</div>' +
      '<div class="cs-prev-meta" id="cs-preview-meta">' + esc((state.location.trim() ? state.location.trim() + ' · ' : '') + countMeta + formatFor(state.type).title) + '</div>' +
      '</div>';
  }

  function musicOptions() {
    return musicCatalog.map(track=>'<option value="'+esc(track.id)+'"'+(state.musicId===track.id?' selected':'')+'>'+esc(track.title+' · '+track.artist)+'</option>').join('');
  }

  function editor() {
    var type = formatFor(state.type);
    var single = isSingleType(state.type);
    var isPost = state.type==='post'||state.type==='carousel';
    var mediaSection='', audienceSection='', altField='';
    var settingsLabel=(icon,label,value='')=>'<summary>'+ICON[icon]+'<span>'+label+'</span>'+(value?'<small>'+esc(value)+'</small>':'')+ICON.next+'</summary>';
    var html = '<main class="cs-editor cs-editor--'+esc(state.type)+'">' +
      '<div class="cs-editor-head">' +
      '<button class="cs-btn cs-btn--ghost cs-btn--icon" type="button" data-action="back-dash" aria-label="Back to studio">' + ICON.back + '</button>' +
      '<div class="cs-editor-title"><h1>' + esc(state.type==='post'?'New post':type.title) + '</h1>' +
      '<div class="cs-save-state' + (state.saveKind ? ' is-' + state.saveKind : '') + '" id="cs-save-state">' +
      esc(state.saveState || (state.dirty ? 'Unsaved changes' : 'Draft not saved yet')) + '</div></div>' +
      (!isPost ? '<button class="cs-btn" type="button" data-action="save-draft"' + (state.savingDraft ? ' disabled' : '') + '>' + ICON.draft + ' ' + (state.savingDraft ? 'Saving…' : 'Save draft') + '</button>' : '') +
      '<button class="cs-btn cs-btn--primary" type="button" data-action="publish"' + (state.publishing || !allUploaded() && state.type !== 'text' ? ' disabled' : '') + '>' +
      (state.publishing ? 'Publishing…' : (state.type === 'reel' ? 'Share reel' : state.type === 'story' ? 'Share story' : state.type === 'text' ? 'Post update' : state.type === 'carousel' ? 'Publish carousel' : 'Share')) + '</button>' +
      '</div>' +
      '<div class="cs-editor-grid"><div class="cs-col">';

    var beforeMedia=html.length;
    if (state.type !== 'text') {
      html += '<section class="cs-panel cs-gallery"><div class="cs-panel-head"><h2 class="cs-panel-title">' + (isPost ? 'Selected media' : single ? 'Your ' + (state.type === 'reel' ? 'video' : 'media') : 'Photos and videos') + '</h2>' +
        '<span class="cs-hint">' + (single ? '1 file' : state.media.length + ' / ' + MAX_IMAGES) + '</span>'+ (isPost ? '<button class="cs-gallery-control" type="button" data-action="pick-file" aria-label="Choose photos and videos">'+ICON.image+'<span>Photos</span></button><button class="cs-gallery-control" type="button" data-action="camera" aria-label="Camera">'+ICON.camera+'<span>Camera</span></button>' : '') + '</div>';
      if (!single && !isPost) {
        html += '<p class="cs-panel-note">' + (state.type === 'carousel' ? 'Add up to 10 photos or videos. Use the arrow buttons on each tile to set the order.' : 'Add photos or a video. You can mix them, up to 10 items.') + '</p>';
      }
      html += '<div class="cs-drop'+(state.media.length?' cs-drop--compact':'')+'" id="cs-drop" tabindex="0" role="button" aria-label="Add media">' +
        '<div class="cs-drop-ic">' + ICON.upload + '</div>' +
        '<b>' + (single ? (state.type === 'reel' ? 'Drop a video or choose one' : state.type === 'story' ? 'Add one photo or video' : 'Choose a file') : 'Drop photos or videos here') + '</b>' +
        '<small>' + (state.type === 'reel' ? 'MP4 or WebM · up to 100 MB' : 'JPG, PNG, WebP, GIF up to 10 MB · MP4 or WebM up to 100 MB') + '</small>' +
        '<div class="cs-drop-actions"><button class="cs-btn cs-btn--soft cs-btn--sm" type="button" data-action="pick-file">' + ICON.plus + ' Choose ' + (single ? 'file' : 'files') + '</button><button class="cs-btn cs-btn--soft cs-btn--sm" type="button" data-action="camera">Camera</button></div>' +
        '</div>';
      if (state.media.length) {
        html += '<div class="cs-media">';
        state.media.forEach(function (item, index) { html += tileHtml(item, index); });
        html += '</div>';
      }
      if ((state.type === 'post' || state.type === 'carousel') && state.media.length) {
        altField = '<div class="cs-field"><label class="cs-label" for="cs-alt">Alt text <small>Optional, for the first item</small></label>' +
          '<input class="cs-input" id="cs-alt" type="text" maxlength="240" value="' + esc(state.altText) + '" placeholder="Describe the image for people using screen readers"></div>';
      }
      html += '</section>';
    }

    if(isPost){mediaSection=html.slice(beforeMedia);html=html.slice(0,beforeMedia);}
    var beforeAudience=html.length;
    if (state.type === 'post' || state.type === 'carousel' || state.type === 'text') {
      var audiences = [['public', 'Public'], ['followers', 'Followers'], ['private', 'Only me']];
      state.circles.forEach(c=>audiences.push(['circle:'+c.id,'Circle · '+c.name]));
      if(!audiences.some(a=>a[0]===state.visibility))audiences.push([state.visibility,'Unavailable circle — change audience']);
      html += (isPost?'<details class="cs-setting" data-section="audience">'+settingsLabel('globe','Audience',audiences.find(a=>a[0]===state.visibility)?.[1]):'<section class="cs-panel">')+'<div class="cs-field"><label class="cs-label" for="cs-visibility">Who can see this post?</label>' +
        '<select id="cs-visibility" class="cs-select">' + audiences.map(function (choice) {
          return '<option value="' + esc(choice[0]) + '"' + (state.visibility === choice[0] ? ' selected' : '') + '>' + esc(choice[1]) + '</option>';
        }).join('') + '</select><p class="cs-panel-note">Public posts also follow your account privacy settings.</p></div>'+(isPost?'</details>':'</section>');
    }

    if(isPost){audienceSection=html.slice(beforeAudience);html=html.slice(0,beforeAudience);}
    // Caption panel
    html += isPost ? '<section class="cs-post-caption">' : '<section class="cs-panel"><div class="cs-panel-head"><h2 class="cs-panel-title">' + (state.type === 'text' ? 'Your update' : state.type === 'story' ? 'Story details' : 'Caption') + '</h2></div>';
    if (state.type === 'text') {
      html += '<div class="cs-field"><div class="cs-label">Background colour</div><div class="cs-swatches">';
      TEXT_BG.forEach(function (bg, i) {
        html += '<button class="cs-swatch' + (i === state.textBg ? ' is-on' : '') + '" type="button" data-action="text-bg" data-index="' + i + '" style="background:' + bg.bg + '" aria-label="' + esc(bg.name) + '" title="' + esc(bg.name) + '"></button>';
      });
      html += '</div></div>';
    }
    if(isPost) {
      var cover=state.media[0];
      html += '<div class="cs-post-intro"><div class="cs-post-cover">' + (cover
        ? cover.kind==='video' ? '<video src="'+esc(cover.previewUrl)+'" muted playsinline preload="metadata"></video>'
          : '<img src="'+esc(cover.previewUrl)+'" alt="'+esc(cover.altText||cover.name||'Selected photo')+'">'
        : '<button class="cs-btn cs-btn--soft cs-add-media" data-action="pick-file" type="button">'+ICON.image+'<span>Add media</span></button>')+'</div>';
    }
    html += '<div class="cs-field"><label class="cs-label" for="cs-caption">' + (state.type === 'text' ? 'Write your update' : state.type === 'reel' ? 'Caption and hashtags' : state.type === 'story' ? 'Caption (optional)' : 'Caption') + '<small>Max 2200 characters</small></label>' +
      '<textarea class="cs-textarea' + (state.type === 'text' ? ' cs-textarea--sm' : '') + '" id="cs-caption" maxlength="2200" placeholder="' +
      (state.type === 'text' ? 'Share a thought, announcement or update…' : state.type === 'reel' ? 'Say something about your reel…' : 'Write a caption…') + '">' + esc(state.caption) + '</textarea>' +
      '<div class="cs-field-foot"><div class="cs-tools">'+
      ['✨','☕','💚','📸','🌿'].map(t=>'<button class="cs-chip" type="button" data-action="add-emoji" data-emoji="'+esc(t)+'" aria-label="Insert '+esc(t)+'">'+esc(t)+'</button>').join('')+
      '<button class="cs-chip" type="button" data-action="add-emoji" data-emoji="@" aria-label="Mention someone">@</button>'+
      TAG_SUGGESTIONS.map(function (t) { return '<button class="cs-chip" type="button" data-action="add-tag" data-tag="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') +
      '</div><span class="cs-count" id="cs-count">' + state.caption.length + ' / 2200</span></div></div>';

    if(isPost)html+='</div>';
    if (state.type === 'story') {
      html += '<div class="cs-field"><label class="cs-label" for="cs-overlay">Text on story <small>Optional</small></label>' +
        '<input class="cs-input" id="cs-overlay" type="text" maxlength="200" value="' + esc(state.overlayText) + '" placeholder="Add text over your story"></div>';
    }
    if (state.type === 'reel') {
      html += '<div class="cs-field"><label class="cs-label" for="cs-audio">Audio title <small>Optional</small></label>' +
        '<input class="cs-input" id="cs-audio" type="text" maxlength="120" value="' + esc(state.audioTitle) + '" placeholder="Original audio or track name"></div>';
    }
    if (isPost) {
      var photoMusic=state.media.length > 0 && state.media.every(item=>item.kind==='image');
      var currentTrack=photoMusic && musicCatalog.find(track=>track.id===state.musicId);
      html += '</section><section class="cs-post-settings" aria-label="Post settings">';
      html += '<details class="cs-setting" data-section="location">'+settingsLabel('pin','Add location')+'<div class="cs-field"><label class="cs-label" for="cs-location">Location name</label>'+
        '<input class="cs-input" id="cs-location" type="text" maxlength="80" value="' + esc(state.location) + '" placeholder="Where was this taken?"></div></details>';
      html += '<details class="cs-setting" data-section="music">'+settingsLabel('music','Add music', currentTrack?.title || '')+(!photoMusic
        ? '<p class="cs-music-note">Music is available for photo posts only. Videos keep their original sound.</p></details>'
        : '<div class="cs-field"><label class="cs-label" for="cs-music">ALIX music library</label>'+
        '<input type="search" class="cs-input" id="cs-music-search" value="' + esc(state.musicSearch) + '" placeholder="Search songs or artists" aria-label="Search music">'+
        '<select class="cs-select" id="cs-music"><option value="">No music</option>'+musicOptions()+'</select>'+
        '<audio id="cs-music-preview" controls preload="none"'+(currentTrack?' src="'+esc(currentTrack.src)+'"':' hidden')+'></audio></div></details>');
      html += audienceSection+'<details class="cs-setting" data-section="advanced">'+settingsLabel('settings','Advanced settings')+altField+
        '<div class="cs-field"><button class="cs-btn" type="button" data-action="save-draft"'+(state.savingDraft?' disabled':'')+'>'+ICON.draft+' '+(state.savingDraft?'Saving…':'Save draft')+'</button></div></details></section>';
      html += '<details class="cs-post-preview" data-section="preview"><summary>Preview post</summary><div id="cs-preview">'+previewHtml()+'</div></details>'+mediaSection+'</div></div>';
    } else {
      html += '</section>'+audienceSection+mediaSection+
        '</div><div class="cs-col cs-sticky-preview"><section class="cs-panel"><div class="cs-panel-head"><h2 class="cs-panel-title">Live preview</h2><span class="cs-hint">'+esc(type.title)+'</span></div>'+
        '<div id="cs-preview">'+previewHtml()+'</div></section></div></div>';
    }
    html += '<nav class="cs-mode-nav" aria-label="Creation mode">'+
      [['post','Post'],['story','Story'],['reel','Reels']].map(([mode,label])=>'<button type="button" data-format="'+mode+'"'+(mode===state.type||mode==='post'&&state.type==='carousel'?' aria-current="page"':'')+'>'+label+'</button>').join('')+
      '</nav></main>';
    return html;
  }

  function editModal() {
    var e = state.edit;
    if (!e) return '';
    return '<div class="cs-modal" role="dialog" aria-modal="true" aria-label="Edit image">' +
      '<div class="cs-modal-card cs-modal-card--wide">' +
      '<div class="cs-modal-head"><h2 class="cs-modal-title">Edit image</h2>' +
      '<button class="cs-modal-close" type="button" data-action="edit-cancel" aria-label="Close editor">' + ICON.close + '</button></div>' +
      '<div class="cs-img-stage"><canvas id="cs-edit-canvas"></canvas></div>' +
      '<div class="cs-editor-bar">' +
      '<button class="cs-btn cs-btn--sm" type="button" data-action="edit-rotate">' + ICON.rotate + ' Rotate</button>' +
      '<button class="cs-btn cs-btn--sm" type="button" data-action="edit-flip">' + ICON.flip + ' Flip</button>' +
      '<button class="cs-btn cs-btn--ghost cs-btn--sm" type="button" data-action="edit-reset">Reset</button>' +
      '</div>' +
      '<div class="cs-editor-bar"><label>Aspect ratio <select id="cs-edit-aspect" class="cs-select"><option value="">Original</option><option value="1">Square</option><option value=".8">Portrait 4:5</option><option value="1.77777778">Wide 16:9</option></select></label>'+
      '<label>Filter <select id="cs-edit-filter" class="cs-select">'+Object.keys(filters).map(name=>'<option>'+esc(name)+'</option>').join('')+'</select></label></div>'+
      '<div class="cs-range-row">' +
      '<div><label for="cs-edit-bright">Brightness <span id="cs-val-bright">' + e.brightness + '%</span></label><input id="cs-edit-bright" type="range" min="50" max="150" value="' + e.brightness + '" data-edit="brightness"></div>' +
      '<div><label for="cs-edit-contrast">Contrast <span id="cs-val-contrast">' + e.contrast + '%</span></label><input id="cs-edit-contrast" type="range" min="50" max="150" value="' + e.contrast + '" data-edit="contrast"></div>' +
      '<div><label for="cs-edit-sat">Saturation <span id="cs-val-sat">' + e.saturate + '%</span></label><input id="cs-edit-sat" type="range" min="0" max="200" value="' + e.saturate + '" data-edit="saturate"></div>' +
      '</div>' +
      '<div class="cs-modal-actions"><button class="cs-btn" type="button" data-action="edit-cancel">Cancel</button>' +
      '<button class="cs-btn cs-btn--primary" type="button" data-action="edit-apply">' + ICON.check + ' Apply edit</button></div>' +
      '</div></div>';
  }

  function successModal() {
    var s = state.success;
    if (!s) return '';
    return '<div class="cs-modal" role="dialog" aria-modal="true" aria-label="' + esc(s.title) + '">' +
      '<div class="cs-modal-card" style="max-width:420px">' +
      '<div class="cs-success"><div class="cs-success-ic">' + ICON.check + '</div>' +
      '<h2>' + esc(s.title) + '</h2><p>Your ' + esc(s.type) + ' is live on ALIX.</p>' +
      '<div class="cs-success-actions"><a class="cs-btn cs-btn--primary" href="' + esc(s.href) + '">View it</a>' +
      '<button class="cs-btn" type="button" data-action="create-another">Create another</button></div></div>' +
      '</div></div>';
  }

  function render() {
    if (!state.user) {
      root.innerHTML = topBar() + signInView();
      return;
    }
    if (state.view === 'editor') {
      // Uploads and draft saves rerender the editor. Keep the user's open
      // settings and focused field instead of unexpectedly closing the form.
      var sameEditor = root.querySelector('.cs-editor--' + state.type);
      var openSections = sameEditor ? Array.from(sameEditor.querySelectorAll('details[data-section][open]')).map(function (el) { return el.dataset.section; }) : [];
      var focused = sameEditor && sameEditor.contains(document.activeElement) ? document.activeElement : null;
      var focusId = focused && focused.id;
      var selectionStart = focused && /^(INPUT|TEXTAREA)$/.test(focused.tagName) ? focused.selectionStart : null;
      var selectionEnd = focused && /^(INPUT|TEXTAREA)$/.test(focused.tagName) ? focused.selectionEnd : null;
      root.innerHTML = (['post','carousel'].includes(state.type)?'':topBar()) + editor() + editModal() + successModal();
      root.querySelectorAll('details[data-section]').forEach(function (el) { if (openSections.includes(el.dataset.section)) el.open = true; });
      var replacement = focusId && document.getElementById(focusId);
      if (replacement && !state.edit && !state.success) {
        replacement.focus({preventScroll:true});
        if (selectionStart !== null && replacement.setSelectionRange) {
          try { replacement.setSelectionRange(selectionStart, selectionEnd); } catch (_) {}
        }
      }
      if (state.edit) drawEditor();
    } else {
      root.innerHTML = topBar() + dashboard() + successModal();
    }
    bindDrop();
    filterMusicOptions();
  }

  function filterMusicOptions() {
    var select = document.getElementById('cs-music');
    if (!select) return;
    var needle = state.musicSearch.trim().toLowerCase();
    Array.from(select.options).forEach(function (option) {
      option.hidden = !!option.value && !option.textContent.toLowerCase().includes(needle) && option.value !== state.musicId;
    });
  }

  function syncPreview() {
    var cap = document.getElementById('cs-preview-caption');
    if (cap) {
      if (state.type === 'post' || state.type === 'carousel') cap.textContent = state.caption || 'Your caption appears here.';
      else cap.textContent = state.caption || '';
    }
    var overlay = document.getElementById('cs-preview-overlay');
    if (state.type === 'story') {
      var host = document.getElementById('cs-preview');
      if (state.overlayText.trim()) {
        if (!overlay && host) {
          var screen = host.querySelector('.cs-phone-screen');
          if (screen) {
            var div = document.createElement('div');
            div.className = 'cs-phone-overlay';
            div.id = 'cs-preview-overlay';
            div.style.color = '#fff';
            div.textContent = state.overlayText;
            screen.appendChild(div);
          }
        } else if (overlay) overlay.textContent = state.overlayText;
      } else if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }
    var audio = document.getElementById('cs-preview-audio');
    if (audio) {
      audio.textContent = state.audioTitle.trim();
      audio.style.display = state.audioTitle.trim() ? 'block' : 'none';
    }
    var meta = document.getElementById('cs-preview-meta');
    if (meta) {
      var countMeta = state.media.length > 1 ? '1 / ' + state.media.length + ' · ' : '';
      meta.textContent = (state.location.trim() ? state.location.trim() + ' · ' : '') + countMeta + formatFor(state.type).title;
    }
    var textEl = document.getElementById('cs-preview-text');
    if (textEl) textEl.textContent = state.caption || 'Your text appears here';
    var count = document.getElementById('cs-count');
    if (count) {
      count.textContent = state.caption.length + ' / 2200';
      count.className = 'cs-count' + (state.caption.length > 2100 ? ' is-near' : '') + (state.caption.length >= 2200 ? ' is-over' : '');
    }
    var save = document.getElementById('cs-save-state');
    if (save && state.dirty && !state.savingDraft) {
      save.className = 'cs-save-state';
      save.textContent = 'Unsaved changes';
    }
  }

  function bindDrop() {
    var drop = document.getElementById('cs-drop');
    if (!drop) return;
    drop.addEventListener('click', function (event) {
      if (event.target.closest('[data-action]')) return;
      openMediaPicker();
    });
    drop.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMediaPicker();
      }
    });
    ['dragenter', 'dragover'].forEach(function (type) {
      drop.addEventListener(type, function (event) {
        event.preventDefault();
        drop.classList.add('is-over');
      });
    });
    ['dragleave', 'dragend'].forEach(function (type) {
      drop.addEventListener(type, function () { drop.classList.remove('is-over'); });
    });
    drop.addEventListener('drop', function (event) {
      event.preventDefault();
      drop.classList.remove('is-over');
      addFiles(event.dataTransfer && event.dataTransfer.files);
    });
  }

  /* ------------------------------------------------------------------ */
  /* events                                                              */
  /* ------------------------------------------------------------------ */

  root.addEventListener('click', function (event) {
    var target = event.target.closest('[data-action], [data-format]');
    if (!target) return;
    var formatBtn = target.closest('[data-format]');
    if (formatBtn) {
      var mode=formatBtn.getAttribute('data-format');
      if (state.publishing || state.view==='editor' && (mode===state.type || state.dirty && !confirm('Switch creation mode and discard unsaved changes?'))) return;
      startFormat(mode);
      return;
    }
    var action = target.getAttribute('data-action');
    var id = target.getAttribute('data-id');
    if (action === 'back-dash') {
      if (state.dirty) {
        if (!window.confirm('Leave the editor? Unsaved changes will be lost.')) return;
      }
      resetEditor();
      state.view = 'dashboard';
      render();
      loadDrafts();
      window.scrollTo(0, 0);
    } else if (action === 'save-draft') {
      saveDraft(true);
    } else if (action === 'publish') {
      publish();
    } else if (action === 'pick-file') {
      openMediaPicker();
    } else if (action === 'camera') {
      openMediaPicker(true);
    } else if (action === 'remove-media') {
      removeMedia(id);
    } else if (action === 'retry-media') {
      var found = null;
      state.media.forEach(function (m) { if (m.localId === id) found = m; });
      if (found) {
        if (found.needsConversion) {
          found.status = 'probing';
          found.error = '';
          render();
          startItem(found);
        } else if (found.file) { uploadItem(found); }
        else toast('Re-add this file to upload it.', 'err');
      }
    } else if (action === 'edit-media') {
      openImageEditor(id);
    } else if (action === 'move-media') {
      moveMedia(id, target.getAttribute('data-dir'));
    } else if (action === 'add-emoji') {
      var captionInput=document.getElementById('cs-caption'), symbol=target.dataset.emoji;
      if(symbol==='@'&&captionInput&&/\S$/.test(captionInput.value.slice(0,captionInput.selectionStart)))symbol=' @';
      if(captionInput && captionInput.value.length+symbol.length<=2200){
        captionInput.setRangeText(symbol,captionInput.selectionStart,captionInput.selectionEnd,'end');
        captionInput.dispatchEvent(new Event('input',{bubbles:true}));captionInput.focus();
      }
    } else if (action === 'add-tag') {
      var tag = target.getAttribute('data-tag') || '';
      var el = document.getElementById('cs-caption');
      var current = el ? el.value : state.caption;
      if (current.indexOf(tag) === -1 && (current.length + tag.length + 1) <= 2200) {
        state.caption = (current ? current.replace(/\s+$/, '') + ' ' : '') + tag + ' ';
        if (el) el.value = state.caption;
        state.dirty = true;
        syncPreview();
      }
      if (el) el.focus();
    } else if (action === 'text-bg') {
      state.textBg = Number(target.getAttribute('data-index')) || 0;
      state.dirty = true;
      root.querySelectorAll('.cs-swatch').forEach(function (s, i) { s.classList.toggle('is-on', i === state.textBg); });
      var bg = TEXT_BG[state.textBg] || TEXT_BG[0];
      var textEl = document.getElementById('cs-preview-text');
      if (textEl) { textEl.style.background = bg.bg; textEl.style.color = bg.color; }
    } else if (action === 'open-draft') {
      if (event.target.closest('[data-action="delete-draft"]')) return;
      openDraft(id);
    } else if (action === 'delete-draft') {
      event.stopPropagation();
      deleteDraft(id);
    } else if (action === 'reload-drafts') {
      loadDrafts();
    } else if (action === 'edit-cancel') {
      closeImageEditor();
    } else if (action === 'edit-apply') {
      applyImageEditor();
    } else if (action === 'edit-rotate') {
      if (state.edit) { state.edit.rotation = (state.edit.rotation + 90) % 360; drawEditor(); }
    } else if (action === 'edit-flip') {
      if (state.edit) { state.edit.flip = !state.edit.flip; drawEditor(); }
    } else if (action === 'edit-reset') {
      if (state.edit) {
        state.edit.filter='Normal';state.edit.aspect='';
        document.getElementById('cs-edit-filter').value='Normal';
        document.getElementById('cs-edit-aspect').value='';
        state.edit.rotation = 0;
        state.edit.flip = false;
        state.edit.brightness = 100;
        state.edit.contrast = 100;
        state.edit.saturate = 100;
        var b = document.getElementById('cs-edit-bright');
        var c = document.getElementById('cs-edit-contrast');
        var s = document.getElementById('cs-edit-sat');
        if (b) b.value = 100;
        if (c) c.value = 100;
        if (s) s.value = 100;
        ['bright', 'contrast', 'sat'].forEach(function (n, i) {
          var out = document.getElementById('cs-val-' + n);
          if (out) out.textContent = (i === 2 ? 100 : 100) + '%';
        });
        drawEditor();
      }
    } else if (action === 'create-another') {
      resetEditor();
      state.view = 'dashboard';
      render();
      window.scrollTo(0, 0);
    }
  });

  // A collapsed music row or hidden page must not keep its preview running.
  function pauseMusicPreview() { document.getElementById('cs-music-preview')?.pause(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseMusicPreview(); });
  window.addEventListener('pagehide', pauseMusicPreview);
  root.addEventListener('toggle', event => {
    if (event.target.tagName === 'DETAILS' && !event.target.open) event.target.querySelector('audio')?.pause();
  }, true);

  root.addEventListener('change', function (event) {
    if(event.target?.id==='cs-music'){
      state.musicId=event.target.value;state.dirty=true;
      var audio=document.getElementById('cs-music-preview'), track=musicCatalog.find(track=>track.id===state.musicId);
      audio.pause();audio.hidden=!track;
      if(track) audio.src=track.src;else {audio.removeAttribute('src');audio.load();}
    }
    if(state.edit&&event.target?.id==='cs-edit-filter'){state.edit.filter=event.target.value;drawEditor();}
    if(state.edit&&event.target?.id==='cs-edit-aspect'){state.edit.aspect=event.target.value;drawEditor();}
    if (event.target && event.target.id === 'cs-visibility') {
      state.visibility = event.target.value;
      state.dirty = true;
      syncPreview();
    }
  });

  root.addEventListener('input', function (event) {
    var t = event.target;
    if (!t) return;
    if (t.id === 'cs-music-search') {
      state.musicSearch = t.value;
      filterMusicOptions();
    } else if (t.id === 'cs-caption') {
      state.caption = t.value;
      state.dirty = true;
      syncPreview();
    } else if (t.id === 'cs-location') {
      state.location = t.value;
      state.dirty = true;
      syncPreview();
    } else if (t.id === 'cs-overlay') {
      state.overlayText = t.value;
      state.dirty = true;
      syncPreview();
    } else if (t.id === 'cs-audio') {
      state.audioTitle = t.value;
      state.dirty = true;
      syncPreview();
    } else if (t.id === 'cs-alt') {
      state.altText = t.value;
      if (state.media[0]) state.media[0].altText = t.value;
      state.dirty = true;
    } else if (t.getAttribute && t.getAttribute('data-edit')) {
      if (!state.edit) return;
      var field = t.getAttribute('data-edit');
      state.edit[field] = Number(t.value);
      var labels = { brightness: 'cs-val-bright', contrast: 'cs-val-contrast', saturate: 'cs-val-sat' };
      var out = document.getElementById(labels[field]);
      if (out) out.textContent = t.value + '%';
      drawEditor();
    }
  });

  root.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && event.target && event.target.matches && event.target.matches('[data-action="open-draft"]')) {
      event.preventDefault();
      openDraft(event.target.getAttribute('data-id'));
    }
  });

  window.addEventListener('beforeunload', function (event) {
    if (state.view === 'editor' && state.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */

  (async function boot() {
    await loadSession();
    if (state.user) {
      var initialFormat = new URLSearchParams(location.search).get('format');
      if (['post','reel'].includes(initialFormat)) {
        history.replaceState(history.state,'',location.pathname);
        startFormat(initialFormat);
      } else render();
      api('/circles').then(data=>{
        state.circles=data.items.filter(c=>c.canPost);
        if(document.getElementById('cs-visibility'))render();
      }).catch(()=>{});
      loadDrafts();
    } else {
      render();
    }
  })();
})();
