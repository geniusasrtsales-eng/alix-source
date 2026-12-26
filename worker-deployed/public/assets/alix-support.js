(() => {
  'use strict';
  try {
    const theme=localStorage.getItem('alix.theme');
    if(theme==='dark'||((!theme||theme==='system')&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');
  } catch {}
  const panel=document.querySelector('#panel'),tabs=document.querySelector('#tabs'),notice=document.querySelector('#notice');
  const params=new URLSearchParams(location.search), staff=params.get('view')==='staff', queryStaff=staff?'?view=staff':'';
  let info, overview, section, ticketId=params.get('ticket'),current,lastVersion=-1, threadSeq=0,listSeq=0,articleSeq=0;
  const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const statusLabels={submitted:'Submitted',open:'Open',under_review:'Under review',awaiting_user:'Awaiting user response',in_progress:'In progress',resolved:'Resolved',closed:'Closed',normal:'Normal',high:'High',urgent:'Urgent'};
  const label=s=>statusLabels[s]||info?.categories[s]||s;
  const date=ms=>new Date(ms).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const ref=id=>'ALX-'+id;
  const href=(id,asStaff=staff)=>'/support/?'+new URLSearchParams({...asStaff&&{view:'staff'},...id&&{ticket:id}});
  const badge=s=>'<span class="badge" data-value="'+esc(s)+'">'+esc(label(s))+'</span>';
  const opts=(items,selected,blank)=> (blank?'<option value="">'+esc(blank)+'</option>':'')+items.map(i=>'<option value="'+esc(i)+'"'+(selected===i?' selected':'')+'>'+esc(label(i))+'</option>').join('');
  const fileField=()=>'<label>Attachment <small>Optional · PNG, JPEG, WebP or PDF · 5 MB max</small><input name="attachment" type="file" accept="image/png,image/jpeg,image/webp,application/pdf"></label>';
  const errorBox='<p class="form-error" role="alert"></p>';
  async function api(path,method='GET',data) {
    const form=data instanceof FormData;
    const res=await fetch('/api/support'+path,{method,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),
      ...(data?{body:form?data:JSON.stringify(data),...!form&&{headers:{'Content-Type':'application/json'}}}:{})});
    const result=res.status===204?null:await res.json().catch(()=>null);
    if(!res.ok)throw Object.assign(new Error(result?.error?.message||'Something went wrong. Please try again.'),{status:res.status});
    return result;
  }
  function fail(err){
    if(err.status===401||err.status===403){
      panel.innerHTML='<div class="card"><h2>'+ (err.status===401?'Sign in to continue':'This area is for the support team')+'</h2><p>'+
        (err.status===401?'Sign in to send a request and read replies. If you’re locked out, try <a href="/forgot-password/">resetting your password</a> or <a href="mailto:alix@alphaandomegacollege.org?subject=ALIX%20account%20help">email support</a>.':'You can still get help from the main support centre.')+
        '</p><a class="button" href="'+(err.status===401?'/login':'/support/')+'">'+(err.status===401?'Sign in':'Go to support')+'</a></div>';
    } else panel.innerHTML='<div class="card"><p role="alert">'+esc(err.message)+'</p><button id="retry" class="secondary">Try again</button></div>';
    panel.querySelector('#retry')?.addEventListener('click',()=>location.reload());
  }
  function formHandler(form, fn){
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      const submit=form.querySelector('button[type=submit]'),error=form.querySelector('.form-error');
      if(submit.disabled)return;
      const data=new FormData(form);
      submit.disabled=true;
      form.setAttribute('aria-busy','true');
      error.textContent='';
      try{await fn(data);}catch(err){error.textContent=err.message;}
      finally{submit.disabled=false;form.removeAttribute('aria-busy');}
    });
  }
  function setTab(value) {
    section=value; ++listSeq; ++threadSeq; ticketId=null;
    notice.textContent='';
    for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.tab===value));
    if(value==='new')newRequest();
    if(value==='tickets')tickets();
    if(value==='articles')articles();
    if(value==='agents')agents();
  }
  function newRequest(){
    panel.innerHTML='<form id="new-ticket" class="card stack"><h2>Submit a support request</h2><p class="subtle">Please leave out passwords, verification codes and payment details.</p>'+
      '<label>Subject<input name="subject" required minlength="3" maxlength="140" placeholder="A short summary"></label>'+
      '<div class="fields"><label>Category<select name="category" required>'+opts(Object.keys(info.categories),'','Choose a category')+'</select></label>'+
      '<label>Priority<select name="priority">'+opts(info.priorities,'normal')+'</select></label></div>'+
      '<label>Description<textarea name="description" rows="6" minlength="10" maxlength="8000" required placeholder="Tell us what happened, and what you expected."></textarea></label>'+
      fileField()+'<label>Contact preference<select name="contact"><option value="in_app">In-app response</option>'+
      (info.emailAvailable?'<option value="email">In-app response and email alerts</option>':'')+'</select></label>'+
      errorBox+'<div><button type="submit">Submit Request</button></div></form>';
    formHandler(panel.querySelector('form'),async body=>{
      const saved=await api('/tickets','POST',body);
      panel.innerHTML='<div class="card stack"><span class="eyebrow">REQUEST RECEIVED</span><h2>We’ve got your request.</h2><p>Your reference number is <strong class="ref">'+esc(saved.reference)+'</strong>. You’ll find replies in My Support Requests.</p><div><a class="button" href="'+href(saved.id)+'">Open request</a></div></div>';
    });
  }
  function renderOverview(){
    if(!overview)return '';
    const s=overview.stats;
    return '<section class="stats" aria-label="Support overview">'+[['Total',s.total],['New',s.submitted],['Open',s.open],['Under review',s.under_review],['Awaiting user',s.awaiting_user],['In progress',s.in_progress],['Resolved',s.resolved],['Urgent',s.urgent]].map(([k,v])=>'<div class="card"><span>'+k+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</section>';
  }
  async function tickets(){
    panel.innerHTML='<div id="support-stats"></div><section class="card stack"><h2>'+(staff?'Ticket queue':'My Support Requests')+'</h2>'+
      (staff?'<form class="filters"><label>Search<input name="q" placeholder="Ticket, username or subject" maxlength="100"></label><label>Status<select name="status">'+opts(info.statuses,'','All statuses')+'</select></label>'+
        '<label>Category<select name="category">'+opts(Object.keys(info.categories),'','All categories')+'</select></label><label>Priority<select name="priority">'+opts(info.priorities,'','All priorities')+'</select></label>'+
        '<label>Sort<select name="sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="priority">Highest priority</option></select></label><button type="submit" class="secondary">Apply</button></form>':'')+
      '<div id="queue-results" aria-live="polite"></div><div id="queue-pager" class="pager"></div></section>';
    const form=panel.querySelector('form'),result=panel.querySelector('#queue-results'),pager=panel.querySelector('#queue-pager'),stats=panel.querySelector('#support-stats');
    let page=0,filters=new URLSearchParams(),key=++listSeq;
    async function load(){
      const request=++listSeq;key=request;
      try{
        const search=new URLSearchParams(filters);search.set('page',page);if(staff)search.set('view','staff');
        const [data,cat]=await Promise.all([api('/tickets?'+search),staff?api('/overview'):null]);
        if(request!==key||!result.isConnected)return;
        if(cat){overview=cat;stats.innerHTML=renderOverview();}
        if(!data.tickets.length)result.innerHTML='<p class="empty">No requests found.</p>';
        else if(staff)result.innerHTML='<div class="table-wrap"><table><thead><tr><th>Ticket ID</th><th>User</th><th>Subject</th><th>Category</th><th>Priority</th><th>Submitted</th><th>Assigned to</th><th>Status</th><th>Action</th></tr></thead><tbody>'+
          data.tickets.map(r=>'<tr><td><span class="ref">'+esc(ref(r.id))+'</span></td><td><a href="/u/'+encodeURIComponent(r.username)+'">'+esc(r.full_name||r.username)+'</a></td><td>'+esc(r.subject)+(r.escalated?' <span class="badge" data-value="urgent">Escalated</span>':'')+'</td><td>'+esc(label(r.category))+'</td><td>'+badge(r.priority)+'</td><td>'+esc(date(r.created_at))+'</td><td>'+esc(r.assignee||'Unassigned')+'</td><td>'+badge(r.status)+'</td><td><a href="'+href(r.id)+'">Open</a></td></tr>').join('')+'</tbody></table></div>';
        else result.innerHTML='<div class="requests">'+data.tickets.map(r=>'<a class="request" href="'+href(r.id)+'"><span class="ref">'+esc(ref(r.id))+'</span><strong>'+esc(r.subject)+'</strong><span>'+esc(label(r.category))+' · Submitted '+esc(date(r.created_at))+'</span><span>'+badge(r.status)+' '+badge(r.priority)+'</span><span>Updated '+esc(date(r.updated_at))+'</span><p>'+esc(r.latest_reply?'Latest response: '+r.latest_reply:'No response yet.')+'</p></a>').join('')+'</div>';
        pager.innerHTML='<button class="secondary" type="button" '+(page===0?'disabled':'')+'>Previous</button><span>Page '+(page+1)+'</span><button class="secondary" type="button" '+(!data.more?'disabled':'')+'>Next</button>';
        const [prev,next]=pager.querySelectorAll('button');
        prev.onclick=()=>{page--;load();};next.onclick=()=>{page++;load();};
      }catch(err){if(request===key&&result.isConnected)result.textContent=err.message;}
    }
    form?.addEventListener('submit',e=>{e.preventDefault();filters=new URLSearchParams(new FormData(form));page=0;load();});
    await load();
  }
  function threadMessages(data) {
    return data.messages.map(m=>'<article class="message '+esc(m.kind)+'"><div><strong>'+esc(m.kind==='internal'?'Internal note · '+(m.author||'Support'):m.kind==='staff'?m.author||'ALIX Support':m.author||'User')+'</strong> <time>'+esc(date(m.created_at))+'</time></div>'+
      '<p class="pre">'+esc(m.body)+'</p>'+(m.file_name?'<a href="/api/support/tickets/'+encodeURIComponent(data.ticket.id)+'/attachments/'+encodeURIComponent(m.id)+queryStaff+'" download>↓ '+esc(m.file_name)+' ('+Math.ceil(m.file_size/1024)+' KB)</a>':'')+'</article>').join('');
  }
  async function patchTicket(data){
    await api('/tickets/'+ticketId+queryStaff,'PATCH',{...data,version:current.ticket.version});
    notice.textContent='Request updated.';
    await thread(true);
  }
  function threadStatus(row) {
    return badge(row.status)+' '+badge(row.priority)+(row.escalated?' '+badge('urgent').replace('Urgent','Escalated'):'');
  }
  async function thread(refresh=false){
    const id=ticketId;if(!id)return;
    const request=++threadSeq;
    try{
      const [data,cat]=await Promise.all([api('/tickets/'+encodeURIComponent(id)+queryStaff),staff&&!overview?api('/overview'):null]);
      if(request!==threadSeq||id!==ticketId)return;
      if(cat)overview=cat;
      if(refresh&&lastVersion===data.ticket.version)return;
      const draft=panel.querySelector('#reply textarea')?.value;
      const existing=panel.querySelector('#messages');
      if(refresh&&existing){
        current=data;lastVersion=data.ticket.version;
        panel.querySelector('#state').innerHTML=threadStatus(data.ticket);
        // Keep in-progress text, selections and attachments intact during a refresh.
        const scroll=existing.scrollTop,closeToEnd=existing.scrollHeight-scroll-existing.clientHeight<60;
        existing.querySelector('.latest').innerHTML=threadMessages(data);
        if(closeToEnd)existing.scrollTop=existing.scrollHeight;
        if(panel.querySelector('#history'))fillHistory(data);
        controls(data.ticket,true);
        return;
      }
      current=data;lastVersion=data.ticket.version;
      const row=data.ticket;
      panel.innerHTML='<section class="card stack"><a href="'+href(null)+'">← Back to '+(staff?'ticket queue':'my requests')+'</a><div><span class="ref">'+esc(ref(row.id))+'</span><h2>'+esc(row.subject)+'</h2>'+
        '<p class="subtle">'+esc(label(row.category))+' · '+esc(date(row.created_at))+(staff?' · <a href="/u/'+encodeURIComponent(row.username)+'">'+esc(row.full_name||row.username)+'</a>':'')+'</p><div id="state">'+threadStatus(row)+'</div></div>'+
        '<div id="management"></div><div id="messages" class="conversation" aria-label="Ticket conversation" tabindex="0">'+
        (data.before?'<button id="older" class="secondary" type="button">Load earlier messages</button>':'')+'<div class="earlier"></div><div class="latest">'+threadMessages(data)+'</div></div>'+
        '<div id="reply-area"></div>'+(staff?'<details id="history"><summary>Administrative history</summary><ol></ol></details>':'')+'</section>';
      controls(row); if(staff)fillHistory(data);
      const log=panel.querySelector('#messages');log.scrollTop=log.scrollHeight;
      if(draft&&panel.querySelector('#reply textarea'))panel.querySelector('#reply textarea').value=draft;
      let before=data.before;
      panel.querySelector('#older')?.addEventListener('click',async e=>{
        const b=e.currentTarget;b.disabled=true;
        try{
          const page=await api('/tickets/'+encodeURIComponent(id)+'?'+new URLSearchParams({...staff&&{view:'staff'},before}));
          log.querySelector('.earlier').insertAdjacentHTML('afterbegin',threadMessages(page));before=page.before;if(!before)b.remove();
        }catch(err){notice.textContent=err.message;}finally{b.disabled=false;}
      });
    }catch(err){if(request===threadSeq&&!refresh)fail(err);else if(request===threadSeq&&[401,403,404].includes(err.status)){ticketId=null;fail(err);}}
  }
  function fillHistory(data){
    panel.querySelector('#history ol').innerHTML=data.history.map(h=>{
      const d=JSON.parse(h.details);
      const state=d.from!==d.to?' · '+label(d.from)+' → '+label(d.to):'';
      return '<li>'+esc((h.actor||'Team member')+' · '+h.action.replaceAll('_',' ')+state+' · '+date(h.created_at))+'</li>';
    }).join('')||'<li>No management actions yet.</li>';
  }
  function controls(row,refresh=false){
    const management=panel.querySelector('#management'),area=panel.querySelector('#reply-area');
    const managementForm=management.querySelector('form');
    if(staff&&!managementForm){
      const admin=info.role==='admin';
      management.innerHTML='<form class="filters manage"><label>Status<select name="status">'+opts(info.statuses,row.status)+'</select></label>'+
        '<label>Priority<select name="priority">'+opts(info.priorities,row.priority)+'</select></label>'+
        (admin?'<label>Assigned to<select name="assigneeId"><option value="">Unassigned</option>'+overview.agents.map(a=>'<option value="'+esc(a.id)+'"'+(row.assignee_id===a.id?' selected':'')+'>'+esc('@'+a.username)+'</option>').join('')+'</select></label>':'')+
        '<label class="inline"><input type="checkbox" name="escalated" '+(row.escalated?'checked':'')+'> Escalated</label><button type="submit" class="secondary">Save changes</button>'+errorBox+'</form>';
      const form=management.querySelector('form');
      form.addEventListener('change',()=>form.dataset.edited='true');
      formHandler(form,async d=>{await patchTicket({status:d.get('status'),priority:d.get('priority'),escalated:d.has('escalated'),...(admin?{assigneeId:d.get('assigneeId')||null}:{})});delete form.dataset.edited;});
    } else if(staff && refresh && !managementForm?.dataset.edited) {
      managementForm.elements.status.value=row.status;managementForm.elements.priority.value=row.priority;
      managementForm.elements.escalated.checked=Boolean(row.escalated);
      if(managementForm.elements.assigneeId)managementForm.elements.assigneeId.value=row.assignee_id||'';
    } else if(!staff) {
      management.innerHTML=row.status==='resolved'?'<div class="pager"><button class="secondary" data-status="closed">Confirm it’s fixed</button><button class="secondary" data-status="open">Reopen request</button></div>':'';
      management.querySelectorAll('button').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await patchTicket({status:b.dataset.status});}catch(err){notice.textContent=err.message;}finally{b.disabled=false;}});
    }
    if(row.status==='closed'||(!staff&&row.status==='resolved')) {
      if(area.querySelector('form textarea')?.value){area.querySelector('button[type=submit]').disabled=true;area.querySelector('.form-error').textContent='This request no longer accepts replies.';}
      else area.innerHTML='<p class="subtle">'+(row.status==='resolved'?'Confirm the resolution or reopen this request to reply.':'This request is closed.')+'</p>';
      return;
    }
    if(area.querySelector('form')){area.querySelector('button[type=submit]').disabled=false;return;}
    area.innerHTML='<form id="reply" class="stack"><label>Reply<textarea name="body" rows="3" maxlength="8000" placeholder="Write a reply…"></textarea></label>'+fileField()+
      (staff?'<div class="fields"><label class="inline"><input type="checkbox" name="internal" value="true"> Internal note only</label><label>Status after reply<select name="status">'+opts(['awaiting_user','in_progress','resolved'],'','Keep current status')+'</select></label></div>':'')+
      errorBox+'<div><button type="submit">Send reply</button></div></form>';
    const form=area.querySelector('form');
    form.elements.internal?.addEventListener('change',()=>{form.elements.status.disabled=form.elements.internal.checked;if(form.elements.internal.checked)form.elements.status.value='';});
    formHandler(form,async body=>{await api('/tickets/'+ticketId+'/messages'+queryStaff,'POST',body);form.reset();if(form.elements.status)form.elements.status.disabled=false;notice.textContent='Reply saved.';await thread(true);});
  }
  function articles(){
    panel.innerHTML='<section class="card stack"><h2>Help articles</h2><form id="article-search" class="search"><label>Search the Help Centre<input name="q" type="search" maxlength="100" placeholder="Try account recovery"></label><button type="submit" class="secondary">Search</button></form><div class="results" aria-live="polite"></div>'+
      (info.role==='admin'&&staff?'<details><summary>Add or edit a help article</summary><form id="article-editor" class="stack"><input type="hidden" name="id"><label>Topic<input name="topic" required maxlength="80"></label><label>Title<input name="title" required minlength="3" maxlength="140"></label><label>Article<textarea name="body" rows="6" required minlength="10" maxlength="10000"></textarea></label>'+errorBox+'<div class="pager"><button type="submit">Save article</button><button type="button" id="new-article" class="secondary">New article</button></div></form></details>':'')+'</section>';
    const search=panel.querySelector('#article-search'),dest=panel.querySelector('.results'),edit=panel.querySelector('#article-editor');
    async function load(){
      const request=++articleSeq;
      try {
        const data=await api('/articles?'+new URLSearchParams(new FormData(search)));
        if(!dest.isConnected||articleSeq!==request)return;
        dest.innerHTML=data.articles.map((a,i)=>'<details><summary>'+esc(a.title)+' <span class="subtle">'+esc(a.topic)+'</span></summary><p class="pre">'+esc(a.body)+'</p>'+
          (edit?'<div class="pager"><button type="button" class="secondary" data-edit="'+i+'">Edit</button><button type="button" class="danger" data-delete="'+i+'">Remove</button></div>':'')+'</details>').join('')||'<p class="empty">No articles match your search.</p>';
        dest.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const a=data.articles[b.dataset.edit];for(const k of ['id','topic','title','body'])edit.elements[k].value=a[k];edit.closest('details').open=true;edit.elements.title.focus();});
        dest.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{
          if(!confirm('Remove this help article?'))return;
          b.disabled=true;
          try{await api('/articles/'+encodeURIComponent(data.articles[b.dataset.delete].id),'DELETE');await load();}catch(err){notice.textContent=err.message;b.disabled=false;}
        });
      }catch(err){if(dest.isConnected&&articleSeq===request)dest.textContent=err.message;}
    }
    search.onsubmit=e=>{e.preventDefault();load();};
    if(edit){panel.querySelector('#new-article').onclick=()=>{edit.reset();edit.elements.id.value='';edit.elements.topic.focus();};formHandler(edit,async d=>{await api('/articles','POST',Object.fromEntries(d));edit.reset();edit.elements.id.value='';notice.textContent='Article saved.';await load();});}
    load();
  }
  async function agents(){
    panel.innerHTML='<section class="card stack"><h2>Support agents</h2><p class="subtle">Agents can work on tickets assigned to them. Administrators manage the full queue and help articles.</p><div id="agent-list"></div>'+
      '<form id="agents" class="stack"><label>ALIX username<input name="username" maxlength="30" placeholder="@username" required></label><label>Access<select name="enabled"><option value="true">Grant agent access</option><option value="false">Revoke agent access</option></select></label>'+errorBox+'<div><button type="submit">Save access</button></div></form></section>';
    const dest=panel.querySelector('#agent-list');
    async function load(){const data=await api('/agents');dest.innerHTML=data.agents.length?'<ul>'+data.agents.map(a=>'<li>'+esc(a.full_name)+' · @'+esc(a.username)+'</li>').join('')+'</ul>':'<p class="empty">No additional support agents.</p>';}
    formHandler(panel.querySelector('form'),async d=>{await api('/agents','POST',{username:d.get('username'),enabled:d.get('enabled')==='true'});notice.textContent='Support access updated.';overview=null;await load();});
    try{await load();}catch(err){if(dest.isConnected)dest.textContent=err.message;}
  }
  async function init(){
    try {
      info=await api('/session');
      if(staff&&info.role==='user')return fail(Object.assign(new Error(),{status:403}));
      if(staff){
        document.title='Support Desk · ALIX';
        document.querySelector('.hero').innerHTML='<span class="eyebrow">ALIX SUPPORT DESK</span><h1>Support dashboard</h1><p>Review requests, coordinate replies and help people get back to what matters.</p>';
        const back=document.querySelector('#back');back.textContent=info.role==='admin'?'← Admin Studio':'← Support centre';back.href=info.role==='admin'?'/admin':'/support/';
      }
      const links=staff?[['tickets','Ticket queue'],['articles','Help articles'],...(info.role==='admin'?[['agents','Team access']]:[])]:[['new','Submit a request'],['tickets','My Support Requests'],['articles','Help articles']];
      tabs.innerHTML=links.map(([v,l])=>'<button type="button" class="tab" data-tab="'+v+'">'+l+'</button>').join('')+
        (staff?'<a class="tab" href="/support/">User centre</a>':info.role!=='user'?'<a class="tab" href="/support/?view=staff">Support dashboard</a>':'');
      tabs.hidden=false;
      tabs.addEventListener('click',e=>{const target=e.target.closest('[data-tab]');if(target)setTab(target.dataset.tab);});
      if(ticketId){section='thread';await thread();}
      else setTab(staff?'tickets':'new');
    } catch(err){fail(err);}
  }
  setInterval(()=>{if(ticketId&&!document.hidden&&section==='thread')thread(true);},12000);
  document.addEventListener('visibilitychange',()=>{if(ticketId&&!document.hidden)thread(true);});
  init();
})();
