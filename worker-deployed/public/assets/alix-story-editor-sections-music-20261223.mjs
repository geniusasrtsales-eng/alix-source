import { musicCatalog } from "./alix-studio-music-cc0-20261223.mjs";
import { filters, filterCss, fonts, frameImage, editHistory, editScene, stepScene } from "./alix-media-edit.mjs?v=1";
const groups = {
  Faces: '😀 grin,😂 laugh,😊 smile,😍 love,🥹 touched,😭 cry,😮 surprise,😎 cool,🤔 think,🥳 party,😤 angry,🙃 upside down',
  People: '👋 wave,👍 thumbs up,👏 applause,🙌 celebration,🫶 heart hands,🙏 thanks,💪 strong,🫂 hug',
  Nature: '🌻 flower,🌈 rainbow,☀️ sun,🌙 moon,⚡ lightning,🌊 wave,🐱 cat,🐶 dog,🦋 butterfly',
  Food: '🍕 pizza,🍰 cake,☕ coffee,🍿 popcorn,🍓 strawberry',
  Symbols: '❤️ heart,💚 green heart,✨ sparkles,🔥 fire,🎉 confetti,💯 hundred,🎵 music,🏆 trophy,📍 pin'
};
const fallbackStickers = {
  Trending: [['star','🌟','You shine'],['hooray','🎉','Hooray']],
  Animated: [['wow','🤩','Wow'],['heart','💖','Much love']],
  Decorative: [['thanks','🌻','Thank you'],['star','🌟','You shine']],
  Reaction: [['laugh','😹','So funny'],['heart','💖','Much love']],
  Social: [['wave','👋','Hello'],['hug','🫂','Big hug']]
};
const emoji = Object.entries(groups).flatMap(([group, values]) => values.split(',').map((entry) => {
  const index = entry.indexOf(' ');
  return { group, value: entry.slice(0, index), label: entry.slice(index + 1) };
}));
const gifs = [['love','Green heart'],['shine','Shining star'],['celebrate','Confetti']];
const interactions = ['poll','question','quiz','slider','countdown','mention','hashtag','link','location'];
const initial = () => ({ background:'#13191a', media:null, layers:[] });
const uid = () => crypto.randomUUID().replaceAll('-','');
const clamp = (n) => Math.min(1, Math.max(0, n));
const title = (word) => word[0].toUpperCase() + word.slice(1);
const layerName = (layer) => layer.text || title(layer.kind);
const optionsKinds = ['poll','quiz'];
const brushTypes = ['Brush','Pencil','Highlighter','Neon','Eraser'];
const textStyle = (layer) => ({
  fontFamily: fonts[layer.font] || fonts.Classic,
  fontWeight: layer.font === 'Bold' ? 900 : 650,
  textAlign: layer.align || 'center',
  backgroundColor: layer.textBackground || 'transparent',
  letterSpacing: (layer.spacing || 0) + 'px',
  WebkitTextStroke: layer.outline ? '1px #101716' : undefined,
  textShadow: layer.font === 'Neon' ? '0 0 .45em currentColor' : layer.shadow ? '0 2px 6px #000' : undefined,
});
const imageTypes = ['image/png','image/webp','image/jpeg','image/gif'];
const safeLink = (value) => { try { return ['https:','http:'].includes(new URL(value).protocol); } catch { return false; } };
const assetUrl = (id) => /^[A-Z0-9]{26}$/.test(id || '') ? '/media/' + id : '';
function draftOp(mode, account, value) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('alix-story-drafts', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('drafts');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('drafts', mode === 'get' ? 'readonly' : 'readwrite');
      const store = tx.objectStore('drafts');
      const req = mode === 'get' ? store.get(account) : mode === 'put' ? store.put(value, account) : store.delete(account);
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export function createStoryTools(React, api) {
  const {createElement:h,useState,useEffect,useRef} = React;
  const btn = (label, action, props = {}) => h('button',{type:'button',onClick:action,...props},label);
  const chromePaths = {
    close: ['M19 5 5 19','M5 5l14 14'],
    music: ['M4 10v4','M8 7v10','M12 3v18','M16 8v8','M20 10v4'],
    mic: ['M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0Z','M5 10v1a7 7 0 0 0 14 0v-1','M12 18v4','M9 22h6'],
    preview: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z','M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
    undo: ['M9 14 4 9l5-5','M4 9h10a6 6 0 0 1 0 12H9'],
    redo: ['m15 14 5-5-5-5','M20 9H10a6 6 0 0 0 0 12h5'],
    save: ['M6 3h12v18l-6-4-6 4V3Z'],
    audience: ['M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2','M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z','M20 21v-2a4 4 0 0 0-3-3.87','M17 3.13a4 4 0 0 1 0 7.75'],
    share: ['M22 2 11 13','m22 2-7 20-4-9-9-4Z']
  };
  function chromeIcon(name) {
    return h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
      chromePaths[name].map((path,index)=>h('path',{d:path,key:index})));
  }
  function chromeLabel(icon, label) { return h(React.Fragment,null,chromeIcon(icon),h('span',null,label)); }
  const toolPaths = {
    Media: ['M4 5h16v14H4z','m4 15 4-4 3 3 3-4 6 6','M9 9h.01'],
    Text: ['M4 6h16','M12 6v12','M9 18h6'],
    Stickers: ['M5 4h14v11l-4 4H5z','M15 19v-4h4','M9 10h.01','M15 10h.01','M9 13c1.5 1.3 4.5 1.3 6 0'],
    Draw: ['M3 15c1-8 11 12 13 3S7 6 12 3c3-2 5 7 9 5'],
    Crop: ['M7 3v11a3 3 0 0 0 3 3h11','M3 7h11a3 3 0 0 1 3 3v11'],
    Effects: ['m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z'],
    Music: ['M9 18V5l11-2v13','M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0ZM20 16a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z'],
    'Download image': ['M12 3v12','m7 10 5 5 5-5','M4 20h16'],
    More: ['M5 12h.01','M12 12h.01','M19 12h.01']
  };
  function tool(label, action, props = {}) {
    return btn(h(React.Fragment, null,
      label==='Text'?h('b',{className:'ase-aa'},'Aa'):h('svg', {viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
        toolPaths[label].map((path,index)=>h('path',{d:path,key:index}))),
      h('span', null, label==='Download image'?'Save':label)), action, {className:'ase-tool','aria-label':label,title:label,...props});
  }
  function rememberReaction(symbol) {
    try {
      const stored=JSON.parse(localStorage.getItem('alix.story.recent')||'[]');
      const recent=[symbol,...(Array.isArray(stored)?stored:[]).filter(item=>item!==symbol&&emoji.some(e=>e.value===item))].slice(0,24);
      localStorage.setItem('alix.story.recent',JSON.stringify(recent));
      return recent;
    } catch { return [symbol]; }
  }
  function Picker({onPick,onUpload,allowInteractive=false}) {
    const stickers = { ...fallbackStickers, ...(window.AlixExpressions?.storyStickers?.() || {}) };
    const [tab,setTab] = useState('Emoji'), [cat,setCat] = useState('All'), [q,setQ] = useState('');
    const [gifError,setGifError] = useState('');
    const loadingGif=useRef(false);
    const [recent,setRecent] = useState(() => {
      try { return JSON.parse(localStorage.getItem('alix.story.recent') || '[]').filter(x => emoji.some(e=>e.value===x)).slice(0,24); } catch { return []; }
    });
    const choose = (item,event) => {
      if(item.kind==='emoji') setRecent(rememberReaction(item.text));
      onPick(item,event);
    };
    const lookup = (text) => text.toLowerCase().includes(q.trim().toLowerCase());
    const categories = tab==='Emoji' ? ['All','Recent',...Object.keys(groups)] : tab==='Stickers' ? [...Object.keys(stickers),'Custom'] : [];
    const setPicker = (value) => {setTab(value);setCat(value==='Emoji'?'All':'Trending');setQ('');};
    async function chooseGif(name) {
      if(loadingGif.current)return;
      loadingGif.current=true;setGifError('');
      try {
        const response=await fetch('/assets/story-gifs/'+name+'.gif');
        if(!response.ok)throw Error('GIF unavailable');
        const blob=await response.blob();
        const signature=await blob.slice(0,6).text();
        if(signature!=='GIF87a'&&signature!=='GIF89a')throw Error('Invalid GIF');
        onUpload(new File([blob],name+'.gif',{type:'image/gif'}));
      } catch {setGifError('Could not load this GIF. Try again.');}
      finally {loadingGif.current=false;}
    }
    const shown = cat==='Recent' ? recent.flatMap(value=>emoji.filter(e=>e.value===value)) : emoji.filter(e=>cat==='All'||e.group===cat);
    return h('section',{className:'alix-story-picker','aria-label':'Emoji and sticker library'},
      h('div',{className:'ase-row ase-picker-tabs','aria-label':'Sticker type'},['Emoji','Stickers','GIFs',...(allowInteractive?['Interactive']:[])].map(t=>btn(t,()=>setPicker(t),{key:t,'aria-pressed':tab===t}))),
      (tab==='Emoji'||tab==='Stickers'||tab==='GIFs') && h('input',{type:'search',placeholder:'Search '+tab.toLowerCase(), 'aria-label':'Search '+tab.toLowerCase(),value:q,onChange:e=>setQ(e.target.value)}),
      categories.length>0 && h('div',{className:'ase-row ase-scroll ase-picker-categories','aria-label':'Categories'},categories.map(c=>btn(c,()=>setCat(c),{key:c,'aria-pressed':c===cat}))),
      tab==='Emoji' && h('div',{className:'ase-picker-grid'},shown.filter(e=>lookup(e.label+' '+e.value)).map(e=>btn(e.value,event=>choose({kind:'emoji',text:e.value},event),{key:e.value,'aria-label':e.label,title:e.label}))),
      tab==='Stickers' && cat!=='Custom' && h('div',{className:'ase-picker-grid ase-stickers'},(q?Array.from(new Map(Object.values(stickers).flat().map(st=>[st[0],st])).values()):stickers[cat]||[]).filter(st=>lookup(st[2])).map(([id,icon,label])=>
        btn(h('span',null, h('span',null,icon),h('small',null,label)),()=>choose({kind:'sticker',text:icon+' '+label,token:id,animated:cat==='Animated'}),{key:id,'aria-label':label}))),
      tab==='GIFs' && h('div',{className:'ase-picker-grid ase-stickers'},gifs.filter(([id,label])=>lookup(id+' '+label)).map(([id,label])=>
        btn(h('span',null,h('img',{src:'/assets/story-gifs/'+id+'.gif',alt:'',width:42,height:42}),h('small',null,label)),()=>chooseGif(id),{key:id,'aria-label':label}))),
      gifError&&h('p',{role:'alert'},gifError),
      (tab==='GIFs'||tab==='Stickers'&&cat==='Custom') && h('label',{className:'ase-file'},
        tab==='GIFs'?'Upload a GIF':'Upload a custom sticker',
        h('input',{type:'file',accept:tab==='GIFs'?'image/gif':imageTypes.join(','),onChange:e=>{const file=e.target.files[0];if(file)onUpload(file);}})),
      tab==='Interactive' && h('div',{className:'ase-row ase-wrap'},
        ...interactions.map(kind=>btn(title(kind),()=>choose({kind}),{key:kind})),
        btn('Time',()=>choose({kind:'sticker',text:new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})})),
        btn('Date',()=>choose({kind:'sticker',text:new Date().toLocaleDateString([], {month:'short',day:'numeric',year:'numeric'})})))
    );
  }

  function Countdown({endsAt}) {
    const [now,setNow]=useState(Date.now);
    useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
    const time=Math.max(0,Math.ceil((endsAt-now)/1000));
    if(!time) return 'Ended';
    return [Math.floor(time/86400),Math.floor(time/3600)%24,Math.floor(time/60)%60,time%60].map((v,i)=>v+['d','h','m','s'][i]).join(' ');
  }
  function LayerContent({layer,preview=false,onActivate}) {
    if(layer.kind==='image') {
      const src=layer.previewUrl||assetUrl(layer.mediaId);
      return src ? h('img',{src,alt:'Story sticker',draggable:false}) : null;
    }
    if(layer.kind==='draw') return h('svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':true},
      h('polyline',{points:layer.points.map(([x,y])=>[x*100,y*100].join(',')).join(' '),stroke:layer.color,strokeWidth:layer.thickness||3,strokeOpacity:layer.brush==='Highlighter'?.42:1,vectorEffect:'non-scaling-stroke',strokeLinecap:'round',strokeLinejoin:'round',fill:'none'}));
    const pill = (content) => h('span',{className:'ase-pill'},content);
    if(layer.kind==='countdown') return pill([layer.text,h('strong',{key:'time'},h(Countdown,{endsAt:layer.endsAt}))]);
    const stop = (e) => e.stopPropagation();
    const clickProps={className:'ase-pill ase-live',onPointerDown:stop,onPointerUp:stop};
    if(optionsKinds.includes(layer.kind)||layer.kind==='question'||layer.kind==='slider'){
      return preview ? pill([layer.text,h('small',{key:'kind'},title(layer.kind))]) : btn(h(React.Fragment,null,layer.text,h('small',null,title(layer.kind))),()=>onActivate(layer),clickProps);
    }
    const label = layer.kind==='mention'?'@'+layer.text:layer.kind==='hashtag'?'#'+layer.text:layer.kind==='location'?'📍 '+layer.text:layer.text;
    const url = layer.kind==='link'&&safeLink(layer.url)?layer.url:layer.kind==='mention'?'/u/'+encodeURIComponent(layer.text):layer.kind==='hashtag'?'/search?q='+encodeURIComponent('#'+layer.text):layer.kind==='location'?'https://www.openstreetmap.org/search?query='+encodeURIComponent(layer.text):null;
    if(url) return preview ? pill(label) : h('a',{...clickProps,href:url,target:url.startsWith('/')?'_self':'_blank',rel:'noopener noreferrer'},label);
    if(layer.kind==='sticker') return h('span',{className:layer.animated?'ase-animated':undefined},layer.text);
    return h('span',{className:layer.kind==='text'?'ase-text'+(layer.entrance?' ase-text-entrance':''):undefined,
      style:layer.kind==='text'?textStyle(layer):undefined},layer.text);
  }
  function layerStyle(layer) {
    return {left:layer.x*100+'%',top:layer.y*100+'%',color:layer.color||'#ffffff',transform:'translate(-50%, -50%) rotate('+layer.rotation+'deg) scale('+layer.scale+')'};
  }
  function Scene({scene,media:renderMedia,preview,selected,onDown,onActivate,temporary,displayOnly=false}) {
    return h('div',{className:preview?'ase-scene':'ase-scene ase-published',style:{background:scene.background}},
      scene.media && h('div',{className:'ase-media','data-quarter-turn':scene.media.rotation%180===90,style:{
        '--ase-filter':filterCss(scene.media.filter), '--ase-fit':scene.media.fit,'--ase-pos':scene.media.x*100+'% '+scene.media.y*100+'%',
        transformOrigin:scene.media.x*100+'% '+scene.media.y*100+'%',
        transform:'translate(-50%, -50%) rotate('+scene.media.rotation+'deg) scale('+scene.media.zoom+')'}},renderMedia),
      scene.layers.concat(temporary?[temporary]:[]).map(layer=>{
        if(layer.hidden && (!preview||displayOnly)) return null;
        const props={key:layer.id,className:'ase-layer ase-'+layer.kind+(selected===layer.id?' ase-selected':''),style:{...layerStyle(layer),opacity:layer.hidden?.38:undefined},'data-brush':layer.brush};
        if(preview && onDown) Object.assign(props,{onPointerDown:e=>onDown(e,layer),'data-layer':layer.id,tabIndex:0,role:'button','aria-label':layerName(layer),onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onDown(null,layer);}}});
        return h('div',props,h(LayerContent,{layer,preview,onActivate}));
      })
    );
  }

  function LayerSheet({input,onSave,onClose,onDraftChange}) {
    const [value,setValue]=useState(input), [err,setErr]=useState('');
    const change = (key,val)=>{ const next={...value,[key]:val}; setValue(next); onDraftChange?.(next); };
    const kind=value.kind;
    function submit(e){
      e.preventDefault();
      const text=value.text?.trim().replace(kind==='mention'?/^@/:kind==='hashtag'?/^#/:/^$/,'');
      if(!text) return setErr('Add some text first.');
      if(kind==='mention'&&!/^[a-z0-9_.]{1,32}$/i.test(text))return setErr('Enter a valid username.');
      if(kind==='link'&&!safeLink(value.url))return setErr('Enter a full https:// or http:// link.');
      const next={...value,text};
      if(optionsKinds.includes(kind)){
        next.options=value.options.map(x=>x.trim());
        if(next.options.some(x=>!x)||new Set(next.options).size!==next.options.length)return setErr('Enter two different options.');
        if(kind==='quiz')next.correct=Number(value.correct ?? 0);
      }
      if(kind==='countdown'){
        next.endsAt=Date.parse(value.endInput || '');
        if(!Number.isFinite(next.endsAt)||next.endsAt<=Date.now())return setErr('Choose a time in the future.');
        delete next.endInput;
      }
      onSave(next);
    }
    const colors = [['White','#ffffff'],['Green','#13b881'],['Yellow','#ffcc1a'],['Orange','#ff8524'],['Pink','#f53281'],['Purple','#a83bd1'],['Blue','#287de0']];
    return h('form',{className:'ase-sheet'+(kind==='text'?' ase-text-sheet':''),onSubmit:submit},
      h('strong',null,kind==='text'?'Add text to story':title(kind)),
      h('label',null,kind==='text'?'Text style':kind==='mention'?'Username':kind==='location'?'Place':kind==='question'?'Question prompt':'Text',
        h('span',{className:kind==='text'?'ase-text-input':undefined},
          kind==='text'&&h('span',{'aria-hidden':true},'Aa'),
          h('input',{value:value.text||'',autoFocus:true,maxLength:200,placeholder:kind==='text'?'Start typing your story...':undefined,onChange:e=>change('text',e.target.value)}))),
      kind==='text' && h('div',{className:'ase-font-choices','aria-label':'Typeface'},
        Object.keys(fonts).map(font=>btn(font,()=>change('font',font),{key:font,'aria-pressed':(value.font||'Classic')===font,style:{fontFamily:fonts[font]}}))),
      kind==='text' && h('div',{className:'ase-color-field'},
        h('span',null,'Text color'),
        h('div',{className:'ase-color-choices'},colors.map(([label,color])=>btn((value.color||'#ffffff').toLowerCase()===color?'✓':'',()=>change('color',color),{key:color,className:'ase-color-swatch',style:{'--ase-swatch':color},'aria-label':label+' text color','aria-pressed':(value.color||'#ffffff').toLowerCase()===color})),
          h('label',{className:'ase-custom-color',title:'Custom text color','aria-label':'Custom text color'},h('span',{'aria-hidden':true},'+'),h('input',{type:'color','aria-label':'Custom text color',value:value.color||'#ffffff',onChange:e=>change('color',e.target.value)})))),
      kind==='text' && h('details',{className:'ase-advanced-text'},
        h('summary',null,'More text options'),
        h('div',{className:'ase-text-options'},
          h('label',null,'Alignment',h('select',{value:value.align||'center',onChange:e=>change('align',e.target.value)},['left','center','right'].map(dir=>h('option',{key:dir,value:dir},title(dir))))),
          h('label',null,'Background',h('input',{type:'color',value:value.textBackground||'#101716',onChange:e=>change('textBackground',e.target.value)})),
          value.textBackground&&btn('No background',()=>change('textBackground',undefined)),
          h('label',null,'Letter spacing',h('input',{type:'range',min:0,max:8,value:value.spacing||0,onChange:e=>change('spacing',Number(e.target.value))})),
          ...['outline','shadow','entrance'].map(key=>h('label',{key,className:'ase-check'},h('input',{type:'checkbox',checked:!!value[key],onChange:e=>change(key,e.target.checked)}),title(key))))),
      optionsKinds.includes(kind) && value.options.map((o,i)=>h('label',{key:i},'Option '+(i+1),h('input',{value:o,maxLength:80,onChange:e=>change('options',value.options.map((x,index)=>index===i?e.target.value:x))}))),
      kind==='quiz' && h('label',null,'Correct answer',h('select',{value:value.correct??0,onChange:e=>change('correct',Number(e.target.value))},h('option',{value:0},'Option 1'),h('option',{value:1},'Option 2'))),
      kind==='countdown' && h('label',null,'Ends at',h('input',{type:'datetime-local',value:value.endInput||'',onChange:e=>change('endInput',e.target.value)})),
      kind==='link' && h('label',null,'Web address',h('input',{type:'url',maxLength:600,value:value.url||'',onChange:e=>change('url',e.target.value)})),
      err&&h('p',{role:'alert'},err),
      h('div',{className:'ase-row'},btn('Cancel',onClose),h('button',{type:'submit',className:'ase-primary'},input.id?'Save changes':'Add to story'))
    );
  }

  function Editor({onClose,onCreated,publish,account,Music,withMusic}) {
    const [history,setHistory]=useState(()=>editHistory(initial()));
    const [panel,setPanel]=useState(''), [selected,select]=useState(null), [item,setItem]=useState(null);
    const [files,setFiles]=useState({}), [urls,setUrls]=useState({});
    const [circles,setCircles]=useState([]), [groupChoices,setGroupChoices]=useState([]);
    useEffect(()=>{
      let live=true;
      api('/api/circles').then(data=>{if(live)setCircles(data.items.filter(c=>c.canPost));}).catch(()=>{});
      api('/api/conversations').then(data=>{if(live)setGroupChoices((data.items||[]).filter(g=>g.isGroup));}).catch(()=>{});
      return ()=>{live=false;};
    },[]);
    const [caption,setCaption]=useState(''), [music,setMusic]=useState(null), [audience,setAudience]=useState('default');
    const [busy,setBusy]=useState(false), [notice,setNotice]=useState(''), [draft,setDraft]=useState(null), [drawColor,setDrawColor]=useState('#16c784');
    const [brush,setBrush]=useState('Brush'), [thickness,setThickness]=useState(4), [savingImage,setSavingImage]=useState(false);
    const [temp,setTemp]=useState(null), [preview,setPreview]=useState(false);
    const drag=useRef(null), pending=useRef(false), frame=useRef(null), mediaInput=useRef(null), editor=useRef(null);
    useEffect(()=>{ if(preview) editor.current?.querySelector('.ase-preview-edit')?.focus({preventScroll:true}); },[preview]);
    const savedSnapshot=useRef(null);
    const scene=history.now, active=scene.layers.find(l=>l.id===selected);
    const change=(fn)=>setHistory(prev=>editScene(prev,fn));
    function step(redo){
      select(null);
      setHistory(h=>stepScene(h,redo));
    }
    useEffect(()=>{
      const focused=document.activeElement;
      const root=document.getElementById('root');
      const wasInert=root?.inert;
      if(root)root.inert=true;
      document.documentElement.classList.add('alix-story-viewing');
      window.dispatchEvent(new CustomEvent('alix-feed-video', {detail:'story-editor'}));
      editor.current?.focus({preventScroll:true});
      return()=>{
        if(root)root.inert=wasInert;
        document.documentElement.classList.remove('alix-story-viewing');
        if(focused?.isConnected)focused.focus({preventScroll:true});
      };
    },[]);
    useEffect(()=>{
      if(!account)return;
      let alive=true;
      draftOp('get',account).then(value=>{if(alive)setDraft(value);}).catch(()=>{});
      return()=>{alive=false;};
    },[account]);
    useEffect(()=>{const next=Object.fromEntries(Object.entries(files).map(([id,file])=>[id,URL.createObjectURL(file)]));setUrls(next);return()=>Object.values(next).forEach(url=>URL.revokeObjectURL(url));},[files]);
    function add(value){
      if(scene.layers.length>=30){setNotice('You can add up to 30 elements.');return;}
      const layer={id:uid(),x:.5,y:.42 + (scene.layers.length % 5) * .10,scale:1,rotation:0,...value};
      change(s=>({...s,layers:[...s.layers,layer]}));select(layer.id);setItem(null);setPanel('');
    }
    function fileSticker(file){
      if(!imageTypes.includes(file.type)||file.size>10*1024*1024){setNotice('Use a PNG, WebP, JPEG or GIF under 10 MB.');return;}
      const key=uid();
      setFiles(values=>({...values,[key]:file}));
      add({kind:'image',fileKey:key});
    }
    function pick(value){
      if(interactions.includes(value.kind)||value.kind==='text'){
        setItem({...value,...(optionsKinds.includes(value.kind)?{options:['','']}:null)});setPanel('item');
      }else add(value);
    }
    function update(patch){
      if(active)change(s=>({...s,layers:s.layers.map(l=>l.id===active.id?{...l,...patch}:l)}));
    }
    function layerAction(action){
      if(!active)return;
      if(action==='Show'||action==='Hide'){update({hidden:action==='Hide'});return;}
      if(action==='Duplicate'){add({...active,id:uid(),x:clamp(active.x+.05),y:clamp(active.y+.05)});return;}
      if(action==='Edit'){
        setItem({...active,...(active.endsAt?{endInput:new Date(active.endsAt-new Date(active.endsAt).getTimezoneOffset()*60000).toISOString().slice(0,16)}:{})});
        setPanel('item');return;
      }
      change(s=>{
        const layers=s.layers.slice(), index=layers.findIndex(l=>l.id===selected);
        layers.splice(index,1);
        if(action!=='Delete')layers.splice(Math.max(0, index+(action==='Forward'?1:-1)),0,active);
        return {...s,layers};
      });
      if(action==='Delete')select(null);
    }
    const position=(e)=>{
      const rect=frame.current.querySelector('.ase-scene').getBoundingClientRect();
      return [clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height)];
    };
    function start(e,layer){
      if(preview||panel==='draw')return;
      if(!e){select(layer.id);setPanel('');return;}
      e.stopPropagation();
      const [x,y]=position(e);
      e.currentTarget.closest(".ase-canvas").setPointerCapture(e.pointerId);
      drag.current={type:'move',layer,x,y};
    }
    function startDraw(e){
      if(panel!=='draw'||preview)return;
      if(brush==='Eraser'){
        const [x,y]=position(e);
        const hit=scene.layers.findLast(l=>l.kind==='draw' && l.points.some(([px,py])=>Math.hypot(px-x,py-y)<.035));
        if(hit)change(s=>({...s,layers:s.layers.filter(l=>l.id!==hit.id)}));
        return;
      }
      e.currentTarget.closest(".ase-canvas").setPointerCapture(e.pointerId);
      const layer={id:uid(),kind:'draw',color:drawColor,brush,thickness:brush==='Pencil'?Math.min(thickness,3):thickness,points:[position(e)],x:.5,y:.5,scale:1,rotation:0};
      drag.current={type:'draw',layer};
      setTemp(layer);
    }
    function move(e){
      const info=drag.current;
      if(!info)return;
      const [x,y]=position(e);
      if(info.type==='draw'){
        if(info.layer.points.length<160)info.layer={...info.layer,points:[...info.layer.points,[x,y]]};
        setTemp(info.layer);
      }else{
        info.next={...info.layer,x:clamp(info.layer.x+x-info.x),y:clamp(info.layer.y+y-info.y)};
        setTemp(info.next);
      }
    }
    function end(cancel=false){
      const info=drag.current;drag.current=null;setTemp(null);
      if(!info||cancel)return;
      if(info.type==='draw'&&info.layer.points.length>1&&scene.layers.length<30)change(s=>({...s,layers:[...s.layers,info.layer]}));
      if(info.type==='move'){select(info.layer.id);setPanel('');}
      if(info.type==='move'&&info.next)change(s=>({...s,layers:s.layers.map(l=>l.id===info.layer.id?info.next:l)}));
    }
    function chooseMedia(e){
      const file=e.target.files[0];if(!file)return;
      const fileKey=uid();
      setFiles(values=>({...values,[fileKey]:file}));
      change(s=>({...s,media:{fit:'cover',rotation:0,zoom:1,x:.5,y:.5,fileKey}}));
    }
    function restore(){
      setHistory({past:[],future:[],now:draft.scene});setFiles(draft.files||{});
      savedSnapshot.current=draft;setCaption(draft.caption);setMusic(draft.music);setAudience(draft.audience);setDraft(null);setNotice('Draft restored.');
    }
    async function save(){
      if(!account)return;
      try { await draftOp('put',account,{scene,files,caption,music,audience});savedSnapshot.current={scene,caption,music,audience};setNotice('Draft saved on this device.'); }
      catch{setNotice('Could not save this draft on this device.');}
    }
    async function upload(file){
      const form=new FormData();form.set('file',file);form.set('purpose','story');
      return (await api('/api/media/upload',{method:'POST',raw:form})).media.id;
    }
    function blankFile(){
      const canvas=document.createElement('canvas');canvas.width=9;canvas.height=16;
      canvas.getContext('2d').fillStyle=scene.background;
      canvas.getContext('2d').fillRect(0,0,9,16);
      return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],'story.png',{type:'image/png'})):reject(Error('Could not create background'))));
    }
    async function share(){
      if(pending.current)return;
      pending.current=true;setBusy(true);setNotice('');
      try{
        const circleId=audience.startsWith('circle:')?audience.slice(7):undefined;
        const groupId=audience.startsWith('group:')?audience.slice(6):undefined;
        if(circleId && !circles.some(c=>c.id===circleId))throw Error('Choose an available circle.');
        if(groupId && !groupChoices.some(g=>g.id===groupId))throw Error('Choose an available group.');
        const {fileKey,...mediaTransform}=scene.media||{};
        const mediaId=await upload(files[fileKey]||await blankFile());
        const layers=[];
        for(const {fileKey,token,...layer} of scene.layers){
          if(fileKey)layer.mediaId=await upload(files[fileKey]);
          layers.push(layer);
        }
        await publish({mediaId,caption:withMusic(caption,music)||undefined,circleId,groupId,audience:(circleId||groupId)?'private':audience,overlay:{scene:{...scene,layers,media:scene.media?mediaTransform:null}}});
        if(account)await draftOp('delete',account).catch(()=>{});
        onCreated();
      }catch(error){setNotice(error.message||'Could not publish. Try again.');}
      finally{pending.current=false;setBusy(false);}
    }
    const sourceScene={...scene,layers:scene.layers.filter(l=>temp?.id!==l.id).map(l=>({...l,previewUrl:urls[l.fileKey]}))};
    const displayTemp=temp&&{...temp,previewUrl:urls[temp.fileKey]};
    const selectedTrack=musicCatalog.find(track=>track.id===music);
    const clip=files[scene.media?.fileKey], clipUrl=urls[scene.media?.fileKey];
    const media=clipUrl&&(clip?.type.startsWith('video/')?h('video',{src:clipUrl,autoPlay:true,muted:true,loop:true,playsInline:true}):h('img',{src:clipUrl,alt:'Story preview',draggable:false}));
    function closeEditor(action = onClose) {
      const saved=savedSnapshot.current;
      const hasEdits=!!(scene.media||scene.layers.length||scene.background!==initial().background||caption||music||audience!=='default');
      if(!hasEdits||(saved&&saved.scene===scene&&saved.caption===caption&&saved.music===music&&saved.audience===audience)||confirm('Discard changes to this story?'))action();
    }
    async function downloadImage() {
      if(savingImage)return;
      setSavingImage(true);
      try {
        const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
        canvas.width=720;canvas.height=1280;
        const w=canvas.width,h=canvas.height;
        ctx.fillStyle=scene.background;ctx.fillRect(0,0,w,h);
        async function loadImage(url) { const img=new Image();img.src=url;await img.decode();return img; }
        if(scene.media && clipUrl){
          const img=await loadImage(clipUrl), m=scene.media, turn=m.rotation%180!==0;
          const fw=turn?h:w, fh=turn?w:h, r=frameImage(img.naturalWidth,img.naturalHeight,fw,fh,m.fit,m.x,m.y);
          ctx.save();ctx.translate(w/2,h/2);ctx.rotate(m.rotation*Math.PI/180);ctx.scale(m.zoom,m.zoom);
          ctx.filter=filterCss(m.filter);ctx.drawImage(img,r.x-fw/2,r.y-fh/2,r.width,r.height);ctx.restore();
        }
        for(const layer of scene.layers) {
          if(layer.hidden)continue;
          ctx.save();ctx.translate(layer.x*w,layer.y*h);ctx.rotate(layer.rotation*Math.PI/180);ctx.scale(layer.scale,layer.scale);
          if(layer.kind==='draw'){
            ctx.strokeStyle=layer.color;ctx.lineWidth=(layer.thickness||3)*2;ctx.lineCap=ctx.lineJoin='round';
            ctx.globalAlpha=layer.brush==='Highlighter'?.42:1;
            if(layer.brush==='Neon'){ctx.shadowColor=layer.color;ctx.shadowBlur=12;}
            ctx.beginPath();layer.points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo']((x-.5)*w,(y-.5)*h));ctx.stroke();
          } else if(layer.kind==='image' && urls[layer.fileKey]){
            const img=await loadImage(urls[layer.fileKey]), r=frameImage(img.naturalWidth,img.naturalHeight,216,216,'contain');
            ctx.drawImage(img,r.x-108,r.y-108,r.width,r.height);
          } else {
            const size=layer.kind==='emoji'?86:36, style=textStyle(layer);
            const label=layer.kind==='location'?'📍 '+layer.text:layer.kind==='mention'?'@'+layer.text:layer.kind==='hashtag'?'#'+layer.text:layer.text||'';
            ctx.textAlign=layer.align||'center';ctx.textBaseline='middle';ctx.font=style.fontWeight+' '+size+'px '+style.fontFamily;
            const lines=[];let line='';
            for(const word of label.split(/\s+/)){
              if(line&&ctx.measureText(line+' '+word).width>w*.78){lines.push(line);line=word;}
              else line+=(line?' ':'')+word;
            }
            if(line)lines.push(line);
            if(layer.textBackground){ctx.fillStyle=layer.textBackground;ctx.fillRect(-w*.41,-(lines.length*size+14)/2,w*.82,lines.length*size+14);}
            ctx.fillStyle=layer.color||'#fff';
            if(layer.shadow||layer.font==='Neon'){ctx.shadowColor=layer.font==='Neon'?ctx.fillStyle:'#000';ctx.shadowBlur=9;}
            lines.forEach((text,i)=>{const dx=layer.align==='left'?-w*.39:layer.align==='right'?w*.39:0,y=(i-(lines.length-1)/2)*size;if(layer.outline){ctx.strokeStyle='#101716';ctx.lineWidth=3;ctx.strokeText(text,dx,y,w*.78);}ctx.fillText(text,dx,y,w*.78);});
          }
          ctx.restore();
        }
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw Error();
        const href=URL.createObjectURL(blob), link=document.createElement('a');
        link.href=href;link.download='alix-story.png';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
        setNotice('Story image downloaded.');
      }catch{setNotice('Could not download this story image.');}finally{setSavingImage(false);}
    }
    const slider=(label,value,min,max,step,change)=>h('label',{key:label},label,h('input',{type:'range',min,max,step,value,onChange:e=>change(Number(e.target.value))}));
    const editMedia = (patch)=>change(s=>({...s,media:{...s.media,...patch}}));
    return h('section',{ref:editor,tabIndex:-1,className:'ase-editor','data-panel':panel||undefined,role:'dialog','aria-modal':'true','aria-label':'Story editor',onKeyDown:e=>{if(e.key==='Escape'&&!busy){if(preview){setPreview(false);}else if(panel){setPanel('');setItem(null);}else closeEditor();}}},
      h('header',{className:'ase-desktop-heading'},h('h1',null,'Story studio'),h('p',null,'Create a moment to share.')),
      h('div',{className:'ase-workspace'},
        h('div',{className:'ase-frame',ref:frame},
          h('div',{className:'ase-canvas',onPointerDown:startDraw,onPointerMove:move,onPointerUp:()=>end(),onPointerCancel:()=>end(true)},
            h(Scene,{scene:sourceScene,media,preview:true,displayOnly:preview,selected:preview?null:selected,onDown:preview?null:start,temporary:preview?null:displayTemp}),
            !preview&&!scene.media&&!scene.layers.length&&!temp&&scene.background===initial().background&&!caption&&!music&&
              h('div',{className:'ase-empty-hint',role:'note'},
                h('span',{className:'ase-empty-wave','aria-hidden':true},'👋'),
                h('span',{className:'ase-empty-text'},'Your post goes here'),
                btn('⊕  Tap to add photos or video',()=>mediaInput.current?.click(),{className:'ase-empty-add',disabled:busy,onPointerDown:e=>e.stopPropagation()}))),
          !preview&&selectedTrack&&btn(h(React.Fragment,null,
            chromeIcon('music'),h('span',null,h('strong',null,selectedTrack.title),h('small',null,selectedTrack.artist))),
            ()=>setPanel(panel==='music'?'':'music'),{className:'ase-track-card',disabled:busy}),
          !preview&&h('aside',{className:'ase-side-tools','aria-label':'Canvas tools'},
            btn(h(React.Fragment,null,chromeIcon('preview'),h('span',null,'Preview')),()=>setPreview(true),{className:'ase-tool ase-preview-toggle','aria-label':'Preview story',title:'Preview story',disabled:busy}),
            tool('Crop',()=>setPanel(panel==='crop'?'':'crop'),{'aria-pressed':panel==='crop',disabled:!scene.media||busy}),
            tool('More',()=>setPanel(panel==='details'?'':'details'),{'aria-pressed':panel==='details',disabled:busy})
          ),
          !preview&&clip&&(panel==='effects'||!panel&&!active)&&h('div',{className:'ase-filters','aria-label':'Media filters'},Object.keys(filters).map(name=>btn(h(React.Fragment,null,
            h('span',{className:'ase-filter-swatch',style:{filter:filterCss(name)}},
              clip.type.startsWith('image/')?h('img',{src:clipUrl,alt:''}):'▷'),h('span',null,name)),()=>editMedia({filter:name}),{key:name,'aria-pressed':(scene.media.filter||'Normal')===name})))
        ),
          h('aside',{className:'ase-tools','aria-label':'Editing tools','data-preview':preview},
            btn(h(React.Fragment,null,chromeIcon('close'),h('span',null,'Close')),()=>closeEditor(),{className:'ase-tool','aria-label':'Close',disabled:busy}),
            !preview&&tool('Media',()=>mediaInput.current.click(),{'aria-pressed':!panel&&!scene.media&&!scene.layers.length,disabled:busy}),
            !preview&&tool('Text',()=>pick({kind:'text'}),{'aria-pressed':panel==='item' && item?.kind==='text',disabled:busy}),
            !preview&&tool('Stickers',()=>setPanel(panel==='picker'?'':'picker'),{'aria-pressed':panel==='picker',disabled:busy}),
            !preview&&tool('Effects',()=>setPanel(panel==='effects'?'':'effects'),{disabled:!clip||busy,'aria-pressed':panel==='effects'}),
            !preview&&tool('Draw',()=>setPanel(panel==='draw'?'':'draw'),{'aria-pressed':panel==='draw',disabled:busy}),
            !preview&&tool('Music',()=>setPanel(panel==='music'?'':'music'),{disabled:busy,'aria-pressed':panel==='music'}),
            !preview&&!clip?.type.startsWith('video/')&&tool('Download image',downloadImage,{disabled:busy||savingImage,'aria-busy':savingImage}),
            preview&&btn('Back to editing',()=>setPreview(false),{className:'ase-preview-edit',disabled:busy})
          )
      ),
      h('input',{type:'file',ref:mediaInput,hidden:true,accept:'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime',onChange:chooseMedia}),
      !preview&&!busy&&h('div',{className:'ase-panels'},
        panel==='picker'&&h(Picker,{onPick:pick,onUpload:fileSticker,allowInteractive:true}),
        panel==='item'&&item&&h(LayerSheet,{key:item.id||item.kind,input:item,onDraftChange:setItem,onSave:next=>{
          if(!item.id)return add(next);
          update(next);setItem(null);setPanel('');
        },onClose:()=>{setItem(null);setPanel('');}}),
        panel==='draw'&&h('div',{className:'ase-sheet'},h('div',{className:'ase-row ase-wrap'},brushTypes.map(name=>btn(name,()=>setBrush(name),{key:name,'aria-pressed':name===brush}))),
          h('label',null,'Brush color',h('input',{type:'color',value:drawColor,onChange:e=>setDrawColor(e.target.value)})),
          slider('Thickness',thickness,1,18,1,setThickness)),
        panel==='music'&&h(Music,{value:music,onChange:setMusic,variant:'story'}),
        panel==='crop'&&scene.media&&h('div',{className:'ase-sheet'},
          h('div',{className:'ase-row'},btn('Rotate media',()=>editMedia({rotation:(scene.media.rotation+90)%360})),btn(scene.media.fit==='cover'?'Fit whole image':'Fill canvas',()=>editMedia({fit:scene.media.fit==='cover'?'contain':'cover'})),btn('Reset crop',()=>editMedia({fit:'cover',rotation:0,zoom:1,x:.5,y:.5})),btn('Remove media',()=>change(s=>({...s,media:null})))),
          slider('Zoom',scene.media.zoom,1,3,.05,zoom=>editMedia({zoom})),slider('Horizontal crop',scene.media.x,0,1,.02,x=>editMedia({x})),slider('Vertical crop',scene.media.y,0,1,.02,y=>editMedia({y}))),
        panel==='details'&&h('div',{className:'ase-sheet'},
          h('label',null,'Background color',h('input',{type:'color',value:scene.background,onChange:e=>change(s=>({...s,background:e.target.value}))})),
          h('label',null,'Caption',h('input',{value:caption,maxLength:200,onChange:e=>setCaption(e.target.value)})),
          h(Music,{value:music,onChange:setMusic}),music&&btn('Remove music',()=>setMusic(null))),
        !panel&&active&&h('div',{className:'ase-sheet','aria-label':'Selected element'},
          h('div',{className:'ase-row ase-wrap'},h('strong',null,layerName(active)),...[...(active.kind==='text'||interactions.includes(active.kind)?['Edit']:[]),'Forward','Backward','Duplicate','Delete'].map(a=>btn(a,()=>layerAction(a),{key:a}))),
          h('div',{className:'ase-sliders'},slider('Size',active.scale,.25,4,.05,scale=>update({scale})),slider('Rotation',active.rotation,-180,180,1,rotation=>update({rotation})),
          slider('Horizontal position',active.x,0,1,.02,x=>update({x})),slider('Vertical position',active.y,0,1,.02,y=>update({y}))))
      ),
      notice&&h('p',{className:'ase-notice',role:'status'},notice),
      h('footer',{className:'ase-editor-footer'},
        !preview&&h('div',{className:'ase-row ase-history'},btn(chromeLabel('undo','Undo'),()=>step(false),{disabled:busy||!history.past.length}),btn(chromeLabel('redo','Redo'),()=>step(true),{disabled:busy||!history.future.length}),btn(chromeLabel('save','Save draft'),save,{disabled:busy||!account}),draft&&btn('Restore draft',restore,{disabled:busy})),
        h('div',{className:'ase-row'},
          h('label',{className:'ase-audience'},chromeIcon('audience'),h('span',null,'Audience:'),h('select',{'aria-label':'Audience',value:audience,disabled:busy,onChange:e=>setAudience(e.target.value)},h('option',{value:'default'},'Usual audience'),h('option',{value:'followers'},'Followers'),h('option',{value:'private'},'Only me'),...circles.map(c=>h('option',{key:'circle:'+c.id,value:'circle:'+c.id},'Circle · '+c.name)),...groupChoices.map(g=>h('option',{key:'group:'+g.id,value:'group:'+g.id},'Group · '+(g.title||'Group'))),audience.startsWith('circle:')&&!circles.some(c=>'circle:'+c.id===audience)&&h('option',{value:audience},'Check circle'),audience.startsWith('group:')&&!groupChoices.some(g=>'group:'+g.id===audience)&&h('option',{value:audience},'Check group'))),
          btn(chromeLabel('share',busy?'Publishing…':'Share story'),share,{className:'ase-primary ase-share',disabled:busy}))
      ,
        h('nav',{className:'ase-mode-nav','aria-label':'Creation mode'},
          btn('Post',()=>closeEditor(()=>location.assign('/create-studio?format=post')),{disabled:busy}),
          h('span',{'aria-current':'page'},'Story'),
          btn('Reels',()=>closeEditor(()=>location.assign('/create-studio?format=reel')),{disabled:busy})
        )
      )
    );
  }

  function ResponseSheet({storyId,layer,owner,onClose}) {
    const [data,setData]=useState(null), [answer,setAnswer]=useState(''), [error,setError]=useState(''), [busy,setBusy]=useState(false);
    const path='/api/stories/'+encodeURIComponent(storyId)+'/responses/'+encodeURIComponent(layer.id);
    useEffect(()=>{
      let active=true;
      api(path).then(res=>{if(active)setData(res);}).catch(err=>{if(active)setError(err.message);});
      return()=>{active=false;};
    },[path]);
    async function respond(value){
      if(busy||!value.trim())return;
      setBusy(true);setError('');
      try{setData(await api(path,{method:'POST',body:{answer:value}}));}
      catch(e){setError(e.message);}
      finally{setBusy(false);}
    }
    const voted=data?.mine!=null;
    return h('section',{className:'ase-response',role:'dialog','aria-label':title(layer.kind)},
      h('div',{className:'ase-row'},h('strong',null,layer.text),btn('Close',onClose)),
      error&&h('p',{role:'alert'},error),
      !data&&!error&&h('p',{role:'status'},'Loading…'),
      data&&layer.kind==='question'&&(owner?h('ul',null,data.answers.map((a,i)=>h('li',{key:i},a))):voted?h('p',null,'Response sent'):h('form',{onSubmit:e=>{e.preventDefault();respond(answer);}},h('input',{value:answer,maxLength:200,placeholder:'Your answer',onChange:e=>setAnswer(e.target.value)}),h('button',{disabled:busy||!answer.trim()},'Send answer'))),
      data&&layer.kind==='slider'&&(owner||voted
        ? h('p',null,data.count?Math.round(data.average)+' / 100 average · '+data.count+' responses':'No responses yet')
        : h('form',{onSubmit:e=>{e.preventDefault();respond(answer||'50');}},h('input',{type:'range',min:0,max:100,value:answer||'50','aria-label':'Your rating',onChange:e=>setAnswer(e.target.value)}),h('output',null,answer||'50'),h('button',{disabled:busy},'Send rating'))),
      data&&optionsKinds.includes(layer.kind)&&layer.options.map((option,i)=>btn(option+(voted||owner?' · '+data.votes[i]:'')+(data.correct===i?' ✓':''),()=>respond(String(i)),{key:i,disabled:busy||voted||owner,'aria-pressed':data.mine===String(i)}))
    );
  }

  function ReplyExtras({send,onOpen,busy}) {
    const [open,setOpen]=useState(false);
    async function finish(result) {
      if (await result) { setOpen(false); onOpen(false); }
    }
    return h('div',{className:'ase-replies'},
      h('div',{className:'ase-reaction-heading'},h('p',{className:'ase-reaction-title'},'Quick reactions'),
        btn('⋯',()=>{setOpen(!open);onOpen(!open);},{className:'ase-more-reactions',disabled:busy,'aria-label':'More reactions','aria-expanded':open})),
      h('div',{className:'ase-row ase-reaction-row'},['❤️','😂','😮','😢','🙏','🔥','👏','😍'].map(ch=>btn(ch,event=>{rememberReaction(ch);return send(ch,true,undefined,ch,event);},{key:ch,disabled:busy,'aria-label':'React '+ch}))),
      open&&h('div',{className:'ase-reaction-picker'},h(Picker,{
        onPick:(item,event)=>finish(send(item.token?'[[alix-sticker:'+item.token+']]':item.text,true,undefined,item.text.split(' ')[0],event)),
        onUpload:file=>finish(send('',true,file))
      }))
    );
  }
  function VoiceReply({disabled,send,onOpen}) {
    const [state,setState]=useState('idle'), [error,setError]=useState(''), [clip,setClip]=useState(null);
    const recorder=useRef(null), request=useRef(null), timer=useRef(null), alive=useRef(true);
    useEffect(()=>{alive.current=true;return()=>{
      alive.current=false;
      clearTimeout(timer.current);
      const current=recorder.current;
      if(current){current.onstop=null;if(current.state==='recording')current.stop();current.stream.getTracks().forEach(track=>track.stop());}
    };},[]);
    useEffect(()=>()=>{if(clip?.url)URL.revokeObjectURL(clip.url);},[clip]);
    if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder)return null;
    async function start(){
      if(request.current)return;
      request.current=true;setError('');setState('opening');onOpen(true);
      let stream;
      try{
        const types=['audio/webm;codecs=opus','audio/mp4'];
        const mime=types.find(type=>MediaRecorder.isTypeSupported(type));
        if(!mime)throw Error('Voice recording is unavailable in this browser.');
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(!alive.current){stream.getTracks().forEach(track=>track.stop());return;}
        const rec=new MediaRecorder(stream,{mimeType:mime});
        const chunks=[];
        recorder.current=rec;
        rec.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
        rec.onstop=()=>{
          clearTimeout(timer.current);stream.getTracks().forEach(track=>track.stop());
          recorder.current=null;
          if(!alive.current)return;
          const type=mime.split(';')[0], blob=new File(chunks,type==='audio/mp4'?'voice.m4a':'voice.webm',{type});
          if(!blob.size){setError('No audio captured. Try again.');setState('idle');onOpen(false);return;}
          setClip({file:blob,url:URL.createObjectURL(blob)});setState('ready');
        };
        rec.start();setState('recording');
        timer.current=setTimeout(()=>{if(rec.state==='recording')rec.stop();},60000);
      }catch(e){stream?.getTracks().forEach(track=>track.stop());if(alive.current){setError(e.name==='NotAllowedError'?'Allow microphone access to record a reply.':e.message);setState('idle');onOpen(false);}}
      finally{request.current=false;}
    }
    function discard(){setClip(null);setState('idle');onOpen(false);}
    return h('div',{className:'ase-voice'},
      state==='ready'&&h('div',{className:'ase-voice-preview'},h('audio',{src:clip.url,controls:true}),btn('Discard',discard,{disabled}),btn('Send voice',async()=>{if(await send(clip.file))discard();},{disabled})),
      error&&h('p',{role:'status',className:'ase-voice-error'},error),
      state!=='ready'&&btn(state==='recording'?'Stop':state==='opening'?'…':chromeIcon('mic'),state==='recording'?()=>recorder.current?.stop():start,{disabled:disabled||state==='opening','aria-label':state==='recording'?'Stop recording':'Record voice reply',className:'alix-story-bottom-action'})
    );
  }
  return {Editor,Scene,ResponseSheet,ReplyExtras,VoiceReply};
}
