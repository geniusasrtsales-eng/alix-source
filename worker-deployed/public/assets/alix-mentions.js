(function () {
  'use strict';
  var selector = '.alixc-composer input, .axr-composer input, #cs-caption';
  var token = /(^|[^a-z0-9_@.])@([a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?)(?![a-z0-9_]|\.[a-z0-9_.])/gi;
  var live = new Map(), waiting = new Map(), scheduled = false;
  function get(query, signal) {
    return fetch('/api/users/mentions/lookup?' + query, { credentials: 'same-origin', signal: signal })
      .then(function (res) { if (!res.ok) throw Error('Lookup unavailable'); return res.json(); })
      .then(function (data) { return data.items || []; });
  }
  function resolve(name) {
    var found = live.get(name);
    if (found && found.until > Date.now()) return Promise.resolve(found.user);
    return new Promise(function (done) {
      if (!waiting.has(name)) waiting.set(name, []);
      waiting.get(name).push(done);
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(function () {
        scheduled = false;
        var batch = waiting;
        waiting = new Map();
        var keys = [...batch.keys()];
        for (var i = 0; i < keys.length; i += 12) lookupBatch(keys.slice(i, i + 12), batch);
      });
    });
  }
  function lookupBatch(keys, batch) {
    get('names=' + encodeURIComponent(keys.join(','))).then(function (users) {
      if (live.size > 300) live.clear();
      keys.forEach(function (key) {
        var user = users.find(function (row) { return row.username === key; });
        live.set(key, { user: user, until: Date.now() + 15000 });
        batch.get(key).forEach(function (done) { done(user); });
      });
    }).catch(function () { keys.forEach(function (key) { batch.get(key).forEach(function (done) { done(null); }); }); });
  }
  function linkify(node) {
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    var texts = [];
    for (var text; (text = walker.nextNode());) if (!text.parentElement.closest('a,button')) texts.push(text);
    texts.forEach(function (part) {
      var matches = [...part.data.matchAll(token)];
      if (!matches.length) return;
      var fragment = document.createDocumentFragment(), last = 0;
      matches.forEach(function (match) {
        var start = match.index + match[1].length;
        fragment.append(part.data.slice(last, start));
        var pending = document.createTextNode('@' + match[2]);
        fragment.append(pending);
        resolve(match[2].toLowerCase()).then(function (user) {
          if (!user || !pending.isConnected) return;
          var a = document.createElement('a');
          a.className = 'alix-mention-link';
          a.href = '/u/' + encodeURIComponent(user.username);
          a.textContent = pending.data;
          pending.replaceWith(a);
        });
        last = match.index + match[0].length;
      });
      fragment.append(part.data.slice(last));
      part.replaceWith(fragment);
    });
  }
  function badge(user) {
    if (!user || !user.isVerified) return null;
    var element = document.createElement('span');
    element.className = 'alix-mention-badge';
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', 'Verified account');
    var palette = window.AlixBadge;
    var color = palette ? palette.color(user.badgeColor || user.verificationColor) : '#1d9bf0';
    element.style.color = color;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var seal = document.createElementNS(svg.namespaceURI, 'path');
    seal.setAttribute('fill', 'currentColor');
    seal.setAttribute('stroke', 'rgba(255,255,255,.62)');
    seal.setAttribute('stroke-width', '.85');
    seal.setAttribute('d', palette?.seal || 'M22 12l-2.2 3.2-.6 3.9-3.9.7L12 22l-3.3-2.2-3.9-.7-.6-3.9L2 12l2.2-3.2.6-3.9 3.9-.7L12 2l3.3 2.2 3.9.7.6 3.9z');
    var tick = document.createElementNS(svg.namespaceURI, 'path');
    tick.setAttribute('d', palette?.tick || 'm10.59 15.58-3.09-3.09 1.41-1.41 1.68 1.68 4.56-4.56 1.41 1.41-5.97 5.97Z');
    tick.setAttribute('fill', palette ? palette.ink(color) : '#fff');
    svg.append(seal, tick);
    element.append(svg);
    return element;
  }

  var panel, controller, timer, input, request = 0, active = -1;
  function close() {
    request++;
    clearTimeout(timer);
    if (controller) controller.abort();
    if (panel) panel.remove();
    if (input) { input.removeAttribute('aria-controls'); input.removeAttribute('aria-expanded'); input.removeAttribute('aria-activedescendant'); }
    input = panel = null;
    active = -1;
  }
  function select(box, username, original, start, end) {
    if (box.value !== original) { close(); return; }
    box.setRangeText('@' + username + ' ', start, end, 'end');
    close();
    box.focus();
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
  document.addEventListener('input', function (event) {
    var box = event.target;
    if (!box.matches(selector)) return;
    close();
    if (event.isComposing) return;
    var end = box.selectionStart, original = box.value;
    var match = /(?:^|[^a-z0-9_@.])@([a-z0-9_][a-z0-9_.]{0,29})?$/i.exec(original.slice(0, end));
    if (!match) return;
    var prefix = match[1] || '';
    var start = end - prefix.length - 1, current = ++request;
    timer = setTimeout(function () {
      controller = new AbortController();
      get('q=' + encodeURIComponent(prefix), controller.signal).then(function (users) {
        if (current !== request || !users.length || document.activeElement !== box || box.value !== original) return;
        input = box;
        panel = document.createElement('div');
        panel.id = 'alix-mention-suggestions';
        panel.setAttribute('role', 'listbox');
        panel.setAttribute('aria-label', 'Mention suggestions');
        box.setAttribute('aria-controls', panel.id);
        box.setAttribute('aria-expanded', 'true');
        var rect = box.getBoundingClientRect();
        var below = rect.top < 180;
        panel.style.left = Math.max(8, rect.left) + 'px';
        panel.style.width = Math.min(Math.max(rect.width, 190), innerWidth - Math.max(8, rect.left) - 8) + 'px';
        if (below) panel.style.top = rect.bottom + 5 + 'px';
        else panel.style.bottom = innerHeight - rect.top + 5 + 'px';
        panel.style.maxHeight = Math.max(70, Math.min(220, below ? innerHeight - rect.bottom - 12 : rect.top - 12)) + 'px';
        users.forEach(function (user, index) {
          var button = document.createElement('button');
          button.type = 'button';
          button.id = 'alix-mention-' + index;
          button.setAttribute('role', 'option');
          button.setAttribute('aria-selected', 'false');
          if (user.avatarUrl) {
            var img = document.createElement('img');
            img.src = user.avatarUrl; img.alt = ''; img.width = 28; img.height = 28;
            button.append(img);
          }
          button.append('@' + user.username);
          var mark = badge(user);
          if (mark) button.append(mark);
          button.addEventListener('pointerdown', function (e) { e.preventDefault(); });
          button.addEventListener('click', function () { select(box, user.username, original, start, end); });
          panel.append(button);
        });
        document.body.append(panel);
      }).catch(function () {});
    }, 160);
  });
  document.addEventListener('keydown', function (event) {
    if (!panel || event.target !== input || event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      var choices = [...panel.children];
      var previous = active;
      active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + choices.length) % choices.length;
      if (previous >= 0) choices[previous].setAttribute('aria-selected', 'false');
      choices[active].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', choices[active].id);
      return;
    }
    if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      panel.children[active].click();
    }
  }, true);
  document.addEventListener('focusout', function (event) { if (event.target.matches(selector)) close(); });
  window.addEventListener('alix-route-rendered', close);
  window.addEventListener('resize', close);
  window.AlixMentions = { linkify: linkify, badge: badge };
})();
