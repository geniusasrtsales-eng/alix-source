(() => {
  const reasons = {
    spam: 'Spam or misleading content', harassment: 'Harassment or bullying',
    hate: 'Hate speech', sexual: 'Nudity or sexual content', violence: 'Violence or dangerous content',
    misinformation: 'Misinformation', impersonation: 'Impersonation', copyright: 'Copyright infringement', other: 'Other'
  };
  const states = { PUBLISHED:'Pending Reviews', UNDER_REVIEW:'Under Review', RESTORED:'Restored Posts', REMOVED:'Removed Posts', history:'Report History' };
  const labels = { PUBLISHED:'Published · pending review', UNDER_REVIEW:'Under review', RESTORED:'Restored', REMOVED:'Removed' };
  const date = ms => new Date(ms).toLocaleString();
  function el(tag, text, attrs={}) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    return node;
  }
  function button(text, action, style='') {
    const node = el('button',text,{type:'button',class:style});
    node.onclick = action;
    return node;
  }
  async function request(path, body) {
    const res = await fetch('/api/'+path,{
      cache:'no-store', credentials:'same-origin',
      ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Unable to load this review.');
    return data;
  }
  function report(kind,id,onSuccess) {
    if (document.querySelector('dialog.ax-safety')) return;
    const dialog=el('dialog',null,{class:'ax-safety','aria-labelledby':'ax-report-title'});
    const form=el('form');
    const select=el('select',null,{required:'','aria-label':'Reason'});
    select.add(new Option('Select a reason',''));
    for (const [key,text] of Object.entries(reasons)) select.add(new Option(text,key));
    const notes=el('textarea',null,{maxlength:1000,rows:4,placeholder:'Additional details (optional)','aria-label':'Additional details'});
    const error=el('p','',{role:'alert'});
    const submit=el('button','Submit report',{type:'submit',class:'primary'});
    const actions=el('div',null,{class:'actions'});
    actions.append(button('Cancel',()=>dialog.close()),submit);
    form.append(el('h2','Report '+kind,{id:'ax-report-title'}),
      el('p','What would you like us to review? Your identity stays private from the creator.'),
      select,notes,error,actions);
    form.onsubmit=async event=>{
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled=true;
      try {
        await request('discovery/feedback',{kind,id,action:'report',reason:select.value,details:notes.value});
      } catch (err) {
        error.textContent=err.message;
        submit.disabled=false;
        return;
      }
      form.replaceChildren(el('h2','Report submitted',{id:'ax-report-title'}),
        el('p','Thank you for helping keep ALIX safe.'),button('Done',()=>dialog.close(),'primary'));
      form.lastChild.focus();
      onSuccess?.();
    };
    dialog.onclose=()=>dialog.remove();
    dialog.append(form);
    document.body.append(dialog);
    dialog.showModal();
  }

  function watch(refresh) {
    const run=()=>{ if (!document.hidden) refresh(); };
    window.addEventListener('alix:moderation-queue',run);
    window.addEventListener('alix:notification-arrived',run);
    document.addEventListener('visibilitychange',run);
    const timer=setInterval(run,15000);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener('alix:moderation-queue',run);
      window.removeEventListener('alix:notification-arrived',run);
      document.removeEventListener('visibilitychange',run);
    };
  }
  function counter(node) {
    async function refresh() {
      try {
        const {totals}=await request('moderation/queue?counts=1');
        node.textContent='Content Moderation · '+(totals.PUBLISHED||0)+' pending · '+(totals.UNDER_REVIEW||0)+' under review';
      } catch { node.textContent='Content Moderation'; }
    }
    refresh();
    return watch(refresh);
  }
  function mount(root, search) {
    const params=new URLSearchParams(search);
    const staff=params.get('staff')==='1';
    let selected=params.get('item'), state='PUBLISHED', offset=0, generation=0;
    const heading=el('h1',staff?'Content Moderation':'Moderation status');
    const pane=el('section');
    root.replaceChildren(el('a',staff?'← Admin dashboard':'← Notifications',{href:staff?'/admin':'/notifications'}),heading,pane);
    const back=()=>{ selected=null; load(); };
    async function load(quiet=false) {
      const current=++generation;
      if (!quiet) pane.replaceChildren(el('p','Loading…'));
      try {
        if (selected) {
          const [kind,id]=selected.split(':');
          if (!/^(post|reel)$/.test(kind)||!/^[0-9A-Z]{26}$/.test(id)) throw new Error('Invalid review link.');
          const path='moderation/'+kind+'/'+id;
          const item=await request(path+(staff?'?staff=1':''));
          if (current!==generation) return;
          detail(path,item);
        } else if (staff) {
          const data=await request('moderation/queue?state='+state+'&offset='+offset);
          if (current!==generation) return;
          if (quiet && pane.contains(document.activeElement)) return;
          queue(data);
        } else throw new Error('Open the review from your notifications.');
      } catch (err) {
        if (current===generation && !quiet) pane.replaceChildren(el('p',err.message,{role:'alert'}),button('Try again',()=>load()));
      }
    }
    function queue({totals,items,more}) {
      const nav=el('div',null,{class:'actions'});
      for (const [key,label] of Object.entries(states)) {
        const tab=button(label+(key==='history'?'':' · '+(totals[key]||0)),()=>{state=key; offset=0; load();});
        tab.setAttribute('aria-pressed',String(key===state));
        nav.append(tab);
      }
      pane.replaceChildren(nav);
      if (!items.length) pane.append(el('p','No items in this section.'));
      for (const row of items) {
        const card=button('',()=>{selected=row.kind+':'+row.target_id; load();},'review-card');
        card.append(el('strong','@'+row.username+' · '+row.kind),el('span',labels[row.state]),
          el('p',row.caption?.slice(0,120)||'View media'),el('small',row.reports+' unique reports · '+date(row.updated_at)));
        pane.append(card);
      }
      if (offset) pane.append(button('Previous',()=>{offset-=20; load();}));
      if (more) pane.append(button('Next',()=>{offset+=20; load();}));
    }
    function detail(path,item) {
      pane.replaceChildren();
      if (staff) pane.append(button('← All reviews',back),el('a',' @'+item.username,{href:'/u/'+encodeURIComponent(item.username)}));
      pane.append(el('h2',labels[item.state]),el('small',item.kind+' · '+(item.id||item.target_id)),
        el('p',item.caption),el('small',(item.flagged_at?'Flagged '+date(item.flagged_at)+' · ':'')+'Updated '+date(item.updated_at)));
      if (!staff || !item.reports) {
        pane.append(el('p',({
          UNDER_REVIEW:'Your '+item.kind+' is temporarily hidden while our team reviews community reports. It has not been deleted. We’ll notify you when the review is complete.',
          RESTORED:'Your '+item.kind+' was approved and restored.',
          REMOVED:'Your '+item.kind+' was removed for violating ALIX community guidelines. '+(item.reason||'')
        })[item.state]));
        if (item.state==='RESTORED') pane.append(el('a','View '+item.kind,{href:(item.kind==='post'?'/p/':'/reels/')+item.id}));
        return;
      }
      for (const file of item.media) {
        const src='/api/moderation/media/'+encodeURIComponent(file.media_id);
        pane.append(file.kind==='video'?el('video',null,{controls:'',playsinline:'',preload:'metadata',src}):el('img',null,{src,alt:'Reported content'}));
      }
      pane.append(el('p',item.like_count+' likes · '+item.comment_count+' comments · '+item.view_count+' views'),
        el('h3',item.reports.length+' unique reports'));
      for (const row of item.reports) pane.append(el('article',(reasons[row.reason]||row.reason)+' · '+date(row.created_at)+' · '+row.status+'\n'+(row.details||'')));
      pane.append(el('h3','Decision history'));
      if (!item.history.length) pane.append(el('p','No previous decisions.'));
      for (const row of item.history) pane.append(el('article',labels[row.state]+' · '+date(row.created_at)+' · '+(row.username?'@'+row.username:'Automatic')+'\n'+(row.reason||'')));
      if (!['UNDER_REVIEW','PUBLISHED'].includes(item.state)) return;
      const notes=el('textarea',null,{maxlength:500,placeholder:'Decision reason (shared with creator on removal)','aria-label':'Decision reason'});
      const actions=el('div',null,{class:'actions'});
      const error=el('p','',{role:'alert'});
      async function decide(next) {
        if (next==='REMOVED'&&!confirm('Permanently remove this '+item.kind+' from public access? This decision cannot be undone.')) return;
        for (const btn of actions.children) btn.disabled=true;
        try {
          await request(path,{revision:item.revision,state:next,reason:notes.value,confirm:next==='REMOVED'});
          if (root.isConnected) load();
        } catch (err) {
          error.textContent=err.message;
          for (const btn of actions.children) btn.disabled=false;
        }
      }
      const name=item.kind==='post'?'Post':'Reel';
      actions.append(button('Restore '+name,()=>decide('RESTORED'),'primary'),button('Keep Under Review',()=>decide('UNDER_REVIEW')),
        button('Delete '+name,()=>decide('REMOVED'),'danger'));
      pane.append(notes,actions,error);
    }
    load();
    const stop=watch(()=>{if (!selected||!staff) load(true);});
    return ()=>{generation++; stop();};
  }
  window.AlixModeration={report,mount,counter};
})();
