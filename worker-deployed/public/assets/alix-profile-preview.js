/* Messaging profile card. Keep the underlying Messages route mounted. */
(() => {
  let active;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const icons = {
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-3a8.5 8.5 0 1 1 15-5.5Z"/>',
    voice: '<path d="m8 3 3 5-2.5 2a14 14 0 0 0 5.5 5.5l2-2.5 5 3c0 2.8-1.2 5-4 5C10 20 4 14 3 7c0-2.8 2.2-4 5-4Z"/>',
    video: '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 6-3v10l-6-3z"/>',
    more: '<path d="M5 12h.1m6.9 0h.1m6.9 0h.1" stroke-width="3"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    media: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 5-5 4 4 4-5 5 6m-5-8h.01"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const icon = name => '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  const button = (label, action, glyph, cls='') => {
    const b = make('button',cls);
    b.type = 'button';
    if (glyph) b.innerHTML = icon(glyph);
    b.append(make('span','',label));
    b.addEventListener('click', action);
    return b;
  };
  const navigate = path => typeof window.AlixNav === 'function' ? window.AlixNav(path) : location.assign(path);
  const endpoint = async (path, signal) => {
    const res = await fetch('/api/'+path,{signal,cache:'no-store',credentials:'same-origin'});
    if (!res.ok) throw Error('Unavailable');
    return res.json();
  };
  function photo(url) {
    try {
      const u = new URL(url, location.origin);
      if (u.origin === location.origin && /^\/media\/[0-9a-z]+$/i.test(u.pathname)) {
        if (u.searchParams.get('variant') === 'avatar') u.searchParams.delete('variant');
        return u.href;
      }
      if (u.protocol === 'https:' || u.origin === location.origin) return u.href;
    } catch {}
    return '';
  }
  function zoom(area, img, signal) {
    const pointers = new Map();
    let scale=1, x=0, y=0, lastTap=0, pinch=0, dragged=false;
    function set(next, dx=0, dy=0) {
      scale=Math.max(1,Math.min(3,next));
      const edge=area.clientWidth*(scale-1)/2;
      x=Math.max(-edge,Math.min(edge,x+dx));
      y=Math.max(-edge,Math.min(edge,y+dy));
      img.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
      area.setAttribute('aria-pressed',String(scale>1));
    }
    area.addEventListener('pointerdown',e=>{
      if (e.button !== 0) return;
      if (!pointers.size) dragged=false;
      area.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if (pointers.size===2) { dragged=true; pinch=distance(); }
    },{signal});
    function distance() {
      const [a,b]=pointers.values();
      return Math.hypot(a[0]-b[0],a[1]-b[1]);
    }
    area.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId);
      if (!p) return;
      const dx=e.clientX-p[0],dy=e.clientY-p[1];
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if (pointers.size===2) {
        const d=distance();
        if (pinch) set(scale*d/pinch);
        pinch=d;
      } else if (Math.abs(dx)+Math.abs(dy)>1) {
        dragged=true;
        if (scale>1) set(scale,dx,dy);
      }
    },{signal});
    const stop=e=>{
      pointers.delete(e.pointerId);
      pinch=0;
      if (e.type!=='pointerup'||dragged||pointers.size) return;
      if (performance.now()-lastTap<290 && lastTap) { set(scale>1?1:2);lastTap=0; }
      else lastTap=performance.now();
    };
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>area.addEventListener(type,stop,{signal}));
    area.addEventListener('click',e=>{if(e.detail===0)set(scale>1?1:2);},{signal});
  }

  function open(trigger, peer, conversationId, currentChat=false, chatAction, options={}) {
    if (active || !peer?.id || !peer.username || (peer.isGroup && !conversationId) || !trigger?.isConnected) return false;
    const start=trigger.getBoundingClientRect(), path=location.pathname;
    const historyKey=Date.now()+Math.random();
    const controller=new AbortController(), signal=controller.signal;
    const dialog=make('dialog','alix-pp');
    dialog.setAttribute('aria-labelledby','alix-pp-title');
    const shade=make('div','alix-pp-shade');
    const card=make('section','alix-pp-card');
    const handle=make('div','alix-pp-handle');
    handle.setAttribute('aria-hidden','true');
    const body=make('div','alix-pp-body');
    const header=make('header','alix-pp-head');
    const banner=make('div','alix-pp-banner');
    banner.hidden=!!peer.isGroup;
    banner.setAttribute('aria-hidden','true');
    const title=make('h2','',peer.fullName||peer.username);
    title.id='alix-pp-title';
    const identity=make('div','alix-pp-identity');
    const handleName=make('span','','@'+peer.username);
    const mark=make('span','alix-pp-badge');
    const presence=make('p','alix-pp-presence');
    const visual=make('div','alix-pp-photo');
    const fallback=make('span','',String(peer.fullName||peer.username).trim().slice(0,2).toUpperCase());
    visual.append(fallback);
    let profileURL;
    function setPhoto(source) {
      const src=source?photo(source):'';
      if(src===profileURL)return;
      profileURL=src;
      visual.querySelector('button')?.remove();
      if(!src)return;
      const control=make('button','alix-pp-photo-control');
      control.type='button';
      control.setAttribute('aria-label','Zoom profile photo');
      control.setAttribute('aria-pressed','false');
      const img=make('img');
      img.alt='';
      img.draggable=false;
      img.decoding='async';
      img.addEventListener('load',()=>{control.classList.add('loaded');control.disabled=false;},{once:true,signal});
      img.addEventListener('error',()=>control.remove(),{once:true,signal});
      control.disabled=true;
      control.append(img); visual.append(control); zoom(control,img,signal); img.src=src;
    }
    const viewProfile=()=>close(()=>navigate('/u/'+encodeURIComponent(peer.username)));
    function setBadge(profile) {
      mark.replaceChildren();
      mark.removeAttribute('aria-label');
      mark.removeAttribute('role');
      if(peer.isGroup) title.append(mark);
      if(!profile.isVerified || !window.AlixBadge)return;
      const badge=window.AlixBadge, color=badge.color(profile.badgeColor);
      mark.setAttribute('aria-label',peer.isGroup?'Verified group':'Verified account');
      mark.setAttribute('role','img');
      mark.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="'+color+'" d="'+badge.seal+'"/><path fill="'+badge.ink(color)+'" d="'+badge.tick+'"/></svg>';
    }
    function setPresence(row) {
      const last=row?.lastSeenAt&&new Date(row.lastSeenAt);
      presence.textContent=row?.online?'Online':last&&Number.isFinite(+last)?'Last seen '+new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(last):'';
      presence.classList.toggle('online',row?.online===true);
    }
    const intro=make('div','alix-pp-intro');
    identity.append(handleName,mark);
    intro.append(title,identity,presence);
    header.append(visual,intro);
    const actions=make('div','alix-pp-actions');
    let openingChat=false;
    async function useConversation(action) {
      if (openingChat || options.self) return;
      openingChat=true;
      chat.disabled=voice.disabled=video.disabled=true;
      actionError.textContent='';
      try {
        if (!conversationId) {
          const response=await fetch('/api/conversations',{method:'POST',credentials:'same-origin',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:peer.id})});
          if(!response.ok)throw Error('Unavailable');
          const result=await response.json();
          conversationId=result?.id;
          if(!conversationId)throw Error('Unavailable');
        }
        close(()=>action(conversationId));
      } catch (error) {
        if(error.name!=='AbortError') actionError.textContent='Could not open the conversation. Please try again.';
      } finally {
        openingChat=false;
        chat.disabled=false;
        voice.disabled=video.disabled=typeof window.AlixCalls?.start!=='function';
      }
    }
    const call=type=>{ if(typeof window.AlixCalls?.start==='function')useConversation(id=>window.AlixCalls.start(id,type)); };
    const more=button('More',()=>toggleMore(menu.hidden),'more');
    more.setAttribute('aria-expanded','false');
    more.setAttribute('aria-controls','alix-pp-options');
    const menu=make('div','alix-pp-menu');
    menu.id='alix-pp-options';
    menu.hidden=true;
    menu.append(button('View profile',viewProfile));
    function toggleMore(show,focus=false) {
      menu.hidden=!show; more.setAttribute('aria-expanded',String(show));
      if (show) {
        // Keep the anchored menu inside the card's scrollable area.
        delete menu.dataset.placement;
        const bounds=body.getBoundingClientRect(), box=menu.getBoundingClientRect();
        const trigger=more.getBoundingClientRect();
        if (box.bottom>bounds.bottom && trigger.top-bounds.top>=box.height+5) {
          menu.dataset.placement='above';
        }
        const visible=menu.getBoundingClientRect();
        if (visible.bottom>bounds.bottom) body.scrollTop+=visible.bottom-bounds.bottom+8;
        else if (visible.top<bounds.top) body.scrollTop-=bounds.top-visible.top+8;
      }
      if(focus) more.focus();
    }
    const chat=button('Chat',()=>{
      if(currentChat) return close(chatAction);
      if(chatAction) return close(chatAction);
      useConversation(id=>navigate('/messages/'+encodeURIComponent(id)));
    },'chat');
    const voice=button('Voice',()=>call('voice'),'voice');
    voice.setAttribute('aria-label','Voice call');
    const video=button('Video',()=>call('video'),'video');
    video.setAttribute('aria-label','Video call');
    voice.disabled=video.disabled=typeof window.AlixCalls?.start!=='function';
    const moreWrap=make('div','alix-pp-more');
    moreWrap.append(more,menu);
    actions.append(chat,voice,video,moreWrap);
    const actionError=make('p','alix-pp-action-error');
    actionError.setAttribute('role','status');
    if(options.self) { chat.hidden=voice.hidden=video.hidden=true; actions.style.gridTemplateColumns='1fr'; }
    const info=make('div','alix-pp-info');
    function row(glyph,label,description,action) {
      const control=make('button','alix-pp-row');
      control.type='button';
      control.innerHTML=icon(glyph);
      const text=make('span','alix-pp-row-text');
      const desc=make('small','',description);
      text.append(make('strong','',label),desc);
      const arrow=make('span','alix-pp-arrow','›');arrow.setAttribute('aria-hidden','true');
      control.append(text,arrow);
      control.addEventListener('click',action);
      return {control,desc};
    }
    const about=row('about',peer.isGroup?'Members & group info':'About','Loading profile…',peer.isGroup?()=>{}:viewProfile);
    const shared=row('media','Media, links and documents','Loading shared items…',showShared);
    info.append(about.control,shared.control);
    if(!conversationId) { shared.control.hidden=true; shared.desc.textContent='Available after starting a chat'; }
    const closeBtn=button('Close',()=>close(),'close','alix-pp-close');
    closeBtn.setAttribute('aria-label','Close profile preview');
    const library=make('section','alix-pp-library');
    library.hidden=true;
    body.append(banner,header,actions,actionError,info,library);
    card.append(handle,closeBtn,body);
    dialog.append(shade,card);
    document.body.append(dialog);
    const previous=history.state;
    history.pushState({...previous,alixProfilePreview:historyKey},'',location.href);
    active=dialog;
    dialog.showModal();
    closeBtn.focus({preventScroll:true});
    setPhoto(peer.avatarUrl);
    setBadge(peer);
    // Movement originates at the visible avatar; all interaction stays in the dialog.
    const end=visual.getBoundingClientRect();
    dialog.dataset.ready = "";
    if(!motion.matches && start.width && end.width) {
      const ghost=make('div','alix-pp-avatar-flight');
      const img=trigger.querySelector('img') ||
        trigger.parentElement?.querySelector('a img, :scope > button img');
      ghost.style.left=start.left+'px';ghost.style.top=start.top+'px';
      ghost.style.width=start.width+'px';ghost.style.height=start.height+'px';
      if(img?.complete && img.naturalWidth) ghost.append(img.cloneNode());
      else ghost.textContent=fallback.textContent;
      dialog.append(ghost);
      const scale=end.width/start.width;
      ghost.animate([{transform:'none',opacity:1},{transform:'translate('+(end.left+end.width/2-start.left-start.width/2)+'px,'+(end.top+end.height/2-start.top-start.height/2)+'px) scale('+scale+')',opacity:0}],{duration:300,easing:ease}).onfinish=()=>ghost.remove();
      visual.animate([{opacity:0},{opacity:0,offset:.48},{opacity:1}],{duration:300,easing:ease});
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault(); if(!menu.hidden)toggleMore(false,true); else close();});
    shade.addEventListener('click',()=>close());
    dialog.addEventListener('click',e=>{if(!moreWrap.contains(e.target)&&!menu.hidden)toggleMore(false);});
    let closing=false,timer,pendingAction=null;
    function finish() {
      if(active!==dialog)return;
      clearTimeout(timer);
      controller.abort();
      dialog.close();dialog.remove();active=null;
      options.onClose?.();
      if(trigger.isConnected&&location.pathname===path)trigger.focus({preventScroll:true});
      if(location.pathname===path)pendingAction?.();
    }
    function close(after,fromBack=false) {
      if(closing)return;
      closing=true; pendingAction=after;
      dialog.dataset.closing='';
      if(!fromBack&&history.state?.alixProfilePreview===historyKey)history.back();
      timer=setTimeout(finish,motion.matches?0:250);
    }
    window.addEventListener('popstate',()=>{
      // The application's router gets the same URL on the first Back.
      if(location.pathname!==path&&closing)pendingAction=null;
      if(!closing && history.state?.alixProfilePreview!==historyKey)close(undefined,true);
    },{signal});
    // Drag starts only on the handle, leaving scrolling and photo zoom independent.
    let drag;
    handle.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      handle.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,y:e.clientY,t:performance.now(),dy:0};
      card.dataset.drag='';
    });
    handle.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dy=e.clientY-drag.y;
      drag.dy=dy;
      card.style.setProperty('--pp-drag',(dy<0?Math.max(-18,dy*.18):dy)+'px');
      shade.style.opacity=String(1-Math.min(.72,Math.max(dy,0)/350));
    });
    function endDrag(e) {
      if(drag?.id!==e.pointerId)return;
      const dismiss=e.type==='pointerup'&&(drag.dy>110||(drag.dy>38&&drag.dy/Math.max(1,performance.now()-drag.t)>.55));
      drag=null; delete card.dataset.drag;
      if(dismiss)close();
      else { card.style.removeProperty('--pp-drag');shade.style.removeProperty('opacity'); }
    }
    ['pointerup','pointercancel','lostpointercapture'].forEach(type=>handle.addEventListener(type,endDrag));
    if(peer.isGroup) {
      if (!window.AlixGroups) { close(); window.alert('Group tools could not load. Refresh and try again.'); return; }
      dialog.classList.add('ag-preview');
      window.AlixGroups.attach({id:conversationId,signal,about,menu,title,handleName,presence,fallback,setPhoto,setBadge,body,header,actions,info,close,toggleMore});
    } else {
    endpoint('users/'+encodeURIComponent(peer.username),signal).then(({profile})=>{
      if(!profile || profile.id!==peer.id)return;
      title.textContent=profile.fullName||peer.username;
      about.desc.textContent=profile.bio||'No bio yet';
      setBadge(profile);
      setPhoto(profile.avatarUrl);
      if (profile.coverUrl) {
        const cover=make('img');
        cover.alt='';
        cover.addEventListener('error',()=>cover.remove(),{once:true});
        cover.src=profile.coverUrl;
        banner.append(cover);
      }
    }).catch(()=>{about.desc.textContent='Biography unavailable';});
    endpoint('presence?user_ids='+encodeURIComponent(peer.id),signal).then(result=>setPresence(result.users?.[peer.id])).catch(()=>{});

    }
    const id=encodeURIComponent(conversationId);
    let attachments, settings, messages=[], cursor, loading=false, failed=false, tab='media';
    async function resources() {
      if(attachments && settings)return;
      const [attachmentsData, extras]=await Promise.all([
        endpoint('chat/attachments?conversation='+id,signal),
        endpoint('chat/extras?conversation='+id,signal),
      ]);
      attachments=attachmentsData.items||[];
      settings=extras;
    }
    function links() {
      return [...new Set(messages.flatMap(m=>(m.body||'').match(/https?:\/\/[^\s<>"']+/gi)||[]))].filter(url=>{
        try{return ['https:','http:'].includes(new URL(url).protocol);}catch{return false;}
      });
    }
    function visibleFiles() {
      const ids=new Set(messages.map(m=>m.id));
      return (attachments||[]).filter(a=>ids.has(a.messageId));
    }
    async function loadPage() {
      if(loading)return;
      loading=true; failed=false; renderLibrary();
      try {
        const p=await endpoint('conversations/'+id+'/messages?limit=50'+(cursor?'&cursor='+encodeURIComponent(cursor):''),signal);
        await resources();
        let local;
        try { local=JSON.parse(localStorage.getItem('alix.chatprefs.'+conversationId)||'{}'); } catch {}
        const cutoff=Math.max(new Date(settings.prefs?.clearedAt||0).getTime()||0,new Date(local?.clearedAt||0).getTime()||0);
        const deleted=new Set(Array.isArray(settings.deleted)?settings.deleted:Object.keys(settings.deleted||{}));
        messages.push(...(p.items||[]).filter(m=>!deleted.has(m.id) && !(cutoff && new Date(m.createdAt).getTime()<=cutoff)));
        cursor=p.nextCursor||null;
      } catch {failed=true;}
      finally {loading=false; renderLibrary();}
    }
    function renderLibrary() {
      const files=visibleFiles(), urls=links(), count=files.length+urls.length;
      if(!loading) shared.desc.textContent=failed?'Some shared items unavailable':count+' '+(cursor?'recent ':'')+(count===1?'item':'items');
      if(library.hidden)return;
      const nav=make('div','alix-pp-tabs');
      nav.setAttribute('role','group');nav.setAttribute('aria-label','Shared item type');
      for(const [value,label] of [['media','Media'],['links','Links'],['documents','Documents']]) {
        const t=button(label,()=>{tab=value;renderLibrary();library.querySelector('[aria-pressed="true"]')?.focus();});
        t.setAttribute('aria-pressed',String(tab===value));nav.append(t);
      }
      const list=make('ul','alix-pp-files');
      const isMedia=a=>['image','video','audio'].includes(a.kind)||/^(image|video|audio)\//.test(a.mime||'');
      const items=tab==='links'?urls.map(url=>({url,name:url})):files.filter(a=>tab==='media'?isMedia(a):!isMedia(a)).map(a=>({url:'/api/chat/attachment/'+encodeURIComponent(a.id),name:a.name||a.kind}));
      for(const item of items) {
        const li=make('li'), a=make('a','',item.name);
        a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);list.append(li);
      }
      if(!items.length)list.append(make('li','',loading?'Loading…':failed?'Some items could not be loaded.':'No items in this view.'));
      const back=button('‹ Profile',()=>{library.hidden=true;header.hidden=actions.hidden=info.hidden=false;shared.control.focus();});
      library.replaceChildren(back,make('h2','','Shared items'),nav,list);
      if(cursor || failed) {
        const load=button(loading?'Loading…':failed?'Retry':'Load older items',loadPage);
        load.disabled=loading; library.append(load);
      }
    }
    function showShared() {
      header.hidden=actions.hidden=info.hidden=true;library.hidden=false;renderLibrary();
      library.querySelector('button').focus({preventScroll:true});
    }
    if(conversationId)loadPage();
    return true;
  }
  window.AlixProfilePreview={open};
})();
