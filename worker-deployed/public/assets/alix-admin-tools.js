/**
 * ALIX admin tools (in-app).
 *
 * Adds an "Admin tools" sheet to the in-app admin studio so moderation works
 * on mobile without the desktop pages:
 *   - Posts: browse the newest posts and delete one (admin-only API).
 *   - Notify: pick one or several users and send them an in-app notification.
 *
 * Both actions use endpoints the app already talks to:
 *   GET    /api/posts/feed?limit=50
 *   DELETE /api/posts/:id
 *   GET    /email/admin/users
 *   POST   /api/admin/notifications  { title, body, userIds: [] }
 */
(function () {
  'use strict';
  if (window.__alixAdminTools) return;
  window.__alixAdminTools = true;

  var root = null;
  var tab = 'posts';
  var posts = null;
  var postsError = '';
  var users = null;
  var usersError = '';
  var selected = {};
  var search = '';
  var busy = false;
  var status = { text: '', kind: '' };
  var templates = null;
  var templatesError = '';
  var templateKey = '';
  var badgeUsers = null;
  var badgeError = '';
  var badgeStatus = '';
  var badgeBusy = {};
  var BADGE_COLORS = [
    ['blue', '#1D9BF0'], ['gold', '#E8A800'], ['green', '#00A878'], ['violet', '#8B5CF6'],
    ['red', '#E5484D'], ['pink', '#EC4899'], ['orange', '#F97316'], ['teal', '#14B8A6'],
    ['cyan', '#06B6D4'], ['lime', '#84CC16'], ['silver', '#94A3B8'], ['indigo', '#6366F1'],
    ['purple', '#9333EA'], ['rose', '#F43F5E'], ['amber', '#F59E0B'], ['emerald', '#10B981'],
    ['black', '#111827']
  ];

  var CSS = [
    '#alix-admin-tools-btn{position:fixed;right:18px;bottom:84px;z-index:2147483000;display:none;align-items:center;gap:8px;color:#fff;font:700 14px/1 -apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:12px 18px;border:0;border-radius:999px;background:#101b35;box-shadow:0 10px 24px rgba(0,0,0,.25);cursor:pointer;}',
    '#alix-admin-tools-btn.is-on{display:inline-flex;}',
    '#alix-at{position:fixed;inset:0;z-index:99990;display:none;}',
    '#alix-at.is-open{display:block;}',
    '.alix-at-backdrop{position:absolute;inset:0;background:rgba(6,12,26,.5);}',
    '.alix-at-panel{position:absolute;left:0;right:0;bottom:0;max-height:min(88vh,760px);display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--text,#101b35);border-radius:18px 18px 0 0;box-shadow:0 -18px 50px -20px rgba(0,0,0,.5);animation:alix-at-in .22s ease-out;padding-bottom:env(safe-area-inset-bottom,0px);}',
    '@keyframes alix-at-in{from{transform:translateY(26px);opacity:.4}to{transform:none;opacity:1}}',
    '.alix-at-head{display:flex;align-items:center;gap:10px;padding:14px 16px 10px;border-bottom:1px solid var(--border,#e2e8f0);}',
    '.alix-at-title{flex:1;min-width:0;font-weight:800;font-size:15px;}',
    '.alix-at-close{width:32px;height:32px;border-radius:999px;border:0;background:var(--surface-2,#eef2f7);color:inherit;font-size:16px;line-height:1;cursor:pointer;}',
    '.alix-at-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px 0;}',
    '.alix-at-tab{flex:1;border:1px solid var(--border,#e2e8f0);background:transparent;color:inherit;border-radius:10px;padding:9px 10px;font:700 13px/1 inherit;cursor:pointer;}',
    '.alix-at-tab.is-on{background:var(--accent,#16c784);border-color:var(--accent,#16c784);color:#fff;}',
    '.alix-at-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 16px 18px;}',
    '.alix-at-note{font-size:12px;color:var(--text-muted,#5b6980);margin:0 0 10px;}',
    '.alix-at-row{display:flex;align-items:flex-start;gap:10px;padding:10px;border:1px solid var(--border,#e2e8f0);border-radius:12px;margin-bottom:8px;background:var(--surface,#fff);}',
    '.alix-at-thumb{width:46px;height:46px;flex:0 0 46px;border-radius:10px;overflow:hidden;background:var(--surface-2,#eef2f7);display:grid;place-items:center;font-weight:800;color:var(--accent-strong,#0b7a57);}',
    '.alix-at-thumb img{width:100%;height:100%;object-fit:cover;display:block;}',
    '.alix-at-main{flex:1;min-width:0;}',
    '.alix-at-name{font-weight:700;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.alix-at-sub{font-size:12px;color:var(--text-muted,#5b6980);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}',
    '.alix-at-del{flex:0 0 auto;border:1px solid #dc2626;background:transparent;color:#dc2626;border-radius:9px;padding:7px 11px;font:700 12px/1 inherit;cursor:pointer;}',
    '.alix-at-del[disabled]{opacity:.5;cursor:default;}',
    '.alix-at-check{flex:0 0 auto;width:22px;height:22px;margin-top:2px;accent-color:var(--accent,#16c784);}',
    '.alix-at-input,.alix-at-text{width:100%;border:1px solid var(--border,#e2e8f0);background:var(--bg,#f7f9fc);color:inherit;border-radius:10px;padding:10px 12px;font:inherit;font-size:13.5px;outline:none;margin-bottom:8px;}',
    '.alix-at-input:focus,.alix-at-text:focus{border-color:var(--accent,#16c784);background:var(--surface,#fff);}',
    '.alix-at-text{min-height:88px;resize:vertical;}',
    '.alix-at-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;}',
    '.alix-at-mini{border:1px solid var(--border,#e2e8f0);background:transparent;color:inherit;border-radius:9px;padding:7px 10px;font:600 12px/1 inherit;cursor:pointer;}',
    '.alix-at-send{width:100%;border:0;border-radius:11px;padding:13px;font:800 14px/1 inherit;background:var(--accent,#16c784);color:#fff;cursor:pointer;}',
    '.alix-at-send[disabled]{opacity:.55;cursor:default;}',
    '.alix-at-status{font-size:12px;min-height:16px;margin-top:8px;}',
    '.alix-at-status.is-ok{color:var(--accent-strong,#0b7a57);}',
    '.alix-at-status.is-err{color:#dc2626;}',
    '.alix-at-link{display:inline-block;margin-top:10px;font-size:12px;font-weight:700;color:var(--accent-strong,#0b7a57);text-decoration:none;}',
    '.alix-at-select{appearance:none;-webkit-appearance:none;width:100%;border:1px solid var(--border,#e2e8f0);background:var(--bg,#f7f9fc);color:inherit;border-radius:10px;padding:10px 12px;font:inherit;font-size:13.5px;outline:none;margin-bottom:8px;}',
    '.alix-at-select:focus{border-color:var(--accent,#16c784);background:var(--surface,#fff);}',
    '.alix-at-preview{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#1463e0;text-decoration:none;margin:0 0 10px;}',
  ].join('\n');

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function when(value) {
    if (value == null || value === '') return '';
    var d = new Date(value);
    if (isNaN(d)) return '';
    var now = new Date();
    // Compare local calendar dates, independent of hour or daylight saving.
    var days = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000;
    if (days <= 0) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return 'Yesterday';
    if (days < 7) return days + 'd ago';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function api(path, options) {
    return fetch(path, Object.assign({ credentials: 'include', headers: { accept: 'application/json' } }, options || {}));
  }

  function inject() {
    if (document.getElementById('alix-admin-tools-css')) return;
    var style = document.createElement('style');
    style.id = 'alix-admin-tools-css';
    style.textContent = CSS;
    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.id = 'alix-admin-tools-btn';
    btn.type = 'button';
    btn.textContent = '🛡  Admin tools';
    btn.addEventListener('click', open);
    document.body.appendChild(btn);

    root = document.createElement('div');
    root.id = 'alix-at';
    root.innerHTML = [
      '<div class="alix-at-backdrop" data-close="1"></div>',
      '<div class="alix-at-panel" role="dialog" aria-modal="true" aria-label="Admin tools">',
      '  <div class="alix-at-head">',
      '    <div class="alix-at-title">Admin tools</div>',
      '    <button class="alix-at-close" type="button" aria-label="Close" data-close="1">✕</button>',
      '  </div>',
      '  <div class="alix-at-tabs">',
      '    <button class="alix-at-tab" type="button" data-tab="posts">Posts</button>',
      '    <button class="alix-at-tab" type="button" data-tab="notify">Notify users</button>',
      '    <button class="alix-at-tab" type="button" data-tab="email">Email</button>',
      '    <button class="alix-at-tab" type="button" data-tab="badges">Badges</button>',
      '    <button class="alix-at-tab" type="button" data-tab="communities">Communities</button>',
      '  </div>',
      '  <div class="alix-at-body" id="alix-at-body"></div>',
      '</div>',
    ].join('');
    document.body.appendChild(root);

    root.addEventListener('click', function (event) {
      var close = event.target.closest('[data-close]');
      if (close) {
        closeSheet();
        return;
      }
      var tabBtn = event.target.closest('[data-tab]');
      if (tabBtn) {
        tab = tabBtn.getAttribute('data-tab');
        render();
        return;
      }
      var del = event.target.closest('[data-delete]');
      if (del) {
        removePost(del.getAttribute('data-delete'), del);
        return;
      }
      var pick = event.target.closest('[data-pick]');
      if (pick && pick.tagName !== 'INPUT') {
        toggleUser(pick.getAttribute('data-pick'));
        return;
      }
    });
    root.addEventListener('change', function (event) {
      var box = event.target.closest('[data-pick]');
      if (box) {
        if (box.checked) selected[box.value] = true;
        else delete selected[box.value];
        renderNotifyFooter();
      }
      var badgeSelect = event.target.closest('[data-badge-select]');
      if (badgeSelect) setBadgeColor(badgeSelect.getAttribute('data-user'), badgeSelect.value);
      var badgeCustom = event.target.closest('[data-badge-custom]');
      if (badgeCustom) setBadgeColor(badgeCustom.getAttribute('data-user'), badgeCustom.value);
    });
    root.addEventListener('input', function (event) {
      if (event.target.id === 'alix-at-search') {
        search = event.target.value;
        renderUsers();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && root && root.classList.contains('is-open')) closeSheet();
    });
  }

  function open() {
    inject();
    root.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    tab = 'posts';
    status = { text: '', kind: '' };
    posts = null;
    postsError = '';
    render();
    loadPosts();
  }

  function closeSheet() {
    if (!root) return;
    root.classList.remove('is-open');
    document.documentElement.style.overflow = '';
  }

  function render() {
    if (!root) return;
    root.querySelectorAll('.alix-at-tab').forEach(function (btn) {
      btn.classList.toggle('is-on', btn.getAttribute('data-tab') === tab);
    });
    if (tab === 'posts') renderPosts();
    else if (tab === 'email') renderEmailTool();
    else if (tab === 'badges') renderBadges();
    else if (tab === 'communities') renderCommunities();
    else renderNotify();
  }

  function renderCommunities() {
    var body = document.getElementById('alix-at-body');
    var panel = document.createElement('section');
    panel.innerHTML = '<form><label>Type <select aria-label="Community type"><option value="circles">Circles</option><option value="groups">Groups</option></select></label> <input type="search" maxlength="80" aria-label="Search communities" placeholder="Name or ID"> <button type="submit">Search</button></form><div class="alix-at-note" aria-live="polite"></div><div></div>';
    body.replaceChildren(panel);
    var form=panel.querySelector('form'), type=form.querySelector('select'), searchBox=form.querySelector('input');
    var note=panel.children[1], list=panel.children[2], request=0;
    async function load() {
      var seq=++request, path='/api/admin/communities/'+type.value;
      list.replaceChildren();note.textContent='Loading…';
      try {
        var response=await api(path+'?q='+encodeURIComponent(searchBox.value));
        var result=await response.json();
        if(!response.ok)throw new Error(result.message||'Could not load communities');
        if(seq!==request || !panel.isConnected) return;
        note.textContent=result.items.length ? 'Select a community to change its badge.' : 'No communities found.';
        result.items.forEach(function(item) {
          var row=document.createElement('p'), button=document.createElement('button');
          row.className='alix-at-note';
          button.type='button';
          row.append(document.createTextNode((item.name||'Unnamed group')+' ('+item.id+') '),button);
          var label=function(){button.textContent=item.isVerified?'Remove verification':'Verify';};
          label();
          button.onclick=async function(){
            if(!confirm((item.isVerified?'Remove verification for ':'Verify ')+item.name+'?'))return;
            button.disabled=true;
            try{
              var response=await api(path+'/'+encodeURIComponent(item.id)+'/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({verified:!item.isVerified})});
              var updated=await response.json();
              if(!response.ok)throw new Error(updated.message||'Could not update verification');
              item=updated.item;label();note.textContent='Verification updated.';
              if(type.value==='groups') window.dispatchEvent(new CustomEvent('alix:groups',{detail:item.id}));
            }catch(error){note.textContent=error.message;}
            finally{button.disabled=false;}
          };
          list.append(row);
        });
      } catch(error) { if(seq===request)note.textContent=error.message; }
    }
    form.onsubmit=function(event){event.preventDefault();load();};
    type.onchange=load;
    load();
  }

  function empty(text) {
    return '<p class="alix-at-note">' + esc(text) + '</p>';
  }

  function renderPosts() {
    var body = document.getElementById('alix-at-body');
    if (!body) return;
    var html = '<p class="alix-at-note">Delete a post from the feed. This is permanent.</p>';
    if (postsError) html += '<p class="alix-at-note">' + esc(postsError) + '</p>';
    if (!posts) {
      html += empty('Loading posts…');
    } else if (!posts.length) {
      html += empty('No posts found.');
    } else {
      posts.forEach(function (post) {
        var author = (post.author && (post.author.fullName || post.author.name || post.author.username)) || 'ALIX user';
        var media = (post.media && post.media[0]) || null;
        var thumb = media ? (media.thumbUrl || media.thumbnailUrl || (media.kind === 'image' ? media.url : '')) : '';
        var caption = post.caption || (post.author && post.author.caption) || 'No caption';
        html += [
          '<div class="alix-at-row">',
          '  <div class="alix-at-thumb">',
          thumb ? '    <img src="' + esc(thumb) + '" alt="" loading="lazy" />' : esc(String(author).charAt(0).toUpperCase()),
          '  </div>',
          '  <div class="alix-at-main">',
          '    <div class="alix-at-name">' + esc(author) + '</div>',
          '    <div class="alix-at-sub">' + esc(caption) + '</div>',
          '    <div class="alix-at-sub">' + esc(when(post.createdAt)) + '</div>',
          '  </div>',
          '  <button class="alix-at-del" type="button" data-delete="' + esc(post.id) + '">Delete</button>',
          '</div>',
        ].join('');
      });
      html += '<a class="alix-at-link" href="/admin/posts/">Open full post manager</a>';
    }
    html += '<div class="alix-at-status' + (status.kind ? ' is-' + status.kind : '') + '" id="alix-at-status">' + esc(status.text) + '</div>';
    body.innerHTML = html;
  }

  function loadPosts() {
    if (posts) return;
    api('/api/posts/feed?limit=50')
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load posts');
        return res.json();
      })
      .then(function (data) {
        posts = (data && data.items) || [];
        postsError = '';
        renderPosts();
      })
      .catch(function (error) {
        posts = [];
        postsError = error.message || 'Could not load posts';
        renderPosts();
      });
  }

  function removePost(id, btn) {
    if (!id || busy) return;
    if (!window.confirm('Delete this post permanently?')) return;
    busy = true;
    btn.disabled = true;
    btn.textContent = 'Deleting…';
    api('/api/posts/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function (res) {
        if (!res.ok && res.status !== 404) throw new Error('Delete failed (' + res.status + ')');
        posts = (posts || []).filter(function (post) { return post.id !== id; });
        status = { text: 'Post deleted.', kind: 'ok' };
        renderPosts();
      })
      .catch(function (error) {
        btn.disabled = false;
        btn.textContent = 'Delete';
        status = { text: error.message || 'Delete failed', kind: 'err' };
        renderPosts();
      })
      .then(function () { busy = false; });
  }

  function loadTemplates() {
    if (templates || templatesError) return;
    api('/email/admin/templates')
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load templates (' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        templates = (data && data.templates) || [];
        if (data && data.categories) templates.categories = data.categories;
        if (!templateKey && templates.length) templateKey = templates[0].key;
        templatesError = '';
        renderEmailTool();
      })
      .catch(function (error) {
        templates = [];
        templatesError = error.message || 'Could not load templates';
        renderEmailTool();
      });
  }

  function renderEmailTool() {
    var body = document.getElementById('alix-at-body');
    if (!body) return;
    var opts = '';
    if (templates && templates.length) {
      var groups = {};
      templates.forEach(function (t) { (groups[t.category] = groups[t.category] || []).push(t); });
      Object.keys(groups).forEach(function (cat) {
        opts += '<optgroup label="' + esc(cat.replace(/[-_]/g, ' ')) + '">';
        groups[cat].forEach(function (t) {
          opts += '<option value="' + esc(t.key) + '"' + (t.key === templateKey ? ' selected' : '') + '>' +
            String(t.n).padStart(2, '0') + ' · ' + esc(t.name) + '</option>';
        });
        opts += '</optgroup>';
      });
    }
    body.innerHTML = [
      '<p class="alix-at-note">Send a branded ALIX email template to one person or several. Preview opens the live template.</p>',
      '<a class="alix-at-link" href="/admin/email/" style="margin:0 0 10px">Open full email page ↗</a>',
      templatesError ? '<p class="alix-at-note">' + esc(templatesError) + '</p>' : '',
      '<select class="alix-at-select" id="alix-at-template" aria-label="Email template">' + (opts || '<option>Loading templates…</option>') + '</select>',
      templateKey ? '<a class="alix-at-preview" href="https://alix-email.geraldmariba.workers.dev/preview?template=' + encodeURIComponent(templateKey) + '" target="_blank" rel="noopener noreferrer">Open live preview ↗</a>' : '',
      '<div class="alix-at-tools">',
      '  <button class="alix-at-mini" type="button" data-all="1">Select all</button>',
      '  <button class="alix-at-mini" type="button" data-none="1">Clear</button>',
      '  <span class="alix-at-sub" id="alix-at-count"></span>',
      '</div>',
      '<input class="alix-at-input" id="alix-at-search" type="search" placeholder="Search by name, username or email" value="' + esc(search) + '" />',
      '<div id="alix-at-users"></div>',
      '<button class="alix-at-send" type="button" id="alix-at-send">Send email</button>',
      '<div class="alix-at-status" id="alix-at-status"></div>',
    ].join('');
    var sel = body.querySelector('#alix-at-template');
    if (sel) sel.addEventListener('change', function () {
      templateKey = sel.value;
      var link = body.querySelector('.alix-at-preview');
      if (link) link.href = 'https://alix-email.geraldmariba.workers.dev/preview?template=' + encodeURIComponent(templateKey);
      else if (templateKey) {
        var a = document.createElement('a');
        a.className = 'alix-at-preview';
        a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.href = 'https://alix-email.geraldmariba.workers.dev/preview?template=' + encodeURIComponent(templateKey);
        a.textContent = 'Open live preview ↗';
        sel.insertAdjacentElement('afterend', a);
      }
    });
    body.querySelector('[data-all]').addEventListener('click', function () {
      visibleUsers().forEach(function (u) { selected[u.id] = true; });
      renderUsers(); renderNotifyFooter();
    });
    body.querySelector('[data-none]').addEventListener('click', function () {
      selected = {}; renderUsers(); renderNotifyFooter();
    });
    body.querySelector('#alix-at-send').addEventListener('click', sendTemplateEmail);
    renderUsers();
    renderNotifyFooter();
    if (!users) loadUsers();
    loadTemplates();
  }

  function sendTemplateEmail() {
    if (busy) return;
    var recipients = Object.keys(selected).map(function (id) {
      return (users || []).filter(function (u) { return u.id === id; })[0];
    }).filter(function (u) { return u && u.email; });
    if (!templateKey) { status = { text: 'Pick a template.', kind: 'err' }; renderNotifyFooter(); return; }
    if (!recipients.length) { status = { text: 'Select at least one user with an email.', kind: 'err' }; renderNotifyFooter(); return; }
    busy = true;
    status = { text: 'Sending to ' + recipients.length + '…', kind: '' };
    renderNotifyFooter();
    var sent = 0, failed = 0;
    var chain = Promise.resolve();
    recipients.forEach(function (u) {
      chain = chain.then(function () {
        return api('/email/send', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            template: templateKey,
            to: u.email,
            data: { name: u.name || u.full_name || '', username: u.username || '', email: u.email }
          })
        }).then(function (res) {
          if (res.ok) sent++; else failed++;
        }).catch(function () { failed++; });
      });
    });
    chain.then(function () {
      busy = false;
      status = { text: 'Sent ' + sent + (failed ? ', failed ' + failed : '') + '.', kind: failed ? 'err' : 'ok' };
      if (!failed) selected = {};
      renderUsers(); renderNotifyFooter();
    });
  }

  function renderNotify() {
    var body = document.getElementById('alix-at-body');
    if (!body) return;
    body.innerHTML = [
      '<p class="alix-at-note">Send an in-app notification to one person or several.</p>',
      '<input class="alix-at-input" id="alix-at-title" type="text" maxlength="120" placeholder="Title" />',
      '<textarea class="alix-at-text" id="alix-at-text" maxlength="600" placeholder="Message"></textarea>',
      '<div class="alix-at-tools">',
      '  <button class="alix-at-mini" type="button" data-all="1">Select all</button>',
      '  <button class="alix-at-mini" type="button" data-none="1">Clear</button>',
      '  <span class="alix-at-sub" id="alix-at-count"></span>',
      '</div>',
      '<input class="alix-at-input" id="alix-at-search" type="search" placeholder="Search by name, username or email" value="' + esc(search) + '" />',
      '<div id="alix-at-users"></div>',
      '<button class="alix-at-send" type="button" id="alix-at-send">Send notification</button>',
      '<div class="alix-at-status" id="alix-at-status"></div>',
    ].join('');
    body.querySelector('[data-all]').addEventListener('click', function () {
      visibleUsers().forEach(function (u) { selected[u.id] = true; });
      renderUsers();
      renderNotifyFooter();
    });
    body.querySelector('[data-none]').addEventListener('click', function () {
      selected = {};
      renderUsers();
      renderNotifyFooter();
    });
    body.querySelector('#alix-at-send').addEventListener('click', sendNotify);
    renderUsers();
    renderNotifyFooter();
    if (!users) loadUsers();
  }

  function visibleUsers() {
    var q = search.trim().toLowerCase();
    var list = users || [];
    if (!q) return list;
    return list.filter(function (u) {
      return [u.name, u.username, u.email].some(function (v) {
        return v && String(v).toLowerCase().indexOf(q) !== -1;
      });
    });
  }

  function renderUsers() {
    var box = document.getElementById('alix-at-users');
    if (!box) return;
    if (usersError) {
      box.innerHTML = '<p class="alix-at-note">' + esc(usersError) + '</p>';
      return;
    }
    if (!users) {
      box.innerHTML = empty('Loading users…');
      return;
    }
    var list = visibleUsers();
    if (!list.length) {
      box.innerHTML = empty(search ? 'No matching users.' : 'No users found.');
      return;
    }
    box.innerHTML = list.map(function (u) {
      var name = u.name || u.username || u.email || 'ALIX user';
      return [
        '<label class="alix-at-row" style="cursor:pointer">',
        '  <div class="alix-at-thumb">' + esc(String(name).charAt(0).toUpperCase()) + '</div>',
        '  <div class="alix-at-main">',
        '    <div class="alix-at-name">' + esc(name) + (u.verified ? ' ✓' : '') + '</div>',
        '    <div class="alix-at-sub">@' + esc(u.username || '') + (u.email ? ' · ' + esc(u.email) : '') + '</div>',
        '  </div>',
        '  <input class="alix-at-check" type="checkbox" data-pick value="' + esc(u.id) + '"' + (selected[u.id] ? ' checked' : '') + ' />',
        '</label>',
      ].join('');
    }).join('');
  }

  function renderNotifyFooter() {
    var count = document.getElementById('alix-at-count');
    var n = Object.keys(selected).length;
    if (count) count.textContent = n ? n + ' selected' : 'No users selected';
    var statusEl = document.getElementById('alix-at-status');
    if (statusEl) {
      statusEl.textContent = status.text;
      statusEl.className = 'alix-at-status' + (status.kind ? ' is-' + status.kind : '');
    }
    var send = document.getElementById('alix-at-send');
    if (send) send.disabled = busy;
  }

  function loadUsers() {
    api('/email/admin/users')
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load users (' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        users = (data && data.items) || [];
        usersError = '';
        renderUsers();
        renderNotifyFooter();
      })
      .catch(function (error) {
        users = [];
        usersError = error.message || 'Could not load users';
        renderUsers();
      });
  }

  function toggleUser(id) {
    if (!id) return;
    if (selected[id]) delete selected[id];
    else selected[id] = true;
    renderUsers();
    renderNotifyFooter();
  }

  function sendNotify() {
    if (busy) return;
    var titleEl = document.getElementById('alix-at-title');
    var textEl = document.getElementById('alix-at-text');
    var title = (titleEl && titleEl.value || '').trim();
    var message = (textEl && textEl.value || '').trim();
    var ids = Object.keys(selected);
    if (!title) {
      status = { text: 'Add a title.', kind: 'err' };
      renderNotifyFooter();
      return;
    }
    if (!ids.length) {
      status = { text: 'Select at least one user.', kind: 'err' };
      renderNotifyFooter();
      return;
    }
    busy = true;
    status = { text: 'Sending…', kind: '' };
    renderNotifyFooter();
    api('/api/admin/notifications', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: title, body: message || title, userIds: ids }),
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Send failed (' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        var sent = data && typeof data.sent === 'number' ? data.sent : ids.length;
        status = { text: 'Sent to ' + sent + (sent === 1 ? ' user' : ' users') + '.', kind: 'ok' };
        selected = {};
        if (titleEl) titleEl.value = '';
        if (textEl) textEl.value = '';
        renderUsers();
      })
      .catch(function (error) {
        status = { text: error.message || 'Could not send notification', kind: 'err' };
      })
      .then(function () {
        busy = false;
        renderNotifyFooter();
      });
  }

  function badgeHex(color) {
    var raw = String(color || 'blue').trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(raw)) return raw;
    for (var i = 0; i < BADGE_COLORS.length; i++) if (BADGE_COLORS[i][0] === raw) return BADGE_COLORS[i][1];
    return '#1D9BF0';
  }
  function badgeName(hex, color) {
    var raw = String(color || 'blue').toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(raw)) return 'custom';
    return raw;
  }
  function loadBadgeUsers() {
    if (badgeUsers || badgeBusy.__loading) return;
    badgeBusy.__loading = true;
    api('/api/admin/users')
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load users (' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        badgeUsers = Array.isArray(data) ? data : ((data && data.items) || []);
        badgeError = '';
        renderBadges();
      })
      .catch(function (error) {
        badgeError = error.message || 'Could not load users';
        renderBadges();
      })
      .then(function () { delete badgeBusy.__loading; });
  }
  function setBadgeColor(userId, color) {
    if (!userId || !color || badgeBusy[userId]) return;
    badgeBusy[userId] = true;
    badgeStatus = 'Saving colour…';
    renderBadges();
    api('/api/admin/users/' + encodeURIComponent(userId) + '/badge-color', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ color: color })
    })
      .then(function (res) {
        if (!res.ok) return res.json().catch(function () { return null; }).then(function (data) {
          throw new Error((data && data.error && (data.error.message || data.error)) || ('Save failed (' + res.status + ')'));
        });
        return res.json();
      })
      .then(function (data) {
        var saved = (data && data.user && data.user.badgeColor) || color;
        if (badgeUsers) {
          for (var i = 0; i < badgeUsers.length; i++) {
            if (badgeUsers[i].id === userId) badgeUsers[i].badgeColor = saved;
          }
        }
        badgeStatus = 'Badge colour saved.';
        badgeError = '';
      })
      .catch(function (error) {
        badgeStatus = '';
        badgeError = error.message || 'Could not save badge colour';
      })
      .then(function () {
        delete badgeBusy[userId];
        renderBadges();
      });
  }
  function renderBadges() {
    var body = document.getElementById('alix-at-body');
    if (!body) return;
    if (!badgeUsers) {
      body.innerHTML = '<p class="alix-at-note">' + esc(badgeError || 'Loading users…') + '</p>';
      if (!badgeError) loadBadgeUsers();
      return;
    }
    var sorted = badgeUsers.slice().sort(function (a, b) {
      return (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0);
    });
    var html = '<p class="alix-at-note">Pick a colour for any verified badge, or choose a custom colour. Verified accounts show the new colour everywhere in the app.</p>';
    html += '<div class="alix-at-status' + (badgeError ? ' is-err' : (badgeStatus ? ' is-ok' : '')) + '" style="margin:0 0 8px">' + esc(badgeError || badgeStatus || '') + '</div>';
    sorted.forEach(function (u) {
      var name = u.fullName || u.name || u.username || u.email || 'ALIX user';
      var colorName = badgeName(badgeHex(u.badgeColor), u.badgeColor);
      var hex = badgeHex(u.badgeColor);
      var options = '';
      BADGE_COLORS.forEach(function (c) {
        options += '<option value="' + c[0] + '"' + (colorName === c[0] ? ' selected' : '') + '>' + c[0].charAt(0).toUpperCase() + c[0].slice(1) + '</option>';
      });
      options += '<option value="custom"' + (colorName === 'custom' ? ' selected' : '') + '>Custom</option>';
      html += '<div class="alix-at-row" style="align-items:center;flex-wrap:wrap">' +
        '<div class="alix-at-thumb" style="color:' + esc(hex) + '">' + esc(String(name).charAt(0).toUpperCase()) + '</div>' +
        '<div class="alix-at-main">' +
        '  <div class="alix-at-name">' + esc(name) + (u.isVerified ? ' · <span style="color:' + esc(hex) + '">Verified</span>' : ' · Not verified') + '</div>' +
        '  <div class="alix-at-sub">@' + esc(u.username || '') + '</div>' +
        '</div>' +
        '<select class="alix-at-select" data-badge-select data-user="' + esc(u.id) + '" aria-label="Badge colour for ' + esc(name) + '" style="width:auto;margin:0;min-width:110px"' + (badgeBusy[u.id] ? ' disabled' : '') + '>' + options + '</select>' +
        '<input type="color" data-badge-custom data-user="' + esc(u.id) + '" value="' + esc(hex) + '" aria-label="Custom badge colour for ' + esc(name) + '" style="width:38px;height:36px;border:1px solid var(--border,#e2e8f0);border-radius:9px;background:transparent;padding:2px;cursor:pointer"' + (badgeBusy[u.id] ? ' disabled' : '') + ' />' +
        '</div>';
    });
    body.innerHTML = html;
  }

  /* Show the launcher only on the admin studio, and only for admins. */
  var adminChecked = false;
  var adminProbed = false;
  function syncLauncher() {
    if (!/^\/admin(\/users|\/verification-requests|\/posts)?\/?$/.test(location.pathname)) {
      var b = document.getElementById('alix-admin-tools-btn');
      if (b) b.classList.remove('is-on');
      return;
    }
    inject();
    var btn = document.getElementById('alix-admin-tools-btn');
    if (!btn) return;
    if (adminProbed) {
      if (adminChecked) btn.classList.add('is-on');
      return;
    }
    api('/api/admin/users')
      .then(function (res) {
        adminProbed = true;
        adminChecked = res.ok;
        if (adminChecked) btn.classList.add('is-on');
      })
      .catch(function () { adminProbed = true; });
  }

  window.addEventListener('popstate', function () { setTimeout(syncLauncher, 200); });
  setInterval(syncLauncher, 1200);
  document.addEventListener('DOMContentLoaded', syncLauncher);
  syncLauncher();
})();
