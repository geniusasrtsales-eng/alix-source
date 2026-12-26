(() => {
  'use strict';

  const api = '/api/auth/onboarding';
  const steps = [
    ['Home feed', 'Find something worth staying for.', 'Catch up with people you follow, find new creators in For You, and watch short videos. Like, comment, share, or save a post. Refresh your feed to see what’s new.', 'Refresh feed', ['A new post from Maya', 'You liked Maya’s post', 'New posts are ready']],
    ['Stories & moments', 'Make a little moment count.', 'Share photos or videos with text, music, stickers, and emojis. See who viewed your story, and react or reply privately to a friend’s.', 'Publish example story', ['Add a sticker or emoji', 'Your example story is published', 'Maya reacted 💚 · 3 viewers']],
    ['Messages & inbox', 'Keep the conversation going.', 'Send photos, videos, and voice messages. Create a group chat, see its profile, react to messages, and manage inbox notifications.', 'Send example message', ['Maya is typing…', 'Your message was read', 'Maya reacted 💚']],
    ['Groups & Circles', 'Find the people you click with.', 'Create or join a group to discuss and share posts. Invite friends and manage group profiles and members. Use private Circles for a closer audience.', 'Join example group', ['You joined Creative Corner', 'A member welcomed you', 'You shared a post with the group']],
    ['Notifications', 'Stay close to what matters.', 'See new followers, likes, comments, mentions, story reactions, messages, and group invitations. Choose which alerts you want in Settings.', 'Preview an activity alert', ['Maya followed you', 'Sam liked your story', 'You have a group invitation']],
    ['Your profile', 'Make Alix feel like you.', 'Add a profile photo, cover, and bio. Browse your posts and shared moments, see who you follow, and manage account privacy in Settings.', 'Preview profile changes', ['Profile photo and cover added', 'Bio added', 'Your profile preview is ready']]
  ];
  // The examples use fictional data. Their controls only change this preview.
  const demos = [
    '<div class="ao-feed"><div class="ao-person"><i>M</i><span><b>Maya Chen</b><small>Just now · Following</small></span></div><div class="ao-photo" aria-hidden="true"><span>5:42 pm</span></div><p>Taking the long way home. 🌿</p><div class="ao-tools"><span class="ao-heart">♥ <b data-count>24</b></span><span>◯ Comment</span><span>↗ Share</span><span>◇ Save</span></div><div class="ao-more"><b>Sam Rivera</b><small>Just posted in For You</small></div></div>',
    '<div class="ao-story"><small>● &nbsp; Maya’s story</small><span class="ao-story-text">A little<br>more sunshine</span><span class="ao-sticker" aria-hidden="true">✦ 🌼</span><span class="ao-reaction" aria-hidden="true">💚</span></div><div class="ao-tools"><span>♫ Music</span><span>✦ Stickers</span><span>↩ Reply</span></div>',
    '<div class="ao-person"><i>M</i><span><b>Maya Chen</b><small>Your conversation</small></span></div><div class="ao-chat"><p>Hey! Did you see the sunset? 🌅</p><p class="ao-outgoing">I did! Sending you my photo.</p><small class="ao-receipt">✓✓ Read · 💚</small><div class="ao-typing" aria-hidden="true"><i></i><i></i><i></i></div></div><div class="ao-tools"><span>＋ Photo</span><span>◉ Voice message</span></div>',
    '<div class="ao-group-cover" aria-hidden="true">✳</div><div class="ao-person"><i>C</i><span><b>Creative Corner</b><small>Group · 12 members</small></span></div><div class="ao-group-post"><b>Sam Rivera</b><p>Welcome! What are you making this week?</p></div><div class="ao-tools"><span>＋ Invite</span><span>◎ Private Circles</span></div>',
    '<div class="ao-activity"><b class="ao-alert-count">Activity <span data-alert-count>0</span></b><div><i>M</i><span><b>Maya</b> followed you<small>Just now</small></span><em>●</em></div><div><i>S</i><span><b>Sam</b> liked your story<small>2 min ago</small></span><em>♥</em></div><div><i>C</i><span><b>Creative Corner</b> invited you<small>5 min ago</small></span><em>✳</em></div><div><i>J</i><span><b>Jules</b> mentioned you<small>8 min ago</small></span><em>@</em></div></div>',
    '<div class="ao-profile-cover" aria-hidden="true"></div><div class="ao-person ao-profile-person"><i>Y</i><span><b>Your name</b><small>@yourname</small></span></div><p class="ao-bio">Collecting little moments 🌱</p><div class="ao-tools"><span><b>12</b> Posts</span><span><b>34</b> Followers</span><span><b>48</b> Following</span></div><div class="ao-profile-grid" aria-hidden="true"><i></i><i></i><i></i></div>'
  ];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let dialog, page, pending, account, busy, previousFocus, timer, demoStage;
  let lastPath, generation = 0, guided;
  let suggestions = null, suggestionError = false, suggestionsLoading = false;
  function button(text, className, action) {
    return '<button type="button" class="' + className + '" data-ao="' + action + '">' + text + '</button>';
  }
  function art(end) {
    return '<div class="ao-art ' + (end ? 'ao-celebrate' : '') + '" aria-hidden="true"><div class="ao-orbit"></div><span class="ao-float ao-one">✦</span><span class="ao-float ao-two">♥</span><span class="ao-float ao-three">✳</span><span class="ao-float ao-four">✧</span><div class="ao-logo-tile"><img src="/logo-mark.png" alt="" width="104" height="104"></div><p>' + (end ? 'GOOD TO HAVE YOU HERE' : 'GOOD THINGS GROW TOGETHER') + '</p></div>';
  }
  function render(direction = 'next') {
    clearTimeout(timer);
    demoStage = 0;
    if (page === -1) return renderSuggestions();
    const step = steps[page - 1];
    const end = page === steps.length + 1;
    const heading = step ? step[1] : end ? 'You’re all set. Welcome to Alix!' : 'Welcome to Alix.';
    const copy = step ? step[2] : end ? 'Your people are here. Your stories are waiting. Start discovering what Alix has to offer.' : 'Your world. Your people. Your moments. All in one place.';
    dialog.innerHTML =
      '<div class="ao-frame"><header class="ao-top"><span class="ao-brand"><img src="/logo-mark.png" alt="" width="27" height="27"> Alix</span>' +
      button(pending ? 'Skip introduction' : 'Close tour', 'ao-link', 'skip') + '</header>' +
      '<div class="ao-content ao-' + direction + '"><section class="ao-copy"><p class="ao-kicker">' + (step ? '0' + page + ' / 06 · ' + step[0] : end ? 'THE START OF SOMETHING GOOD' : 'A LITTLE INTRODUCTION') + '</p>' +
      '<h1 id="ao-title" tabindex="-1">' + heading + '</h1><p class="ao-description">' + copy + '</p>' +
      (!step ? '<div class="ao-welcome-actions">' + button(end ? (pending ? 'Enter Alix' : 'Finish tour') : 'Let’s Get Started', 'ao-primary', end ? 'finish' : 'next') +
       (end ? button('Previous', 'ao-link', 'prev') : button('Explore Alix', 'ao-secondary', 'explore')) + '</div>' : '') +
      '<p class="ao-error" role="alert"></p></section>' +
      (step ? '<section class="ao-preview" aria-label="Interactive example"><div class="ao-preview-label"><b>' + step[0] + '</b><span>INTERACTIVE EXAMPLE</span></div><div class="ao-demo">' + demos[page - 1] + '</div><div class="ao-demo-foot">' + button(step[3], 'ao-demo-button', 'demo') + '<p class="ao-demo-status" aria-live="off">Try it here. Nothing is posted.</p></div></section>' : art(end)) + '</div>' +
      (step ? '<footer class="ao-footer">' + button('← Previous', 'ao-secondary', 'prev') + '<div class="ao-progress"><div class="ao-segments" aria-hidden="true">' + steps.map((_, index) => '<i class="' + (index < page ? 'is-filled' : '') + '"></i>').join('') + '</div><small>Section ' + page + ' of ' + steps.length + ' · ' + (steps.length - page) + ' left</small></div>' + button(page === steps.length ? 'Finish →' : 'Next →', 'ao-primary', 'next') + '</footer>' : '') +
      '</div>';
    dialog.querySelector('#ao-title').focus({ preventScroll: true });
    dialog.scrollTop = 0;
    if (step && guided && !reduced.matches) timer = setTimeout(() => animateDemo(false), 950);
  }
  function renderSuggestions() {
    dialog.innerHTML = '<div class="ao-frame ao-follow-frame"><header class="ao-top">' +
      '<span class="ao-brand"><img src="/logo-mark.png" alt="" width="27" height="27"> Alix</span>' +
      button('Skip introduction', 'ao-link', 'skip') + '</header>' +
      '<div class="ao-follow-head"><p class="ao-kicker">FIND YOUR PEOPLE</p>' +
      '<h1 id="ao-title" tabindex="-1">Make your feed yours.</h1>' +
      '<p class="ao-description">Choose people you’d like to follow. You can always find more people later.</p></div>' +
      '<div class="ao-follow-list" aria-live="polite"></div>' +
      '<footer class="ao-follow-footer">' + button('Skip', 'ao-link', 'next') +
      button('Continue →', 'ao-primary', 'next') + '</footer></div>';
    dialog.querySelector('#ao-title').focus({ preventScroll: true });
    updateSuggestions();
    if (suggestions === null && !suggestionsLoading && !suggestionError) loadSuggestions();
  }

  function updateSuggestions() {
    if (!dialog || page !== -1) return;
    const list = dialog.querySelector('.ao-follow-list');
    list.replaceChildren();
    if (!suggestions) {
      const msg = document.createElement('p');
      msg.className = 'ao-follow-message';
      msg.textContent = suggestionError ? 'Couldn’t load suggestions. Try again, or continue.' : 'Finding people for you…';
      list.append(msg);
      if (suggestionError) {
        const retry = document.createElement('button');
        retry.type = 'button'; retry.className = 'ao-secondary';
        retry.dataset.ao = 'retry-suggestions'; retry.textContent = 'Try again';
        list.append(retry);
      }
      return;
    }
    if (!suggestions.length) {
      const msg = document.createElement('p');
      msg.className = 'ao-follow-message';
      msg.textContent = 'No suggestions available right now. You can discover people later in Search.';
      list.append(msg);
      return;
    }
    const colors = {blue:'#1d9bf0', green:'#008b65', gold:'#a76f00', violet:'#8050c8'};
    suggestions.forEach(person => {
      const row = document.createElement('div'); row.className = 'ao-follow-row';
      const avatar = document.createElement('div'); avatar.className = 'ao-follow-avatar';
      const initial = document.createElement('span');
      initial.textContent = (person.fullName || person.username || '?').charAt(0).toUpperCase();
      avatar.append(initial);
      if (person.avatarUrl) {
        const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
        img.onerror = () => img.remove(); img.src = person.avatarUrl; avatar.append(img);
      }
      const info = document.createElement('div'); info.className = 'ao-follow-person';
      const name = document.createElement('b'); name.textContent = person.fullName || person.username;
      if (person.isVerified) {
        const badge = document.createElement('span'); badge.className = 'ao-follow-badge';
        badge.style.backgroundColor = colors[person.badgeColor] || colors.blue;
        badge.setAttribute('aria-label', 'Verified'); badge.textContent = '✓'; name.append(' ', badge);
      }
      const handle = document.createElement('small'); handle.textContent = '@' + person.username;
      info.append(name, handle);
      const follow = document.createElement('button');
      follow.type = 'button'; follow.className = 'ao-follow-action';
      follow.dataset.ao = 'follow'; follow.dataset.userId = person.id;
      follow.disabled = !!person.following || !!person.busy;
      follow.textContent = person.busy ? 'Following…' : person.following === 'requested' ? 'Requested' : person.following ? 'Following' : 'Follow';
      follow.setAttribute('aria-label', follow.textContent + ' @' + person.username);
      row.append(avatar, info, follow);
      if (person.error) {
        const error = document.createElement('p'); error.className = 'ao-follow-error'; error.setAttribute('role', 'alert');
        error.textContent = person.error; row.append(error);
      }
      list.append(row);
    });
  }

  async function loadSuggestions() {
    const node = dialog, viewer = account;
    suggestionsLoading = true; suggestionError = false; updateSuggestions();
    try {
      const response = await fetch('/api/search/onboarding-suggestions', {
        credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (dialog !== node || account !== viewer || data.accountId !== viewer) return;
      if (!Array.isArray(data.items)) throw new Error();
      suggestions = data.items;
    } catch {
      if (dialog === node && account === viewer) suggestionError = true;
    } finally {
      if (dialog === node && account === viewer) { suggestionsLoading = false; updateSuggestions(); }
    }
  }

  async function followSuggestion(id) {
    const person = suggestions?.find(item => item.id === id);
    if (!person || person.busy || person.following) return;
    const node = dialog, viewer = account;
    person.busy = true; person.error = ''; updateSuggestions();
    try {
      const response = await fetch('/api/users/' + encodeURIComponent(id) + '/follow', {
        method: 'POST', credentials: 'same-origin', headers: { 'X-Alix-Account': viewer },
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!['following', 'requested'].includes(result.followState)) throw new Error();
      person.following = result.followState;
    } catch {
      person.error = 'Couldn’t follow. Please try again.';
    } finally {
      person.busy = false;
      if (dialog === node && account === viewer) updateSuggestions();
    }
  }

  function animateDemo(interacted) {
    clearTimeout(timer);
    const step = steps[page - 1];
    if (!dialog || !step) return;
    demoStage = interacted ? (demoStage === 3 ? 1 : demoStage + 1) : Math.min(3, demoStage + 1);
    const demo = dialog.querySelector('.ao-demo');
    demo.dataset.stage = demoStage;
    dialog.querySelector('.ao-demo-status').textContent = step[4][demoStage - 1];
    if (interacted) dialog.querySelector('.ao-demo-status').setAttribute('aria-live', 'polite');
    const count = demo.querySelector('[data-count]');
    if (count) count.textContent = demoStage >= 2 ? '25' : '24';
    const alerts = demo.querySelector('[data-alert-count]');
    if (alerts) alerts.textContent = demoStage;
    if (!interacted && demoStage < 3) timer = setTimeout(() => animateDemo(false), 1050);
  }
  function dismiss(animate = false) {
    clearTimeout(timer);
    const node = dialog;
    dialog = null;
    const focus = previousFocus;
    const firstVisit = pending;
    const accountId = account;
    const remove = () => {
      node.close();
      node.remove();
      if (!dialog && focus?.isConnected) focus.focus({ preventScroll: true });
      if (firstVisit && location.pathname === '/') {
        window.AlixPwa?.offer(accountId);
        scheduleCreationGuide(accountId);
      }
    };
    if (animate && !reduced.matches) {
      node.classList.add('ao-closing');
      setTimeout(remove, 170);
    } else remove();
  }
  async function close(outcome) {
    if (!dialog || busy) return;
    if (!pending) return dismiss(true);
    busy = true;
    const node = dialog;
    node.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(api, {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome, accountId: account }), signal: AbortSignal.timeout(8000)
      });
      if (response.status === 401 || response.status === 409) return dismiss();
      if (!response.ok) throw new Error('Onboarding status could not be saved');
      dismiss(true);
    } catch {
      if (dialog === node) node.querySelector('.ao-error').textContent = 'Couldn’t save your choice. Try again, or continue for now.';
      if (dialog === node && !node.querySelector('[data-ao="leave"]')) {
        node.querySelector('.ao-error').insertAdjacentHTML('afterend', button('Continue for now', 'ao-secondary', 'leave'));
      }
    } finally {
      busy = false;
      node.removeAttribute('aria-busy');
    }
  }
  function open(status) {
    if (dialog || busy) return;
    closeCreationGuide();
    guided = true;
    pending = !!status?.pending;
    account = status?.accountId;
    previousFocus = document.activeElement;
    page = pending ? -1 : 0;
    suggestions = null; suggestionError = false; suggestionsLoading = false;
    dialog = document.createElement('dialog');
    dialog.className = 'ao-dialog';
    dialog.setAttribute('aria-labelledby', 'ao-title');
    dialog.addEventListener('cancel', event => { event.preventDefault(); close('skipped'); });
    dialog.addEventListener('keydown', event => {
      if (event.currentTarget !== dialog || event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      if (event.key === 'ArrowLeft' && page > -1 && !busy && (pending || page > 0)) { event.preventDefault(); page--; render('prev'); }
      else if (event.key === 'ArrowRight' && page < steps.length + 1 && !busy) { event.preventDefault(); page++; render(); }
    });
    dialog.addEventListener('click', event => {
      if (event.currentTarget !== dialog) return;
      const action = event.target.closest('[data-ao]')?.dataset.ao;
      if (!action || busy) return;
      if (action === 'next' || action === 'explore') { if (action === 'explore') guided = false; page++; render(); }
      else if (action === 'prev') { page--; render('prev'); }
      else if (action === 'demo') { dialog.querySelector('.ao-demo-status').setAttribute('aria-live', 'polite'); animateDemo(true); }
      else if (action === 'retry-suggestions') loadSuggestions();
      else if (action === 'follow') followSuggestion(event.target.closest('[data-user-id]')?.dataset.userId);
      else if (action === 'leave') dismiss();
      else close(action === 'finish' ? 'completed' : 'skipped');
    });
    document.body.append(dialog);
    dialog.showModal();
    render();
  }
  async function check() {
    const path = location.pathname;
    if (path === lastPath) return;
    lastPath = path;
    const request = ++generation;
    closeCreationGuide();
    if (dialog?.open) dismiss();
    if (path !== '/' && path !== '/settings') return;
    try {
      const response = await fetch(api, { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(5000) });
      if (!response.ok) return;
      const info = await response.json();
      if (generation !== request || location.pathname !== path) return;
      if (info.pending && !document.documentElement.classList.contains('alix-launch-active')) open(info);
      else if (!info.pending && path === '/' && !document.documentElement.classList.contains('alix-launch-active')) {
        window.AlixPwa?.offer(info.accountId);
        scheduleCreationGuide(info.accountId);
      }
    } catch { /* A network error must never block the app. */ }
  }
  // A small, non-modal guide points to actual controls, one at a time.
  // Progress is stored per account and device; it never changes user content.
  let guideNode, guideTarget, guideTimer, guideAccount, guideStep = 0, guideTries = 0;
  const guideSteps = [
    { title: 'Create a post', text: 'Tap Create to choose photos or videos and share a post.', selectors: ['button.alix-figma-cam', 'button[aria-label="Create"]', 'nav a[href="/create"]'] },
    { title: 'Add a story', text: 'Tap Add to your story to create a photo or video story.', selectors: ['.alix-own-story-add-button', '.alix-own-story-main[aria-label="Add to your story"]'] }
  ];
  const guideKey = id => 'alix.creation-guide.v2.' + id;
  function readGuide(id) {
    try { return localStorage.getItem(guideKey(id)) || '0'; } catch { try { return sessionStorage.getItem(guideKey(id)) || '0'; } catch { return '0'; } }
  }
  function saveGuide(value) {
    try { localStorage.setItem(guideKey(guideAccount), value); }
    catch { try { sessionStorage.setItem(guideKey(guideAccount), value); } catch {} }
  }
  function guideBlocked() {
    return location.pathname !== '/' || document.hidden ||
      document.documentElement.classList.contains('alix-launch-active') ||
      document.documentElement.classList.contains('alix-story-viewing') ||
      !!document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .ase-editor, .alix-story-viewer');
  }
  function findGuideTarget() {
    for (const selector of guideSteps[guideStep].selectors) {
      for (const el of document.querySelectorAll(selector)) {
        const rect = el.getBoundingClientRect();
        if (rect.width && rect.height && rect.top >= 0 && rect.bottom <= innerHeight &&
            getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none') return el;
      }
    }
    return null;
  }
  function positionGuide() {
    if (!guideNode || !guideTarget?.isConnected) return;
    let rect = guideTarget.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.top < 0 || rect.bottom > innerHeight) {
      guideTarget = findGuideTarget();
      if (!guideTarget) { guideNode.hidden = true; return; }
      rect = guideTarget.getBoundingClientRect();
    }
    guideNode.hidden = false;
    const marker = guideNode.querySelector('.ao-guide-marker');
    const card = guideNode.querySelector('.ao-guide-card');
    const arrow = guideNode.querySelector('.ao-guide-arrow');
    marker.style.cssText = 'left:' + (rect.left - 5) + 'px;top:' + (rect.top - 5) + 'px;width:' + (rect.width + 10) + 'px;height:' + (rect.height + 10) + 'px';
    const cardWidth = Math.min(304, innerWidth - 24);
    const left = Math.max(12, Math.min(innerWidth - cardWidth - 12, rect.left + rect.width / 2 - cardWidth / 2));
    const height = card.offsetHeight;
    const below = rect.bottom + 16 + height <= innerHeight - 12;
    const top = below ? rect.bottom + 16 : Math.max(12, rect.top - height - 16);
    card.style.left = left + 'px';
    card.style.top = top + 'px';
    arrow.style.left = Math.max(16, Math.min(cardWidth - 28, rect.left + rect.width / 2 - left - 6)) + 'px';
    card.classList.toggle('ao-guide-above', !below);
  }
  function closeCreationGuide() {
    clearInterval(guideTimer); guideTimer = null;
    if (guideNode) guideNode.remove();
    guideNode = null; guideTarget = null;
    window.removeEventListener('resize', positionGuide);
    window.removeEventListener('scroll', positionGuide, true);
    document.removeEventListener('keydown', guideKeydown);
    document.removeEventListener('click', guideTargetClick, true);
  }
  function guideKeydown(event) {
    if (event.key === 'Escape' && guideNode) { saveGuide('done'); closeCreationGuide(); }
  }
  function guideTargetClick(event) {
    if (!guideNode || !guideTarget || !event.composedPath().includes(guideTarget)) return;
    try { sessionStorage.setItem('alix.editor-guide', guideStep === 0 ? 'post' : 'story'); } catch {}
    saveGuide(guideStep === 0 ? '1' : 'done');
    const resume = guideStep === 0, id = guideAccount;
    closeCreationGuide();
    if (resume) setTimeout(() => { if (location.pathname === '/') scheduleCreationGuide(id); }, 500);
  }
  function showCreationStep() {
    if (guideBlocked()) return false;
    const target = findGuideTarget();
    if (!target) {
      if (guideNode) guideNode.hidden = true;
      guideTarget = null;
      return false;
    }
    guideTarget = target;
    const step = guideSteps[guideStep];
    if (!guideNode) {
      guideNode = document.createElement('div');
      guideNode.className = 'ao-guide';
      document.body.append(guideNode);
      window.addEventListener('resize', positionGuide);
      window.addEventListener('scroll', positionGuide, true);
      document.addEventListener('keydown', guideKeydown);
      document.addEventListener('click', guideTargetClick, true);
    }
    guideNode.innerHTML = '<div class="ao-guide-marker" aria-hidden="true"></div>' +
      '<section class="ao-guide-card" role="region" aria-label="Creating on Alix" aria-live="polite">' +
      '<span class="ao-guide-arrow" aria-hidden="true"></span><span class="ao-guide-count">' + (guideStep + 1) + ' of 2</span>' +
      '<h2>' + step.title + '</h2><p>' + step.text + '</p><div class="ao-guide-actions">' +
      '<button type="button" data-guide="skip">Skip tips</button>' +
      '<button type="button" data-guide="try">Try it</button><button type="button" data-guide="next">' + (guideStep ? 'Got it' : 'Next') + '</button></div></section>';
    guideNode.onclick = event => {
      const action = event.target.closest('[data-guide]')?.dataset.guide;
      if (action === 'try') { guideTarget?.click(); return; }
      if (action === 'skip' || (action === 'next' && guideStep === 1)) { saveGuide('done'); closeCreationGuide(); }
      else if (action === 'next') { guideStep = 1; saveGuide('1'); if (!showCreationStep()) { guideNode.remove(); guideNode = null; guideTarget = null; } }
    };
    positionGuide();
    return true;
  }
  function scheduleCreationGuide(id) {
    if (!id || location.pathname !== '/' || readGuide(id) === 'done') return;
    closeCreationGuide();
    guideAccount = id;
    guideStep = readGuide(id) === '1' ? 1 : 0;
    guideTries = 0;
    guideTimer = setInterval(() => {
      if (location.pathname !== '/') return closeCreationGuide();
      if (guideBlocked()) {
        if (guideNode) { guideNode.remove(); guideNode = null; guideTarget = null; }
        return;
      }
      if (!guideNode || !guideTarget?.isConnected) showCreationStep();
      else positionGuide();
      if (++guideTries > 150 && !guideNode) closeCreationGuide();
    }, 400);
  }
  // Continue coaching inside the actual editor after a highlighted entry is used.
  const editorKey = 'alix.editor-guide';
  let editorCard, editorTarget, editorStep = 0, editorKind, editorOpen = false;
  function renderEditorGuide() {
    let kind;
    try { kind = sessionStorage.getItem(editorKey); } catch { return; }
    const story = kind === 'story' && document.querySelector('.ase-editor');
    const studio = /^(?:post|story)$/.test(kind || '') && /^\/create(?:-studio)?\/?$/.test(location.pathname);
    const post = studio && document.querySelector('.cs-editor--post,.cs-editor--carousel');
    if (kind !== editorKind) { editorKind = kind; editorStep = 0; editorOpen = false; }
    if (!story && !studio) {
      if (editorOpen) { try { sessionStorage.removeItem(editorKey); } catch {} editorOpen = false; }
      clearEditorGuide(); return;
    }
    const publish = story?.querySelector?.('.ase-share') || post?.querySelector?.('[data-action="publish"]');
    if (publish) editorOpen = true;
    if (studio && editorOpen && !post && !story) { endEditorGuide(); return; }
    const hasMedia = story ? !!story.querySelector('.ase-canvas img,.ase-canvas video') : !!post?.querySelector('.cs-post-cover img,.cs-post-cover video');
    if (hasMedia && editorStep === 0) editorStep = 1;
    let target, heading, copy;
    if (!post && !story) {
      target = document.querySelector('button[data-format="post"]');
      heading = 'Choose Post'; copy = 'Pick Post to share photos or a video.';
    } else if (editorStep === 0) {
      target = story ? story.querySelector('[aria-label="Media"]') : post.querySelector('.cs-add-media');
      heading = 'Add photos or video'; copy = 'Open the media picker and select what you want to share.';
    } else if (editorStep === 1) {
      target = story ? story.querySelector('[aria-label="Text"]') : post.querySelector('#cs-caption');
      heading = story ? 'Make it yours' : 'Add a caption';
      copy = story ? 'Use Text, Stickers or Music to customize your story. You can also leave it as is.' : 'Write a caption if you like. Use Audience to choose who can see your post.';
    } else {
      target = publish;
      heading = story ? 'Share your story' : 'Share your post';
      copy = 'Check your audience, then tap Share when you’re ready.' + (story ? ' Stories last 24 hours.' : '');
    }
    const rect = target?.getBoundingClientRect();
    if (!rect?.width || rect.bottom < 0 || rect.top > innerHeight) { clearEditorGuide(); return; }
    if (!editorCard || editorCard.dataset.title !== heading) {
      clearEditorGuide();
      editorCard = document.createElement('div');
      editorCard.className = 'ao-guide ao-editor-guide';
      editorCard.dataset.title = heading;
      editorCard.innerHTML = '<div class="ao-guide-marker" aria-hidden="true"></div><section class="ao-guide-card" aria-label="Creation guide"><span class="ao-guide-arrow" aria-hidden="true"></span><span class="ao-guide-count">HOW TO SHARE</span><h2>'+heading+'</h2><p>'+copy+'</p><div class="ao-guide-actions"><button type="button">Skip tips</button>'+(editorStep === 1 && publish ? '<button type="button" data-editor-next>Next</button>' : '')+'</div></section>';
      editorCard.onclick = event => {
        if (event.target.closest('[data-editor-next]')) { editorStep = 2; renderEditorGuide(); }
        else if (event.target.closest('button')) endEditorGuide();
      };
      document.body.append(editorCard);
    }
    editorTarget = target;
    // Reuse the same anchored layout as Home without moving the editor controls.
    const homeNode = guideNode, homeTarget = guideTarget;
    guideNode = editorCard; guideTarget = editorTarget;
    positionGuide();
    guideNode = homeNode; guideTarget = homeTarget;
  }
  function clearEditorGuide() { editorCard?.remove(); editorCard = null; editorTarget = null; }
  function endEditorGuide() { try { sessionStorage.removeItem(editorKey); } catch {} clearEditorGuide(); }
  setInterval(renderEditorGuide, 240);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && editorCard) endEditorGuide(); });
  window.AlixOnboarding = { replay: () => open(null) };
  for (const method of ['pushState', 'replaceState']) {
    const original = history[method];
    history[method] = function (...args) { const result = original.apply(this, args); queueMicrotask(check); return result; };
  }
  window.addEventListener('popstate', check);
  window.addEventListener('pageshow', event => { if (event.persisted) { lastPath = undefined; check(); } });
  check();
})();
