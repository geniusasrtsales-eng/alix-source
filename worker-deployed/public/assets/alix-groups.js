/* Shared identity and controls for the existing inbox, profile dialog and composer. */
(() => {
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if(text) node.textContent=text;
    if(cls) node.className=cls;
    return node;
  };
  const navigate=path=>window.AlixNav?window.AlixNav(path):location.assign(path);
  const changed=id=>window.dispatchEvent(new CustomEvent('alix:groups',{detail:id}));
  async function post(path,data={}) {
    const form=data instanceof FormData;
    const res=await fetch('/api/'+path,{method:'POST',headers:form?{}:{'Content-Type':'application/json'},body:form?data:JSON.stringify(data)});
    const result=await res.json();
    if(!res.ok) throw Error(result.error?.message||result.error||'Please try again');
    return result;
  }
  function avatar(node,g) {
    const people=[...(Array.isArray(g.participants) ? g.participants : []),g.avatarSelf]
      .filter(person => typeof person?.id === "string").sort((a,b)=>a.id.localeCompare(b.id)).slice(0,2);
    const key=[g.id,g.title,g.avatarUrl,...people.map(p=>p.id+p.avatarUrl)].join(':');
    if(node.dataset.groupKey===key)return;
    node.dataset.groupKey=key;
    const badge=node.querySelector('.amx-unread-dot');
    const face=el('span','','ag-face');
    const image=(parent,url)=>{
      if(!url)return;
      const img=el('img');img.alt='';img.decoding='async';
      img.addEventListener('error',()=>img.remove(),{once:true});
      if (parent !== face) img.loading='lazy';
      parent.append(img);
      img.src=url;
    };
    const initials=(g.title||'Group').split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase();
    face.textContent=initials;
    if(people.length===2){
      face.replaceChildren();
      people.forEach(p=>{
        const piece=el('span',(p.username||'?')[0].toUpperCase(),'ag-piece');
        image(piece,p.avatarUrl);
        face.append(piece);
      });
    }
    image(face,g.avatarUrl);
    node.replaceChildren(face);
    if(badge)node.append(badge);
  }
  const rules={privacy:'Joining',send:'Send messages',edit:'Edit group info',invite:'Invite people',approve:'Approve requests',pin:'Pin messages',announce:'Make announcements',remove:'Remove members'};
  function fields(parent,g={}) {
    const box=el('div','','ag-form');
    const field=(label,value,max)=>{
      const input=el('input'); input.placeholder=label; input.setAttribute('aria-label',label);
      input.value=value||''; input.maxLength=max; box.append(input);return input;
    };
    const title=g.can?.edit?field('Group name',g.title,80):null;
    const description=!g.id || g.can.edit?field('Description',g.description,400):null;
    const photo=description?field('Group photo','',255):null;
    if(photo){photo.type='file';photo.accept='image/jpeg,image/png,image/webp';}
    const policy={...(g.policy||{})};
    if(!g.id || g.isAdmin){
      const details=el('details');
      details.append(el('summary','Privacy & permissions'));
      for(const [key,label] of Object.entries(rules)){
        const line=el('label',label), select=el('select');
        const managerOnly=['approve','remove'].includes(key);
        const options=key==='privacy'?['private','approval']:[...(managerOnly?[]:['member']),'admin','owner'];
        for(const value of options){
          const option=new Option(({private:'Direct add',approval:'Join requests',member:'Everyone',admin:'Admins',owner:'Owner'})[value],value);
          if(g.role==='admin' && value==='owner')option.disabled=true;
          select.add(option);
        }
        select.value=policy[key]||(key==='privacy'?'private':key==='send'?'member':'admin');
        if(g.role==='admin' && select.value==='owner')select.disabled=true;
        select.onchange=()=>policy[key]=select.value;
        line.append(select);details.append(line);
      }
      box.append(details);
    }
    parent.append(box);
    return {
      values:()=>({title:title?.value,description:description?.value,policy:g.id && !g.isAdmin?undefined:policy}),
      async upload(id){
        if(!photo?.files.length)return;
        const data=new FormData();data.set('file',photo.files[0]);
        await post('chat/groups/'+id+'/photo',data);
      }
    };
  }
  function open(trigger,g,current=false,action){
    window.AlixProfilePreview.open(trigger,{...g,isGroup:true,username:g.title||'Group',fullName:g.title||'Group'},g.id,current,action);
  }
  function attach(ctx){
    const {id,signal,about,menu,title,handleName,presence,fallback,setPhoto,setBadge,body,header,actions,info,close}=ctx;
    const path='chat/groups/'+id;
    const panel=el('section','','alix-pp-library ag-panel');
    const error=el('p','','ag-error');error.role='alert';
    body.append(panel,error);panel.hidden=true;
    let group, busy=false, view='';
    function run(fn){
      return async()=>{
        if(busy)return;
        busy=true;error.textContent='';
        try{await fn();}catch(e){if(!signal.aborted)error.textContent=e.message;}
        finally{busy=false;}
      };
    }
    function button(label,fn,parent=panel){
      const b=el('button',label);b.type='button';b.onclick=run(fn);parent.append(b);return b;
    }
    async function mutate(action,data){
      await post(path+'/'+action,data);
      changed(id);await load();
    }
    function show(next){
      view=next;
      panel.hidden=!view;header.hidden=actions.hidden=info.hidden=!!view;
      panel.replaceChildren();body.scrollTop=0;
      if(!view)return;
      button('‹ '+group.title,()=>show('')).focus();
      if(view==='settings'){
        const form=fields(panel,group);
        button('Save changes',async()=>{
          await post(path+'/settings',form.values());
          changed(id);
          await form.upload(id);
          changed(id);view='';await load();
        });
        if(group.role==='owner')button('Delete group',async()=>{
          if(!confirm('Close this group for all members?'))return;
          await post(path+'/delete');changed(id);close(()=>navigate('/messages'));
        });
        return;
      }
      if(view==='search'){
        const search=el('input');search.placeholder='Search group messages';
        const results=el('div');panel.append(search,results);
        let cursor=null;
        const find=async()=>{
          const query=search.value.trim();if(!query)return;
          const res=await fetch('/api/conversations/'+id+'/messages?limit=30&q='+encodeURIComponent(query)+(cursor?'&cursor='+encodeURIComponent(cursor):''),{signal});
          if(!res.ok)throw Error('Search unavailable');
          const data=await res.json();
          if(!cursor)results.replaceChildren();
          for(const item of data.items) {
            const from=group.participants.find(p=>p.id===item.senderId);
            results.append(el('p',(from?.username||'Former member')+': '+item.body));
          }
          if(!results.childElementCount)results.textContent='No matches';
          cursor=data.nextCursor;more.hidden=!cursor;
        };
        button('Search',()=>{cursor=null;return find();});
        const more=button('Older results',find);more.hidden=true;
        search.oninput=()=>{cursor=null;more.hidden=true;results.replaceChildren();};
        return;
      }
      if(group.can.invite && (group.policy.privacy==='private'||group.can.approve)){
        const user=el('input');user.placeholder='Username to add';panel.append(user);
        for(const [label,action] of [['Send invitation','invite'],['Add member','members']])button(label,async()=>{
          const name=user.value.trim().replace(/^@/,'').toLowerCase();
          const res=await fetch('/api/search?q='+encodeURIComponent(name),{signal});
          const target=(await res.json()).users?.find(p=>p.username.toLowerCase()===name);
          if(!target)throw Error('Check the username');
          await mutate(action,{userId:target.id});
          error.textContent=action==='invite'?'Invitation sent':'Member added';
        });
      }
      for(const p of group.requests){
        const row=el('div','@'+p.username,'ag-person');panel.append(row);
        for(const action of ['approve','deny'])button(action,()=>mutate(action,{userId:p.id}),row);
      }
      const filter=el('input');filter.placeholder='Find a member';panel.append(filter);
      filter.oninput=()=>panel.querySelectorAll('[data-person]').forEach(row=>row.hidden=!row.dataset.person.includes(filter.value.toLowerCase()));
      for(const p of group.participants){
        const row=el('div','','ag-person');row.dataset.person=(p.username+' '+p.fullName).toLowerCase();
        const name=el('span','@'+p.username+' · '+p.role+(p.online?' · Online':''));
        row.append(name);panel.append(row);
        if(p.role==='owner')continue;
        const change=(action,data={})=>()=>{if(confirm(action+' @'+p.username+'?'))return mutate(action,{userId:p.id,...data});};
        if(group.role==='owner'){
          button(p.role==='admin'?'Demote':'Promote',change('role',{role:p.role==='admin'?'member':'admin'}),row);
          button('Transfer ownership',change('transfer'),row);
        }
        if(group.can.remove && (p.role==='member'||group.role==='owner'))button('Remove',change('remove'),row);
      }
    }
    async function load(){
      const res=await fetch('/api/'+path,{signal,cache:'no-store'});
      if(!res.ok)throw Error('Group unavailable');
      group=await res.json();
      title.textContent=group.title;
      setBadge(group);
      handleName.textContent=group.participants.length+' members · '+group.role;
      presence.textContent=(group.policy.privacy==='approval'?'Approval required':'Private')+' · Created '+new Date(group.createdAt).toLocaleDateString();
      about.desc.textContent=group.description||'View members';
      avatar(fallback,group);setPhoto(group.avatarUrl);
      menu.replaceChildren();
      const option=(label,fn)=>button(label,()=>{ctx.toggleMore(false);return fn();},menu);
      option('Members'+(group.requests.length?' ('+group.requests.length+')':''),()=>show('members'));
      option('Search messages',()=>show('search'));
      option(group.muted?'Unmute':'Mute',async()=>{await post('chat/prefs',{conversationId:id,muted:!group.muted});changed(id);await load();});
      if(group.can.edit||group.isAdmin)option('Group settings',()=>show('settings'));
      if(group.can.invite && group.policy.privacy==='approval')option('Share invitation',async()=>{
        const {token}=await post(path+'/link');
        const url=location.origin+'/messages?join='+encodeURIComponent(token);
        if(navigator.share)await navigator.share({title:group.title,url});
        else prompt('Copy invitation link',url);
      });
      if(group.role!=='owner')option('Leave group',async()=>{
        if(confirm('Leave '+group.title+'?')){await post(path+'/leave');changed(id);close(()=>navigate('/messages'));}
      });
      show(view);
    }
    about.control.onclick=()=>group?show('members'):run(load)();
    menu.replaceChildren();
    run(load)();
    const stop=window.AlixRealtime?.subscribe(event=>{
      if(event.type!=='group'||event.conversationId!==id)return;
      if(event.removed)close();
      else if(!view || view==='members')run(load)();
    });
    signal.addEventListener('abort',()=>stop?.(),{once:true});
  }
  async function create(userIds,title,form){
    const {id}=await post('chat/groups',{...form.values(),title,userIds});
    try{await form.upload(id);}catch(e){alert('Group created. '+e.message+' Change the photo in Group settings.');}
    changed(id);return id;
  }
  window.AlixGroups={open,avatar,fields,attach,create};
  const token=new URLSearchParams(location.search).get('join');
  if(location.pathname==='/messages' && token && confirm('Request to join this private group?')){
    post('chat/groups/request',{token}).then(()=>{history.replaceState(history.state,'','/messages');alert('Request sent for approval');}).catch(e=>alert(e.message));
  }
})();
