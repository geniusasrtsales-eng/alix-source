(function () {
  'use strict';
  var emoji = Array.from('😀😄😂🤣🥹😊😍🥰🤩🥳😎🤔🤭🫣😅😌🙃😮😴😭😤🫶🙌👏🤝🙏💪🔥✨💯🌟🎉🎊🎈🎁💐🌈☀🌙⚡🌊🏆🥇🎮🎵🎨📸📚✍🧠💡☕🍕🍿🍰🐱🐶🦊🦋🌻').concat(['❤️','👍','👍🏽','👍🏿','👋🏽','🙏🏿','💚','💜','🤍','🤍','🫂']);
  emoji = Array.from(new Set(emoji));
  // Stable lowercase IDs keep older messages readable across app versions.
  var stickers = {
    hooray: ['🎉', 'Hooray', 'peach', 'Celebrate'],
    heart: ['💖', 'Much love', 'pink', 'Love'],
    thanks: ['🌻', 'Thank you', 'mint', 'Everyday'],
    laugh: ['😹', 'So funny', 'lilac', 'Reactions'],
    wave: ['👋', 'Hello', 'mint', 'Everyday'],
    star: ['🌟', 'You shine', 'peach', 'Celebrate'],
    hug: ['🫂', 'Big hug', 'lilac', 'Love'],
    wow: ['🤩', 'Wow', 'pink', 'Reactions'],
    celebrate: ['🥳', 'Celebrate', 'peach', 'Celebrate'],
    confetti: ['🎊', 'Party time', 'lilac', 'Celebrate'],
    birthday: ['🎂', 'Happy birthday', 'pink', 'Celebrate'],
    congrats: ['🏆', 'Well done', 'peach', 'Celebrate'],
    cheers: ['🥂', 'Cheers', 'mint', 'Celebrate'],
    sparkle: ['✨', 'Sparkle', 'lilac', 'Celebrate'],
    gift: ['🎁', 'For you', 'pink', 'Celebrate'],
    dance: ['💃', 'Lets dance', 'peach', 'Celebrate'],
    love: ['🥰', 'So loved', 'pink', 'Love'],
    hearts: ['💕', 'Sending love', 'pink', 'Love'],
    kiss: ['😘', 'Kisses', 'peach', 'Love'],
    adore: ['😍', 'Adore', 'lilac', 'Love'],
    heartsmile: ['😊', 'Warm wishes', 'mint', 'Love'],
    missyou: ['💌', 'Miss you', 'pink', 'Love'],
    forever: ['💞', 'Together', 'lilac', 'Love'],
    smile: ['😄', 'Big smile', 'peach', 'Reactions'],
    giggle: ['😂', 'Cant stop laughing', 'lilac', 'Reactions'],
    surprised: ['😮', 'Oh wow', 'mint', 'Reactions'],
    thinking: ['🤔', 'Thinking', 'peach', 'Reactions'],
    sleepy: ['😴', 'Sleepy', 'lilac', 'Reactions'],
    cry: ['🥹', 'So touching', 'pink', 'Reactions'],
    fire: ['🔥', 'On fire', 'peach', 'Reactions'],
    cool: ['😎', 'So cool', 'mint', 'Reactions'],
    yes: ['🙌', 'Yes please', 'mint', 'Everyday'],
    welcome: ['🤗', 'Welcome', 'pink', 'Everyday'],
    goodluck: ['🍀', 'Good luck', 'mint', 'Everyday'],
    coffee: ['☕', 'Coffee time', 'peach', 'Everyday'],
    sunshine: ['☀️', 'Good morning', 'peach', 'Everyday'],
    moon: ['🌙', 'Good night', 'lilac', 'Everyday'],
    strong: ['💪', 'You got this', 'mint', 'Everyday'],
    peace: ['✌️', 'Peace', 'lilac', 'Everyday'],
    claps: ['👏', 'Applause', 'peach', 'Everyday'],
    rainbow: ['🌈', 'Bright days', 'pink', 'Everyday'],
    paws: ['🐾', 'Pawsome', 'mint', 'Everyday']
  };
  var stickerCategories = ['All', 'Celebrate', 'Love', 'Reactions', 'Everyday'];
  function storyStickers() {
    var groups = {};
    stickerCategories.slice(1).forEach(function (category) { groups[category] = []; });
    Object.entries(stickers).forEach(function (entry) {
      var info = entry[1];
      groups[info[3]].push([entry[0], info[0], info[1]]);
    });
    return groups;
  }
  function tile(info) {
    var node = document.createElement('span');
    node.className = 'alix-sticker alix-sticker--' + info[2];
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', info[1] + ' sticker');
    var icon = document.createElement('span');
    icon.textContent = info[0];
    icon.setAttribute('aria-hidden', 'true');
    var label = document.createElement('b');
    label.textContent = info[1];
    node.append(icon, label);
    return node;
  }
  function populate(host, emojis, select) {
    var grid = document.createElement('div');
    grid.className = 'alix-expression-grid';
    Array.from(new Set(emojis.concat(emoji))).forEach(function (ch) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = ch;
      b.setAttribute('aria-label', 'Emoji ' + ch);
      b.addEventListener('click', function () { select(ch); });
      grid.append(b);
    });
    var heading = document.createElement('strong');
    heading.textContent = 'Stickers';
    var tabs = document.createElement('div');
    tabs.className = 'alix-sticker-categories';
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Sticker categories');
    var pack = document.createElement('div');
    pack.className = 'alix-sticker-grid';
    function showCategory(category) {
      tabs.querySelectorAll('button').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.category === category));
      });
      pack.replaceChildren();
      Object.entries(stickers).forEach(function (entry) {
        if (category !== 'All' && entry[1][3] !== category) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', entry[1][1] + ' sticker');
        b.append(tile(entry[1]));
        b.addEventListener('click', function () { select('[[alix-sticker:' + entry[0] + ']]'); });
        pack.append(b);
      });
    }
    stickerCategories.forEach(function (category) {
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.category = category;
      b.textContent = category;
      b.addEventListener('click', function () { showCategory(category); });
      tabs.append(b);
    });
    showCategory('All');
    var modes = document.createElement('div');
    modes.className = 'alix-expression-modes';
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Expression type');
    ['Emoji', 'Stickers'].forEach(function (mode) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = mode;
      b.setAttribute('aria-pressed', String(mode === 'Emoji'));
      b.addEventListener('click', function () {
        modes.querySelectorAll('button').forEach(function (button) {
          button.setAttribute('aria-pressed', String(button === b));
        });
        var showStickers = mode === 'Stickers';
        grid.hidden = showStickers;
        heading.hidden = tabs.hidden = pack.hidden = !showStickers;
      });
      modes.append(b);
    });
    heading.hidden = tabs.hidden = pack.hidden = true;
    host.append(modes, grid, heading, tabs, pack);
  }
  function render(host, text, renderText) {
    String(text || '').split(/(\[\[alix-sticker:[a-z]+\]\])/).forEach(function (part) {
      var match = /^\[\[alix-sticker:([a-z]+)\]\]$/.exec(part);
      if (match && Object.hasOwn(stickers, match[1])) host.append(tile(stickers[match[1]]));
      else if (renderText && part) {
        var span = document.createElement('span');
        renderText(span, part);
        host.append(span);
      } else if (part) host.append(document.createTextNode(part));
    });
  }
  function previewText(text) {
    return String(text || '').replace(/\[\[alix-sticker:([a-z]+)\]\]/g, function (token, id) {
      return Object.hasOwn(stickers, id) ? '[' + stickers[id][1] + ' sticker]' : token;
    });
  }
  function attach(input) {
    var menu = document.createElement('details');
    menu.className = 'alix-expression-menu';
    var trigger = document.createElement('summary');
    trigger.setAttribute('aria-label', 'Emojis and stickers');
    trigger.textContent = '☺';
    var panel = document.createElement('div');
    panel.className = 'alix-expression-panel';
    populate(panel, [], function (value) {
      input.setRangeText(value, input.selectionStart, input.selectionEnd, 'end');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      menu.open = false;
      input.focus({ preventScroll: true });
    });
    menu.append(trigger, panel);
    input.before(menu);
  }
  window.AlixExpressions = { populate: populate, render: render, attach: attach, storyStickers: storyStickers, previewText: previewText };
})();
