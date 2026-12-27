'use strict';
const osDefaults={glassButtons:true,island:false,suggestions:false,sound:false,sources:false,expanded:false,vinyl:false,coverGlow:true,parallax:false,tint:false,refraction:28,reflection:55,customGlass:false,spring:false};
const osPrefs={...osDefaults,...osRead('looks',{})};
const spaces=['Personal','Study','Work','Gaming'];
const spaceKeys=['layout','positions','stacks','links','width','spacing','columns','scale','wallpaper','palette','autoPalette','finish','colorMode','locked','sunMode','gradients','labels','showFilter','showAdd'];
function daylight(){
  const date=new Date(),{latitude,longitude}=state.weatherLocation;
  const n=(date-Date.UTC(date.getUTCFullYear(),0,0))/86400000;
  const rad=Math.PI/180;
  const declination=-23.44*Math.cos((360/365)*(n+10)*rad)*rad;
  const b=(n-81)*360/364*rad;
  const correction=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);
  const angle=((date.getUTCHours()+date.getUTCMinutes()/60-12)*15+longitude+correction/4)*rad;
  return Math.sin(latitude*rad)*Math.sin(declination)+Math.cos(latitude*rad)*Math.cos(declination)*Math.cos(angle)>-.01454;
}
function applyLooks(){
  const html=document.documentElement;
  html.classList.toggle('glass-buttons',!!osPrefs.glassButtons);
  html.classList.toggle('os-tint',osPrefs.tint);
  html.classList.toggle('os-spring',osPrefs.spring && state.motion);
  html.classList.toggle('os-glass',osPrefs.customGlass);
  $('bend-map').setAttribute('scale',Number(osPrefs.refraction)*.65);
  html.style.setProperty('--lens',Math.max(2,osPrefs.refraction*.55)+'px');
  html.style.setProperty('--glint',osPrefs.reflection/100);
  html.classList.toggle('no-cover-glow',!osPrefs.coverGlow);
  html.classList.toggle('vinyl',osPrefs.vinyl);
  document.dispatchEvent(new Event('looks-changed'));
  $('island').hidden=!osPrefs.island;
  document.body.classList.toggle('island-on',osPrefs.island);
  if(!osPrefs.parallax||document.querySelector('dialog[open]')||!state.motion)document.querySelector('.wallpaper').style.transform='';
}
function minimal(on){
  osWrite('minimal',on);
  document.body.classList.toggle('quiet',on);
  $('minimal').hidden=!on;
  if(on)$('minimal').querySelector('input').focus();
}
let movieURL;
async function setMovie(file){
  const video=$('live-wall');
  try{
    if(file){
      if(!/video\/(webm|mp4)/.test(file.type)||file.size>104857600)throw Error('Choose a WebM or MP4 up to 100 MB.');
      const check=document.createElement('video'),url=URL.createObjectURL(file);
      try{await new Promise((ok,fail)=>{check.onloadedmetadata=ok;check.onerror=()=>fail(Error('Unsupported video codec.'));check.src=url;});}
      finally{URL.revokeObjectURL(url);}
      await wallpaperStore('put',file,'movie');
      osWrite('movie',true);osWrite('paused',false);
      save('wall',true);applyTheme();
    }
    const blob=osRead('movie',false)?await wallpaperStore('get',null,'movie'):null;
    if(movieURL)URL.revokeObjectURL(movieURL);
    video.hidden=!blob;
    $('movie-clear').hidden=$('movie-toggle').hidden=!blob;
    if(!blob){video.pause();video.removeAttribute('src');video.load();return;}
    if(file)notify('Live wallpaper saved.');
    video.src=movieURL=URL.createObjectURL(blob);
    video.muted=true;syncMovie();
  }catch(error){$('movie-info').textContent=error.message;notify(error.message);}
}
function syncMovie(){
  const video=$('live-wall'),paused=osRead('paused',false);
  $('movie-toggle').textContent=paused?'Resume':'Pause';
  if(paused||document.hidden||!state.wall||video.hidden)video.pause();
  else video.play().catch(()=>{$('movie-info').textContent='Playback blocked. Try a different video.';});
}
async function switchSpace(name){
  if(!spaces.includes(name))return;
  const current=osRead('space','Personal');
  if(current===name)return;
  const layouts=osRead('desks',{});
  layouts[current]=Object.fromEntries(spaceKeys.map(k=>[k,state[k]]));
  const starter={Study:[['hero','tasks','memo'],['calendar','wiki','goals']],Work:[['hero','apps','tasks'],['weather','calendar','zones']],Gaming:[['hero','music','apps'],['youtube','speedTest','deviceInfo']],Personal:defaults.layout};
  const next=layouts[name]||{layout:starter[name],positions:null,locked:false,stacks:{}};
  osWrite('desks',layouts);
  if(storage)await storage.set(next);else for(const [k,v] of Object.entries(next))await save(k,v);
  osWrite('space',name);location.reload();
}
function checkSetup(data){
  const bad=()=>{throw Error('Invalid or incompatible setup file.');};
  if(data?.version!==4||!data.settings||!data.local)bad();
  const check=s=>{
    if(!Array.isArray(s.layout)||s.layout.length!==2||!s.layout.every(Array.isArray))bad();
    const ids=s.layout.flat();
    if(!ids.length||new Set(ids).size!==ids.length||ids.some(k=>typeof k!=='string'||!Object.hasOwn(widgetDefs,k)))bad();
    if(!Array.isArray(s.links)||s.links.length>48||s.links.some(l=>!Array.isArray(l)||l.length!==2||typeof l[0]!=='string'||typeof l[1]!=='string'||!safeLink(l[1])))bad();
    if(!s.layout.every(l=>l.every(k=>typeof k==='string')))bad();
    if(s.positions)for(const [id,p] of Object.entries(s.positions)){
      if(!Object.hasOwn(widgetDefs,id)||![p.x,p.y,p.w,p.h??0].every(Number.isFinite)||p.x<0||p.x>1||p.y<0||p.y>50000||p.w<1||p.w>10000||(p.h||0)>10000)bad();
    }
    if(s.stacks && Object.values(s.stacks).some(v=>!['','A','B','C'].includes(v)))bad();
    for(const k of ['width','columns','spacing','scale'])if(k in s&&!/^\d{1,4}$/.test(s[k]))bad();
  };
  check(data.settings);
  for(const [key,value] of Object.entries(data.settings)){
    if(!Object.hasOwn(defaults,key))bad();
    const sample=defaults[key];
    if(sample!==null && (typeof value!==typeof sample || Array.isArray(sample)!==Array.isArray(value)))bad();
  }
  for(const p of data.settings.presets)check(p);
  for(const [name,d] of Object.entries(data.local.desks||{})){
    if(!spaces.includes(name)||Object.keys(d).some(k=>!spaceKeys.includes(k)))bad();
    check(d);
  }
  if(!spaces.includes(data.local.space)||!data.local.desks||!data.settings.stacks||!data.settings.presets.every(p=>typeof p.name==='string'))bad();
  if(!Array.isArray(data.local.goals)||data.local.goals.some(h=>typeof h.name!=='string'||!Array.isArray(h.days)))bad();
  if(!Array.isArray(data.settings.zones)||data.settings.zones.some(z=>typeof z!=='string'))bad();
  for(const timeZone of data.settings.zones)new Intl.DateTimeFormat('en',{timeZone});
  if(!data.local.looks || Object.keys(data.local.looks).some(k=>!Object.hasOwn(osDefaults,k)||typeof data.local.looks[k]!==typeof osDefaults[k]))bad();
  if(Object.keys(defaults).some(k=>!Object.hasOwn(data.settings,k)))bad();
  if(!data.settings.calendarEvents||Object.values(data.settings.calendarEvents).some(a=>!Array.isArray(a)||a.some(t=>typeof t!=='string')))bad();
  if(data.settings.tasks.some(task=>typeof task.title!=='string'||typeof task.done!=='boolean'))bad();
  if(data.settings.weatherLocation && (typeof data.settings.weatherLocation.label!=='string'||!Number.isFinite(data.settings.weatherLocation.latitude)||!Number.isFinite(data.settings.weatherLocation.longitude)))bad();
  if(data.settings.targetDate && typeof data.settings.targetDate.date!=='string')bad();
  for(const key of ['engine','palette'])if(!Object.hasOwn(key==='engine'?engines:palettes,data.settings[key]))bad();
  if(typeof data.local.memo!=='string')bad();
}
function exportSetup(){
  const settings=Object.fromEntries(Object.keys(defaults).map(k=>[k,state[k]]));
  settings.deviceRevision=0;
  const local={space:osRead('space','Personal'),desks:osRead('desks',{}),looks:osPrefs,goals:osRead('goals',[]),memo:osRead('memo','')};
  const link=element('a');link.download='impulse-setup.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify({version:4,settings,local},null,2)],{type:'application/json'}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
async function importSetup(file){
  if(!file)return;
  try{
    if(file.size>4000000)throw Error('Maximum setup size is 4 MB.');
    const data=JSON.parse(await file.text());
    checkSetup(data);
    if(!confirm('Replace current layouts, preferences, shortcuts and personal widgets? Only import a file you trust.'))return;
    data.settings.deviceRevision=state.deviceRevision;
    if(storage)await storage.set(data.settings);else for(const [key,value] of Object.entries(data.settings))await save(key,value);
    for(const key of ['space','desks','looks','goals','memo'])osWrite(key,data.local[key]);
    location.reload();
  }catch(err){notify(err.message);}
}
function stacked(){
  const list=$('stacks');list.replaceChildren();
  document.querySelectorAll('.stack-nav').forEach(n=>n.remove());
  for(const node of document.querySelectorAll('.stack-away,.stack-member'))node.classList.remove('stack-away','stack-member');
  state.layout.forEach((lane,index)=>{
    const groups={};
    for(const id of lane){
      if(['hero','music','youtube'].includes(id))continue;
      const choice=options({'':'Separate',A:'Stack A',B:'Stack B',C:'Stack C'},widgetDefs[id][0]);
      choice.value=state.stacks[id]||'';choice.disabled=state.locked;
      const row=element('label','setting-line',widgetDefs[id][0]+' · '+laneNames[index]);row.append(choice);list.append(row);
      choice.onchange=()=>{save('stacks',{...state.stacks,[id]:choice.value});stacked();};
      if(choice.value)(groups[choice.value]??=[]).push(id);
    }
    for(const [group,items] of Object.entries(groups)){
      if(items.length<2)continue;
      const key='stack-'+index+group;
      let selected=Math.max(0,items.indexOf(osRead(key,'')));
      const flip=delta=>{selected=(selected+delta+items.length)%items.length;osWrite(key,items[selected]);stacked();};
      items.forEach((id,i)=>{
        const node=document.querySelector(widgetDefs[id][2]);
        node.classList.add('stack-member');
        node.classList.toggle('stack-away',i!==selected);
        node.dataset.stackAnchor=items[0];
        const nav=element('div','stack-nav');
        nav.append(button('‹',()=>flip(-1)),element('small','',group+' · '+(i+1)+' / '+items.length),button('›',()=>flip(1)));
        node.append(nav);
        let start;
        node.ontouchstart=e=>{start=e.touches[0].clientX;};
        node.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(node.classList.contains('stack-member')&&Math.abs(dx)>65&&!e.target.closest('input,textarea'))flip(dx>0?-1:1);};
      });
    }
  });
  document.dispatchEvent(new Event('stack-flip'));
}
dashboardReady.then(async()=>{
  const api=osApi, quick=$('quick'), search=$('query'), pop=$('suggestions'), q=quick.querySelector('input');
  const space=()=>osRead('space','Personal');
  const optionsPage=page=>{openDialog('settings');showPage(page);document.querySelector('[data-page="'+page+'"]').focus();};
  function toggle(parent,label,value,handler){
    const row=element('label','settings-toggle',label);
    const input=element('input');input.type='checkbox';input.role='switch';input.checked=value;
    row.append(input);$(parent).append(row);
    input.onchange=async()=>{
      const next=input.checked;
      try{await handler(next);}catch(e){input.checked=!next;notify(e.message);}
    };
    return input;
  }
  for(const name of spaces){
    const btn=button(name,()=>switchSpace(name));
    btn.setAttribute('aria-pressed',String(name===space()));$('desk-list').append(btn);
  }
  $('desks').textContent=space()+' ⌄';$('desks').onclick=()=>optionsPage('desktop');
  if(osRead('minimal',false))minimal(true);
  $('minimal-btn').onclick=()=>{$('settings').close();minimal(true);};
  $('minimal').lastElementChild.onclick=()=>minimal(false);
  $('minimal').querySelector('form').onsubmit=e=>{e.preventDefault();visit(searchTarget(e.target.querySelector('input').value.trim()),state.searchTab);};
  $('export').onclick=exportSetup;
  $('import').onclick=()=>$('setup-file').click();
  $('setup-file').onchange=e=>{importSetup(e.target.files[0]);e.target.value='';};
  $('movie-btn').onclick=()=>$('movie').click();
  $('movie').onchange=e=>{if(e.target.files[0])setMovie(e.target.files[0]);e.target.value='';};
  $('movie-clear').onclick=async()=>{await wallpaperStore('delete',null,'movie');osWrite('movie',false);setMovie();};
  $('movie-toggle').onclick=()=>{osWrite('paused',!osRead('paused',false));syncMovie();};
  setMovie();
  document.addEventListener('visibilitychange',syncMovie);
  $('wall').addEventListener('change',syncMovie);
  toggle('button-look','Liquid Glass buttons on home page',osPrefs.glassButtons,value=>{osPrefs.glassButtons=value;osWrite('looks',osPrefs);applyLooks();});
  for(const [key,title] of Object.entries({coverGlow:'Cover gradient',sound:'Volume and mute controls',sources:'Playing tab switcher',expanded:'Expand button & visualizer',vinyl:'Spinning vinyl in expanded player'})){
    toggle('music-options',title,osPrefs[key],value=>{osPrefs[key]=value;osWrite('looks',osPrefs);applyLooks();});
  }
  toggle('os-access','Suggestions under web search',osPrefs.suggestions,value=>{osPrefs.suggestions=value;osWrite('looks',osPrefs);});
  for(const [k,title] of Object.entries({island:'Show activity island',parallax:'Wallpaper parallax',tint:'Tint shortcut icons',spring:'Spring animations',customGlass:'Custom glass settings'})){
    toggle(k==='island'?'os-access':'os-looks',title,osPrefs[k],value=>{osPrefs[k]=value;osWrite('looks',osPrefs);applyLooks();});
  }
  toggle('os-looks','Sunrise & sunset theme · uses weather city',state.sunMode,value=>{
    save('sunMode',value);applyAppearance();if(value&&!state.weatherLocation)notify('Choose a weather city first.');
  });
  for(const [key,text,max] of [['refraction','Refraction',60],['reflection','Reflection',100]]){
    const label=element('label','',text),output=element('output','',osPrefs[key]);
    label.append(output);
    const input=element('input');input.type='range';input.min=0;input.max=max;input.value=osPrefs[key];input.setAttribute('aria-label',text);
    input.oninput=()=>{output.value=osPrefs[key]=+input.value;osPrefs.customGlass=true;
      $('os-looks').querySelectorAll('input[type=checkbox]')[3].checked=true;
      osWrite('looks',osPrefs);applyLooks();};
    $('os-looks').append(label,input);
  }
  applyLooks();$('motion').addEventListener('change',applyLooks);stacked();document.addEventListener('widgets-changed',stacked);
  document.addEventListener('pointermove',e=>{
    if(!osPrefs.parallax||document.querySelector('dialog[open]')||!state.motion||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    document.querySelector('.wallpaper').style.transform='scale(1.06) translate('+((.5-e.clientX/innerWidth)*24)+'px,'+((.5-e.clientY/innerHeight)*24)+'px)';
  },{passive:true});
  const grants=new Set();
  let timerEnd=osRead('timer',0),downloads=[],notice='',noticeUntil=0;
  document.addEventListener('impulse-notice',event=>{
    notice=event.detail;noticeUntil=Date.now()+3200;tick();
  });
  function tick(){
    const time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    $('minimal').querySelector('time').textContent=time;
    const sec=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));
    const timer=timerEnd?(sec?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'Timer complete'):'';
    const music=$('music').hidden || $('transport').hidden?'':$('track-name').textContent;
    const transfer=downloads.length?'↓ '+downloads.length:'';
    const text=Date.now()<noticeUntil?notice:[timer,transfer,music?'♫ '+music:''].filter(Boolean).join(' · ')||time;
    $('activity').classList.toggle('playing',!!music&&!$('music').classList.contains('paused'));
    if($('activity').textContent!==text)$('activity').textContent=text;
    $('pulse-info').textContent=[timer,music,time].filter(Boolean).join('  ·  ');
    $('timer-stop').disabled=!timerEnd;
  }
  async function files(){
    const before=downloads.length;
    downloads=grants.has('downloads')?await api.downloads.search({state:'in_progress'}):[];
    if(grants.has('downloads')&&before>downloads.length){notice='Download activity updated';noticeUntil=Date.now()+3000;}
    $('transfers').replaceChildren(...downloads.map(d=>element('p','',d.filename.split(/[\\/]/).pop()+' · '+(d.totalBytes>0?Math.round(d.bytesReceived/d.totalBytes*100)+'%':'Downloading'))));tick();
  }
  $('activity').onclick=()=>{files();openDialog('pulse');};
  $('pulse-settings').onclick=()=>{$('pulse').close();optionsPage('desktop');};
  function timer(value){
    timerEnd=value;osWrite('timer',value);tick();
    storage?.set({timerEnd:value});
    if(api?.alarms){if(value)api.alarms.create('timer',{when:value});else api.alarms.clear('timer');}
  }
  $('timer-form').onsubmit=e=>{e.preventDefault();timer(Date.now()+60000*$('timer-form').querySelector('input').value);};
  $('timer-stop').onclick=()=>timer(0);
  tick();setInterval(tick,1000);
  setInterval(()=>{if(!document.hidden)files();},3500);
  setInterval(()=>{if(state.sunMode)applyAppearance();},60000);
  document.addEventListener('forecast-change',()=>{if(state.sunMode)applyAppearance();});
  window.addEventListener('storage',e=>{
    if(e.key==='impulse-os-movie')setMovie();
    if(e.key==='impulse-os-paused')syncMovie();
    if(e.key==='impulse-os-timer'){timerEnd=osRead('timer',0);tick();}
    if(e.key==='impulse-os-space')location.reload();
    if(e.key==='impulse-os-looks'){Object.assign(osPrefs,osRead('looks',{}));applyLooks();}
  });
  const commands=[
    ...spaces.map(name=>['Switch to '+name,()=>switchSpace(name)]),
    ['Minimal mode',()=>minimal(true)],['Edit widgets',()=>optionsPage('widgets')],
    ['Customize',()=>optionsPage('appearance')],['Wallpaper',()=>optionsPage('background')],
    ['Timer & downloads',()=>$('activity').click()],['Tools & permissions',()=>optionsPage('desktop')],
    ['Add shortcut',()=>openDialog('editor')],['Export setup',exportSetup]
  ];
  function closePop(){if(pop.matches(':popover-open'))pop.hidePopover();}
  function openCommands(){
    if(document.body.classList.contains('editing-grid'))return;
    closePop();q.value='';openDialog('quick');q.focus();results(q);
  }
  $('commands').onclick=openCommands;
  if(api?.tabs?.getCurrent){
    api.tabs.getCurrent().then(tab=>{
      api.runtime.onMessage.addListener((message,sender,respond)=>{
        if(tab?.id && message.palette===tab.id){openCommands();respond(true);}
      });
    });
  }
  $('command-launch').onclick=()=>{$('settings').close();openCommands();};
  if(location.hash==='#commands'){history.replaceState(null,'',location.pathname);openCommands();}
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){closePop();minimal(false);}
    if((e.ctrlKey||e.metaKey||e.altKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openCommands();}
  });
  let seq=0;
  async function results(input){
    const token=++seq,term=input.value.trim(),query=term.toLowerCase(),menu=input===q?quick.querySelector('.results'):pop;
    menu.replaceChildren();
    if(input===search){
      if(!osPrefs.suggestions||!term||document.activeElement!==search){closePop();return;}
      const r=search.closest('form').getBoundingClientRect();
      Object.assign(pop.style,{left:r.left+'px',top:(r.bottom+6)+'px',width:r.width+'px',maxHeight:Math.max(120,innerHeight-r.bottom-18)+'px'});
      if(!pop.matches(':popover-open'))pop.showPopover();
    }
    function add(text,type,fn){
      if(token!==seq)return;
      const b=button('',()=>{quick.close();closePop();fn();});
      b.append(element('span','',text),element('small','',type));menu.append(b);
    }
    if(input===q)for(const [text,fn] of commands)if(text.toLowerCase().includes(query))add(text,'Action',fn);
    if(!term)return;
    add(term,state.engine,()=>visit(searchTarget(term),state.searchTab));
    add(term,'Wikipedia',()=>{
      if(!state.layout.flat().includes('wiki')){
        if(state.locked){notify('Unlock your layout to add Wikipedia.');return;}
        placeWidget('wiki',1);
      }
      const group=state.stacks.wiki;
      if(group){osWrite('stack-'+state.layout.findIndex(a=>a.includes('wiki'))+group,'wiki');stacked();}
      $('wiki-query').value=term;$('wiki-search').requestSubmit();$('wiki').scrollIntoView({block:'center'});
    });
    for(const [text,url] of state.links.filter(l=>l.join(' ').toLowerCase().includes(query)).slice(0,4))add(text,'Shortcut',()=>visit(url,state.newTab));
    if(grants.has('tabs'))for(const t of (await api.tabs.query({})).filter(t=>!t.incognito && (t.title+' '+t.url).toLowerCase().includes(query)).slice(0,4))
      add(t.title,'Tab',()=>{api.tabs.update(t.id,{active:true});api.windows.update(t.windowId,{focused:true});});
    if(grants.has('bookmarks'))for(const b of (await api.bookmarks.search(term)).filter(b=>safeLink(b.url)).slice(0,4))add(b.title||b.url,'Bookmark',()=>visit(b.url,state.newTab));
    if(grants.has('history'))for(const h of await api.history.search({text:term,maxResults:4,startTime:0}))if(safeLink(h.url))add(h.title||h.url,'History',()=>visit(h.url,state.newTab));
  }
  for(const input of [q,search]){
    input.addEventListener('input',()=>results(input));
    const menu=input===q?quick.querySelector('.results'):pop;
    input.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'){e.preventDefault();menu.firstElementChild?.focus();}
      if(input===q&&e.key==='Enter')menu.firstElementChild?.click();
    });
    menu.onkeydown=e=>{
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();((e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)||input).focus();
    };
  }
  search.addEventListener('focus',()=>{if(search.value)results(search);});
  document.addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&e.target!==search)closePop();});
  window.addEventListener('resize',closePop);
  document.addEventListener('scroll',e=>{if(e.target!==pop)closePop();},true);
  $('search').addEventListener('submit',closePop);
  if(!api?.permissions)return;
  const {tracking}=await storage.get('tracking');
  api.permissions.onRemoved.addListener(({permissions=[]})=>{for(const name of permissions)grants.delete(name);});
  for(const [key,title] of Object.entries({tabs:'Search open tabs',bookmarks:'Search bookmarks',history:'Search browsing history',downloads:'Show active downloads',notifications:'Timer notifications',tracking:'Screen time · local minutes per site'})){
    const permissions=key==='tracking'?['tabs','idle']:[key];
    const granted=await api.permissions.contains({permissions}) && (key==='tracking'?tracking:osRead('grant-'+key,false));
    if(granted)grants.add(key);
    toggle('os-access',title,granted,async on=>{
      if(on&&!await api.permissions.request({permissions}))throw Error('Permission declined.');
      if(on)grants.add(key);else grants.delete(key);
      osWrite('grant-'+key,on);
      if(key==='tracking'){
        await storage.set({tracking:on});
        if(on)await api.alarms.create('usage',{periodInMinutes:1});else await api.alarms.clear('usage');
      }
      if(!on){
        const remove=permissions.filter(p=>p!=='tabs'||!grants.has('tracking')&&!grants.has('tabs'));
        if(remove.length)await api.permissions.remove({permissions:remove});
      }
      files();
    });
  }
  $('os-access').append(button('Clear screen time',()=>storage.remove('usage')));
});
