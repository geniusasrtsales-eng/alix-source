/**
 * ALIX chat appearance.
 *
 * Adds a "Chat appearance" entry to the open conversation's three-dot menu and
 * a customization sheet with a live preview. It never edits the chat bundle:
 * everything is applied through CSS variables and data attributes on
 * #alix-chat-v2, so messaging, calls, receipts and delivery are untouched.
 *
 * Preferences are personal to this device/account and stored per conversation
 * in localStorage, with an optional "use for all chats" default.
 */
(function () {
  'use strict';
  if (window.__alixChatAppearance) return;
  window.__alixChatAppearance = true;

  var KEY = 'alix.chat.appearance.v1';
  var STYLE_ID = 'alixap-style';
  var BG_ID = 'alixap-bg';
  var ROOT = 'alix-chat-v2';

  var THEMES = [
    { id: 'classic', name: 'Classic ALIX', out: '#00a878', outText: '#ffffff', in: '#eef2f7', inText: '#101b35',
      wall: '', chrome: '', chromeText: '', field: 'rgba(16,27,53,.06)', fieldText: '#101b35', accent: '#00a878', dark: false },
    { id: 'ocean', name: 'Ocean', out: '#0e7490', outText: '#ffffff', in: '#e2f4fb', inText: '#0c2d3f',
      wall: 'linear-gradient(180deg,#e9f7ff 0%,#f7fcff 100%)', chrome: 'rgba(255,255,255,.72)', chromeText: '#0c2d3f',
      field: 'rgba(14,116,144,.1)', fieldText: '#0c2d3f', accent: '#0e7490', dark: false },
    { id: 'midnight', name: 'Midnight', out: '#2563eb', outText: '#ffffff', in: '#1c2739', inText: '#e8eefc',
      wall: 'linear-gradient(180deg,#0a1122 0%,#111c33 100%)', chrome: '#0f1a2e', chromeText: '#e8eefc',
      field: 'rgba(255,255,255,.1)', fieldText: '#e8eefc', accent: '#3b82f6', dark: true },
    { id: 'lavender', name: 'Lavender', out: '#7c5cff', outText: '#ffffff', in: '#f1ecff', inText: '#2a2140',
      wall: 'linear-gradient(180deg,#faf8ff 0%,#f3efff 100%)', chrome: 'rgba(255,255,255,.72)', chromeText: '#2a2140',
      field: 'rgba(124,92,255,.1)', fieldText: '#2a2140', accent: '#7c5cff', dark: false },
    { id: 'forest', name: 'Forest', out: '#15803d', outText: '#ffffff', in: '#e7f5ea', inText: '#10331c',
      wall: 'linear-gradient(180deg,#f3faf4 0%,#e9f6ed 100%)', chrome: 'rgba(255,255,255,.72)', chromeText: '#10331c',
      field: 'rgba(21,128,61,.1)', fieldText: '#10331c', accent: '#15803d', dark: false },
    { id: 'sunset', name: 'Sunset', out: '#f97316', outText: '#ffffff', in: '#fff1e6', inText: '#4a2410',
      wall: 'linear-gradient(180deg,#fff8f1 0%,#ffefe0 100%)', chrome: 'rgba(255,255,255,.7)', chromeText: '#4a2410',
      field: 'rgba(249,115,22,.12)', fieldText: '#4a2410', accent: '#f97316', dark: false },
    { id: 'minimal', name: 'Minimal White', out: '#111827', outText: '#ffffff', in: '#f4f5f7', inText: '#111827',
      wall: '#ffffff', chrome: '#ffffff', chromeText: '#111827',
      field: 'rgba(17,24,39,.06)', fieldText: '#111827', accent: '#111827', dark: false },
    { id: 'pink', name: 'Soft Pink', out: '#ec4899', outText: '#ffffff', in: '#ffe9f3', inText: '#4a1330',
      wall: 'linear-gradient(180deg,#fff7fb 0%,#ffeef6 100%)', chrome: 'rgba(255,255,255,.74)', chromeText: '#4a1330',
      field: 'rgba(236,72,153,.1)', fieldText: '#4a1330', accent: '#ec4899', dark: false },
    { id: 'graphite', name: 'Graphite', out: '#4b5563', outText: '#ffffff', in: '#1f2937', inText: '#f3f4f6',
      wall: 'linear-gradient(180deg,#0f1520 0%,#161f2e 100%)', chrome: '#141b27', chromeText: '#f3f4f6',
      field: 'rgba(255,255,255,.09)', fieldText: '#f3f4f6', accent: '#9ca3af', dark: true },
    { id: 'aurora', name: 'Aurora', out: '#0d9488', outText: '#ecfeff', in: '#102a2e', inText: '#e6fffb',
      wall: 'linear-gradient(160deg,#071e22 0%,#0b2b30 45%,#14303f 100%)', chrome: '#0a2126', chromeText: '#e6fffb',
      field: 'rgba(255,255,255,.1)', fieldText: '#e6fffb', accent: '#2dd4bf', dark: true }
  ];

  var BUBBLES = [
    { id: 'classic', name: 'Classic', radius: 14, padY: 8, padX: 12, shadow: 'none', max: '78%' },
    { id: 'soft', name: 'Soft', radius: 19, padY: 9, padX: 13, shadow: 'none', max: '78%' },
    { id: 'flat', name: 'Minimal', radius: 10, padY: 7, padX: 11, shadow: 'none', max: '76%' },
    { id: 'compact', name: 'Compact', radius: 12, padY: 5, padX: 10, shadow: 'none', max: '70%' },
    { id: 'modern', name: 'Modern', radius: 17, padY: 8, padX: 13, shadow: 'none', max: '78%' },
    { id: 'floating', name: 'Floating', radius: 21, padY: 9, padX: 14, shadow: '0 6px 18px rgba(8,14,26,.14)', max: '76%' },
    { id: 'gradient', name: 'Gradient', radius: 16, padY: 8, padX: 13, shadow: '0 4px 14px rgba(8,14,26,.16)', max: '78%' },
    { id: 'outlined', name: 'Outlined', radius: 14, padY: 8, padX: 12, shadow: 'none', max: '78%' }
  ];

  var PALETTES = [
    { id: 'theme', name: 'Theme', out: '', in: '' },
    { id: 'emerald', name: 'Emerald', out: '#00a878', outText: '#ffffff', in: '#e8f7f1', inText: '#0c2c22' },
    { id: 'sky', name: 'Sky', out: '#2563eb', outText: '#ffffff', in: '#e8f0ff', inText: '#132a4d' },
    { id: 'violet', name: 'Violet', out: '#7c5cff', outText: '#ffffff', in: '#f0ecff', inText: '#251c44' },
    { id: 'amber', name: 'Amber', out: '#d97706', outText: '#ffffff', in: '#fff4e2', inText: '#42250a' },
    { id: 'rose', name: 'Rose', out: '#e11d48', outText: '#ffffff', in: '#ffe9ee', inText: '#4a1220' },
    { id: 'graphite', name: 'Graphite', out: '#111827', outText: '#ffffff', in: '#f2f4f7', inText: '#111827' }
  ];

  var BACKGROUNDS = [
    { id: 'theme', name: 'Theme' },
    { id: 'none', name: 'None' },
    { id: 'dots', name: 'Dots', css: 'radial-gradient(rgba(16,27,53,.14) 1px, transparent 1.2px)', size: '16px 16px', base: '#f6f8fb' },
    { id: 'waves', name: 'Waves', css: 'repeating-linear-gradient(135deg, rgba(0,168,120,.09) 0 10px, rgba(0,168,120,0) 10px 24px)', size: 'auto', base: '#f4fbf8' },
    { id: 'grid', name: 'Grid', css: 'linear-gradient(rgba(16,27,53,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(16,27,53,.07) 1px, transparent 1px)', size: '24px 24px', base: '#f8fafc' },
    { id: 'glow', name: 'Glow', css: 'radial-gradient(60% 50% at 18% 12%, rgba(0,168,120,.22), transparent 62%), radial-gradient(55% 45% at 88% 78%, rgba(37,99,235,.16), transparent 60%)', size: 'cover', base: '#f4f8ff' },
    { id: 'sand', name: 'Sand', css: 'linear-gradient(160deg, rgba(255,237,213,.9), rgba(255,247,237,.9))', size: 'cover', base: '#fff8f0' },
    { id: 'night', name: 'Night', css: 'radial-gradient(70% 55% at 20% 10%, rgba(59,130,246,.22), transparent 60%), radial-gradient(50% 45% at 85% 85%, rgba(45,212,191,.16), transparent 60%)', size: 'cover', base: '#0b1220', dark: true }
  ];

  var DEFAULT = { v: 1, theme: 'classic', bubble: 'classic', palette: 'theme', bg: 'theme', dim: 0, font: 1, radius: null, all: false };

  function byId(list, id) {
    for (var i = 0; i < list.length; i += 1) if (list[i].id === id) return list[i];
    return list[0];
  }

  function conversationId() {
    var match = /^\/messages\/([^/?#]+)/.exec(location.pathname);
    return match ? match[1] : null;
  }

  function storageKey(conv, all) {
    var me = window.AlixChatMe || 'local';
    return KEY + ':' + me + ':' + (all ? 'default' : conv || 'default');
  }

  function savedFor(conv) {
    try {
      return JSON.parse(localStorage.getItem(storageKey(conv, false)) || 'null') ||
        JSON.parse(localStorage.getItem(storageKey(conv, true)) || 'null');
    } catch (e) {
      return null;
    }
  }

  function load(conv) {
    var saved = savedFor(conv);
    var out = {};
    Object.keys(DEFAULT).forEach(function (k) { out[k] = DEFAULT[k]; });
    if (saved && typeof saved === 'object') Object.keys(DEFAULT).forEach(function (k) {
      if (saved[k] !== undefined) out[k] = saved[k];
    });
    return out;
  }

  function save(conv, settings) {
    try {
      localStorage.setItem(storageKey(conv, false), JSON.stringify(settings));
      if (settings.all) localStorage.setItem(storageKey(conv, true), JSON.stringify(settings));
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- styles */

  var CSS = [
    '#' + ROOT + ' > #' + BG_ID + '{position:absolute;inset:0;z-index:0;pointer-events:none;',
    'background-size:cover;background-position:center;background-repeat:no-repeat}',
    '#' + ROOT + ' > #' + BG_ID + '::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,var(--ap-dim,0))}',
    '#' + ROOT + '.cv2-has-bg > #' + BG_ID + '{display:none}',

    /* The messages stylesheet hard-codes WhatsApp bubble colours with
       !important, so appearance must also be !important and carry the theme
       attribute for specificity. */
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-bubble{background:var(--ap-in)!important;',
    'color:var(--ap-in-text)!important;border-radius:var(--ap-radius,14px)!important;',
    'padding:var(--ap-pad-y,8px) var(--ap-pad-x,12px)!important;',
    'font-size:var(--ap-font,14.5px);line-height:var(--ap-leading,1.4);',
    'box-shadow:var(--ap-shadow,none)!important;max-width:var(--ap-max,78%)!important;',
    'border:0!important}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-row.me .cv2-bubble{',
    'background:var(--ap-out)!important;color:var(--ap-out-text)!important}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-row.them .cv2-bubble{',
    'background:var(--ap-in)!important;color:var(--ap-in-text)!important}',
    '#' + ROOT + '.alixap-on .cv2-bubble a{color:inherit}',

    '#' + ROOT + '[data-ap-bubble="modern"].alixap-on[data-ap-theme] .cv2-row.me .cv2-bubble{',
    'border-bottom-right-radius:4px!important}',
    '#' + ROOT + '[data-ap-bubble="modern"].alixap-on[data-ap-theme] .cv2-row.them .cv2-bubble{',
    'border-bottom-left-radius:4px!important}',
    '#' + ROOT + '[data-ap-bubble="outlined"].alixap-on[data-ap-theme] .cv2-row.me .cv2-bubble{',
    'background:transparent!important;border:1.5px solid var(--ap-out)!important;',
    'color:var(--ap-in-text)!important}',
    '#' + ROOT + '[data-ap-bubble="outlined"].alixap-on[data-ap-theme] .cv2-row.them .cv2-bubble{',
    'background:transparent!important;border:1.5px solid rgba(128,138,158,.5)!important;color:var(--ap-in-text)!important}',
    '#' + ROOT + '[data-ap-bubble="gradient"].alixap-on[data-ap-theme] .cv2-row.me .cv2-bubble{',
    'background:linear-gradient(135deg,var(--ap-out),var(--ap-out-2,var(--ap-out)))!important}',

    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-top{background:var(--ap-chrome,transparent);',
    'color:var(--ap-chrome-text,inherit);border-bottom-color:transparent}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-name{color:var(--ap-chrome-text,inherit)}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-sub{color:var(--ap-chrome-text,inherit);opacity:.62}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-top .cv2-icon{color:var(--ap-chrome-text,inherit)}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-bar{background:var(--ap-chrome,transparent)}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-field{background:var(--ap-field,rgba(16,27,53,.06))}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-input{color:var(--ap-field-text,inherit)}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-bar .cv2-icon{color:var(--ap-field-text,inherit);opacity:.72}',
    '#' + ROOT + '.alixap-on[data-ap-theme] .cv2-send{color:var(--ap-accent,#00a878)}',

    /* menu entry */
    '#' + ROOT + ' .cv2-menu button .alixap-menu-ic{display:inline-flex;align-items:center;justify-content:center}',
    '#' + ROOT + ' .cv2-menu button .alixap-menu-ic svg{width:15px;height:15px}',

    /* ---------------------------------------------------------- the sheet */
    '.alixap-layer{position:fixed;inset:0;z-index:99985;display:flex;align-items:flex-end;justify-content:center}',
    '.alixap-scrim{position:absolute;inset:0;border:0;padding:0;background:rgba(4,10,20,.5);',
    '-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);animation:alixap-fade .18s ease}',
    '.alixap-sheet{position:relative;z-index:1;width:100%;max-width:560px;max-height:90vh;display:flex;',
    'flex-direction:column;background:var(--surface,#fff);color:var(--text,#101b35);',
    'border:1px solid var(--border,#e4eaf2);border-bottom:0;border-radius:22px 22px 0 0;overflow:hidden;',
    'box-shadow:0 -24px 60px rgba(4,10,20,.35);animation:alixap-up .28s cubic-bezier(.22,1,.36,1)}',
    '.alixap-head{display:flex;align-items:center;gap:10px;padding:18px 18px 12px;',
    'border-bottom:1px solid var(--border,#e9eef5);flex:0 0 auto}',
    '.alixap-head h3{margin:0;font-size:16px;font-weight:700;letter-spacing:-.015em}',
    '.alixap-head p{margin:2px 0 0;font-size:11.5px;color:var(--text-muted,#61708c)}',
    '.alixap-close{margin-left:auto;width:34px;height:34px;border:0;border-radius:50%;',
    'background:var(--surface-2,#f1f4f8);color:var(--text-muted,#61708c);display:grid;place-items:center;',
    'cursor:pointer;flex:0 0 auto}',
    '.alixap-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px 8px}',

    /* preview */
    '.alixap-preview{position:relative;border-radius:16px;padding:14px 12px;overflow:hidden;',
    'border:1px solid var(--border,#e6ebf2);background:var(--ap-pv-wall,#f6f8fb);min-height:118px;',
    'display:flex;flex-direction:column;justify-content:flex-end;gap:6px;margin-bottom:16px;isolation:isolate}',
    '.alixap-preview::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--ap-pv-wall,#f6f8fb)}',
    '.alixap-pv-row{display:flex}',
    '.alixap-pv-row.me{justify-content:flex-end}',
    '.alixap-pv-b{max-width:78%;padding:var(--ap-pv-py,8px) var(--ap-pv-px,12px);',
    'font-size:var(--ap-pv-font,13px);line-height:1.35;border-radius:var(--ap-pv-radius,14px);',
    'box-shadow:var(--ap-pv-shadow,none);overflow-wrap:anywhere}',
    '.alixap-pv-row.them .alixap-pv-b{background:var(--ap-pv-in,#eef2f7);color:var(--ap-pv-in-text,#101b35)}',
    '.alixap-pv-row.me .alixap-pv-b{background:var(--ap-pv-out,#00a878);color:var(--ap-pv-out-text,#fff)}',
    '.alixap-preview[data-bubble="modern"] .alixap-pv-row.me .alixap-pv-b{border-bottom-right-radius:4px}',
    '.alixap-preview[data-bubble="modern"] .alixap-pv-row.them .alixap-pv-b{border-bottom-left-radius:4px}',
    '.alixap-preview[data-bubble="outlined"] .alixap-pv-row.me .alixap-pv-b{background:transparent;',
    'border:1.5px solid var(--ap-pv-out,#00a878);color:var(--ap-pv-out,#00a878)}',
    '.alixap-preview[data-bubble="outlined"] .alixap-pv-row.them .alixap-pv-b{background:transparent;',
    'border:1.5px solid rgba(128,138,158,.5)}',
    '.alixap-preview[data-bubble="gradient"] .alixap-pv-row.me .alixap-pv-b{',
    'background:linear-gradient(135deg,var(--ap-pv-out,#00a878),var(--ap-pv-out2,#06b6d4))}',
    '.alixap-pv-meta{font-size:10px;opacity:.6;margin-top:2px}',

    /* sections */
    '.alixap-sec{margin-bottom:18px}',
    '.alixap-sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:9px}',
    '.alixap-sec-title{font-size:12px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;',
    'color:var(--text-muted,#61708c)}',
    '.alixap-sec-hint{font-size:11px;color:var(--text-subtle,#93a0b4)}',
    '.alixap-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.alixap-theme{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:12px;',
    'border:1px solid var(--border,#e6ebf2);background:var(--surface,#fff);color:inherit;font:inherit;',
    'font-size:12px;font-weight:600;text-align:left;cursor:pointer;transition:border-color .14s ease,box-shadow .14s ease}',
    '.alixap-theme.is-on{border-color:var(--accent,#00a878);box-shadow:0 0 0 2px rgba(0,168,120,.16)}',
    '.alixap-swatches{display:flex;flex:0 0 auto}',
    '.alixap-swatches i{display:block;width:14px;height:14px;border-radius:50%;border:1.5px solid #fff;',
    'box-shadow:0 0 0 1px rgba(16,27,53,.08)}',
    '.alixap-swatches i + i{margin-left:-5px}',
    '.alixap-chips{display:flex;flex-wrap:wrap;gap:7px}',
    '.alixap-chip{padding:7px 11px;border-radius:999px;border:1px solid var(--border,#e6ebf2);',
    'background:var(--surface,#fff);color:inherit;font:inherit;font-size:12px;font-weight:600;cursor:pointer}',
    '.alixap-chip.is-on{background:var(--accent-soft,#e8f7f1);border-color:var(--accent-soft-border,#c9ecdf);',
    'color:var(--accent-strong,#0b7a57)}',
    '.alixap-palette{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 4px;',
    'border-radius:12px;border:1px solid var(--border,#e6ebf2);background:var(--surface,#fff);',
    'color:inherit;font:inherit;font-size:10.5px;font-weight:600;cursor:pointer}',
    '.alixap-palette.is-on{border-color:var(--accent,#00a878);box-shadow:0 0 0 2px rgba(0,168,120,.16)}',
    '.alixap-palette .alixap-wedge{display:flex}',
    '.alixap-palette .alixap-wedge i{width:18px;height:18px;border-radius:6px;border:1.5px solid #fff;display:block;',
    'box-shadow:0 0 0 1px rgba(16,27,53,.08)}',
    '.alixap-palette .alixap-wedge i + i{margin-left:-6px}',
    '.alixap-bgs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}',
    '.alixap-bg{display:flex;flex-direction:column;align-items:center;gap:5px;border:0;background:none;',
    'padding:0;color:inherit;font:inherit;font-size:10.5px;font-weight:600;cursor:pointer}',
    '.alixap-bg i{display:block;width:100%;aspect-ratio:1;border-radius:11px;border:1.5px solid var(--border,#e6ebf2);',
    'background-size:cover;background-position:center}',
    '.alixap-bg.is-on i{border-color:var(--accent,#00a878);box-shadow:0 0 0 2px rgba(0,168,120,.16)}',
    '.alixap-seg{display:flex;gap:4px;padding:3px;border-radius:11px;background:var(--surface-2,#f1f4f8)}',
    '.alixap-seg button{flex:1;border:0;border-radius:8px;padding:8px 0;background:none;color:inherit;',
    'font:inherit;font-size:12px;font-weight:600;cursor:pointer}',
    '.alixap-seg button.is-on{background:var(--surface,#fff);box-shadow:0 1px 3px rgba(16,27,53,.14)}',
    '.alixap-range{display:flex;align-items:center;gap:10px}',
    '.alixap-range input{flex:1;accent-color:var(--accent,#00a878)}',
    '.alixap-range output{min-width:38px;text-align:right;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;',
    'color:var(--text-muted,#61708c)}',
    '.alixap-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0}',
    '.alixap-switch span{font-size:13px;font-weight:600}',
    '.alixap-switch small{display:block;font-size:11px;font-weight:500;color:var(--text-muted,#61708c);margin-top:2px}',
    '.alixap-toggle{position:relative;width:42px;height:24px;border-radius:999px;border:0;background:var(--surface-3,#e8edf4);',
    'cursor:pointer;transition:background .16s ease;flex:0 0 auto}',
    '.alixap-toggle::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;',
    'background:#fff;box-shadow:0 1px 3px rgba(16,27,53,.25);transition:transform .16s ease}',
    '.alixap-toggle.is-on{background:var(--accent,#00a878)}',
    '.alixap-toggle.is-on::after{transform:translateX(18px)}',

    '.alixap-foot{flex:0 0 auto;display:flex;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));',
    'border-top:1px solid var(--border,#e9eef5);background:var(--surface,#fff)}',
    '.alixap-btn{flex:1;height:44px;border-radius:12px;border:0;font:inherit;font-size:14px;font-weight:700;cursor:pointer}',
    '.alixap-reset{flex:0 0 auto;padding:0 16px;background:var(--surface-2,#f1f4f8);color:var(--text,#101b35)}',
    '.alixap-apply{background:var(--accent,#00a878);color:#fff}',
    '.alixap-apply:active{transform:scale(.99)}',

    '@keyframes alixap-up{from{transform:translateY(22px);opacity:.5}to{transform:translateY(0);opacity:1}}',
    '@keyframes alixap-fade{from{opacity:0}to{opacity:1}}',
    '@media (min-width:768px){.alixap-layer{align-items:center;padding:24px}',
    '  .alixap-sheet{border-radius:20px;border-bottom:1px solid var(--border,#e4eaf2);max-height:86vh;',
    '    box-shadow:0 30px 80px -24px rgba(4,10,20,.45)}}',
    '@media (prefers-reduced-motion: reduce){.alixap-sheet,.alixap-scrim{animation:none}}'
  ].join('\n');

  function injectStyle() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) {
      // Keep this stylesheet last so its !important rules win ties with the
      // chat's own stylesheet, which is injected when a conversation mounts.
      if (document.head.lastElementChild !== existing) document.head.appendChild(existing);
      return;
    }
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------- applying */

  function styleFor(id) { return byId(BUBBLES, id); }

  function bubbleVars(root, settings) {
    var style = styleFor(settings.bubble);
    var theme = byId(THEMES, settings.theme);
    var palette = byId(PALETTES, settings.palette);
    var out = palette.out || theme.out;
    var outText = palette.outText || theme.outText;
    var inC = palette.in || theme.in;
    var inText = palette.inText || theme.inText;
    var radius = settings.radius == null ? style.radius : settings.radius;
    var font = 14.5 * (settings.font || 1);

    root.style.setProperty('--ap-out', out);
    root.style.setProperty('--ap-out-text', outText);
    root.style.setProperty('--ap-out-2', theme.accent || out);
    root.style.setProperty('--ap-in', inC);
    root.style.setProperty('--ap-in-text', inText);
    root.style.setProperty('--ap-radius', radius + 'px');
    root.style.setProperty('--ap-pad-y', style.padY + 'px');
    root.style.setProperty('--ap-pad-x', style.padX + 'px');
    root.style.setProperty('--ap-shadow', style.shadow);
    root.style.setProperty('--ap-max', style.max);
    root.style.setProperty('--ap-font', font.toFixed(1) + 'px');
    root.style.setProperty('--ap-leading', settings.bubble === 'compact' ? '1.32' : '1.4');
    root.style.setProperty('--ap-chrome', theme.chrome || 'transparent');
    root.style.setProperty('--ap-chrome-text', theme.chromeText || '');
    root.style.setProperty('--ap-field', theme.field || 'rgba(16,27,53,.06)');
    root.style.setProperty('--ap-field-text', theme.fieldText || '');
    root.style.setProperty('--ap-accent', theme.accent || '#00a878');
    root.setAttribute('data-ap-theme', settings.theme);
    root.setAttribute('data-ap-bubble', settings.bubble);
    root.classList.add('alixap-on');
  }

  function applyBackground(root, settings) {
    var layer = root.querySelector('#' + BG_ID);
    if (!layer) {
      layer = document.createElement('div');
      layer.id = BG_ID;
      root.insertBefore(layer, root.firstChild);
    }
    var theme = byId(THEMES, settings.theme);
    var value = '';
    var size = 'cover';
    var base = '';
    if (settings.bg === 'theme') {
      value = theme.wall || '';
    } else if (settings.bg !== 'none') {
      var bg = byId(BACKGROUNDS, settings.bg);
      value = bg.css || '';
      size = bg.size || 'cover';
      base = bg.base || '';
    }
    layer.style.backgroundImage = value || 'none';
    layer.style.backgroundColor = base || 'transparent';
    layer.style.backgroundSize = size;
    layer.style.setProperty('--ap-dim', String((settings.dim || 0) / 100));
  }

  function applyToChat(settings, silent) {
    var root = document.getElementById(ROOT);
    if (!root) return false;
    injectStyle();
    bubbleVars(root, settings);
    applyBackground(root, settings);
    if (!silent) {
      root.classList.add('alixap-applied');
      root.dispatchEvent(new CustomEvent('alix:appearance', { detail: settings }));
    }
    return true;
  }

  var lastKey = '';

  function sync() {
    var root = document.getElementById(ROOT);
    var conv = conversationId();
    if (!root || !conv) { lastKey = ''; return; }
    var key = conv + ':' + (window.AlixChatMe || '');
    if (key === lastKey && root.classList.contains('alixap-on')) return;
    lastKey = key;
    // Never repaint a chat the user has not customized: the app's own look is
    // the default, and forcing ours on first open could clash with dark mode.
    if (savedFor(conv)) applyToChat(load(conv), true);
    watchMenu(root);
  }

  /* --------------------------------------------------------- menu injection */

  var menuObserver = null;
  var watchedMenu = null;

  function paletteIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H13a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4 5 5 0 0 0-5-5Z"/>' +
      '<circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="6.5" r="1"/></svg>';
  }

  function addMenuEntry(menu) {
    if (!menu || menu.querySelector('[data-alixap-menu]')) return;
    var item = document.createElement('button');
    item.type = 'button';
    item.setAttribute('data-alixap-menu', '1');
    item.innerHTML = '<span class="alixap-menu-ic">' + paletteIcon() + '</span> Chat appearance';
    item.addEventListener('click', function () {
      item.closest('.cv2-menu').hidden = true;
      openPanel();
    });
    // Sit next to the existing "Chat background" entry.
    var buttons = menu.querySelectorAll('button');
    var anchor = null;
    for (var i = 0; i < buttons.length; i += 1) {
      if (/chat background/i.test(buttons[i].textContent || '')) { anchor = buttons[i]; break; }
    }
    if (anchor && anchor.parentNode === menu) menu.insertBefore(item, anchor.nextSibling);
    else menu.insertBefore(item, menu.firstChild);
  }

  function watchMenu(root) {
    var menu = root.querySelector('.cv2-menu');
    if (!menu) return;
    if (watchedMenu === menu && menuObserver) { addMenuEntry(menu); return; }
    if (menuObserver) menuObserver.disconnect();
    watchedMenu = menu;
    addMenuEntry(menu);
    menuObserver = new MutationObserver(function () { addMenuEntry(menu); });
    menuObserver.observe(menu, { childList: true });
  }

  /* ------------------------------------------------------------ the panel */

  function previewVars(node, settings) {
    var theme = byId(THEMES, settings.theme);
    var palette = byId(PALETTES, settings.palette);
    var style = styleFor(settings.bubble);
    var radius = settings.radius == null ? style.radius : settings.radius;
    node.style.setProperty('--ap-pv-out', palette.out || theme.out);
    node.style.setProperty('--ap-pv-out-text', palette.outText || theme.outText);
    node.style.setProperty('--ap-pv-out2', theme.accent || theme.out);
    node.style.setProperty('--ap-pv-in', palette.in || theme.in);
    node.style.setProperty('--ap-pv-in-text', palette.inText || theme.inText);
    node.style.setProperty('--ap-pv-radius', radius + 'px');
    node.style.setProperty('--ap-pv-py', style.padY + 'px');
    node.style.setProperty('--ap-pv-px', style.padX + 'px');
    node.style.setProperty('--ap-pv-font', (13 * (settings.font || 1)).toFixed(1) + 'px');
    node.style.setProperty('--ap-pv-shadow', style.shadow);
    node.setAttribute('data-bubble', settings.bubble);

    var wall = '';
    if (settings.bg === 'theme') wall = theme.wall || 'var(--surface-2,#f1f4f8)';
    else if (settings.bg !== 'none') {
      var bg = byId(BACKGROUNDS, settings.bg);
      wall = [bg.css, bg.base].filter(Boolean).join(', ');
      if (bg.css && bg.base) wall = bg.css + ', ' + bg.base;
      else wall = bg.base || bg.css || '';
    } else wall = 'var(--surface-2,#f1f4f8)';
    node.style.setProperty('--ap-pv-wall', wall || 'var(--surface-2,#f1f4f8)');
    node.style.setProperty('--ap-pv-dim', String((settings.dim || 0) / 100));
  }

  function openPanel() {
    var conv = conversationId();
    if (!conv) return;
    injectStyle();
    var draft = load(conv);

    var wrap = document.createElement('div');
    wrap.className = 'alixap-layer';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Chat appearance');

    var scrim = document.createElement('button');
    scrim.type = 'button';
    scrim.className = 'alixap-scrim';
    scrim.setAttribute('aria-label', 'Close chat appearance');

    var sheet = document.createElement('div');
    sheet.className = 'alixap-sheet';
    sheet.innerHTML =
      '<div class="alixap-head"><div><h3>Chat appearance</h3>' +
      '<p>Only you see these changes.</p></div>' +
      '<button class="alixap-close" type="button" aria-label="Close">&#10005;</button></div>' +
      '<div class="alixap-body">' +
      '<div class="alixap-preview">' +
      '<div class="alixap-pv-row them"><div class="alixap-pv-b">Hey! This chat feels<br>so much more like us.</div></div>' +
      '<div class="alixap-pv-row me"><div class="alixap-pv-b">Right? I love this theme.<span class="alixap-pv-meta"> · 09:41</span></div></div>' +
      '</div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Theme</span>' +
      '<span class="alixap-sec-hint">10 curated</span></div><div class="alixap-grid" data-sec="themes"></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Bubble style</span></div>' +
      '<div class="alixap-chips" data-sec="bubbles"></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Bubble colour</span>' +
      '<span class="alixap-sec-hint">outgoing · incoming</span></div>' +
      '<div class="alixap-grid" data-sec="palettes"></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Background</span></div>' +
      '<div class="alixap-bgs" data-sec="bgs"></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Background depth</span>' +
      '<output data-out="dim">0%</output></div>' +
      '<div class="alixap-range"><input type="range" min="0" max="60" step="5" data-sec="dim" aria-label="Background depth"></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Text size</span></div>' +
      '<div class="alixap-seg" data-sec="font">' +
      '<button type="button" data-font="0.94">Small</button><button type="button" data-font="1">Default</button>' +
      '<button type="button" data-font="1.08">Large</button></div></div>' +
      '<div class="alixap-sec"><div class="alixap-sec-head"><span class="alixap-sec-title">Bubble roundness</span>' +
      '<output data-out="radius">14</output></div>' +
      '<div class="alixap-range"><input type="range" min="4" max="24" step="1" data-sec="radius" aria-label="Bubble roundness"></div></div>' +
      '<div class="alixap-switch"><span>Use for all chats<small>Apply this look to every conversation on this device.</small></span>' +
      '<button type="button" class="alixap-toggle" data-sec="all" aria-label="Use for all chats"></button></div>' +
      '</div>' +
      '<div class="alixap-foot"><button type="button" class="alixap-btn alixap-reset">Reset</button>' +
      '<button type="button" class="alixap-btn alixap-apply">Apply</button></div>';

    wrap.appendChild(scrim);
    wrap.appendChild(sheet);
    document.body.appendChild(wrap);

    var preview = sheet.querySelector('.alixap-preview');
    var themesEl = sheet.querySelector('[data-sec="themes"]');
    var bubblesEl = sheet.querySelector('[data-sec="bubbles"]');
    var palettesEl = sheet.querySelector('[data-sec="palettes"]');
    var bgsEl = sheet.querySelector('[data-sec="bgs"]');
    var dimEl = sheet.querySelector('[data-sec="dim"]');
    var dimOut = sheet.querySelector('[data-out="dim"]');
    var fontEl = sheet.querySelector('[data-sec="font"]');
    var radiusEl = sheet.querySelector('[data-sec="radius"]');
    var radiusOut = sheet.querySelector('[data-out="radius"]');
    var allEl = sheet.querySelector('[data-sec="all"]');

    THEMES.forEach(function (theme) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alixap-theme';
      b.setAttribute('data-theme', theme.id);
      b.innerHTML = '<span class="alixap-swatches"><i style="background:' + theme.out + '"></i>' +
        '<i style="background:' + theme.in + '"></i></span><span>' + theme.name + '</span>';
      b.addEventListener('click', function () { draft.theme = theme.id; draft.palette = 'theme'; draft.bg = 'theme'; syncUI(); });
      themesEl.appendChild(b);
    });

    BUBBLES.forEach(function (style) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alixap-chip';
      b.setAttribute('data-bubble', style.id);
      b.textContent = style.name;
      b.addEventListener('click', function () {
        draft.bubble = style.id;
        draft.radius = style.radius;
        syncUI();
      });
      bubblesEl.appendChild(b);
    });

    PALETTES.forEach(function (p) {
      var theme = byId(THEMES, draft.theme);
      var out = p.out || theme.out;
      var inn = p.in || theme.in;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alixap-palette';
      b.setAttribute('data-palette', p.id);
      b.innerHTML = '<span class="alixap-wedge"><i style="background:' + out + '"></i>' +
        '<i style="background:' + inn + '"></i></span><span>' + p.name + '</span>';
      b.addEventListener('click', function () { draft.palette = p.id; syncUI(); });
      palettesEl.appendChild(b);
    });

    BACKGROUNDS.forEach(function (bg) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'alixap-bg';
      b.setAttribute('data-bg', bg.id);
      var style = '';
      if (bg.id === 'theme') style = 'background:linear-gradient(135deg,#00a878,#101b35)';
      else if (bg.id === 'none') style = 'background:repeating-linear-gradient(45deg,#f1f4f8 0 6px,#fff 6px 12px)';
      else style = 'background:' + (bg.css ? bg.css + ',' : '') + (bg.base || '#f1f4f8');
      b.innerHTML = '<i style="' + style + '"></i><span>' + bg.name + '</span>';
      b.addEventListener('click', function () { draft.bg = bg.id; syncUI(); });
      bgsEl.appendChild(b);
    });

    fontEl.addEventListener('click', function (event) {
      var b = event.target.closest('button[data-font]');
      if (!b) return;
      draft.font = Number(b.getAttribute('data-font'));
      syncUI();
    });
    radiusEl.addEventListener('input', function () {
      draft.radius = Number(radiusEl.value);
      syncUI();
    });
    dimEl.addEventListener('input', function () {
      draft.dim = Number(dimEl.value);
      syncUI();
    });
    allEl.addEventListener('click', function () {
      draft.all = !draft.all;
      syncUI();
    });

    function syncUI() {
      previewVars(preview, draft);
      themesEl.querySelectorAll('[data-theme]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-theme') === draft.theme);
      });
      bubblesEl.querySelectorAll('[data-bubble]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-bubble') === draft.bubble);
      });
      palettesEl.querySelectorAll('[data-palette]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-palette') === draft.palette);
      });
      bgsEl.querySelectorAll('[data-bg]').forEach(function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-bg') === draft.bg);
      });
      fontEl.querySelectorAll('[data-font]').forEach(function (b) {
        b.classList.toggle('is-on', Number(b.getAttribute('data-font')) === Number(draft.font));
      });
      allEl.classList.toggle('is-on', !!draft.all);
      var radius = draft.radius == null ? styleFor(draft.bubble).radius : draft.radius;
      radiusEl.value = String(radius);
      radiusOut.textContent = String(radius);
      dimEl.value = String(draft.dim || 0);
      dimOut.textContent = (draft.dim || 0) + '%';
    }

    function closePanel() {
      wrap.style.opacity = '0';
      wrap.style.transition = 'opacity .16s ease';
      setTimeout(function () { wrap.remove(); }, 170);
    }

    scrim.addEventListener('click', closePanel);
    sheet.querySelector('.alixap-close').addEventListener('click', closePanel);
    sheet.querySelector('.alixap-reset').addEventListener('click', function () {
      draft = { v: 1, theme: 'classic', bubble: 'classic', palette: 'theme', bg: 'theme', dim: 0, font: 1, radius: null, all: false };
      syncUI();
    });
    sheet.querySelector('.alixap-apply').addEventListener('click', function () {
      draft.v = 1;
      save(conv, draft);
      applyToChat(draft);
      lastKey = conv + ':' + (window.AlixChatMe || '');
      closePanel();
    });

    syncUI();
  }

  /* -------------------------------------------------------------- lifecycle */

  function boot() {
    injectStyle();
    sync();
    setInterval(sync, 800);
    ['pushState', 'replaceState'].forEach(function (name) {
      var original = history[name];
      if (typeof original !== 'function') return;
      history[name] = function () {
        var result = original.apply(this, arguments);
        setTimeout(sync, 60);
        return result;
      };
    });
    window.addEventListener('popstate', function () { setTimeout(sync, 60); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.AlixChatAppearance = {
    open: openPanel,
    apply: function (settings) { return applyToChat(settings || load(conversationId())); },
    get: function () { return load(conversationId()); }
  };
})();
